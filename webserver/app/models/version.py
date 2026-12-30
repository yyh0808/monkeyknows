"""
Version 数据模型
对齐 worker/src/utils/kv.ts 中的 Version 接口
用于记录 Entry 的版本历史
"""
from typing import Optional, Any
from pydantic import BaseModel, Field


class VersionBase(BaseModel):
    """Version 基础字段"""
    entry: str  # Entry 的 _id
    version: int
    snapshot: Any  # Entry 完整快照
    editor: str  # 编辑者 ID
    changeLog: Optional[str] = None


class Version(VersionBase):
    """完整的 Version 文档（从数据库读取）"""
    id: Optional[str] = Field(None, alias="_id")
    createdAt: Optional[str] = None
    
    class Config:
        populate_by_name = True


class VersionCreate(BaseModel):
    """创建 Version 请求体"""
    entry: str
    version: int
    snapshot: Any
    editor: str
    changeLog: Optional[str] = None
