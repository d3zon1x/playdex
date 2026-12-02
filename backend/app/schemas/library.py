import enum

from pydantic import BaseModel, Field, field_validator

from app.schemas.game import GameRead


class LibraryStatus(str, enum.Enum):
    backlog = "backlog"
    playing = "playing"
    completed = "completed"


class LibraryCreate(BaseModel):
    rawg_id: int = Field(ge=1)
    status: LibraryStatus = LibraryStatus.backlog


class LibraryUpdate(BaseModel):
    status: LibraryStatus | None = None
    user_rating: int | None = Field(default=None, ge=1, le=5)
    earned_achievement_ids: list[int] | None = Field(default=None, max_length=300)

    @field_validator("earned_achievement_ids")
    @classmethod
    def unique_achievement_ids(cls, value: list[int] | None) -> list[int] | None:
        if value is None:
            return None
        if any(item < 1 for item in value):
            raise ValueError("Identyfikator osiągnięcia musi być dodatni")
        return list(dict.fromkeys(value))


class LibraryRead(BaseModel):
    id: str
    status: LibraryStatus
    user_rating: int | None = Field(default=None, ge=1, le=5)
    earned_achievement_ids: list[int] = Field(default_factory=list)
    achievement_total: int | None = Field(default=None, ge=0)
    game: GameRead
