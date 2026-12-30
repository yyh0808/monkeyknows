"""
删除路由 - 删除文章 API
需要 WRITE_KEY + admin 角色双重验证
"""
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import verify_write_key, verify_admin_role
from app.db.mongodb import get_entries_collection, get_versions_collection

router = APIRouter()


@router.delete(
    "/entries/{slug}",
    dependencies=[Depends(verify_write_key), Depends(verify_admin_role)]
)
async def delete_entry(slug: str):
    """
    删除文章
    DELETE /api/entries/{slug}
    
    权限要求:
    - X-API-Key: WRITE_KEY
    - X-Admin-Role: admin
    
    同时删除:
    - entries 集合中的文章
    - versions 集合中的所有版本记录
    
    返回:
    - success: 是否成功
    - message: 提示信息
    - deleted: 删除的内容统计
    """
    entries_collection = get_entries_collection()
    versions_collection = get_versions_collection()
    
    # 查找文章
    entry = await entries_collection.find_one({"slug": slug})
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entry not found"
        )
    
    entry_id = str(entry["_id"])
    
    # 删除所有关联的版本记录
    versions_result = await versions_collection.delete_many({"entry": entry_id})
    
    # 删除文章
    entry_result = await entries_collection.delete_one({"slug": slug})
    
    if entry_result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete entry"
        )
    
    return {
        "success": True,
        "message": "Entry deleted successfully",
        "deleted": {
            "entry": 1,
            "versions": versions_result.deleted_count
        }
    }
