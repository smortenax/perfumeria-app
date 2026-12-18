/**
 * Batch 90: what was left of the families of the common materials (seguimiento-datasets §3.1).
 * Three changes, each decided by the user on 2026-12-18, one question at a time:
 *  1. 27 commons without a family get one, from migracion-v3/web/datasets/sin-familia-propuesta.csv
 *     (sin_familia.py: the master sheet and the material's own descriptors, with the rules of batch 71).
 *     The user: «Las 27, Cuir a animal»: Cuir 17500 goes to animal instead of the rule's ozonic.
 *  2. The solvents lose their family. The user: «Sin familia».
 *  3. Four of the eight families where the master sheet and the app disagree go to the sheet's.
 *     The user: «Mixto»: tea tree green, melissa citrus, opopanax gourmand, winter savory green.
 * Changes only `family` and notes why in `sources`.
 *
 *   node migracion-v3/tanda-90-familias-sin-familia.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable, asCells, mdCell } from "./lib/csv.ts";

const TANDA = "90";
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const OUT = "migracion-v3/tandas/90-familias-sin-familia";
const SOURCE = "migracion-v3/web/datasets/sin-familia-propuesta.csv";
const FAMILIES = new Set(["citrus", "green", "ozonic", "floral", "fruity", "spicy", "woody", "animal", "transformed", "gourmand"]);
const ASKED = "el usuario, 2026-12-18, en la pregunta";
type Rec = Record<string, Cell>;

// 1b. The user's exception to the rule
const OVERRIDE: Record<string, { family: string; why: string }> = {
  "b41c38bf-2ab7-5e93-b2f5-2814d49bbb57": { family: "animal", why: `${ASKED}: «Las 27, Cuir a animal» (la regla daba ozonic por «soapy»; es una base de cuero)` },
};
// 3. The master sheet wins in these four (maestra/informe.md, «Disputas»)
const DISPUTES: Record<string, { from: string; to: string }> = {
  "f303cd6f-9e12-585b-b105-8e4a26385d29": { from: "spicy", to: "green" }, // Tea tree
  "1d9073a2-fcaa-5a64-a4d4-ad2650250d82": { from: "green", to: "citrus" }, // Melissa
  "f508019d-d671-5b65-8cd0-45df69026eae": { from: "spicy", to: "gourmand" }, // Opopanax
  "1663de2f-aba6-52d3-b28c-d92ce1288f26": { from: "spicy", to: "green" }, // Winter savory
};

const text = execSync(`git show ${BASE}:v3/datos/materials.csv`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const header = text.slice(0, text.indexOf("\n")).split(",");
const rows = parseCsvRecords(text) as Rec[];
const byId = new Map(rows.map((r) => [String(r.id), { ...r }]));

const lines: string[] = [];
const moves = new Map<string, number>();
const change = (id: string, to: string, why: string, votes: string) => {
  const m = byId.get(id);
  if (!m || m.owner_id) throw new Error(`${id}: no es un común`);
  if (to && !FAMILIES.has(to)) throw new Error(`${m.name}: familia desconocida «${to}»`);
  const from = String(m.family ?? "");
  if (from === to) throw new Error(`${m.name}: ya es ${to || "sin familia"}`);
  m.family = to;
  m.sources = `${m.sources ? `${m.sources} · ` : ""}family: batch ${TANDA}: ${why}`;
  const key = `${from || "(vacía)"} → ${to || "(vacía)"}`;
  moves.set(key, (moves.get(key) ?? 0) + 1);
  lines.push(`| ${mdCell(String(m.name))} | ${from || "—"} | ${to || "—"} | ${mdCell(why)} | ${mdCell(votes)} |`);
};

// 1. The commons without a family
const proposal = (parseCsvRecords(readFileSync(SOURCE, "utf8")) as Record<string, string>[]).filter((p) => p.propuesta);
for (const p of proposal) {
  const m = byId.get(p.id);
  if (m && String(m.family ?? "") !== "") throw new Error(`${p.nombre}: en ${BASE} ya tiene familia (${m.family})`);
  const o = OVERRIDE[p.id];
  change(p.id, o?.family ?? p.propuesta, o?.why ?? `own descriptors (V3-120 rules, ${ASKED}: «Las 27»): ${p.como}`, p.votos);
}
// 2. The solvents
for (const m of rows.filter((r) => !r.owner_id && String(r.solvent) === "true" && r.family)) {
  change(String(m.id), "", `a solvent has no family (${ASKED}: «Sin familia»)`, "");
}
// 3. The disputes
for (const [id, d] of Object.entries(DISPUTES)) {
  const m = byId.get(id)!;
  if (String(m.family) !== d.from) throw new Error(`${m.name}: en ${BASE} es ${m.family}, no ${d.from}`);
  change(id, d.to, `the master sheet's family (${ASKED}: «Mixto»)`, "");
}

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "materials.csv"), header, asCells(rows.map((r) => byId.get(String(r.id))!)));
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda ${TANDA} · Lo que quedaba de las familias de lo común

*Generada por \`migracion-v3/tanda-90-familias-sin-familia.ts\` sobre lo común de \`${BASE}\`, desde \`${SOURCE}\` (\`migracion-v3/web/datasets/sin_familia.py\`). Escribe \`v3/datos/materials.csv\` entero: solo cambia \`family\` (y lo anota en \`sources\`).*

**Por qué:** \`docs-v3/tareas/2026-12-10-seguimiento-datasets.md\` §3.1. Decidido por el usuario el 2026-12-18, de una en una:
- **Los comunes sin familia:** de 120, 27 tienen propuesta (2 de la hoja maestra, 25 de sus propios descriptores pasados por \`term-map-propuesta.csv\` con las reglas de la 71; en texto libre no votan los adjetivos de intensidad o color, propuesta de la sesión). El usuario: «Las 27, Cuir a animal». Los otros 93 siguen sin datos.
- **Los disolventes, sin familia.** El usuario: «Sin familia».
- **Las 8 disputas con la hoja maestra.** El usuario: «Mixto»: cuatro a la familia de la hoja; neroli, estragón, angélica y ámbar gris se quedan como en la app.
- **Los almizcles limpios** se quedan en floral, ya no provisional (el usuario: «Floral, ya definitivo»): no cambia ningún dato.

**Resultado:** ${lines.length} materiales: ${[...moves].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join("; ")}.

| Material | Hoy | Pasa a | Por qué | Votos |
|---|---|---|---|---|
${lines.join("\n")}
`,
  "utf8",
);
console.log(`Tanda ${TANDA}: ${lines.length} familias.`);
