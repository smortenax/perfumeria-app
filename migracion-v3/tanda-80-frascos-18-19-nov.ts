/**
 * Batch 80 (2026-12-03): into YOUR ACCOUNT, never into the common data. The bottles of 18-19 Nov that
 * the lab weighed by chat after batch 59 and that never reached the app: Aurantiol at 10 % (from the
 * 49.87 % of batch 59), Rose Crystals at 9.91 % in DPG, Vinyl Sulfurol at 0.31 % (from the 1 % as it
 * came) and the osmanthus absolute (the mother at 20.97 % and the one for use at 1.44 %). The weights,
 * as the lab wrote them (diluciones/frascos-pesados-2026-11-17.md in the project files, «Pendientes de
 * esta tanda»); the exact figure is what was weighed (V3-67). It also archives the old Rose Crystals
 * bottle of 28 Oct, which the lab emptied and cleaned on 18 Nov.
 *
 * The user, 2026-12-03: «cargando las diluciones que faltan por cargar y dándolas de alta con los
 * porcentajes exactos». The hyraceum (mother at ~25 %, macerating) does not go in: its material is an
 * estimate (~1.15 g) until the container is emptied and weighed; and the user's own words go first.
 *
 * Loads after batches 58 (your osmanthus) and 59 (the Aurantiol at 49.87 %).
 * Approved with `aprobar.ts --cuenta`, loaded with `cargar-laboratorio.ts <your email> --nube --tanda=80-frascos-18-19-nov`
 * (or all that is pending at once with `cargar-pendientes.ts`).
 *
 *   node migracion-v3/tanda-80-frascos-18-19-nov.ts
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/80-frascos-18-19-nov";
const SOURCE = "diluciones/frascos-pesados-2026-11-17.md (archivos del proyecto), «Pendientes de esta tanda»";
type Rec = Record<string, Cell>;

const ETHANOL = { id: "8c6d2ffa-b0e9-562e-815c-a77973deb67e", name: "Etanol" };
const DPG = { id: "2027b1c9-0d48-5111-b189-2011b3fef123", name: "DPG" };

// Your versions (batches 17, 39 and 58) and the bottles they start from.
const AURANTIOL = "48f5af60-583f-5356-9bf4-5b6c5814f4dc"; // batch 39, Maese Lab
const ROSE_CRYSTALS = "b1a11d94-16f3-54f3-93a5-a709e8f3f750"; // batch 17, Harrison Joseph
const VINYL_SULFUROL = "b6d53dd3-f517-5acf-a9b4-e5f8fcc4733b"; // batch 17, Harrison Joseph
const OSMANTHUS = uuidFor("tuya:tanda58:osmanthus"); // batch 58, Maese Lab, «ABS. Osmanthus fragrans»
const AURANTIOL_50 = uuidFor("frasco:tanda59:12"); // batch 59: 4,108 g + 4,129 g of ethanol (49.8725 %)
const VINYL_FACTORY = "01119a8c-8026-5286-b8eb-842f8d9d9ec0"; // batch 25: «de fábrica, al 1 %»
const ROSE_OLD = "a4ac4ca5-41ea-5b9d-84db-dbba238979ec"; // batch 34: 19.76 % in DPG, 28 Oct, recrystallized
const OSMANTHUS_MOTHER = uuidFor("frasco:tanda80:osmanto-madre");

// Exact fractions as the app keeps them (batch 19): bigint, six decimals, half up.
const SCALE = 1_000_000n;
const six = (num: bigint, den: bigint) => (2n * num * SCALE + den) / (2n * den);
const decimal = (millionths: bigint) => ((millionths / SCALE).toString() + "." + (millionths % SCALE).toString().padStart(6, "0")).replace(/\.?0+$/, "");
const microgram = (grams: string) => {
  if (!/^\d+\.\d{3}$/.test(grams)) throw new Error(`«${grams}» no es un peso con tres decimales`);
  return BigInt(grams.replace(".", "")) * 1000n;
};
const g = (ug: bigint) => (Number(ug) / 1e6).toFixed(3).replace(".", ",");
const pct = (millionths: bigint, digits: number) => (Number(decimal(millionths)) * 100).toFixed(digits).replace(".", ",");

type Bottle = {
  key: string;
  material: string;
  name: string;
  madeOn: string;
  flask: string;
  /** Grams weighed of what went in: the pure material, or a bottle (`from`). */
  productG: string;
  from?: { id: string; name: string; materialUg: bigint; totalUg: bigint; solvent?: string };
  diluent: typeof ETHANOL;
  diluentG: string;
  label: string;
  /** The exact % the lab gives, to check what is weighed here. */
  labPct: string;
  note?: string;
};

const BOTTLES: readonly Bottle[] = [
  {
    key: "aurantiol-10",
    material: AURANTIOL,
    name: "Aurantiol",
    madeOn: "2026-11-19",
    flask: "10 ml",
    productG: "1.617",
    from: { id: AURANTIOL_50, name: "tu Aurantiol al 49,8725 % del 17-nov", materialUg: 4_108_000n, totalUg: 8_237_000n },
    diluent: ETHANOL,
    diluentG: "6.459",
    label: "al 10 %",
    labPct: "9.9856",
  },
  {
    key: "rose-crystals-dpg",
    material: ROSE_CRYSTALS,
    name: "Rose Crystals",
    madeOn: "2026-11-18",
    flask: "20 ml",
    productG: "2.051",
    diluent: DPG,
    diluentG: "18.647",
    label: "al 10 %",
    labPct: "9.9092",
    note: "disuelto en templado; frasco nuevo: el viejo (19,76 % en DPG, 28-oct) se vació y se limpió",
  },
  {
    key: "vinyl-sulfurol",
    material: VINYL_SULFUROL,
    name: "Vinyl Sulfurol",
    madeOn: "2026-11-19",
    flask: "10 ml",
    productG: "2.540",
    from: { id: VINYL_FACTORY, name: "su frasco de fábrica al 1 %", materialUg: 1n, totalUg: 100n, solvent: "PG" },
    diluent: ETHANOL,
    diluentG: "5.754",
    label: "al 0,31 %",
    labPct: "0.3062",
    note: "se hace desde el 1 %, no desde el puro; el usuario prefirió un % más bajo para ahorrar material",
  },
  {
    key: "osmanto-madre",
    material: OSMANTHUS,
    name: "Osmanto, absoluto (madre)",
    madeOn: "2026-11-19",
    flask: "frasco pequeño",
    productG: "0.751",
    diluent: ETHANOL,
    diluentG: "2.831",
    label: "al 20,97 % (madre)",
    labPct: "20.97",
    note: "todo el vial, pesado por diferencia (vial lleno 23,828 g, vacío y seco 23,077 g); el alcohol es el total, 3,582 g, menos el absoluto. Se sacaron 0,270 g para el de uso: si pesa menos de 3,312 g solo se ha ido alcohol",
  },
  {
    key: "osmanto-uso",
    material: OSMANTHUS,
    name: "Osmanto, absoluto (uso)",
    madeOn: "2026-11-19",
    flask: "5 ml",
    productG: "0.270",
    from: { id: OSMANTHUS_MOTHER, name: "la madre al 20,97 %", materialUg: 751_000n, totalUg: 3_582_000n },
    diluent: ETHANOL,
    diluentG: "3.661",
    label: "al 1,44 %",
    labPct: "1.44",
  },
];

const bottles: Rec[] = [];
const diluents: Rec[] = [];
const report: string[] = [];
for (const b of BOTTLES) {
  const productUg = microgram(b.productG);
  const addedUg = microgram(b.diluentG);
  const total = productUg + addedUg;
  // From a bottle: its material, in proportion, rounded to the µg (less than a millionth of a gram).
  const materialUg = b.from ? (2n * productUg * b.from.materialUg + b.from.totalUg) / (2n * b.from.totalUg) : productUg;
  const fraction = six(materialUg, total);
  const digits = b.labPct.split(".")[1]?.length ?? 0;
  if ((Number(decimal(fraction)) * 100).toFixed(digits) !== Number(b.labPct).toFixed(digits))
    throw new Error(`${b.name}: ${(Number(decimal(fraction)) * 100).toFixed(digits)} % no es el ${b.labPct} % del laboratorio`);
  // What came with the starting bottle is the same diluent (ethanol), or one the app does not have (PG):
  // that one, like batch 25, goes inside the diluent added, with no masses.
  const carried = productUg - materialUg;
  const foreign = b.from?.solvent;
  const diluentUg = addedUg + carried;
  const share = SCALE - fraction;
  const id = uuidFor(`frasco:tanda80:${b.key}`);
  const weighed = `${g(productUg)} g${b.from ? ` de ${b.from.name}` : ""} + ${g(addedUg)} g de ${b.diluent.name} = ${g(total)} g`;
  const parts = [
    `Pesado el ${b.madeOn} (${weighed}), ${b.flask}`,
    b.note,
    foreign ? `lleva ${pct(six(carried, total), 2)} % del disolvente de fábrica (${foreign}, sin diluyente en la app): va dentro del ${b.diluent.name}` : undefined,
    `${SOURCE}`,
  ].filter(Boolean);
  bottles.push({
    id,
    user_id: null,
    material_id: b.material,
    fraction: decimal(fraction),
    solvent: null,
    made_on: b.madeOn,
    description: parts.join("; ") + ".",
    label: b.label,
    material_mass_ug: materialUg.toString(),
    source_dilution_id: b.from?.id ?? null,
    archived_at: null,
  });
  diluents.push({
    id: uuidFor(`frasco:${id}:${b.diluent.id}`),
    dilution_id: id,
    user_id: null,
    diluent_id: b.diluent.id,
    mass_ug: foreign ? null : diluentUg.toString(),
    fraction: decimal(share),
    position: 0,
  });
  report.push(`| ${b.name} | ${b.madeOn} | ${b.flask} | ${weighed} | **${pct(fraction, 4)} %** | ${b.label} | ${b.diluent.name} ${pct(share, 2)} %${foreign ? ` (con el ${foreign} de fábrica dentro)` : ""} | ${b.from ? b.from.name : "puro"} |`);
}

const changes: Rec[] = [{ table: "lab_dilutions", id: ROSE_OLD, column: "archived_at", before: "", after: "2026-11-18T12:00:00+01:00" }];

writeTable(join(OUT, "lab_dilutions.csv"), ["id", "user_id", "material_id", "fraction", "solvent", "made_on", "description", "label", "material_mass_ug", "source_dilution_id", "archived_at"], bottles);
writeTable(join(OUT, "lab_dilution_diluents.csv"), ["id", "dilution_id", "user_id", "diluent_id", "mass_ug", "fraction", "position"], diluents);
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 80 · Tus frascos del 18 y 19 de noviembre que no llegaron a la app

*Generada por \`migracion-v3/tanda-80-frascos-18-19-nov.ts\` (2026-12-03). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC, **después de las tandas 58 y 59** (tu osmanto y el Aurantiol al 49,87 %), con \`cargar-pendientes.ts\` o con \`cargar-laboratorio.ts <correo> --nube --tanda=80-frascos-18-19-nov\`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-03: «cargando las diluciones que faltan por cargar y dándolas de alta con los porcentajes exactos». Estos ${bottles.length} frascos se pesaron por chat después de la tanda 59 y no entraron en ninguna tanda.

**De dónde:** los pesos, como los apuntó el laboratorio en ${SOURCE}. El % exacto es el de lo pesado, a seis decimales, y coincide con el del laboratorio.

| Frasco | Fecha | Bote | Lo pesado | Exacto | Nombre | Diluyente | Sale de |
|---|---|---|---|---|---|---|---|
${report.join("\n")}

**Además:** se archiva tu frasco viejo de Rose Crystals (19,76 % en DPG, 28-oct, tanda 34), que recristalizó y el laboratorio vació y limpió el 18-nov. Si ya lo archivaste o lo cambiaste en la app, no se toca.

**A mirar:**
- **Vinyl Sulfurol:** el de fábrica es al 1 % en **PG** (lo dice tu bote: «5 ml, 1 % de PG»; la tanda 81 lo corrige). La app no tiene el PG como diluyente, así que ese 30 % va dentro del etanol, como en la tanda 25. El % del material es el exacto.
- **Osmanto:** la madre guarda los pesos de cuando se hizo (0,751 g en 3,582 g). Al sacar 0,270 g para el de uso, su % no cambia.
- **Fuera:** el hyraceum (madre a ~25 %, macerando): el material es una estimación (~1,15 g) hasta vaciar el envase y pesarlo. Su % exacto saldrá entonces.
`,
  "utf8",
);
console.log(`Tanda 80: ${bottles.length} frascos, ${diluents.length} diluyentes, ${changes.length} cambio. ${OUT}/informe.md`);
