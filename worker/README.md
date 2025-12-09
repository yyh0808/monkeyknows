# Dev Wiki Worker

Cloudflare Worker for Dev Wiki API - handles database queries, KV operations, and email services.

## Overview

This Worker handles:

- Entry listing, searching, and retrieval
- Entry creation and editing
- Category listing
- Email verification codes (registration, password reset)
- Contact form submissions
- CORS for cross-origin requests from the frontend

## Quick Start

```bash
# Install dependencies
npm install

# Development (local)
npm run dev

# Deploy to Cloudflare
npm run deploy
```

## Environment Variables

### Via wrangler.toml (non-sensitive)

- `ALLOWED_ORIGINS` - Comma-separated list of allowed CORS origins
- `SENDER_EMAIL` - Email address for sending verification codes (e.g., `monkeyknows@monkeyknows.wiki`)
- `SENDER_NAME` - Sender name displayed in emails (e.g., `Monkey Knows Wiki`)
- `CONTACT_EMAIL` - Contact form recipient email (e.g., `contact@monkeyknows.wiki`)

### Via Cloudflare Dashboard or `wrangler secret put` (sensitive)

- `JWT_SECRET` - Same as Pages, for token verification
- `EMAIL_FORWARD` - Private email address to forward contact form submissions
- `TURNSTILE_SECRET_KEY` - Cloudflare Turnstile secret key for verification

## API Endpoints

### Entry Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/entries` | List entries (with optional filters) |
| GET | `/api/entries/search` | Search entries |
| GET | `/api/entries/:slug` | Get single entry |
| POST | `/api/entries` | Create new entry |
| PUT | `/api/entries/:slug` | Update entry |
| GET | `/api/categories` | Get categories with counts |

### Email Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/email/send-code` | Send verification code |
| POST | `/api/email/verify-code` | Verify code |
| POST | `/api/email/contact` | Submit contact form |
| POST | `/api/auth/reset-password` | Reset password with code |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |

---

## API Details

### Query Parameters

**GET /api/entries**

- `locale` - Filter by language (default: `en`)
- `category` - Filter by category
- `tag` - Filter by tag

**GET /api/entries/search**

- `q` - Search query
- `locale` - Filter by language
- `category` - Filter by category
- `tag` - Filter by tag

### Email API

**POST /api/email/send-code**

Send a verification code to user's email.

```json
{
  "email": "user@example.com",
  "turnstileToken": "token-from-turnstile",
  "purpose": "register" // or "reset_password"
}
```

Response:
```json
{
  "success": true,
  "message": "Verification code sent"
}
```

**POST /api/email/verify-code**

Verify the code user entered.

```json
{
  "email": "user@example.com",
  "code": "123456",
  "purpose": "register" // or "reset_password"
}
```

Response:
```json
{
  "success": true,
  "message": "Code verified successfully"
}
```

**POST /api/email/contact**

Submit a contact form.

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "subject": "Technical Issue",
  "message": "I need help with...",
  "turnstileToken": "token-from-turnstile"
}
```

Response:
```json
{
  "success": true,
  "message": "Your message has been sent successfully"
}
```

**POST /api/auth/reset-password**

Reset user password with verification code.

```json
{
  "email": "user@example.com",
  "code": "123456",
  "newPassword": "newSecurePassword123"
}
```

Response:
```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

---

## Cloudflare Configuration

### Email Sending Setup

1. **Enable Email Routing** on your domain in Cloudflare Dashboard
2. **Verify sender domain** for Email Sending API
3. **Configure wrangler.toml** with `[[send_email]]` binding:
   ```toml
   [[send_email]]
   name = "SEND_EMAIL"
   ```

### KV Namespace Setup

Create an AUTH_KV namespace for storing verification codes:

```bash
wrangler kv:namespace create AUTH_KV
```

Update `wrangler.toml` with the namespace ID.

### D1 Database Setup

```bash
wrangler d1 create dev-wiki-auth
```

Update `wrangler.toml` with the database ID.

---

## Cloudflare Tunnel Configuration

To connect to MongoDB in your Homelab, use Cloudflare Tunnel.

### Step 1: Install cloudflared on Homelab VM

```bash
# macOS
brew install cloudflared

# Linux (Debian/Ubuntu)
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb

# Or download from releases
# https://github.com/cloudflare/cloudflared/releases
```

### Step 2: Authenticate and Create Tunnel

```bash
# Login to Cloudflare
cloudflared tunnel login

# Create a new tunnel
cloudflared tunnel create wiki-db-tunnel

# Note the tunnel ID (e.g., abc123-def456-...)
```

### Step 3: Configure Tunnel

Create `~/.cloudflared/config.yml`:

```yaml
tunnel: <TUNNEL_ID>
credentials-file: /Users/<username>/.cloudflared/<TUNNEL_ID>.json

ingress:
  # Route MongoDB traffic
  - hostname: wiki-db.yourdomain.com
    service: tcp://localhost:27017
  
  # Catch-all (required)
  - service: http_status:404
```

### Step 4: Create DNS Route

```bash
# Create DNS record pointing to tunnel
cloudflared tunnel route dns <TUNNEL_ID> wiki-db.yourdomain.com
```

### Step 5: Run Tunnel as Service

```bash
# Install as system service
sudo cloudflared service install

# Or run manually
cloudflared tunnel run wiki-db-tunnel
```

### Step 6: Connect from Worker

In Worker, use the tunnel hostname to connect to MongoDB:

```typescript
// Example (when MongoDB support is enabled)
const MONGO_URI = `mongodb://wiki-db.yourdomain.com:27017/devwiki`
```

> **Note**: Currently the Worker uses KV for storage. MongoDB via Tunnel is for future use when the database infrastructure is ready.

---

## Security Notes

1. **Never commit secrets** - Use `wrangler secret put` for sensitive values
2. **Tunnel is secure** - All traffic is encrypted end-to-end
3. **No open ports** - Tunnel uses outbound connections only
4. **JWT validation** - Write operations should validate tokens (implement as needed)
5. **Turnstile verification** - All email endpoints require Turnstile token verification
6. **Rate limiting** - Email endpoints have built-in rate limiting via KV

---

## Development

### Local Testing

```bash
# Run with local KV simulation
npm run dev

# The worker will be available at http://localhost:8787
```

### Testing with Pages

```bash
# In project root, run Nuxt
npm run dev

# In worker directory, run worker
cd worker && npm run dev

# Update NUXT_PUBLIC_WORKER_API_URL in .env to http://localhost:8787
```
