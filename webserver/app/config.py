"""
配置管理模块
从环境变量读取配置，支持 .env 文件
"""
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """应用配置"""
    
    # MongoDB 副本集连接配置
    # 格式: mongodb://host1:port1,host2:port2,host3:port3/?replicaSet=rs0
    MONGODB_URI: str = "mongodb://localhost:27017/?replicaSet=rs0"
    MONGODB_DB_NAME: str = "dev_wiki"
    
    # API 鉴权密钥
    # READ_KEY: 只读操作（查询）
    # WRITE_KEY: 写操作（新建、编辑、删除）
    API_READ_KEY: str = ""
    API_WRITE_KEY: str = ""
    
    # 服务器配置
    HOST: str = "0.0.0.0"
    PORT: int = 8080
    DEBUG: bool = False
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """获取配置单例"""
    return Settings()
