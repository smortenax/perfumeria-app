/**
 * Batch 87 (2026-12-11): into YOUR ACCOUNT, never into the common data. Your two rockrose labdanums,
 * told apart.
 *
 * The user, 2026-12-11: «el jar seguro que solo tengo 2 instancias diferentes y no están ahora mismo del
 * todo bien diferenciados … el que viene factory al 50% y al 20%, el que está con tech, ese es el de
 * Marruecos. Y luego el otro … ese es el español». Both versions were called «Rockrose labdanum»:
 *   - Maese Lab's (batch 8): «Rockrose labdanum (Spain)», origin España (it had none).
 *   - Harrison Joseph's (batch 17): «Rockrose labdanum (Morocco)»; its origin, Marruecos, it had.
 *   - Its 20 % bottle of 28 Oct (batch 34) hangs from the factory bottle at 50 % in TEC that batch 86
 *     added: your list makes it from that one (BTL-000398 from BTL-000538, 0,395141 of it).
 * The old name stays among the other names (cargar-laboratorio.ts), so search still finds it. Each cell
 * changes only where it still says what it says now.
 *
 *   node migracion-v3/tanda-87-tus-dos-laudanos.ts
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/87-tus-dos-laudanos";
const SPAIN = "b444bde9-8e54-5a1f-a938-76a4a8567b15";
const MOROCCO = "e4a8bdb1-7271-55d2-9890-8097f156a769";
const MOROCCO_20 = "8d013deb-27b6-5130-916c-f7eff2c5b071";
const FACTORY_50 = uuidFor("frasco:lista:BTL-000538"); // batch 86
type Rec = Record<string, Cell>;
const changes: Rec[] = [
  { table: "materials", id: SPAIN, column: "name", before: "Rockrose labdanum", after: "Rockrose labdanum (Spain)" },
  { table: "materials", id: SPAIN, column: "origin", before: "", after: "España" },
  { table: "materials", id: MOROCCO, column: "name", before: "Rockrose labdanum", after: "Rockrose labdanum (Morocco)" },
  { table: "lab_dilutions", id: MOROCCO_20, column: "source_dilution_id", before: "", after: FACTORY_50 },
];
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 87 · Tus dos láudanos de jara, diferenciados

*Generada por \`migracion-v3/tanda-87-tus-dos-laudanos.ts\` (2026-12-11). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=87-tus-dos-laudanos\`, después de la 86.*

**Por qué:** el usuario, 2026-12-11: «el jar seguro que solo tengo 2 instancias diferentes y no están ahora mismo del todo bien diferenciados».

| Qué | Antes | Ahora |
|---|---|---|
| Tu láudano de Maese Lab | «Rockrose labdanum», sin origen | «Rockrose labdanum (Spain)», origen España |
| Tu láudano de Harrison Joseph | «Rockrose labdanum» (origen Marruecos) | «Rockrose labdanum (Morocco)» |
| Su frasco al 19,757 % del 28-oct | sin frasco de origen | hecho del frasco de fábrica al 50 % en TEC (tanda 86) |

El nombre viejo queda entre los otros nombres: «láudano», «jara» y «rockrose» siguen encontrándolos, y ahora también «España» o «Marruecos».
`,
  "utf8",
);
console.log(`Tanda 87: ${changes.length} cambios.`);
