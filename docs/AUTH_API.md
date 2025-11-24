# Authentication API Documentation

## Overview

Dev Wiki uses a dual-token authentication system with JWT access tokens and refresh tokens for secure session management. The system supports:

- Email/Password registration and login
- OAuth authentication (GitHub, Google)
- Slider captcha verification
- Email verification codes
- Rate limiting
- Token refresh mechanism

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Client (Browser)                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ Login Form  │  │Register Form│  │ OAuth Btns  │  │  SliderCaptcha      │ │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘ │
└─────────┼────────────────┼────────────────┼────────────────────┼────────────┘
          │                │                │                    │
          ▼                ▼                ▼                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Nuxt Server (Nitro)                                │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         API Routes (/api/auth/*)                       │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────────┐  │  │
│  │  │  login   │ │ register │ │ refresh  │ │  logout  │ │ send-code   │  │  │
│  │  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ └──────┬──────┘  │  │
│  │       │            │            │            │               │         │  │
│  │  ┌────┴────────────┴────────────┴────────────┴───────────────┴──────┐  │  │
│  │  │                    Auth Utilities (server/utils/auth.ts)         │  │  │
│  │  └──────────────────────────────┬────────────────────────────────────┘  │  │
│  └─────────────────────────────────┼────────────────────────────────────────┘  │
│                                    │                                           │
│  ┌─────────────────────────────────┼────────────────────────────────────────┐  │
│  │                                 ▼                                        │  │
│  │  ┌──────────────────┐    ┌──────────────────┐                           │  │
│  │  │   Cloudflare D1  │    │   Cloudflare KV  │                           │  │
│  │  │  ┌────────────┐  │    │  ┌────────────┐  │                           │  │
│  │  │  │   users    │  │    │  │email_codes │  │                           │  │
│  │  │  ├────────────┤  │    │  ├────────────┤  │                           │  │
│  │  │  │refresh_toks│  │    │  │oauth_state │  │                           │  │
│  │  │  ├────────────┤  │    │  ├────────────┤  │                           │  │
│  │  │  │login_attemp│  │    │  │rate_limits │  │                           │  │
│  │  │  └────────────┘  │    │  └────────────┘  │                           │  │
│  │  └──────────────────┘    └──────────────────┘                           │  │
│  │          Storage Layer                                                   │  │
│  └──────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## API Endpoints

### 1. Login

**Endpoint:** `POST /api/auth/login`

**Description:** Authenticate user with email/username and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "captchaToken": "base64-encoded-captcha-token"
}
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "user@example.com",
    "role": "user",
    "avatar_url": null,
    "email_verified": true
  },
  "expiresIn": 900
}
```

**Cookies Set:**
- `access_token` (HTTPOnly, 15 min expiry, path: /)
- `refresh_token` (HTTPOnly, 7 days expiry, path: /api/auth)

**Error Responses:**
| Code | Message |
|------|---------|
| 400 | Email and password are required |
| 400 | Please complete the slider verification |
| 401 | Invalid credentials |
| 429 | Too many login attempts |

---

### 2. Register

**Endpoint:** `POST /api/auth/register`

**Description:** Create a new user account.

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "user@example.com",
  "password": "password123",
  "captchaToken": "base64-encoded-captcha-token",
  "emailCode": "123456"  // Optional
}
```

**Validation Rules:**
- Username: 3-20 characters, alphanumeric and underscore only
- Email: Valid email format
- Password: Minimum 8 characters

**Response (200 OK):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "user@example.com",
    "role": "user",
    "avatar_url": null,
    "email_verified": false
  },
  "expiresIn": 900
}
```

**Error Responses:**
| Code | Message |
|------|---------|
| 400 | Username, email and password are required |
| 400 | Username must be 3-20 characters |
| 400 | Invalid email format |
| 400 | Password must be at least 8 characters |
| 400 | Please complete the slider verification |
| 400 | Invalid email verification code |
| 409 | Email already registered |
| 409 | Username already taken |
| 429 | Too many registration attempts |

---

### 3. Send Email Verification Code

**Endpoint:** `POST /api/auth/send-code`

**Description:** Send a 6-digit verification code to user's email.

**Request Body:**
```json
{
  "email": "user@example.com",
  "captchaToken": "base64-encoded-captcha-token"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Verification code sent"
}
```

**Rate Limits:**
- 3 codes per email per 10 minutes
- 10 codes per IP per hour

---

### 4. Refresh Token

**Endpoint:** `POST /api/auth/refresh`

**Description:** Refresh access token using refresh token cookie.

**Request:** No body required (uses refresh_token cookie)

**Response (200 OK):**
```json
{
  "success": true,
  "expiresIn": 900
}
```

**Token Rotation:** Old refresh token is revoked, new pair is issued.

**Error Responses:**
| Code | Message |
|------|---------|
| 401 | No refresh token provided |
| 401 | Invalid or expired refresh token |
| 429 | Too many refresh attempts |

---

### 5. Logout

**Endpoint:** `POST /api/auth/logout`

**Description:** Revoke refresh token and clear auth cookies.

**Response (200 OK):**
```json
{
  "success": true
}
```

---

### 6. Get Current User

**Endpoint:** `GET /api/auth/me`

**Description:** Get current authenticated user info.

**Response (200 OK):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "user@example.com",
    "role": "user",
    "avatar_url": null,
    "email_verified": true
  }
}
```

---

### 7. OAuth - GitHub

**Initiate:** `GET /api/auth/oauth/github?redirect=/`

**Callback:** `GET /api/auth/oauth/github/callback`

**Flow:**
1. Client redirects to `/api/auth/oauth/github`
2. Server stores state in KV, redirects to GitHub
3. User authorizes on GitHub
4. GitHub redirects to callback with code
5. Server exchanges code for token
6. Server creates/updates user, sets auth cookies
7. Server redirects to original destination

---

### 8. OAuth - Google

**Initiate:** `GET /api/auth/oauth/google?redirect=/`

**Callback:** `GET /api/auth/oauth/google/callback`

**Flow:** Same as GitHub OAuth flow.

---

## Authentication Flow Diagrams

### Email/Password Login Flow

```
┌──────────┐          ┌──────────┐          ┌──────────┐          ┌──────────┐
│  Client  │          │  Server  │          │    D1    │          │    KV    │
└────┬─────┘          └────┬─────┘          └────┬─────┘          └────┬─────┘
     │                     │                     │                     │
     │  1. Complete slider captcha              │                     │
     │ ────────────────────────────────────────►│                     │
     │  ◄─────── captchaToken ──────────────────│                     │
     │                     │                     │                     │
     │  2. POST /api/auth/login                 │                     │
     │     {email, password, captchaToken}      │                     │
     │ ───────────────────►│                     │                     │
     │                     │                     │                     │
     │                     │  3. Check rate limit│                     │
     │                     │ ────────────────────────────────────────►│
     │                     │  ◄──────── allowed ────────────────────────│
     │                     │                     │                     │
     │                     │  4. Verify captcha  │                     │
     │                     │ ──────────────────►│                     │
     │                     │                     │                     │
     │                     │  5. Find user by email/username           │
     │                     │ ────────────────────►│                     │
     │                     │  ◄──────── user ──────│                     │
     │                     │                     │                     │
     │                     │  6. Verify password (bcrypt)              │
     │                     │ ────────────────────►│                     │
     │                     │                     │                     │
     │                     │  7. Update last_login_at, login_count     │
     │                     │ ────────────────────►│                     │
     │                     │                     │                     │
     │                     │  8. Generate access token (JWT, 15min)    │
     │                     │ ──────────────────►│                     │
     │                     │                     │                     │
     │                     │  9. Generate refresh token                │
     │                     │     Store hash in D1                      │
     │                     │ ────────────────────►│                     │
     │                     │                     │                     │
     │  10. Set cookies, return user            │                     │
     │ ◄───────────────────│                     │                     │
     │                     │                     │                     │
```

### Token Refresh Flow

```
┌──────────┐          ┌──────────┐          ┌──────────┐
│  Client  │          │  Server  │          │    D1    │
└────┬─────┘          └────┬─────┘          └────┬─────┘
     │                     │                     │
     │  1. Access token expires (or 1 min before)│
     │                     │                     │
     │  2. POST /api/auth/refresh               │
     │     (refresh_token in cookie)            │
     │ ───────────────────►│                     │
     │                     │                     │
     │                     │  3. Hash refresh token
     │                     │     Find in D1 (not revoked, not expired)
     │                     │ ────────────────────►│
     │                     │  ◄──────── valid ───────│
     │                     │                     │
     │                     │  4. Revoke old refresh token
     │                     │ ────────────────────►│
     │                     │                     │
     │                     │  5. Generate new token pair
     │                     │     Store new refresh token
     │                     │ ────────────────────►│
     │                     │                     │
     │  6. Set new cookies │                     │
     │ ◄───────────────────│                     │
     │                     │                     │
```

### OAuth Login Flow

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│  Client  │    │  Server  │    │    KV    │    │  OAuth   │    │    D1    │
└────┬─────┘    └────┬─────┘    └────┬─────┘    └────┬─────┘    └────┬─────┘
     │               │               │               │               │
     │  1. Click "Login with GitHub" │               │               │
     │ ─────────────►│               │               │               │
     │               │               │               │               │
     │               │  2. Generate & store state    │               │
     │               │ ─────────────►│               │               │
     │               │               │               │               │
     │  3. Redirect to GitHub        │               │               │
     │ ◄─────────────│               │               │               │
     │               │               │               │               │
     │ ─────────────────────────────────────────────►│               │
     │               │               │               │               │
     │  4. User authorizes app       │               │               │
     │ ◄─────────────────────────────────────────────│               │
     │               │               │               │               │
     │  5. Redirect to callback with code & state   │               │
     │ ─────────────►│               │               │               │
     │               │               │               │               │
     │               │  6. Verify state              │               │
     │               │ ─────────────►│               │               │
     │               │  ◄──── valid ───│               │               │
     │               │               │               │               │
     │               │  7. Exchange code for token  │               │
     │               │ ─────────────────────────────►│               │
     │               │  ◄──── access_token ─────────│               │
     │               │               │               │               │
     │               │  8. Get user info from provider│              │
     │               │ ─────────────────────────────►│               │
     │               │  ◄──── user info ────────────│               │
     │               │               │               │               │
     │               │  9. Find or create user      │               │
     │               │ ─────────────────────────────────────────────►│
     │               │               │               │               │
     │               │  10. Generate tokens, set cookies             │
     │               │ ─────────────────────────────────────────────►│
     │               │               │               │               │
     │  11. Redirect to destination  │               │               │
     │ ◄─────────────│               │               │               │
     │               │               │               │               │
```

---

## Database Schema

### D1 Tables

#### users
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT,  -- nullable for OAuth users
  role TEXT NOT NULL DEFAULT 'user',
  avatar_url TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  oauth_provider TEXT,
  oauth_provider_id TEXT,
  last_login_at TEXT,
  login_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

#### refresh_tokens
```sql
CREATE TABLE refresh_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  device_info TEXT,
  ip_address TEXT,
  expires_at TEXT NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_used_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### KV Keys

| Key Pattern | Value | TTL |
|-------------|-------|-----|
| `email_code:{email}` | `{code, expires_at, attempts}` | 10 min |
| `oauth_state:{state}` | `{provider, redirect_url, created_at}` | 10 min |
| `rate_limit:{id}:{action}` | `{count, reset_at}` | 1 hour |

---

## Security Considerations

1. **Password Hashing:** bcrypt with salt rounds of 10
2. **Token Storage:** Refresh tokens stored as SHA256 hash
3. **Cookie Security:** HTTPOnly, Secure (production), SameSite=Lax
4. **Rate Limiting:** Per-IP and per-email limits via KV
5. **CSRF Protection:** OAuth state parameter stored in KV
6. **Token Rotation:** Refresh tokens are revoked after use
7. **Captcha:** Required for all authentication actions

---

## Deployment Checklist

### Cloudflare Setup

1. **Create D1 Database:**
```bash
wrangler d1 create dev-wiki-auth
# Update wrangler.toml with database_id
```

2. **Create KV Namespace:**
```bash
wrangler kv:namespace create AUTH_KV
wrangler kv:namespace create AUTH_KV --preview
# Update wrangler.toml with namespace IDs
```

3. **Run Migrations:**
```bash
wrangler d1 execute dev-wiki-auth --file=server/db/schema.sql
```

4. **Set Secrets:**
```bash
wrangler secret put JWT_SECRET
wrangler secret put GITHUB_CLIENT_ID
wrangler secret put GITHUB_CLIENT_SECRET
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put RESEND_API_KEY
wrangler secret put MONGODB_URI
```

### OAuth App Setup

**GitHub:**
1. Go to GitHub Developer Settings > OAuth Apps
2. Create new OAuth App
3. Set callback URL: `https://yourdomain.com/api/auth/oauth/github/callback`

**Google:**
1. Go to Google Cloud Console > APIs & Services > Credentials
2. Create OAuth 2.0 Client ID
3. Set authorized redirect URI: `https://yourdomain.com/api/auth/oauth/google/callback`
