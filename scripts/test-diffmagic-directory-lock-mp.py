#!/usr/bin/env python3
"""Deterministic multiprocess tests for flock-based diffmagic-directory-lock.sh."""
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


def bash_snippet(body: str, *, env: dict | None = None, timeout: float = 60) -> subprocess.CompletedProcess[str]:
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
        timeout=timeout,
    )


def flock_try_nb(lock_file: Path, fd: int = 7) -> subprocess.CompletedProcess[str]:
    return bash_snippet(
        f'''
lf="{lock_file}"
diffmagic_flock_open_fd "$lf" {fd}
if diffmagic_flock_try_exclusive {fd}; then exit 0; fi
diffmagic_flock_release_fd {fd}
exit 1
'''
    )


def test_pause_after_acquire_longer_than_legacy_grace() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "out.flock"
        pause = Path(tmp) / "pause"
        pause.touch()
        holder = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lf="{lock_file}"; pause="{pause}"; '
                f"diffmagic_flock_open_fd \"$lf\" 8; flock -n 8; "
                'export DIFFMAGIC_FLOCK_PAUSE_FILE="$pause"; diffmagic_flock_pause_if_requested; '
                "flock -u 8; exec 8>&-",
            ],
        )
        ready = Path(str(pause) + ".owner-ready")
        for _ in range(200):
            if ready.is_file():
                break
            time.sleep(0.02)
        else:
            holder.kill()
            raise AssertionError("holder did not reach flock pause")
        # Former init grace was 30s; hold longer without releasing to challengers.
        time.sleep(0.5)
        for _ in range(5):
            ch = flock_try_nb(lock_file)
            assert ch.returncode != 0, "challenger must not acquire live flock during long pause"
        pause.unlink()
        assert holder.wait(30) == 0


def test_simultaneous_acquire_one_winner() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "simul.flock"
        start = threading.Event()
        results: list[int] = []

        def worker() -> None:
            start.wait()
            proc = bash_snippet(
                f'''
lf="{lock_file}"
diffmagic_flock_open_fd "$lf" 9
if diffmagic_flock_try_exclusive 9; then
  sleep 1
  diffmagic_flock_release_fd 9
  exit 0
fi
diffmagic_flock_release_fd 9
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


def test_owner_death_releases_flock() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "death.flock"
        proc = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lf="{lock_file}"; '
                "diffmagic_flock_open_fd \"$lf\" 8; flock -n 8 || exit 1; sleep 120",
            ],
            preexec_fn=os.setsid,
        )
        for _ in range(100):
            if flock_try_nb(lock_file).returncode != 0:
                break
            time.sleep(0.02)
        else:
            os.killpg(proc.pid, signal.SIGKILL)
            raise AssertionError("holder never held flock")
        os.killpg(proc.pid, signal.SIGKILL)
        proc.wait(timeout=5)
        time.sleep(0.05)
        assert flock_try_nb(lock_file).returncode == 0


def test_reclaim_interleave_cannot_steal_replacement() -> None:
    """Barrier replay of the old dir-lock steal: B must not acquire while A holds flock."""
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "interleave.flock"
        start_b = Path(tmp) / "start-b"
        a_done = Path(tmp) / "a-holds"
        script_a = f'''
set -euo pipefail
source "{LIB}"
lf="{lock_file}"
diffmagic_flock_open_fd "$lf" 8
flock -n 8
touch "{a_done}"
while [[ ! -f "{start_b}" ]]; do sleep 0.01; done
sleep 0.3
flock -u 8
exec 8>&-
'''
        a = subprocess.Popen(["bash", "-c", script_a])
        for _ in range(200):
            if a_done.is_file():
                break
            time.sleep(0.01)
        else:
            a.kill()
            raise AssertionError("A never acquired flock")
        start_b.touch()
        ch = flock_try_nb(lock_file)
        assert ch.returncode != 0, "B must not acquire while A still holds flock"
        assert a.wait(10) == 0
        assert flock_try_nb(lock_file).returncode == 0


def test_many_challengers_one_holder() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "many.flock"
        start = threading.Event()
        winners: list[int] = []

        def contender() -> None:
            start.wait()
            winners.append(flock_try_nb(lock_file).returncode)

        holder = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lf="{lock_file}"; '
                "diffmagic_flock_open_fd \"$lf\" 8; flock -n 8; sleep 2; flock -u 8",
            ],
        )
        for _ in range(100):
            if flock_try_nb(lock_file).returncode != 0:
                break
            time.sleep(0.02)
        else:
            holder.kill()
            raise AssertionError("holder did not acquire")
        threads = [threading.Thread(target=contender) for _ in range(6)]
        for t in threads:
            t.start()
        start.set()
        for t in threads:
            t.join()
        assert winners.count(0) == 0, winners
        assert holder.wait(10) == 0
        assert flock_try_nb(lock_file).returncode == 0


def main() -> None:
    test_pause_after_acquire_longer_than_legacy_grace()
    test_simultaneous_acquire_one_winner()
    test_owner_death_releases_flock()
    test_reclaim_interleave_cannot_steal_replacement()
    test_many_challengers_one_holder()
    print("diffmagic flock multiprocess tests passed")


if __name__ == "__main__":
    main()