"""Derive a per-molecule intensity table from Bierling et al. 2025 (Zenodo 14727277, CC BY 4.0).

data.xlsx (6.8 MB) is not kept in the repo; this script reads it from a download folder.
Usage: python -I bierling.py <folder with data.xlsx and odors.xlsx> <output.csv>
Rows: participants with inclusion == 1, study == 'main'. Scale 1-100 (visual analogue,
"not at all" = 1, "very" = 100), per variables-dictionary.xlsx.
"""
import csv
import statistics
import sys
from collections import defaultdict
from pathlib import Path

import openpyxl


def main(src: Path, out: Path) -> None:
    odors = defaultdict(lambda: {"names": set(), "cas": set(), "cid": set(), "conc": set(), "vol": set(), "purity": set()})
    ws = openpyxl.load_workbook(src / "odors.xlsx", read_only=True).active
    rows = ws.iter_rows(values_only=True)
    head = next(rows)
    ix = {h: i for i, h in enumerate(head) if h}
    for r in rows:
        if not r[ix["molcode"]]:
            continue
        o = odors[str(r[ix["molcode"]]).strip()]
        o["names"].add(str(r[ix["name"]]).strip())
        o["cas"].add(str(r[ix["cas"]]).strip())
        o["cid"].add(str(r[ix["cid"]]).strip())
        o["conc"].add(str(r[ix["concentration_final"]]).strip())
        o["vol"].add(str(r[ix["volume_final"]]).strip())
        o["purity"].add(str(r[ix["purity"]]).strip())

    inten = defaultdict(list)
    pleas = defaultdict(list)
    people = defaultdict(set)
    ws = openpyxl.load_workbook(src / "data.xlsx", read_only=True).active
    rows = ws.iter_rows(values_only=True)
    head = next(rows)
    ix = {h: i for i, h in enumerate(head) if h}
    for r in rows:
        if r[ix["inclusion"]] != 1 or r[ix["study"]] != "main":
            continue
        m = str(r[ix["molcode"]]).strip()
        if isinstance(r[ix["intensive"]], (int, float)):
            inten[m].append(r[ix["intensive"]])
            people[m].add(r[ix["code"]])
        if isinstance(r[ix["pleasant"]], (int, float)):
            pleas[m].append(r[ix["pleasant"]])

    j = lambda s: " | ".join(sorted(s))
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["molcode", "molecula", "cas", "cid", "intensidad_mediana_1_100", "intensidad_p25", "intensidad_p75",
                    "n_valoraciones", "n_personas", "agrado_mediana_1_100", "concentracion_en_dpg", "volumen", "pureza"])
        for m in sorted(inten, key=lambda k: -statistics.median(inten[k])):
            v = inten[m]
            q = statistics.quantiles(v, n=4) if len(v) > 1 else [v[0]] * 3
            o = odors.get(m)
            w.writerow([m, j(o["names"]) if o else "", j(o["cas"]) if o else "", j(o["cid"]) if o else "",
                        statistics.median(v), q[0], q[2], len(v), len(people[m]),
                        statistics.median(pleas[m]) if pleas[m] else "",
                        j(o["conc"]) if o else "", j(o["vol"]) if o else "", j(o["purity"]) if o else ""])


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
