"""
新建路由 - 创建文章 API
对齐 worker/src/handlers/entries.ts 的 handleCreateEntry
"""
import re
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import verify_write_key
from app.db.mongodb import get_entries_collection, get_versions_collection
from app.models.entry import EntryCreate

router = APIRouter()


def generate_slug(title: str) -> str:
    """从标题生成 URL 友好的 slug"""
    # 保留中文字符、字母和数字
    slug = title.lower()
    slug = re.sub(r"[^a-z0-9\u4e00-\u9fa5]+", "-", slug)
    slug = re.sub(r"(^-|-$)", "", slug)
    return slug


@router.post("/entries", dependencies=[Depends(verify_write_key)])
async def create_entry(data: EntryCreate):
    """
    创建新文章
    POST /api/entries
    
    请求体:
    - title: 标题（必填）
    - sections: 章节列表（必填，至少一个）
    - slug: URL slug（可选，自动生成）
    - 其他元数据字段
    
    返回:
    - success: 是否成功
    - entry: 创建的文章
    - message: 提示信息
    """
    entries_collection = get_entries_collection()
    versions_collection = get_versions_collection()
    
    # 验证 sections
    if not data.sections or len(data.sections) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one section is required"
        )
    
    # 生成 slug
    slug = data.slug or generate_slug(data.title)
    
    # 检查 slug 是否已存在
    existing = await entries_collection.find_one({"slug": slug})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Entry with this slug already exists"
        )
    
    # 构建文章文档
    now = datetime.utcnow().isoformat() + "Z"
    entry_id = str(uuid.uuid4())
    
    entry_doc = {
        "_id": entry_id,
        "slug": slug,
        "title": data.title,
        "sections": [s.model_dump() for s in data.sections],
        "tags": data.tags or [],
        "category": data.category or "General",
        "locale": data.locale or data.language or "en",
        "language": data.language or data.locale or "en",
        "authorId": data.authorId or "anonymous",
        "views": 0,
        "latestVersion": 1,
        "createdAt": now,
        "updatedAt": now,
    }
    
    # 添加可选元数据
    optional_fields = [
        "type", "license", "version", "documentationUrl",
        "officialWebsiteUrl", "forumUrl", "tutorialVideoUrl",
        "reliabilityIndex", "securityRisk", "applicableScenarios",
        "comparison", "dependencyTopology"
    ]
    for field in optional_fields:
        value = getattr(data, field, None)
        if value is not None:
            entry_doc[field] = value
    
    # 插入文章
    await entries_collection.insert_one(entry_doc)
    
    # 创建初始版本记录
    version_doc = {
        "_id": str(uuid.uuid4()),
        "entry": entry_id,
        "version": 1,
        "snapshot": entry_doc.copy(),
        "editor": data.authorId or "anonymous",
        "changeLog": "Initial creation",
        "createdAt": now,
    }
    await versions_collection.insert_one(version_doc)
    
    return {
        "success": True,
        "entry": entry_doc,
        "message": "Entry created successfully"
    }
