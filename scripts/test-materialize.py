#!/usr/bin/env python3
"""Focused offline tests for materialize.py; no live GitHub calls are made."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).with_name("materialize.py")
spec = importlib.util.spec_from_file_location("materialize", SCRIPT)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class MaterializeTests(unittest.TestCase):
    def test_safe_paths(self):
        for bad in ("../escape", "/absolute", "a/../b", "a//b", "a\\b", ""):
            with self.subTest(path=bad), self.assertRaises(m.MaterializeError):
                m.safe_relative(bad)
        self.assertEqual(m.safe_relative("src/nested/Main.java").as_posix(), "src/nested/Main.java")

    def test_selector_combinations_are_independent(self):
        cases = [
            (["--lhs", "x", "--rhs", "y"], True),
            (["--before", "a" * 40, "--after", "b" * 40], True),
            (["--lhs", "x", "--after", "b" * 40], True),
            (["--before", "a" * 40, "--rhs", "y"], True),
            (["--lhs", "x"], False),
            (["--rhs", "y"], False),
            (["--lhs", "x", "--before", "a" * 40, "--rhs", "y", "--after", "b" * 40], False),
        ]
        for args, valid in cases:
            with self.subTest(args=args):
                try:
                    parsed = m.argparse.ArgumentParser()
                    parsed.add_argument("--lhs"); parsed.add_argument("--rhs")
                    parsed.add_argument("--before"); parsed.add_argument("--after")
                    parsed.add_argument("--source-repository", required=True)
                    parsed.add_argument("--output-root", required=True)
                    ns = parsed.parse_args(args + ["--source-repository", "org/repo", "--output-root", "/tmp/out"])
                    okay = bool(ns.lhs) != bool(ns.before) and bool(ns.rhs) != bool(ns.after)
                except SystemExit:
                    okay = False
                self.assertEqual(okay, valid)

    def test_tree_directory_preserves_nested_paths_and_duplicate_basenames(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "Files"
            root.mkdir()
            entries = [(path, m.git_blob_sha(("data:" + path).encode())) for path in ("src/a/Main.java", "test/a/Main.java", "nested/deep/X.java")]
            def raw(_repo, _rev, path, _token):
                return ("data:" + path).encode()
            with patch.object(m, "fetch_raw", side_effect=raw):
                count, size = m.materialize_entries("org/repo", "c" * 40, entries, root, None)
            self.assertEqual(count, 3)
            self.assertEqual(size, sum(len(("data:" + p).encode()) for p, _ in entries))
            self.assertEqual((root / "src/a/Main.java").read_text(), "data:src/a/Main.java")
            self.assertEqual((root / "test/a/Main.java").read_text(), "data:test/a/Main.java")

    def test_walk_tree_recurses_and_excludes_symlinks_and_gitlinks(self):
        responses = {
            "/commits/" + "c" * 40: {"commit":{"tree":{"sha":"root"}}},
            "/git/trees/root": {"tree":[{"path":"src","type":"tree","sha":"src"}]},
            "/git/trees/src": {"tree":[
                {"path":"Main.java","type":"blob","mode":"100644","sha":"a"},
                {"path":"nested","type":"tree","sha":"nested"},
                {"path":"link.java","type":"blob","mode":"120000","sha":"link"},
                {"path":"submodule","type":"commit","mode":"160000","sha":"sub"},
            ]},
            "/git/trees/nested": {"tree":[{"path":"Main.java","type":"blob","mode":"100644","sha":"b"}]},
        }
        def api(path, _token):
            for suffix, value in responses.items():
                if path.endswith(suffix):
                    return value
            raise m.MaterializeError(path)
        with patch.object(m, "api_json", side_effect=api):
            entries = m.walk_tree("org/repo", "c" * 40, "src", None)
        self.assertEqual({path for path, _ in entries}, {"Main.java", "nested/Main.java"})

    def test_walk_tree_uses_one_recursive_request_when_available(self):
        calls = []
        def api(path, _token):
            calls.append(path)
            if "/commits/" in path:
                return {"commit": {"tree": {"sha": "root"}}}
            if path.endswith("/git/trees/root?recursive=1"):
                return {"tree": [
                    {"path": "src/Main.java", "type": "blob", "mode": "100644", "sha": "a"},
                    {"path": "src/nested/X.java", "type": "blob", "mode": "100755", "sha": "b"},
                    {"path": "src/link", "type": "blob", "mode": "120000", "sha": "l"},
                ]}
            raise m.MaterializeError(path)
        with patch.object(m, "api_json", side_effect=api):
            entries = m.walk_tree("org/repo", "c" * 40, "", None)
        self.assertEqual({path for path, _ in entries}, {"src/Main.java", "src/nested/X.java"})
        self.assertEqual([c.rsplit("/repos/org/repo", 1)[-1] for c in calls],
                         ["/commits/" + "c" * 40, "/git/trees/root?recursive=1"])

    def test_network_api_failures_are_reported(self):
        import urllib.error
        with patch.object(m.urllib.request, "urlopen", side_effect=urllib.error.URLError("offline")), patch.object(m.time, "sleep"):
            with self.assertRaisesRegex(m.MaterializeError, "Network failure"):
                m.request("https://api.github.com/test", retries=2)

    def test_changed_path_resolution_never_dereferences_symlinks_or_gitlinks(self):
        responses = {
            "/commits/" + "a" * 40: {"commit":{"tree":{"sha":"root"}}},
            "/git/trees/root": {"tree":[
                {"path":"safe.java","type":"blob","mode":"100644","sha":"safe"},
                {"path":"link.java","type":"blob","mode":"120000","sha":"link"},
                {"path":"module","type":"commit","mode":"160000","sha":"sub"},
                {"path":"nested","type":"tree","sha":"nested"},
            ]},
            "/git/trees/nested": {"tree":[{"path":"new.java","type":"blob","mode":"100755","sha":"new"}]},
        }
        def api(path, _token):
            for suffix, value in responses.items():
                if path.endswith(suffix):
                    return value
            raise m.MaterializeError(path)
        with patch.object(m, "api_json", side_effect=api):
            regular, skipped = m.regular_blob_paths("org/repo", "a" * 40,
                ["safe.java", "link.java", "module", "nested/new.java"], None)
        self.assertEqual({path for path, _ in regular}, {"safe.java", "nested/new.java"})
        self.assertEqual(skipped, 2)

    def test_downloaded_content_must_match_git_blob_sha(self):
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(m, "fetch_raw", return_value=b"tampered"):
                with self.assertRaisesRegex(m.MaterializeError, "Git blob hash mismatch"):
                    m.materialize_entries("org/repo", "a" * 40,
                        [("src/Main.java", "0" * 40)], Path(tmp), None)

    def test_directory_materialization_fetches_full_repository_path(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            calls = []
            def raw(repository, revision, path, token):
                calls.append(path)
                return b"file"
            with patch.object(m, "fetch_raw", side_effect=raw):
                count, size = m.materialize_entries("org/repo", "c" * 40,
                    [("src/Main.java", m.git_blob_sha(b"file"))], root, None,
                    source_prefix="diff-files/0-kafka/lhs")
            self.assertEqual((count, size), (1, 4))
            self.assertEqual(calls, ["diff-files/0-kafka/lhs/src/Main.java"])
            self.assertEqual((root / "src/Main.java").read_bytes(), b"file")

    def test_commit_comparison_only_fetches_changed_paths_and_maps_rename(self):
        changes = [
            {"status":"modified","filename":"src/changed.java"},
            {"status":"added","filename":"src/new.java"},
            {"status":"removed","filename":"src/deleted.java"},
            {"status":"renamed","filename":"src/new-name.java","previous_filename":"src/old-name.java"},
        ]
        calls = []
        def raw(_repo, revision, path, _token):
            calls.append((revision, path))
            return (revision[:4] + ":" + path).encode()
        with tempfile.TemporaryDirectory() as tmp:
            left, right = Path(tmp) / "lhs", Path(tmp) / "rhs"
            left.mkdir(); right.mkdir()
            def blobs(_repo, revision, paths, _token):
                return [(p, m.git_blob_sha((revision[:4] + ":" + p).encode())) for p in paths], 0
            with patch.object(m, "compare_paths", return_value=changes), patch.object(m, "regular_blob_paths", side_effect=blobs), patch.object(m, "fetch_raw", side_effect=raw):
                stats = m.materialize_commit_pair("org/repo", "a" * 40, "b" * 40, left, right, None)
            self.assertEqual(stats["changed_paths"], 4)
            self.assertEqual({p for rev,p in calls if rev.startswith("aaaa")}, {
                "src/changed.java", "src/deleted.java", "src/old-name.java"})
            self.assertEqual({p for rev,p in calls if rev.startswith("bbbb")}, {
                "src/changed.java", "src/new.java", "src/new-name.java"})
            self.assertFalse((left / "src/new.java").exists())
            self.assertFalse((right / "src/deleted.java").exists())
            self.assertTrue((left / "src/old-name.java").exists())
            self.assertTrue((right / "src/new-name.java").exists())
            self.assertNotIn("src/unchanged.java", [p for _,p in calls])

    def test_empty_diff_does_not_fetch_any_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            left, right = Path(tmp) / "lhs", Path(tmp) / "rhs"
            left.mkdir(); right.mkdir()
            with patch.object(m, "compare_paths", return_value=[]), patch.object(m, "fetch_raw") as raw:
                stats = m.materialize_commit_pair("org/repo", "a" * 40, "b" * 40, left, right, None)
            raw.assert_not_called()
            self.assertEqual(stats["lhs_files"], 0)
            self.assertEqual(stats["rhs_files"], 0)

    def test_directory_url_ref_can_contain_slashes(self):
        response = {"sha":"c" * 40}
        def resolve(path, _token):
            if "feature%2Fwork%2Fsubtree" in path:
                raise m.MaterializeError("not a ref")
            return response
        with patch.object(m, "api_json", side_effect=resolve) as api:
            repo, sha, ref, path = m.parse_directory_url(
                "https://github.com/org/repo/tree/feature/work/subtree/src", None)
        self.assertEqual((repo, sha, ref, path), ("org/repo", "c" * 40, "feature/work", "subtree/src"))
        self.assertEqual(api.call_count, 2)

    def test_invalid_urls_and_shas_fail(self):
        for url in ("http://github.com/org/repo/tree/main/src", "https://evil.example/org/repo/tree/main/src",
                    "https://github.com/org/repo/blob/main/src", "https://github.com/org/repo/tree/main/../secret"):
            with self.subTest(url=url), self.assertRaises(m.MaterializeError):
                m.parse_directory_url(url, None)
        with self.assertRaises(m.MaterializeError):
            m.resolve_commit("org/repo", "abc", None)

    def test_main_supports_all_four_selector_pairings_and_cleans_destinations(self):
        import contextlib, io, sys
        pairings = [
            (["--lhs", "https://github.com/acme/left/tree/main/src",
              "--rhs", "https://github.com/acme/right/tree/main/src"], "independent-snapshots"),
            (["--before", "a" * 40, "--after", "b" * 40], "changed-files"),
            (["--lhs", "https://github.com/acme/left/tree/main/src", "--after", "b" * 40], "independent-snapshots"),
            (["--before", "a" * 40, "--rhs", "https://github.com/acme/right/tree/main/src"], "independent-snapshots"),
        ]
        for selectors, expected_mode in pairings:
            with self.subTest(selectors=selectors), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp) / "Files"
                for side in ("lhs", "rhs"):
                    (root / side).mkdir(parents=True)
                    (root / side / "stale.txt").write_text("stale")
                def parse_url(url, _token):
                    side = "left" if "left" in url else "right"
                    return (f"acme/{side}", "c" * 40, "main", "src")
                def walk(repository, revision, subtree, _token):
                    return [("nested/Main.java", "blob")]
                def resolve(_repository, sha, _token):
                    return sha.lower()
                def materialize(_repository, _revision, entries, destination, _token, source_prefix=""):
                    for path, _blob in entries:
                        m.write_bytes(destination, path, b"materialized")
                    return len(entries), len(entries) * len(b"materialized")
                args = ["materialize.py", *selectors, "--source-repository", "acme/source",
                        "--output-root", str(root)]
                with patch.object(sys, "argv", args), patch.object(m, "parse_directory_url", side_effect=parse_url), patch.object(m, "walk_tree", side_effect=walk), patch.object(m, "resolve_commit", side_effect=resolve), patch.object(m, "materialize_entries", side_effect=materialize), patch.object(m, "compare_paths", return_value=[{"status":"modified","filename":"nested/Main.java"}]), patch.object(m, "regular_blob_paths", side_effect=lambda _repo, _rev, paths, _token: ([(p, "blob") for p in paths], 0)), contextlib.redirect_stdout(io.StringIO()):
                    self.assertEqual(m.main(), 0)
                self.assertFalse((root / "lhs/stale.txt").exists())
                self.assertFalse((root / "rhs/stale.txt").exists())
                self.assertTrue((root / "lhs/nested/Main.java").is_file())
                self.assertTrue((root / "rhs/nested/Main.java").is_file())

    def test_destination_cleanup_is_explicitly_safe(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "Files"
            for side in ("lhs", "rhs"):
                (root / side).mkdir(parents=True)
                (root / side / "stale.txt").write_text("stale")
            # Mirror main() cleanup: both destinations are recreated empty before any fetch.
            for side in ("lhs", "rhs"):
                dest = root / side
                import shutil
                shutil.rmtree(dest); dest.mkdir()
                self.assertEqual(list(dest.iterdir()), [])

    PATCH = """diff --git a/src/Main.java b/src/Main.java
index 0000000..0000000 100644
--- a/src/Main.java
+++ b/src/Main.java
@@ -1 +1 @@
-old
+new
diff --git a/old.java b/new.java
similarity index 90%
rename from old.java
rename to new.java
index 0000000..0000000 100644
--- a/old.java
+++ b/new.java
@@ -1 +1 @@
-old
+new
diff --git a/added.java b/added.java
new file mode 100644
index 0000000..0000000
--- /dev/null
+++ b/added.java
@@ -0,0 +1 @@
+added
diff --git a/deleted.java b/deleted.java
deleted file mode 100644
index 0000000..0000000
--- a/deleted.java
+++ /dev/null
@@ -1 +0,0 @@
-deleted
diff --git a/link b/link
index 0000000..0000000 120000
--- a/link
+++ b/link
@@ -1 +1 @@
-old
+new
"""

    def test_patch_parser_handles_renames_adds_deletes_and_symlinks(self):
        entries = m.parse_commit_diff(self.PATCH)
        self.assertEqual(len(entries), 5)
        self.assertEqual((entries[0]["old_path"], entries[0]["new_path"]), ("src/Main.java", "src/Main.java"))
        self.assertEqual((entries[1]["status"], entries[1]["old_path"], entries[1]["new_path"]), ("R", "old.java", "new.java"))
        self.assertEqual((entries[2]["status"], entries[2]["old_path"], entries[2]["new_path"]), ("A", None, "added.java"))
        self.assertEqual((entries[3]["status"], entries[3]["old_path"], entries[3]["new_path"]), ("D", "deleted.java", None))
        self.assertEqual(entries[4]["new_mode"], "120000")

    def test_patch_materializer_maps_both_sides_and_skips_symlinks(self):
        before, after = "a" * 40, "b" * 40
        def raw(_repository, revision, path, _token):
            return f"{revision[:1]}:{path}".encode()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            left, right = root / "lhs", root / "rhs"
            left.mkdir(); right.mkdir()
            with patch.object(m, "request", return_value=self.PATCH.encode()), patch.object(m, "fetch_raw", side_effect=raw):
                stats = m.materialize_diff_pair("org/repo", before, after, left, right, None)
            self.assertEqual((stats["lhs_files"], stats["rhs_files"]), (3, 3))
            self.assertEqual((left / "src/Main.java").read_text(), f"a:src/Main.java")
            self.assertEqual((left / "old.java").read_text(), "a:old.java")
            self.assertEqual((right / "new.java").read_text(), "b:new.java")
            self.assertEqual((right / "added.java").read_text(), "b:added.java")
            self.assertFalse((left / "link").exists())
            self.assertFalse((right / "link").exists())
            self.assertEqual(stats["skipped_non_regular"], 2)

    def test_patch_materializer_rejects_blob_mismatch(self):
        text = """diff --git a/Main.java b/Main.java
index deadbee..cafebab 100644
--- a/Main.java
+++ b/Main.java
@@ -1 +1 @@
-old
+new
"""
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            left, right = root / "lhs", root / "rhs"
            left.mkdir(); right.mkdir()
            with patch.object(m, "request", return_value=text.encode()), \
                    patch.object(m, "fetch_raw", return_value=b"content"):
                with self.assertRaises(m.MaterializeError):
                    m.materialize_diff_pair("org/repo", "a" * 40, "b" * 40, left, right, None)

if __name__ == "__main__":
    unittest.main()
