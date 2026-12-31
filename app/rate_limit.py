import math
import time
from collections import deque
from collections.abc import Callable

WINDOW_SECONDS = 60.0


class RateLimiter:
    """Har kalit uchun oxirgi 60 soniyadagi so‘rovlarni sanaydi (xotirada, bitta jarayon)."""

    def __init__(self, limit: int, *, clock: Callable[[], float] = time.monotonic):
        self.limit = limit
        self._clock = clock
        self._hits: dict[object, deque[float]] = {}

    def retry_after(self, key: object) -> int:
        """Ruxsat bo‘lsa 0, aks holda necha soniya kutish kerakligini qaytaradi."""
        now = self._clock()
        hits = self._hits.setdefault(key, deque())
        while hits and now - hits[0] >= WINDOW_SECONDS:
            hits.popleft()
        if len(hits) >= self.limit:
            return max(1, math.ceil(WINDOW_SECONDS - (now - hits[0])))
        hits.append(now)
        return 0
