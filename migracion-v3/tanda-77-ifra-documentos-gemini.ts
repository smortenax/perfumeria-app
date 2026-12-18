/**
 * Batch 77 (2026-12-02), common: the IFRA figures of five naturals, from public documents of the same kind
 * of product that Gemini found and Claude opened and read (2026-12-02, in the browser of the user's PC).
 * The user, 2026-12-02: «Abre cada URL y comprueba que el documento dice lo que Gemini afirma … Lo de Gemini
 * es una pista, no evidencia: la evidencia es el documento».
 *
 * Each figure quotes the document, its page and its line, as read (the PDF's text, extracted in the page with
 * a script; the URLs are in the source). None is a document of the bottle bought: they are literature, so the
 * materials come out bounded, never within (V3-7). Manufacturers' ceilings are not taken: a ceiling is of its
 * product (CLAUDE.md), and these are other products.
 *
 * - Castoreum: Perfumer's Apprentice, IFRA certificate «Castoreum Absolute 51st IFRA-00220122» (v2, 2024-01-30).
 * - Cocoa absolute: Robertet USA, IFRA certificate «COCOA ABSOLUTE» 00220078 (issued 2024-11-07), via Perfumer Supply House.
 * - Benzoin resinoid (Siam, CAS 9000-72-0): PerfumersWorld, IFRA certificate «Benzoin Siam Resinoid» 2QV00050 (2022-09-09,
 *   IFRA 50), and, for what it names, IFF's SDS of the product you bought (via Perfumiarz).
 * - Tobacco absolute: PerfumersWorld, IFRA certificate «Tobacco Absolute» 8TH08212 (2023-05-18, IFRA 50).
 * - Ambergris (your tincture is based on it since batch 53): Fraterworks' page «Ambergris Tincture 2%»: «IFRA 51 No restriction for category 4»;
 *   a claim of the material (V3-39, V3-108), like Suederal in batch 74.
 *
 * Rewrites material_components.csv and regulations.csv whole.
 *
 *   node migracion-v3/tanda-77-ifra-documentos-gemini.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const BASE = process.env.BASE ?? "4ba286f";
const OUT = "migracion-v3/tandas/77-ifra-documentos-gemini";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const SAID = "the user, 2026-12-02: «Abre cada URL y comprueba que el documento dice lo que Gemini afirma»";
const NOT_OURS = "a public document of the same kind of product, not of the bottle bought; found by Gemini, opened and read by Claude on 2026-12-02";

type Doc = { material: string; name: string; doc: string; lines: ReadonlyArray<readonly [name: string, cas: string, pct: string, page: string, quote: string]> };

const DOCS: Doc[] = [
  {
    material: "dd7f46b0-", name: "Castoreum",
    doc: "Perfumer's Apprentice, IFRA certificate «Castoreum Absolute 51st IFRA-00220122» (version 2, issue date 01/30/2024; IFRA 51: «IFRA Category 4 Not limited»), https://shop.perfumersapprentice.com/Documents/IFRA-51/9548.pdf",
    lines: [
      ["Benzaldehyde", "100-52-7", "0.0005", "2", "Benzaldehyde 100-52-7 0.0005%"],
      ["Benzyl alcohol", "100-51-6", "0.392", "2", "Benzyl alcohol 100-51-6 0.3920%"],
      ["Benzyl benzoate", "120-51-4", "0.007", "2", "Benzyl benzoate 120-51-4 0.0070%"],
      ["Benzyl salicylate", "118-58-1", "0.024", "2", "Benzyl salicylate 118-58-1 0.0240%"],
      ["Coumarin", "91-64-5", "0.006", "2", "Coumarin 91-64-5 0.0060%"],
      ["Eugenol", "97-53-0", "0.057", "2", "Eugenol 97-53-0 0.0570%"],
      ["Isoeugenol", "97-54-1", "0.007", "2", "Isoeugenol 97-54-1, 5932-68-3 0.0070%"],
    ],
  },
  {
    material: "e58dea4b-", name: "Cocoa, absolute",
    doc: "Robertet USA, IFRA Compliance Certificate «COCOA ABSOLUTE», product code 00220078 (issued 11/07/2024; IFRA 51: category 4 «100.0000%»), https://perfumersupplyhouse.com/wp-content/uploads/2020/07/00220078-COCOA_IFRA-51.pdf",
    lines: [
      ["Benzaldehyde", "100-52-7", "0.0005", "2", "Benzaldehyde 100-52-7 0.0005%"],
      ["Benzyl alcohol", "100-51-6", "0.0066", "2", "Benzyl alcohol 100-51-6 0.0066%"],
      ["Phenylacetaldehyde", "122-78-1", "0.002", "5", "Phenylacetaldehyde 122-78-1 0.0020%"],
    ],
  },
  {
    material: "09b9cadf-", name: "Benzoin resinoid",
    doc: "PerfumersWorld, IFRA Conformity Certificate «Benzoin Siam Resinoid», code 2QV00050 (9th September 2022, IFRA 50th Amendment), https://perfumersworld.com/ifra/IFRA/IFRA_2QV00050.pdf",
    lines: [
      ["2-Methoxy-4-propylphenol", "2785-87-7", "0.1208", "1", "2-METHOXY-4-PROPYLPHENOL 2785-87-7 0.1208"],
      ["Benzyl alcohol", "100-51-6", "0.0292", "1", "BENZYL ALCOHOL 100-51-6 0.0292"],
      ["Benzyl benzoate", "120-51-4", "2.1821", "1", "BENZYL BENZOATE 120-51-4 2.1821"],
      ["Propenyl guaethol", "94-86-0", "1.7892", "1", "PROPENYL GUAETHOL 94-86-0 1.7892"],
    ],
  },
  {
    material: "81768544-", name: "Tobacco absolute",
    doc: "PerfumersWorld, IFRA Conformity Certificate «Tobacco Absolute», code 8TH08212 (18th May 2023, IFRA 50th Amendment; «IFRA Prohibited materials: none»), https://www.perfumersworld.com/ifra/IFRA/IFRA_8TH08212.pdf",
    lines: [["Coumarin", "91-64-5", "0.1561", "2", "COUMARIN 91-64-5 0.1561"]],
  },
];

/** «0.0005» % as a fraction, exact (decimal strings). */
function fraction(pct: string): string {
  const [i, f = ""] = pct.split(".");
  const digits = (i + f).replace(/^0+/, "") || "0";
  const places = f.length + 2;
  const s = digits.padStart(places + 1, "0");
  return `${s.slice(0, -places)}.${s.slice(-places)}`.replace(/0+$/, "").replace(/\.$/, "");
}

const comps = show("v3/datos/material_components.csv");
const compHeader = comps.slice(0, comps.indexOf("\n")).split(",");
const compRows = parseCsvRecords(comps) as Rec[];
const regs = show("v3/datos/regulations.csv");
const regHeader = regs.slice(0, regs.indexOf("\n")).split(",");
const regRows = parseCsvRecords(regs) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id);
const one = (prefix: string, name: string) => {
  const m = common.filter((x) => String(x.id).startsWith(prefix));
  if (m.length !== 1 || m[0].name !== name) throw new Error(`${name}: no está en lo común`);
  return m[0];
};

const added: Rec[] = [];
const table: string[] = [];
for (const d of DOCS) {
  const m = one(d.material, d.name);
  if (compRows.some((r) => r.material_id === m.id)) throw new Error(`${d.name} ya tiene composición`);
  for (const [name, cas, pct, page, quote] of d.lines) {
    added.push({
      id: uuidFor(`comp:tanda77:${m.id}:${cas}`), material_id: m.id, owner_id: null, component_id: null, component_cas: cas, component_name: name,
      amount_kind: "exact", value: fraction(pct), min: null, max: null, authority: "literature",
      source: `${d.doc}, page ${page}: «${quote}»; ${NOT_OURS}. ${SAID}. Batch 77`,
    });
  }
  table.push(`| ${d.name} | ${d.doc.split(", http")[0]} | ${d.lines.map(([n, , p]) => `${n} ${p} %`).join("; ")} |`);
}

// Your Ambergris is based on the common «Ambergris» since batch 53 (the tincture is its factory bottle).
// Your benzoin is IFF's Benzoin Siam Resinoid bought from Perfumiarz (the user, 2026-12-02: «el benzoid es de siam»,
// «manufacturado por iff si no recuerdo mal», «ta en perfumiarz»). IFF's SDS, linked from that page, names three
// IFRA-restricted materials at 0.1-1.0 %: they go in at that upper bound, above PerfumersWorld's figures (one row
// each, the highest bound, as in batch 78). The SDS lists only classified components, so the rest stays PerfumersWorld's.
const IFF = "IFF, Safety Data Sheet «Benzoin Siam Resin», product code 00030120 (revision 48, 10-Oct-2024), linked from Perfumiarz's page of «Benzoin Siam Resinoid (IFF)», https://perfumiarz.com/cdn/shop/files/00030120_Benzoin_SDS_aee2.pdf, section 3, pages 1-2";
const PW = "PerfumersWorld, IFRA Conformity Certificate «Benzoin Siam Resinoid» 2QV00050 (9th September 2022), https://perfumersworld.com/ifra/IFRA/IFRA_2QV00050.pdf, page 1";
const benzoin = one("09b9cadf-", "Benzoin resinoid");
for (const [name, cas, quote, pw] of [
  ["Eugenol", "97-53-0", "Eugenol 97-53-0 0.1-1.0", "«EUGENOL 97-53-0 0.0841»"],
  ["Isoeugenol", "97-54-1", "Isoeugenol 97-54-1 0.1-1.0", "«ISOEUGENOL 97-54-1 0.1829»"],
  ["Benzyl cinnamate", "103-41-3", "Benzyl cinnamate 103-41-3 0.1-1.0", "«BENZYL CINNAMATE 103-41-3 NOT DETECTED»"],
] as const) {
  added.push({
    id: uuidFor(`comp:tanda77:${benzoin.id}:${cas}`), material_id: benzoin.id, owner_id: null, component_id: null, component_cas: cas, component_name: name,
    amount_kind: "max", value: "0.01", min: null, max: null, authority: "literature",
    source: `${IFF}: «${quote}» (Weight-%; «The exact percentage (concentration) of composition has been withheld as a trade secret»); ${PW}: ${pw}; the highest bound is taken. The SDS is of the product you bought (IFF, via Perfumiarz), not of your bottle's lot; read by Claude on 2026-12-02. The user, 2026-12-02: «el benzoid es de siam», «manufacturado por iff si no recuerdo mal», «ta en perfumiarz». Batch 77`,
  });
}
table[2] = table[2].replace(" |\n", " |") .replace(/ \|$/, "; eugenol, isoeugenol y cinamato de bencilo ≤ 1 % (SDS de IFF, el tuyo) |");

const amber = one("37629fb1-", "Ambergris");
const regId = uuidFor("regulation:v3:tanda77:ambergris:declares-none");
const reg: Rec = {
  id: regId, material_id: amber.id, regime: "manufacturer", category: null, kind: "requirement", max_value: null, group_key: "declares-none",
  requirement: "IFRA 51: no restriction for category 4 (100 % permitted), calculated by the reseller for its 2 % tincture (INCI «AMBERGRIS»)",
  authority: "literature",
  source: `Fraterworks, https://fraterworks.com/products/ambergris-tincture («Ambergris Tincture 2%», CAS 8038-65-1, country of origin France), read 2026-12-02: «IFRA 51 No restriction for category 4»; «Permitted amounts in finished product:IFRA 51: 100%»; «These are derived from calculated concentrations which do not replace chromatographic quantification on individual lots.» Said of a 2 % tincture in alcohol: the figure is calculated from what ambergris carries, so it is read as said of ambergris (a reading of the session); the bottle bought is Maese Lab's 10 %; ${NOT_OURS}. ${SAID}. Batch 77 (V3-108)`,
};

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), compHeader, [...compRows, ...added]);
writeTable(join(OUT, "regulations.csv"), regHeader, [...regRows.filter((r) => r.id !== regId), reg]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 77 · El IFRA de cinco naturales, con documentos que encontró Gemini y leyó Claude

*Generada por \`migracion-v3/tanda-77-ifra-documentos-gemini.ts\` sobre lo común de \`${BASE}\`. Reescribe \`material_components.csv\` (añade ${added.length} filas) y \`regulations.csv\` (añade una). Sin aprobar.*

**Por qué:** ${SAID}. La comprobación de cada enlace, en \`migracion-v3/web/ifra-gemini-2026-12-02/verificacion.md\`.

**Qué:** los constituyentes con límite IFRA que declara el certificado de otro proveedor del mismo tipo de material, con su página y su línea. No son documentos de tu frasco: es literatura, y los materiales salen **acotados, nunca dentro** (V3-7). No se toman los topes de esos certificados (son de su producto).

| Material | Documento | Constituyentes |
|---|---|---|
${table.join("\n")}
| Ambergris | Fraterworks, «Ambergris Tincture 2%» (INCI «AMBERGRIS») | «IFRA 51 No restriction for category 4» (\`declares-none\`, como Suederal en la 74). Lo dice de su tintura al 2 %; como la cifra se calcula con lo que trae el ámbar gris, se lee como dicho del ámbar gris (lectura de la sesión). Tu frasco es el de Maese al 10 % |

**El benjuí:** el tuyo es el Benzoin Siam Resinoid de IFF, de Perfumiarz (el usuario, 2026-12-02: «el benzoid es de siam», «manufacturado por iff si no recuerdo mal»). La ficha de seguridad de IFF que enlaza Perfumiarz (00030120, rev. 48, 10-oct-2024) declara eugenol, isoeugenol y cinamato de bencilo al 0,1-1,0 %: entran a la cota alta (1 %), por encima de las cifras de PerfumersWorld; lo demás (propenil guaetol, benzoato de bencilo, 2-metoxi-4-propilfenol), de PerfumersWorld, porque la ficha solo nombra lo clasificado. La de Biolandes (Sumatra) no se carga.
`,
  "utf8",
);
console.log(`Tanda 77: ${added.length} constituyentes y 1 regulación.`);
