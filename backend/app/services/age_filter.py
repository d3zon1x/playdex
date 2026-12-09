"""Catalog filtered by player age, built on top of RAWG pages.

RAWG cannot filter by ESRB (it ignores esrb_rating/esrb params, checked 09.12.2026), so we walk
its result pages ourselves and keep only the allowed games. The total number of allowed games is
unknown without reading the whole catalog, so instead of page numbers the client gets a cursor:
"continue from upstream page P, item O".

This module is pure (no HTTP, no FastAPI): `fetch_page` is passed in, which keeps it easy to test.
"""

import base64
import binascii
from collections.abc import Callable
from dataclasses import dataclass
from typing import Generic, TypeVar

# How many games to ask RAWG for per upstream page (RAWG's maximum).
UPSTREAM_PAGE_SIZE = 40
# Upper bound of upstream pages read for one client request. Measured on the popular list:
# for age 10, 12 games need 2 RAWG pages, 36 games need 5-6; one page takes ~0.7-0.9 s.
MAX_UPSTREAM_PAGES = 5

T = TypeVar("T")


@dataclass(frozen=True)
class Cursor:
    page: int  # upstream RAWG page, from 1
    offset: int  # index of the first not yet returned item on that page

    def encode(self) -> str:
        raw = f"{self.page}.{self.offset}".encode()
        return base64.urlsafe_b64encode(raw).decode().rstrip("=")

    @classmethod
    def decode(cls, value: str) -> "Cursor":
        try:
            padded = value + "=" * (-len(value) % 4)
            page_text, offset_text = base64.urlsafe_b64decode(padded).decode().split(".")
            page, offset = int(page_text), int(offset_text)
        except (ValueError, UnicodeDecodeError, binascii.Error) as exc:
            raise ValueError("Invalid cursor") from exc
        if page < 1 or not 0 <= offset < UPSTREAM_PAGE_SIZE:
            raise ValueError("Invalid cursor")
        return cls(page=page, offset=offset)


START = Cursor(page=1, offset=0)


@dataclass(frozen=True)
class UpstreamPage(Generic[T]):
    items: list[T]
    has_more: bool  # is there an upstream page after this one


@dataclass(frozen=True)
class Portion(Generic[T]):
    items: list[T]
    next_cursor: Cursor | None  # None = the catalog is exhausted


def collect_allowed(
    fetch_page: Callable[[int], UpstreamPage[T]],
    is_allowed: Callable[[T], bool],
    *,
    page_size: int,
    cursor: Cursor = START,
    max_upstream_pages: int = MAX_UPSTREAM_PAGES,
) -> Portion[T]:
    """Return up to `page_size` allowed items starting at `cursor`.

    Fewer items (even zero) come back only when the catalog ends or the scan limit is reached;
    in the second case `next_cursor` points at the first unread upstream page, so the client can
    simply ask for more.
    """
    collected: list[T] = []
    page, offset = cursor.page, cursor.offset

    for _ in range(max_upstream_pages):
        upstream = fetch_page(page)
        items = upstream.items
        for index in range(offset, len(items)):
            if not is_allowed(items[index]):
                continue
            collected.append(items[index])
            if len(collected) == page_size:
                return Portion(collected, _after(page, index, len(items), upstream.has_more))
        if not upstream.has_more:
            return Portion(collected, None)
        page, offset = page + 1, 0

    return Portion(collected, Cursor(page=page, offset=0))


def _after(page: int, index: int, page_length: int, has_more: bool) -> Cursor | None:
    """Cursor right after item `index` of `page`, moving to the next page at its end."""
    if index + 1 < page_length:
        return Cursor(page=page, offset=index + 1)
    return Cursor(page=page + 1, offset=0) if has_more else None
