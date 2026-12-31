/**
 * Stateless Stripe Checkout (+ optional Coinbase Commerce Crypto Checkout) & Session Verification
 * for the $9.90 Relocation & Offer Negotiation PDF Dossier.
 * Protected by Zero-KV Edge Risk Blacklist Shield (Geo/Sanctions/ASN/Rate-Limit/AVS/ToS Consent).
 */
import { getCityBySlug } from '../../../shared/engine/compare'
import { evaluateCheckoutRisk } from '../middleware/risk'
import type { Env } from '../types'

interface DossierCheckoutBody {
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
}

const DOSSIER_PRICE_CENTS = 990 // $9.90 USD one-time purchase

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
      priceUsd: 9.9,
      previewUrl: `${siteUrl}/dossier/?${previewParams.toString()}`,
      message: 'Stripe Checkout is not yet activated on this environment.'
    })
  }

  // Expire checkout links after 30 minutes to limit stolen/leaked session abuse
  const expiresAt = Math.floor(Date.now() / 1000) + 1800

  const form = new URLSearchParams({
    mode: 'payment',
    success_url: `${siteUrl}/dossier/?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/dossier/?${previewParams.toString()}&canceled=1`,
    expires_at: String(expiresAt),
    // Anti-chargeback & card-testing hardening:
    // 1. Force billing address collection (triggers AVS verification on cards)
    billing_address_collection: 'required',
    // 2. Explicit digital non-refundable notice right above the Pay button (works on all Stripe accounts, strong dispute evidence)
    'custom_text[submit][message]':
      'Instant digital PDF delivery (https://citynetpay.com/terms/). By paying, you agree this digital report is non-refundable once unlocked.',
    // 3. Clear bank statement descriptor so buyers recognize the charge (prevents friendly fraud)
    'payment_intent_data[statement_descriptor_suffix]': 'CITYNETPAY',
    'payment_intent_data[metadata][product]': 'relocation_dossier_v1',
    'payment_intent_data[metadata][buyerCountry]': risk.country,
    'payment_intent_data[metadata][buyerIpHash]': risk.ipHash,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(DOSSIER_PRICE_CENTS),
    'line_items[0][price_data][product_data][name]': `Relocation & Offer Negotiation Dossier: ${fromCity.nameEn} vs ${toCity.nameEn}`,
    'line_items[0][price_data][product_data][description]': 'Instant digital 4-section printable PDF report (non-refundable once unlocked).',
    'metadata[product]': 'relocation_dossier_v1',
    'metadata[fromCitySlug]': fromCity.slug,
    'metadata[toCitySlug]': toCity.slug,
    'metadata[fromGross]': String(safeFromGross),
    'metadata[toGross]': String(safeToGross),
    'metadata[household]': household,
    'metadata[housing]': housing,
    'metadata[fromExpat]': fromExpat,
    'metadata[toExpat]': toExpat,
    'metadata[locale]': locale,
    'metadata[buyerCountry]': risk.country,
    'metadata[buyerIpHash]': risk.ipHash
  })

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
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
    payment_status?: string
    amount_total?: number
    currency?: string
    customer_details?: { email?: string }
    metadata?: Record<string, string>
  }

  const paid = session.payment_status === 'paid'
  return Response.json({
    paid,
    sessionId: session.id,
    amountTotal: session.amount_total,
    currency: session.currency,
    customerEmail: session.customer_details?.email || null,
    params: session.metadata || {}
  })
}
