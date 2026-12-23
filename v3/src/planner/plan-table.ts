import { Ratio } from "../core/arith/ratio";
import type { Catalog, CatalogMaterial } from "../db/catalog";
import { fold, normalize, search, type SearchIndex } from "../db/search";
import { defaultStart } from "../db/starting";
import { gramsToUg, mgToUg } from "../format/mass";
import { percentToFraction } from "../format/percent";
import { parseCsv } from "../lib/csv";
import { bottleOptions } from "./bottles";
import type { PlanFile, PlanFileLine } from "./plan-json";

/**
 * A formula template as a table (the user, 2026-12-21: «cuando hago un planteamiento … que pueda importar ese planteamiento
 * con las cantidades … esos materiales justos de la plantilla no los tienes que seleccionar a mano, sino se ponen, solo
 * tienes que decir la cantidad»; «parecido al de las diluciones … pero faltaría solo la variante del porcentaje, o sea, de
 * si se utiliza en una botella o en otra»). One row per material: the material, optionally the variant of yours it is
 * (supplier, house, origin), the bottle it is weighed from (its %, and its diluent), and what to put, in mg or g. It
 * becomes a weighed plan (V3-124): on the bench each step comes with its material and its bottle already chosen, and the
 * scale's figure is all that is left to say.
 *
 * Read like «Import planned dilutions» (dilution/plan-import.ts): CSV, tabs pasted from a sheet, or an .xlsx; the header is
 * the first row with «material» (what a sheet has above it is skipped) and the table ends at its first blank row. Headers in
 * English or Spanish, without case or accents. Reading matches nothing; the review screen finds materials and bottles.
 */

/** A header as its column: «Material», «Variante», «% frasco», «Diluyente», «mg», «g», «Grupo», «CAS». */
const HEADER_ALIASES: Record<string, TemplateColumn> = {
  material: "material",
  "materia prima": "material",
  ingrediente: "material",
  variant: "variant",
  variante: "variant",
  version: "variant",
  proveedor: "variant",
  supplier: "variant",
  casa: "variant",
  marca: "variant",
  cas: "cas",
  "%": "bottle_pct",
  bottle: "bottle_pct",
  "bottle %": "bottle_pct",
  bottle_pct: "bottle_pct",
  "% bottle": "bottle_pct",
  frasco: "bottle_pct",
  "frasco %": "bottle_pct",
  "% frasco": "bottle_pct",
  "% del frasco": "bottle_pct",
  bote: "bottle_pct",
  "% bote": "bottle_pct",
  dilucion: "bottle_pct",
  "% dilucion": "bottle_pct",
  dilution: "bottle_pct",
  from_pct: "bottle_pct",
  "% de partida": "bottle_pct",
  concentracion: "bottle_pct",
  diluent: "diluent",
  diluyente: "diluent",
  disolvente: "diluent",
  solvent: "diluent",
  mg: "mg",
  "(mg)": "mg",
  "cantidad (mg)": "mg",
  "masa (mg)": "mg",
  "peso (mg)": "mg",
  mass_mg: "mg",
  amount_mg: "mg",
  "amount (mg)": "mg",
  cantidad: "mg",
  g: "g",
  gramos: "g",
  "cantidad (g)": "g",
  "masa (g)": "g",
  "peso (g)": "g",
  mass_g: "g",
  "amount (g)": "g",
  group: "group",
  grupo: "group",
  bloque: "group",
  piso: "group",
};

type TemplateColumn = "material" | "variant" | "cas" | "bottle_pct" | "diluent" | "mg" | "g" | "group";

const headerKey = (h: string): TemplateColumn | null => {
  const clean = normalize(h).replace(/\s+/g, " ").trim();
  return HEADER_ALIASES[clean] ?? null;
};

/** The decimal comma of a European sheet, as a point; spaces and a trailing «%», «mg» or «g» out. */
const num = (x: string) => x.trim().replace(/\s/g, "").replace(",", ".").replace(/(%|mg|g)$/i, "");

/** The bottle a row asks for: as you have it (empty, «puro», «neat», «fábrica», 100 %), or a strength. */
export type TemplateBottle = { readonly kind: "asHad"; /** The row says it is pure, not only «as you have it». */ readonly pure?: true } | { readonly kind: "percent"; readonly fraction: Ratio; readonly text: string };

const AS_HAD = ["", "fabrica", "de fabrica", "factory", "tal cual", "como lo tengo"];
const PURE = ["puro", "pura", "neat", "pure", "100"];

function bottleOf(text: string): TemplateBottle | null {
  const t = normalize(text).trim();
  if (AS_HAD.includes(t)) return { kind: "asHad" };
  if (PURE.includes(t) || PURE.includes(num(t))) return { kind: "asHad", pure: true };
  const f = percentToFraction(num(t));
  if (!f || f.sign() <= 0) return null;
  return f.cmp(Ratio.ONE) >= 0 ? { kind: "asHad", pure: true } : { kind: "percent", fraction: f, text: num(t) };
}

/** A template row, beyond what a plan line says: what to put and from which bottle. */
export interface TemplateRow {
  readonly variant: string | null;
  /** null when the % written is not read (the line says so). */
  readonly bottle: TemplateBottle | null;
  readonly diluent: string | null;
  /** What to put of that bottle, in micrograms; null when the row says none (you say it at the scale). */
  readonly massUg: bigint | null;
}

export type TemplateProblem = "bottle" | "mass";

export interface TemplateLine extends PlanFileLine {
  readonly template: TemplateRow;
  readonly templateProblem: TemplateProblem | null;
}

export type TemplateRead = { readonly ok: true; readonly plan: Omit<PlanFile, "lines"> & { readonly lines: readonly TemplateLine[] } } | { readonly ok: false; readonly problem: "no-material" | "no-lines" };

/** Text as rows of cells: by tabs when it has tabs (pasted from a sheet), else CSV (commas or semicolons). */
export function gridOf(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const lines = clean.split(/\r?\n/);
  if (lines.some((l) => l.includes("\t"))) return lines.map((l) => l.split("\t"));
  const first = lines.find((l) => l.trim() !== "") ?? "";
  // A Spanish sheet saves CSV with «;», because «,» is its decimal mark.
  return first.includes(";") && !first.includes(",") ? lines.map((l) => l.split(";")) : parseCsv(clean);
}

/** Reads a template table; `name` is the plan's name (the file's, without its extension). */
export function templateFromText(text: string, name: string | null = null): TemplateRead {
  return templateFromRows(gridOf(text), name);
}

export function templateFromRows(grid: readonly (readonly string[])[], name: string | null = null): TemplateRead {
  const at = grid.findIndex((row) => row.some((c) => headerKey(c) === "material"));
  if (at < 0) return { ok: false, problem: "no-material" };
  const header = grid[at].map(headerKey);
  const body = grid.slice(at + 1);
  const blank = body.findIndex((row) => row.every((c) => c.trim() === ""));
  const rows = blank < 0 ? body : body.slice(0, blank);
  const lines = rows
    .map((cells) => (col: TemplateColumn) => {
      const i = header.indexOf(col);
      return i < 0 ? "" : (cells[i] ?? "").trim();
    })
    .filter((get) => get("material") !== "")
    .map((get, i): TemplateLine => {
      const bottle = bottleOf(get("bottle_pct"));
      const mgText = num(get("mg"));
      const gText = num(get("g"));
      const massUg = mgText ? mgToUg(mgText) : gText ? gramsToUg(gText) : null;
      const massBad = (mgText !== "" || gText !== "") && massUg === null;
      return {
        index: i + 1,
        material: get("material"),
        materialId: null,
        cas: get("cas") || null,
        parts: null,
        shape: null,
        group: get("group") || null,
        problem: null,
        template: { variant: get("variant") || null, bottle, diluent: get("diluent") || null, massUg: massBad ? null : massUg },
        templateProblem: bottle === null ? "bottle" : massBad ? "mass" : null,
      };
    });
  if (lines.length === 0) return { ok: false, problem: "no-lines" };
  return { ok: true, plan: { name, created: null, source: null, lines } };
}

/** What a variant can be written as in a material of yours: its name, shop product, supplier, house, origin, other names. */
const variantKeys = (m: CatalogMaterial) => [m.name, m.product, m.supplier, m.house, m.origin, m.originRegion, ...m.aliases].filter((x): x is string => !!x).map(fold);

const hasVariant = (m: CatalogMaterial, variant: string) => {
  const v = fold(variant);
  return v !== "" && variantKeys(m).some((k) => k.includes(v));
};

/**
 * A match narrowed by the row's variant («láudano» + «Maese»): of the materials found, the one that says it. None says it:
 * the name and the variant are searched together. A single material found that does not say the variant is left for you
 * to check, never taken in silence.
 */
interface Matched {
  readonly line: { readonly material: string };
  readonly status: "found" | "doubtful" | "missing" | "invalid";
  readonly candidates: readonly CatalogMaterial[];
  readonly by: string | null;
}

export function withVariant<M extends Matched>(match: M, variant: string | null, catalog: Catalog, index: SearchIndex, ownerId: string): M {
  if (!variant || match.status === "invalid") return match;
  const own = (m: CatalogMaterial) => !m.solvent && m.kind !== "frozen" && (m.ownerId === null || m.ownerId === ownerId);
  // Your versions of what was found are candidates too: the variant is what tells them apart.
  const ids = new Set(match.candidates.map((m) => m.id));
  const pool = [...match.candidates, ...[...catalog.materials.values()].filter((m) => own(m) && m.basedOnId !== null && ids.has(m.basedOnId) && !ids.has(m.id))];
  let said = pool.filter((m) => hasVariant(m, variant));
  if (said.length === 0) {
    const near = search(index, `${match.line.material} ${variant}`, 8).flatMap((r) => r.members.map((x) => x.material));
    said = [...new Map(near.filter((m) => own(m) && hasVariant(m, variant)).map((m) => [m.id, m])).values()];
  }
  const yours = said.filter((m) => m.ownerId === ownerId);
  const best = yours.length > 0 ? yours : said;
  if (best.length === 1) return { ...match, status: "found", candidates: [best[0], ...pool.filter((m) => m.id !== best[0].id)].slice(0, 6), by: match.by ?? "search" };
  if (best.length > 1) return { ...match, status: "doubtful", candidates: best.slice(0, 6) };
  return match.status === "found" ? { ...match, status: "doubtful" } : match;
}

/** The bottle proposed for a row, and whether it is not quite what the row says. */
export interface ProposedBottle {
  /** The bottle; null for the material as you have it (neat). undefined: none of yours is near the % written. */
  readonly dilutionId: string | null | undefined;
  /** The proposed bottle has another % than the row's, or another diluent. */
  readonly off: boolean;
  /** The row says pure and the bottle proposed is the diluted one the material came in: the import says so. */
  readonly notPure?: true;
}

/**
 * The bottle a row is weighed from, among the material's (bottleOptions, the bench's own boxes): «as you have it» is its
 * factory bottle when it came diluted; a % takes the bottle closest to it by ratio, in the diluent named when one is, and
 * none more than twice away («al 10» never takes the 1 %), as dictating a bottle does.
 */
export function proposeBottle(catalog: Catalog, materialId: string, row: TemplateRow): ProposedBottle {
  // A % that is not read proposes nothing: the line waits for you to pick its bottle, never «neat» in silence.
  if (!row.bottle) return { dilutionId: undefined, off: true };
  if (row.bottle.kind === "asHad") {
    const dilutionId = defaultStart(catalog, materialId);
    return row.bottle.pure && dilutionId !== null ? { dilutionId, off: true, notPure: true } : { dilutionId, off: false };
  }
  const want = row.bottle.fraction;
  const options = bottleOptions(catalog, materialId).filter((o) => o.id !== null);
  const diluentKey = row.diluent ? fold(row.diluent) : null;
  const inDiluent = (id: string | null) => {
    if (!diluentKey || !id) return false;
    const bottle = catalog.dilutions.get(materialId)?.find((d) => d.id === id);
    const names = [...(bottle?.diluents ?? []).map((x) => catalog.materials.get(x.diluentId)).flatMap((m) => (m ? [m.name, m.abbreviation ?? "", ...m.aliases] : [])), bottle?.solvent ?? ""];
    return names.some((n) => n !== "" && (fold(n).startsWith(diluentKey) || diluentKey.startsWith(fold(n))));
  };
  const far = (f: Ratio) => {
    const r = f.div(want);
    return r.gt(Ratio.ONE) ? r : Ratio.ONE.div(r);
  };
  const near = options.filter((o) => !far(o.fraction).gt(Ratio.of(2)));
  const pool = near.some((o) => inDiluent(o.id)) ? near.filter((o) => inDiluent(o.id)) : near;
  const best = [...pool].sort((a, b) => far(a.fraction).cmp(far(b.fraction)))[0];
  if (!best) return { dilutionId: undefined, off: true };
  return { dilutionId: best.id, off: best.fraction.cmp(want) !== 0 || (diluentKey !== null && !inDiluent(best.id)) };
}

/**
 * A template's amount, to add on top of what the formula already has (2026-12-21, «importar un plan por encima»): a plan
 * asks for a total of pure matter and the bench puts what is missing, so the step asks for what is there plus the file's
 * amount, in the line's bottle (rounded up to the µg).
 */
export function onTopOf(massUg: bigint, pouredPureUg: Ratio | undefined, fraction: Ratio | null): bigint {
  if (!pouredPureUg || pouredPureUg.sign() <= 0 || !fraction || fraction.sign() <= 0) return massUg;
  const more = pouredPureUg.div(fraction);
  return massUg + more.num / more.den + (more.num % more.den === 0n ? 0n : 1n);
}
