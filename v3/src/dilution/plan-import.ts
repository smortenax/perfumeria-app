import { Ratio } from "../core/arith/ratio";
import type { Catalog, CatalogMaterial as Material, Dilution } from "../db/catalog";
import { factoryBottleOf } from "../db/factory";
import { fold } from "../db/search";
import { parseCsv } from "../lib/csv";
import { percentToFraction } from "../format/percent";
import { gramsToMgText } from "../format/mass";
import type { WeighRow } from "./weigh";
import { diluentsOf, inMyBench } from "../db/material-search";

/**
 * «Import planned dilutions» (the user's inbox, 2026-11-25: dilute the Perfumiarz order of 19-nov in
 * batches straight from the app). A table planned outside the app, one row per bottle to make, becomes
 * rows of «Add & weigh», grouped by bottle size, with the % and the grams wanted already written. The
 * scale's grey figures then come from the app's own exact arithmetic (weigh.ts), not from the file:
 * the file's grams are kept only to compare.
 *
 * The columns (the lab's table): material, fraction_pct, from_pct, bottle_ml, batch_g, material_g,
 * diluent, diluent_g, typical_use_pct, typical_use_source, ifra_cat4, note; and, if something was
 * already weighed, material_weighed_g, diluent_weighed_g, tare_g, full_g (empty where not yet). «from_pct» under 100 means
 * the material is weighed from a factory dilution of yours (V3-67), at that %.
 *
 * In two steps (the user, 2026-12-03: «primero el material, luego la dilución… si la importación no capta
 * bien el formato, guaiacol al menos ya está puesto y a mí solo me queda seleccionar qué % uso»): first the
 * material, by its name, its shop product name or another name of yours; then the bottle it is weighed
 * from, among all its live bottles (pure, the factory one, the ones you made). The sheet's «from_pct» only
 * proposes one, the closest; it is never required to match exactly, because a bottle made by weighing
 * has an exact fraction (77 mg / 7.72 g) that no decimal of a sheet equals. The diluent is found by its
 * name, short name or another name. What is not found says so, and that row waits until you pick it.
 */

/** The columns the file must have; the rest are optional. */
export const REQUIRED = ["material", "fraction_pct", "diluent"] as const;

/** One row of the file, as written. */
export interface PlannedDilution {
  /** Its line in the file (the header is line 1). */
  readonly line: number;
  readonly material: string;
  readonly fractionPct: string;
  readonly fromPct: string;
  readonly bottleMl: string;
  readonly batchG: string;
  readonly materialG: string;
  readonly diluent: string;
  /** The diluent the factory bottle comes in (from_pct under 100), if the sheet says it: «IPM», «DPG». */
  readonly fromDiluent: string;
  readonly diluentG: string;
  readonly typicalUsePct: string;
  readonly typicalUseSource: string;
  readonly ifraCat4: string;
  readonly note: string;
  /** What was already weighed, if the sheet says it (optional columns): the material (or its bottle), the diluent, the empty and the full bottle, in grams. */
  readonly materialWeighedG: string;
  readonly diluentWeighedG: string;
  readonly tareG: string;
  readonly fullG: string;
}

/**
 * The optional columns of what was already weighed (the user, 2026-11-25: «agregar automaticamente lo
 * que ya se ha pesado o hacerlo mixto»): a row with them comes in weighed, or half weighed.
 */
export const WEIGHED_COLUMNS = ["material_weighed_g", "diluent_weighed_g", "tare_g", "full_g"] as const;

export type ReadPlan = { readonly ok: true; readonly rows: readonly PlannedDilution[] } | { readonly ok: false; readonly missing: readonly string[] };

/** The decimal comma of a European sheet, as a point; spaces and a trailing «%» out («0,5 %» → «0.5»). */
const num = (x: string | undefined) => (x ?? "").trim().replace(",", ".").replace(/\s*%$/, "");

/** A bottle as a sheet writes it: «20 ml», «20ml», «20» → «20». */
const ml = (x: string | undefined) => num(x).replace(/\s*ml$/i, "");

/**
 * The lab's own sheet writes its headers in Spanish (diluciones-25-nov.xlsx: «Material», «Frasco»,
 * «Diluyente», «% del material de partida», «% objetivo», «Total objetivo (g)», «Material a pesar (g)»,
 * «Material real (g)», «Diluyente a añadir (g)», «Diluyente real (g)», «Notas»). Each is read as its
 * column; a header is compared without case, accents or spaces.
 */
const HEADER_ALIASES: Record<string, string> = {
  material: "material",
  "% objetivo": "fraction_pct",
  "% final": "fraction_pct",
  "% del material de partida": "from_pct",
  "% de partida": "from_pct",
  frasco: "bottle_ml",
  "frasco (ml)": "bottle_ml",
  "total objetivo (g)": "batch_g",
  "material a pesar (g)": "material_g",
  diluyente: "diluent",
  "diluyente de fabrica": "from_diluent",
  "diluyente de partida": "from_diluent",
  "diluyente del material de partida": "from_diluent",
  "diluyente a anadir (g)": "diluent_g",
  "material real (g)": "material_weighed_g",
  "diluyente real (g)": "diluent_weighed_g",
  "tara (g)": "tare_g",
  tara: "tare_g",
  "lleno (g)": "full_g",
  "peso lleno (g)": "full_g",
  notas: "note",
  nota: "note",
};
const headerKey = (h: string): string => {
  const clean = h.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  return HEADER_ALIASES[clean] ?? clean;
};

/**
 * Reads the file (CSV with commas, or tabs as pasted from a sheet, or the rows of an .xlsx). The header
 * is the first row with the column «material»: the title and instructions a sheet has above it are
 * skipped, and the table ends at its first blank row (below it, a sheet has its totals and notes).
 */
export function readDilutionPlan(text: string): ReadPlan {
  return readDilutionRows(gridOf(text));
}

/** The same, from rows already split into cells (an .xlsx, lib/xlsx.ts). */
export function readDilutionRows(grid: readonly (readonly string[])[]): ReadPlan {
  const at = grid.findIndex((row) => row.some((c) => headerKey(c) === "material"));
  if (at < 0) return { ok: false, missing: [...REQUIRED] };
  const header = grid[at].map(headerKey);
  const missing = REQUIRED.filter((c) => !header.includes(c));
  if (missing.length > 0) return { ok: false, missing };
  const body = grid.slice(at + 1);
  const blank = body.findIndex((row) => row.every((c) => c.trim() === ""));
  const rows = (blank < 0 ? body : body.slice(0, blank)).map((cells, i) => {
    const get = (k: string) => {
      const col = header.indexOf(k);
      return col < 0 ? "" : (cells[col] ?? "").trim();
    };
    return {
      line: at + i + 2,
      material: get("material"),
      fractionPct: num(get("fraction_pct")),
      fromPct: num(get("from_pct")),
      bottleMl: ml(get("bottle_ml")),
      batchG: num(get("batch_g")),
      materialG: num(get("material_g")),
      diluent: get("diluent"),
      fromDiluent: get("from_diluent"),
      diluentG: num(get("diluent_g")),
      typicalUsePct: num(get("typical_use_pct")),
      typicalUseSource: get("typical_use_source"),
      ifraCat4: num(get("ifra_cat4")),
      note: get("note"),
      materialWeighedG: num(get("material_weighed_g")),
      diluentWeighedG: num(get("diluent_weighed_g")),
      tareG: num(get("tare_g")),
      fullG: num(get("full_g")),
    };
  });
  return { ok: true, rows: rows.filter((r) => r.material !== "") };
}

/** Text as rows of cells: by tabs when its lines have tabs and no commas (pasted from a sheet), else CSV. */
function gridOf(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const lines = clean.split(/\r?\n/);
  const tabbed = lines.some((l) => l.includes("\t"));
  return tabbed ? lines.map((l) => l.split("\t")) : parseCsv(clean);
}

/** What a row still needs before it can be weighed. */
export type PlanProblem = "material" | "materialTwice" | "diluent" | "source" | "fromDiluent" | "percent" | "further";

/** Why the proposed bottle is not quite the sheet's: another %, or another factory diluent. Neither stops the row. */
export type SourceOff = "percent" | "diluent";

export interface PlanMatch {
  readonly planned: PlannedDilution;
  /** Your material it found; null when none or more than one. */
  readonly materialId: string | null;
  /** The materials with that name, when there are two or more. */
  readonly candidates: readonly string[];
  /** How it was found: the same name, or a similar one (without maker or strength) to check. */
  readonly by: "name" | "similar" | null;
  readonly diluentId: string | null;
  /** The bottle it is weighed from, or null for pure: the one you picked, else the closest to from_pct. */
  readonly sourceId: string | null;
  /** The material's live bottles it can be weighed from (pure is always there too). */
  readonly sources: readonly string[];
  /** How the proposed bottle differs from what the sheet says; empty when it is the same, or you picked it. */
  readonly sourceOff: readonly SourceOff[];
  /** The diluent of the factory bottle the sheet names (from_diluent), found among the diluents. */
  readonly fromDiluentId: string | null;
  /**
   * A factory bottle of the material, when the sheet says pure (from_pct empty or 100): it does not stop
   * the row (you may have the pure too), but says so, because weighing from the bottle as if it were pure
   * would save ten times the material and lose its diluent.
   */
  readonly factoryHint: string | null;
  readonly problems: readonly PlanProblem[];
}

const keysOf = (m: Material) => [m.name, m.product ?? "", m.abbreviation ?? "", ...m.aliases].map(fold).filter((k) => k !== "");

/** A diluent also by its name without what is in brackets: «DPG (dipropylene glycol)» is «DPG». */
const solventKeys = (m: Material) => [...keysOf(m), fold(m.name.replace(/\s*\(.*\)\s*$/, ""))].filter((k) => k !== "");

/**
 * A name without its maker or its strength, as shops and sheets add them: «Wool Absolute (Biolandes)»,
 * «Hydroxyambran 50% (IPM)», «Meta Cresol 10 % (DPG)», «Ambroxan® (powder)» → «woolabsolute»,
 * «hidroxiambran», «metacresol», «ambroxan».
 */
export const bareName = (name: string): string => fold(name.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s*\d+([.,]\d+)?\s*%\s*$/, ""));

function indexBy(materials: readonly Material[], keys = keysOf): Map<string, string[]> {
  const by = new Map<string, string[]>();
  for (const m of materials)
    for (const k of new Set(keys(m))) {
      const list = by.get(k) ?? [];
      list.push(m.id);
      by.set(k, list);
    }
  return by;
}

/** The pure % as a fraction (0 < x < 1 for the bottle, up to 1 for «from»), or null. */
const fractionOf = (pct: string): Ratio | null => {
  const f = percentToFraction(pct);
  return f && f.sign() > 0 && f.cmp(Ratio.ONE) <= 0 ? f : null;
};

/**
 * Each row against your materials: the material in «My library» (not the diluents), the diluent among all
 * the diluents (common first), the source bottle among the material's own that say their diluents.
 */
export function matchDilutionPlan(rows: readonly PlannedDilution[], catalog: Catalog, userId: string | null = null): PlanMatch[] {
  const all = [...catalog.materials.values()];
  // «My library», as the search of the dilutions (db/material-search.ts): your versions and what you marked «I have it».
  const library = inMyBench(catalog);
  const mine = all.filter((m) => library(m) && (userId === null || m.ownerId === null || m.ownerId === userId));
  const solvents = diluentsOf(catalog);
  const byName = indexBy(mine);
  const byBare = indexBy(mine, (m) => [bareName(m.name), ...(m.product ? [bareName(m.product)] : [])].filter((k) => k !== ""));
  const bySolvent = indexBy(solvents, solventKeys);
  return rows.map((planned) => {
    const problems: PlanProblem[] = [];
    const from = fromOf(planned);
    const exact = byName.get(fold(planned.material)) ?? [];
    // Not by its name: by the name without maker or strength, then a longer name of yours that starts
    // with it («Thujopsene» → «Thujopsene natural»); among several, the one with its factory bottle.
    const bare = bareName(planned.material);
    let similar = exact.length ? [] : (byBare.get(bare) ?? []);
    if (!exact.length && !similar.length && bare.length >= 5) similar = mine.filter((m) => bareName(m.name).startsWith(bare)).map((m) => m.id);
    if (similar.length > 1 && from && from.cmp(Ratio.ONE) < 0) {
      const withBottle = similar.filter((id) => liveBottles(catalog, id).length > 0);
      if (withBottle.length > 0) similar = withBottle;
    }
    const found = [...new Set(exact.length ? exact : similar)];
    const materialId = found.length === 1 ? found[0] : null;
    const by = materialId ? (exact.length ? "name" : "similar") : null;
    if (found.length === 0) problems.push("material");
    if (found.length > 1) problems.push("materialTwice");
    const diluentId = solventOf(bySolvent, planned.diluent);
    if (!diluentId) problems.push("diluent");
    const fromDiluentId = planned.fromDiluent ? solventOf(bySolvent, planned.fromDiluent) : null;
    const source = sourceOf(catalog, planned, materialId, from, fromDiluentId, undefined);
    return { planned, materialId, candidates: found.length > 1 ? found : [], by, diluentId, ...source, problems: [...problems, ...source.problems] };
  });
}

/**
 * Where the sheet says the material is weighed from: «from_pct»; if empty, a strength in the material's
 * name («Guaiacol 10 %» → 10 %); else pure.
 */
function fromOf(planned: PlannedDilution): Ratio | null {
  if (planned.fromPct) return fractionOf(planned.fromPct);
  const inName = planned.material.replace(/\s*\([^)]*\)\s*$/, "").match(/(\d+(?:[.,]\d+)?)\s*%\s*$/)?.[1];
  return (inName && fractionOf(inName.replace(",", "."))) || Ratio.ONE;
}

/** The material's bottles it can be weighed from: not archived, that say their diluents; the newest first. */
export function liveBottles(catalog: Catalog, materialId: string): Dilution[] {
  return (catalog.dilutions.get(materialId) ?? []).filter((d) => !d.archivedAt && d.diluents.length > 0).sort((a, b) => (b.madeOn ?? "").localeCompare(a.madeOn ?? ""));
}

/** A diluent by its name or another of its names; «Alcohol 96º», «Ethanol 96 %»: also without its strength. */
function solventOf(bySolvent: ReadonlyMap<string, string[]>, name: string): string | null {
  return (bySolvent.get(fold(name)) ?? bySolvent.get(fold(name.replace(/\s*\d+([.,]\d+)?\s*(º|°|%)?\s*$/, ""))))?.[0] ?? null;
}

/**
 * The bottle a row is weighed from, and what is off. Picked by you (an id, or null for pure): that one.
 * Else, from under 100 %: the closest of yours to that %, in the factory diluent the sheet names when one
 * of yours is in it; none of yours at all stops the row until you pick pure or add the bottle. Pure: none,
 * but a factory bottle of the material is pointed out (factoryHint). The % wanted must be under the bottle's.
 */
function sourceOf(catalog: Catalog, planned: PlannedDilution, materialId: string | null, from: Ratio | null, fromDiluentId: string | null, picked: string | null | undefined) {
  const problems: PlanProblem[] = [];
  if (planned.fromDiluent && !fromDiluentId) problems.push("fromDiluent");
  const target = fractionOf(planned.fractionPct);
  const bottles = materialId ? liveBottles(catalog, materialId) : [];
  const sources = bottles.map((d) => d.id);
  const none = { sourceId: null, sources, sourceOff: [] as SourceOff[], fromDiluentId, factoryHint: null };
  if (!target || target.cmp(Ratio.ONE) >= 0 || (!from && picked === undefined)) return { ...none, problems: [...problems, "percent" as const] };
  const further = (f: Ratio) => (target.cmp(f) >= 0 ? (["further"] as const) : []);
  if (!materialId) return { ...none, problems: [...problems, ...further(from ?? Ratio.ONE)] };
  // A bottle picked for another material (you changed the material after) is forgotten.
  const chosen = bottles.find((d) => d.id === picked);
  if (picked === null || chosen) return { ...none, sourceId: chosen?.id ?? null, problems: [...problems, ...further(chosen?.fraction ?? Ratio.ONE)] };
  if (from!.cmp(Ratio.ONE) >= 0) return { ...none, factoryHint: factoryBottleOf(catalog, materialId)?.id ?? null, problems: [...problems, ...further(Ratio.ONE)] };
  const best = closestBottle(bottles, from!, fromDiluentId);
  if (!best) return { ...none, problems: [...problems, "source" as const] };
  const sourceOff: SourceOff[] = [];
  if (best.fraction.cmp(from!) !== 0) sourceOff.push("percent");
  if (fromDiluentId && !best.diluents.some((x) => x.diluentId === fromDiluentId)) sourceOff.push("diluent");
  return { ...none, sourceId: best.id, sourceOff, problems: [...problems, ...further(best.fraction)] };
}

/**
 * Of the bottles, the one to propose for a sheet's «from»: those in the diluent named first (if any is),
 * then the closest %; between equals, the newest (the list comes newest first).
 */
export function closestBottle(bottles: readonly Dilution[], from: Ratio, diluentId: string | null = null): Dilution | undefined {
  const inIt = diluentId ? bottles.filter((d) => d.diluents.some((x) => x.diluentId === diluentId)) : [];
  const pool = inIt.length > 0 ? inIt : bottles;
  const gap = (d: Dilution) => {
    const g = d.fraction.sub(from);
    return g.sign() < 0 ? g.neg() : g;
  };
  return pool.reduce<Dilution | undefined>((best, d) => (!best || gap(d).cmp(gap(best)) < 0 ? d : best), undefined);
}

export interface PlanChoice {
  readonly materialId?: string;
  readonly diluentId?: string;
  /** The bottle to weigh from: an id, or null for pure; absent, the one proposed. */
  readonly sourceId?: string | null;
}

/** A row's match once you have picked what was missing or another bottle (the material, the diluent, the bottle). */
export function withChoice(catalog: Catalog, match: PlanMatch, choice: PlanChoice): PlanMatch {
  const materialId = choice.materialId ?? match.materialId;
  const diluentId = choice.diluentId ?? match.diluentId;
  const problems: PlanProblem[] = [];
  if (!materialId) problems.push(match.candidates.length > 1 ? "materialTwice" : "material");
  if (!diluentId) problems.push("diluent");
  const source = sourceOf(catalog, match.planned, materialId, fromOf(match.planned), match.fromDiluentId, choice.sourceId);
  const by = choice.materialId ? "name" : match.by;
  return { ...match, materialId, by, diluentId, ...source, problems: [...problems, ...source.problems] };
}

/** The rows ready to weigh, as «Add & weigh» takes them: by bottle size, then as in the file. */
export function weighRowsOf(matches: readonly PlanMatch[], key: () => string): WeighRow[] {
  // The bottle's size only orders the groups: read as a decimal, like a %, and compared.
  const ml = (m: PlanMatch) => percentToFraction(m.planned.bottleMl);
  return matches
    .filter((m) => m.problems.length === 0 && m.materialId && m.diluentId)
    .map((m, i) => ({ m, i, size: ml(m) }))
    .sort((a, b) => (a.size && b.size ? a.size.cmp(b.size) : a.size ? -1 : b.size ? 1 : 0) || a.i - b.i)
    .map(({ m }) => ({
      key: key(),
      materialId: m.materialId!,
      sourceId: m.sourceId,
      target: m.planned.fractionPct,
      total: gramsToMgText(m.planned.batchG),
      weighed: gramsToMgText(m.planned.materialWeighedG),
      diluents: [{ diluentId: m.diluentId!, share: "", weighed: gramsToMgText(m.planned.diluentWeighedG) }],
      note: m.planned.note,
      bottleMl: m.planned.bottleMl || undefined,
      tare: gramsToMgText(m.planned.tareG),
      gross: gramsToMgText(m.planned.fullG),
      plan: {
        materialG: gramsToMgText(m.planned.materialG),
        diluentG: gramsToMgText(m.planned.diluentG),
        typicalUsePct: m.planned.typicalUsePct,
        ifraCat4: m.planned.ifraCat4,
      },
    }));
}
