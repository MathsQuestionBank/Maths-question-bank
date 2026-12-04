"""Create an offline review gallery for the private staged crop proposals."""
from __future__ import annotations

import argparse
import html
import json
import re
from pathlib import Path


def build(root: Path) -> str:
    cards = []
    for slug in ("november-2025", "june-2026"):
        folder = root / slug
        batch = json.loads((folder / "batch-manifest.json").read_text(encoding="utf-8"))
        crops = json.loads((folder / "crop-proposals.json").read_text(encoding="utf-8"))
        for code, paper in crops["papers"].items():
            review = batch["papers"][code]["combined_pythagoras_trigonometry"]
            for item in paper["assets"]:
                number = item["number"]
                flags = [entry["kind"] for entry in paper["flags"] if entry["question"] == number]
                corrected = [kind for kind in ("question", "mark_scheme") if item[kind].get("qa_correction")]
                if corrected:
                    flags.append("technical correction applied: " + ", ".join(corrected) + " (unapproved)")
                if any(re.match(rf"^Q0*{number}(?:[a-z]|$)", label, re.I) for label in review):
                    flags.append("combined Pythagoras / Trigonometry skill")
                if number == paper["assets"][-1]["number"]:
                    flags.append("final marking boundary")
                label = f"{batch['series']} {code} Q{number}"
                q = f"{slug}/{code}/crop-proposals/{item['question']['path']}"
                m = f"{slug}/{code}/crop-proposals/{item['mark_scheme']['path']}"
                flag_text = ", ".join(flags) or "automated checks passed"
                priority = "flagged" if flags else "routine"
                cards.append(
                    f'<article class="card {priority}" data-priority="{priority}">'
                    f'<h2>{html.escape(label)} <small>{item["grid_marks"]} marks</small></h2>'
                    f'<p>{html.escape(flag_text)}</p><div class="pair">'
                    f'<figure><figcaption>Question</figcaption><img loading="lazy" src="{html.escape(q)}" alt="{html.escape(label)} question"></figure>'
                    f'<figure><figcaption>Mark scheme</figcaption><img loading="lazy" src="{html.escape(m)}" alt="{html.escape(label)} mark scheme"></figure>'
                    f'</div></article>'
                )
    return (
        '<!doctype html><html lang="en"><meta charset="utf-8"><title>Edexcel staged crop review</title>'
        '<style>body{font:16px system-ui;margin:1.5rem;background:#f7f7fa;color:#1d1d29}'
        'h1{margin-bottom:.3rem} .hint{max-width:70rem}button{padding:.6rem 1rem;margin:.5rem .5rem .5rem 0}'
        '.card{background:white;border:1px solid #ccc;border-radius:8px;padding:1rem;margin:1rem 0}'
        '.flagged{border-left:7px solid #b33}.pair{display:grid;grid-template-columns:1fr 1fr;gap:1rem}'
        'figure{margin:0;overflow:auto}figcaption{font-weight:700;margin:.4rem 0}img{width:100%;height:auto}'
        'small{font-size:.7em;color:#555}@media(max-width:900px){.pair{grid-template-columns:1fr}}</style>'
        '<h1>Edexcel 2025–2026 private staging review</h1>'
        '<p class="hint">Unapproved crop proposals only. Automated checks verify file integrity, marks and nonblank images; '
        'inspect the flagged crops for page joins, marking boundaries and combined skill classifications. '
        'The final marking row in every paper is flagged because it has no following question anchor.</p>'
        '<button onclick="filterCards(true)">Flagged only</button><button onclick="filterCards(false)">All questions</button>'
        '<script>function filterCards(flagged){document.querySelectorAll(".card").forEach(card=>card.hidden=flagged&&card.dataset.priority!=="flagged")}'
        'filterCards(true)</script>' + ''.join(cards) + '</html>'
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("staging_root", type=Path)
    args = parser.parse_args()
    output = args.staging_root / "review-gallery.html"
    output.write_text(build(args.staging_root), encoding="utf-8")
    print(output)


if __name__ == "__main__":
    main()
