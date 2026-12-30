# Dev Wiki Webserver

FastAPI 服务，处理 CF Worker 通过 Tunnel 发送的 MongoDB CRUD 请求。

## 架构

```
CF Worker <-- HTTPS --> CF Tunnel <-- 内网 --> WebServer (8080) <-- 内网 --> MongoDB 副本集
```

## 快速开始

### 1. 环境准备

确保已安装 Python 3.11+（通过 pyenv）：

```bash
python --version  # Python 3.11.x 或更高
```

### 2. 创建虚拟环境

```bash
cd webserver
python -m venv venv
source venv/bin/activate  # Linux/macOS
```

### 3. 安装依赖

```bash
pip install -r requirements.txt
```

### 4. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，配置 MongoDB 连接和 API 密钥
```

### 5. 启动服务

```bash
# 开发模式
python -m app.main

# 或使用 uvicorn
uvicorn app.main:app --host 0.0.0.0 --port 8080 --reload
```

### 6. 生产部署

```bash
# 使用 gunicorn + uvicorn worker
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8080
```

## API 端点

### 查询 API（READ_KEY）

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | /api/entries | 文章列表 |
| GET | /api/entries/{slug} | 单篇文章 |
| GET | /api/entries/search | 搜索文章 |
| GET | /api/categories | 分类列表 |

### 写入 API（WRITE_KEY）

| 方法 | 端点 | 说明 |
|------|------|------|
| POST | /api/entries | 创建文章 |
| PUT | /api/entries/{slug} | 更新文章 |

### 删除 API（WRITE_KEY + admin）

| 方法 | 端点 | 说明 |
|------|------|------|
| DELETE | /api/entries/{slug} | 删除文章 |

### 鉴权 Headers

```
X-API-Key: <READ_KEY 或 WRITE_KEY>
X-Admin-Role: admin  # 仅删除操作需要
```

## API 文档

启动服务后访问：

- Swagger UI: http://localhost:8080/docs
- ReDoc: http://localhost:8080/redoc

## Git 远程仓库配置

本项目使用独立的 Git 仓库管理。

### 初始化（首次）

```bash
cd webserver
git init
git add .
git commit -m "Initial commit: FastAPI webserver for Dev Wiki"
```

### 添加内网远程仓库

```bash
# 替换为你的内网 Git 服务器地址
git remote add origin git@your-internal-git-server:dev-wiki/webserver.git

# 或使用 HTTP
git remote add origin http://your-internal-git-server/dev-wiki/webserver.git
```

### 推送代码

```bash
git push -u origin main
```

### 更新代码流程

```bash
# 1. 拉取最新代码
git pull origin main

# 2. 重启服务
sudo systemctl restart dev-wiki-webserver
# 或
pkill -f "uvicorn app.main:app" && uvicorn app.main:app --host 0.0.0.0 --port 8080 &
```

## Systemd 服务配置

创建 `/etc/systemd/system/dev-wiki-webserver.service`：

```ini
[Unit]
Description=Dev Wiki Webserver
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/webserver
Environment="PATH=/path/to/webserver/venv/bin"
ExecStart=/path/to/webserver/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8080
Restart=always

[Install]
WantedBy=multi-user.target
```

启用服务：

```bash
sudo systemctl daemon-reload
sudo systemctl enable dev-wiki-webserver
sudo systemctl start dev-wiki-webserver
```

## 目录结构

```
webserver/
├── app/
│   ├── __init__.py
│   ├── main.py           # FastAPI 入口
│   ├── config.py         # 配置管理
│   ├── auth/
│   │   └── middleware.py # API Key 鉴权
│   ├── models/
│   │   ├── entry.py      # Entry 模型
│   │   └── version.py    # Version 模型
│   ├── routers/
│   │   ├── query.py      # 查询路由
│   │   ├── create.py     # 新建路由
│   │   ├── update.py     # 编辑路由
│   │   └── delete.py     # 删除路由
│   └── db/
│       └── mongodb.py    # MongoDB 连接
├── requirements.txt
├── MONGODB_INIT.md       # 数据库初始化指南
├── .env.example
└── .gitignore
```

## 相关文档

- [MongoDB 初始化指南](./MONGODB_INIT.md)

## 其他功能
配置 Worker 环境变量
   wrangler secret put WEBSERVER_API_READ_KEY
   wrangler secret put WEBSERVER_API_WRITE_KEY