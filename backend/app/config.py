import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    CHROMA_DB_DIR: str = "./chroma_db"
    SQLITE_DB_PATH: str = "./metadata.db"
    UPLOAD_DIR: str = "./uploaded_docs"

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Ensure directories exist
os.makedirs(settings.CHROMA_DB_DIR, exist_ok=True)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
# Ensure SQLite DB parent dir exists
sqlite_dir = os.path.dirname(settings.SQLITE_DB_PATH)
if sqlite_dir:
    os.makedirs(sqlite_dir, exist_ok=True)
