/**
 * Batch 98 (2026-12-21; first named 97, which batch 97-archivar-tocoferol of PR #176 also took): into YOUR ACCOUNT, never into the common data. Your materials that are still there twice,
 * the repeated copy archived (status «archived»): it stays, and the formulas that use it still work, but no search
 * offers it any more (PR #177: before it, archived ones were still offered).
 * - Your second Bulgarian geranium absolute: made in the app on 2026-12-21, with no «I have it», bottle or weighing.
 *   The one of batch 89 keeps your bottle (BTL-000103) and your 4 weighings. It is why batch 89 failed
 *   («lab_materials_once»): that one already has its «I have it».
 * - Your Tocopherol (vitamin E) of Maese Lab, from 2026-12-04, with no bottle or weighing: the other one, made in the
 *   app on 2026-11-11, has your bottle and 4 weighings, so it stays, and gets the «I have it» this one had.
 *
 * Cell by cell (cambiar.csv), only where the cell is still empty: a status you set in the app stays.
 *
 *   node migracion-v3/tanda-98-archivar-repetidos.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/98-archivar-repetidos";
const ASKED =
  "el usuario (orko kill), 2026-12-21 18:47 UTC: «archiva borra todo lo que son duplicados … yo creo que están como instancia de que lo tengo y no sé por qué hay 2 instancias de los materiales. Entonces, todo lo que son duplicados y estas cosas se echa el benzoisalicilate igual, la vitamina E creo que también»";
const GERANIUM_APP = "1aeb05a1-4a25-474f-a2b8-9aa9556fe79e"; // Bulgarian geranium absolute, hecho en la app el 2026-12-21, vacío
const TOCOPHEROL_MAESE = "8a4fec3a-bd2a-5863-b55e-d266010f6e78"; // Tocopherol (Maese Lab), 2026-12-04, sin frasco ni pesadas
const TOCOPHEROL_KEPT = "7e7126d0-5cd6-4b4b-a017-aa5b5f7cde21"; // Tocopherol, hecho en la app el 2026-11-11: frasco y 4 pesadas

mkdirSync(OUT, { recursive: true });
const changes: Record<string, Cell>[] = [
  { table: "materials", id: GERANIUM_APP, column: "status", before: "", after: "archived" },
  { table: "materials", id: TOCOPHEROL_MAESE, column: "status", before: "", after: "archived" },
];
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
writeTable(join(OUT, "lab_materials.csv"), ["id", "user_id", "material_id"], [
  // «tanda97» stays in the key: the row was loaded into your account with this id before the batch was renumbered.
  { id: uuidFor(`tengo:tanda97:${TOCOPHEROL_KEPT}`), user_id: null, material_id: TOCOPHEROL_KEPT },
]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 98 · Archivar tus materiales repetidos: el segundo geranio búlgaro y el segundo Tocopherol

*Generada por \`migracion-v3/tanda-98-archivar-repetidos.ts\` (2026-12-21). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=98-archivar-repetidos\`.*

**Por qué:** ${ASKED}.

| Material | Qué es | Cambio |
|---|---|---|
| Bulgarian geranium absolute (Maese Lab), hecho en la app el 2026-12-21 | Sin «lo tengo», sin frasco y sin pesadas. El de la tanda 89 tiene tu frasco (BTL-000103) y 4 pesadas, y se queda | estado: (vacío) → archived |
| Tocopherol (vitamin E) (Maese Lab), del 2026-12-04 | Sin frasco y sin pesadas. El otro, hecho en la app el 2026-11-11, tiene tu frasco y 4 pesadas, y se queda | estado: (vacío) → archived |
| Tocopherol (vitamin E), el que se queda | No tenía «lo tengo» | «lo tengo» |

- **Archivar no borra:** las fórmulas que los usen siguen igual. Con la PR #177 ya no salen en ningún buscador; en Materiales, con el filtro «Archived».
- **Ya archivados, nada que hacer:** los dos Benzyl salicylate viejos (sin común de base), el segundo Mugwort y la Paradisamide de muestra (tanda 84). Dejan de salir con la PR #177.
- **Solo si el estado sigue vacío:** si le pusiste uno en la app, se queda el tuyo.
- **La tanda 89 no se carga:** su único efecto, el «lo tengo» de tu geranio búlgaro, ya estaba en tu cuenta.
`,
);
