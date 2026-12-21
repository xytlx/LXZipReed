"""Independent integration check. Needs Python 3.9+, Node 20+ and no packages."""
import io
import subprocess
import zipfile
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class NonSeekable(io.BytesIO):
    def seekable(self):
        return False

    def seek(self, *args):
        raise io.UnsupportedOperation("stream")


PROGRAM = """
import { readZip, writeZip } from './src/zip.mjs';
import { suggest } from './src/paths.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const entries = readZip(readFileSync(process.argv[1]));
const saved = writeZip(entries, suggest(entries));
writeFileSync(process.argv[2], new Uint8Array(await saved.arrayBuffer()));
"""

expected = ["报告/", "报告/年表.bin", "_aux/data.txt", "notes_12.txt", "Photos/a", "photos (2)/b"]
for stream in (io.BytesIO, NonSeekable):
    buf = stream()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.comment = b"sample"
        for i, path in enumerate(["报告/", "报告/年表.bin", "aux/data.txt", "notes:12.txt", "Photos/a", "photos/b"]):
            z.writestr(path, bytes(range(256)) * i)
    with tempfile.TemporaryDirectory() as td:
        source, dest = Path(td) / "in.zip", Path(td) / "out.zip"
        source.write_bytes(buf.getvalue())
        subprocess.run(["node", "--input-type=module", "-e", PROGRAM, str(source), str(dest)], cwd=ROOT, check=True)
        with zipfile.ZipFile(source) as before, zipfile.ZipFile(dest) as after:
            assert after.testzip() is None
            assert after.namelist() == expected
            for left, right in zip(before.infolist(), after.infolist()):
                assert after.read(right) == before.read(left)
                assert right.flag_bits & 0x800 and right.date_time == left.date_time
            print(stream.__name__, len(expected), "names, timestamps, content and CRCs passed")
