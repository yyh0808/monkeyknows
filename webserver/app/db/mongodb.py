"""
MongoDB 副本集连接管理
支持 1主2从 集群配置
"""
import asyncio

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.config import get_settings

settings = get_settings()

# 全局数据库客户端和实例
_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None
_connect_lock = asyncio.Lock()
_reconnect_task: asyncio.Task | None = None

RECONNECT_INTERVAL_SECONDS = 15


def db_is_ready() -> bool:
    """当前是否已连上数据库。"""
    return _db is not None


async def connect_db() -> bool:
    """
    连接 MongoDB 副本集。
    失败时保留进程，由重连循环继续尝试。
    """
    global _client, _db

    async with _connect_lock:
        if _db is not None:
            return True

        client = AsyncIOMotorClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=10000,
            socketTimeoutMS=20000,
            maxPoolSize=50,
            minPoolSize=0,
        )
        try:
            await client.admin.command("ping")
            _client = client
            _db = client[settings.MONGODB_DB_NAME]
            print(f"[MongoDB] 已连接到数据库: {settings.MONGODB_DB_NAME}")
            return True
        except Exception as e:
            print(f"[MongoDB] 连接失败，服务保持运行并稍后重试: {e}")
            client.close()
            _client = None
            _db = None
            return False


async def close_db() -> None:
    """
    关闭数据库连接
    在应用关闭时调用
    """
    global _client, _db

    async with _connect_lock:
        if _client:
            _client.close()
            _client = None
            _db = None
            print("[MongoDB] 连接已关闭")


async def ensure_db() -> bool:
    """连接可用则保持，断开则清掉并重连。"""
    if _client is not None and _db is not None:
        try:
            await _client.admin.command("ping")
            return True
        except Exception as e:
            print(f"[MongoDB] 连接丢失，准备重连: {e}")
            await close_db()
    return await connect_db()


async def _reconnect_loop() -> None:
    while True:
        try:
            await ensure_db()
        except Exception as e:
            print(f"[MongoDB] 重连检查失败: {e}")
        await asyncio.sleep(RECONNECT_INTERVAL_SECONDS)


def start_reconnect_loop() -> None:
    global _reconnect_task
    if _reconnect_task is None or _reconnect_task.done():
        _reconnect_task = asyncio.create_task(_reconnect_loop())


async def stop_reconnect_loop() -> None:
    global _reconnect_task
    task = _reconnect_task
    _reconnect_task = None
    if task is not None:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


def get_db() -> AsyncIOMotorDatabase:
    """
    获取数据库实例
    用于依赖注入
    """
    if _db is None:
        raise RuntimeError("数据库未连接")
    return _db


def get_entries_collection():
    """获取 entries 集合"""
    return get_db()["entries"]


def get_versions_collection():
    """获取 versions 集合"""
    return get_db()["versions"]


def get_topics_collection():
    """获取 topics 集合（教程主题）"""
    return get_db()["topics"]


def get_articles_collection():
    """获取 articles 集合（教程文章）"""
    return get_db()["articles"]
