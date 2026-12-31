/**
 * Stateless Multi-SKU Stripe Checkout & Session Verification for CityNetPay:
 * - tier = 'single'  ($9.90 one-time): Single Dual-City Executive Relocation PDF Dossier
 * - tier = 'pass30d' ($19.90 one-time): 30-Day Unlimited Multi-Offer Pass (compare & print all 30 cities)
 * - tier = 'agency'  ($49.00/month subscription): B2B Recruiter / Relocation Agency White-Label Embed & Unlimited Dossiers
 * Protected by Zero-KV Edge Risk Blacklist Shield (Geo/Sanctions/ASN/Rate-Limit/AVS/Non-Refundable Notice).
 */
import { getCityBySlug } from '../../../shared/engine/compare'
import { evaluateCheckoutRisk } from '../middleware/risk'
import type { Env } from '../types'

export type DossierTier = 'single' | 'pass30d' | 'agency'

interface DossierCheckoutBody {
  tier?: DossierTier
  fromCitySlug?: string
  toCitySlug?: string
  fromGrossAnnualLocal?: number
  toGrossAnnualLocal?: number
  household?: string
  housing?: string
  fromExpatRegime?: boolean
  toExpatRegime?: boolean
  locale?: string
  email?: string
  brandName?: string
}

const TIER_PRICING: Record<DossierTier, { cents: number; mode: 'payment' | 'subscription'; priceUsd: number }> = {
  single: { cents: 990, mode: 'payment', priceUsd: 9.9 },
  pass30d: { cents: 1990, mode: 'payment', priceUsd: 19.9 },
  agency: { cents: 4900, mode: 'subscription', priceUsd: 49.0 }
}

const PASS_30D_SECONDS = 30 * 24 * 60 * 60

export async function handleCreateDossierCheckout(request: Request, env: Env): Promise<Response> {
  let body: DossierCheckoutBody
  try {
    body = await request.json() as DossierCheckoutBody
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  // Run Edge Anti-Fraud, Sanctions & Card-Testing Shield before touching Stripe API
  const risk = await evaluateCheckoutRisk(request, env, { email: body.email })
  if (!risk.allowed) {
    return Response.json(
      { error: 'Checkout blocked', message: risk.reason || 'Blocked by security policy' },
      { status: risk.status || 403 }
    )
  }

  const tier: DossierTier = (body.tier === 'pass30d' || body.tier === 'agency') ? body.tier : 'single'
  const pricing = TIER_PRICING[tier]

  const fromSlug = String(body.fromCitySlug || 'san-francisco').toLowerCase()
  const toSlug = String(body.toCitySlug || 'tokyo').toLowerCase()
  const fromCity = getCityBySlug(fromSlug)
  const toCity = getCityBySlug(toSlug)

  if (!fromCity || !toCity) {
    return Response.json({ error: 'Unknown fromCitySlug or toCitySlug' }, { status: 400 })
  }

  const fromGross = Number(body.fromGrossAnnualLocal)
  const toGross = Number(body.toGrossAnnualLocal)
  const safeFromGross = Number.isFinite(fromGross) && fromGross >= 0 ? Math.round(fromGross) : fromCity.defaultReferenceSalaryLocal
  const safeToGross = Number.isFinite(toGross) && toGross >= 0 ? Math.round(toGross) : toCity.defaultReferenceSalaryLocal
  const household = ['single', 'couple', 'family'].includes(String(body.household)) ? String(body.household) : 'single'
  const housing = ['1br-center', '1br-suburb', '3br-family'].includes(String(body.housing)) ? String(body.housing) : '1br-center'
  const fromExpat = body.fromExpatRegime ? '1' : '0'
  const toExpat = body.toExpatRegime ? '1' : '0'
  const locale = String(body.locale || 'en').slice(0, 2).toLowerCase()
  const brandName = String(body.brandName || '').trim().slice(0, 48)

  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')
  const previewParams = new URLSearchParams({
    from: fromCity.slug,
    to: toCity.slug,
    fromSalary: String(safeFromGross),
    toSalary: String(safeToGross),
    household,
    housing,
    fromExpat,
    toExpat
  })

  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({
      configured: false,
      tier,
      priceUsd: pricing.priceUsd,
      previewUrl: `${siteUrl}/dossier/?${previewParams.toString()}`,
      message: 'Stripe Checkout is not yet activated on this environment.'
    })
  }

  const productName = tier === 'agency'
    ? 'CityNetPay Pro Agency License (White-Label Widget & Unlimited PDFs)'
    : tier === 'pass30d'
      ? 'CityNetPay 30-Day Unlimited Multi-Offer Pass (All 30 Cities)'
      : `Relocation & Offer Negotiation Dossier: ${fromCity.nameEn} vs ${toCity.nameEn}`

  const productDesc = tier === 'agency'
    ? 'Monthly B2B license for recruiters & relocation advisors: white-label embeddable calculator + unlimited executive PDF reports.'
    : tier === 'pass30d'
      ? 'Compare and export unlimited 4-section executive PDF negotiation dossiers across all 30 global cities for 30 days.'
      : 'Instant digital 4-section printable PDF report (non-refundable once unlocked).'

  const expiresAt = Math.floor(Date.now() / 1000) + 1800

  const formEntries: Record<string, string> = {
    mode: pricing.mode,
    success_url: `${siteUrl}/dossier/?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/dossier/?${previewParams.toString()}&canceled=1`,
    expires_at: String(expiresAt),
    billing_address_collection: 'required',
    'custom_text[submit][message]':
      pricing.mode === 'subscription'
        ? 'B2B monthly subscription — cancel anytime before renewal. Terms & UK GDPR: https://citynetpay.com/terms/'
        : 'Immediate digital PDF delivery. By paying, you agree to https://citynetpay.com/terms/ and waive your UK 14-day cancellation right (CCR 2013 Reg. 37) once unlocked.',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(pricing.cents),
    'line_items[0][price_data][product_data][name]': productName,
    'line_items[0][price_data][product_data][description]': productDesc,
    'metadata[product]': `relocation_${tier}_v1`,
    'metadata[tier]': tier,
    'metadata[fromCitySlug]': fromCity.slug,
    'metadata[toCitySlug]': toCity.slug,
    'metadata[fromGross]': String(safeFromGross),
    'metadata[toGross]': String(safeToGross),
    'metadata[household]': household,
    'metadata[housing]': housing,
    'metadata[fromExpat]': fromExpat,
    'metadata[toExpat]': toExpat,
    'metadata[locale]': locale,
    'metadata[brandName]': brandName,
    'metadata[buyerCountry]': risk.country,
    'metadata[buyerIpHash]': risk.ipHash
  }

  if (pricing.mode === 'subscription') {
    formEntries['line_items[0][price_data][recurring][interval]'] = 'month'
    formEntries['subscription_data[metadata][tier]'] = 'agency'
    formEntries['subscription_data[metadata][buyerCountry]'] = risk.country
    formEntries['subscription_data[metadata][buyerIpHash]'] = risk.ipHash
  } else {
    formEntries['payment_intent_data[statement_descriptor_suffix]'] = 'CITYNETPAY'
    formEntries['payment_intent_data[metadata][tier]'] = tier
    formEntries['payment_intent_data[metadata][buyerCountry]'] = risk.country
    formEntries['payment_intent_data[metadata][buyerIpHash]'] = risk.ipHash
  }

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams(formEntries).toString()
  })

  const stripeData = await stripeRes.json() as { id?: string; url?: string; error?: { message?: string } }
  if (!stripeRes.ok || !stripeData.url) {
    return Response.json(
      { error: 'Stripe session creation failed', message: stripeData.error?.message || 'Stripe error' },
      { status: 502 }
    )
  }

  return Response.json({
    configured: true,
    tier,
    priceUsd: pricing.priceUsd,
    sessionId: stripeData.id,
    url: stripeData.url
  })
}

export async function handleVerifyDossierCheckout(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const sessionId = (url.searchParams.get('session_id') || '').trim()

  if (!sessionId || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
    return Response.json({ paid: false, error: 'Invalid session_id format' }, { status: 400 })
  }

  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({ paid: false, configured: false, error: 'Stripe is not configured' }, { status: 503 })
  }

  const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`
    }
  })

  if (!stripeRes.ok) {
    return Response.json({ paid: false, error: 'Unable to verify Stripe session' }, { status: 404 })
  }

  const session = await stripeRes.json() as {
    id: string
    created?: number
    payment_status?: string
    amount_total?: number
    currency?: string
    customer_details?: { email?: string }
    metadata?: Record<string, string>
  }

  const tier = (session.metadata?.tier === 'pass30d' || session.metadata?.tier === 'agency')
    ? session.metadata.tier
    : 'single'
  const createdSec = session.created || Math.floor(Date.now() / 1000)
  const expiresAtSec = tier === 'pass30d' ? createdSec + PASS_30D_SECONDS : null
  const isExpired = expiresAtSec !== null && Math.floor(Date.now() / 1000) > expiresAtSec
  const paid = session.payment_status === 'paid' && !isExpired

  return Response.json({
    paid,
    tier,
    unlimited: paid && (tier === 'pass30d' || tier === 'agency'),
    whiteLabel: paid && tier === 'agency',
    expiresAt: expiresAtSec ? new Date(expiresAtSec * 1000).toISOString() : null,
    sessionId: session.id,
    amountTotal: session.amount_total,
    currency: session.currency,
    customerEmail: session.customer_details?.email || null,
    params: session.metadata || {}
  })
}
