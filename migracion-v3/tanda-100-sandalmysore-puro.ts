/**
 * Batch 100 (2026-12-23): into YOUR ACCOUNT, never into the common data. Your pure Sandalmysore Core,
 * from Maese Lab, and the 50 % in ethanol made from it.
 *
 * The user, 2026-12-23: «sandalmysore el del 50% dpg esta de fabrica y esta bien el del 50% etanol
 * tambien esta bien pero el del 50% etanol se hizo a partir de sandal mysore puro de maese lab necesito
 * que me lo des de alta en la app». The account had one version (Olfatorium's kit, batch 8), which came
 * at 50 % in DPG, so the app never offered it neat; the bottle of 26 Oct (batch 24) hung from it.
 *   - A second version, Maese Lab's, with «lo tengo»: it came pure, so the pure is the material itself
 *     (batch 86: a pure bottle is not loaded as a bottle).
 *   - The 50 % in ethanol hangs from it: same figures, a new row. The old row is archived, not moved: old
 *     formulas point at it, and a pour's bottle must be of the material poured
 *     (v3/supabase/migrations/20261019145443_event_diluents_rls.sql), so moving it would make the copy of
 *     any of those formulas be refused.
 * The ids are SHRPA's (S-26, S-50): PRD-sandalmysore-core-maese-lab and BTL-000414 in its data/id-map.csv.
 *
 *   node migracion-v3/tanda-100-sandalmysore-puro.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/100-sandalmysore-puro";
const SAID =
  "el usuario, 2026-12-23: «el del 50% etanol se hizo a partir de sandal mysore puro de maese lab necesito que me lo des de alta en la app»";
type Rec = Record<string, Cell>;

const COMMON = "70233a8d-4d59-5eb7-9a2f-ea7540d20032"; // Sandalmysore Core, common
const OLD_BOTTLE = "76e8ddec-797a-5f13-969d-7358170a1558"; // batch 24, under Olfatorium's version
const PURE = uuidFor("shrpa:PRD-sandalmysore-core-maese-lab");
const BOTTLE = uuidFor("shrpa:BTL-000414");

const common = parseCsvRecords(readFileSync("v3/datos/materials.csv", "utf8")).find((m) => m.id === COMMON);
if (!common) throw new Error("no está el Sandalmysore Core común");
const read = (f: string) => parseCsvRecords(readFileSync(join("migracion-v3/tandas/24-tus-altas-26-oct", f), "utf8"));
const old = read("lab_dilutions.csv").find((d) => d.id === OLD_BOTTLE);
const oldDiluents = read("lab_dilution_diluents.csv").filter((d) => d.dilution_id === OLD_BOTTLE);
if (!old || oldDiluents.length !== 1) throw new Error("el 50 % en etanol no está como lo dejó la tanda 24");

const header = readFileSync("v3/datos/materials.csv", "utf8").split("\n")[0].split(",");
const material: Rec = {
  ...Object.fromEntries(header.map((c) => [c, null])),
  id: PURE,
  name: "Sandalmysore Core (Maese Lab)",
  kind: common.kind,
  solvent: false,
  aliases: ["Sandal Mysore Core", "Sandalmysore puro", "Sandal Mysore puro"],
  other_cas: [],
  disputed_fields: [],
  based_on_id: COMMON,
  category_id: common.category_id,
  supplier: "Maese Lab",
  product: "Sandal Mysore Core",
  product_url: "https://maeselab.com/sandal-mysore-core/",
  sources: `SHRPA PRD-sandalmysore-core-maese-lab. ${SAID}`,
};
// No word for «came made» here: the app would read this bottle as the one the material came in (v3/src/db/factory.ts).
const bottle: Rec = { ...old, id: BOTTLE, user_id: null, material_id: PURE, description: `${old.description} Hecho desde el Sandalmysore puro de Maese Lab (${SAID}).` };

writeTable(join(OUT, "materials.csv"), header, [material]);
writeTable(join(OUT, "lab_materials.csv"), ["id", "user_id", "material_id"], [{ id: uuidFor(`tengo:tanda100:${PURE}`), user_id: null, material_id: PURE }]);
writeTable(join(OUT, "lab_dilutions.csv"), Object.keys(old), [bottle]);
writeTable(join(OUT, "lab_dilution_diluents.csv"), Object.keys(oldDiluents[0]), oldDiluents.map((d) => ({ ...d, id: uuidFor(`tanda100:${BOTTLE}:${d.diluent_id}`), dilution_id: BOTTLE })));
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], [
  { table: "lab_dilutions", id: OLD_BOTTLE, column: "archived_at", before: "", after: "2026-12-23T04:00:00+00:00" },
]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 100 · Tu Sandalmysore puro, de Maese Lab

*Generada por \`migracion-v3/tanda-100-sandalmysore-puro.ts\` (2026-12-23). De tu cuenta: se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=100-sandalmysore-puro\`.*

**Por qué:** ${SAID}.

| Ficha | Antes | Ahora |
|---|---|---|
| **Sandalmysore Core** (Olfatorium) | 50 % en DPG de fábrica, 10 % en DPG y 50 % en etanol | 50 % en DPG de fábrica y 10 % en DPG |
| **Sandalmysore Core (Maese Lab)**, nueva | no estaba | puro («neat») y el 50 % en etanol del 26-oct (49,7771 %; 7,034 g + 7,097 g) |

- **Tus fórmulas no cambian.** Las que usaron el 50 % en etanol siguen apuntando a la fila antigua del frasco, que queda archivada: se ve en ellas, pero no se ofrece para pesar.
- **IFRA, familia y uso:** los del Sandalmysore Core común, igual que tu otra ficha.
- **Pureza:** vacía. La tienda dice «PUREZA 100%», pero no hay ensayo del fabricante; cuenta como puro.
- **No se sabe:** el lote, la fecha de compra ni la casa que lo fabrica.
`,
  "utf8",
);
console.log(`Tanda 100: 1 ficha, 1 frasco, 1 archivado. ${OUT}/informe.md`);
