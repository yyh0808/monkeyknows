"""
Dev Wiki Webserver - FastAPI 入口
处理 CF Worker 通过 Tunnel 发送的 MongoDB CRUD 请求
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.db.mongodb import close_db, connect_db, db_is_ready, start_reconnect_loop, stop_reconnect_loop
from app.routers import query, create, update, delete, tutorials

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理。数据库暂时不可达时进程继续运行。"""
    await connect_db()
    start_reconnect_loop()
    yield
    await stop_reconnect_loop()
    await close_db()


app = FastAPI(
    title="Dev Wiki Webserver",
    description="MongoDB API 服务，处理 CF Worker 的数据请求",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS 配置（内网通信，可按需调整）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(query.router, prefix="/api", tags=["查询"])
app.include_router(create.router, prefix="/api", tags=["新建"])
app.include_router(update.router, prefix="/api", tags=["编辑"])
app.include_router(delete.router, prefix="/api", tags=["删除"])
app.include_router(tutorials.router, prefix="/api", tags=["教程"])

_OPEN_PATHS = {"/health", "/", "/docs", "/redoc", "/openapi.json"}


@app.middleware("http")
async def reject_when_database_down(request, call_next):
    path = request.url.path
    if path in _OPEN_PATHS or path.startswith("/docs"):
        return await call_next(request)
    if not db_is_ready():
        return JSONResponse(status_code=503, content={"detail": "数据库未连接"})
    return await call_next(request)


@app.get("/health")
async def health_check():
    """健康检查端点。数据库断开时返回 503，进程保持运行。"""
    if not db_is_ready():
        return JSONResponse(
            status_code=503,
            content={
                "status": "unavailable",
                "service": "dev-wiki-webserver",
                "database": "disconnected",
            },
        )
    return {
        "status": "ok",
        "service": "dev-wiki-webserver",
        "database": "connected",
    }


@app.get("/")
async def root():
    """根路径"""
    return {
        "service": "dev-wiki-webserver",
        "version": "1.0.0",
        "docs": "/docs",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
