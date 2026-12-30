# 数据导入指南

将 `db.json` 和 `tutorials.json` 导入 MongoDB 数据库。

## 前置条件

- MongoDB 副本集已启动并可访问
- 已配置 webserver 的 `.env` 文件中的 `MONGODB_URI`

## 1. 安装 MongoDB Database Tools

```bash
# macOS
brew tap mongodb/brew
brew install mongodb-database-tools

# 验证安装
mongoimport --version
```

## 2. 安装 jq（JSON 处理工具）

```bash
brew install jq
```

## 3. 数据库集合规划

| 集合名 | 数据来源 | 说明 |
|--------|----------|------|
| entries | db.json → entries[] | Wiki 文章 |
| topics | tutorials.json → topics[] | 教程主题 |
| articles | tutorials.json → articles[] | 教程文章 |

## 4. 导入数据

### 4.1 设置 MongoDB 连接

```bash
# 替换为你的 MongoDB 连接字符串
# 单机模式
export MONGO_URI="mongodb://localhost:27017"

# 副本集模式（推荐）
export MONGO_URI="mongodb://node1:27017,node2:27017,node3:27017/?replicaSet=rs0"

# 数据库名
export MONGO_DB="dev_wiki"
```

### 4.2 导入 entries（来自 db.json）

```bash
# 进入项目根目录（db.json 所在位置）
cd /path/to/dev-wiki-website

# 提取 entries 数组并导入
jq -c '.entries[]' db.json | mongoimport \
  --uri="$MONGO_URI" \
  --db="$MONGO_DB" \
  --collection=entries \
  --drop
```

### 4.3 导入 topics（来自 tutorials.json）

```bash
# 提取 topics 数组并导入
jq -c '.topics[]' tutorials.json | mongoimport \
  --uri="$MONGO_URI" \
  --db="$MONGO_DB" \
  --collection=topics \
  --drop
```

### 4.4 导入 articles（来自 tutorials.json）

```bash
# 提取 articles 数组并导入
jq -c '.articles[]' tutorials.json | mongoimport \
  --uri="$MONGO_URI" \
  --db="$MONGO_DB" \
  --collection=articles \
  --drop
```

## 5. 创建索引（优化查询性能）

连接 MongoDB shell 并执行：

```bash
mongosh "$MONGO_URI/$MONGO_DB"
```

```javascript
// entries 集合索引
db.entries.createIndex({ slug: 1 }, { unique: true })
db.entries.createIndex({ locale: 1 })
db.entries.createIndex({ category: 1 })
db.entries.createIndex({ tags: 1 })
db.entries.createIndex({ updatedAt: -1 })

// topics 集合索引
db.topics.createIndex({ slug: 1 }, { unique: true })
db.topics.createIndex({ locale: 1 })
db.topics.createIndex({ order: 1 })

// articles 集合索引
db.articles.createIndex({ slug: 1, topicSlug: 1 }, { unique: true })
db.articles.createIndex({ topicSlug: 1, order: 1 })
db.articles.createIndex({ locale: 1 })
```

## 6. 验证导入结果

```javascript
// 在 mongosh 中执行
db.entries.countDocuments()    // 应返回 entries 数量
db.topics.countDocuments()     // 应返回 topics 数量
db.articles.countDocuments()   // 应返回 articles 数量

// 查看示例数据
db.entries.findOne()
db.topics.findOne()
db.articles.findOne()
```

## 7. 一键导入脚本

创建 `import-data.sh` 脚本：

```bash
#!/bin/bash
set -e

# 配置
MONGO_URI="${MONGO_URI:-mongodb://localhost:27017}"
MONGO_DB="${MONGO_DB:-dev_wiki}"
PROJECT_ROOT="${1:-.}"

echo "MongoDB URI: $MONGO_URI"
echo "Database: $MONGO_DB"
echo "Project Root: $PROJECT_ROOT"
echo ""

# 检查文件是否存在
if [ ! -f "$PROJECT_ROOT/db.json" ]; then
    echo "Error: db.json not found at $PROJECT_ROOT/db.json"
    exit 1
fi

if [ ! -f "$PROJECT_ROOT/tutorials.json" ]; then
    echo "Error: tutorials.json not found at $PROJECT_ROOT/tutorials.json"
    exit 1
fi

# 导入 entries
echo "Importing entries..."
jq -c '.entries[]' "$PROJECT_ROOT/db.json" | mongoimport \
    --uri="$MONGO_URI" \
    --db="$MONGO_DB" \
    --collection=entries \
    --drop

# 导入 topics
echo "Importing topics..."
jq -c '.topics[]' "$PROJECT_ROOT/tutorials.json" | mongoimport \
    --uri="$MONGO_URI" \
    --db="$MONGO_DB" \
    --collection=topics \
    --drop

# 导入 articles
echo "Importing articles..."
jq -c '.articles[]' "$PROJECT_ROOT/tutorials.json" | mongoimport \
    --uri="$MONGO_URI" \
    --db="$MONGO_DB" \
    --collection=articles \
    --drop

echo ""
echo "Import completed!"
echo ""

# 显示统计
echo "Collection counts:"
mongosh "$MONGO_URI/$MONGO_DB" --quiet --eval "
print('entries: ' + db.entries.countDocuments());
print('topics: ' + db.topics.countDocuments());
print('articles: ' + db.articles.countDocuments());
"
```

使用方法：

```bash
chmod +x import-data.sh

# 使用默认配置
./import-data.sh /path/to/dev-wiki-website

# 指定 MongoDB URI
MONGO_URI="mongodb://user:pass@host:27017" MONGO_DB="dev_wiki" ./import-data.sh /path/to/dev-wiki-website
```

## 故障排除

### 连接失败

```bash
# 检查 MongoDB 是否运行
mongosh "$MONGO_URI" --eval "db.adminCommand('ping')"
```

### 认证失败

确保连接字符串包含用户名密码：

```bash
export MONGO_URI="mongodb://username:password@host:27017/?authSource=admin"
```

### 副本集连接问题

确保所有节点可访问：

```bash
export MONGO_URI="mongodb://node1:27017,node2:27017,node3:27017/?replicaSet=rs0"
```

## 相关配置

导入完成后，确保 webserver 的 `.env` 配置正确：

```env
MONGODB_URI=mongodb://localhost:27017/?replicaSet=rs0
MONGODB_DB_NAME=dev_wiki
API_READ_KEY=your-read-key
API_WRITE_KEY=your-write-key
```

然后配置 Worker 的 secrets：

```bash
cd worker
wrangler secret put WEBSERVER_API_READ_KEY  # 输入与 API_READ_KEY 相同的值
wrangler secret put WEBSERVER_API_WRITE_KEY # 输入与 API_WRITE_KEY 相同的值
```
