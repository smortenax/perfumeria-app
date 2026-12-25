/**
 * Batch 104 (2026-12-25): into YOUR ACCOUNT, never into the common data. What the documents of seven of your
 * products say about IFRA and the app did not have.
 *
 * The user, 2026-12-25, on the card «¿Qué cargo para cerrar los materiales sin IFRA?»: «B: documentos, CAS y dos
 * specs» (docs-v3/tareas/2026-12-24-materiales-sin-ifra.md, option B; the CAS are batch 103).
 *   - Hot Milk Bold Base: its certificate declares no restricted ingredient.
 *   - Jasmin Floraline 99: the 16 constituents of its certificate, a scan read by eye.
 *   - Oakwood Chip SFE: the exact furfural and eugenol of its certificate, over the SDS ranges.
 *   - Dewfruit TEC: the 20 components of its SDS. An SDS lists only what is hazardous, so it is `literature`:
 *     bounded, never within, and its certificate has to be asked for.
 *   - Patchouli (Olfatorium): the eugenol of the SDS of its own maker.
 *   - Gamma methyl ionone (Maese) and Allyl Amyl Glycolate (Olfatorium): how they stand before IFRA's
 *     specification. Both `literature` («assumed»): the first is another maker's statement, and the maximum of the
 *     second is IFRA's own limit, which asks for less than that.
 *
 *   node migracion-v3/tanda-104-documentos-ifra.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/104-documentos-ifra";
type Rec = Record<string, Cell>;

const HOT_MILK = "9a681668-f771-55af-a22c-b877507987b0";
const FLORALINE = "26f57873-e67b-5817-aaa6-40313dce09ac";
const OAKWOOD = "fd0cca53-77c2-5700-9080-de31aad76c07";
const DEWFRUIT = "f4bdbfa6-5d1c-5b6b-8871-d35f6f5533f2";
const PATCHOULI = "f2e3ed79-9193-53cc-9f6c-eadb8a4bcc1d";
const METHYL_IONONE = "65a301e2-2b63-5be3-a32a-f000f7671217";
const AAG = "8bed6283-2aa4-5c26-9b4a-96d67a6ff19d";

const SHOP = "https://perfumiarz.com/cdn/shop/files";
const FLORALINE_CERT = `Robertet, IFRA 51 certificate («JASMIN FLORALINE 99», 12/07/2024), ${SHOP}/e-Robertet_IFRA_UK_JASMIN_FLORALINE_99.pdf, pages 2 to 6`;
const OAKWOOD_CERT = `Firmenich, IFRA 51 certificate («OAKWOOD CHIP SFE 923036», revised 25-Aug-2023, issued 04-Mar-2024), ${SHOP}/IFRA_OAKWOOD_CHIP_SFE_FIRMENICH_923036.PDF, page 2`;
const DEWFRUIT_SDS = `Givaudan, SDS («DEWFRUIT TEC AB 2927R/3», version 1.0, 08 NOV 2024), ${SHOP}/Karta_charakterystyki_Dewfruit_ENG_wersja_1_0_z_08_11_2024.pdf, section 3`;
const PATCHOULI_SDS = "Esencias Martínez Lozano, SDS («100510-PATCHOULI ACEITE ESENCIAL», version 2, 13/09/2022), https://olfatorium.com/wp-content/uploads/2020/04/FS_PCH00_PACHULI-REV-2-2023.pdf, section 3";
const READ = "linked on the product's page; read 2026-12-24; of the product, not of your lot; batch 104";

/** A percentage, as printed, to a fraction, with no floating point: «10.0774» → «0.100774». */
function fraction(percent: string): string {
  const [whole, dec = ""] = percent.split(".");
  const digits = whole.padStart(3, "0") + dec;
  const text = `${digits.slice(0, -2 - dec.length)}.${digits.slice(-2 - dec.length)}`.replace(/^0+(?=\d)/, "");
  return text.replace(/0+$/, "").replace(/\.$/, "");
}

/** CAS, name, % as the certificate prints it. */
const FLORALINE_ROWS = [
  ["120-51-4", "Benzyl benzoate", "10.0774"], ["97-53-0", "Eugenol", "1.0008"], ["100-51-6", "Benzyl alcohol", "0.4345"],
  ["106-44-5", "p-Cresol", "0.1870"], ["118-58-1", "Benzyl salicylate", "0.0505"], ["8022-96-6", "Jasmine absolute (grandiflorum)", "0.0200"],
  ["100-52-7", "Benzaldehyde", "0.0189"], ["103-50-4", "Dibenzyl ether", "0.0136"], ["6728-26-3", "trans-2-Hexenal", "0.0019"],
  ["6485-40-1", "Carvone", "0.0005"], ["103-41-3", "Benzyl cinnamate", "0.0004"], ["97-54-1", "Isoeugenol", "0.0004"],
  ["93-51-6", "2-Methoxy-4-methylphenol", "0.0004"], ["2785-87-7", "2-Methoxy-4-propylphenol", "0.0003"],
  ["104-54-1", "Cinnamic alcohol", "0.0002"], ["93-15-2", "Methyl eugenol", "0.0001"],
] as const;
/** CAS, name, lowest and highest % of the SDS. */
const DEWFRUIT_ROWS = [
  ["78-70-6", "Linalool", "10", "20"], ["32388-55-9", "Acetyl cedrene", "5", "10"], ["88-41-5", "2-tert-Butylcyclohexyl acetate", "5", "10"],
  ["106-24-1", "Geraniol", "5", "10"], ["122-40-7", "Amyl cinnamal", "5", "10"], ["32210-23-4", "4-tert-Butylcyclohexyl acetate", "1", "5"],
  ["5989-27-5", "d-Limonene", "2.5", "5"], ["106-25-2", "Nerol", "1", "5"], ["89079-92-5", "2,7-Dimethyl-10-(1-methylethyl)-1-oxaspiro[4.5]deca-3,6-diene", "2.5", "5"],
  ["106-22-9", "Citronellol", "1", "5"], ["8000-41-7", "Terpineol", "1", "5"], ["118-58-1", "Benzyl salicylate", "1", "2.5"],
  ["101-86-0", "Hexyl cinnamal", "1", "2.5"],
  ["140-11-4", "Benzyl acetate", "1", "2.5"], ["6707-60-4", "1,6-Dioxacycloheptadecan-7-one", "1", "2.5"],
  ["66327-54-6", "1-Methyl-4(3)-(4-methylpentyl)-3-cyclohexene-1-carboxaldehyde", "0.25", "1"], ["470-82-6", "Eucalyptol", "0.1", "1"],
  ["97-53-0", "Eugenol", "0.1", "1"], ["68039-49-6", "2,4-Dimethylcyclohex-3-ene-1-carbaldehyde", "0.25", "1"], ["105-87-3", "Geranyl acetate", "0.1", "0.25"],
] as const;

const row = (material: string, cas: string, name: string, amount: Partial<Rec>, authority: string, source: string): Rec => ({
  id: uuidFor(`comp:tanda104:${material}:${cas}`), material_id: material, owner_id: null, component_id: null, component_cas: cas, component_name: name,
  value: null, min: null, max: null, ...amount, authority, source: `${source}; ${READ}`,
});
const components: Rec[] = [
  ...FLORALINE_ROWS.map(([cas, name, p]) => row(FLORALINE, cas, name, { amount_kind: "exact", value: fraction(p) }, "product", `${FLORALINE_CERT}: «${p.replace(".", ",")}» %; a scan, read by eye`)),
  row(OAKWOOD, "98-01-1", "Furfural", { amount_kind: "exact", value: fraction("0.8000") }, "product", `${OAKWOOD_CERT}: «FURFURAL 98-01-1 0.8000 %»`),
  row(OAKWOOD, "97-53-0", "Eugenol", { amount_kind: "exact", value: fraction("0.0036") }, "product", `${OAKWOOD_CERT}: «EUGENOL 97-53-0 0.0036 %»`),
  ...DEWFRUIT_ROWS.map(([cas, name, lo, hi]) => row(DEWFRUIT, cas, name, { amount_kind: "range", min: fraction(lo), max: fraction(hi) }, "literature", `${DEWFRUIT_SDS}: «${cas}» «>= ${lo.replace(".", ",")} - < ${hi.replace(".", ",")}» %; an SDS lists only the hazardous components`)),
  row(PATCHOULI, "97-53-0", "Eugenol", { amount_kind: "range", min: fraction("0.1"), max: fraction("1") }, "product", `${PATCHOULI_SDS}: «97-53-0 Eugenol 0.1 - 1 %»`),
];
const claim = (material: string, regime: string, group: string, requirement: string, authority: string, source: string): Rec => ({
  id: uuidFor(`reg:tanda104:${material}:${group}`), material_id: material, owner_id: null, regime, category: null, kind: "requirement", max_value: null,
  group_key: group, requirement, authority, source,
});
const regulations: Rec[] = [
  claim(HOT_MILK, "manufacturer", "declares-none", "IFRA 51: category 4 100 %; restricted ingredients «No Data Found»", "product",
    `Moellhausen, IFRA 51 certificate («HOT MILK B.BASE», PRX067651, May 21, 2026), ${SHOP}/PRX067651_IFRA_Certificate_-_51th_Amd..PDF, page 1: «Category 4 100%»; ${READ}`),
  claim(METHYL_IONONE, "ifra", "IFRA_STD_063", "Pseudo methyl ionones up to 2 % (IFRA_STD_063): assumed from another maker's product", "literature",
    `IFF, IFRA 51 statement («GAMMA-METYLIONONE COEUR», 00131607, October 23, 2023), ${SHOP}/IFRA_METHYLIONONE_COEUR_GAMMA_IFF.PDF, page 1: «Any ingredient present which has an IFRA specification standard is used only if its quality meets the criteria established.»; the maker of Maese's is not known; read 2026-12-24; batch 104`),
  claim(AAG, "ifra", "IFRA_STD_188", "Free allyl alcohol below 0.1 % (IFRA_STD_188): the data sheet's maximum is 0,1000 %, on the edge", "literature",
    "Olfatorium, data sheet («ALLIL AMIL GLICOLATE», 100043501 / 506829, 24.04.2026), https://olfatorium.com/wp-content/uploads/2019/10/ALLIL-AMIL-GLICOLATE_Ficha-tecnica.pdf, page 1: «ALCOHOL ALILICO (%) MAX 0,1000»; not measured on the lot; read 2026-12-24; batch 104"),
];

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), ["id", "material_id", "owner_id", "component_id", "component_cas", "component_name", "amount_kind", "value", "min", "max", "authority", "source"], components);
writeTable(join(OUT, "regulations.csv"), ["id", "material_id", "owner_id", "regime", "category", "kind", "max_value", "group_key", "requirement", "authority", "source"], regulations);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 104 · Lo que dicen de IFRA los documentos de siete de tus productos (propuesta)

*Generada por \`migracion-v3/tanda-104-documentos-ifra.ts\` (2026-12-25). De tu cuenta y **sin aprobar**. Con tu sí: \`aprobar.ts --cuenta 104-documentos-ifra "…"\`, se añade a \`cargar-pendientes.ts\` y la cargas desde tu PC.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué cargo para cerrar los materiales sin IFRA?»: «B: documentos, CAS y dos specs».

Máximo en el perfume acabado, categoría 4, contando solo ese material. Sale del motor de la app con las tandas 103 y 104 juntas:

| Tu material | Antes | Ahora | De dónde |
|---|---|---|---|
| **Hot Milk Bold Base** | abierto | sin tope | certificado de Moellhausen: 100 % en categoría 4, nada restringido |
| **Dewfruit TEC** | abierto | 47 % | ficha de seguridad de Givaudan: hasta un 10 % de geraniol |
| **Jasmin Floraline 99** | 0,5 % | 2,67 % | certificado de Robertet: 0,1870 % de p-cresol |
| **Oakwood Chip SFE** | 0,1 % | 0,125 % | certificado de Firmenich: 0,8 % de furfural |
| **Patchouli (Olfatorium)** | abierto | sin tope real (eugenol, 250 %) | ficha de su fabricante: hasta un 1 % de eugenol. Lo cierra la tanda 103 |
| **Gamma methyl ionone (Maese)** | abierto | 30 %, «supuesto» | declaración de IFF sobre el suyo |
| **Allyl Amyl Glycolate (Olfatorium)** | abierto | sin tope, «supuesto» | ficha de Olfatorium: alcohol alílico, máximo 0,1000 % |

**Para mirar antes de aprobar:**

- **Allyl Amyl Glycolate está en el borde:** IFRA pide menos de 0,1 % y la ficha admite hasta 0,1000 %. Va como «supuesto» hasta que Olfatorium dé el análisis.
- **Gamma methyl ionone:** no se sabe quién fabrica el de Maese. La declaración es de IFF.
- **Dewfruit:** una ficha de seguridad solo nombra lo peligroso. Sale «acotado», nunca «dentro». El certificado lo dejaría firme.
- **Floraline:** el certificado es un escaneo sin texto. Las 16 cifras están leídas a ojo.
- **Todo es del producto, no de tu lote.**
`,
  "utf8",
);
console.log(`Tanda 104: ${components.length} constituyentes y ${regulations.length} afirmaciones. ${OUT}/`);
