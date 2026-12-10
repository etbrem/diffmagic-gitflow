#!/usr/bin/env python3
"""In-memory per-client token-bucket rate limiting for POST /api/runs."""
from __future__ import annotations

import threading
import time


class TokenBucketLimiter:
    def __init__(self, *, rate_per_min: float, burst: float) -> None:
        self.rate_per_sec = max(0.0, rate_per_min) / 60.0
        self.burst = max(1.0, burst)
        self._lock = threading.Lock()
        self._buckets: dict[str, tuple[float, float]] = {}

    def allow(self, client_key: str) -> bool:
        if self.rate_per_sec <= 0:
            return True
        now = time.monotonic()
        with self._lock:
            tokens, updated = self._buckets.get(client_key, (self.burst, now))
            tokens = min(self.burst, tokens + (now - updated) * self.rate_per_sec)
            if tokens < 1.0:
                self._buckets[client_key] = (tokens, now)
                return False
            self._buckets[client_key] = (tokens - 1.0, now)
            return True