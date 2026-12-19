import os
import time

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException

from ..cache import cache_get, cache_set
from ..deps import get_current_user
from ..models import User

load_dotenv()
CRIC_KEY = (os.getenv("CRICAPI_KEY") or "").strip().strip('"').strip("'")
CRIC_URL = "https://api.cricapi.com/v1/currentMatches"

# The free plan allows 100 requests per day. Refreshing every 15 minutes
# uses at most 96 requests a day, even if the page is open all day.
FRESH_SECONDS = 15 * 60
STALE_SECONDS = 24 * 3600

router = APIRouter(prefix="/cricket", tags=["cricket"])
client = httpx.Client(timeout=10)


def _simplify(match: dict) -> dict:
    started = bool(match.get("matchStarted"))
    ended = bool(match.get("matchEnded"))
    if started and not ended:
        state = "live"
    elif ended:
        state = "finished"
    else:
        state = "upcoming"

    scores = []
    for s in match.get("score") or []:
        scores.append(
            {
                "inning": s.get("inning", ""),
                "runs": s.get("r"),
                "wickets": s.get("w"),
                "overs": s.get("o"),
            }
        )

    return {
        "id": match.get("id"),
        "name": match.get("name"),
        "type": (match.get("matchType") or "").upper(),
        "status": match.get("status"),
        "venue": match.get("venue"),
        "date": match.get("dateTimeGMT") or match.get("date"),
        "state": state,
        "scores": scores,
    }


@router.get("/live")
def live_scores(user: User = Depends(get_current_user)):
    if not CRIC_KEY:
        raise HTTPException(500, "CRICAPI_KEY is missing in .env")

    fresh = cache_get("cricket:fresh")
    if fresh is not None:
        return {**fresh, "stale": False}

    try:
        r = client.get(CRIC_URL, params={"apikey": CRIC_KEY, "offset": 0})
        body = r.json()
        if r.status_code != 200 or body.get("status") != "success":
            raise ValueError(f"CricAPI said ({r.status_code}): {body.get('reason') or body}")
    except (httpx.HTTPError, ValueError) as e:
        print("CRICKET ERROR:", repr(e))
        backup = cache_get("cricket:stale")
        if backup is not None:
            return {**backup, "stale": True}
        raise HTTPException(502, f"Cricket scores are not available: {e}")

    matches = [_simplify(m) for m in body.get("data", [])]
    order = {"live": 0, "upcoming": 1, "finished": 2}
    matches.sort(key=lambda m: order[m["state"]])

    result = {
        "matches": matches[:12],
        "fetched_at": int(time.time()),
        "hits_today": (body.get("info") or {}).get("hitsToday"),
        "hits_limit": (body.get("info") or {}).get("hitsLimit"),
    }
    cache_set("cricket:fresh", result, FRESH_SECONDS)
    cache_set("cricket:stale", result, STALE_SECONDS)
    return {**result, "stale": False}
