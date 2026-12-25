#!/usr/bin/env python3
"""Offline tests for the materializer dispatch in materialize-public-git.py."""
import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).with_name("materialize-public-git.py")
spec = importlib.util.spec_from_file_location("materialize_public_git", SCRIPT)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

BEFORE = "a" * 40
AFTER = "b" * 40


class FakeApi:
    def __init__(self, resolved=None):
        self.resolved = resolved or {}
        self.calls = []

    def api_json(self, path, _token):
        self.calls.append(path)
        for prefix, sha in self.resolved.items():
            if path.startswith(prefix):
                return {"sha": sha}
        raise AssertionError(path)

    def materialize_commit_pair(self, repository, before, after, left, right, _token):
        (left / "Main.java").write_text("lhs")
        (right / "Main.java").write_text("rhs")
        return {"changed_paths": 1, "lhs_files": 1, "rhs_files": 1}


class MaterializerDispatchTests(unittest.TestCase):
    def test_auto_prefers_api_with_a_token_and_diff_without(self):
        self.assertEqual(m.select_materializer("auto", "t"), "api")
        self.assertEqual(m.select_materializer("auto", None), "diff")
        self.assertEqual(m.select_materializer("git", "t"), "git")
        self.assertEqual(m.select_materializer("api", None), "api")
        self.assertEqual(m.select_materializer("diff", "t"), "diff")

    def test_api_commit_resolution_accepts_short_and_full_sha(self):
        api = FakeApi({"/repos/org/repo/commits/abc1234": "c" * 40})
        self.assertEqual(m.resolve_api_commit(api, "org/repo", "abc1234", None), "c" * 40)
        self.assertEqual(m.resolve_api_commit(api, "org/repo", BEFORE.upper(), None), BEFORE)
        self.assertEqual(len(api.calls), 1)
        for bad in ("abc", "", "zzzzzzz", "a" * 41):
            with self.subTest(sha=bad), self.assertRaises(m.MaterializeError):
                m.resolve_api_commit(api, "org/repo", bad, None)

    def test_api_materialization_creates_only_changed_file_outputs(self):
        api = FakeApi({"/repos/org/repo/commits/": AFTER})
        with tempfile.TemporaryDirectory() as tmp, \
                patch.object(m, "_load_api_materializer", return_value=api), \
                patch.object(m, "api_token", return_value="token"):
            root = Path(tmp)
            before, after, stats = m.materialize_with_api("org/repo", BEFORE, AFTER, root)
            self.assertEqual((before, after), (BEFORE, AFTER))
            self.assertEqual(stats["changed_paths"], 1)
            self.assertEqual((root / "lhs/Main.java").read_text(), "lhs")
            self.assertEqual((root / "rhs/Main.java").read_text(), "rhs")

    def test_auto_falls_back_to_git_when_api_fails(self):
        with tempfile.TemporaryDirectory() as tmp, \
                patch.object(m, "materialize_with_api", side_effect=m.MaterializeError("boom")), \
                patch.object(m, "api_token", return_value="token"), \
                patch.object(m, "ensure_commits", return_value=Path(tmp)), \
                patch.object(m, "resolve_commit", side_effect=lambda _d, sha: sha), \
                patch.object(m, "materialize_commit_pair", return_value={"lhs_files": 0}) as git_pair, \
                patch.object(sys, "argv", ["materialize-public-git.py", "--source-repository", "org/repo",
                                           "--before", BEFORE, "--after", AFTER,
                                           "--output-root", tmp]), \
                contextlib.redirect_stdout(io.StringIO()) as out, \
                contextlib.redirect_stderr(io.StringIO()) as err:
            self.assertEqual(m.main(), 0)
        git_pair.assert_called_once()
        self.assertIn("falling back to git", err.getvalue())
        self.assertEqual(json.loads(out.getvalue())["materializer"], "materialize-public-git.py")

    def test_auto_falls_back_to_git_when_diff_fails_without_a_token(self):
        with tempfile.TemporaryDirectory() as tmp, \
                patch.object(m, "materialize_with_diff", side_effect=m.MaterializeError("boom")), \
                patch.object(m, "api_token", return_value=None), \
                patch.object(m, "ensure_commits", return_value=Path(tmp)), \
                patch.object(m, "resolve_commit", side_effect=lambda _d, sha: sha), \
                patch.object(m, "materialize_commit_pair", return_value={"lhs_files": 0}) as git_pair, \
                patch.object(sys, "argv", ["materialize-public-git.py", "--source-repository", "org/repo",
                                           "--before", BEFORE, "--after", AFTER,
                                           "--output-root", tmp]), \
                contextlib.redirect_stdout(io.StringIO()) as out, \
                contextlib.redirect_stderr(io.StringIO()) as err:
            self.assertEqual(m.main(), 0)
        git_pair.assert_called_once()
        self.assertIn("diff materializer failed", err.getvalue())
        self.assertEqual(json.loads(out.getvalue())["materializer"], "materialize-public-git.py")

    def test_api_failure_is_fatal_when_api_was_requested(self):
        with tempfile.TemporaryDirectory() as tmp, \
                patch.object(m, "materialize_with_api", side_effect=m.MaterializeError("boom")), \
                patch.object(m, "api_token", return_value="token"), \
                patch.object(m, "ensure_commits") as ensure, \
                patch.object(sys, "argv", ["materialize-public-git.py", "--source-repository", "org/repo",
                                           "--before", BEFORE, "--after", AFTER,
                                           "--output-root", tmp, "--materializer", "api"]):
            with self.assertRaises(m.MaterializeError):
                m.main()
        ensure.assert_not_called()


if __name__ == "__main__":
    unittest.main()
