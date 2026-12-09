"""ESRB rating -> minimum player age. The only copy of this mapping in the project.

RAWG returns only ESRB (no PEGI), so the age limit is derived from it (decision in README, #11).
Games without a rating (or with "Rating Pending" / an unknown label) count as adults-only:
RAWG has no other age data (no PEGI, no age in descriptions), and many popular unrated games
are violent shooters (Counter-Strike, PUBG, Hotline Miami). Better to hide a harmless game from a
child than to show an adult one.
"""

ESRB_MIN_AGE: dict[str, int] = {
    "Everyone": 0,
    "Everyone 10+": 10,
    "Teen": 13,
    "Mature": 17,
    "Adults Only": 18,
}


# Minimum age for games without a usable ESRB rating.
UNRATED_MIN_AGE = 18


def min_age(esrb_rating: str | None) -> int:
    """Minimum age for an ESRB label; missing or unknown labels mean adults only."""
    if not esrb_rating:
        return UNRATED_MIN_AGE
    return ESRB_MIN_AGE.get(esrb_rating, UNRATED_MIN_AGE)
