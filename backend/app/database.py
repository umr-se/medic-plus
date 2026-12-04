from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from .config import settings


class Database:
    client: AsyncIOMotorClient | None = None
    db: AsyncIOMotorDatabase | None = None


database = Database()


def connect() -> None:
    database.client = AsyncIOMotorClient(settings.mongo_url, uuidRepresentation="standard")
    database.db = database.client[settings.db_name]


def disconnect() -> None:
    if database.client is not None:
        database.client.close()
    database.client = None
    database.db = None


def get_db() -> AsyncIOMotorDatabase:
    if database.db is None:
        raise RuntimeError("Database is not connected")
    return database.db
