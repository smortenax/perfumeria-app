/**
 * Batch 101 (2026-12-24): into YOUR ACCOUNT, never into the common data. What the IFRA certificates of three
 * of your Perfumiarz products say and the app did not have (PROPOSAL of the session: the user has to approve it).
 *
 * The user, 2026-12-24: «mi teoría es que hay algo que va mal ahora mismo en el panel de infra en detalle».
 * His BookTonic, through the engine: the cedrene read 2 % of its ceiling, because the 11 % of cedrene that IFF
 * declares in its Cedryl acetate was nowhere; with it, 17 %. Crossing the certificates Perfumiarz links
 * (SHRPA documents/index.csv) with the engine's ceilings gave the other two.
 *   - Cedryl acetate (IFF 00C00180): cedrene 11.0 %. Its 13.6 % for category 4 is 1.5 % / 11 %, so the ceiling
 *     comes out of the constituent and is not written twice.
 *   - Ginger Oil Fresh (IFF LMR 00071656): its own figures, over those borrowed from IFRA's annex by CAS.
 *   - Datilat (Symrise 611417): no restricted constituent; Symrise's own ceiling, 0.55 % (V3-39, P62).
 * Left out: the certificate that Perfumiarz links for Pyroprunat is of another product («PEROU BAUME RES 971716»).
 *
 *   node migracion-v3/tanda-101-certificados-ifra.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/101-certificados-ifra";
const LINKED = "linked by Perfumiarz on the product's page; read 2026-12-24 from SHRPA's copy; batch 101";
type Rec = Record<string, Cell>;

const CEDRYL = "781e274e-6778-5da8-a119-5e7affb721ee"; // batch 96
const GINGER = "bda01cb2-d8e2-5d09-8bb8-f493a6606d34"; // batch 66
const DATILAT = "97ae13bb-789c-5cfe-9674-f2bd8c250894"; // batch 8

const IFF_CEDRYL = "IFF, IFRA 51 certificate («CEDRYL ACETATE», 00C00180, October 15, 2024), https://perfumiarz.com/cdn/shop/files/Cedryl_Acetate_IFRA_original.pdf";
const IFF_GINGER = "IFF, IFRA 51 certificate («GINGER OIL FRESH MADAGASCAR LMR CSM», 00071656, February 28, 2025), https://perfumiarz.com/cdn/shop/files/H07131_IFRA_02-25.pdf";

/** material, CAS, name, fraction, the certificate, its line. */
const CONSTITUENTS: ReadonlyArray<readonly [string, string, string, string, string, string]> = [
  [CEDRYL, "11028-42-5", "Cedrene", "0.11", IFF_CEDRYL, "Cedrene 11028-42-5, 546-28-1, 469-61-4 11.0"],
  [GINGER, "5392-40-5", "Citral", "0.11", IFF_GINGER, "Citral 5392-40-5 11.0"],
  [GINGER, "106-22-9", "Citronellol", "0.011", IFF_GINGER, "Citronellol 106-22-9, 26489-01-0, 1117-61-9, 7540-51-4 1.1"],
  [GINGER, "4602-84-0", "Farnesol", "0.011", IFF_GINGER, "Farnesol 4602-84-0 1.1"],
  [GINGER, "106-24-1", "Geraniol", "0.011", IFF_GINGER, "Geraniol 106-24-1 1.1"],
  [GINGER, "11028-42-5", "Cedrene", "0.003", IFF_GINGER, "Cedrene 11028-42-5, 546-28-1, 469-61-4 0.3"],
  [GINGER, "55722-59-3", "3,7-Dimethyl-3,6-octadienal", "0.002", IFF_GINGER, "3,7-dimethyl-3,6-octadienal 55722-59-3 0.2"],
  [GINGER, "106-23-0", "Citronellal", "0.0008", IFF_GINGER, "Citronellal 106-23-0 0.08"],
  [GINGER, "150-84-5", "Citronellyl acetate", "0.0005", IFF_GINGER, "Citronellyl acetate 150-84-5, 141-11-7 0.05"],
  [GINGER, "97-54-1", "Isoeugenol", "0.0002", IFF_GINGER, "Isoeugenol 97-54-1 0.02"],
  [GINGER, "108-88-3", "Toluene", "0.0001", IFF_GINGER, "Toluene 108-88-3 0.01"],
  [GINGER, "97-53-0", "Eugenol", "0.00006", IFF_GINGER, "Eugenol 97-53-0 0.006"],
];

const components = CONSTITUENTS.map(([material, cas, name, value, document, line]): Rec => ({
  id: uuidFor(`comp:tanda101:${material}:${cas}`), material_id: material, owner_id: null, component_id: null, component_cas: cas, component_name: name,
  amount_kind: "max", value, min: null, max: null, authority: "product", source: `${document}, page 1: «${line}»; ${LINKED}`,
}));
const regulations: Rec[] = [
  {
    id: uuidFor(`reg:tanda101:${DATILAT}:4`), material_id: DATILAT, owner_id: null, regime: "manufacturer", category: "4", kind: "max", max_value: "0.0055",
    group_key: null, requirement: null, authority: "product",
    source: `Symrise, IFRA certificate («DATILAT», 611417, 21-Sep-2023), https://perfumiarz.com/cdn/shop/files/E04005_IFRA_11-23-1.pdf, page 1: «Category 4 0.55 %»; the product's ceiling (V3-39, P62); ${LINKED}`,
  },
];

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), ["id", "material_id", "owner_id", "component_id", "component_cas", "component_name", "amount_kind", "value", "min", "max", "authority", "source"], components);
writeTable(join(OUT, "regulations.csv"), ["id", "material_id", "owner_id", "regime", "category", "kind", "max_value", "group_key", "requirement", "authority", "source"], regulations);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 101 · Lo que dicen tres certificados IFRA y la app no tenía (propuesta)

*Generada por \`migracion-v3/tanda-101-certificados-ifra.ts\` (2026-12-24). De tu cuenta y **sin aprobar**. Con tu sí: \`aprobar.ts --cuenta 101-certificados-ifra "…"\`, se añade a \`cargar-pendientes.ts\` y la cargas desde tu PC.*

**Por qué:** el usuario, 2026-12-24: «mi teoría es que hay algo que va mal ahora mismo en el panel de infra en detalle».

| Tu material | Antes, en perfume (categoría 4) | Ahora | De dónde |
|---|---|---|---|
| **Cedryl acetate, Perfumiarz** | sin tope | 13,6 % | 11 % de cedreno, con tope del 1,5 % (IFF) |
| **Datilat** | sin tope | 0,55 % | tope del fabricante (Symrise) |
| **Ginger Oil Fresh (Madagascar)** | 14 % | 5,5 % | 11 % de citral, con tope del 0,6 % (IFF); antes, 4,27 %, prestado del anexo de IFRA |

- **Es del producto, no de tu lote:** los certificados los enlaza Perfumiarz en la página de cada uno.
- **Queda fuera el Pyroprunat:** el certificado que enlaza Perfumiarz es de otro producto («PEROU BAUME RES 971716»). El de Lluch, que enlaza Fraterworks, no le pone límite.
`,
  "utf8",
);
console.log(`Tanda 101: ${components.length} constituyentes y ${regulations.length} tope. ${OUT}/informe.md`);
