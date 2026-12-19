import os
import time
from datetime import datetime, timedelta, timezone

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..cache import cache_get, cache_set
from ..database import get_db
from ..deps import get_current_user
from ..models import GoldPrice, User

load_dotenv()
GOLD_KEY = (os.getenv("GOLDAPI_KEY") or "").strip().strip('"').strip("'")
GOLD_URL = "https://www.goldapi.io/api/XAU/INR"

# Free plans have a small monthly request limit, so we call the API rarely.
FRESH_SECONDS = 2 * 3600          # reuse the price for 2 hours
STALE_SECONDS = 7 * 24 * 3600     # keep a backup copy for failures

router = APIRouter(prefix="/gold", tags=["gold"])
client = httpx.Client(timeout=10)


def _per_gram(data: dict, karat: int):
    """Use the API's per-gram value if present, else calculate from 24K."""
    value = data.get(f"price_gram_{karat}k")
    if value is None and data.get("price_gram_24k") is not None:
        value = data["price_gram_24k"] * karat / 24
    return round(value, 2) if value is not None else None


def _to_result(row: GoldPrice) -> dict:
    return {
        "currency": "INR",
        "per_gram_24k": row.per_gram_24k,
        "per_gram_22k": row.per_gram_22k,
        "per_gram_18k": row.per_gram_18k,
        "per_ounce": row.per_ounce,
        "change_percent": row.change_percent,
        "fetched_at": int(row.recorded_at.replace(tzinfo=timezone.utc).timestamp()),
    }


@router.get("")
def gold_rate(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not GOLD_KEY:
        raise HTTPException(500, "GOLDAPI_KEY is missing in .env")

    fresh = cache_get("gold:fresh")
    if fresh is not None:
        return {**fresh, "stale": False}

    # The database remembers the last price, so restarting the server
    # does not waste an API request.
    latest = db.query(GoldPrice).order_by(GoldPrice.recorded_at.desc()).first()
    if latest:
        age = (datetime.utcnow() - latest.recorded_at).total_seconds()
        if age < FRESH_SECONDS:
            result = _to_result(latest)
            cache_set("gold:fresh", result, FRESH_SECONDS - age)
            return {**result, "stale": False}

    try:
        r = client.get(GOLD_URL, headers={"x-access-token": GOLD_KEY})
        data = r.json()
        if r.status_code != 200 or "price" not in data:
            raise ValueError(f"GoldAPI said ({r.status_code}): {data}")
    except (httpx.HTTPError, ValueError) as e:
        print("GOLD ERROR:", repr(e))
        backup = cache_get("gold:stale")
        if backup is None and latest:
            backup = _to_result(latest)
        if backup is not None:
            return {**backup, "stale": True}
        raise HTTPException(502, f"Gold rate is not available: {e}")

    row = GoldPrice(
        per_gram_24k=_per_gram(data, 24),
        per_gram_22k=_per_gram(data, 22),
        per_gram_18k=_per_gram(data, 18),
        per_ounce=round(data["price"], 2),
        change_percent=data.get("chp"),
    )
    try:
        db.add(row)
        db.commit()
        db.refresh(row)
    except Exception as e:  # saving history must never break the live price
        db.rollback()
        print("GOLD SAVE ERROR:", repr(e))
        row.recorded_at = datetime.utcnow()

    result = _to_result(row)
    cache_set("gold:fresh", result, FRESH_SECONDS)
    cache_set("gold:stale", result, STALE_SECONDS)
    return {**result, "stale": False}


# ---------------- statistics ----------------
def _check_karat(karat: int):
    if karat not in (24, 22, 18):
        raise HTTPException(400, "karat must be 24, 22 or 18")


@router.get("/monthly")
def monthly_stats(
    karat: int = 24,
    months: int = Query(12, ge=1, le=36),
    offset: int = Query(0, ge=-840, le=840),  # minutes the user's clock is ahead of UTC
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _check_karat(karat)
    delta = timedelta(minutes=offset)

    now_local = datetime.utcnow() + delta
    year, month = now_local.year, now_local.month - (months - 1)
    while month <= 0:
        month += 12
        year -= 1
    start_utc = datetime(year, month, 1) - delta

    rows = (
        db.query(GoldPrice)
        .filter(GoldPrice.recorded_at >= start_utc)
        .order_by(GoldPrice.recorded_at)
        .all()
    )

    groups = {}
    for r in rows:
        value = getattr(r, f"per_gram_{karat}k")
        if value is None:
            continue
        key = (r.recorded_at + delta).strftime("%Y-%m")
        groups.setdefault(key, []).append(value)

    result = []
    for key in sorted(groups):
        vals = groups[key]
        first, last = vals[0], vals[-1]
        result.append(
            {
                "month": key,
                "avg": round(sum(vals) / len(vals), 2),
                "min": round(min(vals), 2),
                "max": round(max(vals), 2),
                "first": round(first, 2),
                "last": round(last, 2),
                "change_percent": round((last - first) / first * 100, 2) if first else None,
                "samples": len(vals),
            }
        )
    return {"karat": karat, "months": result, "total_samples": len(rows)}


@router.get("/daily")
def daily_stats(
    karat: int = 24,
    days: int = Query(30, ge=1, le=366),
    offset: int = Query(0, ge=-840, le=840),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _check_karat(karat)
    delta = timedelta(minutes=offset)

    now_local = datetime.utcnow() + delta
    start_local = (now_local - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)
    start_utc = start_local - delta

    rows = (
        db.query(GoldPrice)
        .filter(GoldPrice.recorded_at >= start_utc)
        .order_by(GoldPrice.recorded_at)
        .all()
    )

    groups = {}
    for r in rows:
        value = getattr(r, f"per_gram_{karat}k")
        if value is None:
            continue
        key = (r.recorded_at + delta).strftime("%Y-%m-%d")
        groups.setdefault(key, []).append(value)

    result = [
        {
            "date": key,
            "avg": round(sum(v) / len(v), 2),
            "min": round(min(v), 2),
            "max": round(max(v), 2),
            "last": round(v[-1], 2),
            "samples": len(v),
        }
        for key, v in sorted(groups.items())
    ]
    return {"karat": karat, "days": result, "total_samples": len(rows)}
