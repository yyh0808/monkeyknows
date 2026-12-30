"""
Tutorial 数据模型
对齐 tutorials.json 中的 Topic 和 Article 结构
"""
from typing import Optional
from pydantic import BaseModel, Field


class Topic(BaseModel):
    """教程主题"""
    id: Optional[str] = Field(None, alias="_id")
    slug: str
    title: str
    description: str
    icon: Optional[str] = None
    tags: Optional[list[str]] = []
    locale: Optional[str] = "en"
    order: Optional[int] = 0
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None
    
    class Config:
        populate_by_name = True


class TopicWithCount(BaseModel):
    """带文章数量的主题（列表返回用）"""
    slug: str
    title: str
    description: str
    icon: Optional[str] = None
    tags: Optional[list[str]] = []
    locale: Optional[str] = "en"
    order: Optional[int] = 0
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None
    articleCount: int = 0


class Article(BaseModel):
    """教程文章"""
    id: Optional[str] = Field(None, alias="_id")
    slug: str
    topicSlug: str
    title: str
    content: str
    locale: Optional[str] = "en"
    order: Optional[int] = 0
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None
    
    class Config:
        populate_by_name = True


class ArticleSummary(BaseModel):
    """文章摘要（列表返回用，不含 content）"""
    slug: str
    title: str
    order: int
    topicSlug: str
    locale: Optional[str] = "en"
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None


class ArticleNavItem(BaseModel):
    """文章导航项（上一篇/下一篇）"""
    slug: str
    title: str
    order: int


class SidebarItem(BaseModel):
    """侧边栏项"""
    slug: str
    title: str
    order: int
    isCurrent: bool = False


class TopicListResponse(BaseModel):
    """GET /api/tutorials 响应"""
    topics: list[TopicWithCount]
    tags: list[str]
    total: int


class TopicDetailResponse(BaseModel):
    """GET /api/tutorials/{topic} 响应"""
    topic: Topic
    articles: list[ArticleSummary]
    totalArticles: int


class ArticleNavigation(BaseModel):
    """文章导航"""
    prev: Optional[ArticleNavItem] = None
    next: Optional[ArticleNavItem] = None


class TopicSummary(BaseModel):
    """主题摘要（文章详情中使用）"""
    slug: str
    title: str
    description: str
    icon: Optional[str] = None


class ArticleDetailResponse(BaseModel):
    """GET /api/tutorials/{topic}/{slug} 响应"""
    topic: TopicSummary
    article: Article
    navigation: ArticleNavigation
    sidebar: list[SidebarItem]
