/**
 * Batch 97 (2026-12-21): into YOUR ACCOUNT, never into the common data. Your second Tocopherol, archived (status
 * «archived», as batch 84 did): it was made in the app without a shop, and your Maese Lab one (batch 58) is the one you
 * have. It stays for the formulas that use it; it is no longer offered in the searches.
 *
 * The user, 2026-12-21: «todo lo que son duplicados y estas cosas se echa … la vitamina E creo que también».
 * Cell by cell (cambiar.csv), only where the cell is still empty: a status you set in the app stays.
 *
 *   node migracion-v3/tanda-97-archivar-tocoferol.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";

const OUT = "migracion-v3/tandas/97-archivar-tocoferol";
const SAID = "el usuario, 2026-12-21: «todo lo que son duplicados y estas cosas se echa … la vitamina E creo que también»";
// Tocopherol (vitamin E), without a shop, made in the app: its id from SHRPA's nightly copy of the account (sources/app/, 2026-12-19).
const id = "7e7126d0-5cd6-4b4b-a017-aa5b5f7cde21";
const changes: Record<string, Cell>[] = [{ table: "materials", id, column: "status", before: "", after: "archived" }];
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 97 · Archivar tu segundo tocoferol

*Generada por \`migracion-v3/tanda-97-archivar-tocoferol.ts\` (2026-12-21). De tu cuenta: se aprueba con \`--cuenta\` y se carga con \`cargar-laboratorio.ts <correo> --nube --tanda=97-archivar-tocoferol\`.*

**Por qué:** ${SAID}.

| Material | Qué es | Cambio |
|---|---|---|
| Tocopherol (vitamin E), sin tienda | Creado en la app; tu tocoferol es el de Maese Lab (tanda 58), que se queda | estado: (vacío) → archived |

- **Archivar no borra:** las fórmulas que lo usen siguen igual. Desde esta fecha, lo archivado ya no sale en los buscadores.
`,
);
console.log(`Tanda 97: ${id} archivado.`);
