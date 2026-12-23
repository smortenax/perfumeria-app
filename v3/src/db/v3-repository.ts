import { supplierShop } from "./maese";
import { engineMaterial } from "./formulas";
import type { Dose, DoseBasis } from "./catalog";
import type { IfraCardState } from "./to-ifra";
import { coloursOf, familyOf, PALETTE } from "../families/palette";
import { texts as appTexts } from "../i18n/en";
import type { GlossaryData } from "./useGlossary";
import { type CatalogEntry, type IfraState, type ScentFamily, searchCatalog, type UsageData } from "../lib/catalog/catalog";
import { isArchived, searchFieldsOf, shadowedByYours } from "./material-search";
import type { MaterialRepository } from "../lib/catalog/repository";
import { texts } from "../i18n/bench";

/**
 * The workbench's materials from the v3 (V3-52): the ported workbench reads a repository of the
 * v2's shape, and this one is made from the v3's catalog and IFRA. A material's key is its id, so
 * a line of a formula is the material of the glossary it was poured from (loadFormula, toIfra).
 * What the v3 does not have yet (the family's colour, the provenance of each figure) is left out,
 * never invented (§1.2).
 */

const STATE: Readonly<Record<IfraCardState["state"], IfraState>> = {
  prohibited: "prohibido",
  ceiling: "con-techo",
  requirement: "condicion",
  "by-constituents": "por-constituyentes",
  "no-data": "sin-dato",
  "no-standard": "sin-estandar",
};

/** The families of the palette as the workbench draws them (P48): it is light only, as the v2's sketches. */
// Named in the interface's language (V3-71): the palette file keeps its Spanish names, the bench shows the English ones.
const SCENT_FAMILIES: readonly ScentFamily[] = [...PALETTE.values()]
  .sort((a, b) => a.order - b.order)
  .map((f) => ({ name: appTexts.sheet.families[f.family], short: appTexts.sheet.families[f.family], colour: f.light, order: f.order, covers: f.covers }));
const scentOf = new Map([...PALETTE.keys()].map((k, i) => [k, SCENT_FAMILIES.find((s) => s.name === appTexts.sheet.families[k]) ?? SCENT_FAMILIES[i]]));

/**
 * Fraterworks' statistics («web: Fraterworks», read off its pages) give the least and the most ever
 * seen in a formula, up to 54 % for Polysantol: what someone did once, not a usual range. Only the
 * median counts as use; with no median, the maximum stays as an «up to».
 */
function withoutExtremes(d: Dose): Dose {
  if (!/^web: Fraterworks/i.test(d.source)) return d;
  return d.typical ? { ...d, min: null, max: null } : { ...d, min: null };
}

const DOSE_BASIS_ORDER: Record<DoseBasis, number> = { concentrate: 0, finished_product: 1, undeclared: 2 };

/**
 * The dose the bench draws when several sources give one (V3-142): the one that says its base, the
 * concentrate first; then a consensus over a single source; then the one that says more (two ends, a
 * typical figure, only «up to»). A tie goes to the id, so the same material always shows the same one.
 */
export function doseToShow(doses: readonly Dose[]): Dose | undefined {
  const rank = (d: Dose) => [DOSE_BASIS_ORDER[d.basis], d.authority === "consensus" ? 0 : 1, d.min && d.max ? 0 : d.typical ? 1 : d.max ? 2 : 3];
  return doses
    .filter((d) => d.min || d.max || d.typical)
    .sort((a, b) => {
      const [x, y] = [rank(a), rank(b)];
      const i = x.findIndex((v, at) => v !== y[at]);
      return i >= 0 ? x[i] - y[i] : a.id < b.id ? -1 : 1;
    })[0];
}

/** Your version's own dose first; but if all it says is «up to», the audited range of its common (V3-142). */
export function doseOfVersion(own: readonly Dose[], common: readonly Dose[]): Dose | undefined {
  const [mine, general] = [doseToShow(own.map(withoutExtremes)), doseToShow(common.map(withoutExtremes))];
  if (!mine) return general;
  return !mine.min && !mine.typical && general?.authority === "consensus" ? general : mine;
}

export function repositoryOfV3(data: GlossaryData): MaterialRepository & { readonly searchable: readonly CatalogEntry[] } {
  const entries: CatalogEntry[] = [];
  for (const m of data.catalog.materials.values()) {
    // A frozen formula is poured with its vector, which the workbench builds for the ones its bench may use (V3-19, V3-49).
    if (m.kind === "frozen") continue;
    const base = m.basedOnId ? data.catalog.materials.get(m.basedOnId) : undefined;
    // What it is found by: the same fields as every MaterialPicker (db/material-search.ts).
    const { abbreviation, cas, aliases, search, folded } = searchFieldsOf(data.catalog, m);
    const dose = doseOfVersion(m.doses, base?.doses ?? []);
    const usage: UsageData | undefined = dose
      ? {
          ...(dose.min ? { min: dose.min } : {}),
          ...(dose.max ? { max: dose.max } : {}),
          ...(dose.typical ? { typical: dose.typical } : {}),
          basis: dose.basis,
          ...(/^ESTIMATE\b/.test(dose.notes ?? "") ? { estimate: true } : {}),
          consensus: dose.authority === "consensus" ? "consenso" : "recomendacion",
          sources: dose.source,
        }
      : undefined;
    // Its family's colour (V3-38), or the one fixed for it, which then draws it in its family.
    const family = familyOf(data.catalog, m);
    const scent = family ? scentOf.get(family) : undefined;
    const colours = scent ? coloursOf(data.catalog, m) : null;
    entries.push({
      material: engineMaterial(m, data.catalog),
      supplierShop: supplierShop(m),
      group: m.ownerId !== null ? "own" : m.solvent ? "diluent" : "base",
      code: abbreviation ?? "",
      icon: abbreviation ?? "",
      chemicalName: m.name,
      cas,
      state: STATE[data.ifraStates.get(m.id)?.state ?? "no-data"],
      search,
      folded,
      ...(aliases.length ? { aliases } : {}),
      ...(m.product ? { shopNames: [m.product] } : {}),
      ...(usage ? { usage } : {}),
      ...(scent && colours ? { family: { family: colours.light === scent.colour ? scent : { ...scent, colour: colours.light }, confidence: m.confidence ?? "" } } : {}),
      // Your version of a common is one row with it, yours first (as a maker's product in the v2, P62).
      ...(m.ownerId !== null && (m.supplier || base)
        ? { maker: { name: m.supplier ?? texts.bench.yourVersion, code: m.code ?? "", ...(base ? { general: base.id } : {}) } }
        : {}),
    });
  }
  const byKey = new Map(entries.map((e) => [e.material.key, e]));
  const shadowed = shadowedByYours(data.catalog);
  return {
    version: "v2",
    entries,
    // What the add bar offers: not a common material you have your own version of; yours stands for it (2026-12-11).
    // Nor what you archived: it stays in the formulas that use it (2026-12-21, duplicates in the search).
    searchable: entries.filter((e) => !shadowed.has(e.material.key) && !isArchived(data.catalog.materials.get(e.material.key))),
    search: (query, limit) => searchCatalog(entries, query, limit),
    get: (key) => byKey.get(key),
    ifraData: () => data.ifra,
    families: SCENT_FAMILIES,
    source: { amendment: "51", generated: data.catalog.dataCommit ?? "" },
  };
}

/**
 * The v2's diluents of the bar, by the name of the common diluent each one is in the v3 (batch 10: Etanol, DPG, IPM;
 * V3-53: the other four). In English since batch 36 (V3-71), and in Spanish as a copy loaded before it has them.
 */
export const DILUENT_NAMES: Readonly<Record<string, RegExp>> = {
  "solv:alcohol": /^(ethanol|etanol)/i,
  "solv:dpg": /^dpg/i,
  "solv:ipm": /^ipm/i,
  "solv:dep": /^dep$/i,
  "solv:tec": /^tec$/i,
  "solv:triacetina": /^(triacetin|triacetina)$/i,
  "solv:bb": /^(benzyl benzoate|benzoato de bencilo)$/i,
};

/**
 * The id in the v3 of a key the bar gives: a material's key is already its id; a diluent of the bar
 * («solv:dpg») is the common diluent of that name. One the v3 does not have is said, not guessed.
 */
export function v3IdOf(data: Pick<GlossaryData, "catalog">): (key: string) => string {
  const solvents = [...data.catalog.materials.values()].filter((m) => m.ownerId === null && m.solvent);
  return (key) => {
    const name = DILUENT_NAMES[key];
    if (!name) return key;
    const found = solvents.filter((m) => name.test(m.name));
    if (found.length !== 1) throw new Error(`the diluent ${key} is ${found.length ? "more than one" : "not one"} of the common materials`);
    return found[0].id;
  };
}

const searchCache = new WeakMap<object, { readonly states: object; readonly entries: readonly CatalogEntry[] }>();

/**
 * The entries every search of a material reads (2026-12-03): the add bar's, so a picker of the dilutions finds and
 * shows a material as the formula does. Made once per catalog and IFRA states.
 */
export function searchEntriesOf(data: GlossaryData): readonly CatalogEntry[] {
  const hit = searchCache.get(data.catalog);
  if (hit && hit.states === data.ifraStates) return hit.entries;
  const entries = repositoryOfV3(data).entries;
  searchCache.set(data.catalog, { states: data.ifraStates, entries });
  return entries;
}
