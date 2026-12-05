from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    gemini_api_key: str = ""
    gemini_model_fast: str = "gemini-2.5-flash"
    gemini_model_reasoning: str = "gemini-2.5-pro"
    database_url: str = "sqlite:///./mahacommute.db"
    kyc_hmac_secret: str = "mahacommute-dev-secret-change-in-prod"
    app_env: str = "development"
    port: int = 8080

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
