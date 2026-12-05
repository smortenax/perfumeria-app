/**
 * Batch 85 (2026-12-05): into YOUR ACCOUNT, never into the common data. Your Benzyl salicylate.
 *
 * The user, 2026-12-05: «Benzil sí que tengo material en la última fórmula lo usé». Until now the app
 * had it only as two provisionals that batch 10 made from your old formulas (v1: Zara tabaco; v2:
 * GuiAaa, guia), with no data, no IFRA and twice: «cortar duplicados como salicilato de bencilo».
 * - A version of yours on the common Benzyl salicylate (CAS 118-58-1, Maese Lab's sheet), marked
 *   «I have it»: it lends its data, its IFRA and its EU allergen entry.
 * - The two provisionals, archived (status, only where still empty): your old formulas still open
 *   with them, but they leave your library's list and the palette (V3-123).
 *
 *   node migracion-v3/tanda-85-tu-salicilato-de-bencilo.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const TANDA = "85";
const OUT = "migracion-v3/tandas/85-tu-salicilato-de-bencilo";
const SAID = "el usuario, 2026-12-05: «Benzil sí que tengo material en la última fórmula lo usé»";
const COMMON = "4e08728b-6ff8-51d7-a6b0-a4b132984a33"; // Benzyl salicylate, común
const PROVISIONALS = [
  ["fig:1193", uuidFor("provisional-formulas:fig:1193"), "de la v1: Zara tabaco v2 y v3"],
  ["v2:M04261", uuidFor("provisional-formulas:v2:M04261"), "de la v2: GuiAaa y guia"],
] as const;
type Rec = Record<string, Cell>;
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const materialsText = execSync(`git show ${BASE}:v3/datos/materials.csv`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const header = materialsText.slice(0, materialsText.indexOf("\n")).split(",");
const c = (parseCsvRecords(materialsText) as Rec[]).find((m) => m.id === COMMON && !m.owner_id);
if (!c || c.cas !== "118-58-1") throw new Error(`${COMMON}: no es el Benzyl salicylate común de ${BASE}`);

const id = uuidFor(`tuya:tanda${TANDA}:benzyl-salicylate`);
const version: Rec = {
  ...Object.fromEntries(header.map((h) => [h, null])),
  id, owner_id: null, name: "Benzyl salicylate", kind: c.kind, solvent: false, aliases: ["Salicilato de bencilo"], other_cas: [], disputed_fields: [],
  category_id: c.category_id, based_on_id: c.id,
  notes: "Your bottle: the shop is not recorded. Your old formulas used it as a provisional (batch 10), archived in batch 85.",
  sources: `${SAID}.`,
};
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "materials.csv"), header, [version]);
writeTable(join(OUT, "lab_materials.csv"), ["id", "user_id", "material_id"], [{ id: uuidFor(`tengo:tanda${TANDA}:${id}`), user_id: null, material_id: id }]);
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], PROVISIONALS.map(([, pid]) => ({ table: "materials", id: pid, column: "status", before: "", after: "archived" })));
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 85 · Tu Benzyl salicylate, de verdad

*Generada por \`migracion-v3/tanda-85-tu-salicilato-de-bencilo.ts\` sobre \`${BASE}\` (2026-12-05). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-pendientes.ts\` o con \`cargar-laboratorio.ts <correo> --nube --tanda=${OUT.split("/").pop()}\`. Aprobada el 2026-12-05 («Aprobar la 85»).*

**Por qué:** ${SAID}. Hasta hoy la app solo lo tenía como dos provisionales que la tanda 10 creó desde tus fórmulas viejas: sin datos, sin IFRA y repetidos.

| Qué | Cambio |
|---|---|
| **Benzyl salicylate** (tuyo, nuevo) | Versión tuya del común (CAS 118-58-1, ficha de Maese Lab), con «lo tengo». Hereda sus datos, su IFRA y su entrada de alérgenos de la UE. La tienda no se sabe. |
${PROVISIONALS.map(([key, , from]) => `| Benzyl salicylate provisional (${key}, ${from}) | estado: (vacío) → archived |`).join("\n")}

- **Tu última fórmula:** si su línea de Benzyl salicylate es la provisional (sin CAS en la ficha), cámbiala por la tuya nueva; si no, IFRA y los alérgenos no la cuentan. Desde aquí no veo tus fórmulas.
- **Archivar no borra:** las fórmulas viejas siguen abriéndose con su línea.
`,
);
