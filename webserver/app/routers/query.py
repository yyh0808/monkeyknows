"""
查询路由 - 只读 API
对齐 worker/src/handlers/entries.ts 的查询接口
"""
import re
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import verify_read_key
from app.db.mongodb import get_entries_collection
from app.models.entry import Entry, EntrySearchResult, CategoryCount

router = APIRouter()


@router.get("/entries", response_model=list[dict], dependencies=[Depends(verify_read_key)])
async def list_entries(
    locale: Optional[str] = Query("en", description="语言过滤"),
    language: Optional[str] = Query(None, description="语言过滤（兼容）"),
    category: Optional[str] = Query(None, description="分类过滤"),
    tag: Optional[str] = Query(None, description="标签过滤"),
):
    """
    获取文章列表
    GET /api/entries
    """
    collection = get_entries_collection()
    
    # 构建查询条件
    query = {}
    
    # 语言过滤
    lang = locale or language or "en"
    query["$or"] = [
        {"locale": lang},
        {"language": lang},
    ]
    
    # 分类过滤
    if category:
        query["category"] = {"$regex": f"^{re.escape(category)}$", "$options": "i"}
    
    # 标签过滤
    if tag:
        query["tags"] = {"$regex": f"^{re.escape(tag)}$", "$options": "i"}
    
    # 查询并排序（按更新时间倒序）
    cursor = collection.find(query).sort("updatedAt", -1)
    entries = await cursor.to_list(length=1000)
    
    # 转换 _id 为字符串
    for entry in entries:
        if "_id" in entry:
            entry["_id"] = str(entry["_id"])
    
    return entries


@router.get("/entries/search", response_model=list[EntrySearchResult], dependencies=[Depends(verify_read_key)])
async def search_entries(
    q: str = Query("", description="搜索关键词"),
    locale: Optional[str] = Query("en", description="语言过滤"),
    category: Optional[str] = Query(None, description="分类过滤"),
    tag: Optional[str] = Query(None, description="标签过滤"),
):
    """
    搜索文章
    GET /api/entries/search
    """
    collection = get_entries_collection()
    
    # 构建查询条件
    query = {}
    conditions = []
    
    # 语言过滤
    conditions.append({
        "$or": [
            {"locale": locale},
            {"language": locale},
        ]
    })
    
    # 搜索关键词
    if q:
        search_regex = {"$regex": re.escape(q), "$options": "i"}
        conditions.append({
            "$or": [
                {"title": search_regex},
                {"content": search_regex},
                {"sections.content": search_regex},
                {"tags": search_regex},
            ]
        })
    
    # 分类过滤
    if category:
        conditions.append({"category": {"$regex": f"^{re.escape(category)}$", "$options": "i"}})
    
    # 标签过滤
    if tag:
        conditions.append({"tags": {"$regex": f"^{re.escape(tag)}$", "$options": "i"}})
    
    if conditions:
        query["$and"] = conditions
    
    # 查询并排序
    cursor = collection.find(query).sort("updatedAt", -1)
    entries = await cursor.to_list(length=100)
    
    # 构建搜索结果
    results = []
    for entry in entries:
        # 提取摘要
        plain_text = ""
        if entry.get("content"):
            plain_text = entry["content"]
        elif entry.get("sections"):
            plain_text = " ".join(s.get("content", "") for s in entry["sections"])
        
        # 清理 markdown 格式
        plain_text = re.sub(r"[#*`\n]", " ", plain_text)
        plain_text = re.sub(r"\s+", " ", plain_text).strip()
        
        excerpt = plain_text[:150] + ("..." if len(plain_text) > 150 else "")
        
        results.append(EntrySearchResult(
            slug=entry.get("slug", ""),
            title=entry.get("title", ""),
            excerpt=excerpt,
            author=entry.get("authorId"),
            date=entry.get("updatedAt", "")[:10] if entry.get("updatedAt") else "",
            updatedAt=entry.get("updatedAt"),
            tags=entry.get("tags"),
            category=entry.get("category"),
        ))
    
    return results


@router.get("/entries/{slug}", response_model=dict, dependencies=[Depends(verify_read_key)])
async def get_entry(slug: str):
    """
    获取单篇文章
    GET /api/entries/{slug}
    """
    collection = get_entries_collection()
    
    entry = await collection.find_one({"slug": slug})
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entry not found"
        )
    
    # 转换 _id 为字符串
    if "_id" in entry:
        entry["_id"] = str(entry["_id"])
    
    return entry


@router.get("/categories", response_model=list[CategoryCount], dependencies=[Depends(verify_read_key)])
async def get_categories():
    """
    获取分类列表及文章数量
    GET /api/categories
    """
    collection = get_entries_collection()
    
    # 聚合统计每个分类的文章数
    pipeline = [
        {"$group": {
            "_id": "$category",
            "count": {"$sum": 1}
        }},
        {"$sort": {"count": -1}}
    ]
    
    cursor = collection.aggregate(pipeline)
    results = await cursor.to_list(length=100)
    
    categories = []
    for item in results:
        category_name = item["_id"] or "General"
        slug = re.sub(r"[^a-z0-9]+", "-", category_name.lower())
        slug = re.sub(r"(^-|-$)", "", slug)
        
        categories.append(CategoryCount(
            slug=slug,
            name=category_name,
            count=item["count"]
        ))
    
    return categories
