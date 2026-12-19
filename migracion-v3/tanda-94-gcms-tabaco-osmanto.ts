/**
 * Batch 94 (2026-12-19), common: APPROXIMATE GC-MS placeholders for «Tobacco absolute» and «Osmanthus fragrans
 * (flower), absolute», the second batch after the zdravetz one (93), done as SHRPA's methods/add-composition says.
 * The user, 2026-12-19: «para los que ya tengo datos, se quedan mis datos que mandan … deberían estar dados de alta
 * para … los materiales generales y como para que en todos haya placeholders».
 *
 * The figures are SHRPA's (S-26, S-50): CMP-tabaco-eden-coa-18 (Eden Botanicals CoA, one lot) and
 * CMP-osmanto-kaiser-1981 (Kaiser & Lamparsky 1981), SHRPA PR #137. Both raw tables and the rows SHRPA delivered
 * in the shape of material_components are copied, unchanged, into migracion-v3/web/gcms-tabaco-osmanto/. This
 * script checks every delivered row against its raw table (one analysis each: min = max = the fraction) and adds
 * it to the common material, EXCEPT where the material already has data for that constituent: what is there wins
 * (the tobacco's coumarin, from the PerfumersWorld IFRA certificate of batch 77, is kept, and the CoA's
 * unspecified «coumarin compound» is left out). Authority `literature`: bounded in IFRA, never within (V3-7).
 *
 *   node migracion-v3/tanda-94-gcms-tabaco-osmanto.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, mdCell, writeTable } from "./lib/csv.ts";

const BASE = process.env.BASE ?? "471536b";
const OUT = "migracion-v3/tandas/94-gcms-tabaco-osmanto";
const IN = "migracion-v3/web/gcms-tabaco-osmanto";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const MATERIALS = [
  { id: "81768544-f612-5a82-b792-f1becdf3d2d5", name: "Tobacco absolute", cmp: "CMP-tabaco-eden-coa-18" },
  { id: "befdfa36-6b6a-5d8b-9fd0-605017d1f455", name: "Osmanthus fragrans (flower), absolute", cmp: "CMP-osmanto-kaiser-1981" },
] as const;
/** Delivered rows that say again what the material already has under another name: the existing data wins. */
const SAME_AS_EXISTING: Record<string, string> = { "Coumarin compound (unspecified)": "91-64-5" };

const comps = show("v3/datos/material_components.csv");
const compHeader = comps.slice(0, comps.indexOf("\n")).split(",");
const compRows = parseCsvRecords(comps) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id);
const delivered = parseCsvRecords(readFileSync(join(IN, "material_components.csv"), "utf8")) as Rec[];
const num = (v: Cell) => String(Number(v));

const added: Rec[] = [];
const kept: string[] = [];
const report: string[] = [];
for (const m of MATERIALS) {
  const mat = common.find((x) => x.id === m.id);
  if (!mat || mat.name !== m.name) throw new Error(`${m.name}: no está en lo común de ${BASE}`);
  const raw = parseCsvRecords(readFileSync(join(IN, `${m.cmp}.csv`), "utf8")) as Rec[];
  if (new Set(raw.map((r) => r.analysis)).size !== 1) throw new Error(`${m.cmp}: se esperaba un solo análisis`);
  const existing = compRows.filter((r) => r.material_id === m.id);
  const existingCas = new Set(existing.map((r) => r.component_cas).filter(Boolean));
  const rows = delivered.filter((d) => d.material_id === m.id);
  const mine: Rec[] = [];
  for (const d of rows) {
    const name = String(d.component_name);
    const r = raw.find((x) => x.constituent === name || (d.component_cas && x.cas === d.component_cas)) ??
      raw.find((x) => String(x.constituent).toLowerCase().startsWith(name.split(" (")[0].toLowerCase()));
    if (!r) throw new Error(`${m.name} · ${name}: no está en ${m.cmp}`);
    if (Number(d.min) !== Number(r.fraction) || Number(d.max) !== Number(r.fraction)) throw new Error(`${m.name} · ${name}: ${d.min}–${d.max} ≠ ${r.fraction}`);
    if (d.amount_kind !== "range" || d.authority !== "literature" || !String(d.source).includes("APPROXIMATE")) throw new Error(`${m.name} · ${name}: fila inesperada`);
    const clash = existingCas.has(String(d.component_cas)) ? String(d.component_cas) : SAME_AS_EXISTING[name];
    if (clash && existingCas.has(clash)) {
      const was = existing.find((e) => e.component_cas === clash)!;
      kept.push(`| ${m.name} | ${mdCell(name)} ${(Number(d.max) * 100).toLocaleString("es-ES")} % | se queda «${mdCell(String(was.component_name))}» ${(Number(was.value ?? was.max) * 100).toLocaleString("es-ES")} %, de ${mdCell(String(was.source).split(",")[0])} |`);
      continue;
    }
    mine.push({ ...d, owner_id: null, component_id: d.component_id || null, component_cas: d.component_cas || null, value: null, min: num(d.min), max: num(d.max), source: `${d.source}; SHRPA ${m.cmp} (PR #137); batch 94` });
  }
  if (mine.some((a) => compRows.some((r) => r.id === a.id))) throw new Error(`${m.name}: ids repetidos`);
  added.push(...mine);
  report.push(`### ${m.name}\n\nDe \`${m.cmp}\`: ${String(rows[0].source).split("; APPROXIMATE")[0]}. Añade ${mine.length} de ${rows.length}.\n\n| Constituyente | CAS | % |\n|---|---|---|\n${[...mine].sort((a, b) => Number(b.max) - Number(a.max)).map((a) => `| ${mdCell(String(a.component_name))} | ${a.component_cas ?? ""} | ${(Number(a.max) * 100).toLocaleString("es-ES", { maximumFractionDigits: 2 })} % |`).join("\n")}`);
}
if (added.length + kept.length !== delivered.length) throw new Error("Hay filas entregadas de otros materiales");

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), compHeader, [...compRows, ...added]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 94 · GC-MS aproximados de tabaco y osmanto

*Generada por \`migracion-v3/tanda-94-gcms-tabaco-osmanto.ts\` sobre lo común de \`${BASE}\`. Reescribe \`material_components.csv\` (añade ${added.length} filas). Común: se aprueba sin \`--cuenta\`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-19: «para los que ya tengo datos, se quedan mis datos que mandan … deberían estar dados de alta para … los materiales generales y como para que en todos haya placeholders».

**Qué:** composición **aproximada** (autoridad \`literature\`, cada fuente dice «APPROXIMATE») en los dos materiales comunes; tus versiones la heredan. Un solo análisis por material: mínimo = máximo. En IFRA salen **acotados, nunca dentro**. El script comprueba cada fila contra la tabla cruda de SHRPA (PR #137) y para si una no cuadra.

${report.join("\n\n")}

**Lo que ya había manda (no se añade):**

| Material | Fila entregada | Qué se queda |
|---|---|---|
${kept.join("\n")}
`,
  "utf8",
);
console.log(`${OUT}: +${added.length} filas, ${kept.length} apartada(s)`);
