# 生产环境部署指南

本文档详细说明如何将 Dev Wiki 项目部署到 Cloudflare Pages 和 Worker，并确保所有数据源正确配置。

## 架构概述

```
用户浏览器
    ↓
Cloudflare Pages (Nuxt SSR)
    ↓
Cloudflare Worker (API 中间层)
    ↓
Webserver (MongoDB) ← 通过 CF Tunnel 连接
```

## 部署前准备

### 1. 检查数据库

确保 MongoDB 中已有数据：

```bash
# 检查教程数据
mongosh mongodb://localhost:27017/monkey-knows-wiki

# 在 MongoDB shell 中执行
use monkey-knows-wiki
db.tutorials_topics.countDocuments()  // 应该 > 0
db.tutorials_articles.countDocuments()  // 应该 > 0
db.entries.countDocuments()  // 应该 > 0
```

如果没有数据，参考 `webserver/IMPORT_DATA.md` 导入数据。

### 2. 启动 Webserver

Webserver 必须运行才能提供 MongoDB 数据：

```bash
cd webserver
npm install
npm run dev  # 开发环境
# 或
npm start    # 生产环境 (PM2)
```

验证 Webserver 正常运行：

```bash
curl http://localhost:5001/api/tutorials
```

### 3. 配置 Cloudflare Tunnel

Tunnel 用于将 Worker 连接到内网的 Webserver：

```bash
# 安装 cloudflared
brew install cloudflare/cloudflare/cloudflared  # macOS
# 或从 https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/

# 登录
cloudflared tunnel login

# 创建 Tunnel (如果还没有)
cloudflared tunnel create dev-wiki-tunnel

# 配置 Tunnel (编辑 ~/.cloudflared/config.yml)
tunnel: <tunnel-id>
credentials-file: /Users/<username>/.cloudflared/<tunnel-id>.json

ingress:
  - hostname: devlab.monkeyknows.wiki
    service: http://localhost:5001
  - service: http_status:404

# 路由到域名
cloudflared tunnel route dns dev-wiki-tunnel devlab.monkeyknows.wiki

# 启动 Tunnel
cloudflared tunnel run dev-wiki-tunnel
```

验证 Tunnel 正常工作：

```bash
curl https://devlab.monkeyknows.wiki/api/tutorials
```

## 部署步骤

### Step 1: 部署 Cloudflare Worker

Worker 作为 API 中间层，连接 Nuxt 和 Webserver。

#### 1.1 设置环境变量

编辑 `worker/wrangler.toml`，确保 `WEBSERVER_API_URL` 指向 Tunnel 域名：

```toml
WEBSERVER_API_URL = "https://devlab.monkeyknows.wiki"
```

#### 1.2 设置 Secrets

Worker 需要以下 secrets 才能访问 Webserver：

```bash
cd worker

# 设置 Webserver API 密钥 (与 webserver/.env 中的密钥一致)
wrangler secret put WEBSERVER_API_READ_KEY
# 输入与 webserver/.env 中 API_READ_KEY 相同的值

wrangler secret put WEBSERVER_API_WRITE_KEY
# 输入与 webserver/.env 中 API_WRITE_KEY 相同的值

# 设置 JWT secret (与 Nuxt 的 JWT_SECRET 一致)
wrangler secret put JWT_SECRET

# (可选) 设置 Turnstile secret
wrangler secret put TURNSTILE_SECRET_KEY
```

**重要**: 如果没有设置 `WEBSERVER_API_READ_KEY`，Worker 会回退到 KV 存储，导致数据为空！

#### 1.3 部署 Worker

```bash
cd worker
npm install
npm run deploy
```

验证 Worker 正常工作：

```bash
# 应该返回教程列表
curl https://api.monkeyknows.wiki/api/tutorials

# 应该返回 wiki 条目
curl https://api.monkeyknows.wiki/api/entries
```

### Step 2: 部署 Cloudflare Pages

Pages 运行 Nuxt SSR 应用，通过 Worker API 获取数据。

#### 2.1 在 Cloudflare Dashboard 设置环境变量

访问 Cloudflare Pages 项目设置 → Environment Variables，添加以下变量：

**生产环境 (Production)**:

```
NUXT_PUBLIC_WORKER_API_URL=https://api.monkeyknows.wiki
JWT_SECRET=<your-jwt-secret>
GITHUB_PAT=<your-github-pat>
GITHUB_REPO_OWNER=<your-repo-owner>
GITHUB_REPO_NAME=<your-repo-name>
NUXT_PUBLIC_TURNSTILE_SITE_KEY=<your-turnstile-site-key>
TURNSTILE_SECRET_KEY=<your-turnstile-secret-key>
NUXT_PUBLIC_GOOGLE_ANALYTICS_ID=<your-ga-id>
```

**预览环境 (Preview)**: 同上

**重要环境变量说明**:

- `NUXT_PUBLIC_WORKER_API_URL`: **必需**，指向 Worker 的 URL。如果未设置，Nuxt 会使用 KV 存储，导致数据为空！
- `JWT_SECRET`: 必需，用于 JWT 验证
- 其他变量根据功能需求设置

#### 2.2 部署到 Cloudflare Pages

**方式 1: 通过 Git 自动部署**

推送代码到 GitHub，Cloudflare Pages 会自动构建和部署：

```bash
git add .
git commit -m "feat: production deployment"
git push origin main
```

**方式 2: 手动部署**

```bash
npm run build
npx wrangler pages deploy dist
```

#### 2.3 验证部署

访问你的网站：

```bash
# 应该显示教程列表
https://monkeyknows.wiki/tutorials

# 应该显示具体教程
https://monkeyknows.wiki/tutorials/tailwind-css

# 应该显示 wiki 条目
https://monkeyknows.wiki
```

## 故障排查

### 问题 1: 教程列表为空

**症状**: `/tutorials` 页面没有内容

**原因**:
1. Pages 没有设置 `NUXT_PUBLIC_WORKER_API_URL` 环境变量
2. Worker 没有设置 `WEBSERVER_API_READ_KEY` secret
3. Webserver 没有运行
4. Cloudflare Tunnel 没有运行
5. MongoDB 中没有数据

**排查步骤**:

1. 检查 Cloudflare Pages 日志 (实时日志):
   ```
   访问 Cloudflare Dashboard → Pages → 项目 → Logs
   查找 "[Worker API] Config check" 日志
   ```

2. 检查 Worker 日志:
   ```bash
   # 查看 Worker 日志
   wrangler tail

   # 访问 API，观察日志输出
   curl https://api.monkeyknows.wiki/api/tutorials
   ```

3. 检查 Webserver:
   ```bash
   # 确保 Webserver 运行中
   curl http://localhost:5001/api/tutorials

   # 通过 Tunnel 访问
   curl https://devlab.monkeyknows.wiki/api/tutorials
   ```

4. 检查 MongoDB:
   ```bash
   mongosh mongodb://localhost:27017/monkey-knows-wiki
   db.tutorials_topics.find()
   ```

### 问题 2: 代码块渲染异常

**症状**: 教程详情页的代码块样式错乱

**原因**: Shiki 在 SSR 时加载失败，或样式未正确应用

**解决方案**:
- 已修复：代码块现在只在客户端渲染，避免 SSR 问题
- 如果仍有问题，检查浏览器控制台错误

### 问题 3: Worker API 返回 503

**症状**: `curl https://api.monkeyknows.wiki/api/tutorials` 返回 503

**原因**: Worker 配置了 `WEBSERVER_API_URL` 但无法连接到 Webserver

**排查**:
1. 确认 Tunnel 正常运行: `curl https://devlab.monkeyknows.wiki/health`
2. 确认 Webserver 正常运行: `curl http://localhost:5001/health`
3. 检查 Worker secrets 是否设置: `wrangler secret list`

### 问题 4: KV 回退但数据为空

**症状**: 日志显示 "Falling back to KV storage" 但返回空数组

**原因**: KV 中没有数据（数据都在 MongoDB）

**解决方案**:
- **推荐**: 修复 Worker → Webserver 连接，使用 MongoDB
- **备选**: 将数据导入 KV（不推荐，数据会过时）

## 环境变量清单

### Cloudflare Pages (.env 本地 / Dashboard 生产)

| 变量名 | 必需 | 说明 |
|--------|------|------|
| `NUXT_PUBLIC_WORKER_API_URL` | ✅ | Worker API 地址，如 `https://api.monkeyknows.wiki` |
| `JWT_SECRET` | ✅ | JWT 密钥，与 Worker 一致 |
| `GITHUB_PAT` | ❌ | GitHub Personal Access Token |
| `GITHUB_REPO_OWNER` | ❌ | GitHub 仓库所有者 |
| `GITHUB_REPO_NAME` | ❌ | GitHub 仓库名称 |
| `NUXT_PUBLIC_TURNSTILE_SITE_KEY` | ❌ | Turnstile 网站密钥 |
| `TURNSTILE_SECRET_KEY` | ❌ | Turnstile 服务端密钥 |
| `NUXT_PUBLIC_GOOGLE_ANALYTICS_ID` | ❌ | Google Analytics ID |

### Cloudflare Worker (wrangler.toml + secrets)

**wrangler.toml**:
```toml
WEBSERVER_API_URL = "https://devlab.monkeyknows.wiki"
ALLOWED_ORIGINS = "http://localhost:3000,https://monkeyknows.wiki"
SENDER_EMAIL = "monkeyknows@monkeyknows.wiki"
SENDER_NAME = "Monkey Knows Wiki"
CONTACT_EMAIL = "contact@monkeyknows.wiki"
```

**Secrets (通过 `wrangler secret put` 设置)**:

| Secret 名 | 必需 | 说明 |
|-----------|------|------|
| `WEBSERVER_API_READ_KEY` | ✅ | Webserver 读取密钥 |
| `WEBSERVER_API_WRITE_KEY` | ✅ | Webserver 写入密钥 |
| `JWT_SECRET` | ✅ | JWT 密钥，与 Pages 一致 |
| `TURNSTILE_SECRET_KEY` | ❌ | Turnstile 验证密钥 |

### Webserver (.env)

```env
MONGODB_URI=mongodb://localhost:27017/monkey-knows-wiki
API_READ_KEY=<your-read-key>
API_WRITE_KEY=<your-write-key>
PORT=5001
```

## 开发 vs 生产环境

### 开发环境

- Nuxt 直接连接到本地 MongoDB 或 KV
- 不需要 Worker
- 不需要 Tunnel
- 使用 `.env` 文件配置

### 生产环境

- Nuxt (Pages) → Worker → Webserver (MongoDB)
- **必需** Worker API
- **必需** Tunnel (连接 Worker 和 Webserver)
- 在 Cloudflare Dashboard 配置环境变量

## 总结

生产环境正常工作的**必要条件**：

1. ✅ MongoDB 中有数据
2. ✅ Webserver 运行中 (本地或服务器)
3. ✅ Cloudflare Tunnel 运行中
4. ✅ Worker 部署 + 设置了 `WEBSERVER_API_READ_KEY` secret
5. ✅ Pages 部署 + 设置了 `NUXT_PUBLIC_WORKER_API_URL` 环境变量

如果以上任何一项未满足，数据都可能为空！

## 快速检查脚本

```bash
#!/bin/bash

echo "检查部署状态..."

# 1. 检查 MongoDB
echo "\n1. 检查 MongoDB"
mongosh mongodb://localhost:27017/monkey-knows-wiki --eval "db.tutorials_topics.countDocuments()" --quiet

# 2. 检查 Webserver
echo "\n2. 检查 Webserver (本地)"
curl -s http://localhost:5001/health | jq .

# 3. 检查 Tunnel
echo "\n3. 检查 Tunnel"
curl -s https://devlab.monkeyknows.wiki/health | jq .

# 4. 检查 Worker
echo "\n4. 检查 Worker"
curl -s https://api.monkeyknows.wiki/api/tutorials | jq '.total'

# 5. 检查 Pages
echo "\n5. 检查 Pages"
curl -s https://monkeyknows.wiki/api/tutorials | jq '.total'

echo "\n所有检查完成！"
```

保存为 `check-deployment.sh`，运行 `bash check-deployment.sh` 快速检查所有服务状态。
