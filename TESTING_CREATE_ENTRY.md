# 前端Create Entry功能测试指南

## 问题解决总结

### 已修复的问题

1. **✅ HomeHero按钮逻辑错误**:
   - **问题**: 使用了不存在的 `auth.isAuthenticated`
   - **修复**: 改为正确的 `auth.isLoggedIn`
   - **文件**: `components/home/HomeHero.vue`

2. **✅ Editor页面已存在**:
   - 路径: `/pages/editor/[[slug]].vue`
   - 支持创建新条目 (`/editor`) 和编辑 (`/editor/[slug]`)
   - 完整的save函数已实现

3. **✅ API端点已实现**:
   - 端点: `POST /api/entries`
   - 位置: `server/api/entries/index.post.ts`
   - 功能: 角色检查、admin直接插入、user创建PR

---

## 当前工作流程

### 1. 前端流程

```
用户点击 "Create Entry" 按钮
       ↓
检查 auth.isLoggedIn
       ↓
   ┌───┴───┐
   ↓       ↓
未登录   已登录
   ↓       ↓
跳转     进入
登录页   /editor
```

### 2. Editor页面工作流

```
打开 /editor
   ↓
加载空白表单
   ↓
用户填写数据
   ↓
点击 "Create Entry" 按钮
   ↓
调用 save() 函数
   ↓
POST /api/entries
   ↓
发送数据：{
  title,
  sections,
  tags,
  language,
  type,
  license,
  ...所有字段
}
```

### 3. 后端API逻辑

```
POST /api/entries 接收请求
   ↓
验证token
   ↓
获取用户信息
   ↓
检查用户角色
   ↓
┌──────┴──────┐
↓             ↓
Admin        User
↓             ↓
直接插入KV    调用GitHubService
返回entry    创建PR
           返回prUrl
```

---

## 测试步骤

### 前提条件检查

1. **环境变量配置** (`.env`文件):

```bash
# 必须配置
GITHUB_PAT=ghp_xxx...
GITHUB_REPO_OWNER=yyh0808
GITHUB_REPO_NAME=monkeyknows

# JWT密钥
JWT_SECRET=your_secret_here
```

2. **GitHub repo已推送**:

```bash
cd /Volumes/13EjectionPlug/code/dev-wiki-website/repo
git status  # 应该显示已推送到GitHub
```

3. **测试账号存在**:
   - 至少一个普通用户账号
   - 一个admin账号（可选）

### 测试1: 未登录用户点击Create Entry

1. 打开浏览器，访问 `http://localhost:3000`
2. **不要登录**
3. 点击 "Create Entry" 按钮
4. **预期**: 跳转到 `/auth/login?redirect=/editor`

### 测试2: 已登录用户创建Entry

1. 登录到系统
2. 点击首页的 "Create Entry" 按钮
3. **预期**: 进入 `/editor` 页面
4. 填写以下信息:
   - Title: "Test Entry"
   - Language: "TypeScript"
   - Type: "Library"
   - Tags: 添加几个标签
   - Sections: 添加至少一个section（title + content）
5. 点击 "Create Entry" 按钮
6. **观察**:
   - 浏览器console是否有错误
   - Network标签是否显示POST请求到 `/api/entries`
   - 响应是什么

### 测试3: 查看API请求详情

打开浏览器DevTools (F12):

1. **Console标签**: 查看是否有JavaScript错误
2. **Network标签**:
   - 过滤 "Fetch/XHR"
   - 找到 `/api/entries` 请求
   - 查看:
     - Request Method: 应该是 POST
     - Request Payload: 应该包含你填写的数据
     - Response Status: 期望 200 或相关状态
     - Response Data: admin用户返回entry，普通用户返回prUrl

---

## 可能的错误及解决方案

### 错误1: "Please login to save"

**原因**: `auth.user` 为null

**检查**:

```javascript
// 在浏览器console执行
const auth = useAuthStore()
console.log(auth.user)  // 应该显示用户信息
console.log(auth.isLoggedIn)  // 应该是 true
```

**解决**: 确保已正确登录，刷新页面

### 错误2: "401 Unauthorized"

**原因**: Token验证失败

**检查**:

```bash
# 查看cookies
document.cookie
```

**解决**: 重新登录

### 错误3: "Failed to create PR"

**原因**: GitHub API调用失败

**可能的原因**:

- `GITHUB_PAT` 未配置或无效
- `GITHUB_REPO_OWNER/NAME` 配置错误
- GitHub token权限不足

**检查**:

```bash
# 测试GitHub token
curl -H "Authorization: Bearer ghp_xxx" https://api.github.com/user
```

### 错误4: 点击按钮无反应

**检查**:

1. 打开browser console，看是否有JavaScript错误
2. 检查是否sections为空
3. 检查是否title为空

---

## 调试技巧

### 1. 查看完整的网络请求

```javascript
// 在editor页面的console执行
// 手动触发save
const state = {
  title: "Debug Test",
  tags: ["test"],
  sections: [{
    id: "123",
    type: "introduction",
    title: "Test",
    content: "# Test content",
    order: 0
  }],
  language: "en"
}

$fetch('/api/entries', {
  method: 'POST',
  body: state
}).then(res => console.log('Success:', res))
  .catch(err => console.error('Error:', err))
```

### 2. 检查auth状态

```javascript
// 在browser console
const auth = useAuthStore()
console.log({
  user: auth.user,
  isLoggedIn: auth.isLoggedIn,
  isAdmin: auth.isAdmin
})
```

### 3. 查看server日志

启动dev server时查看terminal输出:

```bash
npm run dev
# 观察console输出，特别是API调用日志
```

---

## 预期的成功流程

### 普通用户创建Entry

1. 填写表单 ✅
2. 点击Create Entry ✅
3. POST请求到 `/api/entries` ✅
4. 后端调用GitHubService.createEntryPR() ✅
5. 在GitHub创建PR ✅
6. 返回 `{ success: true, prUrl: "..." }` ✅
7. 弹出alert显示PR URL ✅
8. 跳转到 `/user/profile` ✅

### Admin用户创建Entry

1. 填写表单 ✅
2. 点击Create Entry ✅
3. POST请求到 `/api/entries` ✅
4. 后端直接插入KV ✅
5. 返回 `{ success: true, entry: {...} }` ✅
6. 跳转到新的entry页面 ✅

---

## 快速验证脚本

在项目根目录创建测试文件 `test-create-entry.sh`:

```bash
#!/bin/bash

echo "Testing Create Entry API..."

# 先登录获取token
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}' \
  | jq -r '.token')

echo "Token: $TOKEN"

# 创建entry
curl -X POST http://localhost:3000/api/entries \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "API Test Entry",
    "tags": ["test"],
    "language": "en",
    "sections": [{
      "id": "test-1",
      "type": "introduction",
      "title": "Introduction",
      "content": "# Test\n\nThis is a test entry.",
      "order": 0
    }]
  }' | jq
```

---

## 下一步

如果以上测试都通过：

1. ✅ 前端按钮工作正常
2. ✅ Editor页面能提交数据
3. ✅ API能接收并处理请求
4. ✅ GitHub PR能成功创建

那么整个流程就是通的！

如果遇到具体的错误，请提供:

1. 浏览器console的错误信息
2. Network标签中的请求/响应详情
3. Server terminal的日志输出
