# 贡献指南

感谢您为"猴子都能懂的开发者百科"做出贡献！

## ⚠️ 重要提示

**请不要直接向本仓库提交PR！**

本仓库是自动化审核仓库，所有PR都由系统自动创建。如果您想贡献内容，请：

1. 访问网站 [monkeyknows.wiki](https://monkeyknows.wiki)
2. 注册/登录账号
3. 使用网站的编辑器创建或编辑wiki条目
4. 系统会自动创建PR到本仓库

## 📊 Wiki条目数据结构

每个wiki条目是一个JSON文件，包含以下字段：

### 必填字段

```json
{
  "slug": "entry-slug",
  "title": "Entry Title",
  "category": "General",
  "tags": ["tag1", "tag2"],
  "authorId": "user-uuid",
  "sections": [
    {
      "id": "uuid",
      "type": "introduction",
      "title": "Introduction",
      "content": "# Markdown content here",
      "order": 0,
      "required": true
    }
  ]
}
```

### Section Types

可用的section类型：

- `introduction` - 介绍
- `features` - 特性
- `installation` - 安装
- `usage` - 使用方法
- `api` - API参考
- `examples` - 示例
- `troubleshooting` - 故障排除
- `faq` - 常见问题
- `custom` - 自定义

### 可选字段

```json
{
  "language": "TypeScript",
  "type": "Library",
  "license": "MIT",
  "version": "1.0.0",
  "stars": 1000,
  "documentationUrl": "https://...",
  "officialWebsiteUrl": "https://...",
  "forumUrl": "https://...",
  "tutorialVideoUrl": "https://...",
  "reliabilityIndex": 8,
  "securityRisk": "Low",
  "applicableScenarios": ["Web", "Mobile"],
  "comparison": ["similar-tool-1", "similar-tool-2"],
  "dependencyTopology": ["dependency-1"],
  "userProjectReviews": [
    {
      "user": "username",
      "comment": "Great tool!",
      "rating": 5
    }
  ]
}
```

## 🔍 审核标准

管理员审核PR时会检查：

### 内容质量

- [ ] 标题清晰准确
- [ ] 至少包含一个section
- [ ] 内容使用Markdown格式
- [ ] 没有拼写错误
- [ ] 技术信息准确

### 数据格式

- [ ] JSON格式正确
- [ ] 所有必填字段存在
- [ ] sections数组不为空
- [ ] section的order字段正确

### 原创性

- [ ] 内容非抄袭
- [ ] 符合网站定位（技术开发类）
- [ ] 没有广告或推广内容

## 🚫 拒绝标准

以下情况PR会被拒绝：

- ❌ 内容质量低劣
- ❌ 包含广告/营销内容
- ❌ 抄袭他人内容
- ❌ 数据格式错误
- ❌ 包含恶意代码
- ❌ 违反法律法规

## 📝 Markdown规范

Content字段支持标准Markdown语法：

```markdown
# Heading 1
## Heading 2
### Heading 3

**Bold** *Italic*

- List item 1
- List item 2

1. Numbered item
2. Another item

[Link](https://example.com)

`inline code`

\`\`\`javascript
// Code block
console.log('Hello');
\`\`\`

> Blockquote

| Table | Header |
|-------|--------|
| Cell  | Cell   |
```

## 🔄 编辑流程

当您编辑现有条目时：

1. 系统创建Baseline PR（保存原始数据）
2. 系统创建Changes PR（包含您的修改）
3. 管理员可以看到精确的diff
4. 批准后两个PR依次合并
5. 数据更新到数据库

## 👥 角色说明

### 普通用户 (User)

- 可以创建和编辑wiki条目
- 提交会创建PR等待审核
- 可以在个人Profile查看PR状态

### 管理员 (Admin)

- 创建/编辑直接生效，不需要PR
- 可以审核和合并其他用户的PR
- 可以管理仓库标签

## 📮 联系我们

如有问题，请通过以下方式联系：

- 网站反馈表单
- GitHub Issues（主仓库）
- 邮件：<support@monkeyknows.wiki>

---

再次感谢您的贡献！🎉
