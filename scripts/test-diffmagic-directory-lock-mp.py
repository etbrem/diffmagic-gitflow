#!/usr/bin/env python3
"""Deterministic multiprocess tests for scripts/diffmagic-directory-lock.sh."""
from __future__ import annotations

import os
import signal
import subprocess
import tempfile
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "scripts" / "diffmagic-directory-lock.sh"


def bash_snippet(body: str, *, env: dict | None = None) -> subprocess.CompletedProcess[str]:
    script = f'set -euo pipefail\nsource "{LIB}"\n{body}'
    merged = os.environ.copy()
    if env:
        merged.update(env)
    return subprocess.run(
        ["bash", "-c", script],
        cwd=ROOT,
        env=merged,
        text=True,
        capture_output=True,
        timeout=60,
    )


def test_pause_after_mkdir_no_steal() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        lock = base / ".lock-artifact"
        pause = base / "mkdir-pause"
        pause.touch()
        holder = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lock="{lock}"; pause="{pause}"; '
                "export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=30; "
                'mkdir "$lock"; touch "${pause}.owner-ready"; '
                'while [[ -f "$pause" ]]; do sleep 0.01; done; '
                'DIFFMAGIC_DIR_LOCK_TOKEN="$(diffmagic_dir_lock_new_token)"; '
                'diffmagic_dir_lock_write_owner_metadata "$lock"; '
                'diffmagic_dir_lock_finish_init "$lock"; '
                'diffmagic_dir_lock_release_owned "$lock"',
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        ready = Path(str(pause) + ".owner-ready")
        for _ in range(200):
            if ready.is_file() and lock.is_dir() and not lock.joinpath("started_epoch").is_file():
                break
            time.sleep(0.02)
        else:
            holder.kill()
            raise AssertionError("holder did not pause after mkdir-only lock")
        challenger = bash_snippet(
            f'''
lock="{lock}"
export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=30
if diffmagic_dir_lock_try_acquire "$lock" 60 30; then
  echo "stole live mkdir-only lock" >&2
  exit 9
fi
exit 0
'''
        )
        assert challenger.returncode == 0, challenger.stderr
        assert lock.exists()
        pause.unlink()
        assert holder.wait(30) == 0, holder.stderr.read()


def test_simultaneous_acquire_one_winner() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock = Path(tmp) / "simul.lock"
        results: list[int] = []
        start = threading.Event()

        def worker() -> None:
            start.wait()
            proc = bash_snippet(
                f'''
lock="{lock}"
export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=1
if diffmagic_dir_lock_try_acquire "$lock" 60 1; then
  diffmagic_dir_lock_write_owner_metadata "$lock"
  diffmagic_dir_lock_finish_init "$lock"
  sleep 1
  exit 0
fi
exit 1
'''
            )
            results.append(proc.returncode)

        threads = [threading.Thread(target=worker) for _ in range(8)]
        for t in threads:
            t.start()
        start.set()
        for t in threads:
            t.join()
        assert results.count(0) == 1, results
        assert lock.exists()


def test_stale_reclaim_many_challengers() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock = Path(tmp) / "stale.lock"
        lock.mkdir()
        (lock / "pid").write_text("99999999\n", encoding="utf-8")
        (lock / "started_epoch").write_text(str(int(time.time()) - 7200), encoding="utf-8")
        (lock / "owner").write_text("dead-owner\n", encoding="utf-8")
        (lock / "ready").touch()
        winners: list[int] = []
        start = threading.Event()

        def reclaimer() -> None:
            start.wait()
            proc = bash_snippet(
                f'''
lock="{lock}"
export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=1
if diffmagic_dir_lock_try_acquire "$lock" 60 1; then
  diffmagic_dir_lock_write_owner_metadata "$lock"
  diffmagic_dir_lock_finish_init "$lock"
  sleep 1
  exit 0
fi
exit 1
'''
            )
            winners.append(proc.returncode)

        threads = [threading.Thread(target=reclaimer) for _ in range(6)]
        for t in threads:
            t.start()
        start.set()
        for t in threads:
            t.join()
        assert winners.count(0) == 1, winners


def test_owner_death_after_metadata_boundary() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock = Path(tmp) / "boundary.lock"
        proc = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lock="{lock}"; '
                "export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=1; "
                'diffmagic_dir_lock_try_acquire "$lock" 1 1; '
                'diffmagic_dir_lock_write_owner_metadata "$lock"; sleep 30',
            ],
            preexec_fn=os.setsid,
        )
        for _ in range(100):
            if lock.joinpath("started_epoch").is_file():
                break
            time.sleep(0.02)
        else:
            os.killpg(proc.pid, signal.SIGKILL)
            raise AssertionError("holder never wrote metadata")
        os.killpg(proc.pid, signal.SIGKILL)
        proc.wait(timeout=5)
        time.sleep(2)
        reclaim = bash_snippet(
            f'''
lock="{lock}"
export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=1
diffmagic_dir_lock_try_reclaim_stale "$lock" 1 1 || exit 2
mkdir "$lock" 2>/dev/null || exit 1
'''
        )
        assert reclaim.returncode == 0, (reclaim.stderr, reclaim.stdout)


def test_contender_cannot_remove_winner_lock() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock = Path(tmp) / "owned.lock"
        token_path = Path(tmp) / "holder.token"
        holder = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lock="{lock}"; token_file="{token_path}"; '
                "export DIFFMAGIC_DIR_LOCK_INIT_GRACE_SEC=30; "
                'diffmagic_dir_lock_try_acquire "$lock" 3600 30; '
                'diffmagic_dir_lock_write_owner_metadata "$lock"; '
                'diffmagic_dir_lock_finish_init "$lock"; '
                'echo "$DIFFMAGIC_DIR_LOCK_TOKEN" >"$token_file"; sleep 5; '
                'diffmagic_dir_lock_release_owned "$lock"',
            ],
        )
        for _ in range(100):
            if token_path.is_file():
                break
            time.sleep(0.02)
        else:
            holder.kill()
            raise AssertionError("holder did not publish lock token")
        token = token_path.read_text(encoding="utf-8").strip()
        attacker = bash_snippet(
            f'''
lock="{lock}"
export DIFFMAGIC_DIR_LOCK_TOKEN="not-the-owner"
diffmagic_dir_lock_release_owned "$lock"
if [[ -d "$lock" ]]; then exit 0; fi
exit 9
'''
        )
        assert attacker.returncode == 0, attacker.stderr
        assert (lock / "owner").read_text(encoding="utf-8").strip() == token
        holder.wait(30)


def main() -> None:
    test_pause_after_mkdir_no_steal()
    test_simultaneous_acquire_one_winner()
    test_stale_reclaim_many_challengers()
    test_owner_death_after_metadata_boundary()
    test_contender_cannot_remove_winner_lock()
    print("diffmagic-directory-lock multiprocess tests passed")


if __name__ == "__main__":
    main()