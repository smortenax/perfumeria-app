/**
 * Batch 89 (2026-12-15): into YOUR ACCOUNT, never into the common data. Your Bulgarian geranium absolute.
 *
 * The user, 2026-12-15: «al menos hay un material que tengo que no está dado de alta … es el absoluto de
 * geranio búlgaro que está en MaesLab». The common material exists since batch 49 (Maese Lab's sheet:
 * Geranium macrorrhizum, leaf, absolute, CAS 92347-05-2); your lab list has its factory bottle
 * (BTL-000103, «Geranio búlgaro, absoluto»), but your account had no material for it (batch 86 set it aside).
 * - A version of yours on the common one, from Maese Lab («ABS. Geranio Búlgaro»), marked «I have it»:
 *   it inherits its data and its IFRA. A pure factory bottle is the material itself (batch 86), so no bottle.
 * - IFRA, inherited: the IFRA 51 naturals annex lists CAS 92347-05-2 under «Zdravetz oil» (Geranium
 *   macrorrhizum L.) with alpha-bisabolol 2 % (IFRA_STD_192); the app borrows it by CAS as literature
 *   (V3-28): bounded, never within.
 *
 *   node migracion-v3/tanda-89-tu-geranio-bulgaro.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const TANDA = "89";
const OUT = "migracion-v3/tandas/89-tu-geranio-bulgaro";
const SAID = "el usuario, 2026-12-15: «al menos hay un material que tengo que no está dado de alta … es el absoluto de geranio búlgaro que está en MaesLab»";
const COMMON = "5b244ae7-5ee4-504b-ad39-2515aa1167a4"; // Geranium macrorrhizum (leaf), absolute, común (tanda 49)
type Rec = Record<string, Cell>;
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const materialsText = show("v3/datos/materials.csv");
const header = materialsText.slice(0, materialsText.indexOf("\n")).split(",");
const c = (parseCsvRecords(materialsText) as Rec[]).find((m) => m.id === COMMON && !m.owner_id);
if (!c || c.cas !== "92347-05-2") throw new Error(`${COMMON}: no es el absoluto de geranio búlgaro común de ${BASE}`);
const annex = (parseCsvRecords(show("v3/datos/ifra_annex.csv")) as Rec[]).filter((a) => String(a.natural_other_cas ?? "").includes("92347-05-2") || a.natural_cas === "92347-05-2");
if (annex.length === 0) throw new Error("El anexo de IFRA ya no tiene el CAS 92347-05-2: revisar el IFRA del informe.");

const id = uuidFor(`tuya:tanda${TANDA}:geranio-bulgaro-absoluto`);
const version: Rec = {
  ...Object.fromEntries(header.map((h) => [h, null])),
  id, owner_id: null, name: "Bulgarian geranium absolute", kind: c.kind, solvent: false,
  aliases: ["Geranio búlgaro, absoluto", "ABS. Geranio Búlgaro", "Zdravetz absolute"], other_cas: [], disputed_fields: [],
  category_id: c.category_id, based_on_id: c.id,
  supplier: "Maese Lab", product: "ABS. Geranio Búlgaro", product_url: "https://maeselab.com/abs-geranio-bulgaro/",
  notes: "Your factory bottle (lab: BTL-000103); Maese Lab's sheet does not give its purity. IFRA: inherited from the common one, which borrows by CAS the IFRA 51 annex's «Zdravetz oil» (alpha-bisabolol 2 %): literature, bounded, never within, until a certificate of the absolute says otherwise.",
  sources: `${SAID}.`,
};
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "materials.csv"), header, [version]);
writeTable(join(OUT, "lab_materials.csv"), ["id", "user_id", "material_id"], [{ id: uuidFor(`tengo:tanda${TANDA}:${id}`), user_id: null, material_id: id }]);
const annexLines = annex.map((a) => `«${a.natural_name}» (${a.botanical_name}): ${a.constituent_name} ${(Number(a.concentration) * 100).toLocaleString("es-ES")} % (${a.constituent_standard})`).join("; ");
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 89 · Tu absoluto de geranio búlgaro

*Generada por \`migracion-v3/tanda-89-tu-geranio-bulgaro.ts\` sobre \`${BASE}\` (2026-12-15). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-pendientes.ts\` o con \`cargar-laboratorio.ts <correo> --nube --tanda=${OUT.split("/").pop()}\`.*

**Por qué:** ${SAID}. El común existe desde la tanda 49 (ficha de Maese Lab), y tu lista del laboratorio tiene su frasco de fábrica (BTL-000103), pero tu cuenta no tenía material para él: la tanda 86 lo dejó aparte.

| Qué | Cambio |
|---|---|
| **Bulgarian geranium absolute** (tuyo, nuevo) | Versión tuya del común «${c.name}» (CAS 92347-05-2), de Maese Lab («ABS. Geranio Búlgaro»), con «lo tengo». Hereda sus datos y su IFRA. Alias: Geranio búlgaro, absoluto; ABS. Geranio Búlgaro; Zdravetz absolute. |

- **IFRA, heredado del común:** el anexo de naturales de IFRA 51 pone el CAS 92347-05-2 en ${annexLines}. La app lo toma prestado por CAS como literatura (V3-28): **acotado, nunca dentro**. No hace falta poner unos temporales a mano.
- **Lo que se buscó y no cambia nada:** TGSC, ficha del absoluto (https://www.thegoodscentscompany.com/data/ab1096921.html), no da componentes restringidos por IFRA (la del absoluto de *Pelargonium*, otra especie, sí: geraniol y citronelol). Ognyanov, «Bulgarian Zdravetz Oil», Perfumer & Flavorist 10 (1985), p. 39-43: el aceite es en torno a un 50 % germacrona y no lleva geraniol. Ningún certificado IFRA del absoluto encontrado.
- **Pureza:** la ficha de Maese Lab no la da; se deja vacía. Un frasco de fábrica puro es el material mismo (tanda 86): no se crea frasco.
`,
);
console.log(`Tanda ${TANDA}: tu versión ${id} sobre ${COMMON}.`);
