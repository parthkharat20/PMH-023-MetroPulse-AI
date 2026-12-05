import json
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    gemini_api_key: str = ""
    gemini_model_fast: str = "gemini-2.5-flash"
    gemini_model_reasoning: str = "gemini-2.5-pro"
    database_url: str = "sqlite:///./mahacommute.db"
    kyc_hmac_secret: str = "mahacommute-dev-secret-change-in-prod"
    cors_origins: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"
    app_env: str = "development"
    port: int = 8080

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    def parsed_cors_origins(self) -> list[str]:
        raw = self.cors_origins.strip()
        if not raw:
            return []
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(o).strip() for o in parsed if str(o).strip()]
            except json.JSONDecodeError:
                pass
        return [origin.strip() for origin in raw.split(",") if origin.strip()]


settings = Settings()
