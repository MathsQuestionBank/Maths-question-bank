"""Apply a verified private crop overlay without overwriting divergent staging work."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import shutil
import zipfile
from collections import Counter
from pathlib import Path

from PIL import Image


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fail(message: str) -> None:
    raise ValueError(message)


def check_segments(segments: object) -> bool:
    if not isinstance(segments, list) or not 1 <= len(segments) <= 8:
        return False
    previous = None
    for entry in segments:
        if not isinstance(entry, dict):
            return False
        page, top, bottom = entry.get("page"), entry.get("top"), entry.get("bottom")
        if not isinstance(page, int) or not all(isinstance(v, (int, float)) for v in (top, bottom)):
            return False
        if page < 1 or not 0 <= top < bottom <= 1 or bottom - top < .025:
            return False
        if previous and not (page > previous[0] or page == previous[0] and top >= previous[1]):
            return False
        previous = (page, bottom)
    return True


def apply(patch_path: Path, root: Path) -> dict:
    root = root.resolve()
    with zipfile.ZipFile(patch_path) as archive:
        names = set(archive.namelist())
        if any(name.startswith("/") or ".." in Path(name).parts or "\\" in name for name in names):
            fail("Patch contains an unsafe path")
        patch = json.loads(archive.read("crop-patch.json"))
        if patch.get("publication_approved") is not False:
            fail("Patch is not explicitly unapproved")
        changes = patch.get("changes")
        if not isinstance(changes, list) or len(changes) != 38:
            fail("Expected the 38 documented replacement images")
        patch_hash = sha(patch_path.read_bytes())
        crops = {}
        batches = {}
        operations = []
        seen = set()
        for change in changes:
            slug, code, number, kind = (change.get(key) for key in ("series", "paper", "question", "asset"))
            if slug not in ("november-2025", "june-2026") or code not in ("1F", "2F", "3F", "1H", "2H", "3H") or not isinstance(number, int) or kind not in ("question", "mark_scheme"):
                fail("Invalid crop identity in patch")
            identity = (slug, code, number, kind)
            if identity in seen:
                fail(f"Duplicate patch identity: {identity}")
            seen.add(identity)
            folder = root / slug
            if slug not in crops:
                crops[slug] = json.loads((folder / "crop-proposals.json").read_text(encoding="utf-8"))
                batches[slug] = json.loads((folder / "batch-manifest.json").read_text(encoding="utf-8"))
                if batches[slug].get("publication_approved") is not False:
                    fail(f"{slug}: staging batch is unexpectedly approved")
            paper = crops[slug]["papers"][code]
            asset = next((a for a in paper["assets"] if a["number"] == number), None)
            if asset is None:
                fail(f"{identity}: crop identity absent from staging")
            previous, replacement = change["previous"], change["replacement"]
            target = (root / change["path"]).resolve()
            source = (root / change["source_path"]).resolve()
            if not target.is_relative_to(root) or not source.is_relative_to(root) or change["path"] not in names:
                fail(f"{identity}: unsafe or missing patch image")
            if source.name != ("question-paper.pdf" if kind == "question" else "mark-scheme.pdf") or sha(source.read_bytes()) != change["source_sha256"]:
                fail(f"{identity}: source PDF checksum mismatch")
            stored = asset[kind]
            current_image_hash = sha(target.read_bytes())
            if stored != previous or current_image_hash != previous["sha256"]:
                if {key: value for key, value in stored.items() if key != "qa_correction"} == replacement and current_image_hash == replacement["sha256"]:
                    continue  # Repeat application is safe and changes nothing.
                fail(f"{identity}: existing crop differs from patch base; reconcile manually")
            if not check_segments(replacement.get("segments")):
                fail(f"{identity}: invalid replacement segments")
            payload = archive.read(change["path"])
            if sha(payload) != replacement["sha256"]:
                fail(f"{identity}: replacement checksum mismatch")
            with Image.open(io.BytesIO(payload)) as image:
                image.verify()
            with Image.open(io.BytesIO(payload)) as image:
                if image.size != (replacement["width"], replacement["height"]) or min(image.size) < 24:
                    fail(f"{identity}: replacement dimensions invalid")
            if not .001 <= replacement["ink_ratio"] <= 1:
                fail(f"{identity}: replacement ink metric invalid")
            operations.append((identity, target, payload, previous, replacement, asset))

        backup = root / "patch-backup" / patch_hash[:16]
        for identity, target, payload, previous, replacement, asset in operations:
            relative = target.relative_to(root)
            old = backup / relative
            old.parent.mkdir(parents=True, exist_ok=True)
            if old.exists() and sha(old.read_bytes()) != previous["sha256"]:
                fail(f"{identity}: backup path contains different content")
            if not old.exists():
                shutil.copyfile(target, old)
            temp = target.with_suffix(".patch-tmp")
            temp.write_bytes(payload)
            temp.replace(target)
            asset[identity[3]] = {**replacement, "qa_correction": {"patch_sha256": patch_hash, "previous_sha256": previous["sha256"], "teacher_approved": False}}
        counts = Counter(change["series"] for change in changes)
        for slug, crop in crops.items():
            crop["qa_patch"] = {"sha256": patch_hash, "replacements": counts[slug], "teacher_approved": False}
            (root / slug / "crop-proposals.json").write_text(json.dumps(crop, indent=2) + "\n", encoding="utf-8")
        return {"patch_sha256": patch_hash, "applied": len(operations), "already_applied": len(changes) - len(operations), "by_series": dict(counts), "teacher_approved": False}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("patch", type=Path)
    parser.add_argument("staging_root", type=Path)
    args = parser.parse_args()
    print(json.dumps(apply(args.patch, args.staging_root), indent=2))
