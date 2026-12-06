"""Verify local private source and crop staging without writing to Supabase."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

from PIL import Image


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify(root: Path) -> dict:
    result = {"status": "pass", "series": {}, "errors": []}
    all_hashes = []
    for slug, series in (("november-2025", "November 2025"), ("june-2026", "June 2026")):
        folder = root / slug
        manifest = json.loads((folder / "batch-manifest.json").read_text(encoding="utf-8"))
        crop = json.loads((folder / "crop-proposals.json").read_text(encoding="utf-8"))
        if manifest["series"] != series or crop["series"] != series:
            result["errors"].append(f"{series}: batch identity mismatch")
        if manifest["publication_approved"] is not False:
            result["errors"].append(f"{series}: unexpected publication approval")
        if set(manifest["papers"]) != {"1F", "2F", "3F", "1H", "2H", "3H"}:
            result["errors"].append(f"{series}: expected six papers")
        for tier, mapping in manifest["mapping"].items():
            mapping_path = (folder / mapping["path"]).resolve()
            if not mapping_path.is_relative_to(root.resolve()) or digest(mapping_path) != mapping["sha256"]:
                result["errors"].append(f"{series}: {tier} grid checksum mismatch")
        parts = marks = pairs = 0
        flags = Counter()
        for code, paper in manifest["papers"].items():
            parts += paper["part_rows"]
            marks += paper["marks"]
            proposals = crop["papers"][code]
            source_lines = json.loads((folder / code / "source-lines.json").read_text(encoding="utf-8"))
            if len(proposals["assets"]) != paper["whole_questions"]:
                result["errors"].append(f"{series} {code}: missing crop pair")
            flags.update(flag["kind"] for flag in proposals["flags"])
            for kind, source in paper["assets"].items():
                source_path = folder / code / source["path"].split("/")[-1].split("\\")[-1]
                if digest(source_path) != source["sha256"]:
                    result["errors"].append(f"{series} {code}: {kind} source checksum mismatch")
            proposal_hashes = proposals.get("source_sha256", {})
            for kind, name in (("question", "question-paper.pdf"), ("mark", "mark-scheme.pdf")):
                if proposal_hashes.get(kind) != digest(folder / code / name):
                    result["errors"].append(f"{series} {code}: {kind} crop proposal source mismatch")
            for item in proposals["assets"]:
                pairs += 1
                if item["question"]["segments"][0]["top"] > .85:
                    result["errors"].append(f"{series} {code} Q{item['number']}: question starts at a likely page footer")
                for kind in ("question", "mark_scheme"):
                    image = item[kind]
                    segments = image["segments"]
                    if not segments or any(not (isinstance(s["page"], int) and 0 <= s["top"] < s["bottom"] <= 1)
                                           for s in segments) or any(a["page"] > b["page"] or
                                           a["page"] == b["page"] and a["bottom"] > b["top"]
                                           for a, b in zip(segments, segments[1:])):
                        result["errors"].append(f"{series} {code} Q{item['number']}: {kind} invalid segments")
                    correction = image.get("qa_correction")
                    if correction and (correction.get("teacher_approved") is not False or
                                       correction.get("patch_sha256") != crop.get("qa_patch", {}).get("sha256")):
                        result["errors"].append(f"{series} {code} Q{item['number']}: {kind} correction metadata invalid")
                    local = image.get("local_correction")
                    if local and (local.get("teacher_approved") is not False or not local.get("previous_sha256")):
                        result["errors"].append(f"{series} {code} Q{item['number']}: {kind} local correction metadata invalid")
                    image_path = folder / code / "crop-proposals" / image["path"]
                    if digest(image_path) != image["sha256"]:
                        result["errors"].append(f"{series} {code} Q{item['number']}: {kind} checksum mismatch")
                    with Image.open(image_path) as opened:
                        opened.verify()
                    with Image.open(image_path) as opened:
                        if opened.size != (image["width"], image["height"]) or min(opened.size) < 24:
                            result["errors"].append(f"{series} {code} Q{item['number']}: {kind} invalid size")
                    if image["ink_ratio"] < 0.001:
                        result["errors"].append(f"{series} {code} Q{item['number']}: {kind} near blank")
                    all_hashes.append(image["sha256"])
                first_page = item["mark_scheme"]["segments"][0]["page"]
                included = {s["page"] for s in item["mark_scheme"]["segments"]}
                for line in source_lines["mark_scheme"]:
                    if (first_page < line["page"] <= first_page + 2 and line["page"] not in included and
                        line["left"] < .16 and .07 < line["top"] < .4 and
                        re.match(rf"^{item['number']}(?:\s|[.)])", line["text"])):
                        result["errors"].append(f"{series} {code} Q{item['number']}: marking continuation page {line['page']} is absent")
        if marks != 480 or manifest["total_marks"] != 480:
            result["errors"].append(f"{series}: expected 480 marks")
        result["series"][series] = {"papers": len(manifest["papers"]), "parts": parts,
                                    "whole_questions": pairs, "crop_images": pairs * 2,
                                    "marks": marks, "crop_review_flags": dict(flags)}
    if len(all_hashes) != len(set(all_hashes)):
        result["errors"].append("Duplicate cropped image content")
    if result["errors"]:
        result["status"] = "fail"
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("staging_root", type=Path)
    args = parser.parse_args()
    report = verify(args.staging_root)
    (args.staging_root / "qa-summary.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    if report["errors"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
