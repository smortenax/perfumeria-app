"""Extract tenacity on blotter and typical use level from Takasago's
"Aroma Ingredients Compendium" 2022 PDF (not kept in the repo: copyright).

Source: https://www.takasago.com/themes/custom/takasago/pdf/Compendium%202022.pdf
Usage: python -I takasago.py <Compendium 2022.pdf> <output.csv>

Each product page has a TENACITY ON BLOTTER block with three numbers over the labels
HOURS / DAYS / WEEKS (e.g. "00 | 00 | > 01"), then BLOOM DIFFUSIVITY and TYPICAL USE LEVEL.
Words are assigned to a column by their x position under the block's headers.
"""
import csv
import re
import sys
from pathlib import Path

import pdfplumber

HOURS_PER = {"HOURS": 1, "DAYS": 24, "WEEKS": 168}


def center(w):
    return (w["x0"] + w["x1"]) / 2


def page_row(words, top, bottom, x0, x1):
    sel = [w for w in words if top <= w["top"] < bottom and x0 <= center(w) < x1]
    sel.sort(key=lambda w: (round(w["top"]), w["x0"]))
    return " ".join(w["text"] for w in sel).strip()


def parse_page(page, number):
    words = page.extract_words(extra_attrs=["size"], keep_blank_chars=False)
    by = {}
    for w in words:
        by.setdefault(w["text"], []).append(w)
    if "TENACITY" not in by or "HOURS" not in by:
        return None
    ten = by["TENACITY"][0]
    labels = {k: by[k][0] for k in HOURS_PER if k in by}
    bloom = by.get("BLOOM", [None])[0]
    typical = next((w for w in by.get("TYPICAL", []) if abs(w["top"] - ten["top"]) < 5), None)
    label_top = min(w["top"] for w in labels.values())
    row_top = ten["bottom"] + 1

    # Name: the largest text on the page above the chemical-structure header.
    chem_top = by["CHEMICAL"][0]["top"] if "CHEMICAL" in by else page.height / 3
    head = [w for w in words if w["top"] < chem_top and w["text"] not in ("CAS", "No.")]
    big = max((w["size"] for w in head), default=0)
    name = " ".join(w["text"] for w in sorted((w for w in head if abs(w["size"] - big) < 0.5),
                                                key=lambda w: (round(w["top"]), w["x0"])))
    cas = ""
    if "CAS" in by:
        c = by["CAS"][0]
        cas = page_row(words, c["top"] - 2, c["bottom"] + 2, c["x1"] + 15, page.width)

    # Tenacity columns: boundaries halfway between label centres; bloom starts after.
    order = sorted(labels.items(), key=lambda kv: center(kv[1]))
    centres = [center(w) for _, w in order]
    right_edge = bloom["x0"] - 5 if bloom else order[-1][1]["x1"] + 30
    bounds = [ten["x0"] - 30] + [(a + b) / 2 for a, b in zip(centres, centres[1:])] + [right_edge]
    parts, hours, bound = [], 0, ""
    for (label, _), a, b in zip(order, bounds, bounds[1:]):
        txt = page_row(words, row_top, label_top, a, b)
        parts.append(f"{txt} {label}".strip())
        m = re.search(r"(>|<)?\s*(\d+(?:\.\d+)?)", txt)
        if m:
            hours += float(m.group(2)) * HOURS_PER[label]
            bound = bound or (m.group(1) or "")
    bottom = label_top + 25
    use = page_row(words, row_top, bottom, typical["x0"] - 10, page.width) if typical else ""
    diff = page_row(words, row_top, bottom, bloom["x0"] - 10, typical["x0"] - 10) if bloom and typical else ""
    return {
        "nombre": name,
        "cas": cas,
        "tenacidad_texto": " | ".join(parts),
        "tenacidad_horas": f"{bound}{hours:g}",
        "difusividad_texto": diff,
        "uso_tipico_texto": use,
        "pagina": number,
    }


def main(pdf: Path, out: Path) -> None:
    rows = []
    with pdfplumber.open(pdf) as doc:
        for i, page in enumerate(doc.pages, start=1):
            r = parse_page(page, i)
            if r:
                rows.append(r)
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    print(f"{len(rows)} rows")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
