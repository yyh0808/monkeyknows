/**
 * Zero-KV Edge Anti-Fraud, Sanctions & Card-Testing Shield for CityNetPay Checkout.
 * Uses Cloudflare's free native `request.cf` metadata (country, ASN, bot score) +
 * per-isolate sliding-window rate limiting + configurable env blacklists.
 */
import type { Env } from '../types'

// OFAC sanctioned + historically extreme card-testing / chargeback jurisdictions (ISO 3166-1 alpha-2)
export const DEFAULT_BLOCKED_COUNTRIES = new Set<string>([
  // OFAC / Stripe prohibited
  'KP', 'IR', 'SY', 'CU', 'RU', 'BY',
  // High-fraud / card-testing / chargeback risk for low-ticket digital goods
  'NG', 'GH', 'PK', 'BD', 'VE', 'SD', 'SS', 'LY', 'SO', 'YE', 'AF', 'MM', 'ZW', 'IQ', 'LB', 'CM', 'CI', 'BJ', 'TG'
])

// Notorious bulletproof hosting / card-testing bot / Tor-heavy ASNs (never legitimate retail buyers)
export const DEFAULT_BLOCKED_ASNS = new Set<number>([
  44477,  // Stark Industries Solutions (heavy abuse/botnet)
  202425, // IP Volume Inc (bulletproof hosting)
  49981,  // WorldStream (heavy automated abuse)
  212238, // Datacamp / CDN77 abuse relays
  9009,   // M247 (high card-testing VPN exit traffic)
  60068,  // Datacamp Limited
  20473,  // Choopa / Vultr datacenter checkout bots
  14061,  // DigitalOcean headless bot scripts
  24940,  // Hetzner headless bot scripts
  16276,  // OVH headless bot scripts
  51167,  // Contabo headless bot scripts
  63949   // Linode/Akamai cloud headless scripts
])

// Disposable / burner email domains commonly used in card testing & chargeback abuse
export const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  'mailinator.com', 'guerrillamail.com', 'tempmail.com', 'temp-mail.org',
  '10minutemail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com',
  'getnada.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com',
  'mohmal.com', 'emailondeck.com', 'throwawaymail.com', 'burnermail.io'
])

// Per-isolate in-memory burst rate limiter (0 KV cost, stops rapid card-testing loops cold)
const ipRateBuckets = new Map<string, number[]>()
const RATE_WINDOW_MS = 10 * 60 * 1000 // 10 minutes
const MAX_CHECKOUTS_PER_WINDOW = 5

export interface RiskCheckResult {
  allowed: boolean
  reason?: string
  status?: number
  country: string
  asn: number | null
  ipHash: string
}

function parseCsvSet(raw?: string): Set<string> {
  if (!raw) return new Set()
  return new Set(
    raw
      .split(',')
      .map(s => s.trim().toUpperCase())
      .filter(Boolean)
  )
}

function parseAsnCsvSet(raw?: string): Set<number> {
  if (!raw) return new Set()
  const out = new Set<number>()
  for (const part of raw.split(',')) {
    const n = Number(part.trim())
    if (Number.isInteger(n) && n > 0) out.add(n)
  }
  return out
}

async function hashIp(ip: string): Promise<string> {
  if (!ip || ip === 'unknown') return 'unknown'
  const data = new TextEncoder().encode(`cnp-risk:${ip}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function checkBurstRateLimit(ip: string): boolean {
  if (!ip || ip === 'unknown') return true
  const now = Date.now()
  const prev = (ipRateBuckets.get(ip) || []).filter(ts => now - ts < RATE_WINDOW_MS)
  if (prev.length >= MAX_CHECKOUTS_PER_WINDOW) {
    ipRateBuckets.set(ip, prev)
    return false
  }
  prev.push(now)
  ipRateBuckets.set(ip, prev)
  // Keep map bounded to avoid unbounded memory growth
  if (ipRateBuckets.size > 2000) {
    const firstKey = ipRateBuckets.keys().next().value
    if (firstKey) ipRateBuckets.delete(firstKey)
  }
  return true
}

export function isDisposableEmail(email?: string): boolean {
  if (!email) return false
  const domain = email.trim().toLowerCase().split('@')[1]
  return Boolean(domain && DISPOSABLE_EMAIL_DOMAINS.has(domain))
}

export async function evaluateCheckoutRisk(
  request: Request,
  env: Env,
  options?: { email?: string; bypassRateLimit?: boolean }
): Promise<RiskCheckResult> {
  const cf = (request as Request & { cf?: Record<string, unknown> }).cf || {}
  const country = String(cf.country || request.headers.get('CF-IPCountry') || 'XX').toUpperCase()
  const asnNum = typeof cf.asn === 'number' ? cf.asn : (cf.asn ? Number(cf.asn) : null)
  const ip = (request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0] || 'unknown').trim()
  const ipHash = await hashIp(ip)

  // 1. Custom IP Blacklist (instant block via Cloudflare Worker env var BLOCKED_IPS)
  const blockedIps = parseCsvSet(env.BLOCKED_IPS)
  if (ip !== 'unknown' && blockedIps.has(ip.toUpperCase())) {
    return { allowed: false, status: 403, reason: 'Access restricted by payment security policy (IP).', country, asn: asnNum, ipHash }
  }

  // 2. Country / Sanctions / High-Chargeback Blacklist
  const extraCountries = parseCsvSet(env.EXTRA_BLOCKED_COUNTRIES)
  if (DEFAULT_BLOCKED_COUNTRIES.has(country) || extraCountries.has(country)) {
    return {
      allowed: false,
      status: 403,
      reason: 'Online card checkout is currently unavailable in your region.',
      country,
      asn: asnNum,
      ipHash
    }
  }

  // 3. Datacenter / Tor / Bulletproof ASN Blacklist
  const extraAsns = parseAsnCsvSet(env.EXTRA_BLOCKED_ASNS)
  if (asnNum !== null && (DEFAULT_BLOCKED_ASNS.has(asnNum) || extraAsns.has(asnNum))) {
    return {
      allowed: false,
      status: 403,
      reason: 'Please disable VPN, proxy, or datacenter relays before checkout.',
      country,
      asn: asnNum,
      ipHash
    }
  }

  // 4. Disposable Email Check
  if (options?.email && isDisposableEmail(options.email)) {
    return {
      allowed: false,
      status: 400,
      reason: 'Disposable email addresses are not accepted for billing.',
      country,
      asn: asnNum,
      ipHash
    }
  }

  // 5. Origin enforcement on live Stripe checkout (blocks raw curl card-testing scripts)
  const origin = request.headers.get('Origin') || ''
  const referer = request.headers.get('Referer') || ''
  if (env.ENFORCE_CHECKOUT_ORIGIN === 'true') {
    const allowedOrigin = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')
    const originOk = origin === allowedOrigin || origin === 'http://localhost:3000'
    const refererOk = referer.startsWith(allowedOrigin)
    if (!originOk && !refererOk) {
      return {
        allowed: false,
        status: 403,
        reason: 'Checkout must be initiated directly from citynetpay.com.',
        country,
        asn: asnNum,
        ipHash
      }
    }
  }

  // 6. Per-IP burst rate limit (max 5 checkout attempts per 10 min)
  if (!options?.bypassRateLimit && !checkBurstRateLimit(ip)) {
    return {
      allowed: false,
      status: 429,
      reason: 'Too many checkout attempts. Please wait 10 minutes before trying again.',
      country,
      asn: asnNum,
      ipHash
    }
  }

  return { allowed: true, country, asn: asnNum, ipHash }
}

/** Reset in-memory buckets (used only in unit tests) */
export function _resetRiskBucketsForTest(): void {
  ipRateBuckets.clear()
}
