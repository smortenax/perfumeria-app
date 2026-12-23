import { readFileSync } from "node:fs";
import { parseCsvRecords } from "../../src/data/csv.ts";
import { type Cell, mdCell } from "./csv.ts";
import { uuidFor } from "./ids.ts";

/**
 * The audited usual uses, as the search thread delivers them (batches 98 and 99): one `consensus` row per
 * material and its single readings, turned into rows of material_doses. The id of a consensus row hangs from
 * its material alone, so a later batch changes the range in place.
 */
type Rec = Record<string, Cell>;

const figure = (v: Cell) => (v === null || v === "" ? "" : String(Number(v)));
const figures = (r: Rec) => [r.material_id, figure(r.min), figure(r.typical), figure(r.max), r.basis].join("|");
const page = (source: Cell) => decodeURI(/https?:\/\/[^\s,»]+/.exec(String(source))?.[0] ?? "").replace(/[:;.]+$/, "");
export const pct = (v: Cell) => (v === null || v === "" ? "—" : `${(Number(v) * 100).toLocaleString("es-ES", { maximumSignificantDigits: 4 })} %`);

export function usageRows(path: string, header: readonly string[], existing: readonly Rec[], common: ReadonlyMap<string, string>): { added: Rec[]; leftOut: string[] } {
  const delivered = parseCsvRecords(readFileSync(path, "utf8").replace(/^\uFEFF/, "")) as Rec[];
  const alreadyRead = new Set(existing.filter((r) => page(r.source)).map((r) => `${figures(r)}|${page(r.source)}`));

  const added: Rec[] = [];
  const leftOut: string[] = [];
  for (const d of delivered) {
    // A least use of 0 is a rounded statistic («0.0»), not a figure: left unknown, never zero (§1.2).
    if (d.min && Number(d.min) === 0) d.min = null;
    const id = String(d.material_id);
    const name = common.get(id);
    const said = `${mdCell(name ?? String(d.aux_name))} | ${pct(d.min)} · ${pct(d.typical)} · ${pct(d.max)} | ${mdCell(String(d.source))}`;
    for (const k of ["min", "typical", "max"]) {
      if (d[k] !== null && d[k] !== "" && !/^\d+(\.\d+)?$/.test(String(d[k]))) throw new Error(`${d.aux_name}: ${k} = ${d[k]}`);
    }
    if (!name) {
      leftOut.push(`| ${said} | no es un material común de la app |`);
      continue;
    }
    if (d.authority === "consensus" && !(d.min && d.max)) throw new Error(`${name}: el rango aprobado no tiene los dos extremos`);
    if (d.authority !== "consensus" && page(d.source) && alreadyRead.has(`${figures(d)}|${page(d.source)}`)) {
      leftOut.push(`| ${said} | ya estaba, de la misma página |`);
      continue;
    }
    const key = d.authority === "consensus" ? `usage-consensus:${id}` : `usage-reading:${figures(d)}|${d.source}`;
    added.push({ ...Object.fromEntries(header.map((c) => [c, d[c] || null])), id: uuidFor(key), owner_id: null, notes: String(d.notes ?? "").trim() || null });
  }
  return { added, leftOut };
}
