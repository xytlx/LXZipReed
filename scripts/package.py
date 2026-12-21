"""Build release files from a clean local Git commit. No network or upload."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


if len(sys.argv) != 2:
    sys.exit("Usage: python scripts/package.py NEW_OUTPUT_DIRECTORY")
if git("status", "--porcelain"):
    sys.exit("Commit changes before bundling.")
subprocess.run(["node", "scripts/build.mjs", "--check"], cwd=ROOT, check=True)
version = json.loads((ROOT / "package.json").read_text("utf-8"))["version"]
folder = Path(sys.argv[1]).resolve()
folder.mkdir(parents=True, exist_ok=False)
base = "XytlxZipReed-" + version
standalone = folder / "XytlxZipReed.html"
source = folder / (base + "-source.zip")
action = folder / (base + "-action.zip")
standalone.write_bytes(git("show", "HEAD:XytlxZipReed.html"))
git("archive", "--format=zip", "--prefix=" + base + "/", "--output=" + str(source), "HEAD")
with zipfile.ZipFile(action, "x", zipfile.ZIP_DEFLATED) as bundle:
    for name in ["action.yml", "bin/xytlxzipreed.mjs", "src/paths.mjs", "LICENSE"]:
        bundle.writestr(".github/actions/xytlxzipreed/" + name, git("show", "HEAD:" + name))
    bundle.writestr(".github/workflows/paths.yml", git("show", "HEAD:examples/paths-workflow.yml"))

for path in (source, action):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
with (folder / "SHA256SUMS.txt").open("x", encoding="ascii", newline="\n") as sums:
    for path in (standalone, source, action):
        sums.write(hashlib.sha256(path.read_bytes()).hexdigest() + "  " + path.name + "\n")
        print(path.name, path.stat().st_size, "bytes")
