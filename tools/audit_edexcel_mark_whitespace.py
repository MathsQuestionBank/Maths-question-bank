"""Report excess bottom whitespace after the last mark-table border."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


def border_y(path: Path) -> tuple[int, int, int]:
    with Image.open(path) as opened:
        image = opened.convert("L")
        width, height = image.size
        pixels = image.load()
        left, right = int(width * .08), int(width * .92)
        threshold = int((right - left) * .65)
        rows = [y for y in range(height) if sum(pixels[x, y] < 180 for x in range(left, right, 2)) >= threshold / 2]
        return height, rows[-1] if rows else -1, height - rows[-1] if rows else height


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    args = parser.parse_args()
    for slug in ("november-2025", "june-2026"):
        folder = args.root / slug
        crop = json.loads((folder / "crop-proposals.json").read_text(encoding="utf-8"))
        for code, paper in crop["papers"].items():
            final = paper["assets"][-1]
            image = final["mark_scheme"]
            path = folder / code / "crop-proposals" / image["path"]
            height, border, trailing = border_y(path)
            print(f"{slug} {code} Q{final['number']}: {height}px, last border {border}px, trailing {trailing}px")
