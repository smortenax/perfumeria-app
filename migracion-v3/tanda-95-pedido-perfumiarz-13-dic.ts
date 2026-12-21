/**
 * Batches 95 and 96 (2026-12-21): the Perfumiarz order of 2026-12-13, as SHRPA entered it (SHRPA PR #145,
 * branch claude/project-thread-qfsezq, commit SHRPA_BASE). The user, 2026-12-21: «necesito que desde aquí me
 * des de alta ya todos los materiales para adentro, porque si no, no puedo empezar con lo de las diluciones
 * … solo le faltaba darle el visto bueno y ya se da todo de alta. Pero hacerlo eso ya. Las cosas que falten
 * cruciales de la alta, que es lo de uso y lo de infra, se dejan como tarea que se abra ya aparte».
 *
 * SHRPA owns these columns (S-50) and its own load into the app (T-9138) is not built yet, so this batch only
 * carries what SHRPA says, with SHRPA's own app ids: its export (exports/app/materials.csv, UUID v5 of the
 * SHRPA id) for the 42 products, and their `based_on_id` for the 40 new common materials. When SHRPA's load
 * runs, it finds the same rows. Nothing is invented: name, kind, CAS, species, part, process from SHRPA's
 * material files; the four bought diluted get their factory bottle from SHRPA's plan («as_bought»).
 *
 * - Batch 95, common: the 40 new materials (and a category each). Use and IFRA: a task apart, as asked.
 * - Batch 96, your account: the 42 products, «I have it», and the four factory bottles.
 *
 *   SHRPA=../SHRPA node migracion-v3/tanda-95-pedido-perfumiarz-13-dic.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, asCells, mdCell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

type Rec = Record<string, Cell>;
const BASE = process.env.BASE ?? "1634b64";
const SHRPA = process.env.SHRPA ?? "../SHRPA";
const SHRPA_BASE = process.env.SHRPA_BASE ?? "5d57345";
const OUT_COMMON = "migracion-v3/tandas/95-pedido-perfumiarz-13-dic";
const OUT_ACCOUNT = "migracion-v3/tandas/96-tus-productos-perfumiarz-13-dic";
const SAID =
  "el usuario, 2026-12-21: «necesito que desde aquí me des de alta ya todos los materiales para adentro … solo le faltaba darle el visto bueno y ya se da todo de alta. Pero hacerlo eso ya»";
const MADE_ON = "2026-12-21";

const git = (cmd: string) => execSync(cmd, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const app = (path: string) => {
  const text = git(`git show ${BASE}:${path}`);
  return { header: text.slice(0, text.indexOf("\n")).split(","), rows: parseCsvRecords(text) as Rec[] };
};
const shrpa = (path: string) => git(`git -C ${SHRPA} show ${SHRPA_BASE}:${path}`);
const shrpaCsv = (path: string) => parseCsvRecords(shrpa(path)) as Record<string, string>[];

const materials = app("v3/datos/materials.csv");
const categories = app("v3/datos/material_categories.csv");
const common = new Map(materials.rows.filter((m) => !m.owner_id).map((m) => [String(m.id), m]));
const plan = shrpaCsv("inbox/plan/pedido-perfumiarz-2026-12/plan.csv");
const exported = new Map(shrpaCsv("exports/app/materials.csv").map((r) => [r.shrpa_id, r]));
const idMap = new Map(shrpaCsv("data/id-map.csv").map((r) => [Object.values(r)[0], r]));
if (plan.length !== 42) throw new Error(`El plan de SHRPA tiene ${plan.length} productos, no 42`);

/** SHRPA's material file: its front matter's plain fields and its sources, as written. */
function materialFile(id: string) {
  const text = shrpa(`data/materials/${id}.md`);
  const front = text.split("---")[1] ?? "";
  const field = (name: string) => {
    const m = new RegExp(`^${name}: (.*)$`, "m").exec(front);
    return m ? m[1].trim().replace(/^'(.*)'$/, "$1").replace(/''/g, "'") : null;
  };
  const sources = [...front.matchAll(/^- '(.*)'$/gm)].map((m) => m[1].replace(/''/g, "'"));
  return { name: field("name"), kind: field("kind"), cas: field("cas"), species: field("species"), part: field("part"), process: field("process"), sources };
}
/** The app's form of a natural, from SHRPA's process; a SHRPA «base» is a composition. */
const formOf = (kind: string, process: string | null): string | null => {
  if (kind === "base") return "base";
  if (!process) return null;
  if (/absolute/i.test(process)) return "absolute";
  if (/co2/i.test(process)) return "CO2 extract";
  if (/acetylated/i.test(process)) return null;
  return "essential oil";
};
const diluentOf = (dil: string) => {
  const row = idMap.get(dil);
  const id = row ? Object.values(row)[2] : undefined;
  if (!id || !common.has(id)) throw new Error(`${dil}: sin material de la app`);
  return id;
};
const pct = (f: string) => `${Number((Number(f) * 100).toPrecision(6)).toLocaleString("es-ES")} %`;

const newMaterials: Rec[] = [];
const newCategories: Rec[] = [];
const versions: Rec[] = [];
const bottles: Rec[] = [];
const bottleDiluents: Rec[] = [];
const rows: string[] = [];
const near: string[] = [];
for (const p of plan) {
  const product = exported.get(p.product);
  if (!product) throw new Error(`${p.product}: no está en la exportación de SHRPA`);
  const baseId = product.based_on_id;
  let base = common.get(baseId);
  if (!base) {
    const f = materialFile(p.material);
    if (!f.name || !f.kind) throw new Error(`${p.material}: sin nombre o tipo`);
    const kind = f.kind === "base" ? "composition" : f.kind;
    const category = uuidFor(`cat:v3:tanda95:${p.material}`);
    base = {
      ...Object.fromEntries(materials.header.map((h) => [h, null])),
      id: baseId,
      owner_id: null,
      name: f.name,
      kind,
      solvent: false,
      aliases: [],
      cas: f.cas,
      other_cas: [],
      species: f.species,
      part: f.part,
      process: f.process,
      category_id: category,
      form: formOf(f.kind, f.process),
      house: product.house || null,
      confidence: "low",
      disputed_fields: [],
      notes: `Added on ${MADE_ON} (batch 95) from SHRPA (${p.material}, the Perfumiarz order of 2026-12-13): only its identity. Use and IFRA are a task apart (the user, 2026-12-21: «lo de uso y lo de infra, se dejan como tarea que se abra ya aparte»).`,
      sources: [`SHRPA ${p.material} at ${SHRPA_BASE}`, ...f.sources].join(" · "),
    };
    newMaterials.push(base);
    newCategories.push({ id: category, name: f.name, aliases: [] });
    if (f.cas) {
      const same = [...common.values()].filter((m) => m.cas === f.cas || String(m.other_cas ?? "").includes(f.cas!));
      if (same.length) near.push(`| ${mdCell(f.name)} | ${f.cas} | ${same.map((m) => mdCell(String(m.name))).join("; ")} |`);
    }
  }
  versions.push({
    ...Object.fromEntries(materials.header.map((h) => [h, null])),
    id: product.id,
    owner_id: null,
    name: product.name,
    kind: base.kind,
    solvent: false,
    aliases: [],
    other_cas: [],
    disputed_fields: [],
    category_id: base.category_id,
    based_on_id: base.id,
    supplier: product.supplier || null,
    product: product.product || null,
    lot: product.lot || null,
    purchased_on: product.purchased_on || null,
    purity: product.purity || null,
    house: product.house || null,
    sources: `SHRPA ${p.product} at ${SHRPA_BASE} (exports/app/materials.csv). ${SAID}.`,
  });
  let bottle = "—";
  if (p.as_bought === "diluted") {
    const [dil, share] = p.diluent.split("=");
    const diluent = diluentOf(dil);
    const dilName = String(common.get(diluent)!.name).replace(/ \(.*\)$/, "");
    const id = uuidFor(`frasco:tanda96:${p.product}`);
    bottles.push({
      id,
      user_id: null,
      material_id: product.id,
      fraction: p.fraction,
      solvent: null,
      made_on: MADE_ON,
      description: `De fábrica, al ${pct(p.fraction)} en ${dilName}; registrado el ${MADE_ON}, sin pesar. De dónde sale: SHRPA, plan del pedido (${p.product}: «as_bought diluted, fraction ${p.fraction}, ${p.diluent}»).`,
      label: `de fábrica, al ${pct(p.fraction)}`,
      material_mass_ug: null,
      source_dilution_id: null,
      archived_at: null,
    });
    bottleDiluents.push({ id: uuidFor(`frasco:tanda96:${p.product}:diluyente`), dilution_id: id, user_id: null, diluent_id: diluent, mass_ug: null, fraction: share, position: 0 });
    bottle = `de fábrica, ${pct(p.fraction)} en ${dilName}`;
  }
  rows.push(`| ${p.n} | ${mdCell(String(product.product))} | ${mdCell(String(base.name))} | ${common.has(baseId) ? "ya era común" : "nuevo"} | ${base.cas ?? "—"} | ${product.house || "—"} | ${bottle} |`);
}
for (const m of newMaterials) if (common.has(String(m.id))) throw new Error(`${m.name}: su id ya existe`);

mkdirSync(OUT_COMMON, { recursive: true });
writeTable(join(OUT_COMMON, "materials.csv"), materials.header, [...asCells(materials.rows), ...newMaterials]);
writeTable(join(OUT_COMMON, "material_categories.csv"), categories.header, [...asCells(categories.rows), ...newCategories]);
mkdirSync(OUT_ACCOUNT, { recursive: true });
writeTable(join(OUT_ACCOUNT, "materials.csv"), materials.header, versions);
writeTable(join(OUT_ACCOUNT, "lab_materials.csv"), ["id", "user_id", "material_id"], versions.map((v) => ({ id: uuidFor(`tengo:tanda96:${v.id}`), user_id: null, material_id: v.id })));
writeTable(join(OUT_ACCOUNT, "lab_dilutions.csv"), ["id", "user_id", "material_id", "fraction", "solvent", "made_on", "description", "label", "material_mass_ug", "source_dilution_id", "archived_at"], bottles);
writeTable(join(OUT_ACCOUNT, "lab_dilution_diluents.csv"), ["id", "dilution_id", "user_id", "diluent_id", "mass_ug", "fraction", "position"], bottleDiluents);

const head = `*Generada por \`migracion-v3/tanda-95-pedido-perfumiarz-13-dic.ts\` sobre los datos comunes de \`${BASE}\` y SHRPA en \`${SHRPA_BASE}\` (PR #145).*`;
writeFileSync(
  join(OUT_COMMON, "informe.md"),
  `# Tanda 95 · El pedido de Perfumiarz del 13-dic en lo común: ${newMaterials.length} materiales nuevos

${head} Reescribe \`materials.csv\` y \`material_categories.csv\` enteros.

**Por qué:** ${SAID}.

**Qué entra:** de cada material nuevo, solo su identidad tal como la dio de alta SHRPA (nombre, tipo, CAS, especie, parte, proceso, casa) con las fuentes de SHRPA, y una categoría propia. **Uso e IFRA, aparte**, como pidió el usuario. El id de cada uno es el que SHRPA da en su exportación (UUID v5 de su id), para que su propia carga (T-9138) encuentre las mismas filas.

**S-50:** las columnas de identidad son de SHRPA y su carga a la app aún no existe. Esta tanda no decide nada: copia lo que SHRPA dice, con sus ids.

## Con el mismo CAS que un común que ya había (otro proceso u otro grado: SHRPA los dio por distintos)

| Nuevo | CAS | Común que ya había |
|---|---|---|
${near.join("\n") || "| — | — | — |"}

## Los 42 productos

| n | Producto | Material | | CAS | Casa | Frasco |
|---|---|---|---|---|---|---|
${rows.join("\n")}
`,
  "utf8",
);
writeFileSync(
  join(OUT_ACCOUNT, "informe.md"),
  `# Tanda 96 · Tus 42 productos del pedido de Perfumiarz del 13-dic, en tu cuenta

${head} De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-pendientes.ts\` **después de publicar la tanda 95** (los materiales comunes nuevos).

**Por qué:** ${SAID}.

- ${versions.length} productos tuyos, cada uno sobre su común, con «lo tengo»: los ids, nombres, proveedor, producto y casa son los de la exportación de SHRPA (\`exports/app/materials.csv\`).
- ${bottles.length} frascos de fábrica, de los que llegaron diluidos (el plan de SHRPA, «as_bought»): ${bottles.map((b) => `${versions.find((v) => v.id === b.material_id)?.name} (${b.label})`).join("; ")}. Así la app cuenta su materia pura y su disolvente.
- Tus diluciones (la hoja de 35) no van aquí: las importas en la app cuando estén los materiales.
`,
  "utf8",
);
console.log(`Tanda 95: ${newMaterials.length} comunes nuevos. Tanda 96: ${versions.length} tuyos, ${bottles.length} frascos de fábrica.`);
