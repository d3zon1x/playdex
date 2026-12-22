from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class GenreRead(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


class PlatformRead(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


class FilterOption(BaseModel):
    id: int
    name: str
    slug: str


class GameRead(BaseModel):
    id: int
    name: str
    slug: str
    released: date | None = None
    background_image: str | None = None
    rating: float | None = None
    ratings_count: int = 0
    metacritic: int | None = None
    esrb_rating: str | None = None
    # Minimum player age derived from ESRB (app/services/age.py); 0 = no limit, no rating = 18.
    min_age: int = 0
    genres: list[GenreRead] = Field(default_factory=list)
    platforms: list[PlatformRead] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class GameDetail(GameRead):
    description: str | None = None


class AchievementRead(BaseModel):
    id: int
    name: str
    description: str = ""
    image: str | None = None
    percent: float | None = None


class GameSearchResult(BaseModel):
    # Total matches on RAWG; None when filtering by age, because the total of allowed games is unknown.
    count: int | None
    page: int
    page_size: int
    results: list[GameRead]
    # Only with max_age: where the next portion starts (opaque for the client); None = nothing more.
    next_cursor: str | None = None
