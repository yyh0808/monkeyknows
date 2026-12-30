"""
API Key 鉴权中间件
实现双密钥验证：READ_KEY（只读）和 WRITE_KEY（写操作）
"""
from fastapi import Header, HTTPException, status
from app.config import get_settings

settings = get_settings()


async def verify_read_key(
    x_api_key: str = Header(..., alias="X-API-Key", description="API 读取密钥")
) -> bool:
    """
    验证读取权限
    用于 GET 请求（查询操作）
    READ_KEY 或 WRITE_KEY 都可以访问
    """
    if not settings.API_READ_KEY and not settings.API_WRITE_KEY:
        # 未配置密钥时跳过验证（仅开发环境）
        return True
    
    if x_api_key == settings.API_READ_KEY or x_api_key == settings.API_WRITE_KEY:
        return True
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无效的 API Key",
        headers={"WWW-Authenticate": "API-Key"},
    )


async def verify_write_key(
    x_api_key: str = Header(..., alias="X-API-Key", description="API 写入密钥")
) -> bool:
    """
    验证写入权限
    用于 POST/PUT/DELETE 请求
    仅 WRITE_KEY 可以访问
    """
    if not settings.API_WRITE_KEY:
        # 未配置密钥时跳过验证（仅开发环境）
        return True
    
    if x_api_key == settings.API_WRITE_KEY:
        return True
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="无效的 API Key 或权限不足",
        headers={"WWW-Authenticate": "API-Key"},
    )


async def verify_admin_role(
    x_admin_role: str = Header(None, alias="X-Admin-Role", description="管理员角色标识")
) -> bool:
    """
    验证管理员角色
    用于删除操作，需要额外的角色验证
    必须配合 verify_write_key 使用
    """
    if x_admin_role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="需要管理员权限执行此操作",
        )
    return True
