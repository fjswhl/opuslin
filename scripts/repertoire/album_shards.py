"""Emit deterministic static lookup shards for single-score album metadata."""
import json
from pathlib import Path

SCORE_SHARD_COUNT = 24
ALBUM_SHARD_COUNT = 39
SHARDS_DIRNAME = "album-shards"


def fnv1a_32(value: str) -> int:
    h = 0x811C9DC5
    for byte in value.encode("utf-8"):
        h ^= byte
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def score_shard_name(key: str) -> str:
    return f"s{fnv1a_32(key) % SCORE_SHARD_COUNT:02x}.json"


def album_shard_name(album_id: str) -> str:
    return f"a{fnv1a_32(album_id) % ALBUM_SHARD_COUNT:02x}.json"


def _slim_track(track: dict, label: str | None = None) -> dict:
    out: dict = {"scores": track["scores"]}
    if track.get("name"):
        out["name"] = track["name"]
    if track.get("en"):
        out["en"] = track["en"]
    if label:
        out["label"] = label
    return out


def _slim_album(album: dict, covers: dict) -> dict:
    out: dict = {
        "id": album["id"],
        "composer": album["composer"],
        "name": album["name"],
        "en": album["en"],
        "tracked": album["tracked"],
        "tracks": [_slim_track(track) for track in album["tracks"]],
    }
    for field in ("daCapo", "whole", "excerpt", "cycle"):
        if field in album:
            out[field] = album[field]
    art = covers.get(album["id"])
    if art is not None:
        out["art"] = art
    return out


def build_album_shards(albums: list[dict], covers: dict) -> dict[str, dict]:
    score_shards: list[dict[str, str]] = [{} for _ in range(SCORE_SHARD_COUNT)]
    album_shards: list[dict[str, dict]] = [{} for _ in range(ALBUM_SHARD_COUNT)]
    cycles: dict[str, dict] = {}

    for album in albums:
        album_id = album["id"]
        album_shards[fnv1a_32(album_id) % ALBUM_SHARD_COUNT][album_id] = _slim_album(album, covers)

        for alias in album.get("aliases", []):
            score_shards[fnv1a_32(alias) % SCORE_SHARD_COUNT][alias] = album_id

        score_ids = [score[0] for track in album["tracks"] for score in track["scores"]]
        score_ids.extend(score[0] for score in album.get("whole", []))
        score_ids.extend(score[0] for score in album.get("excerpt", []))
        for score_id in score_ids:
            score_shards[fnv1a_32(score_id) % SCORE_SHARD_COUNT][score_id] = album_id

    sources = [(album, album["cycle"]) for album in albums if "cycle" in album]
    sources.sort(key=lambda pair: pair[1]["order"])
    for album, cycle_meta in sources:
        cycle_id = cycle_meta["id"]
        if cycle_id not in cycles:
            entry: dict = {
                "id": cycle_id,
                "name": cycle_meta["name"],
                "en": cycle_meta["en"],
                "composer": album["composer"],
                "tracked": True,
                "tracks": [],
            }
            art = covers.get(album["id"])
            if art is not None:
                entry["art"] = art
            cycles[cycle_id] = entry
        for member in cycle_meta["members"]:
            track = album["tracks"][member["position"] - 1]
            cycles[cycle_id]["tracks"].append(_slim_track(track, member["label"]))

    files: dict[str, dict] = {}
    for index, shard in enumerate(score_shards):
        files[f"s{index:02x}.json"] = {k: shard[k] for k in sorted(shard)}
    for index, shard in enumerate(album_shards):
        files[f"a{index:02x}.json"] = {k: shard[k] for k in sorted(shard)}
    files["cycles.json"] = {k: cycles[k] for k in sorted(cycles)}
    return files


def write_album_shards(albums: list[dict], covers: dict, output_dir: Path) -> int:
    output_dir.mkdir(parents=True, exist_ok=True)
    files = build_album_shards(albums, covers)
    expected = set(files)
    for existing in output_dir.glob("*.json"):
        if existing.name not in expected:
            existing.unlink()
    for filename, payload in files.items():
        data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"
        path = output_dir / filename
        if not path.exists() or path.read_text(encoding="utf-8") != data:
            path.write_text(data, encoding="utf-8")
    return len(files)


if __name__ == "__main__":
    works_dir = Path(__file__).resolve().parents[2] / "catalog" / "works"
    albums_data = json.loads((works_dir / "albums.json").read_text(encoding="utf-8"))
    openings_path = works_dir / "openings.json"
    covers_data = json.loads(openings_path.read_text(encoding="utf-8")) if openings_path.exists() else {}
    count = write_album_shards(albums_data, covers_data, works_dir / SHARDS_DIRNAME)
    print(f"Wrote {count} album lookup shards to {works_dir / SHARDS_DIRNAME}")
