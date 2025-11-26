# Cloudflare Workers 部署指南

本指南将帮助你将 **猴子都能懂的开发者百科** 部署到 Cloudflare Workers 上。

## 📋 部署概览

**数据库架构**：

- **认证数据（D1）**: 用户账号、登录信息、JWT令牌
- **内容数据（db.json）**: Wiki词条、版本历史（临时方案，直到MongoDB配置完成）

**部署目标**：

1. ✅ Nuxt应用部署到Cloudflare Workers
2. ✅ D1数据库用于用户认证
3. ✅ db.json文件转移到Cloudflare KV或R2存储
4. ✅ 环境变量和密钥配置

---

## 🚀 前置要求

### 1. 安装工具

```bash
# 安装 Wrangler CLI
npm install -g wrangler

# 登录 Cloudflare 账户
wrangler login
```

### 2. Cloudflare 账户设置

- 注册/登录 [Cloudflare](https://dash.cloudflare.com/)
- 确保有 Workers 付费计划（或免费计划，但有限制）
- 记录你的 Account ID（在仪表板可见）

---

## 📦 步骤一：配置 Wrangler

### 1. 更新 `wrangler.toml`

当前项目已包含 `wrangler.toml` 配置文件。需要更新以下内容：

```toml
name = "dev-wiki-website"
compatibility_date = "2024-01-01"
node_compat = true  # 启用 Node.js 兼容性

# D1 Database binding for authentication
[[d1_databases]]
binding = "DB"
database_name = "dev-wiki-auth"
database_id = ""  # 将在步骤二中填写

# KV Namespace for storing db.json content
[[kv_namespaces]]
binding = "CONTENT_KV"
id = ""  # 将在步骤三中填写

# Environment variables
[vars]
AUTH_DB_TYPE = "d1"
CONTENT_DB_TYPE = "json"  # 使用 JSON 而不是 MongoDB
ACCESS_TOKEN_EXPIRES = "900"
REFRESH_TOKEN_EXPIRES = "604800"

# Secrets will be added via CLI
```

**关键变更说明**：

- `CONTENT_DB_TYPE = "json"` - 使用JSON文件而不是MongoDB
- 添加 `CONTENT_KV` binding - 用于存储db.json内容
- 移除了MongoDB相关配置（暂时）

---

## 🗄️ 步骤二：创建并配置 D1 数据库

### 1. 创建 D1 数据库

```bash
# 创建名为 dev-wiki-auth 的 D1 数据库
wrangler d1 create dev-wiki-auth
```

**输出示例**：

```
✅ Successfully created D1 database!

[[d1_databases]]
binding = "DB"
database_name = "dev-wiki-auth"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

### 2. 复制 database_id 到 wrangler.toml

将输出的 `database_id` 复制到 `wrangler.toml` 中：

```toml
[[d1_databases]]
binding = "DB"
database_name = "dev-wiki-auth"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"  # 替换为你的实际ID
```

### 3. 初始化数据库表结构

项目已包含 `server/db/schema.sql` 文件。运行以下命令初始化数据库：

```bash
# 执行 schema.sql 在 D1 数据库中创建表
wrangler d1 execute dev-wiki-auth --file=./server/db/schema.sql
```

### 4. 验证数据库创建

```bash
# 列出所有表
wrangler d1 execute dev-wiki-auth --command="SELECT name FROM sqlite_master WHERE type='table';"
```

**预期输出**：

```
users
refresh_tokens
login_attempts
password_reset_tokens
```

---

## 📁 步骤三：配置 KV Namespace 存储 db.json

由于Cloudflare Workers不支持直接读取文件系统，我们需要将 `db.json` 存储到 KV 中。

### 1. 创建 KV Namespace

```bash
# 创建生产环境 KV
wrangler kv:namespace create CONTENT_KV

# 创建预览环境 KV
wrangler kv:namespace create CONTENT_KV --preview
```

**输出示例**：

```
✅ Success!
Add the following to your wrangler.toml:
[[kv_namespaces]]
binding = "CONTENT_KV"
id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
preview_id = "yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy"
```

### 2. 更新 wrangler.toml

```toml
# Production KV
[[kv_namespaces]]
binding = "CONTENT_KV"
id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"  # 替换

# Preview KV
[[kv_namespaces]]
binding = "CONTENT_KV"
preview_id = "yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy"  # 替换
```

### 3. 上传 db.json 到 KV

```bash
# 方法 1: 使用 binding 名称（推荐，需要在项目目录中）
wrangler kv key put "db.json" --binding=CONTENT_KV --path=./db.json

# 方法 2: 使用 namespace-id 直接上传
wrangler kv key put "db.json" --namespace-id=YOUR_KV_ID --path=./db.json

# 方法 3: 通过管道上传（如果上述方法不工作）
cat db.json | wrangler kv key put "db.json" --binding=CONTENT_KV
```

**验证上传**：

```bash
wrangler kv key get "db.json" --binding=CONTENT_KV
```

**替代方案 - 通过 Dashboard 上传**：

1. 访问 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Workers & Pages → KV → 选择你的 namespace
3. Add entry: Key=`db.json`, Value=复制db.json内容
4. Save

> **重要提示**: 每次更新 db.json 内容后，需要重新运行此命令更新 KV 中的数据。

---

## 🔧 步骤四：更新代码以支持 KV 存储

### 1. 修改 `server/utils/jsonDb.ts`

需要更新该文件以支持从 KV 读取数据：

```typescript
// server/utils/jsonDb.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Check if running in Cloudflare Workers
const isCloudflare = typeof process === 'undefined' || !process.cwd

let cachedDb: any = null

async function initDb(event?: any): Promise<any> {
  // In Cloudflare Workers, read from KV
  if (isCloudflare && event?.context?.cloudflare?.env?.CONTENT_KV) {
    if (!cachedDb) {
      const dbString = await event.context.cloudflare.env.CONTENT_KV.get('db.json')
      cachedDb = JSON.parse(dbString || '{"users":[],"entries":[],"versions":[]}')
    }
    return cachedDb
  }
  
  // Local development - read from file
  const ROOT_DIR = resolve(process.cwd())
  const DB_PATH = resolve(ROOT_DIR, 'db.json')
  
  if (!existsSync(DB_PATH)) {
    const initialDb = { users: [], entries: [], versions: [] }
    writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2))
    return initialDb
  }
  return JSON.parse(readFileSync(DB_PATH, 'utf-8'))
}

// Export modified functions that accept event
export const db = {
  read: (event?: any) => initDb(event),
  
  // WARNING: Write operations not supported in Cloudflare Workers KV
  // KV is read-only for db.json content
  write: (data: any, event?: any) => {
    if (isCloudflare) {
      console.warn('[jsonDb] Write operations not supported in Cloudflare Workers')
      return
    }
    writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
  },
  
  // ... rest of the methods need to accept event parameter
}
```

> **注意**: 在Workers环境中，db.json将是**只读的**。如果需要修改内容，需要手动更新KV或使用MongoDB。

---

## 🔐 步骤五：配置环境变量和密钥

### 1. 设置密钥（Secrets）

Cloudflare Secrets 是加密存储的环境变量：

```bash
# JWT密钥 - 用于签名token
wrangler secret put JWT_SECRET
# 输入提示后，输入一个强密钥，如: openssl rand -base64 32

# 如果使用 OAuth (可选)
wrangler secret put GITHUB_CLIENT_ID
wrangler secret put GITHUB_CLIENT_SECRET
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET

# 如果使用邮件服务 (可选)
wrangler secret put RESEND_API_KEY
```

### 2. 验证密钥设置

```bash
# 列出所有已设置的密钥
wrangler secret list
```

---

## 🏗️ 步骤六：构建和部署

### 1. 安装依赖

```bash
npm install
```

### 2. 本地预览测试

```bash
# 使用 wrangler 进行本地开发
npm run build
wrangler dev
```

### 3. 部署到 Cloudflare Workers

```bash
# 构建生产版本
npm run build

# 部署
wrangler deploy
```

**部署成功后，你会看到**：

```
✅ Deployed successfully!
https://dev-wiki-website.YOUR_SUBDOMAIN.workers.dev
```

---

## 🧪 步骤七：验证部署

### 1. 测试认证功能

访问你的Worker URL：`https://dev-wiki-website.YOUR_SUBDOMAIN.workers.dev`

**测试步骤**：

1. 访问注册页面: `/auth/register`
2. 创建新账户
3. 尝试登录: `/auth/login`
4. 访问个人资料: `/user/profile`

### 2. 检查 D1 数据

```bash
# 查看用户表
wrangler d1 execute dev-wiki-auth --command="SELECT * FROM users LIMIT 5;"

# 查看刷新令牌
wrangler d1 execute dev-wiki-auth --command="SELECT * FROM refresh_tokens LIMIT 5;"
```

### 3. 检查 KV 数据

```bash
# 查看 KV 中的 db.json
wrangler kv:key get --binding=CONTENT_KV "db.json"
```

---

## 📝 步骤八：配置自定义域名（可选）

### 1. 在 Cloudflare Dashboard

1. 进入 **Workers & Pages**
2. 选择你的 Worker (`dev-wiki-website`)
3. 点击 **Settings** → **Triggers** → **Custom Domains**
4. 添加你的域名（如 `wiki.example.com`）

### 2. DNS 配置

Cloudflare 会自动配置 DNS 记录。

---

## 🔄 日常更新流程

### 更新应用代码

```bash
npm run build
wrangler deploy
```

### 更新 db.json 内容

```bash
# 本地修改 db.json 后
wrangler kv:key put --binding=CONTENT_KV "db.json" --path=./db.json

# 可选：重启 Worker 以清除缓存
wrangler deploy
```

### 更新 D1 数据库

```bash
# 直接执行 SQL
wrangler d1 execute dev-wiki-auth --command="UPDATE users SET role='admin' WHERE email='admin@example.com';"

# 或执行 SQL 文件
wrangler d1 execute dev-wiki-auth --file=./migration.sql
```

---

## ⚠️ 重要限制和注意事项

### Cloudflare Workers 限制

1. **CPU 时间限制**: 每个请求最多 50ms (付费计划) 或 10ms (免费计划)
2. **KV 限制**:
   - 单个值最大 25MB
   - 免费计划: 100,000 次读取/天，1,000 次写入/天
3. **D1 限制**:
   - 免费计划: 100,000 次读取/天，50,000 次写入/天

### db.json 临时方案的局限

1. **只读**: 在 Workers 环境中，db.json 是只读的
2. **更新麻烦**: 每次更新需要手动上传到 KV
3. **建议**: 尽快迁移到 MongoDB 或使用 D1 存储内容数据

### 迁移到 MongoDB

一旦 MongoDB 配置完成：

1. 更新 `wrangler.toml`:

   ```toml
   [vars]
   CONTENT_DB_TYPE = "mongodb"
   ```

2. 添加 MongoDB 密钥:

   ```bash
   wrangler secret put MONGODB_URI
   ```

3. 重新部署:

   ```bash
   wrangler deploy
   ```

---

## 🐛 故障排查

### 问题：部署失败

```bash
# 查看详细日志
wrangler tail

# 查看最近的部署日志
wrangler deployments list
```

### 问题：D1 连接失败

```bash
# 验证 D1 binding
wrangler d1 list

# 测试 D1 查询
wrangler d1 execute dev-wiki-auth --command="SELECT 1;"
```

### 问题：KV 数据读取失败

```bash
# 列出所有 KV keys
wrangler kv:key list --binding=CONTENT_KV

# 验证 db.json 存在
wrangler kv:key get --binding=CONTENT_KV "db.json"
```

### 问题：环境变量未生效

```bash
# 检查已设置的 secrets
wrangler secret list

# 重新部署
wrangler deploy
```

---

## 📚 参考资源

- [Nuxt on Cloudflare](https://nuxt.com/deploy/cloudflare)
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Cloudflare D1 Docs](https://developers.cloudflare.com/d1/)
- [Cloudflare KV Docs](https://developers.cloudflare.com/kv/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)

---

## 🎯 下一步

部署成功后，你可以：

1. ✅ 配置自定义域名
2. ✅ 设置 Cloudflare Analytics 监控流量
3. ✅ 配置 Cloudflare CDN 加速静态资源
4. ✅ 实施 Rate Limiting 防止滥用
5. ✅ 迁移到 MongoDB 以支持动态内容更新

---

**祝部署顺利！** 🚀

如有问题，请参考故障排查部分或查看 Cloudflare 官方文档。
