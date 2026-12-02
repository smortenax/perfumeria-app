/**
 * Batch 72 (2026-12-02), common: a guide composition for four tinctures, from their plant's oil (V3-116).
 * The user, 2026-12-02: «las tinturas se busca una genérica que haga de guía», and on the thread's card
 * «Por el aceite de la planta»: a tincture carries at most as much oil as the plant yields, as if
 * macerated 1:1 (no tincture is stronger), with the oil's literature composition.
 *
 * Each constituent is its maximum in the oil times the plant's maximum oil yield, as a «max». The figures
 * came from Gemini (S-RPA, encargo E-20261202-1, pasted by the user on 2026-12-02); Claude did not read the
 * articles it cites, and the yields carry no source of their own: literature, so the tinctures come out
 * bounded, never within (V3-7). Ceylon cinnamon links its bark oil already in the app instead.
 * Rewrites material_components.csv whole.
 *
 *   node migracion-v3/tanda-72-tinturas-guia.ts
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/72-tinturas-guia";
const SAID = "the user, 2026-12-02: «las tinturas se busca una genérica que haga de guía»; card «Por el aceite de la planta»";
const VIA = "via Gemini (S-RPA encargo E-20261202-1, 2026-12-02; the articles were not read by Claude)";
type Rec = Record<string, Cell>;
type Plant = { id: string; name: string; yieldPct: string; yieldNote: string; refs: string; oil?: string; lines?: ReadonlyArray<readonly [string, string, string]> };

const PLANTS: Plant[] = [
  {
    id: "22845271-", name: "Green cardamom, tincture", yieldPct: "7", yieldNote: "seed oil yield 3.0–7.0 %",
    refs: "ISO 4733:2004; Pavarino et al. 2023, doi:10.3390/plants12193463; Tisserand & Young, Essential Oil Safety, 2nd ed., 2014",
    lines: [
      ["alpha-Terpinyl acetate", "80-26-2", "45"], ["1,8-Cineole", "470-82-6", "42.6"], ["alpha-Terpineol", "98-55-5", "9.8"],
      ["Linalool", "78-70-6", "8.6"], ["Linalyl acetate", "115-95-7", "6"], ["Sabinene", "3387-41-5", "5"], ["Limonene", "5989-27-5", "4"],
      ["Terpinen-4-ol", "562-74-3", "2.8"], ["Myrcene", "123-35-3", "2.5"], ["alpha-Pinene", "80-56-8", "2.5"], ["(E)-Nerolidol", "40716-66-3", "1.5"],
      ["Geraniol", "106-24-1", "0.6"], ["Geranyl acetate", "105-87-3", "0.5"], ["Citral", "5392-40-5", "0.3"], ["(2E,6E)-Farnesol", "106-28-5", "0.1"],
    ],
  },
  {
    id: "0df7a786-", name: "Villous cardamom, tincture", yieldPct: "3", yieldNote: "fruit/seed oil yield 1.5–3.0 %",
    refs: "Chen et al. 2018, doi:10.1080/10942912.2018.1508158; Luo et al. 2022, doi:10.3390/molecules27175515; Ao et al. 2020, doi:10.1186/s13020-020-00377-z",
    lines: [
      ["Bornyl acetate", "76-49-3", "69.3"], ["Camphor", "76-22-2", "20.9"], ["Camphene", "79-92-5", "8.9"], ["Limonene", "5989-27-5", "6.2"],
      ["Borneol", "507-70-0", "4.5"], ["alpha-Pinene", "80-56-8", "3.2"], ["(E)-Nerolidol", "40716-66-3", "3"], ["beta-Pinene", "127-91-3", "2.8"],
      ["beta-Caryophyllene", "87-44-5", "2.5"], ["Myrcene", "123-35-3", "2.1"], ["1,8-Cineole", "470-82-6", "1.5"], ["Linalool", "78-70-6", "1.2"],
      ["alpha-Terpinyl acetate", "80-26-2", "0.4"],
    ],
  },
  {
    id: "7345c296-", name: "Ambrette, tincture", yieldPct: "0.6", yieldNote: "seed oil yield 0.12–0.60 %",
    refs: "Cravo et al. 1992, doi:10.1002/ffj.2730070204; Arokiyaraj et al. 2015, doi:10.3390/molecules20010384; Tisserand & Young 2014",
    lines: [
      ["(2E,6E)-Farnesyl acetate", "4128-17-0", "64.2"], ["(2E,6E)-Farnesol", "106-28-5", "39"], ["Ambrettolide", "123-69-3", "15.8"],
      ["Decyl acetate", "112-17-4", "5"], ["(E)-beta-Farnesene", "18794-84-8", "4.8"], ["(Z)-5-Tetradecen-14-olide", "63958-52-1", "3.5"],
      ["Dodecyl acetate", "112-66-3", "2"], ["(Z)-5-Dodecenyl acetate", "16676-96-3", "1.5"], ["Oxacyclononadec-10-en-2-one", "28645-51-4", "1.5"],
      ["1,8-Cineole", "470-82-6", "0.4"], ["Geraniol", "106-24-1", "0.3"], ["Linalool", "78-70-6", "0.2"],
    ],
  },
  { id: "ad69af61-", name: "Ceylon cinnamon (bark), tincture", yieldPct: "2", yieldNote: "bark oil yield 0.5–2.0 %", refs: "", oil: "8d028700-a88e-571a-acff-86dd5993a896" },
];

/** «a» % times «b» %, as a fraction, exact (decimal strings). */
function times(a: string, b: string): string {
  const parse = (s: string) => { const [i, f = ""] = s.split("."); return { n: BigInt(i + f), d: f.length }; };
  const x = parse(a), y = parse(b);
  const digits = x.d + y.d + 4; // two percentages
  const s = (x.n * y.n).toString().padStart(digits + 1, "0");
  return `${s.slice(0, -digits)}.${s.slice(-digits)}`.replace(/0+$/, "").replace(/\.$/, "");
}

const text = readFileSync("v3/datos/material_components.csv", "utf8");
const header = text.slice(0, text.indexOf("\n")).split(",");
const rows = parseCsvRecords(text) as Rec[];
const materials = (parseCsvRecords(readFileSync("v3/datos/materials.csv", "utf8")) as Rec[]).filter((m) => !m.owner_id);
const added: Rec[] = [];
const lines: string[] = [];
for (const p of PLANTS) {
  const m = materials.filter((x) => String(x.id).startsWith(p.id));
  if (m.length !== 1 || m[0].name !== p.name) throw new Error(`${p.name}: no está en lo común`);
  if (rows.some((r) => r.material_id === m[0].id)) throw new Error(`${p.name} ya tiene composición`);
  const base = `${SAID}. Guide: at most the plant's oil yield (${p.yieldNote}; the maximum, as if macerated 1:1) ${VIA}`;
  if (p.oil) {
    if (!materials.some((x) => x.id === p.oil)) throw new Error(`${p.oil}: no está`);
    added.push({ id: uuidFor(`comp:tanda72:${m[0].id}:${p.oil}`), material_id: m[0].id, owner_id: null, component_id: p.oil, component_cas: null, component_name: "Ceylon cinnamon, bark essential oil", amount_kind: "max", value: times("100", p.yieldPct), min: null, max: null, authority: "literature", source: `${base}; the oil's composition is the app's own (Ceylon cinnamon, bark essential oil). Batch 72 (V3-116)` });
    lines.push(`| ${p.name} | su aceite de corteza (el de la app) | ${p.yieldPct} % |`);
    continue;
  }
  for (const [name, cas, pct] of p.lines!) {
    added.push({ id: uuidFor(`comp:tanda72:${m[0].id}:${cas}`), material_id: m[0].id, owner_id: null, component_id: null, component_cas: cas, component_name: name, amount_kind: "max", value: times(pct, p.yieldPct), min: null, max: null, authority: "literature", source: `${base}: ${name} ${cas} at most ${pct} % of the oil (${p.refs}). Batch 72 (V3-116)` });
  }
  lines.push(`| ${p.name} | ${p.lines!.length} constituyentes del aceite (${p.refs.split(";")[0]}…) | ${p.yieldPct} % |`);
}
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), header, [...rows, ...added]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 72 · Una composición de guía para cuatro tinturas, por el aceite de su planta (V3-116)

*Generada por \`migracion-v3/tanda-72-tinturas-guia.ts\` sobre lo común. Reescribe \`v3/datos/material_components.csv\` entero (añade ${added.length} filas). Sin aprobar.*

**Por qué:** ${SAID}.

**Cómo:** una tintura lleva como mucho tanto aceite como rinde su planta (el rendimiento máximo, como si se macerara 1:1, que ninguna tintura supera). Cada constituyente: su máximo en el aceite por ese rendimiento, como «max». Las cifras las trajo Gemini (encargo E-20261202-1); los artículos no los ha leído Claude y los rendimientos no traen fuente propia. Es literatura: las tinturas salen **acotadas, nunca dentro** (V3-7).

| Tintura | Composición | Aceite como mucho |
|---|---|---|
${lines.join("\n")}
`,
  "utf8",
);
console.log(`Tanda 72: ${added.length} filas nuevas en material_components.csv.`);
