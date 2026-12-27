"""Reuse successful strict score checks during editing. Run from the Opuslin root."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import NamedTemporaryFile

CHECK = Path("scripts/repertoire/check.mjs")


def environment():
    version = subprocess.check_output(["node", "--version"])
    digest = sha256(version)
    digest.update(Path(__file__).read_bytes())
    inputs = [CHECK, Path("package.json"), Path("package-lock.json")]
    for source in (Path("src/engine"), Path("src/i18n")):
        inputs.extend(sorted(p for p in source.rglob("*") if p.is_file()))
    for path in inputs:
        digest.update(path.as_posix().encode())
        digest.update(sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def passed(row, name, checksum):
    return (isinstance(row, dict) and "error" not in row
            and row.get("file") == name and row.get("sha256") == checksum
            and row.get("pitchHash") and row.get("eventHash")
            and isinstance(row.get("ornamentCheck"), dict)
            and row["ornamentCheck"].get("issues") == []
            and isinstance(row.get("layoutCheck"), dict)
            and row["layoutCheck"].get("issues") == [])


def lookup(path, name, checksum):
    try:
        row = json.loads(path.read_bytes())
    except (FileNotFoundError, ValueError):
        return None
    return row if passed(row, name, checksum) else None


def check(files, cache):
    version = environment()
    folder = cache / version
    folder.mkdir(parents=True, exist_ok=True)
    results = []
    pending = []
    for i, file in enumerate(files):
        checksum = sha256(file.read_bytes()).hexdigest()
        key = sha256((checksum + file.name).encode()).hexdigest()
        path = folder / (key + ".json")
        results.append(lookup(path, file.name, checksum))
        if results[-1] is None:
            pending.append((i, path, checksum))

    print(f"本次 {len(files)} 份，复用 {len(files) - len(pending)} 份，检查 {len(pending)} 份",
          file=sys.stderr)
    status = 0
    if pending:
        command = ["node", str(CHECK), "--strict-ornaments", "--strict-layout", "--"]
        command.extend(str(files[i]) for i, _, _ in pending)
        run = subprocess.run(command, stdout=subprocess.PIPE)
        lines = run.stdout.splitlines()
        if len(lines) != len(pending) or run.returncode not in (0, 1):
            raise ValueError("校谱进程未返回完整结果，请直接运行 npm run scores:check 排查")
        if version != environment():
            raise ValueError("校谱期间引擎或检查工具有变动，请重新检查")
        status = run.returncode
        for (i, path, checksum), line in zip(pending, lines):
            row = results[i] = json.loads(line)
            if row.get("file") != files[i].name or ("error" not in row and row.get("sha256") != checksum):
                raise ValueError(f"检查期间谱本有变化，请重试 {files[i]}")
            if passed(row, files[i].name, checksum):
                with NamedTemporaryFile(dir=folder, delete=False) as tmp:
                    tmp.write(line)
                Path(tmp.name).replace(path)
            else:
                status = 1
    for row in results:
        print(json.dumps(row, ensure_ascii=False, separators=(",", ":")))
    return status


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", required=True, type=Path, help="本批次的本地缓存目录")
    parser.add_argument("scores", type=Path, nargs="+")
    args = parser.parse_args()
    try:
        sys.exit(check(args.scores, args.cache))
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
