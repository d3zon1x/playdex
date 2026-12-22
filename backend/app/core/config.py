from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    database_url: str = "mongodb://playdex:playdex@localhost:27017/playdex?authSource=admin"
    cors_origins: str = "http://localhost:5173"
    rawg_api_key: str = ""
    rawg_base_url: str = "https://api.rawg.io/api"
    # Fallback mode: the catalog uses sample data (app/data/mock_games.json) instead of RAWG.
    # Useful without a RAWG key or while RAWG is down (as it was 10–21.11.2026).
    rawg_mock: bool = False

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
