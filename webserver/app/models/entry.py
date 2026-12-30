"""
Entry 数据模型
对齐 worker/src/utils/kv.ts 中的 Entry 和 Section 接口
"""
from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime


class Section(BaseModel):
    """文章章节"""
    id: str
    type: str  # introduction, features, installation, usage, api, examples, troubleshooting, faq, custom
    title: str
    content: str
    order: int
    required: Optional[bool] = None


class EntryBase(BaseModel):
    """Entry 基础字段"""
    slug: str
    title: str
    content: Optional[str] = None
    sections: Optional[list[Section]] = None
    tags: Optional[list[str]] = None
    category: Optional[str] = "General"
    locale: Optional[str] = "en"
    language: Optional[str] = None  # 兼容旧字段
    author: Optional[str] = None
    authorId: Optional[str] = None
    views: Optional[int] = 0
    latestVersion: Optional[int] = 1
    
    # 结构化元数据
    type: Optional[str] = None  # Library, Framework, Tool 等
    license: Optional[str] = None
    version: Optional[str] = None
    stars: Optional[int] = None
    documentationUrl: Optional[str] = None
    officialWebsiteUrl: Optional[str] = None
    forumUrl: Optional[str] = None
    tutorialVideoUrl: Optional[str] = None
    reliabilityIndex: Optional[int] = None  # 1-10
    securityRisk: Optional[str] = None  # Low, Medium, High
    applicableScenarios: Optional[list[str]] = None
    comparison: Optional[list[str]] = None
    dependencyTopology: Optional[list[str]] = None


class Entry(EntryBase):
    """完整的 Entry 文档（从数据库读取）"""
    id: Optional[str] = Field(None, alias="_id")
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None
    
    class Config:
        populate_by_name = True  # 允许通过 _id 或 id 访问


class EntryCreate(BaseModel):
    """创建 Entry 请求体"""
    title: str
    slug: Optional[str] = None  # 可选，不提供则从 title 生成
    sections: list[Section]
    tags: Optional[list[str]] = []
    category: Optional[str] = "General"
    language: Optional[str] = "en"
    locale: Optional[str] = None
    authorId: Optional[str] = "anonymous"
    
    # 可选元数据
    type: Optional[str] = None
    license: Optional[str] = None
    version: Optional[str] = None
    documentationUrl: Optional[str] = None
    officialWebsiteUrl: Optional[str] = None
    forumUrl: Optional[str] = None
    tutorialVideoUrl: Optional[str] = None
    reliabilityIndex: Optional[int] = None
    securityRisk: Optional[str] = None
    applicableScenarios: Optional[list[str]] = None
    comparison: Optional[list[str]] = None
    dependencyTopology: Optional[list[str]] = None


class EntryUpdate(BaseModel):
    """更新 Entry 请求体"""
    title: Optional[str] = None
    sections: Optional[list[Section]] = None
    tags: Optional[list[str]] = None
    category: Optional[str] = None
    changeLog: str  # 必填：变更说明
    editorId: Optional[str] = "anonymous"
    
    # 可选元数据更新
    type: Optional[str] = None
    license: Optional[str] = None
    version: Optional[str] = None
    documentationUrl: Optional[str] = None
    officialWebsiteUrl: Optional[str] = None
    forumUrl: Optional[str] = None
    tutorialVideoUrl: Optional[str] = None
    reliabilityIndex: Optional[int] = None
    securityRisk: Optional[str] = None
    applicableScenarios: Optional[list[str]] = None
    comparison: Optional[list[str]] = None
    dependencyTopology: Optional[list[str]] = None


class EntrySearchResult(BaseModel):
    """搜索结果项"""
    slug: str
    title: str
    excerpt: str
    author: Optional[str] = None
    date: Optional[str] = None
    updatedAt: Optional[str] = None
    tags: Optional[list[str]] = None
    category: Optional[str] = None


class CategoryCount(BaseModel):
    """分类统计"""
    slug: str
    name: str
    count: int
