'''Verify the committed runnable source snapshot without Git metadata.'''
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def run(*args, cwd=ROOT):
    print("+", *args, flush=True)
    subprocess.run(args, cwd=cwd, check=True)


def main():
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise RuntimeError("npm is required")
    with tempfile.TemporaryDirectory(prefix="noticepatch-release-") as temporary:
        base = Path(temporary)
        archive = base / "source.zip"
        snapshot = base / "source"
        report = base / "benchmark.json"
        run("git", "archive", "--format=zip", f"--output={archive}", "HEAD")
        tracked = set(subprocess.check_output(
            ["git", "ls-tree", "-r", "--name-only", "HEAD"], cwd=ROOT, text=True
        ).splitlines())
        with zipfile.ZipFile(archive) as package:
            files = {entry.filename for entry in package.infolist() if not entry.is_dir()}
            if files != tracked or any(".git" in Path(name).parts for name in files):
                raise RuntimeError("Archive does not match the public tracked file snapshot")
            package.extractall(snapshot)
        if (snapshot / ".git").exists():
            raise RuntimeError("Snapshot must be independent of Git metadata")
        print(f"Verified {len(files)} tracked files; no .git directory", flush=True)
        run(npm, "test", cwd=snapshot)
        run(npm, "run", "benchmark", "--", str(report), cwd=snapshot)
        observed = json.loads(report.read_text(encoding="utf-8"))
        if observed["commit"] is not None or observed["dirty"] is not None:
            raise RuntimeError("Benchmark must report unavailable Git metadata")
        print("Runnable tracked snapshot verified with unavailable Git metadata", flush=True)


if __name__ == "__main__":
    main()
