import re
from collections.abc import Callable

from fastapi import APIRouter, HTTPException, Query

from app.api.deps import MongoDb
from app.schemas.game import AchievementRead, FilterOption, GameDetail, GameRead, GameSearchResult
from app.services.age_filter import START, UPSTREAM_PAGE_SIZE, Cursor, UpstreamPage, collect_allowed
from app.services.catalog import detail_from_document, summary_from_rawg, tags_from_rawg, upsert_game
from app.services.rawg import RawgNotConfiguredError, RawgRequestError, raise_for_rawg, rawg_client
from app.services.release_window import check_release_window

router = APIRouter(tags=["games"])

_ID_LIST = re.compile(r"^\d+(,\d+)*$")
_ORDERING = {
    "name",
    "-name",
    "released",
    "-released",
    "rating",
    "-rating",
    "metacritic",
    "-metacritic",
    "added",
    "-added",
}


@router.get("/games", response_model=GameSearchResult)
def list_games(
    search: str | None = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1, le=500),
    page_size: int = Query(default=12, ge=1, le=40),
    genres: str | None = Query(default=None, description="Comma-separated RAWG genre ids"),
    platforms: str | None = Query(default=None, description="Comma-separated RAWG platform ids"),
    parent_platforms: str | None = Query(
        default=None, description="Comma-separated RAWG parent platform ids (PC, PlayStation…)"
    ),
    dates: str | None = Query(default=None, description="Release window, YYYY-MM-DD,YYYY-MM-DD"),
    ordering: str | None = Query(default=None),
    max_age: int | None = Query(
        default=None, ge=0, le=120, description="Player age: return only games allowed for it (cursor mode)"
    ),
    cursor: str | None = Query(default=None, max_length=64, description="next_cursor from the previous response"),
) -> GameSearchResult:
    """Search RAWG. An empty query returns popular games.

    With `max_age` the response holds only games allowed for that age and is paginated with
    `cursor`/`next_cursor` instead of `page` (see app/services/age_filter.py).
    """
    query = search.strip() if search else None
    genre_ids = _id_list(genres, "genres")
    platform_ids = _id_list(platforms, "platforms")
    parent_platform_ids = _id_list(parent_platforms, "parent_platforms")
    if dates:
        try:
            check_release_window(dates)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
    if ordering and ordering not in _ORDERING:
        raise HTTPException(status_code=422, detail="Nieobsługiwane sortowanie")

    def fetch(upstream_page: int, size: int) -> dict:
        return rawg_client.search_games(
            search=query,
            page=upstream_page,
            page_size=size,
            genres=genre_ids,
            platforms=platform_ids,
            parent_platforms=parent_platform_ids,
            dates=dates,
            ordering=ordering,
        )

    if max_age is not None:
        return _list_games_for_age(fetch, max_age=max_age, page_size=page_size, cursor=cursor)

    try:
        payload = fetch(page, page_size)
    except (RawgNotConfiguredError, RawgRequestError) as exc:
        raise_for_rawg(exc)

    count = payload.get("count")
    return GameSearchResult(
        count=count if isinstance(count, int) else 0,
        page=page,
        page_size=page_size,
        results=_summaries(payload),
    )


def _list_games_for_age(
    fetch: Callable[[int, int], dict], *, max_age: int, page_size: int, cursor: str | None
) -> GameSearchResult:
    try:
        start = Cursor.decode(cursor) if cursor else START
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Nieprawidłowy parametr cursor") from exc

    def fetch_page(upstream_page: int) -> UpstreamPage[GameRead]:
        try:
            payload = fetch(upstream_page, UPSTREAM_PAGE_SIZE)
        except RawgRequestError as exc:
            if exc.status_code == 404:  # past the last RAWG page
                return UpstreamPage(items=[], has_more=False)
            raise
        count = payload.get("count")
        has_more = bool(payload.get("next")) or (
            isinstance(count, int) and upstream_page * UPSTREAM_PAGE_SIZE < count
        )
        return UpstreamPage(items=_summaries(payload), has_more=has_more)

    try:
        portion = collect_allowed(
            fetch_page, lambda game: game.min_age <= max_age, page_size=page_size, cursor=start
        )
    except (RawgNotConfiguredError, RawgRequestError) as exc:
        raise_for_rawg(exc)

    return GameSearchResult(
        count=None,
        page=1,
        page_size=page_size,
        results=portion.items,
        next_cursor=portion.next_cursor.encode() if portion.next_cursor else None,
    )


def _summaries(payload: dict) -> list[GameRead]:
    results = []
    for item in payload.get("results") or []:
        if not isinstance(item, dict) or not isinstance(item.get("id"), int) or not isinstance(item.get("name"), str):
            continue
        results.append(summary_from_rawg(item))
    return results


@router.get("/genres", response_model=list[FilterOption])
def list_genres() -> list[FilterOption]:
    """Genres for the search filters."""
    try:
        rows = rawg_client.list_genres()
    except (RawgNotConfiguredError, RawgRequestError) as exc:
        raise_for_rawg(exc)
    options = [FilterOption.model_validate(tag) for tag in tags_from_rawg(rows)]
    return sorted(options, key=lambda option: option.name.casefold())


@router.get("/platforms", response_model=list[FilterOption])
def list_platforms() -> list[FilterOption]:
    """Platform families for the search filters, in RAWG's order (most popular first)."""
    try:
        rows = rawg_client.list_parent_platforms()
    except (RawgNotConfiguredError, RawgRequestError) as exc:
        raise_for_rawg(exc)
    return [FilterOption.model_validate(tag) for tag in tags_from_rawg(rows)]


@router.get("/games/{rawg_id}", response_model=GameDetail)
def get_game(rawg_id: int, db: MongoDb) -> GameDetail:
    """Fetch a game from RAWG and store it in MongoDB."""
    try:
        payload = rawg_client.get_game(rawg_id)
    except (RawgNotConfiguredError, RawgRequestError) as exc:
        raise_for_rawg(exc)

    description = payload.get("description_raw")
    try:
        document = upsert_game(db, payload, description if isinstance(description, str) else None)
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Nie udało się pobrać danych z RAWG") from exc
    return detail_from_document(document)


@router.get("/games/{rawg_id}/achievements", response_model=list[AchievementRead])
def list_achievements(rawg_id: int, db: MongoDb) -> list[AchievementRead]:
    """Achievements for a game. The total is stored on library entries so the list can show progress."""
    try:
        payload = rawg_client.get_achievements(rawg_id)
    except (RawgNotConfiguredError, RawgRequestError) as exc:
        raise_for_rawg(exc)

    items = _achievements(payload.get("results"))
    db.library.update_many({"game_id": rawg_id}, {"$set": {"achievement_total": len(items)}})
    return items


def _achievements(rows: object) -> list[AchievementRead]:
    if not isinstance(rows, list):
        return []
    items: list[AchievementRead] = []
    seen: set[int] = set()
    for row in rows:
        if not isinstance(row, dict):
            continue
        row_id = row.get("id")
        name = row.get("name")
        if (
            isinstance(row_id, bool)
            or not isinstance(row_id, int)
            or row_id < 1
            or row_id in seen
            or not isinstance(name, str)
            or not name.strip()
        ):
            continue
        seen.add(row_id)
        description = row.get("description")
        image = row.get("image")
        items.append(
            AchievementRead(
                id=row_id,
                name=name.strip(),
                description=description.strip() if isinstance(description, str) else "",
                image=image.strip() if isinstance(image, str) and image.strip() else None,
                percent=_percent(row.get("percent")),
            )
        )
    return items


def _percent(value: object) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value)
        except ValueError:
            return None
    return None


def _id_list(value: str | None, name: str) -> str | None:
    if value is None or not value.strip():
        return None
    normalized = ",".join(part.strip() for part in value.split(",") if part.strip())
    if not _ID_LIST.fullmatch(normalized):
        raise HTTPException(status_code=422, detail=f"Parametr {name} musi być listą identyfikatorów")
    return normalized
