"""Read-only inventory of supplied Edexcel ZIPs and enhanced mapping grids."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import logging
import re
import zipfile
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import openpyxl
from pypdf import PdfReader

logging.getLogger("pypdf").setLevel(logging.ERROR)

PAPERS = ("1F", "2F", "3F", "1H", "2H", "3H")
SERIES = ("November 2025", "June 2026")


def inspect_zip(path: Path, series: str) -> dict:
    papers: dict[str, dict] = {code: {} for code in PAPERS}
    errors: list[str] = []
    with zipfile.ZipFile(path) as archive:
        for member in archive.infolist():
            if member.is_dir():
                continue
            name = Path(member.filename).name
            code_match = re.search(r"\b1MA1\s+([123][FH])\b", name, re.I)
            kind = "mark_scheme" if "mark scheme" in name.lower() else "question" if "examination paper" in name.lower() else None
            if not code_match or kind is None or not name.lower().endswith(".pdf"):
                errors.append(f"Unclassified ZIP entry: {member.filename}")
                continue
            code = code_match.group(1).upper()
            if kind in papers[code]:
                errors.append(f"Duplicate {series} {code} {kind}")
                continue
            data = archive.read(member)
            if not data.startswith(b"%PDF-"):
                errors.append(f"Invalid PDF header: {member.filename}")
                continue
            try:
                pdf = PdfReader(io.BytesIO(data))
                page_count = len(pdf.pages)
                first = pdf.pages[0].extract_text() or ""
                text = "\n".join(page.extract_text() or "" for page in pdf.pages)
            except Exception as exc:
                errors.append(f"Unreadable PDF {member.filename}: {exc}")
                continue
            ref = re.search(r"1MA1\s*/?\s*([123][FH])", first, re.I)
            if not ref and re.search(r"\b1MA1\b", first, re.I):
                ref = re.search(r"\bPaper\s+([123][FH])\b", first, re.I)
            if ref and ref.group(1).upper() != code:
                errors.append(f"Source reference mismatch: {member.filename}: {ref.group(1)}")
            papers[code][kind] = {
                "filename": member.filename,
                "sha256": hashlib.sha256(data).hexdigest(),
                "bytes": len(data),
                "pages": page_count,
                "cover_reference": ref.group(1).upper() if ref else None,
                "printed_question_totals": sorted({int(n) for n in re.findall(r"Total\s+for\s+Question\s+(\d{1,2})", text, re.I)}),
            }
    for code, files in papers.items():
        for kind in ("question", "mark_scheme"):
            if kind not in files:
                errors.append(f"Missing {series} {code} {kind}")
    return {"series": series, "source": str(path), "papers": papers, "errors": errors}


def inspect_grid(path: Path) -> dict:
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    sheets = []
    for sheet in workbook.worksheets:
        rows = sheet.iter_rows(values_only=True)
        header = [str(v).strip() if v is not None else "" for v in next(rows, ())]
        second = list(next(rows, ()))
        third = list(next(rows, ()))
        target_rows = []
        for excel_row, row in enumerate(rows, 4):
            if len(row) < 14:
                continue
            series_value = row[1]
            series = series_value.strftime("%B %Y") if isinstance(series_value, datetime) else str(series_value or "").strip()
            if series not in SERIES:
                continue
            code = str(row[2] or "").strip().upper()
            if code not in PAPERS:
                continue
            max_score_index = 13 if code.endswith("F") else 12
            grade_percent = {}
            for index, label in enumerate(third):
                match = re.fullmatch(r"([1-9]) \(%\)", str(label).strip())
                if match:
                    value = row[index] if index < len(row) else None
                    grade_percent[match.group(1)] = float(value) if isinstance(value, (int, float)) else None
            target_rows.append({
                "excel_row": excel_row, "series": series, "paper": code,
                "question": str(row[5] or "").strip(),
                "topic": str(row[4] or "").strip(),
                "skill": str(row[11 if code.endswith("F") else 10] or "").strip(),
                "spec": str(row[6] or "").strip(),
                "ao": row[7],
                "marks": row[max_score_index],
                "grade_percent": grade_percent,
            })
        sheets.append({
            "title": sheet.title,
            "rows": sheet.max_row,
            "columns": sheet.max_column,
            "headers": header,
            "target_rows": target_rows,
        })
    return {"source": str(path), "sheets": sheets}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--november", type=Path, required=True)
    parser.add_argument("--june", type=Path, required=True)
    parser.add_argument("--foundation-map", type=Path, required=True)
    parser.add_argument("--higher-map", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    result = {
        "batches": [inspect_zip(args.november, SERIES[0]), inspect_zip(args.june, SERIES[1])],
        "grids": [inspect_grid(args.foundation_map), inspect_grid(args.higher_map)],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2, default=str), encoding="utf-8")
    summary = {
        batch["series"]: {
            "complete_pairs": sum(set(files) == {"question", "mark_scheme"} for files in batch["papers"].values()),
            "errors": batch["errors"],
        }
        for batch in result["batches"]
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
