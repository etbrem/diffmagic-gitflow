#!/usr/bin/env python3
"""Focused offline tests for the API-backed public materializer and its dispatcher.

No network access is used: GitHub API/raw calls and subprocesses are mocked.
Run: python3 scripts/test-materialize-public-api.py
"""
import importlib.util
import io
import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parent


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


api = load("materialize_public_api", SCRIPTS / "materialize-public-api.py")
m = api.m

REPO = "etbrem/diffmagic-gitflow"
BEFORE = "a" * 40
AFTER = "b" * 40


def tree_entry(path, mode, sha, kind="blob"):
    return {"path": path, "mode": mode, "sha": sha, "type": kind}


class ApiMaterializerTests(unittest.TestCase):
    def test_parse_repository(self):
        self.assertEqual(api.parse_repository("https://github.com/org/repo.git"), ("org", "repo"))
        self.assertEqual(api.parse_repository("org/repo"), ("org", "repo"))
        with self.assertRaises(api.MaterializeError):
            api.parse_repository("not a repo")

    def test_resolve_commit_short_and_mismatch(self):
        with patch.object(m, "api_json", return_value={"sha": AFTER}):
            self.assertEqual(api.resolve_commit(REPO, "bbbbbbb", None), AFTER)
        with patch.object(m, "api_json", return_value={"sha": AFTER}):
            with self.assertRaises(api.MaterializeError):
                api.resolve_commit(REPO, "ccccccc", None)
        with self.assertRaises(api.MaterializeError):
            api.resolve_commit(REPO, "not-a-sha", None)

    def _compare(self, **overrides):
        result = {"status": "ahead", "base_commit": {"sha": BEFORE}, "total_commits": 1, "files": []}
        result.update(overrides)
        return result

    def test_compare_fail_closed_conditions(self):
        bad = [
            self._compare(status="diverged"),
            self._compare(status="behind"),
            self._compare(base_commit={"sha": "c" * 40}),
            self._compare(files=[{"filename": f"f{i}"} for i in range(300)]),
            self._compare(total_commits=251),
        ]
        for result in bad:
            with self.subTest(result={k: v for k, v in result.items() if k != "files"}):
                with patch.object(m, "api_json", return_value=result):
                    with self.assertRaises(api.MaterializeError):
                        api.compare_changes(REPO, BEFORE, AFTER, None)

    def test_compare_accepts_ahead_and_identical(self):
        for status in ("ahead", "identical"):
            with patch.object(m, "api_json", return_value=self._compare(status=status)):
                self.assertEqual(api.compare_changes(REPO, BEFORE, AFTER, None), [])

    def test_materialize_pair_statuses_modes_and_rename(self):
        files = [
            {"filename": "src/New.java", "status": "added", "sha": "x"},
            {"filename": "src/Old.java", "status": "removed", "sha": "x"},
            {"filename": "src/mod.java", "status": "modified", "sha": "x"},
            {"filename": "src/renamed.java", "previous_filename": "src/orig.java", "status": "renamed"},
            {"filename": "src/link.java", "status": "modified"},
        ]
        blobs = {
            "src/New.java": b"new",
            "src/mod.java": b"mod",
            "src/renamed.java": b"renamed",
            "src/orig.java": b"orig",
            "src/link.java": b"target",
        }

        def sha_for(data: bytes) -> str:
            return m.git_blob_sha(data)

        def fake_api(path, token):
            if path.endswith(f"/compare/{BEFORE}...{AFTER}"):
                return self._compare(files=files)
            if path == f"/repos/{REPO}/commits/{BEFORE}":
                return {"commit": {"tree": {"sha": "tree-before"}}}
            if path == f"/repos/{REPO}/commits/{AFTER}":
                return {"commit": {"tree": {"sha": "tree-after"}}}
            if path == f"/repos/{REPO}/git/trees/tree-before":
                return {"tree": [
                    tree_entry("src", "040000", "sub-before", "tree"),
                    tree_entry("README.md", "100644", sha_for(b"readme")),
                ]}
            if path == f"/repos/{REPO}/git/trees/sub-before":
                return {"tree": [
                    tree_entry("Old.java", "100644", sha_for(b"old")),
                    tree_entry("mod.java", "100644", sha_for(b"mod")),
                    tree_entry("orig.java", "100644", sha_for(b"orig")),
                    tree_entry("link.java", "120000", sha_for(b"target")),
                ]}
            if path == f"/repos/{REPO}/git/trees/tree-after":
                return {"tree": [tree_entry("src", "040000", "sub-after", "tree")]}
            if path == f"/repos/{REPO}/git/trees/sub-after":
                return {"tree": [
                    tree_entry("New.java", "100644", sha_for(b"new")),
                    tree_entry("mod.java", "100755", sha_for(b"mod")),
                    tree_entry("renamed.java", "100644", sha_for(b"renamed")),
                    tree_entry("link.java", "120000", sha_for(b"target")),
                    tree_entry("sub", "160000", "gitsub"),
                ]}
            raise AssertionError(path)

        fetched = []

        def fake_raw(repository, revision, path):
            fetched.append((repository, revision, path))
            if revision == BEFORE:
                return {"src/Old.java": b"old", "src/mod.java": b"mod", "src/orig.java": b"orig"}[path]
            return {"src/New.java": b"new", "src/mod.java": b"mod", "src/renamed.java": b"renamed"}[path]

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            left, right = root / "lhs", root / "rhs"
            left.mkdir(); right.mkdir()
            with patch.object(m, "api_json", side_effect=fake_api), \
                 patch.object(api, "fetch_raw", side_effect=fake_raw):
                stats = api.materialize_commit_pair(REPO, BEFORE, AFTER, left, right, None)
            self.assertEqual(stats["changed_paths"], 5)
            self.assertEqual(stats["changes_by_status"], {"A": 1, "D": 1, "M": 2, "R": 1})
            self.assertEqual(stats["skipped_non_regular"], 2)
            self.assertEqual(sorted(p.relative_to(left).as_posix() for p in left.rglob("*") if p.is_file()),
                             ["src/Old.java", "src/mod.java", "src/orig.java"])
            self.assertEqual(sorted(p.relative_to(right).as_posix() for p in right.rglob("*") if p.is_file()),
                             ["src/New.java", "src/mod.java", "src/renamed.java"])
            self.assertEqual((right / "src/renamed.java").read_bytes(), b"renamed")
            self.assertEqual(stats["lhs_bytes"], len(b"old") + len(b"mod") + len(b"orig"))
            self.assertEqual(stats["rhs_bytes"], len(b"new") + len(b"mod") + len(b"renamed"))

    def test_blob_hash_mismatch_fails_closed(self):
        files = [{"filename": "src/New.java", "status": "added"}]
        def fake_api(path, token):
            if path.endswith(f"/compare/{BEFORE}...{AFTER}"):
                return self._compare(files=files)
            if path == f"/repos/{REPO}/commits/{BEFORE}":
                return {"commit": {"tree": {"sha": "tree-before"}}}
            if path == f"/repos/{REPO}/commits/{AFTER}":
                return {"commit": {"tree": {"sha": "tree-after"}}}
            if path == f"/repos/{REPO}/git/trees/tree-before":
                return {"tree": []}
            if path == f"/repos/{REPO}/git/trees/tree-after":
                return {"tree": [tree_entry("src", "040000", "sub-after", "tree")]}
            if path == f"/repos/{REPO}/git/trees/sub-after":
                return {"tree": [tree_entry("New.java", "100644", m.git_blob_sha(b"expected"))]}
            raise AssertionError(path)

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            args = ["materialize-public-api.py", "--source-repository", REPO, "--before", BEFORE,
                    "--after", AFTER, "--output-root", str(root)]
            out = io.StringIO()
            with patch.object(sys, "argv", args), \
                 patch.object(m, "api_json", side_effect=fake_api), \
                 patch.object(api, "fetch_raw", return_value=b"tampered"), \
                 patch.object(sys, "stdout", out):
                with self.assertRaises(api.MaterializeError):
                    api.main()
            # fail closed: no partial lhs/rhs left behind
            self.assertFalse((root / "lhs").exists())
            self.assertFalse((root / "rhs").exists())
            self.assertEqual(out.getvalue(), "")

    def test_raw_fetch_is_anonymous(self):
        calls = []
        def fake_request(url, token=None, **kwargs):
            calls.append((url, token))
            return b"data"
        with patch.object(m, "request", side_effect=fake_request):
            self.assertEqual(api.fetch_raw(REPO, AFTER, "src/nested/Main.java"), b"data")
        self.assertEqual(calls, [(f"{m.RAW}/{REPO}/{AFTER}/src/nested/Main.java", None)])

    def test_api_token_optional(self):
        seen = []
        def fake_api_json(path, token):
            seen.append(token)
            return {"sha": AFTER}
        with patch.object(m, "api_json", side_effect=fake_api_json), \
             patch.dict(os.environ, {}, clear=True):
            api.resolve_commit(REPO, "bbbbbbb", os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or None)
        self.assertEqual(seen, [None])


class DispatcherTests(unittest.TestCase):
    def _script(self, path: Path, body: str) -> None:
        path.write_text(body)
        path.chmod(path.stat().st_mode | stat.S_IEXEC)

    def _make_dispatcher(self, root: Path, api_body: str, git_body: str) -> Path:
        for name in ("materialize-public.py", "materialize.py"):
            shutil.copy(SCRIPTS / name, root / name)
        self._script(root / "materialize-public-api.py", api_body)
        self._script(root / "materialize-public-git.py", git_body)
        return root / "materialize-public.py"

    def _run(self, script: Path, out: Path, extra_args=(), env_extra=None):
        env = dict(os.environ)
        env.pop("DIFFMAGIC_MATERIALIZER", None)
        env.update(env_extra or {})
        return subprocess.run(
            [sys.executable, str(script), "--source-repository", REPO, "--before", "aaaaaaa",
             "--after", "bbbbbbb", "--output-root", str(out), *extra_args],
            check=False, text=True, capture_output=True, env=env,
        )

    def test_auto_falls_back_to_git_and_cleans_partial_api_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "scripts"
            root.mkdir()
            out = Path(tmp) / "out"
            fake_api = (
                "#!/usr/bin/env python3\n"
                "import sys\n"
                "from pathlib import Path\n"
                "root = Path(sys.argv[sys.argv.index('--output-root') + 1])\n"
                "(root / 'lhs').mkdir(parents=True, exist_ok=True)\n"
                "(root / 'lhs' / 'partial.java').write_text('partial')\n"
                # fail if any partial api output survived into the git attempt
                "print('materialize-public-api.py: error: rate limited', file=sys.stderr)\n"
                "sys.exit(1)\n"
            )
            fake_git = (
                "#!/usr/bin/env python3\n"
                "import json, sys\n"
                "from pathlib import Path\n"
                "root = Path(sys.argv[sys.argv.index('--output-root') + 1])\n"
                "assert not (root / 'lhs' / 'partial.java').exists(), 'api partial file not cleaned'\n"
                "(root / 'lhs').mkdir(parents=True, exist_ok=True)\n"
                "(root / 'rhs').mkdir(parents=True, exist_ok=True)\n"
                "(root / 'rhs' / 'real.java').write_text('real')\n"
                "print(json.dumps({'source_repository': 'etbrem/diffmagic-gitflow', 'backend': 'git'}))\n"
            )
            script = self._make_dispatcher(root, fake_api, fake_git)
            result = self._run(script, out)
            self.assertEqual(result.returncode, 0, result.stderr)
            prov = json.loads(result.stdout)
            self.assertEqual(prov["backend"], "git")
            self.assertEqual(prov["attempted"], ["api", "git"])
            self.assertEqual(prov["fallback"], "git")
            self.assertIn("rate limited", prov["api_error"])
            self.assertEqual((out / "rhs" / "real.java").read_text(), "real")

    def test_auto_prefers_api_without_fallback(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "scripts"
            root.mkdir()
            out = Path(tmp) / "out"
            fake_api = (
                "#!/usr/bin/env python3\n"
                "import json\n"
                "print(json.dumps({'source_repository': 'etbrem/diffmagic-gitflow', 'backend': 'api'}))\n"
            )
            fake_git = "#!/usr/bin/env python3\nraise SystemExit('git backend must not run')\n"
            script = self._make_dispatcher(root, fake_api, fake_git)
            result = self._run(script, out)
            self.assertEqual(result.returncode, 0, result.stderr)
            prov = json.loads(result.stdout)
            self.assertEqual(prov["backend"], "api")
            self.assertEqual(prov["attempted"], ["api"])
            self.assertNotIn("fallback", prov)

    def test_api_only_fails_closed_without_fallback(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "scripts"
            root.mkdir()
            out = Path(tmp) / "out"
            fake_api = (
                "#!/usr/bin/env python3\n"
                "import sys\n"
                "from pathlib import Path\n"
                "root = Path(sys.argv[sys.argv.index('--output-root') + 1])\n"
                "(root / 'lhs').mkdir(parents=True, exist_ok=True)\n"
                "(root / 'lhs' / 'partial.java').write_text('partial')\n"
                "print('materialize-public-api.py: error: truncated', file=sys.stderr)\n"
                "sys.exit(1)\n"
            )
            fake_git = "#!/usr/bin/env python3\nraise SystemExit('git backend must not run')\n"
            script = self._make_dispatcher(root, fake_api, fake_git)
            result = self._run(script, out, extra_args=["--backend", "api"])
            self.assertEqual(result.returncode, 1)
            self.assertIn("truncated", result.stderr)
            self.assertFalse((out / "lhs").exists())

    def test_backend_env_default_and_git_mode(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "scripts"
            root.mkdir()
            out = Path(tmp) / "out"
            fake_api = "#!/usr/bin/env python3\nraise SystemExit('api backend must not run')\n"
            fake_git = (
                "#!/usr/bin/env python3\n"
                "import json\n"
                "print(json.dumps({'backend': 'git'}))\n"
            )
            script = self._make_dispatcher(root, fake_api, fake_git)
            result = self._run(script, out, env_extra={"DIFFMAGIC_MATERIALIZER": "git"})
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(json.loads(result.stdout)["attempted"], ["git"])

    def test_both_backends_failing_reports_both(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "scripts"
            root.mkdir()
            out = Path(tmp) / "out"
            failing_api = "#!/usr/bin/env python3\nprint('api boom', file=__import__('sys').stderr)\nraise SystemExit(1)\n"
            failing_git = "#!/usr/bin/env python3\nprint('git boom', file=__import__('sys').stderr)\nraise SystemExit(1)\n"
            script = self._make_dispatcher(root, failing_api, failing_git)
            result = self._run(script, out)
            self.assertEqual(result.returncode, 1)
            self.assertIn("api boom", result.stderr)
            self.assertIn("git boom", result.stderr)


if __name__ == "__main__":
    unittest.main(verbosity=2)
