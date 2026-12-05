/**
 * Batch 84 (2026-12-05): into YOUR ACCOUNT, never into the common data. Two materials of yours that
 * repeat another, archived (status «archived»): they stay, and the formulas that use them still work,
 * but they leave the palette (V3-123) and are no longer offered as what you have.
 * - Your second Mugwort (Maese Lab), from batch 31: the same name, shop and product as the one of
 *   batch 8, which keeps your bottle at 10 % of 2026-10-10; batch 76 gave the bottle in ethanol back
 *   to your wormwood, so this one has none.
 * - «casis», a provisional you typed in the app: the user, 2026-12-05, «Cassis is casis base»; your
 *   Cassis Base 345 B is the material.
 * - Your Paradisamide sample (Perfumiarz (muestra), batch 8): the user, 2026-12-05, «Las muestras las
 *   puedes quitar y paradisamide tengo el de normal»; the one of batch 66 stays.
 *
 * Cell by cell (cambiar.csv), only where the cell is still empty: a status you set in the app stays.
 *
 *   node migracion-v3/tanda-84-archivar-repetidos.ts
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";

const OUT = "migracion-v3/tandas/84-archivar-repetidos";
const ASKED = "el usuario, 2026-12-05, en el hilo «Arreglar la paleta y exportarla legible»: «revisar antes todos los materiales por consistencia a ver si de verdad los tengo y cortar duplicados»";
const MUGWORT_31 = "bdc4ce59-deae-5aa1-9a32-5d090ac9b1d4"; // Mugwort (Maese Lab), tanda 31, sin frasco desde la 76
const CASIS = "19dc175a-a09a-4c42-97f2-0c6cf0f4dfe3"; // «casis», provisional creado en la app
const PARADISAMIDE_SAMPLE = "24699f59-f4ff-5a5e-b7b6-2d9472a5dc66"; // Paradisamide, Perfumiarz (muestra), tanda 8

const changes: Record<string, Cell>[] = [
  { table: "materials", id: MUGWORT_31, column: "status", before: "", after: "archived" },
  { table: "materials", id: CASIS, column: "status", before: "", after: "archived" },
  { table: "materials", id: PARADISAMIDE_SAMPLE, column: "status", before: "", after: "archived" },
];
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 84 · Archivar tus materiales repetidos: el segundo Mugwort, «casis» y la Paradisamide de muestra

*Generada por \`migracion-v3/tanda-84-archivar-repetidos.ts\` (2026-12-05). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-pendientes.ts\` o con \`cargar-laboratorio.ts <correo> --nube --tanda=84-archivar-repetidos\`. Aprobada el 2026-12-05 («Aprobar la 84»; la Paradisamide de muestra, «Las muestras las puedes quitar y paradisamide tengo el de normal»).*

**Por qué:** ${ASKED}; sobre «casis»: «Cassis is casis base»; y «Las muestras las puedes quitar y paradisamide tengo el de normal».

| Material | Qué es | Cambio |
|---|---|---|
| Mugwort (Artemisia vulgaris), essential oil (Maese Lab), de la tanda 31 | Igual que el de la tanda 8 (mismo nombre, tienda y producto). El de la 8 conserva tu frasco al 10 % del 2026-10-10; este se quedó sin frasco cuando la tanda 76 devolvió el de etanol al ajenjo | estado: (vacío) → archived |
| casis | Provisional que escribiste en la app; es tu Cassis Base 345 B | estado: (vacío) → archived |
| Paradisamide (Perfumiarz (muestra)), de la tanda 8 | La muestra; tienes la normal, la de la tanda 66, que se queda | estado: (vacío) → archived |

- **Archivar no borra:** las fórmulas que los usen siguen igual. Salen de la paleta (V3-123).
- **Solo si el estado sigue vacío:** si le pusiste uno en la app, se queda el tuyo.
- **Fuera de esta tanda,** porque se crearon en la app y su id no está en el repositorio: el segundo Tocopherol (el que no es de Maese Lab). Se archiva desde su ficha, en «Status».
`,
);
