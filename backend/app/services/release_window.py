"""Validation of the `dates` filter (release window, "YYYY-MM-DD,YYYY-MM-DD").

The frontend does not send an inverted range (it shows a message under the year fields instead),
but the API checks it too, so a hand-written request cannot reach RAWG with nonsense.
"""

from datetime import date


def check_release_window(value: str) -> tuple[date, date]:
    """Return (start, end) or raise ValueError with a message for the user."""
    parts = value.split(",")
    if len(parts) != 2:
        raise ValueError("Parametr dates musi mieć format YYYY-MM-DD,YYYY-MM-DD")
    try:
        start, end = (date.fromisoformat(part) for part in parts)
    except ValueError as exc:
        raise ValueError("Parametr dates zawiera nieprawidłową datę") from exc
    if start > end:
        raise ValueError("Początek zakresu dat nie może być późniejszy niż koniec")
    return start, end
