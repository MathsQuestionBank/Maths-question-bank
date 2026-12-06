"""Stage validated Edexcel source PDFs in two separate, local private batches."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import zipfile
from collections import Counter
from pathlib import Path

PAPERS = ("1F", "2F", "3F", "1H", "2H", "3H")


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def place(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        if sha256(path.read_bytes()) != sha256(data):
            raise ValueError(f"Staging conflict: {path}")
        return
    with path.open("xb") as stream:
        stream.write(data)


def stage(batch: dict, rows: list[dict], destination: Path, mapping: dict) -> dict:
    if batch["errors"]:
        raise ValueError(f"{batch['series']}: source inventory has errors")
    series = batch["series"]
    selected = [row for row in rows if row["series"] == series]
    if len(selected) != len({(row["paper"], row["question"].lower()) for row in selected}):
        raise ValueError(f"{series}: duplicate mapping part")
    papers = {}
    source = Path(batch["source"])
    with zipfile.ZipFile(source) as archive:
        for code in PAPERS:
            matches = [row for row in selected if row["paper"] == code]
            numbers = {int(m.group(1)) for row in matches if (m := re.match(r"Q0*(\d{1,2})", row["question"], re.I))}
            if len(numbers) == 0 or numbers != set(range(1, max(numbers) + 1)):
                raise ValueError(f"{series} {code}: missing or unparseable complete question numbers")
            if len(numbers) == len(matches) and any(not re.fullmatch(r"Q0*\d{1,2}", row["question"], re.I) for row in matches):
                raise ValueError(f"{series} {code}: unparseable part label")
            marks = [row["marks"] for row in matches]
            if any(not isinstance(value, (int, float)) or value != int(value) or value < 1 for value in marks):
                raise ValueError(f"{series} {code}: missing or invalid part marks")
            if sum(marks) != 80:
                raise ValueError(f"{series} {code}: {sum(marks)} marks, expected 80")
            missing = [row["question"] for row in matches if not row["topic"] or not row["skill"] or not row["spec"] or row["ao"] not in (1, 2, 3, "AO1", "AO2", "AO3")]
            if missing:
                raise ValueError(f"{series} {code}: incomplete mapping for {missing}")
            files = batch["papers"][code]
            if set(files) != {"question", "mark_scheme"}:
                raise ValueError(f"{series} {code}: incomplete PDF pair")
            assets = {}
            for kind, filename in (("question", "question-paper.pdf"), ("mark_scheme", "mark-scheme.pdf")):
                meta = files[kind]
                data = archive.read(meta["filename"])
                if not data.startswith(b"%PDF-") or sha256(data) != meta["sha256"]:
                    raise ValueError(f"{series} {code}: source PDF checksum changed")
                target = destination / code / filename
                place(target, data)
                assets[kind] = {"path": str(target.relative_to(destination)), "sha256": sha256(data), "pages": meta["pages"]}
            papers[code] = {
                "tier": "Foundation" if code.endswith("F") else "Higher",
                "calculator": code[0] != "1",
                "whole_questions": len(numbers),
                "part_rows": len(matches),
                "marks": 80,
                "assets": assets,
                "combined_pythagoras_trigonometry": [
                    row["question"] for row in matches
                    if "pythagoras" in row["skill"].lower() and "trigonometry" in row["skill"].lower()
                ],
            }
    return {"series": series, "status": "local-private-staging", "publication_approved": False,
            "series_start_date_for_cutoff": "2025-11-01" if series == "November 2025" else "2026-05-01",
            "source_zip_sha256": sha256(source.read_bytes()), "papers": papers,
            "mapping": mapping, "paper_count": 6, "total_marks": 480}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--inventory", type=Path, required=True)
    parser.add_argument("--destination", type=Path, required=True)
    args = parser.parse_args()
    inventory = json.loads(args.inventory.read_text(encoding="utf-8"))
    rows = [row for grid in inventory["grids"] for sheet in grid["sheets"] for row in sheet["target_rows"]]
    mapping = {}
    for grid in inventory["grids"]:
        path = Path(grid["source"])
        tier = "Foundation" if "Foundation" in path.name else "Higher"
        data = path.read_bytes()
        target = args.destination / "mapping" / f"{tier.lower()}.xlsx"
        place(target, data)
        mapping[tier] = {"path": f"../mapping/{tier.lower()}.xlsx", "sha256": sha256(data)}
    for batch in inventory["batches"]:
        slug = batch["series"].lower().replace(" ", "-")
        destination = args.destination / slug
        manifest = stage(batch, rows, destination, mapping)
        place(destination / "batch-manifest.json", (json.dumps(manifest, indent=2) + "\n").encode("utf-8"))
        print(f"{manifest['series']}: {manifest['paper_count']} papers, {manifest['total_marks']} marks, staged at {destination}")


if __name__ == "__main__":
    main()
