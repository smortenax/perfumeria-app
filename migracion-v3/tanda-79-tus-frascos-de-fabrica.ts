/**
 * Batch 79 (2026-12-03): into YOUR ACCOUNT, never into the common data. The factory bottle («Comes diluted», V3-112)
 * of every version of yours that came diluted and had none: heliotropin 25 % and geosmin 1 % in DPG, and the rest of
 * batches 8 and 24 and the Olfatorium kit (the table below). The user, 2026-12-03, of these two first and then: «no con
 * esos dos sino con todos». The user, 2026-12-03: «geosmina no salen las altas de los materiales que hay
 * hechas no lo quiero poner a mano para que no se pierda el numero real de la dilucion en la que esta heliotropina
 * tampoco sale al 25%» and «"puro" no siginifica 100% significa puro en el estado que me llego ergo 1% porque creo
 * que geosmina venia diluida».
 *
 * As batches 42 and 66: the material stays the pure one (your version, unchanged), and the dilution lives in a factory
 * bottle «de fábrica, al X %», without weights. Where each % comes from: your version's product (batches 8 and 24) and
 * the lab's register of bottles (perfumeria-lab, materias-primas/_datos/frascos.csv, «tipo» fabrica). The bottles you
 * already diluted at home keep their real %: they are not touched.
 * Approved with `aprobar.ts --cuenta`, loaded with
 * `cargar-laboratorio.ts <your email> --nube --tanda=79-tus-frascos-de-fabrica`.
 *
 *   node migracion-v3/tanda-79-tus-frascos-de-fabrica.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const TANDA = "79";
const OUT = "migracion-v3/tandas/79-tus-frascos-de-fabrica";
const SAID =
  "el usuario, 2026-12-03: «no con esos dos sino con todos»; «no lo quiero poner a mano para que no se pierda el numero real de la dilucion en la que esta heliotropina tampoco sale al 25%» y «\"puro\" no siginifica 100% significa puro en el estado que me llego ergo 1%»";
const REGISTERED_ON = "2026-12-03";
type Rec = Record<string, Cell>;

const DPG = { id: "2027b1c9-0d48-5111-b189-2011b3fef123", name: "DPG" };
const IPM = { id: "cf125c5d-97fa-5752-a44b-642f7f3361f9", name: "IPM" };
const TEC = { id: "baae0ff9-eb1b-59e5-9e4e-31f84686acdb", name: "TEC" };
const ETHANOL = { id: "8c6d2ffa-b0e9-562e-815c-a77973deb67e", name: "Etanol" };

// Every bottle of yours that came diluted and had no factory bottle (2026-12-03): the products whose name says
// the % and the diluent (batches 8 and 24), and the bottles the lab registers as «fabrica». Not Methyl Cinnamate
// 50 % (Perfumiarz): the lab says «disolvente por confirmar en la etiqueta», and a factory bottle needs its diluent.
const FACTORY = [
  { key: "heliotropina", name: "Heliotropina (Perfumiarz)", material: "484dbe25-eb73-5aa7-b275-6149be79d1d2", pct: "25", diluent: DPG, why: "tu producto (tanda 8): «Heliotropine 25% DPG»; el laboratorio: «25 % en DPG (de fábrica)»" },
  { key: "geosmina", name: "Geosmina (Perfumiarz)", material: "7e068d51-df90-5a0a-a996-9457e6cb9209", pct: "1", diluent: DPG, why: "tu producto (tanda 8): Perfumiarz, «Geosmin 1% DPG»; el laboratorio: «1 % en DPG (de fábrica)»" },
  { key: "castoreum", name: "Castoreum (Maese Lab)", material: "21a78291-2b6c-5875-b7a8-30cac442d776", pct: "20", diluent: ETHANOL, why: "tu producto (tanda 8): «Absoluto de Castoreum - 20 %»; el laboratorio: «20 % de absoluto en bioetanol 96º»" },
  { key: "xilenol", name: "3,4-Xilenol (Perfumiarz)", material: "553caeb4-e292-51c3-a9d5-37006b8618d2", pct: "10", diluent: IPM, why: "tu producto (tanda 8): «3,4-Xylenol 10% (IPM)»; el laboratorio: «10 % en IPM (de fábrica)»" },
  { key: "musgo", name: "Musgo de roble, absoluto (Perfumiarz)", material: "96c6ebe9-13a2-500f-b317-3ff8a353baf6", pct: "50", diluent: IPM, why: "tu producto (tanda 8): «Oakmoss Absolute 50% (IPM)»; el laboratorio: «50 % de absoluto en IPM (de fábrica)»" },
  { key: "prismantol", name: "Prismantol (Perfumiarz)", material: "a17373af-b7c0-583d-b2e5-b77446b6bcdb", pct: "50", diluent: DPG, why: "tu producto (tanda 8): «Prismantol 50% (DPG)»; el laboratorio: «50 % en DPG (de fábrica)»" },
  { key: "hidroxibenzaldehido", name: "2-Hidroxibenzaldehído (Perfumiarz)", material: "ba6101af-7b88-5857-a663-899dccdd139b", pct: "10", diluent: IPM, why: "tu producto (tanda 8): «2-hydroxybenzaldehyde 10% (IPM)»; el laboratorio: «10 % en IPM (de fábrica)»" },
  { key: "para-cresol", name: "Para-cresol (Perfumiarz)", material: "2bfd55b5-6ef2-5d1c-8e92-9a555c0334be", pct: "10", diluent: IPM, why: "tu producto (tanda 24): «Para Cresol 10% (IPM)»" },
  { key: "luminide", name: "Luminide (Perfumiarz)", material: "48edbca7-e895-5ef4-aecc-684b44d82257", pct: "25", diluent: DPG, why: "tu producto (tanda 24): «Luminide™ 25% (DPG)»" },
  { key: "filbertone", name: "Filbertone (Perfumiarz)", material: "a2588472-886a-5723-96ec-624ed5a9b293", pct: "1", diluent: TEC, why: "tu producto (tanda 24): «Filbertone 1% (TEC)»" },
  { key: "ambrarome", name: "Ambrarome (Perfumiarz)", material: "e3de766e-d596-5d2f-b282-5da05d13fe75", pct: "50", diluent: DPG, why: "tu producto (tanda 24): «Ambrarome 50% (DPG)»" },
  { key: "ionona-alpha", name: "Ionona Alpha (Olfatorium)", material: "04e99a2d-b2ae-53fc-892d-fab0044a1ed9", pct: "10", diluent: ETHANOL, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «10 % en alcohol (dilución del kit)»" },
  { key: "estirax", name: "Resinoide de estírax (Olfatorium)", material: "2107464b-03f1-59f9-902f-e9aa72673f15", pct: "10", diluent: DPG, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «10 % en DPG»" },
  { key: "stemone", name: "Stemone (Olfatorium)", material: "35638b82-6ad4-5df4-ba4e-23eedad9e45e", pct: "10", diluent: DPG, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «10 % en DPG»" },
  { key: "linalol", name: "Linalol (Olfatorium)", material: "457234a6-d6ba-5693-9626-020c2460c7c3", pct: "50", diluent: DPG, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «50 % en DPG»" },
  { key: "ibq", name: "Isobutilquinoleína (IBQ) (Maese Lab)", material: "639f61cc-7929-50ed-ab14-5f1407b0b1b5", pct: "40", diluent: DPG, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «40 % en DPG»" },
  { key: "dihydromyrcenol", name: "Dihydromyrcenol (Olfatorium)", material: "e7c40519-28e7-50aa-a3a6-e9be0de9779d", pct: "10", diluent: DPG, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «10 % en DPG»" },
  { key: "pamplemousse", name: "Methyl Pamplemousse (Olfatorium)", material: "e7ec2e5c-a6e2-53f7-8573-8e2e692b4cf7", pct: "10", diluent: DPG, why: "el laboratorio (perfumeria-lab, materias-primas/_datos/frascos.csv): «10 % en DPG»" },
] as const;

const bottles: Rec[] = [];
const diluents: Rec[] = [];
for (const f of FACTORY) {
  const id = uuidFor(`frasco:tanda${TANDA}:${f.key}`);
  bottles.push({
    id,
    user_id: null,
    material_id: f.material,
    fraction: String(Number(f.pct) / 100),
    solvent: null,
    made_on: REGISTERED_ON,
    description: `De fábrica, al ${f.pct} % en ${f.diluent.name}; registrado el ${REGISTERED_ON}, sin pesar. De dónde sale el ${f.pct} %: ${f.why}.`,
    label: `de fábrica, al ${f.pct} %`,
    material_mass_ug: null,
    source_dilution_id: null,
    archived_at: null,
  });
  diluents.push({ id: uuidFor(`frasco:${id}:${f.diluent.id}`), dilution_id: id, user_id: null, diluent_id: f.diluent.id, mass_ug: null, fraction: String(Number((1 - Number(f.pct) / 100).toPrecision(6))), position: 0 });
}

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "lab_dilutions.csv"), ["id", "user_id", "material_id", "fraction", "solvent", "made_on", "description", "label", "material_mass_ug", "source_dilution_id", "archived_at"], bottles);
writeTable(join(OUT, "lab_dilution_diluents.csv"), ["id", "dilution_id", "user_id", "diluent_id", "mass_ug", "fraction", "position"], diluents);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda ${TANDA} · Tus frascos de fábrica: todo lo que vino diluido

*Generada por \`migracion-v3/tanda-79-tus-frascos-de-fabrica.ts\` (${REGISTERED_ON}). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=79-tus-frascos-de-fabrica\`.*

**Por qué:** ${SAID}. En la app, «puro» es el material al 100 %: elegido para estos dos, contaba 4 veces más heliotropina y 100 veces más geosmina de las que hay, y perdía el DPG. Las tandas 8 y 24 dieron de alta tus versiones sin su frasco de fábrica (la bandeja del 25-nov dejó ocho aparte a propósito; ahora los pides todos).

**Qué:** un frasco «de fábrica» por material, sin pesos, como las tandas 42 y 66. El material sigue siendo el puro; el % vive en el frasco, y «Add & weigh», «New dilution» y el importador parten de él.

| Frasco | Al | Diluyente | De dónde sale |
|---|---|---|---|
${FACTORY.map((f) => `| ${f.name} | ${f.pct} % | ${f.diluent.name} | ${f.why} |`).join("\n")}

**Fuera:** Methyl Cinnamate 50 % (Perfumiarz): el laboratorio dice «disolvente por confirmar en la etiqueta», y un frasco de fábrica necesita su diluyente. Dímelo y entra.

**Lo que ya diluiste en casa** (castóreo al 0,976 %, xilenol al 0,9968 %, musgo al 9,95 %, para-cresol, Luminide, Filbertone, Ambrarome, IBQ al 5 %…) no se toca: guarda su % real.

**A mirar:** si alguna fórmula o acorde tuyo hecho en la app ya contaba la dilución en el peso de estos materiales, no cambia sola: las tandas de fórmulas no los usan, pero las que hiciste en la app no se ven desde aquí.
`,
  "utf8",
);
console.log(`Tanda ${TANDA}: ${bottles.length} frascos de fábrica, ${diluents.length} diluyentes. ${OUT}/informe.md`);
