/**
 * Batch 79 (2026-12-03): into YOUR ACCOUNT, never into the common data. The factory bottles of your heliotropin
 * (Perfumiarz, «Heliotropine 25% DPG») and your geosmin (Perfumiarz, «Geosmin 1% DPG»), which batch 8 registered as
 * your versions without any bottle. The user, 2026-12-03: «geosmina no salen las altas de los materiales que hay
 * hechas no lo quiero poner a mano para que no se pierda el numero real de la dilucion en la que esta heliotropina
 * tampoco sale al 25%» and «"puro" no siginifica 100% significa puro en el estado que me llego ergo 1% porque creo
 * que geosmina venia diluida».
 *
 * As batches 42 and 66: the material stays the pure one (your version, unchanged), and the dilution lives in a factory
 * bottle «de fábrica, al X %», without weights. Where each % comes from: your version's product (batch 8, Perfumiarz's
 * page) and the lab's register of bottles (perfumeria-lab, materias-primas/_datos/frascos.csv: «fab-heliotropina …
 * 25 % en DPG (de fábrica)», «fab-geosmina … 1 % en DPG (de fábrica)»).
 * Approved with `aprobar.ts --cuenta`, loaded with
 * `cargar-laboratorio.ts <your email> --nube --tanda=79-frascos-de-fabrica-heliotropina-geosmina`.
 *
 *   node migracion-v3/tanda-79-frascos-de-fabrica-heliotropina-geosmina.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const TANDA = "79";
const OUT = "migracion-v3/tandas/79-frascos-de-fabrica-heliotropina-geosmina";
const SAID =
  "el usuario, 2026-12-03: «no lo quiero poner a mano para que no se pierda el numero real de la dilucion en la que esta heliotropina tampoco sale al 25%» y «\"puro\" no siginifica 100% significa puro en el estado que me llego ergo 1%»";
const REGISTERED_ON = "2026-12-03";
type Rec = Record<string, Cell>;

const DPG = { id: "2027b1c9-0d48-5111-b189-2011b3fef123", name: "DPG" };

const FACTORY = [
  {
    key: "heliotropina",
    name: "Heliotropina (Perfumiarz)",
    material: "484dbe25-eb73-5aa7-b275-6149be79d1d2",
    pct: "25",
    fraction: "0.25",
    rest: "0.75",
    why: "tu producto (tanda 8): «Heliotropine 25% DPG», Perfumiarz; el laboratorio: «25 % en DPG (de fábrica)»",
  },
  {
    key: "geosmina",
    name: "Geosmina (Perfumiarz)",
    material: "7e068d51-df90-5a0a-a996-9457e6cb9209",
    pct: "1",
    fraction: "0.01",
    rest: "0.99",
    why: "tu producto (tanda 8): Perfumiarz, «Geosmin 1% DPG» (geosmin-1-dpg); el laboratorio: «1 % en DPG (de fábrica)»",
  },
] as const;

const bottles: Rec[] = [];
const diluents: Rec[] = [];
for (const f of FACTORY) {
  const id = uuidFor(`frasco:tanda${TANDA}:${f.key}`);
  bottles.push({
    id,
    user_id: null,
    material_id: f.material,
    fraction: f.fraction,
    solvent: null,
    made_on: REGISTERED_ON,
    description: `De fábrica, al ${f.pct} % en ${DPG.name}; registrado el ${REGISTERED_ON}, sin pesar. De dónde sale el ${f.pct} %: ${f.why}.`,
    label: `de fábrica, al ${f.pct} %`,
    material_mass_ug: null,
    source_dilution_id: null,
    archived_at: null,
  });
  diluents.push({ id: uuidFor(`frasco:${id}:${DPG.id}`), dilution_id: id, user_id: null, diluent_id: DPG.id, mass_ug: null, fraction: f.rest, position: 0 });
}

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "lab_dilutions.csv"), ["id", "user_id", "material_id", "fraction", "solvent", "made_on", "description", "label", "material_mass_ug", "source_dilution_id", "archived_at"], bottles);
writeTable(join(OUT, "lab_dilution_diluents.csv"), ["id", "dilution_id", "user_id", "diluent_id", "mass_ug", "fraction", "position"], diluents);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda ${TANDA} · Los frascos de fábrica de tu heliotropina y tu geosmina

*Generada por \`migracion-v3/tanda-79-frascos-de-fabrica-heliotropina-geosmina.ts\` (${REGISTERED_ON}). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=79-frascos-de-fabrica-heliotropina-geosmina\`.*

**Por qué:** ${SAID}. En la app, «puro» es el material al 100 %: elegido para estos dos, contaba 4 veces más heliotropina y 100 veces más geosmina de las que hay, y perdía el DPG. La tanda 8 dio de alta tus versiones sin frasco, y ninguna tanda les dio el de fábrica (la bandeja del 25-nov los dejó aparte a propósito; ahora los pides).

**Qué:** un frasco «de fábrica» por material, sin pesos, como las tandas 42 y 66. El material sigue siendo el puro; el % vive en el frasco, y «Add & weigh», «New dilution» y el importador parten de él.

| Frasco | Al | Diluyente | De dónde sale |
|---|---|---|---|
${FACTORY.map((f) => `| ${f.name} | ${f.pct} % | ${DPG.name} | ${f.why} |`).join("\n")}

**A mirar:** si alguna fórmula o acorde tuyo hecho en la app ya contaba la dilución en el peso de estos dos, no cambia sola: las tandas de fórmulas no los usan, pero las que hiciste en la app no se ven desde aquí.
`,
  "utf8",
);
console.log(`Tanda ${TANDA}: ${bottles.length} frascos de fábrica, ${diluents.length} diluyentes. ${OUT}/informe.md`);
