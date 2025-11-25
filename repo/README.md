# Wiki Entry Review Repository

这个仓库用于审核来自 [猴子都能懂的开发者百科](https://monkeyknows.wiki) 的wiki条目提交。

## 🎯 Purpose

本仓库自动接收用户提交的wiki条目创建和编辑请求。所有非管理员用户的编辑都会通过Pull Request的形式提交到这里进行审核。

## 📋 工作流程

### 对于普通用户

1. 在网站上创建或编辑wiki条目
2. 系统自动创建Pull Request到本仓库
3. 等待管理员审核
4. PR合并后，GitHub Action自动将数据插入数据库

### 对于管理员

1. 审查PR中的内容变更
2. 检查数据格式和内容质量
3. 合并通过的PR
4. 系统自动处理后续数据库更新

## 🏷️ PR标签说明

本仓库使用以下标签系统来标识PR类型：

- `type:new-entry` - 新建wiki条目
- `type:update-entry` - 更新现有条目
- `status:baseline` - 基线PR（用于对比，自动合并）
- `status:pending` - 等待审核
- `status:approved` - 已批准
- `status:rejected` - 已拒绝

## 📁 目录结构

```
entries/
├── [slug].json          # Wiki条目JSON数据文件
└── [slug]_baseline.json # 基线文件（编辑时使用）
```

## 🤖 自动化流程

### 创建新条目

1. 用户提交 → 创建PR（标签：`type:new-entry`）
2. 管理员审核并合并
3. GitHub Action触发
4. 自动POST数据到后端API
5. 数据插入MongoDB

### 编辑现有条目

1. 系统创建两个PR：
   - PR1: Baseline（原始数据，标签：`status:baseline`）
   - PR2: Changes（修改内容，标签：`type:update-entry`）
2. PR1自动合并（建立对比基准）
3. 管理员审核PR2中的diff
4. PR2合并后触发GitHub Action
5. 更新数据到MongoDB

## 🔒 安全性

- 所有敏感信息（API密钥、数据库凭证）存储在GitHub Secrets中
- PR数据经过严格验证
- 只有授权管理员可以合并PR

## 📖 数据格式

请参考 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解wiki条目的完整数据结构。

## ⚙️ GitHub Actions

本仓库配置了以下workflow：

- `.github/workflows/merge-entry.yml` - PR合并后自动提交数据到后端

## 🔗 相关链接

- [主网站](https://monkeyknows.wiki)
- [API文档](https://github.com/your-org/dev-wiki-website/blob/main/api.md)
- [贡献指南](./CONTRIBUTING.md)

## 📝 注意事项

- **不要**手动编辑本仓库中的文件
- **不要**直接提交到main分支
- 所有更改必须通过网站界面提交
- PR由系统自动创建，人工审核

---

**维护者**: 猴子都能懂的开发者百科团队
**Last Updated**: 2025-11-25
