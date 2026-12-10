#!/usr/bin/env python3
"""Structured request logging for docker/serve.py."""
from __future__ import annotations

import json
import sys
import time
from typing import Any


def log_event(event: str, **fields: Any) -> None:
    payload = {"ts": time.time(), "event": event, **fields}
    print(json.dumps(payload, sort_keys=True), file=sys.stderr, flush=True)