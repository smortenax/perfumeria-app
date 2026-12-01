/**
 * Batch 71 (2026-12-02), common: Suederal (IFF) has no IFRA restriction in category 4, as Fraterworks
 * relays from IFRA 51 (V3-108). The user, 2026-12-02: «el suederal tiene que tener en algun lado pues es
 * fabricado de laboratorio, quizas esta en web de olfatorium pero sino del fabricante que tenga la patente».
 *
 * Read on 2026-12-02 (web-fetch): Fraterworks, https://fraterworks.com/products/suederal («Suederal® LT 0710»,
 * IFF): «IFRA 51» «No restriction for category 4»; «Permitted amounts in finished product:» «IFRA 51: 100%»;
 * «These are derived from calculated concentrations which do not replace chromatographic quantification on
 * individual lots.» Olfatorium, https://olfatorium.com/tienda/perfil-olfativo/cuero/suederal/: «IFRA category
 * 4 – 100%». IFF's SDS of SUEDERAL LT 2010 /2015 (v1.12, 2019, section 3.2, page 2) declares «Resin acids and
 * Rosin acids, hydrogenated, Me esters» 8050-15-5 at 70-90 and methyl palmitate 1-5, neither under IFRA.
 * A claim of the material (V3-39), group «declares-none», as literature: a reseller's page, not the bottle
 * bought. The app reads it as bounded, never within. Rewrites regulations.csv whole.
 *
 *   node migracion-v3/tanda-71-suederal-sin-restriccion.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const OUT = "migracion-v3/tandas/71-suederal-sin-restriccion";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const regs = show("v3/datos/regulations.csv");
const header = regs.slice(0, regs.indexOf("\n")).split(",");
const rows = parseCsvRecords(regs) as Rec[];
const SAID = "el usuario, 2026-12-02: «el suederal tiene que tener en algun lado pues es fabricado de laboratorio, quizas esta en web de olfatorium pero sino del fabricante que tenga la patente»";
const sued = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id && m.name === "Suederal");
if (sued.length !== 1) throw new Error(`Suederal: ${sued.length} comunes`);
const id = uuidFor("regulation:v3:tanda71:suederal:declares-none");
const row: Rec = {
  id,
  material_id: sued[0].id,
  regime: "manufacturer",
  category: null,
  kind: "requirement",
  max_value: null,
  group_key: "declares-none",
  requirement: "IFRA 51: no restriction for category 4 (100 % permitted), calculated by the reseller",
  authority: "literature",
  source: "Fraterworks, https://fraterworks.com/products/suederal («Suederal® LT 0710», IFF), read 2026-12-02: «IFRA 51» «No restriction for category 4»; «IFRA 51: 100%»; «These are derived from calculated concentrations which do not replace chromatographic quantification on individual lots.» Olfatorium, https://olfatorium.com/tienda/perfil-olfativo/cuero/suederal/: «IFRA category 4 – 100%». IFF SDS SUEDERAL LT 2010 /2015 (v1.12, 2019), https://johndwalsh.com/wp-content/uploads/2020/05/SUEDERAL-LT-2010-_2015-EU-SDS.pdf, page 2: «Resin acids and Rosin acids, hydrogenated, Me esters» 8050-15-5 «70 - 90»; methyl palmitate 112-39-0 «1 - 5». Resellers' pages, not the bottle bought; batch 71 (V3-108)",
};
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "regulations.csv"), header, [...rows.filter((r) => r.id !== id), row]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 71 · Suederal: sin restricción IFRA en la categoría 4 (V3-108)

*Generada por \`migracion-v3/tanda-71-suederal-sin-restriccion.ts\` sobre lo común de \`${BASE}\`. Reescribe \`regulations.csv\` entero (añade una fila). Sin aprobar.*

**Por qué:** ${SAID}.

**Qué:** una afirmación del material (V3-39) en \`regulations.csv\`: grupo \`declares-none\`, «${row.requirement}», autoridad \`literature\`. Fraterworks: «IFRA 51» «No restriction for category 4» y «IFRA 51: 100%», calculado («do not replace chromatographic quantification on individual lots»); Olfatorium: «IFRA category 4 – 100%». La ficha de seguridad de IFF (2019) declara ésteres metílicos de colofonia hidrogenada (8050-15-5, 70-90 %) y palmitato de metilo (1-5 %), que IFRA no regula. El producto de Fraterworks es «LT 0710» y la ficha es de «LT 2010 /2015»: no consta que sean la misma versión.

**Cómo lo lee la app:** como Wool (tanda 65): deja de ser «sin datos» y sale **acotado, nunca dentro**.
`,
  "utf8",
);
console.log(`Tanda 71: 1 fila en regulations.csv (${sued[0].id}).`);
