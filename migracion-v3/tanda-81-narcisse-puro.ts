/**
 * Batch 81 (2026-12-03): into YOUR ACCOUNT, never into the common data. Your Narcisse Oxyacetate came
 * pure, not at 1 %: the user, 2026-12-03, looking at the bottle: «el narciso oxiacetate en el frasco
 * que me viene aquí pone 5 mililitros neat, o sea que viene puro. Y en cambio es el otro, que es el
 * vinyl sulfurol, que pone 5 mililitros, 1% de PG». The lab's correction of 2026-10-22 («el de
 * fábrica es al 1 %») mixed the two up, and batch 25 took it: a factory bottle «al 1 %» and bottle
 * nº 67 at 0.1 % instead of the 10 % of its header (0.400 g of pure in 4.000 g, perfumeria-lab,
 * operaciones/diluciones.md:1759).
 *
 * Cell by cell (cambiar.csv), only where the cell still says what batch 25 wrote: what you changed in
 * the app since stays as you left it.
 * - The factory bottle: pure (100 %) and archived; «As I have it» is then the material itself.
 * - Bottle nº 67: 10 % in DPG (90 %), as its header and its nominal weights say.
 * - The factory Vinyl Sulfurol: its solvent is PG, as its bottle says (batch 25 had «DPG/IPM» from
 *   the shop's list).
 *
 *   node migracion-v3/tanda-81-narcisse-puro.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";

const OUT = "migracion-v3/tandas/81-narcisse-puro";
const FROM = "migracion-v3/tandas/25-frascos-pendientes";
const SAID =
  "el usuario, 2026-12-03, con el bote delante: «el narciso oxiacetate en el frasco que me viene aquí pone 5 mililitros neat, o sea que viene puro. Y en cambio es el otro, que es el vinyl sulfurol, que pone 5 mililitros, 1% de PG»";

const FACTORY = "cef549da-7a57-5b08-a2b9-fdcd6287ac0f"; // Narcisse Oxyacetate, «de fábrica, al 1 %»
const N67 = "a1efb817-bdfe-53b5-8731-926ae5ea3998"; // nº 67, «al 0,1 %»
const N67_DPG = "d278959d-cdbb-5ce5-9b4e-d9d8b8284d44"; // its DPG, 0.999
const VINYL_FACTORY = "01119a8c-8026-5286-b8eb-842f8d9d9ec0"; // Vinyl Sulfurol, «de fábrica, al 1 %», «DPG/IPM»

const bottles = new Map(parseCsvRecords(readFileSync(join(FROM, "lab_dilutions.csv"), "utf8")).map((r) => [r.id, r]));
const diluents = new Map(parseCsvRecords(readFileSync(join(FROM, "lab_dilution_diluents.csv"), "utf8")).map((r) => [r.id, r]));
const changes: Record<string, Cell>[] = [];
const change = (table: string, rows: Map<string, Record<string, string>>, id: string, column: string, after: string) => {
  const row = rows.get(id);
  if (!row) throw new Error(`${table} ${id}: no está en la tanda 25`);
  changes.push({ table, id, column, before: row[column] ?? "", after });
};

change("lab_dilutions", bottles, FACTORY, "fraction", "1");
change("lab_dilutions", bottles, FACTORY, "label", "de fábrica, puro");
change("lab_dilutions", bottles, FACTORY, "description", `Puro: «5 ml neat» en el bote (${SAID}). La tanda 25 lo daba al 1 % por la corrección del laboratorio del 2026-10-22, que lo confundió con el Vinyl Sulfurol. Archivado: puro es el material tal cual.`);
change("lab_dilutions", bottles, FACTORY, "archived_at", "2026-12-03T12:00:00+01:00");
change("lab_dilutions", bottles, N67, "fraction", "0.1");
change("lab_dilutions", bottles, N67, "label", "al 10 %");
change(
  "lab_dilutions",
  bottles,
  N67,
  "description",
  `Laboratorio, operaciones/diluciones.md:1759 (commit 7c7fe20) · 0,400 g de Narcisse Oxyacetate puro + 3,600 g de DPG = 4,000 g: al 10 %, como su cabecera · pesos nominales: el laboratorio no tiene los reales · la corrección del 2026-10-22 (a 0,100 %) suponía el de fábrica al 1 %, y es puro (tanda 81: ${SAID}).`,
);
change("lab_dilution_diluents", diluents, N67_DPG, "fraction", "0.9");
change("lab_dilutions", bottles, VINYL_FACTORY, "solvent", "PG");

writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
const show = (t: Cell) => (String(t ?? "") === "" ? "(vacío)" : `«${String(t).length > 60 ? String(t).slice(0, 60) + "…" : t}»`);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 81 · Tu Narcisse Oxyacetate es puro: el de fábrica y el frasco nº 67

*Generada por \`migracion-v3/tanda-81-narcisse-puro.ts\` (2026-12-03). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-pendientes.ts\` o con \`cargar-laboratorio.ts <correo> --nube --tanda=81-narcisse-puro\`. Sin aprobar.*

**Por qué:** ${SAID}. La corrección del laboratorio del 2026-10-22 («el de fábrica es al 1 %») confundió los dos, y la tanda 25 la tomó: un frasco de fábrica «al 1 %» y tu frasco nº 67 al 0,1 % en vez del 10 % de su cabecera.

**Qué cambia**, celda a celda y solo donde aún dice lo que escribió la tanda 25 (lo que hayas cambiado tú en la app se queda):

| Tabla | Fila | Columna | Antes | Después |
|---|---|---|---|---|
${changes.map((c) => `| ${c.table} | ${c.id === FACTORY ? "Narcisse, de fábrica" : c.id === N67 ? "Narcisse, nº 67" : c.id === N67_DPG ? "nº 67, su DPG" : "Vinyl Sulfurol, de fábrica"} | ${c.column} | ${show(c.before)} | ${show(c.after)} |`).join("\n")}

- **Nº 67:** 0,400 g de puro en 4,000 g (pesos nominales del laboratorio: no hay reales), así que el **10 %**. Tu duda con la etiqueta («un 1 y luego un 0 tachado») se resuelve por los pesos: si fue así, es el 10 %.
- **El de fábrica:** queda puro y archivado. Al diluir desde él, la app ya parte del material tal cual.
- **Vinyl Sulfurol:** el de fábrica sigue al 1 %; su disolvente pasa de «DPG/IPM» (la lista de la tienda) a **PG**, lo que dice tu bote. La app no tiene el PG como diluyente: queda escrito, como antes.
- **Tus fórmulas:** las que usaron el nº 67 como 0,1 % no cambian solas. Dijiste que esa la corriges tú.
- **El laboratorio** (\`materias-primas/narcisse-oxyacetate.md\` y el registro nº 67) sigue diciendo 1 % y 0,1 %: se corrige allí, no desde aquí.
`,
  "utf8",
);
console.log(`Tanda 81: ${changes.length} cambios. ${OUT}/informe.md`);
