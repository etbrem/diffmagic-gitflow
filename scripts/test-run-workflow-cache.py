#!/usr/bin/env python3
"""Static and executable tests for the reusable workflow's compiled-cache contract."""
from pathlib import Path
import os
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT / ".github" / "workflows" / "run-diffmagic.yml"
INSTALL = ROOT / ".github" / "workflows" / "install-diffmagic.yml"


def extract_cache_guard(workflow: str) -> str:
    marker = "- name: Fail clearly if compiled-product caches are unavailable"
    start = workflow.index(marker)
    run_marker = "        run: |\n"
    run_start = workflow.index(run_marker, start) + len(run_marker)
    end = workflow.index("\n      - name:", run_start)
    lines = workflow[run_start:end].splitlines()
    return "\n".join(line[10:] if line.startswith("          ") else line for line in lines)


def extract_identity_gate(workflow: str) -> str:
    marker = "- name: Fail closed if the job workflow identity is unavailable"
    start = workflow.index(marker)
    run_marker = "        run: |\n"
    run_start = workflow.index(run_marker, start) + len(run_marker)
    end = workflow.index("\n      - name:", run_start)
    lines = workflow[run_start:end].splitlines()
    return "\n".join(line[10:] if line.startswith("          ") else line for line in lines)

def extract_step_script(workflow: str, step_name: str) -> str:
    marker = f"- name: {step_name}"
    start = workflow.index(marker)
    run_marker = "        run: |\n"
    run_start = workflow.index(run_marker, start) + len(run_marker)
    end = workflow.index("\n      - name:", run_start)
    lines = workflow[run_start:end].splitlines()
    return "\n".join(line[10:] if line.startswith("          ") else line for line in lines)


def run_runtime_guard(script: str, root: Path, cache_hit: str) -> subprocess.CompletedProcess:
    maven_home = root / "Diffmagic/runtime/apache-maven-3.8.7"
    python_site = root / "Diffmagic/runtime/python-site-packages"
    path_file = root / "github-path"
    env_file = root / "github-env"
    env = os.environ.copy()
    env.update({
        "RUNTIME_HIT": cache_hit,
        "MAVEN_HOME": str(maven_home),
        "PYTHON_SITE_PACKAGES": str(python_site),
        "GITHUB_PATH": str(path_file),
        "GITHUB_ENV": str(env_file),
    })
    return subprocess.run(["bash", "-c", script], cwd=root, env=env, text=True,
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT)


def run_maven_version_guard(script: str, root: Path, version_line: str) -> subprocess.CompletedProcess:
    # The workflow invokes $MAVEN_HOME/bin/mvn explicitly; a PATH-only fake is insufficient.
    maven_home = root / "Diffmagic/runtime/apache-maven-3.8.7"
    fake_bin = maven_home / "bin"
    fake_bin.mkdir(parents=True, exist_ok=True)
    mvn = fake_bin / "mvn"
    mvn.write_text(f"#!/bin/sh\nprintf '%s\\n' '{version_line}'\n", encoding="utf-8")
    mvn.chmod(0o755)
    output = root / "github-output"
    env = os.environ.copy()
    env.update({"MAVEN_HOME": str(maven_home), "GITHUB_OUTPUT": str(output)})
    result = subprocess.run(["bash", "-c", script], cwd=root, env=env, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    result.output_file = output
    return result

def prepare_runtime_dependencies(root: Path, include_networkx: bool = True) -> None:
    maven_bin = root / "Diffmagic/runtime/apache-maven-3.8.7/bin"
    maven_bin.mkdir(parents=True, exist_ok=True)
    mvn = maven_bin / "mvn"
    mvn.write_text("#!/bin/sh\necho 'Apache Maven 3.8.7'\n", encoding="utf-8")
    mvn.chmod(0o755)
    if include_networkx:
        package = root / "Diffmagic/runtime/python-site-packages/networkx"
        package.mkdir(parents=True, exist_ok=True)
        (package / "__init__.py").write_text("__version__ = '2.8.8'\n", encoding="utf-8")


def run_gate(script: str, repository: str, sha: str) -> subprocess.CompletedProcess:
    env = os.environ.copy()
    env.update({"CENTRAL_REPOSITORY": repository, "CENTRAL_SHA": sha})
    return subprocess.run(["bash", "-c", script], env=env, text=True,
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT)


def prepare_cached_products(root: Path) -> None:
    binary = root / "Diffmagic/difftastic_for_diffmagic/target/release/difft"
    classes = root / "Diffmagic/diffmagic/diffmagicmaven/target/classes"
    cp = root / "Diffmagic/diffmagic/diffmagicmaven/cp.txt"
    dependency = root / "dependency.jar"
    binary.parent.mkdir(parents=True, exist_ok=True)
    classes.mkdir(parents=True, exist_ok=True)
    binary.write_text("#!/bin/sh\necho 'difft test binary'\n", encoding="utf-8")
    binary.chmod(0o755)
    (classes / "Main.class").write_bytes(b"compiled-class-placeholder")
    dependency.write_bytes(b"jar-placeholder")
    cp.write_text(str(dependency) + "\n", encoding="utf-8")


def run_guard(script: str, root: Path, difftastic_hit: str, maven_hit: str) -> subprocess.CompletedProcess:
    env = os.environ.copy()
    env.update({"DIFFTASTIC_HIT": difftastic_hit, "MAVEN_HIT": maven_hit})
    return subprocess.run(["bash", "-c", script], cwd=root, env=env,
                          text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)


def main() -> None:
    run_workflow = RUN.read_text(encoding="utf-8")
    install_workflow = INSTALL.read_text(encoding="utf-8")
    assert "restore-keys:" not in run_workflow
    assert "DIFFMAGIC_RUNTIME_IMAGE" not in run_workflow
    assert "cargo build" not in run_workflow and "mvn package" not in run_workflow
    assert "diffmagic-pipeline.sh" in run_workflow
    assert "mvn -B -q exec:java" not in run_workflow
    assert "apt-get update" not in run_workflow and "apt-get install" not in run_workflow
    assert "python3 -m pip install" not in run_workflow
    assert "apache-maven-3.8.7-bin.tar.gz" not in run_workflow
    assert "networkx==2.8.8" not in run_workflow
    assert "runtime-scripts-cache" in run_workflow and "runtime-scripts-cache" in install_workflow
    assert "python3 -m pip install" in install_workflow and "apache-maven-3.8.7-bin.tar.gz" in install_workflow
    cache_job_start = install_workflow.index("  build-consumer-cache:")
    cache_job_end = install_workflow.index("  build-and-smoke-test:", cache_job_start)
    install_cache_job = install_workflow[cache_job_start:cache_job_end]
    assert "- name: Install Python package prerequisites on cache miss\n        if: steps.runtime-deps-cache.outputs.cache-hit != 'true'" in install_cache_job
    assert "- name: Install Difftastic build prerequisites on cache miss\n        if: steps.difftastic-cache.outputs.cache-hit != 'true'" in install_cache_job
    assert "- name: Install Rust 1.75.0 when Difftastic needs building\n        if: steps.difftastic-cache.outputs.cache-hit != 'true'" in install_cache_job
    assert install_cache_job.index("id: difftastic-cache") < install_cache_job.index("Install Rust 1.75.0 when Difftastic needs building")
    for path in (
        "Diffmagic/difftastic_for_diffmagic/target/release/difft",
        "Diffmagic/diffmagic/diffmagicmaven/target/classes",
        "Diffmagic/diffmagic/diffmagicmaven/cp.txt",
        "Diffmagic/runtime/apache-maven-3.8.7",
        "Diffmagic/runtime/python-site-packages",
        "Diffmagic/difftastic_for_diffmagic/diffmagic.sh",
        "Diffmagic/diffmagic/novel_components.py",
        "Diffmagic/diffmagic/precompute_diffs.py",
        ".diffmagic-central/misc/files/diffmagic/diffmagicmaven/pom.xml",
        ".diffmagic-central/scripts/materialize.py",
        ".diffmagic-central/scripts/stage-diffmagic-artifact.sh",
        ".diffmagic-central/scripts/diffmagic-pipeline.sh",
        ".diffmagic-central/.central-support-sha",
    ):
        assert path in run_workflow and path in install_workflow, f"cache path mismatch: {path}"

    run_keys = [line.strip().split("key: ", 1)[1] for line in run_workflow.splitlines()
                if line.strip().startswith("key:")]
    cache_job_start = install_workflow.index("  build-consumer-cache:")
    cache_job_end = install_workflow.index("  build-and-smoke-test:", cache_job_start)
    install_cache_job = install_workflow[cache_job_start:cache_job_end]
    install_keys = [line.strip().split("key: ", 1)[1] for line in install_cache_job.splitlines()
                    if line.strip().startswith("key:")]
    normalize = lambda value: (value
        .replace("steps.source.outputs.", "steps.SOURCE.outputs.")
        .replace("steps.source-revisions.outputs.", "steps.SOURCE.outputs.")
        .replace("steps.maven.outputs.", "steps.MAVEN.outputs.")
        .replace("steps.maven-version.outputs.", "steps.MAVEN.outputs."))
    assert len(run_keys) == 5 and len(install_keys) == 5
    assert [normalize(x) for x in run_keys] == [normalize(x) for x in install_keys], "runtime/script/compiled cache key formulas differ from install workflow"

    guard = extract_cache_guard(run_workflow)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        miss_difftastic = run_guard(guard, root, "false", "true")
        assert miss_difftastic.returncode != 0 and "Customized Difftastic cache miss" in miss_difftastic.stdout
        prepare_cached_products(root)
        miss_maven = run_guard(guard, root, "true", "false")
        assert miss_maven.returncode != 0 and "Maven compiled-output cache miss" in miss_maven.stdout
        hit = run_guard(guard, root, "true", "true")
        assert hit.returncode == 0, hit.stdout
        assert "difft test binary" in hit.stdout
    central_guard = extract_step_script(run_workflow, "Fail clearly if pinned central support files are unavailable")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        env = os.environ.copy()
        env.update({"CENTRAL_SUPPORT_HIT": "false", "CENTRAL_SHA": "a" * 40})
        miss = subprocess.run(["bash", "-c", central_guard], cwd=root, env=env,
                              text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        assert miss.returncode != 0 and "central support cache miss" in miss.stdout
        for relative in (
            ".diffmagic-central/misc/files/diffmagic/diffmagicmaven/pom.xml",
            ".diffmagic-central/scripts/materialize.py",
            ".diffmagic-central/scripts/stage-diffmagic-artifact.sh",
            ".diffmagic-central/scripts/diffmagic-pipeline.sh",
        ):
            target = root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text("cached support file\n", encoding="utf-8")
        marker = root / ".diffmagic-central/.central-support-sha"
        marker.write_text("b" * 40 + "\n", encoding="utf-8")
        env["CENTRAL_SUPPORT_HIT"] = "true"
        mismatch = subprocess.run(["bash", "-c", central_guard], cwd=root, env=env,
                                  text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        assert mismatch.returncode != 0 and "expected" in mismatch.stdout
        marker.write_text("a" * 40 + "\n", encoding="utf-8")
        hit = subprocess.run(["bash", "-c", central_guard], cwd=root, env=env,
                             text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        assert hit.returncode == 0, hit.stdout
    maven_version_guard = extract_step_script(run_workflow, "Record Maven version for exact cache identity")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        correct = run_maven_version_guard(maven_version_guard, root, "Apache Maven 3.8.7")
        assert correct.returncode == 0, correct.stdout
        assert "version=3.8.7" in correct.output_file.read_text()
        wrong = run_maven_version_guard(maven_version_guard, root, "Apache Maven 3.9.9")
        assert wrong.returncode != 0 and "Expected prepared Apache Maven 3.8.7" in wrong.stdout, wrong.stdout
    runtime_guard = extract_step_script(run_workflow, "Fail clearly if runtime dependency cache is unavailable")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        miss = run_runtime_guard(runtime_guard, root, "false")
        assert miss.returncode != 0 and "runtime dependency cache miss" in miss.stdout
        prepare_runtime_dependencies(root, include_networkx=False)
        missing_networkx = run_runtime_guard(runtime_guard, root, "true")
        assert missing_networkx.returncode != 0, missing_networkx.stdout
        prepare_runtime_dependencies(root, include_networkx=True)
        hit = run_runtime_guard(runtime_guard, root, "true")
        assert hit.returncode == 0, hit.stdout
        assert str(root / "Diffmagic/runtime/apache-maven-3.8.7/bin") in (root / "github-path").read_text()
        assert "PYTHONPATH=" in (root / "github-env").read_text()
    scripts_guard = extract_step_script(run_workflow, "Fail clearly if pinned runtime scripts are unavailable")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        env = os.environ.copy()
        env["SCRIPTS_HIT"] = "false"
        miss = subprocess.run(["bash", "-c", scripts_guard], cwd=root, env=env,
                              text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        assert miss.returncode != 0 and "runtime scripts cache miss" in miss.stdout
        for relative in (
            "Diffmagic/difftastic_for_diffmagic/diffmagic.sh",
            "Diffmagic/diffmagic/novel_components.py",
            "Diffmagic/diffmagic/precompute_diffs.py",
        ):
            target = root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text("# pinned test script\\n", encoding="utf-8")
        env["SCRIPTS_HIT"] = "true"
        env["GITHUB_WORKSPACE"] = str(root)
        fake_bin = root / "fake-bin"
        fake_bin.mkdir()
        fake_sudo = fake_bin / "sudo"
        fake_sudo.write_text("#!/bin/sh\nexit 0\n", encoding="utf-8")
        fake_sudo.chmod(0o755)
        env["PATH"] = f"{fake_bin}{os.pathsep}{env['PATH']}"
        hit = subprocess.run(["bash", "-c", scripts_guard], cwd=root, env=env,
                             text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        assert hit.returncode == 0, hit.stdout
    gate = extract_identity_gate(run_workflow)
    good_sha = "0123456789abcdef0123456789abcdef01234567"
    good_repo = "etbrem/diffmagic-gitflow"
    for repo, sha, message in (
        ("", good_sha, "Refusing to read central support files"),
        (good_repo, "", "Refusing to read central support files"),
        (good_repo, "abc123", "not a full 40-character lowercase hex SHA"),
        (good_repo, good_sha.upper(), "not a full 40-character lowercase hex SHA"),
        ("bad repo", good_sha, "not an OWNER/REPO"),
    ):
        result = run_gate(gate, repo, sha)
        assert result.returncode != 0 and message in result.stdout, (repo, sha, result.stdout)
    assert run_gate(gate, good_repo, good_sha).returncode == 0
    for needle in (".diffmagic-central/misc/files/diffmagic/diffmagicmaven/pom.xml", "job.workflow_sha"):
        assert needle in run_workflow, needle
    assert "persist-credentials: false" in install_workflow
    assert "actions/checkout@v4" not in run_workflow, "comparison should restore central support from cache, not check it out"
    for forbidden in ("github.workflow_sha", "python3 scripts/", "bash scripts/"):
        assert forbidden not in run_workflow, forbidden
    print("Cache contract passed: runtime/script/compiled cache keys match, comparison has no package installation or build fallback, runtime and compiled cache misses fail clearly, cache-hit validation succeeds, workflow identity gate fails closed on empty/invalid identity.")


if __name__ == "__main__":
    main()
