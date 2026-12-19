import os
from concurrent.futures import ThreadPoolExecutor

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException

from ..cache import cache_get, cache_set
from ..deps import get_current_user
from ..models import User

load_dotenv()
OMDB_KEY = os.getenv("OMDB_API_KEY")
TMDB_KEY = os.getenv("TMDB_API_KEY")

OMDB_URL = "https://www.omdbapi.com/"
TMDB_URL = "https://api.themoviedb.org/3"

router = APIRouter(prefix="/movies", tags=["movies"])

# One shared client keeps connections open, so later requests are faster
client = httpx.Client(timeout=10)
# Lets us run the TMDB work at the same time as the OMDb call
pool = ThreadPoolExecutor(max_workers=4)


def _clean(value):
    """OMDb returns the text 'N/A' for missing data."""
    return None if value in (None, "N/A") else value


@router.get("/search")
def search_movies(q: str, user: User = Depends(get_current_user)):
    if not OMDB_KEY:
        raise HTTPException(500, "OMDB_API_KEY is missing in .env")
    q = q.strip()
    if len(q) < 2:
        raise HTTPException(400, "Type at least 2 characters")

    key = f"movie-search:{q.lower()}"
    cached = cache_get(key)
    if cached is not None:
        return cached

    try:
        r = client.get(OMDB_URL, params={"apikey": OMDB_KEY, "s": q, "type": "movie"})
        data = r.json()
    except httpx.HTTPError:
        raise HTTPException(502, "Movie service is not reachable right now")

    if data.get("Response") == "False":
        results = []  # "Movie not found" is a normal empty result
    else:
        results = [
            {
                "imdb_id": m["imdbID"],
                "title": m["Title"],
                "year": m["Year"],
                "poster": _clean(m.get("Poster")),
            }
            for m in data.get("Search", [])
        ]

    cache_set(key, results, 3600)  # 1 hour
    return results


def _get_reviews(imdb_id: str):
    """TMDB reviews. If TMDB fails we return [] so the page still works."""
    if not TMDB_KEY:
        return []
    try:
        found = client.get(
            f"{TMDB_URL}/find/{imdb_id}",
            params={"api_key": TMDB_KEY, "external_source": "imdb_id"},
        ).json()
        movies = found.get("movie_results", [])
        if not movies:
            return []
        tmdb_id = movies[0]["id"]
        rev = client.get(
            f"{TMDB_URL}/movie/{tmdb_id}/reviews",
            params={"api_key": TMDB_KEY},
        ).json()
        reviews = []
        for item in rev.get("results", [])[:5]:
            content = item.get("content", "")
            reviews.append(
                {
                    "author": item.get("author", "Anonymous"),
                    "rating": (item.get("author_details") or {}).get("rating"),
                    "content": content[:500] + ("..." if len(content) > 500 else ""),
                }
            )
        return reviews
    except Exception:
        # Reviews are optional, so any failure here must not break the page
        return []


@router.get("/{imdb_id}")
def movie_details(imdb_id: str, user: User = Depends(get_current_user)):
    if not OMDB_KEY:
        raise HTTPException(500, "OMDB_API_KEY is missing in .env")

    key = f"movie-detail:{imdb_id}"
    cached = cache_get(key)
    if cached is not None:
        return cached

    # Start the TMDB reviews work now, in the background
    reviews_future = pool.submit(_get_reviews, imdb_id)

    try:
        r = client.get(OMDB_URL, params={"apikey": OMDB_KEY, "i": imdb_id, "plot": "short"})
        d = r.json()
    except httpx.HTTPError:
        raise HTTPException(502, "Movie service is not reachable right now")

    if d.get("Response") == "False":
        raise HTTPException(404, "Movie not found")

    result = {
        "imdb_id": imdb_id,
        "title": d.get("Title"),
        "year": d.get("Year"),
        "genre": _clean(d.get("Genre")),
        "runtime": _clean(d.get("Runtime")),
        "director": _clean(d.get("Director")),
        "actors": _clean(d.get("Actors")),
        "plot": _clean(d.get("Plot")),
        "poster": _clean(d.get("Poster")),
        "imdb_rating": _clean(d.get("imdbRating")),
        "imdb_votes": _clean(d.get("imdbVotes")),
        "reviews": reviews_future.result(),  # waits only if TMDB isn't done yet
    }
    cache_set(key, result, 6 * 3600)  # 6 hours
    return result
