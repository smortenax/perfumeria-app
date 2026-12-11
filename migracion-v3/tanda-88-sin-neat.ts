/**
 * Batch 88 (2026-12-11): into YOUR ACCOUNT, never into the common data. The materials you only have
 * diluted, without «neat».
 *
 * The user, 2026-12-11: «voy a hacer una revisión rápida de la parte NIT de los materiales que no tengo su
 * formato NIT … la heliotropina, luminide, machaquetone … Isamber K … de ahí se puede extraer cuál es la
 * versión más pura que tengo … con que ponga, yo qué sé, 25% DPG y 50% IPM, ya está».
 *
 * Your list (frascos-diluciones.csv, batch 86) against your account read again with its diluents
 * (leer-frascos.ts --salida=…/88-sin-neat/cuenta): of its 45 factory bottles that came diluted, 37 are in
 * the app as factory bottles with their diluent, so the app (PR of this batch) offers them and no «neat».
 * One is in the app as a bottle of yours, and that is what this batch changes:
 *   - Allyl Amyl Glycolate: your list's BTL-000028 «factory bottle», 10 % in DPG, is in the app as
 *     «al 10 %» («10 % en DPG — frasco del kit»). It becomes «de fábrica, al 10 %». Its 1 % (2026-09-23,
 *     «hecha desde el frasco del kit al 10 %») hangs from it.
 * Six came diluted and the app does not know in what (your list does not say either): they stay as they
 * are, listed in the report for you to say the diluent. Each cell changes only where it still says what
 * it says now; the account's CSVs are checked first.
 *
 *   node migracion-v3/tanda-88-sin-neat.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";

const OUT = "migracion-v3/tandas/88-sin-neat";
type Rec = Record<string, Cell>;
const read = (f: string) => parseCsvRecords(readFileSync(join(OUT, "cuenta", f), "utf8"));
const bottles = new Map(read("frascos.csv").map((b) => [b.id, b]));
const withDiluent = new Set(read("disolventes.csv").map((d) => d.dilution_id));

const ALLYL_10 = "68dd1453-cc43-5731-bd7a-953fab7069c6";
const ALLYL_1 = "18021f4d-26d7-50b1-a940-7c62531b456a";
const expect = (id: string, column: string, value: string) => {
  const got = bottles.get(id)?.[column] ?? "(no está)";
  if (got !== value) throw new Error(`${id} ${column}: la cuenta dice «${got}», no «${value}»`);
};
expect(ALLYL_10, "label", "al 10 %");
expect(ALLYL_10, "source_dilution_id", "");
expect(ALLYL_1, "source_dilution_id", "");
if (!bottles.get(ALLYL_1)?.description.includes("desde el frasco del kit al 10 %")) throw new Error("el 1 % ya no dice de dónde sale");
if (!withDiluent.has(ALLYL_10)) throw new Error("el 10 % no dice su disolvente");

const changes: Rec[] = [
  { table: "lab_dilutions", id: ALLYL_10, column: "label", before: "al 10 %", after: "de fábrica, al 10 %" },
  { table: "lab_dilutions", id: ALLYL_1, column: "source_dilution_id", before: "", after: ALLYL_10 },
];

/** The factory bottles that came diluted and do not say in what: in the app as in your list. */
const NO_DILUENT = [
  ["1-Octen-3-one Stabilised", "9cabe397", "1 %", "el laboratorio: «1 % en PG/etanol — etiqueta del frasco»"],
  ["Cumin Nitrile", "1e4abe54", "10 %", "el laboratorio: «disolvente sin confirmar»"],
  ["Datilat", "24264d8e", "1 %", "muestra de Perfumiarz; el laboratorio: «disolvente por confirmar»"],
  ["Dewfruit TEC", "67e43e54", "10 %", "muestra; el laboratorio: «de una base que ya viene en TEC», el disolvente de la muestra por confirmar"],
  ["Methyl cinnamate", "614d5c30", "50 %", "el laboratorio: «disolvente por confirmar en la etiqueta»"],
  ["Vinyl Sulfurol", "01119a8c", "1 %", "el laboratorio: «1 % en DPG/IPM — etiqueta del frasco»"],
] as const;
for (const [name, short] of NO_DILUENT) {
  const b = [...bottles.values()].find((x) => x.id.startsWith(short));
  if (!b || withDiluent.has(b.id)) throw new Error(`${name}: su frasco de fábrica ya no está o ya dice su disolvente`);
}

writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 88 · Lo que solo tienes diluido, sin «neat»

*Generada por \`migracion-v3/tanda-88-sin-neat.ts\` (2026-12-11). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=88-sin-neat\`, después de la 87.*

**Por qué:** el usuario, 2026-12-11: «de ahí se puede extraer cuál es la versión más pura que tengo … con que ponga, yo qué sé, 25% DPG y 50% IPM, ya está. No hace falta que me salga como viene de fábrica».

**De dónde:** tu lista de frascos (tanda 86) contra tu cuenta leída otra vez, con los disolventes de cada frasco (\`cuenta/\`).

## Lo que ya estaba bien en tus datos (lo arregla la app)

De los 45 frascos de fábrica diluidos de tu lista, 37 están en la app como frasco de fábrica y con su disolvente (heliotropina 25 % DPG, Luminide 25 % DPG, Matcha Ketone 5 % TEC, musgo de roble 50 % IPM…). Lo que fallaba era la app: además de ellos ofrecía «100 % neat». Con la PR de esta tanda ya no, y el frasco se ve como los demás: su % y su disolvente, sin «de fábrica».

## Lo que cambia esta tanda

| Qué | Antes | Ahora |
|---|---|---|
| Allyl Amyl Glycolate, el 10 % en DPG del kit (BTL-000028 en tu lista: «factory bottle») | «al 10 %», como frasco tuyo: la app ofrecía además «neat» | «de fábrica, al 10 %»: la app ofrece solo tus frascos |
| Su 1 % del 23-sep («hecha desde el frasco del kit al 10 %») | sin frasco de origen | hecho del 10 % |

## Lo que falta: el disolvente (se queda como está)

Estos vinieron diluidos, pero ni tu lista ni la app dicen en qué. Sin disolvente la app no puede ofrecer el frasco y sigue mostrando «neat». Dime el disolvente de cada uno (o «no lo sé»):

${NO_DILUENT.map(([name, , pct, why]) => `- **${name}**, ${pct}: ${why}`).join("\n")}

## Ysamber K y Trisamber

Tu lista los da como puros de fábrica, pero con «supuesto: sí»; el laboratorio: «puro (por confirmar en la etiqueta)». Si la etiqueta dice otra cosa, se cambia.
`,
  "utf8",
);
console.log(`Tanda 88: ${changes.length} cambios; ${NO_DILUENT.length} sin disolvente, por preguntar.`);
