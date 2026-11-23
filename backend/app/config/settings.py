from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # Application
    APP_NAME: str = "ML Platform"
    ENV: str = "development"

    # MySQL configuration
    DB_HOST: str = "127.0.0.1"
    DB_PORT: int = 3306
    DB_USER: str
    DB_PASSWORD: str
    DB_NAME: str

    # API
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000

    # CORS (pour permettre au frontend de communiquer)
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # File storage
    UPLOAD_DIR: str = "uploaded_files"
    MODELS_DIR: str = "models"

    # Debug
    SQL_ECHO: bool = False

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
