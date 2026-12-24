/**
 * Batch 102 (2026-12-24): into YOUR ACCOUNT, never into the common data. What the IFRA certificate of your
 * Cuir Base 184028 E says it contains (PROPOSAL of the session: the user has to approve it).
 *
 * The audit of his nine perfumes, 2026-12-24: the panel gave no constituents for Cuir Base, so in the perfume for
 * Juan the 5.2 % of styrax oil it carries was not added to the styrax of NaturalCuir. With both leathers at their
 * most and no alcohol the panel read 82 % of the styrax ceiling (0.64 %) and it is 107 %.
 *   - The certificate's 12.3076 % for category 4 is 0.64 % / 5.2 %: the ceiling comes out of the constituent and
 *     is not written twice.
 * Left out: the PAH markers (0.0003 ppm), which the certificate gives as a total and not as a substance.
 *
 *   node migracion-v3/tanda-102-cuir-base.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/102-cuir-base";
type Rec = Record<string, Cell>;

const CUIR_BASE = "425ac9b8-de52-5464-978e-77b7a3f9a4d8"; // batch 96
const DOCUMENT = "Firmenich, IFRA 51 certificate («CUIR BASE 184028 E», revised 25-Aug-2023, issued 25-Oct-2023), https://perfumiarz.com/cdn/shop/files/W03263_IFRA_10-23.pdf";

/** CAS, name, fraction, the certificate's line. */
const CONSTITUENTS: ReadonlyArray<readonly [string, string, string, string]> = [
  ["1604-28-0", "6-methyl-3,5-heptadienone", "0.000002", "6-METHYL-3,5-HEPTADIENONE 1604-28-0 0.0002 %"],
  ["100-52-7", "Benzaldehyde", "0.000365", "BENZALDEHYDE 100-52-7 0.0365 %"],
  ["100-51-6", "Benzyl alcohol", "0.000812", "BENZYL ALCOHOL 100-51-6 0.0812 %"],
  ["120-51-4", "Benzyl benzoate", "0.000003", "BENZYL BENZOATE 120-51-4 0.0003 %"],
  ["103-41-3", "Benzyl cinnamate", "0.004008", "BENZYL CINNAMATE 103-41-3 0.4008 %"],
  ["515-69-5", "Bisabolol", "0.00006", "BISABOLOL 515-69-5 0.0060 %"],
  ["99-49-0", "Carvone", "0.000008", "CARVONE 99-49-0 0.0008 %"],
  ["97-42-7", "Carvyl acetate", "0.000002", "CARVYL ACETATE 97-42-7 0.0002 %"],
  ["11028-42-5", "Cedrene", "0.00275", "CEDRENE 11028-42-5 0.2750 %"],
  ["104-55-2", "Cinnamic aldehyde", "0.000403", "CINNAMIC ALDEHYDE 104-55-2 0.0403 %"],
  ["104-54-1", "Cinnamyl alcohol", "0.051101", "CINNAMYL ALCOHOL 104-54-1 5.1101 %"],
  ["5392-40-5", "Citral", "0.000003", "CITRAL 5392-40-5 0.0003 %"],
  ["91-64-5", "Coumarin", "0.000002", "COUMARIN 91-64-5 0.0002 %"],
  ["140-67-0", "Estragole", "0.000013", "ESTRAGOLE 140-67-0 0.0013 %"],
  ["97-53-0", "Eugenol", "0.00003", "EUGENOL 97-53-0 0.0030 %"],
  ["4602-84-0", "Farnesol", "0.000003", "FARNESOL 4602-84-0 0.0003 %"],
  ["98-01-1", "Furfural", "0.000002", "FURFURAL 98-01-1 0.0002 %"],
  ["106-24-1", "Geraniol", "0.000047", "GERANIOL 106-24-1 0.0047 %"],
  ["97-54-1", "Isoeugenol", "0.000021", "ISOEUGENOL 97-54-1 0.0021 %"],
  ["78-59-1", "Isophorone", "0.000002", "ISOPHORONE VIA NAT & SYNTH 78-59-1 0.0002 %"],
  ["475-20-7", "Longifolene", "0.00002", "LONGIFOLENE 475-20-7 0.0020 %"],
  ["93-15-2", "Methyleugenol", "0.000304", "METHYLEUGENOL 93-15-2 0.0304 %"],
  ["122-78-1", "Phenylacetaldehyde", "0.000005", "PHENYLACETALDEHYDE 122-78-1 0.0005 %"],
  ["2785-87-7", "Propylguaiacol", "0.000075", "PROPYLGUAIACOL 2785-87-7 0.0075 %"],
  ["8024-01-9", "Styrax oil", "0.052", "STYRAX OIL 8024-01-9 5.2000 %"],
  ["546-80-5", "Thuyone", "0.000052", "THUYONE 546-80-5 0.0052 %"],
];

const components = CONSTITUENTS.map(([cas, name, value, line]): Rec => ({
  id: uuidFor(`comp:tanda102:${CUIR_BASE}:${cas}`), material_id: CUIR_BASE, owner_id: null, component_id: null, component_cas: cas, component_name: name,
  amount_kind: "max", value, min: null, max: null, authority: "product",
  source: `${DOCUMENT}, table of restricted substances: «${line}»; linked by Perfumiarz on the product's page; read 2026-12-24 from SHRPA's copy; batch 102`,
}));

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), ["id", "material_id", "owner_id", "component_id", "component_cas", "component_name", "amount_kind", "value", "min", "max", "authority", "source"], components);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 102 · Lo que lleva tu Cuir Base según su certificado (propuesta)

*Generada por \`migracion-v3/tanda-102-cuir-base.ts\` (2026-12-24). De tu cuenta y **sin aprobar**. Con tu sí: \`aprobar.ts --cuenta 102-cuir-base "…"\`, se añade a \`cargar-pendientes.ts\` y la cargas desde tu PC.*

**Por qué:** el panel no sabía qué lleva el **Cuir Base 184028 E** y no sumaba su 5,2 % de estoraque al del NaturalCuir. Salió en la auditoría de tus perfumes, en el de Juan.

- **Qué entra:** ${components.length} constituyentes con su máximo, del certificado de Firmenich que enlaza Perfumiarz.
- **Su tope en perfume (categoría 4):** ninguno antes, 12,3 % ahora: 0,64 % de estoraque entre el 5,2 % que lleva.
- **Es del producto, no de tu lote.**
- **Seguirá saliendo un aviso pendiente:** la isoforona (0,0002 %). IFRA solo la admite si viene de un natural, y el certificado dice «via nat & synth».
- **Fuera:** los marcadores de PAH (0,0003 ppm), que el certificado da como total.
`,
  "utf8",
);
console.log(`Tanda 102: ${components.length} constituyentes. ${OUT}/informe.md`);
