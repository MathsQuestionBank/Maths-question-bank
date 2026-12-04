"""Read the supplied XLSX XML directly and audit staged parts and grade values."""
from __future__ import annotations

import argparse
import json
import re
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from xml.etree import ElementTree as ET


def worksheet_rows(path: Path):
    with zipfile.ZipFile(path) as archive:
        shared = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            shared = ["".join(si.itertext()) for si in root.findall("{*}si")]
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        names = [sheet.attrib["name"] for sheet in workbook.findall(".//{*}sheet")]
        index = next(i for i, name in enumerate(names, 1) if "Questions" in name)
        root = ET.fromstring(archive.read(f"xl/worksheets/sheet{index}.xml"))
        for row in root.findall(".//{*}sheetData/{*}row"):
            values = {}
            for cell in row.findall("{*}c"):
                letters = re.match(r"[A-Z]+", cell.attrib["r"]).group()
                column = 0
                for letter in letters:
                    column = column * 26 + ord(letter) - 64
                value = cell.find("{*}v")
                if cell.attrib.get("t") == "inlineStr":
                    inline = cell.find("{*}is")
                    text = "".join(inline.itertext()) if inline is not None else ""
                else:
                    text = value.text if value is not None else ""
                    if cell.attrib.get("t") == "s" and text:
                        text = shared[int(text)]
                values[column - 1] = text
            yield [values.get(i, "") for i in range(max(values, default=-1) + 1)]


def series_name(value: str) -> str:
    if re.fullmatch(r"\d+(?:\.\d+)?", value):
        return (datetime(1899, 12, 30) + timedelta(days=float(value))).strftime("%B %Y")
    return value.strip()


def audit(root: Path, foundation: Path, higher: Path) -> dict:
    expected = {"November 2025": {"slug": "november-2025", "parts": 214},
                "June 2026": {"slug": "june-2026", "parts": 215}}
    counts, grades, skills = Counter(), Counter(), Counter()
    groups = defaultdict(set)
    identities = set()
    errors = []
    for tier, path in (("Foundation", foundation), ("Higher", higher)):
        rows = list(worksheet_rows(path))
        header_index = next(i for i, row in enumerate(rows) if "Series" in row and "Max score" in row)
        header, grade_header = rows[header_index:header_index + 2]
        indexes = {name: header.index(name) for name in ("Series", "Paper", "Question", "Skill tested", "Max score")}
        grade_indexes = {int(match.group(1)): i for i, label in enumerate(grade_header)
                         if (match := re.fullmatch(r"([1-9]) \(\%\)", label.strip()))}
        required_grades = set(range(1, 6)) if tier == "Foundation" else set(range(3, 10))
        if set(grade_indexes) != required_grades:
            errors.append(f"{tier}: unexpected grade columns {sorted(grade_indexes)}")
        for excel_row, row in enumerate(rows[header_index + 2:], header_index + 3):
            def cell(name):
                i = indexes[name]
                return row[i].strip() if i < len(row) else ""
            series = series_name(cell("Series"))
            if series not in expected:
                continue
            paper, question = cell("Paper").upper(), re.sub(r"\s+", "", cell("Question")).upper()
            if not re.fullmatch(r"[123][FH]", paper) or not re.fullmatch(r"Q\d{1,2}[A-Z]*", question):
                errors.append(f"{tier} row {excel_row}: invalid paper or question")
                continue
            identity = (series, paper, question)
            if identity in identities:
                errors.append(f"Duplicate mapped part: {identity}")
            identities.add(identity)
            counts[series] += 1
            parent = re.match(r"Q\d+", question).group()
            groups[(series, paper, int(parent[1:]))].add(question)
            skill = cell("Skill tested")
            if re.search(r"pythagoras.*trigonometry|trigonometry.*pythagoras", skill, re.I):
                skills[identity] = skill
            for grade, column in grade_indexes.items():
                raw = row[column] if column < len(row) else ""
                if raw == "":
                    continue
                try:
                    value = float(raw)
                except ValueError:
                    errors.append(f"{identity}: nonnumeric grade {grade}")
                    continue
                if not 0 <= value <= 1:
                    errors.append(f"{identity}: grade {grade} outside Excel percentage scale: {value}")
                grades[(series, tier, grade)] += 1
    for series, config in expected.items():
        if counts[series] != config["parts"]:
            errors.append(f"{series}: expected {config['parts']} parts, found {counts[series]}")
        proposals = json.loads((root / config["slug"] / "crop-proposals.json").read_text(encoding="utf-8"))
        staged = {(series, paper, asset["number"]) for paper, data in proposals["papers"].items() for asset in data["assets"]}
        mapped = {key for key in groups if key[0] == series}
        if staged != mapped:
            errors.append(f"{series}: mapped/crop question groups differ: missing={sorted(mapped-staged)}, extra={sorted(staged-mapped)}")
        manifest = json.loads((root / config["slug"] / "batch-manifest.json").read_text(encoding="utf-8"))
        if manifest["publication_approved"] is not False:
            errors.append(f"{series}: publication approval changed")
    multipart = {key: parts for key, parts in groups.items() if len(parts) > 1}
    if sum(grades.values()) != 2503:
        errors.append(f"Expected 2503 non-null grade values, found {sum(grades.values())}")
    if len(skills) != 7:
        errors.append(f"Expected seven combined source skills, found {len(skills)}")
    return {"status": "pass" if not errors else "fail", "mapped_parts": dict(counts),
            "whole_questions": len(groups), "multipart_groups": len(multipart),
            "multipart_parts": sum(map(len, multipart.values())),
            "grade_values": sum(grades.values()),
            "grade_values_by_series_tier_grade": {"|".join(map(str, key)): value for key, value in sorted(grades.items())},
            "combined_source_skills": ["|".join(key) for key in sorted(skills)],
            "errors": errors}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("foundation", type=Path)
    parser.add_argument("higher", type=Path)
    args = parser.parse_args()
    report = audit(args.root, args.foundation, args.higher)
    (args.root / "mapping-qa.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    raise SystemExit(0 if report["status"] == "pass" else 1)
