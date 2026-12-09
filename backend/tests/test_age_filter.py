import pytest

from app.services.age import min_age
from app.services.age_filter import START, Cursor, UpstreamPage, collect_allowed

PAGE = 40


def make_catalog(ages: list[int]):
    """Fake RAWG: items are (id, min_age) split into pages of 40; records which pages were read."""
    items = list(enumerate(ages))
    reads: list[int] = []

    def fetch_page(page: int) -> UpstreamPage:
        reads.append(page)
        chunk = items[(page - 1) * PAGE : page * PAGE]
        return UpstreamPage(items=chunk, has_more=page * PAGE < len(items))

    return fetch_page, reads


def allowed_for(age: int):
    return lambda item: item[1] <= age


def read_all(fetch_page, is_allowed, page_size: int) -> list:
    out, cursor = [], START
    for _ in range(1000):
        portion = collect_allowed(fetch_page, is_allowed, page_size=page_size, cursor=cursor)
        out.extend(portion.items)
        if portion.next_cursor is None:
            return out
        cursor = portion.next_cursor
    raise AssertionError("cursor never ended")


def test_min_age_mapping():
    assert min_age("Mature") == 17
    assert min_age("Everyone 10+") == 10
    assert min_age("Everyone") == 0
    assert min_age("Adults Only") == 18


def test_unrated_games_are_adults_only():
    assert min_age(None) == 18
    assert min_age("") == 18
    assert min_age("Rating Pending") == 18
    assert min_age("Something New") == 18


def test_cursor_round_trip_and_rejects_garbage():
    cursor = Cursor(page=7, offset=13)
    assert Cursor.decode(cursor.encode()) == cursor
    for bad in ["", "abc", Cursor(page=1, offset=99).encode(), "MC4w"]:  # "MC4w" = "0.0" -> page 0
        with pytest.raises(ValueError):
            Cursor.decode(bad)


def test_returns_full_portion_of_allowed_items_only():
    ages = [17, 0, 13, 10, 18] * 40  # 200 games, 2 of every 5 allowed for a 10-year-old
    fetch_page, _ = make_catalog(ages)
    portion = collect_allowed(fetch_page, allowed_for(10), page_size=12)
    assert len(portion.items) == 12
    assert all(item[1] <= 10 for item in portion.items)
    assert portion.next_cursor is not None


def test_portions_cover_catalog_without_gaps_or_repeats():
    ages = [17, 0, 13, 10, 18, 0, 17] * 30  # 210 games over 6 upstream pages
    fetch_page, _ = make_catalog(ages)
    expected = [(i, a) for i, a in enumerate(ages) if a <= 10]
    for page_size in (1, 5, 12, 40):
        assert read_all(fetch_page, allowed_for(10), page_size) == expected


def test_scan_stops_after_upstream_page_limit():
    ages = [17] * PAGE * 10 + [0] * 5  # nothing allowed for 10 pages, then 5 games
    fetch_page, reads = make_catalog(ages)
    portion = collect_allowed(fetch_page, allowed_for(10), page_size=12, max_upstream_pages=5)
    assert portion.items == []
    assert reads == [1, 2, 3, 4, 5]
    assert portion.next_cursor == Cursor(page=6, offset=0)  # the client can continue from page 6


def test_end_of_catalog_has_no_cursor():
    fetch_page, _ = make_catalog([0, 0, 17])
    portion = collect_allowed(fetch_page, allowed_for(10), page_size=12)
    assert [item[0] for item in portion.items] == [0, 1]
    assert portion.next_cursor is None


def test_portion_ending_on_last_item_of_page_moves_to_next_page():
    ages = [17] * (PAGE - 1) + [0] + [0] * 3  # the only allowed item on page 1 is its last one
    fetch_page, _ = make_catalog(ages)
    portion = collect_allowed(fetch_page, allowed_for(10), page_size=1)
    assert portion.items == [(PAGE - 1, 0)]
    assert portion.next_cursor == Cursor(page=2, offset=0)
