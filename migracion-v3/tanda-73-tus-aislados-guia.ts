/**
 * Batch 73 (2026-12-02): into YOUR ACCOUNT. Your natural isolates at 98 % carry at most 2 % of their
 * source oil (V3-116), in place of the «Sin identificar» of batch 8 (V3-29). The user, 2026-12-02: «los
 * naturales aisalados lo mismo, con que suele salir si tienen algo de residuo», and on the thread's card
 * «Por el aceite de la planta».
 *
 * The 2 % comes from the product's name as Maese Lab sells it («Geraniol 98 % Nat», «Eucalyptol 98%»);
 * the source oil, from what the product's own page or the common material says (geraniol: palmarosa;
 * eucalyptol: Eucalyptus globulus), and its composition is the app's own. The batch 8 row keeps its id
 * and becomes the oil (the load upserts it). Eugenol (no clove oil in the app) and natural coumarin (the
 * tonka absolute has no data, and the name gives no purity) keep their «Sin identificar».
 * Approved with `aprobar.ts --cuenta`, loaded with
 * `cargar-laboratorio.ts <your email> --nube --tanda=73-tus-aislados-guia`.
 *
 *   node migracion-v3/tanda-73-tus-aislados-guia.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";

const OUT = "migracion-v3/tandas/73-tus-aislados-guia";
const SAID = "the user, 2026-12-02: «los naturales aisalados lo mismo, con que suele salir si tienen algo de residuo»; card «Por el aceite de la planta»";
type Rec = Record<string, Cell>;
const BASE = process.env.BASE ?? execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const HEADER = ["id", "material_id", "owner_id", "component_id", "component_cas", "component_name", "amount_kind", "value", "min", "max", "authority", "source"];

const FIXES = [
  { row: "6e26408f-", material: "4f6868f8-", product: "Maese Lab «Geraniol 98 % Nat», https://maeselab.com/geraniol-98-nat/", oil: "b64919c9-", oilName: "Palmarosa, essential oil", why: "geraniol is obtained mainly from palmarosa oil (the common Geraniol's own note, ScenTree)" },
  { row: "3c60f376-", material: "116d2dba-", product: "Maese Lab «Eucalyptol 98%», https://maeselab.com/eucalyptol-98/", oil: "868cfd70-", oilName: "Eucalyptus globulus (leaf), essential oil", why: "natural 1,8-cineole is rectified from Eucalyptus globulus oil (via Gemini, S-RPA encargo E-20261202-2)" },
];

const batch8 = parseCsvRecords(show("migracion-v3/tandas/8-tu-version/material_components.csv")) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id);
const out: Rec[] = [];
for (const f of FIXES) {
  const r = batch8.filter((x) => String(x.id).startsWith(f.row));
  if (r.length !== 1 || !String(r[0].material_id).startsWith(f.material) || r[0].component_name !== "Sin identificar") throw new Error(`${f.row}: no es el «Sin identificar» esperado`);
  const oil = common.filter((m) => String(m.id).startsWith(f.oil));
  if (oil.length !== 1 || oil[0].name !== f.oilName) throw new Error(`${f.oilName}: no está en lo común`);
  out.push({
    ...Object.fromEntries(HEADER.map((h) => [h, r[0][h] ?? null])),
    owner_id: null,
    component_id: oil[0].id,
    component_cas: null,
    component_name: f.oilName,
    amount_kind: "max",
    value: "0.02",
    authority: "literature",
    source: `${SAID}. At most 2 %: the product's name, ${f.product}. Of ${f.oilName}: ${f.why}; its composition is the app's. Replaces batch 8's «Sin identificar» (V3-29). Batch 73 (V3-116)`,
  });
}
mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), HEADER, out);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 73 · Tus aislados naturales al 98 %: como mucho un 2 % de su aceite, en tu cuenta (V3-116)

*Generada por \`migracion-v3/tanda-73-tus-aislados-guia.ts\` sobre \`${BASE}\`. De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=73-tus-aislados-guia\`.*

**Por qué:** ${SAID}.

**Qué:** el «Sin identificar» de la tanda 8 (V3-29) pasa a ser su aceite de origen, como mucho un 2 % (el «98 %» del nombre con que lo vende Maese Lab), con la composición que ya tiene la app:

- Geraniol 98 %: aceite de palmarosa.
- Eucaliptol 98 %: aceite de Eucalyptus globulus.

Es literatura: salen **acotados, nunca dentro**. **No cambian:** el Eugenol 98 % (la app no tiene aceite de clavo) y la cumarina natural (el absoluto de tonka no tiene datos y el nombre no da pureza). Los cierra el certificado de análisis de Maese.
`,
  "utf8",
);
console.log(`Tanda 73: ${out.length} filas.`);
