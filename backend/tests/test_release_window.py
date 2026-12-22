from datetime import date

import pytest

from app.services.release_window import check_release_window


def test_valid_window():
    assert check_release_window("2015-01-01,2020-12-31") == (date(2015, 1, 1), date(2020, 12, 31))


def test_single_day_is_allowed():
    assert check_release_window("2020-05-05,2020-05-05") == (date(2020, 5, 5), date(2020, 5, 5))


@pytest.mark.parametrize(
    "value",
    [
        "2021-01-01,2020-12-31",  # start after end
        "2020-13-01,2020-12-31",  # month 13
        "2020-01-01",  # one date only
        "2020-01-01,2020-12-31,2021-01-01",  # three dates
        "abc,def",
    ],
)
def test_rejects_bad_windows(value):
    with pytest.raises(ValueError):
        check_release_window(value)
