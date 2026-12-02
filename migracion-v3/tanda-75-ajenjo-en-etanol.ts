/**
 * Batches 75 and 76 (2026-12-02): bottle nº 17 of 2026-10-26 («Ajenjo AE», at 10 % in ethanol) is
 * your Perfumiarz wormwood (Artemisia absinthium), not Maese Lab's mugwort. The user, 2026-12-02:
 * «en las diluciones haparecen las dos como mugwort artemisa vulgaris una en dpg y otra en etanol la
 * que es en etanol es la de wormwood oil seguro». Batch 31 (2026-10-28) had moved it to the mugwort
 * on the session's reading that the sheet's «Ajenjo AE» was the Maese Lab bottle; that reading was
 * wrong. The mugwort in DPG (2026-10-10, 0,400 g + 3,601 g of DPG, the lab's diluciones.md, nº 48)
 * is Maese Lab's, and stays.
 *
 * - Batch 75, common: the note that batch 30 left on each material (the «Ajenjo AE» is the mugwort)
 *   is replaced by the right one.
 * - Batch 76, your account: cambiar.csv puts bottle 602e3155 back on your wormwood specification
 *   (batch 8), only where it still points at the mugwort (what you changed in the app stays).
 *
 *   node migracion-v3/tanda-75-ajenjo-en-etanol.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable, asCells } from "./lib/csv.ts";

const OUT_COMMON = "migracion-v3/tandas/75-ajenjo-y-artemisa-notas";
const OUT_ACCOUNT = "migracion-v3/tandas/76-tu-frasco-de-ajenjo";
const SAID =
  "el usuario, 2026-12-02: «en las diluciones haparecen las dos como mugwort artemisa vulgaris una en dpg y otra en etanol la que es en etanol es la de wormwood oil seguro»";
const BOTTLE = "602e3155-aa52-5b98-927f-9f1bbadfab1e";
const MUGWORT_VERSION = "bdc4ce59-deae-5aa1-9a32-5d090ac9b1d4"; // batch 31, Maese Lab
const WORMWOOD_VERSION = "2de07355-4e44-52f7-bae6-19d21c951042"; // batch 8, Perfumiarz
type Rec = Record<string, Cell>;

const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const table = (text: string) => ({ header: text.slice(0, text.indexOf("\n")).split(","), rows: parseCsvRecords(text) as Rec[] });
const materials = table(show("v3/datos/materials.csv"));
const moved = table(show("migracion-v3/tandas/31-tu-artemisa-vulgaris/lab_dilutions.csv")).rows.find((d) => d.id === BOTTLE);
if (!moved || moved.material_id !== MUGWORT_VERSION) throw new Error("no está el frasco nº 17 de la tanda 31");
const before24 = table(show("migracion-v3/tandas/24-tus-altas-26-oct/lab_dilutions.csv")).rows.find((d) => d.id === BOTTLE);
if (!before24 || before24.material_id !== WORMWOOD_VERSION) throw new Error("el frasco nº 17 no era del ajenjo en la tanda 24");

// Batch 75: the notes of batch 30, set right.
const WORMWOOD = "40f89c9f-8ef5-5f92-87a9-31d9454a3194";
const MUGWORT = "dbe5c994-22b2-54d2-950a-16dd2b8811a3";
const fixes = new Map<string, [RegExp, string]>([
  [
    WORMWOOD,
    [
      /Not to be confused with mugwort \(Artemisia vulgaris\)[^\n]*\(batch 30\)\./,
      "Not to be confused with mugwort (Artemisia vulgaris), another species and another material. The bottle that the 2026-10-26 sheet calls «Ajenjo AE» (at 10 % in ethanol) is this wormwood, from Perfumiarz (batch 75; batch 30 had read it as Maese Lab's mugwort).",
    ],
  ],
  [
    MUGWORT,
    [
      /Not to be confused with wormwood \(Artemisia absinthium\)[^\n]*\(batch 30\)\./,
      "Not to be confused with wormwood (Artemisia absinthium), another species and another material. Maese Lab sells this mugwort (label: «artemisa vulgaris oil»); the «Ajenjo AE» of the 2026-10-26 sheet is the wormwood, not this one (batch 75).",
    ],
  ],
]);
let fixed = 0;
const newMaterials = materials.rows.map((m) => {
  const fix = fixes.get(String(m.id));
  if (!fix || m.owner_id) return m;
  const notes = String(m.notes ?? "");
  if (!fix[0].test(notes)) throw new Error(`${m.id}: no está la nota de la tanda 30`);
  fixed++;
  return { ...m, notes: notes.replace(fix[0], fix[1]) };
});
if (fixed !== 2) throw new Error(`se esperaban 2 notas, hay ${fixed}`);
mkdirSync(OUT_COMMON, { recursive: true });
writeTable(join(OUT_COMMON, "materials.csv"), materials.header, asCells(newMaterials));

// Batch 76: the bottle, back on your wormwood.
const note = " Devuelto el 2026-12-02 a tu ajenjo de Perfumiarz (Artemisia absinthium): el usuario lo confirma (tanda 76).";
mkdirSync(OUT_ACCOUNT, { recursive: true });
writeTable(
  join(OUT_ACCOUNT, "cambiar.csv"),
  ["table", "id", "column", "before", "after"],
  [
    { table: "lab_dilutions", id: BOTTLE, column: "material_id", before: MUGWORT_VERSION, after: WORMWOOD_VERSION },
    { table: "lab_dilutions", id: BOTTLE, column: "description", before: String(moved.description), after: `${before24.description}${note}` },
  ],
);

writeFileSync(
  join(OUT_COMMON, "informe.md"),
  `# Tanda 75 · El «Ajenjo AE» es el ajenjo: las notas, corregidas

*Generada por \`migracion-v3/tanda-75-ajenjo-en-etanol.ts\` sobre \`${BASE}\`. Escribe \`v3/datos/materials.csv\` entero.*

**Por qué:** ${SAID}. La tanda 30 dejó en el ajenjo y en la artemisa una nota que decía que el «Ajenjo AE» de la hoja del 2026-10-26 era el bote de Maese Lab (*A. vulgaris*). Era una lectura de la sesión, y era errónea.

| Material | Nota nueva |
|---|---|
| Wormwood, essential oil | ${fixes.get(WORMWOOD)![1]} |
| Mugwort (Artemisia vulgaris), essential oil | ${fixes.get(MUGWORT)![1]} |
`,
  "utf8",
);
writeFileSync(
  join(OUT_ACCOUNT, "informe.md"),
  `# Tanda 76 · Tu frasco nº 17 vuelve a tu ajenjo de Perfumiarz

*Generada por \`migracion-v3/tanda-75-ajenjo-en-etanol.ts\`. De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=76-tu-frasco-de-ajenjo\`.*

**Por qué:** ${SAID}.

- **El frasco nº 17** («Ajenjo AE», al 10 % en etanol, 1,598 g + 14,385 g, pesado el 2026-10-26; \`${BOTTLE}\`) pasa de tu artemisa de Maese Lab (tanda 31) a tu ajenjo de Perfumiarz (tanda 8), como estaba en la tanda 24. Solo si sigue apuntando a la artemisa: si lo cambiaste en la app, se queda como lo dejaste.
- **Tu artemisa en DPG** (2026-10-10, 0,400 g + 3,601 g de DPG; cuaderno del laboratorio, \`operaciones/diluciones.md\`, nº 48) es la de Maese Lab y no cambia.
`,
  "utf8",
);
console.log(`Tanda 75: ${fixed} notas. Tanda 76: el frasco ${BOTTLE} vuelve al ajenjo.`);
