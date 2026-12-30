"""
编辑路由 - 更新文章 API
对齐 worker/src/handlers/entries.ts 的 handleUpdateEntry
"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import verify_write_key
from app.db.mongodb import get_entries_collection, get_versions_collection
from app.models.entry import EntryUpdate

router = APIRouter()


@router.put("/entries/{slug}", dependencies=[Depends(verify_write_key)])
async def update_entry(slug: str, data: EntryUpdate):
    """
    更新文章
    PUT /api/entries/{slug}
    
    请求体:
    - changeLog: 变更说明（必填）
    - title: 新标题（可选）
    - sections: 新章节（可选）
    - tags: 新标签（可选）
    - 其他可更新字段
    
    返回:
    - success: 是否成功
    - entry: 更新后的文章
    - message: 提示信息
    """
    entries_collection = get_entries_collection()
    versions_collection = get_versions_collection()
    
    # 查找现有文章
    existing = await entries_collection.find_one({"slug": slug})
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entry not found"
        )
    
    # 验证 changeLog
    if not data.changeLog:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="changeLog is required for updates"
        )
    
    # 验证 sections（如果提供）
    if data.sections is not None and len(data.sections) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Sections must be a non-empty array"
        )
    
    # 构建更新内容
    now = datetime.utcnow().isoformat() + "Z"
    new_version = (existing.get("latestVersion") or 1) + 1
    
    update_fields = {
        "updatedAt": now,
        "latestVersion": new_version,
    }
    
    # 基础字段更新
    if data.title is not None:
        update_fields["title"] = data.title
    
    if data.sections is not None:
        update_fields["sections"] = [s.model_dump() for s in data.sections]
    
    if data.tags is not None:
        update_fields["tags"] = data.tags
    
    if data.category is not None:
        update_fields["category"] = data.category
    
    # 可选元数据更新
    optional_fields = [
        "type", "license", "version", "documentationUrl",
        "officialWebsiteUrl", "forumUrl", "tutorialVideoUrl",
        "reliabilityIndex", "securityRisk", "applicableScenarios",
        "comparison", "dependencyTopology"
    ]
    for field in optional_fields:
        value = getattr(data, field, None)
        if value is not None:
            update_fields[field] = value
    
    # 执行更新
    result = await entries_collection.update_one(
        {"slug": slug},
        {"$set": update_fields}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update entry"
        )
    
    # 获取更新后的文档
    updated_entry = await entries_collection.find_one({"slug": slug})
    
    # 转换 _id 为字符串
    entry_id = str(updated_entry["_id"])
    updated_entry["_id"] = entry_id
    
    # 创建版本记录
    version_doc = {
        "_id": str(uuid.uuid4()),
        "entry": entry_id,
        "version": new_version,
        "snapshot": updated_entry.copy(),
        "editor": data.editorId or "anonymous",
        "changeLog": data.changeLog,
        "createdAt": now,
    }
    await versions_collection.insert_one(version_doc)
    
    return {
        "success": True,
        "entry": updated_entry,
        "message": "Entry updated successfully"
    }
