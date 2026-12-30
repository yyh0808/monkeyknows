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

## ⚠️ Deployment Requirements

### Wrangler Version

**VPC Service Binding requires wrangler >= 4.0**

```bash
# Check your wrangler version
npx wrangler --version

# If version < 4.0, upgrade wrangler
npm install wrangler@4 --save-dev

# Then deploy
npx wrangler deploy
```

### Re-login for VPC Permissions

If deploying with VPC Service Binding fails, you may need to re-login to get `connectivity:admin` scope:

```bash
npx wrangler login
# Complete OAuth in browser
npx wrangler deploy
```

### Manual Deployment Checklist

1. **Ensure wrangler is v4+**: `npx wrangler --version`
2. **Login with correct permissions**: `npx wrangler login`
3. **Set required secrets** (if not already set):
   ```bash
   npx wrangler secret put JWT_SECRET
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put WEBSERVER_API_READ_KEY
   npx wrangler secret put WEBSERVER_API_WRITE_KEY
   ```
4. **Deploy**: `npx wrangler deploy`
5. **Verify**: Check that VPC_SERVICE binding appears in deployment output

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
- `WEBSERVER_API_READ_KEY` - API key for read operations (via Tunnel to webserver)
- `WEBSERVER_API_WRITE_KEY` - API key for write operations (via Tunnel to webserver)

### MongoDB via VPC Service Binding (推荐)

使用 Cloudflare VPC Service Binding 安全访问 Tunnel 内的 webserver：

```toml
# wrangler.toml
[vars]
# 内网 webserver 地址（VPC Service 会路由到 Tunnel）
WEBSERVER_API_URL = "http://192.168.10.65:8080"  # 或 "http://localhost:8080"

# VPC Service Binding - 用于访问 Cloudflare Tunnel 内的服务
[[vpc_services]]
binding = "VPC_SERVICE"
service_id = "<YOUR_VPC_SERVICE_ID>"  # 从 Cloudflare Dashboard 获取
remote = true  # 启用远程绑定以支持本地开发
```

```bash
# 设置 API 密钥
npx wrangler secret put WEBSERVER_API_READ_KEY
npx wrangler secret put WEBSERVER_API_WRITE_KEY
```

#### 创建 VPC Service

1. 登录 Cloudflare Dashboard
2. 进入 **Zero Trust** > **Networks** > **Services**
3. 创建新的 VPC Service，配置目标为你的 Tunnel
4. 复制 Service ID 到 wrangler.toml

#### 架构

```
Nuxt Pages --> CF Worker --> VPC Service Binding --> CF Tunnel --> Webserver (FastAPI:8080) --> MongoDB
```

### MongoDB via 公网 Tunnel (不推荐)

如果不使用 VPC Service Binding，也可以直接通过公网 Tunnel 域名访问：

```toml
# wrangler.toml
[vars]
WEBSERVER_API_URL = "https://api.internal.example.com"  # Tunnel 公网域名
```

⚠️ 注意：这种方式绕过了 VPC 的安全性，不推荐用于生产环境。

## API Endpoints

### Entry Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/entries` | List entries (with optional filters) |
| GET | `/api/entries/search` | Search entries |
| GET | `/api/entries/random` | Get random entry |
| GET | `/api/entries/:slug` | Get single entry |
| POST | `/api/entries` | Create new entry |
| PUT | `/api/entries/:slug` | Update entry |
| GET | `/api/categories` | Get categories with counts |

### Tutorial Endpoints (MongoDB only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tutorials` | List tutorial topics |
| GET | `/api/tutorials/:topic` | Get topic detail with articles |
| GET | `/api/tutorials/:topic/:slug` | Get article detail with navigation |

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

### Step 6: Connect Worker to Webserver

配置 Worker 通过 Tunnel 访问 webserver API：

```toml
# wrangler.toml
[vars]
WEBSERVER_API_URL = "https://api.internal.example.com"
```

```bash
# 设置 API 密钥（与 webserver 的 .env 中配置一致）
wrangler secret put WEBSERVER_API_READ_KEY
wrangler secret put WEBSERVER_API_WRITE_KEY
```

Worker 会自动检测配置，当 `WEBSERVER_API_URL` 存在时使用 MongoDB，否则回退到 KV 存储。

### 架构图

```
前端 (Nuxt) --> CF Worker --> CF Tunnel --> Webserver (FastAPI:8080) --> MongoDB 副本集
```

---

## Troubleshooting

### Common Errors

#### `error code: 1003` or `dns_error`

VPC Service Binding 配置问题：

1. 检查 `wrangler.toml` 中的 `service_id` 是否正确
2. 确保 VPC Service 在 Cloudflare Dashboard 中已正确创建
3. 重新登录获取权限：`npx wrangler login`

#### `Unknown error` 或 500 错误

Webserver 连接问题：

1. 检查 `WEBSERVER_API_URL` 是否指向正确的内网地址
2. 确保 webserver 正在运行
3. 检查 `WEBSERVER_API_READ_KEY` secret 是否设置正确
4. 查看 Worker 日志：`npx wrangler tail`

#### `Unexpected fields found: vpc_services`

Wrangler 版本过低：

```bash
npm install wrangler@4 --save-dev
npx wrangler deploy
```

#### `Authentication error` 或 `missing OAuth scopes`

需要重新登录获取 `connectivity:admin` 权限：

```bash
npx wrangler login
```

### Viewing Logs

```bash
# 实时查看 Worker 日志
npx wrangler tail --format=pretty

# 在另一个终端测试 API
curl https://api.monkeyknows.wiki/api/categories
```

---

## Security Notes

1. **Never commit secrets** - Use `wrangler secret put` for sensitive values
2. **VPC is secure** - Traffic through VPC Service Binding never leaves Cloudflare's network
3. **Tunnel is secure** - All traffic is encrypted end-to-end
4. **No open ports** - Tunnel uses outbound connections only
5. **JWT validation** - Write operations should validate tokens (implement as needed)
6. **Turnstile verification** - All email endpoints require Turnstile token verification
7. **Rate limiting** - Email endpoints have built-in rate limiting via KV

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