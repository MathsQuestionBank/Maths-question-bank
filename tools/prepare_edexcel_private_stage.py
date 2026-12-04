"""Build a local, content-addressed upload plan; never contacts Supabase."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def prepare(root: Path, slug: str) -> dict:
    base = root / slug
    batch_path, crops_path = base / "batch-manifest.json", base / "crop-proposals.json"
    batch = json.loads(batch_path.read_text(encoding="utf-8"))
    crops = json.loads(crops_path.read_text(encoding="utf-8"))
    if batch["publication_approved"] is not False or crops["status"] != "unapproved-image-proposals":
        raise ValueError("Private stage requires an unapproved batch and image proposals")
    files = []
    for paper, proposal in crops["papers"].items():
        for kind, name in (("question", "question-paper.pdf"), ("mark", "mark-scheme.pdf")):
            path = base / paper / name
            expected = proposal["source_sha256"][kind]
            if digest(path) != expected:
                raise ValueError(f"Source changed: {paper}/{name}")
            files.append({"path": f"{paper}/{name}", "sha256": expected, "bytes": path.stat().st_size,
                          "content_type": "application/pdf"})
        for asset in proposal["assets"]:
            for kind in ("question", "mark_scheme"):
                info = asset[kind]
                path = base / paper / "crop-proposals" / info["path"]
                if digest(path) != info["sha256"]:
                    raise ValueError(f"Crop changed: {paper}/{info['path']}")
                files.append({"path": f"{paper}/crop-proposals/{info['path']}", "sha256": info["sha256"],
                              "bytes": path.stat().st_size, "content_type": "image/png"})
    for path in (batch_path, crops_path):
        files.append({"path": path.name, "sha256": digest(path), "bytes": path.stat().st_size,
                      "content_type": "application/json"})
    files.sort(key=lambda item: item["path"])
    unique = {item["path"] for item in files}
    if len(unique) != len(files) or len(files) != 2 * sum(len(p["assets"]) for p in crops["papers"].values()) + 14:
        raise ValueError("Missing or duplicate staged files")
    fingerprint = hashlib.sha256(json.dumps(files, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    return {"version": 1, "series": batch["series"], "slug": slug, "status": "local-plan-only",
            "publication_approved": False, "bucket": "exam-materials-private",
            "remote_prefix": f"edexcel-import-intake/{slug}/{fingerprint}/",
            "fingerprint": fingerprint, "file_count": len(files), "files": files,
            "controls": ["approved owner only", "create only", "read back and compare SHA-256",
                         "resume identical hashes", "reject conflicting paths", "no questions or exam_papers writes"]}


if __name__ == "__main__":
    root = Path(sys.argv[1])
    for slug in ("november-2025", "june-2026"):
        plan = prepare(root, slug)
        (root / slug / "private-staging-plan.json").write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({key: plan[key] for key in ("series", "status", "publication_approved", "remote_prefix", "file_count")}))
