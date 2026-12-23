/**
 * Batch 98 (2026-12-23), common: the usual use of the materials, searched for and audited in the project's
 * search thread. The user, 2026-12-23, on the card «¿Cargo ya en la app los usos que tenemos?»: «Cargar ya y
 * mejorar después».
 *
 * From migracion-v3/web/uso-habitual-98/doses-new.csv: one `consensus` row per material (the range of the table
 * the user approved, which the bench's ruler prefers, V3-142) and the single readings behind it (`literature`).
 * It only adds rows. A material that is not common, or a reading already there (same material, figures, base and
 * page), is left out and listed in the report.
 *
 * A second round will come. The id of a consensus row hangs from its material alone, so a later batch that
 * writes the same key changes the range in place instead of adding a second one.
 *
 *   node migracion-v3/tanda-98-uso-habitual.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { asCells, type Cell, mdCell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const BASE = process.env.BASE ?? "1688d78";
const OUT = "migracion-v3/tandas/98-uso-habitual";
const IN = "migracion-v3/web/uso-habitual-98/doses-new.csv";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const text = show("v3/datos/material_doses.csv");
const header = text.slice(0, text.indexOf("\n")).split(",");
const existing = parseCsvRecords(text) as Rec[];
const common = new Map((parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id).map((m) => [String(m.id), String(m.name)]));
const delivered = parseCsvRecords(readFileSync(IN, "utf8").replace(/^\uFEFF/, "")) as Rec[];

const figure = (v: Cell) => (v === null || v === "" ? "" : String(Number(v)));
const figures = (r: Rec) => [r.material_id, figure(r.min), figure(r.typical), figure(r.max), r.basis].join("|");
const page = (source: Cell) => decodeURI(/https?:\/\/[^\s,»]+/.exec(String(source))?.[0] ?? "").replace(/[:;.]+$/, "");
const pct = (v: Cell) => (v === null || v === "" ? "—" : `${(Number(v) * 100).toLocaleString("es-ES", { maximumSignificantDigits: 4 })} %`);
const alreadyRead = new Set(existing.filter((r) => page(r.source)).map((r) => `${figures(r)}|${page(r.source)}`));

const added: Rec[] = [];
const leftOut: string[] = [];
for (const d of delivered) {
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
const ids = new Set([...existing, ...added].map((r) => r.id));
if (ids.size !== existing.length + added.length) throw new Error("Hay ids repetidos");
const ranges = added.filter((r) => r.authority === "consensus");
const estimates = ranges.filter((r) => String(r.notes).startsWith("ESTIMATE"));
const low = ranges.filter((r) => String(r.notes).includes("confidence: low"));

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_doses.csv"), header, [...asCells(existing), ...added]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 98 · El uso habitual de los materiales

*Generada por \`migracion-v3/tanda-98-uso-habitual.ts\` sobre lo común de \`${BASE}\`, desde \`${IN}\`. Reescribe \`material_doses.csv\`: ${existing.length} filas que ya estaban, sin cambios, y ${added.length} nuevas.*

**Por qué:** el usuario, 2026-12-23, en la tarjeta «¿Cargo ya en la app los usos que tenemos?»: «Cargar ya y mejorar después».

**Qué:** ${ranges.length} rangos auditados, uno por material (autoridad \`consensus\`, los que dibuja la barra), y ${added.length - ranges.length} lecturas sueltas (\`literature\`). ${estimates.length} rangos son estimados (ninguna fuente da el rango; la barra pone «≈») y ${low.length} son de confianza baja.

**Sigue:** una segunda ronda de búsqueda. El id de cada rango cuelga solo de su material: la tanda que venga lo cambia en su sitio.

## Lo que no entra (${leftOut.length})

| Material | Mínimo · típico · máximo | Fuente | Por qué |
|---|---|---|---|
${leftOut.join("\n")}

## Los rangos

| Material | Mínimo | Típico | Máximo | Estimado | Confianza |
|---|---|---|---|---|---|
${[...ranges].sort((a, b) => common.get(String(a.material_id))!.localeCompare(common.get(String(b.material_id))!)).map((r) => `| ${mdCell(common.get(String(r.material_id))!)} | ${pct(r.min)} | ${pct(r.typical)} | ${pct(r.max)} | ${estimates.includes(r) ? "≈" : ""} | ${/confidence: (\w+)/.exec(String(r.notes))?.[1] ?? "—"} |`).join("\n")}
`,
  "utf8",
);
console.log(`${OUT}: ${existing.length} + ${added.length} (${ranges.length} rangos, ${estimates.length} estimados), ${leftOut.length} fuera`);
