/**
 * Batch 91: your abbreviations from the v1 glossary for the common molecules that had none
 * (seguimiento-datasets §3.1, task C). The user, 2026-12-18, in the question: «Las 124 moléculas».
 *
 * A common molecule without an abbreviation takes the glossary's code (datos/glosario/materiales.csv) when
 * its CAS (the glossary's `cas` or `otros_cas`) leads to a single code and that code is the user's
 * (`codigo_origen` = usuario). Naturals are left out: their CAS is only a candidate. A code already used by
 * another common, or proposed twice, stops the batch.
 *
 *   node migracion-v3/tanda-91-tus-abreviaturas-moleculas.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable, asCells, mdCell } from "./lib/csv.ts";

const TANDA = "91";
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const OUT = "migracion-v3/tandas/91-tus-abreviaturas-moleculas";
const GLOSSARY = "datos/glosario/materiales.csv";
type Rec = Record<string, Cell>;

const text = execSync(`git show ${BASE}:v3/datos/materials.csv`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const header = text.slice(0, text.indexOf("\n")).split(",");
const rows = parseCsvRecords(text) as Rec[];
const byId = new Map(rows.map((r) => [String(r.id), { ...r }]));
const common = rows.filter((r) => !r.owner_id);
const used = new Set(common.map((r) => String(r.abbreviation ?? "")).filter(Boolean));

const glossary = parseCsvRecords(readFileSync(GLOSSARY, "utf8")) as Record<string, string>[];
const byCas = new Map<string, Record<string, string>[]>();
for (const g of glossary) {
  for (const cas of [g.cas, ...(g.otros_cas ?? "").split("|")].map((c) => (c ?? "").trim()).filter(Boolean)) {
    byCas.set(cas, [...(byCas.get(cas) ?? []), g]);
  }
}

const lines: string[] = [];
const taken = new Map<string, string>();
for (const r of common) {
  const cas = String(r.cas ?? "").trim();
  if (r.kind !== "molecule" || r.abbreviation || !cas) continue;
  const hits = byCas.get(cas) ?? [];
  const codes = [...new Set(hits.map((g) => `${g.codigo}\u0000${g.codigo_origen}`))];
  if (codes.length !== 1) continue;
  const [code, origin] = codes[0].split("\u0000");
  if (origin !== "usuario" || !code) continue;
  if (used.has(code)) throw new Error(`${r.name}: el código ${code} ya lo usa otro común`);
  if (taken.has(code)) throw new Error(`${r.name}: el código ${code} sale también para ${taken.get(code)}`);
  taken.set(code, String(r.name));
  const m = byId.get(String(r.id))!;
  m.abbreviation = code;
  m.abbreviation_origin = "user";
  const g = hits[0];
  m.sources = `${m.sources ? `${m.sources} · ` : ""}Abbreviation: your v1 glossary (${GLOSSARY}, ${g.id}, CAS ${cas}), batch ${TANDA}`;
  lines.push(`| ${mdCell(String(r.name))} | ${cas} | ${mdCell(code)} | ${mdCell(g.nombre ?? "")} |`);
}

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "materials.csv"), header, asCells(rows.map((r) => byId.get(String(r.id))!)));
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda ${TANDA} · Tus abreviaturas, en las moléculas comunes que no tenían

*Generada por \`migracion-v3/tanda-91-tus-abreviaturas-moleculas.ts\` sobre lo común de \`${BASE}\`, desde \`${GLOSSARY}\`. Escribe \`v3/datos/materials.csv\` entero: solo cambian \`abbreviation\`, \`abbreviation_origin\` y \`sources\`.*

**Por qué:** \`docs-v3/tareas/2026-12-10-seguimiento-datasets.md\` §3.1 (tarea C). El usuario, 2026-12-18, en la pregunta: «Las 124 moléculas».

**Regla:** molécula común sin abreviatura cuyo CAS lleva a un solo código del glosario de la v1, y ese código es tuyo (\`codigo_origen\` usuario). Los naturales no entran: su CAS es solo candidato. Ningún código repetido ni ya usado.

**Resultado:** ${lines.length} abreviaturas. Comunes con abreviatura: ${used.size} → ${used.size + lines.length} de ${common.length}.

| Material | CAS | Abreviatura | En el glosario |
|---|---|---|---|
${lines.join("\n")}
`,
  "utf8",
);
console.log(`Tanda ${TANDA}: ${lines.length} abreviaturas.`);
