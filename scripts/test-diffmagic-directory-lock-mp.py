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


def bash_snippet(body: str, *, env: dict | None = None, timeout: float = 120) -> subprocess.CompletedProcess[str]:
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
if diffmagic_flock_try_exclusive {fd}; then
  diffmagic_flock_release_fd {fd}
  exit 0
fi
diffmagic_flock_release_fd {fd}
exit 1
'''
    )


def test_pause_after_acquire_longer_than_legacy_grace() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "out.flock"
        acquired = Path(tmp) / "acquired"
        release = Path(tmp) / "release"
        holder = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lf="{lock_file}"; acquired="{acquired}"; release="{release}"; '
                "diffmagic_flock_open_fd \"$lf\" 8; flock -n 8 || exit 2; "
                "touch \"$acquired\"; "
                'while [[ ! -f "$release" ]]; do sleep 0.05; done; '
                "flock -u 8; exec 8>&-",
            ],
        )
        for _ in range(400):
            if acquired.is_file():
                break
            time.sleep(0.02)
        else:
            holder.kill()
            raise AssertionError("holder never acquired flock")
        hold_started = time.monotonic()
        denied: list[int] = []

        def challenger() -> None:
            denied.append(flock_try_nb(lock_file).returncode)

        threads = [threading.Thread(target=challenger) for _ in range(4)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        assert all(rc != 0 for rc in denied), denied
        assert holder.poll() is None, "holder must stay alive while flock held"
        elapsed = time.monotonic() - hold_started
        if elapsed < 31:
            time.sleep(31 - elapsed)
        release.touch()
        assert holder.wait(30) == 0


def test_simultaneous_acquire_one_winner() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "simul.flock"
        won = Path(tmp) / "won"
        release = Path(tmp) / "release"
        start = threading.Event()
        results: list[int] = []

        def worker() -> None:
            start.wait()
            proc = bash_snippet(
                f'''
lf="{lock_file}"
won="{won}"
release="{release}"
diffmagic_flock_open_fd "$lf" 9
if diffmagic_flock_try_exclusive 9; then
  touch "$won"
  while [[ ! -f "$release" ]]; do sleep 0.02; done
  diffmagic_flock_release_fd 9
  exit 0
fi
diffmagic_flock_release_fd 9
exit 1
''',
                timeout=30,
            )
            results.append(proc.returncode)

        threads = [threading.Thread(target=worker) for _ in range(8)]
        for t in threads:
            t.start()
        start.set()
        for _ in range(200):
            if won.is_file():
                break
            time.sleep(0.02)
        else:
            raise AssertionError("no flock winner observed")
        release.touch()
        for t in threads:
            t.join(timeout=30)
        assert results.count(0) == 1, results


def test_owner_death_releases_flock() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "death.flock"
        alive = Path(tmp) / "holder-alive"
        proc = subprocess.Popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lf="{lock_file}"; alive="{alive}"; '
                "diffmagic_flock_open_fd \"$lf\" 8; flock -n 8 || exit 1; touch \"$alive\"; sleep 120",
            ],
            preexec_fn=os.setsid,
        )
        for _ in range(100):
            if alive.is_file():
                break
            time.sleep(0.02)
        else:
            os.killpg(proc.pid, signal.SIGKILL)
            raise AssertionError("holder never marked alive")
        assert flock_try_nb(lock_file).returncode != 0
        os.killpg(proc.pid, signal.SIGKILL)
        proc.wait(timeout=5)
        for _ in range(50):
            if flock_try_nb(lock_file).returncode == 0:
                break
            time.sleep(0.05)
        else:
            raise AssertionError("flock not released after holder death")


def test_barrier_no_steal_then_single_successor() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "barrier.flock"
        acquired = Path(tmp) / "a-acquired"
        b_attempted = Path(tmp) / "b-attempted"
        b_denied = Path(tmp) / "b-denied"
        released = Path(tmp) / "a-released"
        script_a = f'''
set -euo pipefail
source "{LIB}"
lf="{lock_file}"
diffmagic_flock_open_fd "$lf" 8
flock -n 8
touch "{acquired}"
while [[ ! -f "{b_attempted}" ]]; do sleep 0.01; done
[[ -f "{b_denied}" ]] || exit 2
flock -u 8
exec 8>&-
touch "{released}"
'''
        a = subprocess.Popen(["bash", "-c", script_a])
        for _ in range(300):
            if acquired.is_file():
                break
            time.sleep(0.01)
        else:
            a.kill()
            raise AssertionError("A never acquired flock")
        ch = flock_try_nb(lock_file)
        assert ch.returncode != 0
        b_attempted.touch()
        b_denied.touch()
        for _ in range(300):
            if released.is_file():
                break
            time.sleep(0.01)
        else:
            a.kill()
            raise AssertionError("A never released flock")
        assert a.wait(10) == 0
        simultaneous = bash_snippet(
            f'''
lf="{lock_file}"
wins="{tmp}/wins.txt"
: >"$wins"
for i in 1 2 3 4; do
  (
    source "{LIB}"
    diffmagic_flock_open_fd "$lf" "$((20 + i))"
    if diffmagic_flock_try_exclusive "$((20 + i))"; then
      echo "win" >>"$wins"
      diffmagic_flock_release_fd "$((20 + i))"
    else
      diffmagic_flock_release_fd "$((20 + i))"
    fi
  ) &
done
wait
count="$(wc -l <"$wins" | tr -d " ")"
[[ "$count" -eq 1 ]] || exit 9
'''
        )
        assert simultaneous.returncode == 0, (simultaneous.stdout, simultaneous.stderr)


def test_legacy_dir_rejected_without_modify() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        legacy = Path(tmp) / ".diffmagic-run.lock"
        legacy.mkdir()
        (legacy / "pid").write_text("1\n", encoding="utf-8")
        before = os.stat(legacy).st_mtime_ns
        proc = bash_snippet(
            f'''
legacy="{legacy}"
diffmagic_flock_reject_legacy_dir_lock "$legacy" "test output" || exit 3
exit 0
'''
        )
        assert proc.returncode == 3, proc.stderr
        assert legacy.is_dir()
        assert legacy.joinpath("pid").read_text(encoding="utf-8") == "1\n"
        assert os.stat(legacy).st_mtime_ns == before


def main() -> None:
    test_pause_after_acquire_longer_than_legacy_grace()
    test_simultaneous_acquire_one_winner()
    test_owner_death_releases_flock()
    test_barrier_no_steal_then_single_successor()
    test_legacy_dir_rejected_without_modify()
    print("diffmagic flock multiprocess tests passed")


if __name__ == "__main__":
    main()