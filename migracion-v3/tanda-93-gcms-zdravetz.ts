/**
 * Batch 93 (2026-12-19), common: an APPROXIMATE GC-MS for «Geranium macrorrhizum (leaf), absolute» (zdravetz,
 * CAS 92347-05-2), which the user's «Bulgarian geranium absolute» (batch 89, Maese Lab, lot AB051/002) inherits.
 * The user, 2026-12-19: «tener un GSMC aproximado de los materiales que voy a usar va a ser mejor que no tener nada
 * en absoluto … que te diga un aproximado y te diga aproximado, o sea, que se sepa que está aproximado».
 *
 * The figures are SHRPA's (S-26, S-50): CMP-zdravetz-tzanova-2024 (SHRPA PR #133), five hydrodistilled essential
 * oils of the plant from five Bulgarian sites (Tzanova et al., Bulg. Chem. Commun. 56(D):32-37, 2024). No GC-MS of a
 * zdravetz absolute is published. SHRPA delivered 22 rows in the shape of material_components (range lowest–highest
 * of the five; every constituent up to 1 % or more, and the EU allergens below that: linalool, limonene, farnesol).
 * This script does not write figures by hand: it reads that file, checks each row against SHRPA's raw table (both
 * copied, unchanged, into migracion-v3/web/zdravetz-tzanova-2024/) and appends the rows. Authority `literature`:
 * the material comes out bounded in IFRA, never within (V3-7), and the app shows the figures as literature.
 *
 *   node migracion-v3/tanda-93-gcms-zdravetz.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, mdCell, writeTable } from "./lib/csv.ts";

const BASE = process.env.BASE ?? "470c37d";
const OUT = "migracion-v3/tandas/93-gcms-zdravetz";
const IN = "migracion-v3/web/zdravetz-tzanova-2024";
const COMMON = "5b244ae7-5ee4-504b-ad39-2515aa1167a4"; // Geranium macrorrhizum (leaf), absolute (batch 49)
const YOURS = "66d21062-e8d5-5eb9-ac83-720edbba4849"; // Bulgarian geranium absolute (batch 89), based on it
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const comps = show("v3/datos/material_components.csv");
const compHeader = comps.slice(0, comps.indexOf("\n")).split(",");
const compRows = parseCsvRecords(comps) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).find((m) => m.id === COMMON && !m.owner_id);
if (!common || common.cas !== "92347-05-2") throw new Error(`${COMMON}: no es el absoluto de zdravetz común de ${BASE}`);
if (compRows.some((r) => r.material_id === COMMON)) throw new Error("El zdravetz común ya tiene composición");

// SHRPA's raw table: one row per analysis (A1–A5) and constituent, as a fraction of the chromatogram.
const raw = parseCsvRecords(readFileSync(join(IN, "CMP-zdravetz-tzanova-2024.csv"), "utf8")) as Rec[];
const analyses = new Set(raw.map((r) => r.analysis));
if (analyses.size !== 5) throw new Error(`Se esperaban 5 análisis, hay ${analyses.size}`);
const byName = new Map<string, number[]>();
for (const r of raw) byName.set(String(r.constituent), [...(byName.get(String(r.constituent)) ?? []), Number(r.fraction)]);
const RENAMED: Record<string, string> = { Farnesol: "(2E,6E)-Farnesol" };

const delivered = parseCsvRecords(readFileSync(join(IN, "material_components.csv"), "utf8")) as Rec[];
const num = (v: Cell) => String(Number(v)); // «0.0» → «0», as the rest of the file
const added: Rec[] = delivered.map((d) => {
  const name = String(d.component_name);
  const seen = byName.get(RENAMED[name] ?? name);
  if (!seen) throw new Error(`${name}: no está en la tabla de SHRPA`);
  const lo = seen.length === analyses.size ? Math.min(...seen) : 0; // missing in an analysis: lowest is 0
  const hi = Math.max(...seen);
  if (Number(d.min) !== lo || Number(d.max) !== hi) throw new Error(`${name}: ${d.min}–${d.max} no cuadra con ${lo}–${hi}`);
  if (d.material_id !== COMMON || d.amount_kind !== "range" || d.authority !== "literature") throw new Error(`${name}: fila inesperada`);
  if (!String(d.source).includes("APPROXIMATE")) throw new Error(`${name}: la fuente no dice que es aproximada`);
  return { ...d, owner_id: null, component_id: d.component_id || null, component_cas: d.component_cas || null, value: null, min: num(d.min), max: num(d.max), source: `${d.source}; SHRPA PR #133; batch 93` };
});
if (new Set(added.map((r) => r.id)).size !== added.length || added.some((a) => compRows.some((r) => r.id === a.id))) throw new Error("Ids repetidos");
added.sort((a, b) => Number(b.max) - Number(a.max));

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), compHeader, [...compRows, ...added]);
const pct = (v: Cell) => `${(Number(v) * 100).toLocaleString("es-ES", { maximumFractionDigits: 2 })} %`;
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 93 · GC-MS aproximado de tu geranio búlgaro (zdravetz)

*Generada por \`migracion-v3/tanda-93-gcms-zdravetz.ts\` sobre lo común de \`${BASE}\`. Reescribe \`material_components.csv\` (añade ${added.length} filas). Común: se aprueba sin \`--cuenta\`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-19: «tener un GSMC aproximado de los materiales que voy a usar va a ser mejor que no tener nada en absoluto … que te diga un aproximado y te diga aproximado, o sea, que se sepa que está aproximado».

**A qué material:** al común «${common.name}» (CAS 92347-05-2). Tu «Bulgarian geranium absolute» (tanda 89, \`${YOURS.slice(0, 8)}\`) es versión suya y lo hereda.

**De dónde:** SHRPA, \`CMP-zdravetz-tzanova-2024\` (PR #133). Tzanova et al., *Bulg. Chem. Commun.* 56(D):32-37 (2024): cinco aceites esenciales de la planta, hidrodestilados, de cinco sitios de Bulgaria, por GC-MS. Cada fila es un **rango del más bajo al más alto de los cinco** (0 si un análisis no lo da). **Es aproximado:** es el aceite esencial de la especie, no el absoluto ni tu lote; no hay un GC-MS publicado de un absoluto de zdravetz. Autoridad \`literature\`: en IFRA el material sale **acotado, nunca dentro**, y para IFRA cuenta el máximo.

**Lo que más importa:** no lleva citronelol ni geraniol (el absoluto de *Pelargonium* sí). De los alérgenos de la UE solo aparecen pequeños: linalol ≤ 0,65 %, limoneno ≤ 0,78 %, farnesol ≤ 0,92 % del material puro. Tu frasco está al 10 %: lo que entra en la fórmula es la décima parte.

| Constituyente | CAS | Mín. | Máx. |
|---|---|---|---|
${added.map((a) => `| ${mdCell(String(a.component_name))} | ${a.component_cas ?? ""} | ${pct(a.min)} | ${pct(a.max)} |`).join("\n")}

Se dejan fuera 11 constituyentes que no llegan al 1 % en ningún análisis y no son alérgenos (están en la tabla de SHRPA). La comprobación: el script recalcula cada mínimo y máximo desde la tabla cruda de SHRPA y para si uno no cuadra.

**Tu frasco (no lo cambia esta tanda):** en SHRPA, \`BTL-000103\` pasa a dilución de fábrica al 10 % en etanol (0,9), y tu material toma el lote AB051/002 (PR #133, sin fusionar). Llega a tu cuenta con la exportación de SHRPA, en su tanda.
`,
  "utf8",
);
console.log(`${OUT}: +${added.length} filas`);
