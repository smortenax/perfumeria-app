/**
 * Batch 100 (2026-12-23): into YOUR ACCOUNT, never into the common data. Your pure Sandalmysore Core,
 * from Maese Lab, and the 50 % in ethanol made from it.
 *
 * The user, 2026-12-23: «sandalmysore el del 50% dpg esta de fabrica y esta bien el del 50% etanol
 * tambien esta bien pero el del 50% etanol se hizo a partir de sandal mysore puro de maese lab necesito
 * que me lo des de alta en la app». The account had one version (Olfatorium's kit, batch 8), which came
 * at 50 % in DPG, so the app never offered it neat; the bottle of 26 Oct (batch 24) hung from it.
 *   - The account already had a second version, made in the app 46 s before that message (03:38 UTC), «Sandalmysore Core», with
 *     no shop and no bottles. This batch completes that one instead of adding a third: name, shop, product
 *     and «lo tengo». It came pure, so the pure is the material itself (batch 86: a pure bottle is not
 *     loaded as a bottle).
 *   - The 50 % in ethanol hangs from it: same figures, a new row. The old row is archived, not moved: old
 *     formulas point at it, and a pour's bottle must be of the material poured
 *     (v3/supabase/migrations/20261019145443_event_diluents_rls.sql), so moving it would make the copy of
 *     any of those formulas be refused.
 * In SHRPA's data/id-map.csv (S-26, S-50): PRD-sandalmysore-core-maese-lab is that version, and BTL-000414 the
 * new bottle row.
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

const OLD_BOTTLE = "76e8ddec-797a-5f13-969d-7358170a1558"; // batch 24, under Olfatorium's version
const PURE = "b46c8ff0-f5b7-418c-b2ec-9d4ffc9696df"; // the version made in the app
const BOTTLE = uuidFor("shrpa:BTL-000414");

const read = (f: string) => parseCsvRecords(readFileSync(join("migracion-v3/tandas/24-tus-altas-26-oct", f), "utf8"));
const old = read("lab_dilutions.csv").find((d) => d.id === OLD_BOTTLE);
const oldDiluents = read("lab_dilution_diluents.csv").filter((d) => d.dilution_id === OLD_BOTTLE);
if (!old || oldDiluents.length !== 1) throw new Error("el 50 % en etanol no está como lo dejó la tanda 24");

// No word for «came made» here: the app would read this bottle as the one the material came in (v3/src/db/factory.ts).
const bottle: Rec = { ...old, id: BOTTLE, user_id: null, material_id: PURE, description: `${old.description} Hecho desde el Sandalmysore puro de Maese Lab (${SAID}).` };

writeTable(join(OUT, "lab_materials.csv"), ["id", "user_id", "material_id"], [{ id: uuidFor(`tengo:tanda100:${PURE}`), user_id: null, material_id: PURE }]);
writeTable(join(OUT, "lab_dilutions.csv"), Object.keys(old), [bottle]);
writeTable(join(OUT, "lab_dilution_diluents.csv"), Object.keys(oldDiluents[0]), oldDiluents.map((d) => ({ ...d, id: uuidFor(`tanda100:${BOTTLE}:${d.diluent_id}`), dilution_id: BOTTLE })));
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], [
  { table: "materials", id: PURE, column: "name", before: "Sandalmysore Core", after: "Sandalmysore Core (Maese Lab)" },
  { table: "materials", id: PURE, column: "supplier", before: "", after: "Maese Lab" },
  { table: "materials", id: PURE, column: "product", before: "", after: "Sandal Mysore Core" },
  { table: "materials", id: PURE, column: "product_url", before: "", after: "https://maeselab.com/sandal-mysore-core/" },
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
| **Sandalmysore Core (Maese Lab)** | la que se creó en la app el 23-dic, sin tienda ni frascos | puro («neat») y el 50 % en etanol del 26-oct (49,7771 %; 7,034 g + 7,097 g) |

- **Tus fórmulas no cambian.** Las que usaron el 50 % en etanol siguen apuntando a la fila antigua del frasco, que queda archivada: se ve en ellas, pero no se ofrece para pesar.
- **IFRA, familia y uso:** los del Sandalmysore Core común, igual que tu otra ficha.
- **Pureza:** vacía. La tienda dice «PUREZA 100%», pero no hay ensayo del fabricante; cuenta como puro.
- **No se sabe:** el lote, la fecha de compra ni la casa que lo fabrica.
`,
  "utf8",
);
console.log(`Tanda 100: 1 ficha completada, 1 frasco, 1 archivado. ${OUT}/informe.md`);
