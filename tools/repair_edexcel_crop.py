"""Render one source-checked correction on top of the private QA patch."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

import fitz
from PIL import Image


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("series", choices=["november-2025", "june-2026"])
    parser.add_argument("paper", choices=["1F", "2F", "3F", "1H", "2H", "3H"])
    parser.add_argument("question", type=int)
    parser.add_argument("kind", choices=["question", "mark_scheme"])
    parser.add_argument("segments", help="JSON list of source page/top/bottom slices")
    parser.add_argument("reason")
    args = parser.parse_args()
    segments = json.loads(args.segments)
    if not isinstance(segments, list) or not 1 <= len(segments) <= 8:
        raise ValueError("Expected 1–8 crop segments")
    base = args.root / args.series
    manifest_path = base / "crop-proposals.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("status") != "unapproved-image-proposals" or not manifest.get("qa_patch"):
        raise ValueError("Expected unapproved patch staging")
    asset = next(item for item in manifest["papers"][args.paper]["assets"] if item["number"] == args.question)
    current = asset[args.kind]
    target = base / args.paper / "crop-proposals" / current["path"]
    before = target.read_bytes()
    if digest(before) != current["sha256"]:
        raise ValueError("Existing image differs from manifest")
    source = base / args.paper / ("question-paper.pdf" if args.kind == "question" else "mark-scheme.pdf")
    if digest(source.read_bytes()) != manifest["papers"][args.paper]["source_sha256"]["question" if args.kind == "question" else "mark"]:
        raise ValueError("Source PDF differs from manifest")
    with fitz.open(source) as pdf:
        pieces = []
        previous = None
        for entry in segments:
            page, top, bottom = entry["page"], entry["top"], entry["bottom"]
            if not isinstance(page, int) or not 1 <= page <= len(pdf) or not 0 <= top < bottom <= 1 or bottom - top < .025 or previous and not (page > previous[0] or page == previous[0] and top >= previous[1]):
                raise ValueError("Invalid or unordered crop segments")
            previous = (page, bottom)
            pix = pdf[page - 1].get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
            image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            pieces.append(image.crop((0, int(image.height * top), image.width, int(image.height * bottom))))
    gap = 12
    width = max(piece.width for piece in pieces)
    height = sum(piece.height for piece in pieces) + gap * (len(pieces) - 1)
    if height > 18000:
        raise ValueError("Crop too tall")
    output = Image.new("RGB", (width, height), "white")
    offset = 0
    for piece in pieces:
        output.paste(piece, (0, offset))
        offset += piece.height + gap
    rgb = output.tobytes()
    ink = sum(min(rgb[i:i + 3]) < 220 for i in range(0, len(rgb), 30)) / (len(rgb) / 30)
    if ink < .001:
        raise ValueError("Rendered crop is near blank")
    encoded = io.BytesIO()
    output.save(encoded, format="PNG")
    new_bytes = encoded.getvalue()
    backup = args.root / "patch-backup" / "local-repairs" / args.series / args.paper / target.name
    backup.parent.mkdir(parents=True, exist_ok=True)
    if backup.exists() and digest(backup.read_bytes()) != current["sha256"]:
        raise ValueError("Backup differs from current image")
    if not backup.exists():
        backup.write_bytes(before)
    target.write_bytes(new_bytes)
    asset[args.kind] = {**current, "sha256": digest(new_bytes), "width": width, "height": height,
                        "ink_ratio": round(ink, 4), "segments": segments,
                        "local_correction": {"previous_sha256": current["sha256"], "reason": args.reason, "teacher_approved": False}}
    flags = manifest["papers"][args.paper]["flags"]
    flag_name = "multi-page-question" if args.kind == "question" else "multi-page-mark-scheme"
    flags[:] = [flag for flag in flags if flag["question"] != args.question or flag["kind"] != flag_name]
    if len(segments) > 1:
        flags.append({"question": args.question, "kind": flag_name, "pages": len(segments)})
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"series": args.series, "paper": args.paper, "question": args.question,
                      "asset": args.kind, "sha256": asset[args.kind]["sha256"], "size": [width, height],
                      "segments": segments, "teacher_approved": False}, indent=2))


if __name__ == "__main__":
    main()
