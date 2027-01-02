/**
 * Server-Verified Paid CSV Export Streamer (Zero-KV, Uncopiable Paywall Deliverable)
 * Verifies live Stripe Checkout payment_status === 'paid' before streaming filtered
 * US H-1B/PERM (up to 5,000 rows) or UK Licensed Worker Sponsors (up to 3,410 rows) as Excel-ready CSV.
 */
import { filterUsSponsors, serializeUsSponsorsCsv } from '../../../shared/engine/companies'
import { filterUkSponsors, serializeUkSponsorsCsv } from '../../../shared/engine/uk-sponsors'
import type { Env } from '../types'

export async function handleDownloadVerifiedCsv(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const sessionId = (url.searchParams.get('session_id') || '').trim()

  if (!sessionId || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
    return Response.json(
      { error: 'Valid Stripe session_id is required to download verified CSV exports.' },
      { status: 400 }
    )
  }

  if (!env.STRIPE_SECRET_KEY) {
    return Response.json(
      { error: 'Stripe verification is not configured on this environment.' },
      { status: 503 }
    )
  }

  const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`
    }
  })

  if (!stripeRes.ok) {
    return Response.json({ error: 'Stripe session not found or expired.' }, { status: 404 })
  }

  const session = await stripeRes.json() as {
    id: string
    payment_status?: string
    metadata?: Record<string, string>
  }

  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
    return Response.json(
      { error: 'Payment not completed. Complete Stripe checkout to unlock CSV export.' },
      { status: 402 }
    )
  }

  const meta = session.metadata || {}
  const tier = meta.tier || 'single'
  const isUnlimited = tier === 'api_pro' || tier === 'agency' || tier === 'pass30d'
  if (tier !== 'csv_export' && !isUnlimited) {
    return Response.json(
      { error: 'This Stripe session is for a PDF Dossier, not a CSV Lead List export.' },
      { status: 403 }
    )
  }

  const pick = (key: string, fallback = '') => (isUnlimited && url.searchParams.get(key) !== null)
    ? String(url.searchParams.get(key) || '')
    : String(meta[key] ?? fallback)

  const dataset = pick('dataset', 'us') === 'uk' ? 'uk' : 'us'
  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')

  if (dataset === 'uk') {
    const rows = filterUkSponsors({
      citySlug: pick('city', 'all'),
      gbmOnly: pick('gbmOnly', '0') === '1',
      premiumOnly: pick('premiumOnly', '0') === '1',
      minScore: Number(pick('minScore', '0')) || 0,
      q: pick('q', '')
    })
    const csv = serializeUkSponsorsCsv(rows)
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="citynetpay-uk-sponsors-${rows.length}-rows.csv"`,
        'Cache-Control': 'private, no-store',
        'X-Export-Rows': String(rows.length)
      }
    })
  }

  const rows = filterUsSponsors({
    state: pick('state', 'ALL'),
    minSalary: Number(pick('minSalary', '0')) || 0,
    permOnly: pick('permOnly', '0') === '1',
    minScore: Number(pick('minScore', '0')) || 0,
    q: pick('q', '')
  })
  const csv = serializeUsSponsorsCsv(rows, siteUrl)
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="citynetpay-us-h1b-sponsors-${rows.length}-rows.csv"`,
      'Cache-Control': 'private, no-store',
      'X-Export-Rows': String(rows.length)
    }
  })
}
