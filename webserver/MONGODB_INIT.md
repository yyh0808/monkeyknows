# MongoDB 数据库初始化指南

本文档说明如何初始化 MongoDB 副本集（1主2从）用于 Dev Wiki 项目。

## 重要概念

### 副本集同步机制

**所有操作只需在主节点（Primary）执行！** 从节点会自动同步以下内容：

| 内容 | 是否自动同步 | 说明 |
|------|-------------|------|
| 数据库 | ✅ 是 | 主节点创建后自动复制到从节点 |
| 集合（Collection） | ✅ 是 | 主节点创建后自动复制到从节点 |
| 文档数据 | ✅ 是 | 所有 CRUD 操作自动同步 |
| 索引 | ✅ 是 | 主节点创建索引后自动同步 |
| 用户（在 admin 库） | ✅ 是 | admin 库的用户信息会同步到所有节点 |

> **注意**：从节点默认是只读的，所有写操作必须在主节点执行。

### MongoDB 无模式（Schema-less）特性

**MongoDB 不需要预先创建字段！** 这与 SQL 数据库有本质区别：

| 对比项 | SQL 数据库 | MongoDB |
|--------|-----------|---------|
| 建表 | 必须 `CREATE TABLE` 定义所有列 | 不需要，集合在首次插入时自动创建 |
| 字段 | 必须预先定义，修改需要 `ALTER TABLE` | 字段随文档插入自动创建，无需定义 |
| 数据类型 | 严格固定 | 灵活，同一字段可存储不同类型 |
| 新增字段 | 需要迁移脚本 | 直接插入包含新字段的文档即可 |

所以文档中只有 **创建索引** 的命令，没有创建字段的命令，因为：
- 索引需要显式创建来优化查询性能
- 字段会在应用插入数据时自动创建

如果需要强制字段规则，可以使用 **Schema Validation**（见下文第 3.3 节）。

---

## 1. 副本集配置

假设你已经搭建好 MongoDB 副本集，集群信息如下：

| 节点 | 地址 | 角色 |
|------|------|------|
| mongo1 | 192.168.10.71:27017 | Primary |
| mongo2 | 192.168.10.72:27017 | Secondary |
| mongo3 | 192.168.10.73:27017 | Secondary |

连接串格式：

```
mongodb://192.168.10.71:27017,192.168.10.72:27017,192.168.10.73:27017/?replicaSet=rs0
```

## 2. 创建数据库

连接到 Primary 节点：

```bash
mongosh "mongodb://192.168.10.72:27017/?replicaSet=rs0"
```

创建数据库（MongoDB 会在首次插入数据时自动创建）：

```javascript
use dev_wiki
```

## 3. 创建 Collections

### 3.1 entries 集合（文章内容）

```javascript
db.createCollection("entries")

// 创建索引
db.entries.createIndex({ "slug": 1 }, { unique: true })
db.entries.createIndex({ "locale": 1 })
db.entries.createIndex({ "language": 1 })
db.entries.createIndex({ "category": 1 })
db.entries.createIndex({ "tags": 1 })
db.entries.createIndex({ "updatedAt": -1 })
db.entries.createIndex({ "title": "text", "content": "text" })
```

**字段说明：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 是 | UUID 格式 |
| slug | string | 是 | URL 唯一标识 |
| title | string | 是 | 标题 |
| content | string | 否 | 纯文本内容（旧格式） |
| sections | array | 是 | 章节数组 |
| sections.id | string | 是 | 章节 ID |
| sections.type | string | 是 | 类型：introduction/features/installation/usage/api/examples/troubleshooting/faq/custom |
| sections.title | string | 是 | 章节标题 |
| sections.content | string | 是 | Markdown 内容 |
| sections.order | int | 是 | 排序 |
| tags | array | 否 | 标签列表 |
| category | string | 否 | 分类，默认 "General" |
| locale | string | 否 | 语言代码，默认 "en" |
| language | string | 否 | 语言代码（兼容字段） |
| authorId | string | 否 | 作者用户 ID |
| views | int | 否 | 浏览量 |
| latestVersion | int | 否 | 当前版本号 |
| type | string | 否 | 类型：Library/Framework/Tool 等 |
| license | string | 否 | 开源协议 |
| version | string | 否 | 软件版本 |
| documentationUrl | string | 否 | 文档链接 |
| officialWebsiteUrl | string | 否 | 官网链接 |
| createdAt | string | 是 | 创建时间 ISO 格式 |
| updatedAt | string | 是 | 更新时间 ISO 格式 |

### 3.2 versions 集合（版本历史）

```javascript
db.createCollection("versions")

// 创建索引
db.versions.createIndex({ "entry": 1 })
db.versions.createIndex({ "entry": 1, "version": -1 })
db.versions.createIndex({ "createdAt": -1 })
```

**字段说明：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 是 | UUID 格式 |
| entry | string | 是 | 关联的 Entry _id |
| version | int | 是 | 版本号 |
| snapshot | object | 是 | Entry 完整快照 |
| editor | string | 是 | 编辑者 ID |
| changeLog | string | 否 | 变更说明 |
| createdAt | string | 是 | 创建时间 ISO 格式 |

### 3.3 Schema Validation（可选）

如果需要强制字段规则，可以使用 Schema Validation。这是可选的，不配置也能正常工作：

```javascript
// 为 entries 集合添加验证规则
db.runCommand({
  collMod: "entries",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["slug", "title", "sections", "createdAt", "updatedAt"],
      properties: {
        slug: {
          bsonType: "string",
          description: "URL 唯一标识，必填"
        },
        title: {
          bsonType: "string",
          description: "标题，必填"
        },
        sections: {
          bsonType: "array",
          description: "章节数组，必填",
          items: {
            bsonType: "object",
            required: ["id", "type", "title", "content", "order"],
            properties: {
              id: { bsonType: "string" },
              type: { bsonType: "string" },
              title: { bsonType: "string" },
              content: { bsonType: "string" },
              order: { bsonType: "int" }
            }
          }
        },
        tags: {
          bsonType: "array",
          items: { bsonType: "string" }
        },
        category: { bsonType: "string" },
        locale: { bsonType: "string" }
      }
    }
  },
  validationLevel: "moderate",  // moderate: 只验证插入和更新，不验证已有数据
  validationAction: "warn"      // warn: 验证失败只警告不阻止；error: 阻止操作
})
```

> **建议**：初期使用 `validationAction: "warn"` 观察，稳定后改为 `"error"`。

## 4. 创建数据库用户

> **重要**：用户只需在主节点创建一次，会自动同步到所有从节点！

### 用户存储位置说明

MongoDB 支持两种方式创建用户：

| 方式 | 命令 | 连接串参数 | 说明 |
|------|------|-----------|------|
| 方式 A | `use dev_wiki` 后创建 | `authSource=dev_wiki` | **推荐**，更直观 |
| 方式 B | `use admin` 后创建 | `authSource=admin` | 传统方式，用户存在 admin 库 |

**选择方式 A（推荐）**：用户直接属于 dev_wiki 数据库，更易理解。

### 4.1 只读用户 wiki_reader

用于查询操作。

```javascript
// 切换到 dev_wiki 数据库（用户将存储在这个库）
use dev_wiki

db.createUser({
  user: "wiki_reader",
  pwd: "your-secure-read-password",  // 请替换为强密码
  roles: [
    { role: "read", db: "dev_wiki" }
  ]
})
```

连接串（注意 `authSource=dev_wiki`）：

```
mongodb://wiki_reader:your-secure-read-password@192.168.10.71:27017,192.168.10.72:27017,192.168.10.73:27017/dev_wiki?replicaSet=rs0&authSource=dev_wiki
```

### 4.2 读写用户 wiki_writer

用于新建、编辑、删除操作。

```javascript
// 切换到 dev_wiki 数据库
use dev_wiki

db.createUser({
  user: "wiki_writer",
  pwd: "your-secure-write-password",  // 请替换为强密码
  roles: [
    { role: "readWrite", db: "dev_wiki" }
  ]
})
```

连接串：

```
mongodb://wiki_writer:your-secure-write-password@192.168.10.71:27017,192.168.10.72:27017,192.168.10.73:27017/dev_wiki?replicaSet=rs0&authSource=dev_wiki
```

### 4.3 验证用户创建成功

```javascript
use dev_wiki
db.getUsers()

// 应该看到：
// [
//   { user: "wiki_reader", roles: [...] },
//   { user: "wiki_writer", roles: [...] }
// ]
```

## 5. 验证配置

### 5.1 测试只读用户

```bash
mongosh "mongodb://wiki_reader:password@192.168.10.71:27017/dev_wiki?replicaSet=rs0&authSource=dev_wiki"
```

```javascript
// 应该成功
db.entries.find().limit(1)

// 应该失败（只读用户无写权限）
db.entries.insertOne({ test: 1 })
// Error: not authorized
```

### 5.2 测试读写用户

```bash
mongosh "mongodb://wiki_writer:password@192.168.10.71:27017/dev_wiki?replicaSet=rs0&authSource=dev_wiki"
```

```javascript
// 应该成功
db.entries.insertOne({ _id: "test", slug: "test", title: "Test" })
db.entries.deleteOne({ _id: "test" })
```

## 6. 环境变量配置

在 webserver 的 `.env` 文件中配置：

```env
# 使用读写用户连接（API 内部根据 API Key 区分权限）
MONGODB_URI=mongodb://wiki_writer:your-password@192.168.10.71:27017,192.168.10.72:27017,192.168.10.73:27017/dev_wiki?replicaSet=rs0&authSource=dev_wiki
MONGODB_DB_NAME=dev_wiki
```

## 7. 安全建议

1. **密码强度**：使用至少 32 位随机密码
2. **网络隔离**：MongoDB 仅允许内网访问
3. **定期备份**：配置副本集自动备份
4. **监控告警**：监控副本集状态和延迟

## 8. 常用运维命令

```javascript
// ========== 副本集状态 ==========

// 查看副本集状态（确认主从角色）
rs.status()

// 查看当前节点是否为主节点
rs.isMaster()

// 查看副本集配置
rs.conf()

// 查看同步延迟（在从节点执行）
rs.printSecondaryReplicationInfo()

// ========== 用户管理 ==========

// 查看 dev_wiki 库的所有用户
use dev_wiki
db.getUsers()

// 验证用户是否已同步到从节点
// 1. 连接从节点（需要先执行 rs.secondaryOk()）
// 2. 执行 use dev_wiki; db.getUsers()
// 应该能看到相同的用户列表

// ========== 数据库和集合 ==========

// 查看所有数据库
show dbs

// 查看当前库的所有集合
use dev_wiki
show collections

// 查看集合统计
db.entries.stats()

// 查看索引
db.entries.getIndexes()

// 验证集合同步（在从节点执行前需要先启用读取）
// rs.secondaryOk()  // 或 rs.slaveOk()（旧版本）
// use dev_wiki
// db.entries.countDocuments()

// ========== 性能监控 ==========

// 查看慢查询
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().sort({ ts: -1 }).limit(10)

// 查看当前操作
db.currentOp()
```

## 9. 常见问题

### Q: 创建用户后连接失败 "Authentication failed"？

确保 `authSource` 参数与用户创建时所在的数据库一致：

```bash
# 如果用户是在 dev_wiki 库创建的：
mongodb://wiki_reader:password@host1,host2,host3/dev_wiki?replicaSet=rs0&authSource=dev_wiki

# 如果用户是在 admin 库创建的（传统方式）：
mongodb://wiki_reader:password@host1,host2,host3/dev_wiki?replicaSet=rs0&authSource=admin
```

### Q: 我之前在 admin 库创建了用户，怎么办？

没问题，可以正常使用！只需确保连接串使用 `authSource=admin`：

```
mongodb://wiki_writer:password@192.168.10.71:27017/dev_wiki?replicaSet=rs0&authSource=admin
```

或者删除后重新在 dev_wiki 库创建：

```javascript
// 删除 admin 库中的用户
use admin
db.dropUser("wiki_reader")
db.dropUser("wiki_writer")

// 在 dev_wiki 库重新创建
use dev_wiki
db.createUser({ user: "wiki_reader", pwd: "password", roles: [{ role: "read", db: "dev_wiki" }] })
db.createUser({ user: "wiki_writer", pwd: "password", roles: [{ role: "readWrite", db: "dev_wiki" }] })
```

### Q: 从节点查询报错 "not master"？

从节点默认不允许读取。如需在从节点读取，需要：
1. 连接串添加 `readPreference=secondaryPreferred`
2. 或在 mongo shell 执行 `rs.secondaryOk()`

### Q: 新增字段需要迁移吗？

不需要！MongoDB 是无模式的，直接在应用代码中使用新字段即可。旧文档没有该字段时，查询会返回 `null` 或 `undefined`。
