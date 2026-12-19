"""Tiny in-memory cache with expiry. Reused later for gold and cricket."""
import time

_store = {}


def cache_get(key):
    item = _store.get(key)
    if not item:
        return None
    value, expires_at = item
    if time.time() > expires_at:
        del _store[key]
        return None
    return value


def cache_set(key, value, ttl_seconds):
    _store[key] = (value, time.time() + ttl_seconds)
