from fastapi import APIRouter, HTTPException
from pymongo.errors import PyMongoError

from app.api.deps import MongoDb
from app.core.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health(db: MongoDb) -> dict[str, str]:
    try:
        db.command("ping")
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="The database is unavailable") from exc
    # "mock" = the catalog uses sample data instead of RAWG (the frontend then shows a banner)
    return {"status": "ok", "catalog": "mock" if settings.rawg_mock else "rawg"}
