from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://agrivision_user:agrivision_pass@localhost:5432/agrivision_db"
    secret_key: str = "change-moi-en-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    weather_api_base_url: str = "https://api.open-meteo.com/v1/forecast"

    class Config:
        env_file = ".env"


settings = Settings()
