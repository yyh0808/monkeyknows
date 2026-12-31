/**
 * Zero-KV Cloudflare Worker Environment Bindings for CityNetPay
 */
export interface Env {
  SITE_URL?: string
  ALLOWED_ORIGINS?: string
  SENDER_EMAIL?: string
  SENDER_NAME?: string
  CONTACT_EMAIL?: string
  // Phase 2 optional bindings (never required on Phase 1 hot path)
  DB?: D1Database
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
  COINBASE_COMMERCE_API_KEY?: string
  // Anti-fraud & chargeback shield overrides (comma-separated, editable in CF Dashboard without redeploy)
  BLOCKED_IPS?: string
  EXTRA_BLOCKED_COUNTRIES?: string
  EXTRA_BLOCKED_ASNS?: string
  ENFORCE_CHECKOUT_ORIGIN?: string
  WEBSERVER_API_URL?: string
}
