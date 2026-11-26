from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongo_uri: str = "mongodb://localhost:27017"
    db_name: str = "smart_employee_portal"
    jwt_secret: str
    jwt_expire_minutes: int = 60
    frontend_origin: str = "http://localhost:5173"
    model_config = {"env_file": ".env"}


settings = Settings()
