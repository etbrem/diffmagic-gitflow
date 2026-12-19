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
    script = "set -euo pipefail" + chr(10) + f'source "{LIB}"' + chr(10) + body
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


_ACTIVE_PROCESSES: set[subprocess.Popen[str]] = set()
_ACTIVE_PROCESSES_LOCK = threading.Lock()

def _managed_bash_snippet(body: str, *, env: dict | None = None, timeout: float = 30) -> subprocess.CompletedProcess[str]:
    """Run a worker shell in its own process group for deterministic cleanup."""
    script = f'set -euo pipefail\\nsource "{LIB}"\\n{body}'
    merged = os.environ.copy()
    if env:
        merged.update(env)
    proc = subprocess.Popen(["bash", "-c", script], cwd=ROOT, env=merged, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True)
    with _ACTIVE_PROCESSES_LOCK:
        _ACTIVE_PROCESSES.add(proc)
    try:
        stdout, stderr = proc.communicate(timeout=timeout)
        return subprocess.CompletedProcess(proc.args, proc.returncode, stdout, stderr)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        _stdout, stderr = proc.communicate()
        raise AssertionError(f"managed flock worker timed out after {timeout}s: {stderr}")
    finally:
        with _ACTIVE_PROCESSES_LOCK:
            _ACTIVE_PROCESSES.discard(proc)

def _tracked_popen(*args, **kwargs) -> subprocess.Popen[str]:
    """Register standalone holders so the test runner can always terminate/reap them."""
    kwargs.setdefault("start_new_session", True)
    proc = subprocess.Popen(*args, **kwargs)
    with _ACTIVE_PROCESSES_LOCK:
        _ACTIVE_PROCESSES.add(proc)
    return proc

def _terminate_managed_processes() -> None:
    with _ACTIVE_PROCESSES_LOCK:
        processes = list(_ACTIVE_PROCESSES)
    for proc in processes:
        if proc.poll() is None:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
    for proc in processes:
        try:
            proc.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.communicate()

def _wait_for_files(paths: list[Path], *, timeout: float = 30, label: str = "") -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if all(p.is_file() for p in paths):
            return
        time.sleep(0.02)
    missing = [str(p) for p in paths if not p.is_file()]
    raise AssertionError(f"timeout waiting for markers ({label}): {missing}")


def _join_threads(threads: list[threading.Thread], *, timeout: float = 30) -> None:
    deadline = time.monotonic() + timeout
    for thread in threads:
        thread.join(timeout=max(0.0, deadline - time.monotonic()))
    if any(thread.is_alive() for thread in threads):
        _terminate_managed_processes()
        for thread in threads:
            thread.join(timeout=5)
    if any(thread.is_alive() for thread in threads):
        raise AssertionError("worker thread did not finish after subprocess cleanup")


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
        holder = _tracked_popen(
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
    contenders = 8
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        lock_file = tmp_path / "simul.flock"
        won = tmp_path / "won"
        all_attempted = tmp_path / "all-attempted"
        start = threading.Event()
        results: list[int] = []
        threads: list[threading.Thread] = []

        def worker(index: int) -> None:
            start.wait()
            attempt = tmp_path / f"attempt-{index}"
            denied = tmp_path / f"denied-{index}"
            proc = _managed_bash_snippet(
                f'''
lf="{lock_file}"
won="{won}"
all_attempted="{all_attempted}"
attempt="{attempt}"
denied="{denied}"
diffmagic_flock_open_fd "$lf" 9
if diffmagic_flock_try_exclusive 9; then
  touch "$attempt"
  touch "$won"
  while [[ ! -f "$all_attempted" ]]; do sleep 0.02; done
  diffmagic_flock_release_fd 9
  exit 0
fi
touch "$attempt"
touch "$denied"
diffmagic_flock_release_fd 9
exit 1
''',
                timeout=30,
            )
            results.append(proc.returncode)

        try:
            threads = [threading.Thread(target=worker, args=(i,)) for i in range(contenders)]
            for thread in threads:
                thread.start()
            start.set()
            attempt_markers = [tmp_path / f"attempt-{i}" for i in range(contenders)]
            _wait_for_files(attempt_markers, label="all acquisition attempts")
            _wait_for_files([won], label="flock winner")
            denied_markers = [tmp_path / f"denied-{i}" for i in range(contenders)]
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                denied_count = sum(1 for p in denied_markers if p.is_file())
                if denied_count == contenders - 1:
                    break
                time.sleep(0.02)
            else:
                raise AssertionError("not all losers recorded denial before release")
            all_attempted.touch()
            _join_threads(threads)
        except Exception:
            all_attempted.touch()
            _terminate_managed_processes()
            _join_threads(threads, timeout=5)
            raise
        assert results.count(0) == 1, results


def test_owner_death_releases_flock() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        lock_file = Path(tmp) / "death.flock"
        alive = Path(tmp) / "holder-alive"
        proc = _tracked_popen(
            [
                "bash",
                "-c",
                f'set -euo pipefail; source "{LIB}"; lf="{lock_file}"; alive="{alive}"; '
                "diffmagic_flock_open_fd \"$lf\" 8; flock -n 8 || exit 1; touch \"$alive\"; sleep 120",
            ],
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
        a = _tracked_popen(["bash", "-c", script_a])
        race_n = 4
        race_tmp = Path(tmp)
        race_all_attempted = race_tmp / "race-all-attempted"
        race_start = threading.Event()
        race_results: list[int] = []
        race_threads: list[threading.Thread] = []
        try:
            for _ in range(300):
                if acquired.is_file():
                    break
                time.sleep(0.01)
            else:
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
                raise AssertionError("A never released flock")
            assert a.wait(10) == 0

            def race_worker(index: int) -> None:
                race_start.wait()
                fd = 20 + index
                attempt = race_tmp / f"race-attempt-{index}"
                denied = race_tmp / f"race-denied-{index}"
                won_mark = race_tmp / f"race-won-{index}"
                proc = _managed_bash_snippet(
                    f'''
lf="{lock_file}"
all_attempted="{race_all_attempted}"
attempt="{attempt}"
denied="{denied}"
won_mark="{won_mark}"
diffmagic_flock_open_fd "$lf" {fd}
if diffmagic_flock_try_exclusive {fd}; then
  touch "$attempt"
  touch "$won_mark"
  while [[ ! -f "$all_attempted" ]]; do sleep 0.02; done
  diffmagic_flock_release_fd {fd}
  exit 0
fi
touch "$attempt"
touch "$denied"
diffmagic_flock_release_fd {fd}
exit 1
''',
                    timeout=30,
                )
                race_results.append(proc.returncode)

            race_threads = [
                threading.Thread(target=race_worker, args=(i,)) for i in range(1, race_n + 1)
            ]
            for thread in race_threads:
                thread.start()
            race_start.set()
            race_attempts = [race_tmp / f"race-attempt-{i}" for i in range(1, race_n + 1)]
            _wait_for_files(race_attempts, label="post-release race attempts")
            race_denied = [race_tmp / f"race-denied-{i}" for i in range(1, race_n + 1)]
            race_wins = [race_tmp / f"race-won-{i}" for i in range(1, race_n + 1)]
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                denied_count = sum(1 for p in race_denied if p.is_file())
                win_count = sum(1 for p in race_wins if p.is_file())
                if denied_count == race_n - 1 and win_count == 1:
                    break
                time.sleep(0.02)
            else:
                raise AssertionError("post-release race: expected one winner and three denials")
            race_all_attempted.touch()
            _join_threads(race_threads)
            assert race_results.count(0) == 1, race_results
            assert race_results.count(1) == race_n - 1, race_results
        except Exception:
            race_all_attempted.touch()
            _terminate_managed_processes()
            _join_threads(race_threads, timeout=5)
            if a.poll() is None:
                a.kill()
                a.wait(timeout=5)
            raise


def test_lock_path_metacharacters_are_not_executed() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        marker = root / "command-substitution-ran"
        lock_file = root / ("out-$(touch " + marker.name + ");[literal].flock")
        proc = bash_snippet(
            'diffmagic_flock_open_fd "$LOCK_FILE" 7\ndiffmagic_flock_try_exclusive 7\ndiffmagic_flock_release_fd 7',
            env={"LOCK_FILE": str(lock_file)},
        )
        assert proc.returncode == 0, (proc.stdout, proc.stderr)
        assert lock_file.is_file(), f"literal lock path was not created: {lock_file}"
        assert not marker.exists(), "shell command substitution executed from lock pathname"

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
    try:
        test_pause_after_acquire_longer_than_legacy_grace()
        test_simultaneous_acquire_one_winner()
        test_owner_death_releases_flock()
        test_barrier_no_steal_then_single_successor()
        test_lock_path_metacharacters_are_not_executed()
        test_legacy_dir_rejected_without_modify()
        print("diffmagic flock multiprocess tests passed")
    finally:
        _terminate_managed_processes()


if __name__ == "__main__":
    main()