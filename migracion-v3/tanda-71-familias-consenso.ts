/**
 * Batch 71: the family of the common materials from the consensus of the datasets and the app
 * (V3-116 to V3-120). The user, 2026-12-01, on the proposal (72 changes): «apruebo».
 *
 * Reads migracion-v3/web/datasets/familias-propuesta.csv (propuesta_familias.py, read-only, deterministic).
 * Changes only `family` where the proposal differs, and notes why in `sources`.
 *
 *   node migracion-v3/tanda-71-familias-consenso.ts
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable, asCells, mdCell } from "./lib/csv.ts";

const TANDA = "71";
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const OUT = "migracion-v3/tandas/71-familias-consenso";
const SOURCE = "migracion-v3/web/datasets/familias-propuesta.csv";
const FAMILIES = new Set(["citrus", "green", "ozonic", "floral", "fruity", "spicy", "woody", "animal", "transformed", "gourmand"]);
type Rec = Record<string, Cell>;

const text = execSync(`git show ${BASE}:v3/datos/materials.csv`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const header = text.slice(0, text.indexOf("\n")).split(",");
const rows = parseCsvRecords(text) as Rec[];
const byId = new Map(rows.map((r) => [String(r.id), { ...r }]));
const proposal = (parseCsvRecords(readFileSync(SOURCE, "utf8")) as Record<string, string>[]).filter((p) => p.cambia === "si");

const lines: string[] = [];
const moves = new Map<string, number>();
for (const p of proposal) {
  const m = byId.get(p.id);
  if (!m || m.owner_id) throw new Error(`${p.nombre}: no es un común`);
  if (String(m.family ?? "") !== p.familia_hoy) throw new Error(`${p.nombre}: la familia de ${BASE} (${m.family}) no es la de la propuesta (${p.familia_hoy})`);
  if (!FAMILIES.has(p.familia_propuesta)) throw new Error(`${p.nombre}: familia desconocida «${p.familia_propuesta}»`);
  m.family = p.familia_propuesta;
  m.sources = `${m.sources ? `${m.sources} · ` : ""}family: consensus of the datasets and the app (V3-120), batch ${TANDA}: ${p.motivo}`;
  const key = `${p.familia_hoy || "(vacía)"} → ${p.familia_propuesta}`;
  moves.set(key, (moves.get(key) ?? 0) + 1);
  lines.push(`| ${mdCell(p.nombre)} | ${p.familia_hoy || "—"} | ${p.familia_propuesta} | ${mdCell(p.motivo)} | ${mdCell(p.votos)} |`);
}

writeTable(join(OUT, "materials.csv"), header, asCells(rows.map((r) => byId.get(String(r.id))!)));
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda ${TANDA} · La familia de lo común, por consenso de los datasets y la app

*Generada por \`migracion-v3/tanda-71-familias-consenso.ts\` sobre lo común de \`${BASE}\`, desde \`${SOURCE}\`. Escribe \`v3/datos/materials.csv\` entero: solo cambia \`family\` (y lo anota en \`sources\`).*

**Por qué:** V3-116 a V3-120 y \`docs-v3/tareas/2026-12-01-datasets.md\`. El usuario aprobó la propuesta el 2026-12-01: «apruebo».

**Reglas, por orden:** excepciones del usuario por material (para-cresol → animal, indol → floral, los almizcles limpios → floral); transformed por la regla de estructura (V3-118); con una sola fuente o ninguna, se queda la de la app; si no, votos de los datasets (filtro «lo que es / lo que huele», Amber no vota) más la familia de la app, y en empate la palabra principal de cada fuente.

**Resultado:** ${proposal.length} materiales: ${[...moves].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join("; ")}.

| Material | Hoy | Pasa a | Por qué | Votos |
|---|---|---|---|---|
${lines.join("\n")}
`,
  "utf8",
);
console.log(`Tanda ${TANDA}: ${proposal.length} familias.`);
