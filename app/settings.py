from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        extra="ignore",
    )

    faq_excel_path: Path = PROJECT_ROOT / "data/artel-faq.xlsx"
    openrouter_token: SecretStr = Field(min_length=1)
    openrouter_model: str = "deepseek/deepseek-v4.1-flash-1017"
    params_path: Path = PROJECT_ROOT / "profiles/catalog.json"
    # Modelga yuboriladigan FAQ satrlari chegarasi; 0 — butun jadval.
    faq_max_rows: int = Field(40, ge=0)
    frontend_origin: str = "http://localhost:3000"
    # Barcha foydalanuvchilar uchun umumiy chegara: model xarajatini cheklaydi.
    rate_limit_per_minute: int = Field(60, ge=1)
