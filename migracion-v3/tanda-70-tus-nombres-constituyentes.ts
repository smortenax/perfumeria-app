/**
 * Batch 70 (2026-12-01): into YOUR ACCOUNT, never into the common data. A CAS (or a material) for the
 * constituents of your documents that IFRA could not read: they had only a name, and a name-only
 * constituent counts as «no data» (V3-29), so the material never closed. The user, 2026-11-30, asked
 * for «tener todo ifra de materiales usados en orden»; this is step 2 of the plan of that thread.
 *
 * Each row of batches 28, 31 and 40 comes back whole, with the same id (the load upserts it), and only
 * component_cas or component_id filled. Its source keeps the document's quote and adds where the CAS
 * comes from, of three kinds, said in each row:
 * - «document»: the CAS is printed in the same document, next to the name (Orris Givco's SDS).
 * - «app»: a common molecule or natural of the app goes by that name (its CAS, or the material itself).
 * - «inference»: the session's reading, not evidence (CLAUDE.md): said as such, with what changes if wrong.
 * Left as they are: Lyratol and a-Thujene (mugwort; no source for a CAS here), and the «Sin identificar»
 * of the natural isolates of batch 8 (V3-29: only a document of the product closes them).
 * Approved with `aprobar.ts --cuenta`, loaded with
 * `cargar-laboratorio.ts <your email> --nube --tanda=70-tus-nombres-constituyentes`.
 *
 *   node migracion-v3/tanda-70-tus-nombres-constituyentes.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";

const OUT = "migracion-v3/tandas/70-tus-nombres-constituyentes";
type Rec = Record<string, Cell>;
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const HEADER = ["id", "material_id", "owner_id", "component_id", "component_cas", "component_name", "amount_kind", "value", "min", "max", "authority", "source"];

type Fix = { batch: string; row: string; name: string; cas?: string; material?: string; why: string };
const PINENE = "inference: «Pinene» without isomer, read as alpha-pinene (80-56-8); IFRA's only standard on it (Pinacea derivatives, a specification) does not reach a non-Pinaceae material, and beta-pinene (127-91-3) would give the same";
const FIXES: Fix[] = [
  // Orris Givco (Perfumiarz): the SDS prints the CAS beside each name.
  { batch: "28-documentos-tus-botes", row: "232a9496-", name: "2,6,6-trimethyl-Bicyclo[3.1.1]hept-2-ene (= alpha-pinene)", cas: "80-56-8", why: "document: the same SDS line prints «80-56-8»" },
  { batch: "28-documentos-tus-botes", row: "bd1e386f-", name: "4-(2,6,6-Trimethylcyclohex-1-en-1-yl)but-3-en-2-one (= ionone beta)", cas: "14901-07-6", why: "document: the same SDS line prints «14901-07-6»" },
  { batch: "28-documentos-tus-botes", row: "c1ef3a3f-", name: "2,4-dimethyl-2-(1,1,4,4,-tetramethyltetralin-6-yl)-1,3-dioxolane", cas: "131812-67-4", why: "document: the same SDS line prints «131812-67-4»" },
  { batch: "28-documentos-tus-botes", row: "e6f03515-", name: "4-(2,6,6-trimethylcyclohex-2-ene-1-yl)-but-3-ene-2-one", cas: "127-41-3", why: "document: the same SDS line prints «127-41-3»" },
  { batch: "28-documentos-tus-botes", row: "f40d9c21-", name: "6-Methyl-2-(4-methylcyclohex-3(1)-enyl)hept-2,5(1)-diene", cas: "17627-44-0", why: "document: the same SDS line prints «17627-44-0»" },
  { batch: "28-documentos-tus-botes", row: "1fa33f44-", name: "CITRONELLOL ISOMERS", cas: "106-22-9", why: "app: the common molecule Citronellol (106-22-9); IFRA's citronellol standard also lists 26489-01-0, the other isomer, so either counts the same" },
  { batch: "28-documentos-tus-botes", row: "4d795b57-", name: "JUNIPERUS VIRGINIANA OIL", material: "325c5b31-8c77-54ed-8c1f-a9a0dbe145d3", why: "app: the common natural «Cedarwood, essential oil» of Juniperus virginiana" },
  { batch: "28-documentos-tus-botes", row: "77630f48-", name: "PINENE", cas: "80-56-8", why: PINENE },
  // Wormwood Oil, myrrh and Ambrarome (Perfumiarz allergen declarations).
  { batch: "28-documentos-tus-botes", row: "461c66cf-", name: "Beta-Carophyllene", cas: "87-44-5", why: "app: the common molecule Beta-caryophyllene (87-44-5); «Carophyllene» is the document's misspelling" },
  { batch: "28-documentos-tus-botes", row: "c1003f4d-", name: "Pinene", cas: "80-56-8", why: PINENE },
  { batch: "28-documentos-tus-botes", row: "07e077af-", name: "Pinene", cas: "80-56-8", why: PINENE },
  { batch: "28-documentos-tus-botes", row: "df909485-", name: "Pinene", cas: "80-56-8", why: PINENE },
  // Auranone (Perfumiarz SDS).
  { batch: "28-documentos-tus-botes", row: "8a7dbe73-", name: "OXACYCLOHEXADECEN-2-ONE", cas: "111879-80-2", why: "app and inference: the common molecule Habanolide (111879-80-2) is oxacyclohexadecen-2-one; the SDS gives only the name and a REACH number. No IFRA standard either way" },
  // Timbersilk (Fraterworks).
  { batch: "40-timbersilk", row: "de93d432-", name: "Iso gamma (OTNE isomer)", cas: "54464-57-2", why: "inference: an OTNE isomer; IFRA's OTNE standard lists four CAS (54464-57-2, 54464-59-4, 68155-66-8, 68155-67-9) in one group, so whichever it is counts the same; Timbersilk already counts as OTNE whole (V3-113)" },
  // Mugwort (Maese Lab): two of the four names have a common molecule.
  { batch: "31-tu-artemisa-vulgaris", row: "86d390bc-", name: "Camphor", cas: "76-22-2", why: "app: the common data print «Camphor» with 76-22-2 in other documents (the Chamomile Maroc SDS, batch 2)" },
  { batch: "31-tu-artemisa-vulgaris", row: "b26659cc-", name: "1,8-Cineol", cas: "470-82-6", why: "app: the common molecule Eucalyptol, alias «1,8-cineole» (470-82-6)" },
];

const out: Rec[] = [];
const lines: string[] = [];
for (const f of FIXES) {
  const rows = (parseCsvRecords(show(`migracion-v3/tandas/${f.batch}/material_components.csv`)) as Rec[]).filter((r) => String(r.id).startsWith(f.row));
  if (rows.length !== 1) throw new Error(`${f.batch} ${f.row}: ${rows.length} filas`);
  const r = rows[0];
  if (r.component_name !== f.name) throw new Error(`${f.batch} ${f.row}: «${r.component_name}», no «${f.name}»`);
  if (r.component_cas || r.component_id) throw new Error(`${f.batch} ${f.row}: ya tiene CAS o material`);
  out.push({
    ...Object.fromEntries(HEADER.map((h) => [h, r[h] ?? null])),
    owner_id: null,
    component_cas: f.cas ?? null,
    component_id: f.material ?? null,
    // A row that names a material carries no name of its own (material_components_what).
    component_name: f.material ? null : r.component_name,
    source: `${f.material ? `«${r.component_name}» in the document. ` : ""}${r.source}; ${f.cas ? `CAS ${f.cas}` : `material ${f.material}`} added by batch 70 (${f.why})`,
  });
  lines.push(`| ${f.batch.split("-")[0]} | ${f.name} | ${f.cas ?? "material común"} | ${f.why.split(":")[0]} |`);
}
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), HEADER, out);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 70 · Un CAS para los constituyentes que IFRA no leía, en tu cuenta

*Generada por \`migracion-v3/tanda-70-tus-nombres-constituyentes.ts\` sobre \`${BASE}\`. De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=70-tus-nombres-constituyentes\`.*

**Por qué:** el usuario, 2026-11-30: «es mas importante el tema de tener todo ifra de materiales usados en orden». Un constituyente con solo un nombre cuenta como «sin datos» (V3-29), y el material nunca cierra.

**Qué:** ${out.length} filas de las tandas 28, 31 y 40 vuelven enteras, con el mismo id, y solo con el CAS (o el material común) relleno. La fuente conserva la frase del documento y añade de dónde sale el CAS: del **documento** (la misma línea de la SDS lo imprime), de la **app** (una molécula o un natural común con ese nombre) o una **inferencia** de la sesión, dicha como tal.

| Tanda | Nombre en el documento | CAS | De dónde |
|---|---|---|---|
${lines.join("\n")}

**Lo que cambia** (auditoría de una gota en 2 g, \`v3/scripts/auditoria-ifra.test.ts\`): cierran Wormwood Oil, Auranone, Orris Givco, la mirra, Ambrarome y Timbersilk (de «desconocido» a resuelto). La artemisa sigue abierta: Lyratol y a-Thujene no tienen CAS en ninguna fuente de aquí.

**Lo que no toca:** el «Sin identificar» de tus isolados naturales (tanda 8: cumarina, eucaliptol, geraniol y eugenol; V3-29), que solo cierra un documento del producto; y el pachulí y el gálbano, que son comunes y van aparte.
`,
  "utf8",
);
console.log(`Tanda 70: ${out.length} filas en material_components.csv.`);
