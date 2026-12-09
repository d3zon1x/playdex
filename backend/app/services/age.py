"""ESRB rating -> minimum player age. The only copy of this mapping in the project.

RAWG returns only ESRB (no PEGI), so the age limit is derived from it (decision in README, #11).
Games without a rating are not restricted.
"""

ESRB_MIN_AGE: dict[str, int] = {
    "Everyone": 0,
    "Everyone 10+": 10,
    "Teen": 13,
    "Mature": 17,
    "Adults Only": 18,
}


def min_age(esrb_rating: str | None) -> int:
    """Minimum age for an ESRB label; missing or unknown labels mean no limit."""
    if not esrb_rating:
        return 0
    return ESRB_MIN_AGE.get(esrb_rating, 0)
