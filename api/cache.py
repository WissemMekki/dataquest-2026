import hashlib
import json
import os
from typing import Any

try:
    import redis
except Exception:  # pragma: no cover - optional dependency fallback
    redis = None


_cache = None
CACHE_AVAILABLE = False

if redis is not None:
    try:
        _cache = redis.Redis(
            host=os.getenv("REDIS_HOST", "localhost"),
            port=int(os.getenv("REDIS_PORT", "6379")),
            db=int(os.getenv("REDIS_DB", "0")),
            decode_responses=True,
        )
        _cache.ping()
        CACHE_AVAILABLE = True
    except Exception:
        _cache = None
        CACHE_AVAILABLE = False


def get_cache_key(data: dict[str, Any]) -> str:
    """Generate a deterministic hash key from input payload."""
    serialized = json.dumps(data, sort_keys=True, default=str)
    digest = hashlib.md5(serialized.encode("utf-8")).hexdigest()
    return f"pred:{digest}"


def get_cached_prediction(data: dict[str, Any]) -> dict[str, Any] | None:
    """Return cached prediction result when available."""
    if not CACHE_AVAILABLE or _cache is None:
        return None
    key = get_cache_key(data)
    cached = _cache.get(key)
    if not cached:
        return None
    try:
        return json.loads(cached)
    except Exception:
        return None


def set_cached_prediction(
    data: dict[str, Any], result: dict[str, Any], ttl: int = 3600
) -> None:
    """Store prediction result in cache for a bounded TTL."""
    if not CACHE_AVAILABLE or _cache is None:
        return
    key = get_cache_key(data)
    _cache.setex(key, ttl, json.dumps(result, default=str))
