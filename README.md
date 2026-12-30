# 猴子都能懂的开发者百科

一个面向开发者的技术百科网站 - 简单、直接、专注代码。

## ✨ 功能特性

- 🔐 **用户认证系统**：基于 JWT 的安全登录和注册
- 📝 **Wiki 词条管理**：创建、编辑技术文档并支持版本控制
- 🔍 **智能搜索**：通过标题、标签或内容快速查找词条
- 📚 **版本历史**：追踪变更记录，支持回滚到历史版本
- 🎨 **现代化 UI**：基于 Nuxt UI 和 Tailwind CSS 构建
- 🎯 **分类浏览**：按技术栈分类（前端、后端、DevOps 等）
- 🏷️ **标签系统**：通过标签关联和发现相关内容
- 🌓 **深色模式**：完整支持深色主题

## 🏗️ 技术架构

本项目采用**双数据库架构**：

- **认证数据**：SQLite (本地开发) / Cloudflare D1 (生产环境)
- **内容数据**：JSON 文件 (本地开发) / MongoDB (生产环境)

详细架构说明请参阅 [数据库架构文档](./docs/DATABASE_ARCHITECTURE.md)
测试账号
Admin: <admin@example.com> / password
User: <user@example.com> / password

## 📦 技术栈

### 核心框架

- **[Nuxt 3](https://nuxt.com/)** `^3.12.0` - Vue.js 全栈框架
- **[Vue 3](https://vuejs.org/)** `^3.5.24` - 渐进式 JavaScript 框架
- **[Nuxt UI](https://ui.nuxt.com/)** `^2.18.0` - Nuxt UI 组件库
- **[Tailwind CSS](https://tailwindcss.com/)** `^3.4.1` - 实用优先的 CSS 框架

### 状态管理与路由

- **[Pinia](https://pinia.vuejs.org/)** `^3.0.4` - Vue 状态管理
- **[Vue Router](https://router.vuejs.org/)** `^4.6.3` - 官方路由

### 数据库

- **[better-sqlite3](https://github.com/WiseLibs/better-sqlite3)** `^9.0.0` - 本地 SQLite
- **[MongoDB](https://www.mongodb.com/)** `^6.3.0` - 生产内容数据库

### 认证与安全

- **[bcrypt](https://github.com/kelektiv/node.bcrypt.js)** `^6.0.0` - 密码哈希
- **[jsonwebtoken](https://github.com/auth0/node-jsonwebtoken)** `^9.0.2` - JWT 令牌生成

### Markdown 解析

- **[markdown-it](https://github.com/markdown-it/markdown-it)** `^14.1.0` - Markdown 渲染引擎

### 字体

- **[Nuxt Fonts](https://fonts.nuxtjs.org/)** `^0.12.1` - 字体优化
- **[Space Mono](https://fonts.google.com/specimen/Space+Mono)** - 等宽字体（本地加载）

## ⚙️ 开发环境要求

- Node.js 18+ 和 npm
- （可选）MongoDB - 生产环境内容存储
- （可选）Cloudflare 账户 - 用于 D1 部署

## 🚀 快速开始

部署命令：npm run deploy
编译命令：npm run build
开发命令：npm run dev

### 1. 克隆并安装依赖

```bash
git clone <repository-url>
cd dev-wiki-website
npm install
```

### 2. 环境配置

复制示例环境变量文件：

```bash
cp .env.example .env
```

编辑 `.env` 配置：

```env
# JWT 密钥（必填 - 请务必修改！）
JWT_SECRET=your-super-secret-jwt-key-change-this

# UI 配置
NUXT_UI_COLOR_MODE=dark

# 数据库配置
# 本地开发使用以下默认配置即可：
AUTH_DB_TYPE=sqlite
AUTH_DB_PATH=./auth.db
CONTENT_DB_TYPE=json

# JWT 令牌过期时间（秒）
ACCESS_TOKEN_EXPIRES=900       # 15 分钟
REFRESH_TOKEN_EXPIRES=604800   # 7 天
```

### 3. 启动开发服务器

```bash
npm run dev
```

应用将在 `http://localhost:3000` 运行

### 4. （可选）迁移现有数据

如果你有 `db.json` 中的现有用户数据：

```bash
npm run migrate
```

此命令会将用户迁移到 SQLite，同时保留词条和版本数据在 `db.json` 中。

## 📁 项目结构

```
.
├── server/                 # 服务端目录
│   ├── api/               # API 端点
│   │   ├── auth/         # 认证相关 API
│   │   └── entries/      # Wiki 词条 API
│   ├── db/               # 数据库 Schema
│   │   └── schema.sql    # SQLite/D1 数据表结构
│   └── utils/            # 数据库适配器
│       ├── sqliteDb.ts   # SQLite 适配器
│       ├── d1Db.ts       # Cloudflare D1 适配器
│       ├── mongoDb.ts    # MongoDB 适配器
│       ├── jsonDb.ts     # JSON 文件适配器
│       └── dbAdapter.ts  # 数据库抽象层
├── pages/                 # Nuxt 页面（自动路由）
├── components/            # Vue 组件
│   ├── App/              # 全局组件（Navbar, Footer）
│   ├── auth/             # 认证组件
│   └── home/             # 首页组件
├── layouts/               # 页面布局
├── stores/                # Pinia 状态管理
├── assets/                # 静态资源
│   └── css/              # 全局样式
├── public/                # 公共静态文件
│   └── fonts/            # 字体文件
├── docs/                  # 项目文档
└── scripts/               # 工具脚本
```

## 🛠️ NPM 脚本

```bash
npm run dev       # 启动开发服务器
npm run build     # 生产环境构建
npm run preview   # 预览生产构建
npm run migrate   # 从 JSON 迁移用户到 SQLite
npm run generate  # 生成静态站点
```

## 🗄️ 数据库配置

### 本地开发（默认）

- **认证数据**：SQLite 数据库 `./auth.db`
- **内容数据**：JSON 文件 `./db.json`

无需额外配置，直接运行 `npm run dev` 即可！

### 生产环境使用 MongoDB

更新 `.env` 配置：

```env
AUTH_DB_TYPE=sqlite        # 或 'd1' 用于 Cloudflare
CONTENT_DB_TYPE=mongodb
MONGODB_URI=mongodb://your-mongodb-uri
```

### 树莓派 MongoDB 集群备注

生产内容数据库使用内网树莓派 MongoDB 副本集，副本集名称固定为 `rs0`。后续开发和排障时，统一使用固定的 `7x` 地址，不要把项目配置改到临时 DHCP 地址。

固定节点：

- `192.168.10.71:27017` - MongoDB 节点 1
- `192.168.10.72:27017` - MongoDB 节点 2
- `192.168.10.73:27017` - MongoDB 节点 3

连接串格式：

```env
MONGODB_URI=mongodb://<user>:<password>@192.168.10.71:27017,192.168.10.72:27017,192.168.10.73:27017/dev_wiki?replicaSet=rs0&authSource=dev_wiki
```

内网 webserver 部署机：

- 主机：`192.168.10.65`
- 服务：`dev-wiki-webserver.service`
- 配置文件：`/var/www/dev-wiki-webserver/.env`
- 该 `.env` 中的 `MONGODB_URI` 也必须保持指向 `192.168.10.71,192.168.10.72,192.168.10.73`

常用验证命令：

```bash
for ip in 192.168.10.71 192.168.10.72 192.168.10.73; do
   printf '%s ssh=' "$ip"
   nc -z -G 2 "$ip" 22 >/dev/null 2>&1 && printf 'open ' || printf 'closed '
   printf 'mongo='
   nc -z -G 2 "$ip" 27017 >/dev/null 2>&1 && echo open || echo closed
done

mongosh --quiet "mongodb://192.168.10.71:27017,192.168.10.72:27017,192.168.10.73:27017/dev_wiki?replicaSet=rs0&serverSelectionTimeoutMS=15000" \
   --eval 'printjson({primary: db.hello().primary, members: rs.status().members.map(m => ({name:m.name,stateStr:m.stateStr,health:m.health}))})'
```

如果路由/DHCP 事故导致节点临时漂移到其他地址，可以临时排障，但修复完成后需要把两处都切回 `7x` 固定地址：

1. MongoDB 副本集配置中的 `members[].host`
2. `192.168.10.65:/var/www/dev-wiki-webserver/.env` 的 `MONGODB_URI`

### 生产环境使用 Cloudflare D1

详细说明请参阅 [D1 部署指南](./docs/DATABASE_ARCHITECTURE.md#production-deployment)

快速设置：

```bash
./scripts/setup-d1.sh
```

## 🌐 API 端点

### 认证相关

- `POST /api/auth/register` - 注册新用户
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息
- `POST /api/auth/logout` - 退出登录

### 词条管理

- `GET /api/entries/:slug` - 根据 slug 获取词条
- `GET /api/entries/search` - 搜索词条
- `POST /api/entries` - 创建新词条（需认证）
- `PUT /api/entries/:slug` - 更新词条（需认证）
- `GET /api/entries/:slug/history` - 获取版本历史

### 分类和标签

- `GET /api/categories` - 获取所有分类
- `GET /api/categories/:category` - 获取分类下的词条
- `GET /api/tags` - 获取所有标签

## 🚢 部署指南

### Cloudflare Pages（推荐）

1. 构建项目：

   ```bash
   npm run build
   ```

2. 设置 D1 数据库：

   ```bash
   ./scripts/setup-d1.sh
   ```

3. 部署到 Cloudflare Pages：

   ```bash
   wrangler pages deploy .output/public
   ```

### 传统服务器部署

1. 构建项目：

   ```bash
   npm run build
   ```

2. 启动生产服务器：

   ```bash
   node .output/server/index.mjs
   ```

3. 配置环境变量（参考 `.env.example`）

4. （可选）使用 PM2 进程管理：

   ```bash
   pm2 start .output/server/index.mjs --name dev-wiki
   ```

## 📖 文档

- [数据库架构](./docs/DATABASE_ARCHITECTURE.md) - 详细的数据库设计和设置说明
- [项目规划](./PLAN.md) - 原始项目架构和规划文档

## 🔒 安全注意事项

- ✅ 生产环境**必须**修改 `JWT_SECRET`
- ✅ 生产环境使用 HTTPS（Cloudflare Pages 自动提供）
- ✅ 密码使用 bcrypt 哈希（10 轮加盐）
- ✅ 认证令牌存储在 HTTPOnly Cookie 中
- ✅ 支持 CORS 配置和 CSRF 保护

## 🎨 UI 设计

### 配色方案

- **主色调**：Zinc（锌灰色系）
- **深色模式**：完全支持
- **字体**：
  - 标题：Space Mono（等宽字体）
  - 正文：Inter

### 响应式设计

- 移动端优先
- 支持桌面、平板、手机全尺寸
- 6 列网格布局（首页卡片）

## 🐛 常见问题

### SQLite 权限错误

确保应用有写入权限：

```bash
chmod 644 auth.db    # 如果文件已存在
chmod 755 .          # 用于创建新文件
```

### 数据库连接错误

检查环境变量：

- 验证 `MONGODB_URI` 配置正确（如使用 MongoDB）
- 确保 MongoDB 服务正在运行
- 检查网络和防火墙设置

### 构建错误

清除缓存并重新安装：

```bash
rm -rf .nuxt node_modules
npm install
npm run dev
```

### 字体未加载

字体文件位于 `/public/fonts/`，确保：

- 开发服务器正在运行
- 浏览器控制台无 404 错误
- 清除浏览器缓存后重试

## 📄 许可证

MIT License

## 🤝 贡献指南

欢迎贡献！请先开 Issue 讨论，或直接提交 Pull Request。

### 贡献步骤

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 💡 路线图

- [ ] OAuth 第三方登录（GitHub, Google）
- [ ] 邮件验证功能
- [ ] 评论系统
- [ ] 点赞和收藏功能
- [ ] Markdown 编辑器优化
- [ ] 多语言支持
- [ ] 移动端 App

---

**猴子都能懂的开发者百科** © 2024 - 简单、直接、专注代码

# 更新/repo目录的GitHub远程repo

git add .
git commit -m "Initial setup: Wiki PR workflow"
git branch -M main
git remote add origin git@github-yyh0808:yyh0808/monkeyknows.git
git push -u origin main
