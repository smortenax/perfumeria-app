/**
 * Batch 103 (2026-12-25), common: the CAS number of 24 constituents that had only a name. A component without a
 * CAS keeps its whole material open in the IFRA panel (nothing can be looked up of it), and these are ordinary
 * molecules. No figure changes: only component_cas, and the source of the number added at the end of `source`.
 *
 * The user, 2026-12-25, on the card «¿Qué cargo para cerrar los materiales sin IFRA?»: «B: documentos, CAS y dos
 * specs» (docs-v3/tareas/2026-12-24-materiales-sin-ifra.md, option B).
 *
 * Every number was read in the NIST Chemistry WebBook on 2026-12-25 by the constituent's own name, or in IFRA's
 * transparency list (datos/ifra/transparencia-2025/), which this script reads again. PubChem was answering «busy».
 * Three of the zdravetz stay without a number: none was found for them, and none is made up.
 *
 *   node migracion-v3/tanda-103-cas-de-constituyentes.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, mdCell, writeTable } from "./lib/csv.ts";

const BASE = process.env.BASE ?? "801d99e";
const OUT = "migracion-v3/tandas/103-cas-de-constituyentes";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const NIST = "NIST";
const IFRA = "IFRA";
/** material, constituent as the row names it, CAS, where it was read, what it says there (and a note, if it is not one molecule). */
const NUMBERS: ReadonlyArray<readonly [string, string, string, string, string, string?]> = [
  ["Patchouli", "alpha-patchoulene", "560-32-7", NIST, "α-Patchoulene"],
  ["Patchouli", "alpha-guaiene", "3691-12-1", NIST, "α-Guaiene"],
  ["Patchouli", "patchoulol", "5986-55-0", NIST, "Patchouli alcohol"],
  ["Patchouli", "seychellene", "20085-93-2", NIST, "Seychellene"],
  ["Patchouli", "alpha-bulnesene", "3691-11-0", NIST, "α-Bulnesene"],
  ["Patchouli", "pinenes", "1330-16-1", NIST, "pinane, didehydro derivative", "NIST gives it for «Pinene», no isomer said: the row is the sum of the pinenes"],
  ["Galbanum, essential oil", "PINENE – III/371", "1330-16-1", NIST, "pinane, didehydro derivative", "NIST gives it for «Pinene», no isomer said: the row is the sum of the pinenes"],
  ["Tobacco absolute", "Phytyl acetate", "10236-16-5", IFRA, "Phytyl acetate"],
  ["Osmanthus fragrans (flower), absolute", "Linoleic acid", "60-33-3", NIST, "Linoleic acid"],
  ["Osmanthus fragrans (flower), absolute", "Ionone (unknown structure)", "8013-90-9", IFRA, "Ionone (mixed isomers)", "the number of ionone with no isomer said, as the source does not say which"],
  ["Geranium macrorrhizum (leaf), absolute", "5-epi-7-epi-α-Eudesmol", "446050-56-2", NIST, "α-epi-7-epi-5-Eudesmol"],
  ["Geranium macrorrhizum (leaf), absolute", "Germacrene B", "15423-57-1", NIST, "Germacrene B"],
  ["Geranium macrorrhizum (leaf), absolute", "ar-Curcumene", "644-30-4", NIST, "Ar-Curcumene"],
  ["Geranium macrorrhizum (leaf), absolute", "10-epi-γ-Eudesmol", "15051-81-7", NIST, "10-epi-γ-Eudesmol"],
  ["Geranium macrorrhizum (leaf), absolute", "γ-Eudesmol", "1209-71-8", NIST, "γ-Eudesmol"],
  ["Geranium macrorrhizum (leaf), absolute", "Germacrene A", "28387-44-2", NIST, "Germacrene A"],
  ["Geranium macrorrhizum (leaf), absolute", "2,3-Dimethylbenzofuran", "3782-00-1", IFRA, "2,3-Dimethylbenzofuran"],
  ["Geranium macrorrhizum (leaf), absolute", "cis-β-Elemenone", "32663-57-3", NIST, "cis-β-Elemenone"],
  ["Geranium macrorrhizum (leaf), absolute", "β-Eudesmol", "473-15-4", NIST, "β-Eudesmol"],
  ["Geranium macrorrhizum (leaf), absolute", "γ-Curcumene", "28976-68-3", NIST, "γ-Curcumene"],
  ["Geranium macrorrhizum (leaf), absolute", "Viridiflorol", "552-02-3", NIST, "Viridiflorol"],
  ["Geranium macrorrhizum (leaf), absolute", "α-Eudesmol", "473-16-5", NIST, "α-Eudesmol"],
  ["Geranium macrorrhizum (leaf), absolute", "Germacrene D-4-ol", "198991-79-6", NIST, "Germacrene D-4-ol"],
  ["Geranium macrorrhizum (leaf), absolute", "trans-Carveyl acetate", "1134-95-8", NIST, "trans-Carveyl acetate"],
];

/** The check digit of a CAS number: a typo does not get through. */
const validCas = (cas: string): boolean => {
  const digits = cas.replace(/-/g, "");
  const sum = [...digits.slice(0, -1)].reverse().reduce((s, d, i) => s + Number(d) * (i + 1), 0);
  return /^\d{2,7}-\d{2}-\d$/.test(cas) && sum % 10 === Number(digits.at(-1));
};

const comps = show("v3/datos/material_components.csv");
const header = comps.slice(0, comps.indexOf("\n")).split(",");
const rows = parseCsvRecords(comps) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id);
const transparency = readFileSync("datos/ifra/transparencia-2025/transparency-list.csv", "utf8");
const sourceOf = (where: string, cas: string, name: string) =>
  where === NIST
    ? `NIST Chemistry WebBook, https://webbook.nist.gov/cgi/cbook.cgi?ID=C${cas.replace(/-/g, "")}, read 2026-12-25: «${name}»`
    : `IFRA transparency list 2025: «${name}»`;

const report: string[] = [];
const touched = new Set<string>();
for (const [material, name, cas, where, said, note] of NUMBERS) {
  if (!validCas(cas)) throw new Error(`${name}: ${cas} no es un CAS válido`);
  if (where === IFRA && !transparency.split(/\r?\n/).some((l) => l.startsWith(`${cas},`) && l.includes(said))) throw new Error(`${name}: ${cas} no está en la lista de IFRA`);
  const mats = common.filter((m) => m.name === material);
  if (mats.length !== 1) throw new Error(`${material}: ${mats.length} materiales comunes con ese nombre`);
  const mine = rows.filter((r) => r.material_id === mats[0].id);
  const row = mine.filter((r) => r.component_name === name && !r.component_cas && !r.component_id);
  if (row.length !== 1) throw new Error(`${material} · ${name}: ${row.length} filas sin CAS`);
  if (mine.some((r) => r.component_cas === cas)) throw new Error(`${material}: ya lleva una fila con ${cas}`);
  row[0].component_cas = cas;
  row[0].source = `${row[0].source}; CAS ${cas} from ${sourceOf(where, cas, said)}${note ? ` (${note})` : ""}; batch 103`;
  touched.add(String(mats[0].id));
  report.push(`| ${mdCell(material)} | ${mdCell(name)} | ${cas} | ${where === NIST ? `[NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C${cas.replace(/-/g, "")})` : "Lista de transparencia de IFRA"} |`);
}
const left = rows.filter((r) => touched.has(String(r.material_id)) && !r.component_cas && !r.component_id && String(r.source).includes("batch 93")).map((r) => String(r.component_name));

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), header, rows.map((r) => Object.fromEntries(header.map((h) => [h, r[h] === "" ? null : r[h]])) as Rec));
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 103 · El CAS de ${NUMBERS.length} constituyentes que solo tenían nombre

*Generada por \`migracion-v3/tanda-103-cas-de-constituyentes.ts\` sobre lo común de \`${BASE}\`. Reescribe \`material_components.csv\`: cambia ${NUMBERS.length} filas, no añade ni quita ninguna. Común: se aprueba sin \`--cuenta\`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué cargo para cerrar los materiales sin IFRA?»: «B: documentos, CAS y dos specs».

**Qué cambia:** solo el CAS y su fuente. **Ninguna cantidad cambia.** Un constituyente con nombre y sin CAS deja abierto todo su material en el panel de IFRA.

| Material común | Constituyente | CAS | Fuente |
|---|---|---|---|
${report.join("\n")}

**Para mirar antes de aprobar:**

- **Pinenos del pachulí y del gálbano:** la fila es la suma de los pinenos. Va con el CAS del pineno sin isómero (1330-16-1). El alfa y el beta del gálbano ya tienen su fila aparte, y no cambian.
- **Ionona del osmanto:** su fuente no dice cuál es. Va con el CAS de la ionona sin isómero.
- **El geranio búlgaro sigue abierto:** no encontré CAS para ${left.map((n) => `«${n}»`).join(", ")}. Se quedan con su nombre.
- **PubChem no respondía** («server busy», 24 y 25 de diciembre): los números salen del NIST y de IFRA.
`,
  "utf8",
);
console.log(`${OUT}: ${NUMBERS.length} CAS; sin CAS en el geranio: ${left.join(", ")}`);
