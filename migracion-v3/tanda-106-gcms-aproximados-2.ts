/**
 * Batch 106 (2026-12-25), common: APPROXIMATE composition of thirteen essential oils and, marked weak, Chinese
 * cedarwood. The second of the two batches the user chose («A: en dos tandas», 2026-12-25; the first is 105).
 *
 * It also repairs batch 105. A constituent with a name and no CAS keeps its whole material open in the IFRA panel
 * («No data on its constituents»), and 105 left 27 of them in eight materials. NUMBERS gives a CAS to those that
 * have one; the rest leave the app and stay in SHRPA. No row of this batch goes in without a CAS either.
 *
 * The figures are SHRPA's (S-26, S-50), PR #187: the CMP- tables, copied unchanged into
 * migracion-v3/web/gcms-aproximados-2/. Each row is the `range` from the lowest to the highest analysis, 0 when one
 * of them does not report it, kept from 1 % up, and every EU allergen or IFRA substance whatever its size.
 * Authority `literature`: bounded in IFRA, never within (V3-7).
 *
 *   node migracion-v3/tanda-106-gcms-aproximados-2.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, mdCell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const BASE = process.env.BASE ?? "63e9779";
const OUT = "migracion-v3/tandas/106-gcms-aproximados-2";
const IN = "migracion-v3/web/gcms-aproximados-2";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const read = (path: string) => parseCsvRecords(readFileSync(path, "utf8")) as Rec[];

/** Material id, name in the app, the start of its tables' names, what they are. */
const MATERIALS: ReadonlyArray<readonly [string, string, string, string]> = [
  ["8d028700-a88e-571a-acff-86dd5993a896", "Ceylon cinnamon, bark essential oil", "CMP-canela-corteza-", "Eden Botanicals certificates (SKU 210 lots 19 and 21), Jirovetz et al. 1998 and Lawrence 2002: bark oils of Sri Lanka"],
  ["c46ca31c-992a-5149-8fb8-d2c8893e16b5", "Atlas cedarwood", "CMP-cedro-atlas-", "Eden Botanicals certificates (SKU 175 lots 16 to 19, SKU 176 lots 20, 21, 23, 24 and 26) and Chalchat et al. 1994: Cedrus atlantica, Morocco"],
  ["d8e3c147-0e14-5acc-9b5d-00530d0aae5b", "Cilantro", "CMP-cilantro-", "Eden Botanicals certificates (SKU 265 lots 13, 14 and 18), Gil et al. 2002, Baratta et al. 1998 and Giamperi et al. 2002: coriander fruit oils"],
  ["3a4efae9-c9e4-501f-a7d2-6a39fa2b801e", "Juniper (berries), essential oil", "CMP-enebro-bayas-", "Formacek and Kubeczka 1982, Analytical Methods Committee 1984, Bonaga and Galletti 1985, Schilcher et al. 1993, Menut et al. 1997 and Koukos and Papadopoulou 1997: Juniperus communis, berries"],
  ["a367b36a-7424-5591-8baa-b245b6b56d52", "Lavender", "CMP-lavanda-", "Eden Botanicals certificates (SKU 505, 520 and 525, eight lots), Milhau et al. 1997 and Schmidt 2003: Lavandula angustifolia, France"],
  ["26c81b1e-4094-53a8-a79f-d93388cf3754", "Lemon", "CMP-limon-", "Eden Botanicals certificates (SKU 535 lots 28, 30, 31 and 32), Melendreras et al. 1985 and Boelens 1991: Citrus limon peel, the papers from Spain"],
  ["531e5ee3-62cb-57ac-852d-c0309f6d4516", "Litsea Cubeba", "CMP-litsea-", "Eden Botanicals certificates (SKU 568 lots 10, 12 and 14), Ma et al. 1988 and Zhu et al.: Litsea cubeba fruit, the papers from China"],
  ["19f5072c-dcc5-5f96-a226-269c5b413c6d", "Mandarin", "CMP-mandarina-", "Eden Botanicals certificates (SKU 585 lots 26, 29 and 32) and six papers on Italian mandarin peel oil (Boelens 1989, Dugo 1990 and part XXV, Shiota 1991, Mazza 1987, Della Porta)"],
  ["a6792a1c-cfa5-58ed-9eb4-9651c2987e68", "Sweet orange", "CMP-naranja-dulce-", "Eden Botanicals certificates (SKU 710 lots 43, 47, 48 and 50), Boelens 1989, Inoma 1989, Dugo 1994 and Koketsu 1983: Citrus sinensis peel"],
  ["7cdb990c-f772-5f51-a6d3-c2acbd9b7c03", "Pink pepper (Schinus molle), essential oil", "CMP-pimienta-rosa-molle-", "Eden Botanicals certificates (SKU 790 lots 26, 30 and 33): Schinus molle fruit, Peru"],
  ["68c3cb33-18a7-5acf-8c22-99170def7d0f", "Salvia Officinalis", "CMP-salvia-", "Eden Botanicals certificates (SKU 900 lots 18 to 21, 25 and 26) and Sanchez Gomez et al. 1995: Salvia officinalis"],
  ["ffec42bc-466d-504a-9883-3ba18c6059f4", "Vetiver", "CMP-vetiver-", "Eden Botanicals certificate (SKU 1002 lot 1) and Weyerstahl et al. 2000: vetiver of Haiti; they name 69 and 74 % of the oil"],
  ["a63be7f1-b001-561e-a3c6-eecb0c2d56f6", "Yuzu peel, distilled essential oil", "CMP-yuzu-destilado-", "Eden Botanicals certificate (SKU 1054 lot 11): distilled yuzu peel, Japan"],
  ["924d227f-c444-58f1-9d4a-229a950e2476", "Chinese cedarwood, essential oil", "CMP-cedro-chino-", "WEAK: Cedarwood Oils review, Plants 2026, Table 9 (https://pmc.ncbi.nlm.nih.gov/articles/PMC12944130/), four commercial oils, and Zhu et al. (Cupressus funebris); the review warns that commercial Chinese cedar may contain other species"],
];

/** CAS of a constituent whose document prints none: name in the table, CAS, where it was read, what it says there. */
const NIST = "NIST", IFRA = "IFRA";
const NUMBERS: ReadonlyArray<readonly [string, string, string, string]> = [
  ["Oxacyclohexadecen-2-one", "34902-57-3", IFRA, "Oxacyclohexadecen-2-one"],
  ["Dodecahydro-3a,6,6,9a-tetramethylnaphtho[2,1-b]furan", "3738-00-9", IFRA, "Naphtho[2,1-b]furan, dodecahydro-3a,6,6,9a-tetramethyl-"],
  ["cis-alpha-Bisabolene", "29837-07-8", NIST, "cis-α-Bisabolene"],
  ["Pinene", "1330-16-1", NIST, "pinane, didehydro derivative, given for «Pinene» with no isomer said"],
  ["Terpineol", "8006-39-1", NIST, "Terpineol"],
  ["8-Methoxy-3,6,10-trimethyl-4,7,8,11-tetrahydrocyclodeca[b]furan", "108376-98-3", NIST, "(R,5E,9E)-8-Methoxy-3,6,10-trimethyl-4,7,8,11-tetrahydrocyclodeca[b]furan, given for «2-Methoxyfuranodiene»"],
  ["gamma-Elemene", "29873-99-2", NIST, "γ-Elemene"],
  ["Furanoeudesma-1,3-diene", "115526-32-4", NIST, "3,5,8a-trimethyl-4,4a,8a,9-tetrahydronaphtho[2,3-b]furan, given for «Furanoeudesma-1,3-diene»"],
  ["alpha-Cyperone", "473-08-5", NIST, "7-Isopropenyl-1,4a-dimethyl-4,4a,5,6,7,8-hexahydro-3H-naphthalen-2-one, given for «α-Cyperone»"],
  ["Longiverbenone", "64180-68-3", NIST, "Longiverbenone"],
  ["Cyperene epoxide", "25570-94-9", NIST, "given for «Cyperene epoxide»"],
  ["gamma-Gurjunene", "22567-17-5", NIST, "given for «γ-Gurjunene»"],
  ["Isolongifolen-9-one", "26839-52-1", NIST, "given for «Isolongifolen-9-one»"],
  ["Eicosanoic acid (arachidic acid)", "506-30-9", NIST, "Eicosanoic acid"],
  ["Ethyl eicosanoate", "18281-05-5", NIST, "Eicosanoic acid, ethyl ester"],
  ["Labd-7-en-15-oic acid", "468-82-6", NIST, "given for «Labd-7-en-15-oic acid»"],
  ["trans-Verbenol", "1820-09-3", NIST, "trans-Verbenol"],
  ["trans-beta-Farnesene", "18794-84-8", NIST, "(E)-β-Farnesene"],
  ["trans-alpha-Atlantone", "108645-54-1", NIST, "(E)-Atlantone"],
  ["DEODARONE", "41943-81-1", NIST, "Deodarone"],
  ["ALLOHIMACHALOL", "19435-77-9", NIST, "Allohimachalol"],
  ["ALPHA AR-HIMACHALENE", "19419-67-1", NIST, "ar-Himachalene"],
  ["ALPHA-DEHYDRO-AR-HIMACHALENE", "78204-62-3", NIST, "α-Dehydro-ar-himachalene"],
  ["alpha-Vetivone", "15764-04-2", NIST, "given for «α-Vetivone»"],
  ["alpha vetivol", "57422-86-3", NIST, "α-Vetivol"],
  ["epizizanone", "28624-27-3", NIST, "given for «Epizizanone»"],
  ["isovalencenol", "22387-74-2", NIST, "given for «Isovalencenol»"],
  ["vetiselinenol", "28102-68-3", NIST, "given for «Vetiselinenol»"],
  ["tau muurolol", "19912-62-0", NIST, "τ-Muurolol"],
  ["selin-6-en-4 alpha-ol", "118173-08-3", NIST, "Selin-6-en-4α-ol"],
  ["BICYCLOGERMACRENE", "24703-35-3", NIST, "given for «Bicyclogermacrene»"],
  ["EPI CUBENOL", "19912-67-5", NIST, "Epicubenol"],
];
/** Names of the tables that are one constituent: they are added up. */
const SAME: Readonly<Record<string, string>> = {
  "alpha-Cedrene (2)": "alpha-Cedrene",
  "(E)-Eremophila-1(10),7(11)-dien-12-ol": "isovalencenol", // NIST gives it the same number
  "ALPHA DEHYDROHIMACHALENE": "ALPHA-DEHYDRO-AR-HIMACHALENE", // NIST: one compound
  "ALPHA DEHYDRO-AR-HIMACHALENE": "ALPHA-DEHYDRO-AR-HIMACHALENE",
  "ALPHA-AR-HIMACHALENE": "ALPHA AR-HIMACHALENE",
  Isogeranial: "Isocitral", Isoneral: "Isocitral", "E-Isocitral": "Isocitral", "Z-Isocitral": "Isocitral", // IFRA limits them together
  // Two peaks in one: the whole figure goes to the first name, the main one in the other analyses.
  "1,8-CINEOLE + beta-PHELLANDRENE": "1,8-Cineole", "beta-PHELLANDRENE + 1,8-CINEOLE": "beta-Phellandrene",
  "beta-MYRCENE + alpha-PHELLANDRENE": "Myrcene", "1-OCTEN-3-YL ACETATE + 3-HEXEN-1-OL": "1-Octen-3-yl acetate",
  "alpha-TERPINEOL + LEDENE": "alpha-Terpineol", "LINALOL + cis-THUYANOL": "Linalool", "GERANIOL + p-CYMENE-8-OL": "Geraniol",
  "GERANYL ACETATE + SESQUITERPENE": "Geranyl acetate", "CARYOPHYLLENE OXIDE + ALIPHATIC ALCOHOL": "Caryophyllene oxide",
  "TERPINENE-4-OL + ROSEFURAN OXIDE": "Terpinen-4-ol", "delta-CADINENE + gamma-CADINENE": "delta-Cadinene",
};
const NAMES: Readonly<Record<string, string>> = { Isocitral: "3,7-Dimethyl-3,6-octadienal (isocitral isomers)", "ALPHA AR-HIMACHALENE": "ar-Himachalene", "ALPHA-DEHYDRO-AR-HIMACHALENE": "alpha-Dehydro-ar-himachalene", "tau muurolol": "tau-Muurolol", "selin-6-en-4 alpha-ol": "Selin-6-en-4alpha-ol", "EPI CUBENOL": "Epicubenol", "alpha vetivol": "alpha-Vetivol" };
const ISOCITRAL = "55722-59-3";

const validCas = (cas: string): boolean => {
  const digits = cas.replace(/-/g, "");
  return /^\d{2,7}-\d{2}-\d$/.test(cas) && [...digits.slice(0, -1)].reverse().reduce((s, d, i) => s + Number(d) * (i + 1), 0) % 10 === Number(digits.at(-1));
};
const transparency = readFileSync("datos/ifra/transparencia-2025/transparency-list.csv", "utf8").split(/\r?\n/);
for (const [name, cas, where, said] of NUMBERS) {
  if (!validCas(cas)) throw new Error(`${name}: ${cas} no es un CAS válido`);
  if (where === IFRA && !transparency.some((l) => l.startsWith(`${cas},`) && l.includes(said))) throw new Error(`${name}: ${cas} no está en la lista de IFRA`);
}
const numberOf = (name: string) => NUMBERS.find(([n]) => n === name);
const citeNumber = ([, cas, where, said]: (typeof NUMBERS)[number]) =>
  `CAS ${cas} from ${where === NIST ? `NIST Chemistry WebBook, https://webbook.nist.gov/cgi/cbook.cgi?ID=C${cas.replace(/-/g, "")}` : "IFRA's transparency list 2025"}, read 2026-12-25: ${said}; batch 106`;

const comps = show("v3/datos/material_components.csv");
const header = comps.slice(0, comps.indexOf("\n")).split(",");
const all = parseCsvRecords(comps) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id);
const nameOf = (id: Cell) => String(common.find((m) => m.id === id)?.name ?? "");
const casIn = (t: string) => [...t.matchAll(/\b\d{2,7}-\d{2}-\d\b/g)].map((m) => m[0]);
const regulated = new Set([...read("datos/ifra/51/estandar-cas.csv").map((r) => String(r.cas)), ...casIn(readFileSync("migracion-v3/web/alergenos-ue/anexo-iii.csv", "utf8"))]);

const text = (n: number) => String(Number(n.toFixed(8)));
const pct = (n: Cell) => `${(Number(n) * 100).toLocaleString("es-ES", { maximumFractionDigits: 4 })} %`;
const amount = (r: Rec) => (r.amount_kind === "range" ? (r.min === r.max ? pct(r.max) : `${pct(r.min).replace(" %", "")} a ${pct(r.max)}`) : pct(r.value));

// 1. Batch 105: its rows with no CAS.
const MYRRH = "7c27cec2-aaf6-510f-a49f-7e94fd626f20", FRANKINCENSE = "14edcb90-06fd-51e0-9194-56778ab5abc7";
const numbered: string[] = [];
const leave: string[] = [];
const stays: Rec[] = [];
for (const r of all) {
  if (!String(r.source).includes("batch 105") || r.component_cas) { stays.push(r); continue; }
  const name = String(r.component_name);
  const line = `| ${nameOf(r.material_id)} | ${mdCell(name)} | ${amount(r)} |`;
  const n = numberOf(name);
  if (!n) { leave.push(line); continue; }
  if (all.some((o) => o.material_id === r.material_id && o.component_cas === n[1])) throw new Error(`${line}: ya hay una fila con ${n[1]}`);
  const row: Rec = { ...r, component_cas: n[1], source: `${r.source}; ${citeNumber(n)}` };
  if (r.material_id === MYRRH && n[1] === "108376-98-3") {
    // Lot 22 calls it 2-methoxyfuranodiene (1.71 %), inside the range the other lots give; lot 21 does not report it.
    row.component_name = "2-Methoxyfuranodiene";
    row.source = `${row.source}; it takes in the lot that prints it as «2-methoxyfuranodiene»`;
  }
  stays.push(row);
  numbered.push(`| ${nameOf(r.material_id)} | ${mdCell(name)} | ${n[1]} | ${n[2]} |`);
}
if (numbered.length + leave.length !== 27) throw new Error(`Tanda 105: se esperaban 27 filas sin CAS y hay ${numbered.length + leave.length}`);

// 2. The oils.
const added: Rec[] = [];
const report: string[] = [];
const nameless: string[] = [];
let small = 0;
const files = readdirSync(IN).filter((f) => f.endsWith(".csv")).sort();
const usedFiles = new Set<string>();
for (const [id, name, start, what] of MATERIALS) {
  if (nameOf(id) !== name) throw new Error(`${name}: no está en lo común de ${BASE}`);
  if (all.some((r) => r.material_id === id)) throw new Error(`${name}: ya tiene composición`);
  const mineFiles = files.filter((f) => f.startsWith(start));
  if (mineFiles.length === 0) throw new Error(`${name}: sin tablas`);
  const printedNames = new Set(mineFiles.flatMap((f) => read(join(IN, f)).map((r) => String(r.constituent))));
  // Two lavender papers say «beta-farnesene» where the certificates say trans-beta: one substance, not two rows.
  const farnesene = printedNames.has("trans-beta-Farnesene") ? "trans-beta-Farnesene" : "beta-Farnesene";
  const analyses: Array<Map<string, { fraction: number; cas: string }>> = [];
  for (const f of mineFiles) {
    usedFiles.add(f);
    const rows = read(join(IN, f));
    for (const a of new Set(rows.map((r) => r.analysis))) {
      const sum = new Map<string, { fraction: number; cas: string }>();
      for (const r of rows.filter((x) => x.analysis === a)) {
        const printed = String(r.constituent);
        const key = printed === "beta-Farnesene" ? farnesene : (SAME[printed] ?? printed);
        const was = sum.get(key);
        // The number of a joined peak is the one its own name has in the other analyses.
        const cas = key === "Isocitral" ? ISOCITRAL : key === printed ? String(r.cas ?? "") : "";
        sum.set(key, { fraction: (was?.fraction ?? 0) + Number(r.fraction), cas: was?.cas || cas });
      }
      analyses.push(sum);
    }
  }
  const mine: Rec[] = [];
  const cite = `APPROXIMATE: ${what}; ${analyses.length === 1 ? "one analysis" : `${analyses.length} analyses, lowest to highest (0: one does not report it)`}, not the bottle bought; SHRPA ${mineFiles.map((f) => f.replace(".csv", "")).join(", ")} (PR #187); batch 106`;
  for (const key of new Set(analyses.flatMap((a) => [...a.keys()]))) {
    const v = analyses.map((a) => a.get(key)?.fraction ?? 0);
    const n = numberOf(key);
    const cas = analyses.map((a) => a.get(key)?.cas).find(Boolean) || n?.[1] || "";
    if (Math.max(...v) < 0.01 && !regulated.has(cas)) { small++; continue; }
    if (!cas) { nameless.push(`| ${name} | ${mdCell(key)} | ${pct(Math.max(...v))} |`); continue; }
    if (!validCas(cas)) throw new Error(`${name} · ${key}: ${cas}`);
    if (mine.some((r) => r.component_cas === cas)) throw new Error(`${name} · ${key}: ${cas} dos veces`);
    const shown = NAMES[key] ?? (key === key.toUpperCase() ? key.charAt(0) + key.slice(1).toLowerCase() : key.charAt(0) === key.charAt(0).toLowerCase() && !/^(alpha|beta|gamma|delta|tau|trans|cis|ar|p|o|m)-/.test(key) ? key.charAt(0).toUpperCase() + key.slice(1) : key);
    mine.push({
      id: uuidFor(`comp:tanda106:${id}:${cas}`), material_id: id, component_id: null, component_cas: cas, component_name: shown, amount_kind: "range",
      value: null, min: text(Math.min(...v)), max: text(Math.max(...v)), authority: "literature", source: n && n[1] === cas ? `${cite}; ${citeNumber(n)}` : cite,
    });
  }
  mine.sort((a, b) => Number(b.max) - Number(a.max) || String(a.component_name).localeCompare(String(b.component_name)));
  added.push(...mine);
  report.push(`### ${name}\n\n${analyses.length} análisis. ${mdCell(what)}.\n\n| Constituyente | CAS | % |\n|---|---|---|\n${mine.map((r) => `| ${mdCell(String(r.component_name))} | ${r.component_cas} | ${amount(r)} |`).join("\n")}`);
}
if (usedFiles.size !== files.length) throw new Error(`Tablas sin usar: ${files.filter((f) => !usedFiles.has(f)).join(", ")}`);

// 3. The isocitral of the frankincense, which 105 left out because its certificate prints no CAS.
{
  const raw = read("migracion-v3/web/gcms-aproximados-1/CMP-olibano-sacra-eden-coa.csv").filter((r) => String(r.constituent).toUpperCase().endsWith("ISOCITRAL"));
  if (raw.length !== 1) throw new Error("Olíbano: se esperaba un isocitral");
  const like = stays.find((r) => r.material_id === FRANKINCENSE && String(r.source).includes("batch 105"))!;
  added.push({ ...like, id: uuidFor(`comp:tanda106:${FRANKINCENSE}:${ISOCITRAL}`), component_cas: ISOCITRAL, component_name: NAMES.Isocitral, amount_kind: "range", value: null, min: "0", max: text(Number(raw[0].fraction)), source: `${String(like.source).split("; CAS ")[0].replace("batch 105", "batch 106")}; printed as «${raw[0].constituent}»` });
}
const result = [...stays, ...added];
if (new Set(result.map((r) => r.id)).size !== result.length) throw new Error("Ids repetidos");

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), header, result);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 106 · Composiciones aproximadas, segunda de dos

*Generada por \`migracion-v3/tanda-106-gcms-aproximados-2.ts\` sobre lo común de \`${BASE}\`. Reescribe \`material_components.csv\`: añade ${added.length} filas, pone CAS a ${numbered.length} y quita ${leave.length}. Común: se aprueba sin \`--cuenta\`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué composiciones aproximadas cargo en los materiales?»: «A: en dos tandas». La primera es la 105.

**Qué:** la composición **aproximada** de trece aceites esenciales y, con datos flojos, del cedro de China. Son análisis publicados y certificados de otros lotes, no de tu frasco. Autoridad \`literature\`: en IFRA salen **acotados, nunca dentro**. Entra lo que llega al 1 % en algún análisis y todo alérgeno de la UE o sustancia de IFRA; quedan en SHRPA ${small} datos menores.

**Lo que arregla de la 105:** un constituyente con nombre y sin CAS deja todo su material abierto en el panel de IFRA («No data on its constituents»). La 105 dejó 27 así. Ahora ${numbered.length} llevan su CAS y ${leave.length} salen de la app, porque no se encontró su número; siguen en SHRPA.

**La artemisa no entra:** su único análisis francés suma 102,1 % y el artículo no se pudo leer.

## Qué cambia en el panel de IFRA

Comparado material a material con la auditoría (\`v3/scripts/auditoria-ifra.test.ts\`) antes y después.

- **Vuelven a estar cerrados** los siete tuyos que abrió la 105: cypriol, ládano de España y de Marruecos, mirra, Auranone, olíbano sacra y absoluto de pimienta negra. Sus topes son los de antes de la 105.
- **El ládano** pierde en la app su constituyente principal, el ácido labd-8-en-15-oico (43 a 45 %), porque no se encontró su CAS. Los que salen no figuran con ese nombre en las normas de IFRA; si uno estuviera regulado con otro nombre, no se vería.
- **La lavanda** baja su tope puro del 77 al 33 % por la 7-metoxicumarina (hasta 0,03 % en un análisis).
- **El enebro queda abierto:** un solo análisis de siete, el griego de Koukos 1997, da 0,2 % de alcohol furfurílico, que IFRA prohíbe añadir y cuyo máximo como impureza no está en los datos. Entra por la regla de no callar ninguna sustancia de IFRA.
- Los demás conservan el mismo tope que manda.

## Arreglo de la tanda 105: con CAS

| Material | Constituyente | CAS | Leído en |
|---|---|---|---|
${numbered.join("\n")}

## Arreglo de la tanda 105: salen de la app

| Material | Constituyente | % |
|---|---|---|
${leave.join("\n")}

## Lo que se añade

${report.join("\n\n")}

## Sin CAS encontrado: se quedan en SHRPA

| Material | Constituyente | Hasta |
|---|---|---|
${nameless.join("\n")}
`,
  "utf8",
);
console.log(`${OUT}: +${added.length}; 105: ${numbered.length} con CAS, ${leave.length} fuera; ${nameless.length} sin CAS, ${small} menores`);
