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
  WEBSERVER_API_URL?: string
}
