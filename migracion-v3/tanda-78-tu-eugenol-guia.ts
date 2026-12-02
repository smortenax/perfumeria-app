/**
 * Batch 78 (2026-12-02): into YOUR ACCOUNT. Your Eugenol 98 % (Maese Lab): the 2 % that is not eugenol, by
 * what documents of natural eugenol declare of the IFRA-restricted materials in it (proposal of the session,
 * in the line of V3-121, which the user has to approve). The user, 2026-12-02: «Abre cada URL y comprueba que
 * el documento dice lo que Gemini afirma»; batch 73 left Eugenol 98 % out because the app has no clove oil.
 *
 * Read on 2026-12-02 (the PDF's text, in the browser of the user's PC):
 * - De Hekserij, SDS 23057 «Eugenol» (natural; version 2.0, revision 11/26/2024), page 2, section 3: Eugenol
 *   97-53-0 «90»; «Isoeugenol CAS-No.: 5932-68-3 … < 1».
 * - Madar Corporation, «EUGENOL» dossier of batch 4441004 (eugenol from clove oil by distillation and
 *   rectification, page 6), page 4 «FRAGRANCE ALLERGENS» (04/10/2023): «Eugenol 97-53-0 100%», «Isoeugenol
 *   97-54-1 0.02%», «Content values are given as an average of recently delivered batches»; page 7, IFRA
 *   certificate (18/08/2023): «IFRA restricted materials: <eugenol – 100%, methyl eugenol - <0.01%>».
 *
 * Isoeugenol takes the highest bound (< 1 %, Hekserij); methyl eugenol, Madar's (< 0.01 %). Batch 8's
 * «Sin identificar» row keeps its id and becomes isoeugenol; methyl eugenol is a new row. Literature: bounded,
 * never within (V3-7). Approved with `aprobar.ts --cuenta`, loaded with
 * `cargar-laboratorio.ts <your email> --nube --tanda=78-tu-eugenol-guia`.
 *
 *   node migracion-v3/tanda-78-tu-eugenol-guia.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/78-tu-eugenol-guia";
const SAID = "the user, 2026-12-02: «Abre cada URL y comprueba que el documento dice lo que Gemini afirma»; proposal of the session in the line of V3-121, to approve";
const NOT_OURS = "a public document of natural eugenol from another supplier, not of the bottle bought (Maese Lab «Eugenol 98 %», https://maeselab.com/eugenol-98/); found by Gemini, opened and read by Claude on 2026-12-02";
type Rec = Record<string, Cell>;
const BASE = process.env.BASE ?? "4ba286f";
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const HEADER = ["id", "material_id", "owner_id", "component_id", "component_cas", "component_name", "amount_kind", "value", "min", "max", "authority", "source"];

const batch8 = parseCsvRecords(show("migracion-v3/tandas/8-tu-version/material_components.csv")) as Rec[];
const row = batch8.filter((x) => String(x.id).startsWith("4eec0e17-"));
if (row.length !== 1 || !String(row[0].material_id).startsWith("8da0e7e4-") || row[0].component_name !== "Sin identificar") throw new Error("4eec0e17: no es el «Sin identificar» del Eugenol 98 %");
const base = Object.fromEntries(HEADER.map((h) => [h, row[0][h] ?? null])) as Rec;
const out: Rec[] = [
  {
    ...base, owner_id: null, component_id: null, component_cas: "97-54-1", component_name: "Isoeugenol", amount_kind: "max", value: "0.01", authority: "literature",
    source: `De Hekserij, SDS 23057 «Eugenol» (natural, version 2.0, revision date 11/26/2024), https://www.hekserij.nl/resize/SDS%2023057%20Eugenol.pdf/sds-23057-eugenol-nat-pdf.pdf, page 2, section 3: «Isoeugenol CAS-No.: 5932-68-3 … < 1»; Madar Corporation, EUGENOL batch 4441004, https://avenalab.com/images/0001DOKUMENTACIJA/COA2027/Eugenol_-_4441004_All_docs.pdf, page 4: «Isoeugenol 97-54-1 0.02%» (average of recently delivered batches); the highest bound is taken; ${NOT_OURS}. ${SAID}. Replaces batch 8's «Sin identificar» (V3-29). Batch 78`,
  },
  {
    id: uuidFor(`comp:tanda78:${row[0].material_id}:93-15-2`), material_id: row[0].material_id, owner_id: null, component_id: null, component_cas: "93-15-2", component_name: "Methyl eugenol",
    amount_kind: "max", value: "0.0001", min: null, max: null, authority: "literature",
    source: `Madar Corporation, IFRA certificate of EUGENOL (batch 4441004, 18/08/2023, IFRA 51), https://avenalab.com/images/0001DOKUMENTACIJA/COA2027/Eugenol_-_4441004_All_docs.pdf, page 7: «IFRA restricted materials: <eugenol – 100%, methyl eugenol - <0.01%>»; ${NOT_OURS}. ${SAID}. Batch 78`,
  },
];
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), HEADER, out);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 78 · Tu Eugenol 98 %: lo que no es eugenol, por documentos de eugenol natural (propuesta)

*Generada por \`migracion-v3/tanda-78-tu-eugenol-guia.ts\` sobre \`${BASE}\`. De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=78-tu-eugenol-guia\`.*

**Por qué:** la tanda 73 dejó fuera el Eugenol 98 % porque la app no tiene aceite de clavo. Dos documentos de eugenol natural de otros proveedores dicen qué traen de lo que IFRA regula. **Es una propuesta de la sesión** en la línea de V3-121 (una guía donde falta el documento del frasco): apruébala o recházala.

**Qué:** el «Sin identificar» de la tanda 8 (V3-29) pasa a ser:

- Isoeugenol, como mucho 1 %: la ficha de seguridad de eugenol natural de De Hekserij, «< 1» (Madar da 0,02 %, media de lotes; se toma la cota más alta).
- Metil eugenol, como mucho 0,01 %: el certificado IFRA de Madar, «methyl eugenol - <0.01%».

Es literatura: sale **acotado, nunca dentro**. El resto del 2 % no está en ningún documento y no es materia regulada según el certificado de Madar.

**No cambia la cumarina natural:** los dos documentos de cumarina que trajo Gemini son de cumarina sintética (Avena Chem: «Synthetic, India»; Madar: «Coumarin Chinese», por síntesis de Perkin) y el tercero es el estándar IFRA, que la app ya tiene. Sigue pidiendo el certificado de Maese.
`,
  "utf8",
);
console.log(`Tanda 78: ${out.length} filas.`);
