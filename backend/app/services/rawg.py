import threading
import time
from collections import OrderedDict
from typing import Any, NoReturn

import httpx
from fastapi import HTTPException

from app.core.config import settings

# Gatunki i platformy zmieniają się rzadko, więc trzymamy je w pamięci.
_REFERENCE_TTL_SECONDS = 24 * 60 * 60
# Search pages are cached briefly: the age filter (app/services/age_filter.py) reads several RAWG
# pages per request and "Załaduj więcej" would otherwise fetch them again, burning the API quota.
_SEARCH_TTL_SECONDS = 10 * 60
_SEARCH_CACHE_SIZE = 256


class RawgNotConfiguredError(Exception):
    pass


class RawgRequestError(Exception):
    def __init__(self, status_code: int) -> None:
        self.status_code = status_code
        super().__init__(f"RAWG request failed with status {status_code}")


class RawgClient:
    def __init__(self) -> None:
        self._client = httpx.Client(timeout=20.0)
        self._cache: dict[str, tuple[float, list[dict[str, Any]]]] = {}
        self._search_cache: OrderedDict[tuple, tuple[float, dict[str, Any]]] = OrderedDict()
        self._search_lock = threading.Lock()  # FastAPI runs sync endpoints in a thread pool

    def search_games(
        self,
        *,
        search: str | None,
        page: int,
        page_size: int,
        genres: str | None = None,
        platforms: str | None = None,
        parent_platforms: str | None = None,
        dates: str | None = None,
        ordering: str | None = None,
    ) -> dict[str, Any]:
        params: dict[str, str | int] = {"page": page, "page_size": page_size}
        if search:
            params["search"] = search
        if genres:
            params["genres"] = genres
        if platforms:
            params["platforms"] = platforms
        if parent_platforms:
            params["parent_platforms"] = parent_platforms
        if dates:
            params["dates"] = dates
        if ordering:
            params["ordering"] = ordering
        return self._cached_search(params)

    def _cached_search(self, params: dict[str, str | int]) -> dict[str, Any]:
        key = tuple(sorted(params.items()))
        now = time.monotonic()
        with self._search_lock:
            hit = self._search_cache.get(key)
            if hit and now - hit[0] < _SEARCH_TTL_SECONDS:
                self._search_cache.move_to_end(key)
                return hit[1]
        payload = self._get("/games", params)  # outside the lock: a slow RAWG call must not block others
        with self._search_lock:
            self._search_cache[key] = (now, payload)
            self._search_cache.move_to_end(key)
            while len(self._search_cache) > _SEARCH_CACHE_SIZE:
                self._search_cache.popitem(last=False)
        return payload

    def get_game(self, rawg_id: int) -> dict[str, Any]:
        return self._get(f"/games/{rawg_id}", {})

    def get_achievements(self, rawg_id: int) -> dict[str, Any]:
        results: list[dict[str, Any]] = []
        count = 0
        for page in range(1, 6):
            payload = self._get(f"/games/{rawg_id}/achievements", {"page": page, "page_size": 40})
            if page == 1:
                raw_count = payload.get("count")
                count = raw_count if isinstance(raw_count, int) else 0
            batch = payload.get("results")
            if isinstance(batch, list):
                results.extend(row for row in batch if isinstance(row, dict))
            if not payload.get("next") or (count and len(results) >= count):
                break
        return {"count": count or len(results), "results": results}

    def list_genres(self) -> list[dict[str, Any]]:
        return self._cached_results("/genres")

    def list_parent_platforms(self) -> list[dict[str, Any]]:
        """Platform families (PC, PlayStation, Xbox…), not every console generation."""
        return self._cached_results("/platforms/lists/parents")

    def _cached_results(self, path: str) -> list[dict[str, Any]]:
        cached = self._cache.get(path)
        if cached and time.monotonic() - cached[0] < _REFERENCE_TTL_SECONDS:
            return cached[1]
        results = self._get(path, {"page_size": 40}).get("results")
        rows = [row for row in results if isinstance(row, dict)] if isinstance(results, list) else []
        self._cache[path] = (time.monotonic(), rows)
        return rows

    def _get(self, path: str, params: dict[str, str | int]) -> dict[str, Any]:
        api_key = settings.rawg_api_key.strip()
        if not api_key:
            raise RawgNotConfiguredError
        try:
            response = self._client.get(f"{settings.rawg_base_url.rstrip('/')}{path}", params={**params, "key": api_key})
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise RawgRequestError(exc.response.status_code) from exc
        except httpx.HTTPError as exc:
            raise RawgRequestError(0) from exc

        data = response.json()
        if not isinstance(data, dict):
            raise RawgRequestError(response.status_code)
        return data


def _make_client() -> RawgClient:
    if settings.rawg_mock:
        from app.services.rawg_mock import MockRawgClient

        return MockRawgClient()  # type: ignore[return-value]  # same interface as RawgClient
    return RawgClient()


rawg_client = _make_client()


def raise_for_rawg(exc: Exception) -> NoReturn:
    if isinstance(exc, RawgNotConfiguredError):
        raise HTTPException(status_code=503, detail="Brak klucza RAWG_API_KEY") from exc
    if isinstance(exc, RawgRequestError):
        if exc.status_code == 404:
            raise HTTPException(status_code=404, detail="Nie znaleziono gry") from exc
        raise HTTPException(status_code=502, detail="Nie udało się pobrać danych z RAWG") from exc
    raise exc
