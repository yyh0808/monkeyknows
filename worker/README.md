# CityNetPay Edge API & Remote MCP Server (Cloudflare Worker)

Stateless, **zero-KV** Cloudflare Worker powering `https://api.citynetpay.com`:

- **Remote MCP Server** (`POST /mcp`, Streamable HTTP JSON-RPC 2.0) — 6 tools covering 30 global cities, 25 tax jurisdictions, 20 global job roles, and Top 2,500 US DOL H-1B employers with Offer Grader.
- **OpenAPI 3.1 REST API** (`GET /openapi.json`) for ChatGPT Actions, LangChain, Cursor, and developer integrations:
  - `GET /api/v1/cities`
  - `POST /api/v1/tax`
  - `POST /api/v1/compare`
  - `GET /api/v1/roles?role_slug=software-engineer&level=p50`
  - `GET /api/v1/companies?q=anthropic&offer_usd=260000`
- **Stripe Checkout & Verification** (`POST /api/v1/checkout/dossier`, `GET /api/v1/checkout/verify`) with edge anti-fraud protection (`worker/src/middleware/risk.ts`).

## Environment Variables & Secrets

Configured in `worker/wrangler.toml` (non-sensitive) and Cloudflare Workers Dashboard Secrets (sensitive):

- `SITE_URL` (`https://citynetpay.com`)
- `ALLOWED_ORIGINS` (`https://citynetpay.com`)
- `ENFORCE_CHECKOUT_ORIGIN` (`true`)
- `STRIPE_SECRET_KEY` (Secret, set in Cloudflare Workers Dashboard)
- Optional runtime risk overrides: `BLOCKED_IPS`, `EXTRA_BLOCKED_COUNTRIES`, `EXTRA_BLOCKED_ASNS`

## Local Verification

```bash
npm run typecheck
npx wrangler deploy --dry-run
```
