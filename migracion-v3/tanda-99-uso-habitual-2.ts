/**
 * Batch 99 (2026-12-23), common: the second and last round of the usual uses. It replaces batch 98 whole: the
 * rows that batch added go, except the ones delivered again, and the ones of before it stay as they were.
 * Most urgent, filbertone: batch 98 read as pure the dose of a sheet that is of the 1 % solution.
 * The readings rejected by the audit, with their reason, are in migracion-v3/web/uso-habitual-99/held.csv.
 *
 *   node migracion-v3/tanda-99-uso-habitual-2.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { asCells, type Cell, mdCell, writeTable } from "./lib/csv.ts";
import { pct, usageRows } from "./lib/uso-habitual.ts";

/** The common data with batch 98 in, and the commit just before it. */
const BASE = process.env.BASE ?? "ffc86df";
const BEFORE_98 = "1688d78";
const OUT = "migracion-v3/tandas/99-uso-habitual-2";
const IN = "migracion-v3/web/uso-habitual-99/doses-new.csv";
type Rec = Record<string, Cell>;
const show = (commit: string, path: string) => execSync(`git show ${commit}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const text = show(BASE, "v3/datos/material_doses.csv");
const header = text.slice(0, text.indexOf("\n")).split(",");
const current = parseCsvRecords(text) as Rec[];
const before98 = new Set((parseCsvRecords(show(BEFORE_98, "v3/datos/material_doses.csv")) as Rec[]).map((r) => r.id));
const kept = current.filter((r) => before98.has(r.id));
const of98 = new Map(current.filter((r) => !before98.has(r.id)).map((r) => [r.id, r]));
const common = new Map((parseCsvRecords(show(BASE, "v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id).map((m) => [String(m.id), String(m.name)]));

const { added, leftOut } = usageRows(IN, header, kept, common);
const ids = new Set([...kept, ...added].map((r) => r.id));
if (ids.size !== kept.length + added.length) throw new Error("Hay ids repetidos");
const ranges = added.filter((r) => r.authority === "consensus");
const lost = [...of98.values()].filter((r) => r.authority === "consensus" && !ids.has(r.id));
if (lost.length) throw new Error(`Pierden su rango: ${lost.map((r) => common.get(String(r.material_id))).join(", ")}`);
const nameOf = (r: Rec) => common.get(String(r.material_id))!;
const says = (r: Rec) => `${pct(r.min)} · ${pct(r.typical)} · ${pct(r.max)}`;
const changed = ranges.filter((r) => !of98.has(r.id) || says(of98.get(r.id)!) !== says(r)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
const gone = [...of98.values()].filter((r) => !ids.has(r.id)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
const newReadings = added.filter((r) => r.authority !== "consensus" && !of98.has(r.id));

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_doses.csv"), header, [...asCells(kept), ...added]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 99 · El uso habitual, segunda ronda

*Generada por \`migracion-v3/tanda-99-uso-habitual-2.ts\` sobre lo común de \`${BASE}\`, desde \`${IN}\`. Reescribe \`material_doses.csv\` y sustituye entera a la tanda 98; las ${kept.length} filas anteriores a ella no cambian.*

**Qué:** ${changed.length} rangos cambian de los ${ranges.length}; ${newReadings.length} lecturas nuevas y ${gone.length} que se quitan. ${ranges.filter((r) => String(r.notes).startsWith("ESTIMATE")).length} rangos son estimados («≈») y ${ranges.filter((r) => String(r.notes).includes("confidence: low")).length}, de confianza baja.

## Los rangos que cambian (mínimo · típico · máximo)

| Material | Ahora | Con esta tanda | Por qué |
|---|---|---|---|
${changed.map((r) => `| ${mdCell(nameOf(r))} | ${of98.has(r.id) ? says(of98.get(r.id)!) : "—"} | ${says(r)} | ${mdCell(String(r.notes))} |`).join("\n")}

## Lecturas de la 98 que se quitan

| Material | Mínimo · típico · máximo | Fuente |
|---|---|---|
${gone.map((r) => `| ${mdCell(nameOf(r))} | ${says(r)} | ${mdCell(String(r.source))} |`).join("\n")}

## Lo que no entra (${leftOut.length})

| Material | Mínimo · típico · máximo | Fuente | Por qué |
|---|---|---|---|
${leftOut.join("\n")}
`,
  "utf8",
);
console.log(`${OUT}: ${kept.length} + ${added.length} (${ranges.length} rangos, ${changed.length} cambian), ${newReadings.length} lecturas nuevas, ${gone.length} quitadas, ${leftOut.length} fuera`);
