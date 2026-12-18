/**
 * Batch 92: the new abbreviation system for every common material (V3-132; docs-v3/tareas/2026-12-18-abreviaturas.md).
 * The user, 2026-12-18, in the question: «Sí, la tanda 92».
 *
 * Takes `migracion-v3/abreviaturas/propuesta-comunes.csv` (made by abreviaturas.py, reviewed with the user one
 * decision at a time) and writes its `propuesta` as `abbreviation`. The proposal must match the base: same commons,
 * and its `hoy` equal to today's abbreviation; otherwise it stops (regenerate the proposal first). Codes must be unique
 * ignoring case and the middle dot. Origin: `user` for the ones fixed by hand in the review, `generated` for the rest.
 *
 *   node migracion-v3/tanda-92-abreviaturas-sistema.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable, asCells, mdCell } from "./lib/csv.ts";

const TANDA = "92";
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const OUT = "migracion-v3/tandas/92-abreviaturas-sistema";
const PROPOSAL = "migracion-v3/abreviaturas/propuesta-comunes.csv";
type Rec = Record<string, Cell>;

const text = execSync(`git show ${BASE}:v3/datos/materials.csv`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const header = text.slice(0, text.indexOf("\n")).split(",");
const rows = parseCsvRecords(text) as Rec[];
const byId = new Map(rows.map((r) => [String(r.id), { ...r }]));
const common = rows.filter((r) => !r.owner_id);
const proposal = parseCsvRecords(readFileSync(PROPOSAL, "utf8")) as Record<string, string>[];

if (proposal.length !== common.length) throw new Error(`la propuesta tiene ${proposal.length} filas y lo común ${common.length}`);
const norm = (c: string) => c.replace(/·/g, "").toLowerCase();
const seen = new Map<string, string>();
const counts = new Map<string, number>();
const lines: string[] = [];
let changed = 0;
for (const p of proposal) {
  const m = byId.get(p.id);
  if (!m || m.owner_id) throw new Error(`${p.nombre}: no es un común de la base`);
  const today = String(m.abbreviation ?? "");
  if (today !== (p.hoy ?? "")) throw new Error(`${p.nombre}: hoy es «${today}», la propuesta dice «${p.hoy}»; regenera la propuesta`);
  const code = (p.propuesta ?? "").trim();
  if (!code) throw new Error(`${p.nombre}: sin propuesta`);
  if (seen.has(norm(code))) throw new Error(`${p.nombre}: ${code} choca con ${seen.get(norm(code))}`);
  seen.set(norm(code), p.nombre);
  counts.set(p.regla, (counts.get(p.regla) ?? 0) + 1);
  const origin = p.regla === "a mano" ? "user" : "generated";
  if (code === today && m.abbreviation_origin === origin) continue;
  changed++;
  m.abbreviation = code;
  m.abbreviation_origin = origin;
  m.sources = `${m.sources ? `${m.sources} · ` : ""}Abbreviation: system V3-132 (${p.regla}), batch ${TANDA}`;
  lines.push(`| ${mdCell(p.nombre)} | ${mdCell(p.tipo)} | ${mdCell(today || "—")} | ${mdCell(code)} | ${mdCell(p.regla)} | ${mdCell(p.motivo)} |`);
}

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "materials.csv"), header, asCells(rows.map((r) => byId.get(String(r.id))!)));
const rules = [...counts].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · ");
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda ${TANDA} · El sistema nuevo de abreviaturas, en todo lo común

*Generada por \`migracion-v3/tanda-92-abreviaturas-sistema.ts\` sobre lo común de \`${BASE}\`, desde \`${PROPOSAL}\` (de \`migracion-v3/abreviaturas/abreviaturas.py\`). Escribe \`v3/datos/materials.csv\` entero: solo cambian \`abbreviation\`, \`abbreviation_origin\` y \`sources\`.*

**Por qué:** V3-132 y \`docs-v3/tareas/2026-12-18-abreviaturas.md\` (reglas R1–R10, D1–D9, N1–N3, y los casos revisados). El usuario, 2026-12-18: «Sí, la tanda 92».

**Regla:** cada común toma la abreviatura de la propuesta, revisada contigo decisión a decisión. Origen \`user\` las fijadas a mano en la revisión; \`generated\`, el resto. Únicas sin distinguir mayúsculas ni el punto medio.

**Resultado:** ${changed} cambios en ${common.length} comunes. Por regla: ${rules}.

| Material | Tipo | Hoy | Nueva | Regla | Por qué |
|---|---|---|---|---|---|
${lines.join("\n")}
`,
  "utf8",
);
console.log(`Tanda ${TANDA}: ${changed} cambios en ${common.length} comunes.`);
