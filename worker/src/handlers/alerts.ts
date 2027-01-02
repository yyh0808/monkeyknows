/**
 * Zero-KV Free Weekly Sponsor & Salary Alert Capture (backed by Cloudflare D1 `env.DB`).
 * Captures unconverted visitors (98% of traffic) for repeat weekly data digest monetization
 * with $0.00/mo cloud cost and built-in disposable-email / burst-spam protection.
 */
import { evaluateCheckoutRisk } from '../middleware/risk'
import type { Env } from '../types'

interface SubscribeBody {
  email?: string
  focus?: string
  region?: string
  sourcePage?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function handleAlertSubscribe(request: Request, env: Env): Promise<Response> {
  let body: SubscribeBody
  try {
    body = await request.json() as SubscribeBody
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const email = String(body.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 160) {
    return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }

  // Reuse edge risk shield (disposable emails + datacenter/sanctions protection, separate from checkout burst bucket)
  const risk = await evaluateCheckoutRisk(request, env, { email, bypassRateLimit: true })
  if (!risk.allowed) {
    const cleanMsg = risk.reason?.includes('Disposable')
      ? 'Please use a permanent personal or work email address (disposable emails are not supported).'
      : (risk.reason || 'Subscription blocked by anti-spam policy.')
    return Response.json(
      { error: cleanMsg },
      { status: risk.status || 400 }
    )
  }

  const focus = ['us-h1b', 'uk-sponsors', 'fx-relocation', 'all'].includes(String(body.focus))
    ? String(body.focus)
    : 'all'
  const region = String(body.region || 'global').trim().slice(0, 40)
  const sourcePage = String(body.sourcePage || '/').trim().slice(0, 120)
  const nowIso = new Date().toISOString()

  if (!env.DB) {
    return Response.json({
      subscribed: true,
      persisted: false,
      email,
      focus,
      message: 'Subscribed (local test mode — D1 not bound).'
    })
  }

  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS cnp_alert_subscribers (
        email TEXT PRIMARY KEY,
        focus TEXT NOT NULL DEFAULT 'all',
        region TEXT NOT NULL DEFAULT 'global',
        source_page TEXT NOT NULL DEFAULT '/',
        country TEXT NOT NULL DEFAULT 'XX',
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `).run()

    await env.DB.prepare(`
      INSERT INTO cnp_alert_subscribers (email, focus, region, source_page, country, ip_hash, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)
      ON CONFLICT(email) DO UPDATE SET
        focus = excluded.focus,
        region = excluded.region,
        source_page = excluded.source_page,
        updated_at = excluded.updated_at
    `).bind(email, focus, region, sourcePage, risk.country, risk.ipHash, nowIso).run()

    return Response.json({
      subscribed: true,
      persisted: true,
      email,
      focus,
      message: 'You are subscribed to weekly verified US/UK sponsor & salary updates.'
    })
  } catch (err: any) {
    return Response.json(
      { error: 'Unable to save subscription right now.', detail: err?.message },
      { status: 500 }
    )
  }
}
