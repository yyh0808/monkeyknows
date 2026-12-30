"""
Tutorials 路由 - 教程 API
对齐前端 server/api/tutorials/ 的接口格式
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import verify_read_key
from app.db.mongodb import get_topics_collection, get_articles_collection
from app.models.tutorial import (
    Topic,
    TopicWithCount,
    Article,
    ArticleSummary,
    ArticleNavItem,
    SidebarItem,
    TopicListResponse,
    TopicDetailResponse,
    ArticleDetailResponse,
    ArticleNavigation,
    TopicSummary,
)

router = APIRouter()


@router.get("/tutorials", response_model=TopicListResponse, dependencies=[Depends(verify_read_key)])
async def list_topics(
    locale: Optional[str] = Query("en", description="语言过滤"),
    tag: Optional[str] = Query(None, description="标签过滤"),
):
    """
    获取教程主题列表
    GET /api/tutorials?locale=en&tag=Frontend
    """
    topics_col = get_topics_collection()
    articles_col = get_articles_collection()
    
    # 构建查询条件
    query = {"locale": locale}
    
    # 标签过滤（不区分大小写）
    if tag:
        query["tags"] = {"$regex": f"^{tag}$", "$options": "i"}
    
    # 查询主题并按 order 排序
    cursor = topics_col.find(query).sort("order", 1)
    topics = await cursor.to_list(length=100)
    
    # 计算每个主题的文章数量
    topics_with_count = []
    for topic in topics:
        # 统计该主题下指定语言的文章数
        article_count = await articles_col.count_documents({
            "topicSlug": topic["slug"],
            "locale": locale
        })
        
        topics_with_count.append(TopicWithCount(
            slug=topic.get("slug", ""),
            title=topic.get("title", ""),
            description=topic.get("description", ""),
            icon=topic.get("icon"),
            tags=topic.get("tags", []),
            locale=topic.get("locale", "en"),
            order=topic.get("order", 0),
            createdAt=topic.get("createdAt"),
            updatedAt=topic.get("updatedAt"),
            articleCount=article_count
        ))
    
    # 获取所有唯一标签
    all_topics = await topics_col.find({"locale": locale}).to_list(length=100)
    all_tags = set()
    for t in all_topics:
        for tag_item in t.get("tags", []):
            all_tags.add(tag_item)
    
    return TopicListResponse(
        topics=topics_with_count,
        tags=sorted(list(all_tags)),
        total=len(topics_with_count)
    )


@router.get("/tutorials/{topic_slug}", response_model=TopicDetailResponse, dependencies=[Depends(verify_read_key)])
async def get_topic(
    topic_slug: str,
    locale: Optional[str] = Query("en", description="语言过滤"),
):
    """
    获取教程主题详情和文章列表
    GET /api/tutorials/vue-basics?locale=en
    """
    topics_col = get_topics_collection()
    articles_col = get_articles_collection()
    
    # 查找主题
    topic = await topics_col.find_one({"slug": topic_slug})
    
    if not topic:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found"
        )
    
    # 转换 _id
    if "_id" in topic:
        topic["_id"] = str(topic["_id"])
    
    # 获取该主题下的所有文章（按 order 排序，不含 content）
    cursor = articles_col.find(
        {"topicSlug": topic_slug, "locale": locale}
    ).sort("order", 1)
    articles = await cursor.to_list(length=100)
    
    # 构建文章摘要列表
    article_summaries = [
        ArticleSummary(
            slug=a.get("slug", ""),
            title=a.get("title", ""),
            order=a.get("order", 0),
            topicSlug=a.get("topicSlug", ""),
            locale=a.get("locale", "en"),
            createdAt=a.get("createdAt"),
            updatedAt=a.get("updatedAt")
        )
        for a in articles
    ]
    
    return TopicDetailResponse(
        topic=Topic(**topic),
        articles=article_summaries,
        totalArticles=len(article_summaries)
    )


@router.get("/tutorials/{topic_slug}/{article_slug}", response_model=ArticleDetailResponse, dependencies=[Depends(verify_read_key)])
async def get_article(
    topic_slug: str,
    article_slug: str,
    locale: Optional[str] = Query("en", description="语言过滤"),
):
    """
    获取教程文章详情（含导航）
    GET /api/tutorials/vue-basics/introduction?locale=en
    """
    topics_col = get_topics_collection()
    articles_col = get_articles_collection()
    
    # 查找主题
    topic = await topics_col.find_one({"slug": topic_slug})
    
    if not topic:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found"
        )
    
    # 查找文章
    article = await articles_col.find_one({
        "topicSlug": topic_slug,
        "slug": article_slug,
        "locale": locale
    })
    
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found"
        )
    
    # 转换 _id
    if "_id" in article:
        article["_id"] = str(article["_id"])
    
    # 获取所有文章用于构建导航
    cursor = articles_col.find(
        {"topicSlug": topic_slug, "locale": locale}
    ).sort("order", 1)
    all_articles = await cursor.to_list(length=100)
    
    # 找到当前文章的索引
    current_index = -1
    for i, a in enumerate(all_articles):
        if a["slug"] == article_slug:
            current_index = i
            break
    
    # 构建导航
    prev_article = None
    next_article = None
    
    if current_index > 0:
        prev = all_articles[current_index - 1]
        prev_article = ArticleNavItem(
            slug=prev["slug"],
            title=prev["title"],
            order=prev.get("order", 0)
        )
    
    if current_index < len(all_articles) - 1:
        next_a = all_articles[current_index + 1]
        next_article = ArticleNavItem(
            slug=next_a["slug"],
            title=next_a["title"],
            order=next_a.get("order", 0)
        )
    
    # 构建侧边栏
    sidebar = [
        SidebarItem(
            slug=a["slug"],
            title=a["title"],
            order=a.get("order", 0),
            isCurrent=(a["slug"] == article_slug)
        )
        for a in all_articles
    ]
    
    return ArticleDetailResponse(
        topic=TopicSummary(
            slug=topic["slug"],
            title=topic["title"],
            description=topic.get("description", ""),
            icon=topic.get("icon")
        ),
        article=Article(**article),
        navigation=ArticleNavigation(prev=prev_article, next=next_article),
        sidebar=sidebar
    )
