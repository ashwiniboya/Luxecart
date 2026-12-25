import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from app.core.exceptions import AppError


class RateLimiter:
    def __init__(self, limit: int, window_seconds: int):
        self.limit = limit
        self.window = window_seconds
        self._hits: dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, key: str, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        cutoff = now - self.window
        with self._lock:
            hits = self._hits[key]
            while hits and hits[0] <= cutoff:
                hits.popleft()
            if len(hits) >= self.limit:
                return False
            hits.append(now)

            # Keep memory small: forget keys that have been idle
            if len(self._hits) > 10000:
                for k in [k for k, v in self._hits.items() if not v or v[-1] <= cutoff]:
                    del self._hits[k]
            return True


def rate_limit(name: str, limit: int, window_seconds: int):
    limiter = RateLimiter(limit, window_seconds)

    def dependency(request: Request) -> None:
        ip = request.client.host if request.client else "unknown"
        if not limiter.allow(f"{name}:{ip}"):
            raise AppError("Too many requests. Please wait a moment and try again.", 429)

    return dependency


quote_limit = rate_limit("quote", 30, 60)      # 30 coupon/total checks per minute
order_limit = rate_limit("order", 10, 60)      # 10 orders per minute
payment_limit = rate_limit("payment", 20, 60)  # 20 payment calls per minute