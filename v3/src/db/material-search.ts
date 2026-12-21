import type { Catalog, CatalogMaterial } from "./catalog";
import { fold, normalize, type SearchEntry } from "../lib/search";
import { texts } from "../i18n/en";

/**
 * What a material is found by, made once for every search of a material (2026-11-26): the bench's add bar
 * (bench/v3-repository.ts) and the MaterialPicker of dilutions, strips and the planner read the same fields,
 * so a material that one finds, the other finds too. A version is also found by its common material's names,
 * CAS, species and INCI (V3-5), and by its bottle: the product as the shop names it.
 */
export interface SearchFields {
  readonly abbreviation: string | null;
  readonly cas: string;
  readonly aliases: readonly string[];
  readonly search: string;
  readonly folded: readonly string[];
}

export function searchFieldsOf(catalog: Catalog, m: CatalogMaterial): SearchFields {
  const base = m.basedOnId ? catalog.materials.get(m.basedOnId) : undefined;
  const pick = <T,>(get: (x: CatalogMaterial) => T | null | undefined): T | null => get(m) ?? (base ? (get(base) ?? null) : null);
  const abbreviation = pick((x) => x.abbreviation);
  const cas = pick((x) => x.cas) ?? "";
  const aliases = [...new Set([...m.aliases, ...(base?.aliases ?? [])])];
  // Your version is found by its common material's name too (2026-12-11: «Rockrose labdanum» finds your «Láudano de jara»).
  const names = [m.name, ...aliases, ...(m.product ? [m.product] : []), ...(base && base.name !== m.name ? [base.name] : [])];
  return {
    abbreviation,
    cas,
    aliases,
    // Who sells it and where it is from, so a second word picks among your versions (2026-12-11: «si digo laudo,
    // que tiene que esperar a que diga, por ejemplo, de Marruecos o de España … o de Harrison Joseph o de Maese Lab»).
    search: normalize(
      [abbreviation ?? "", ...names, cas, ...m.otherCas, ...(base?.otherCas ?? []), pick((x) => x.species) ?? "", pick((x) => x.inci) ?? "", m.supplier ?? "", m.house ?? "", m.origin ?? "", m.originRegion ?? ""].join(" "),
    ),
    folded: names.map(fold),
  };
}

/**
 * A material you archived (batch 84, «cortar duplicados»): it stays for the formulas that use it, and is not offered
 * again in a search (the user, 2026-12-21: «hay algunos que los tengo de alta 2 veces … que no salgan duplicados»).
 */
export const isArchived = (m: Pick<CatalogMaterial, "status"> | undefined): boolean => m?.status === "archived";

/**
 * Whether a material is offered when you look for one to weigh, dilute or plan: not a frozen formula, not one you
 * archived. Every search reads it: the pickers, «My library», the shadowing of the common ones and the plan import.
 * Before, the archived copy of a repeated material (one without IFRA, the user: «hay uno que tiene la regulación de
 * IFRA y otros no») could still be picked.
 */
export const isOffered = (m: CatalogMaterial): boolean => m.kind !== "frozen" && !isArchived(m);

/** A row of a MaterialPicker: the material's id, its name, what tells it from another of the same name, and its search fields. */
export interface PickOption extends SearchEntry {
  readonly id: string;
  readonly name: string;
  /** The house or shop of your version, «common» for the common one: two «Hedione» are told apart. */
  readonly detail?: string;
}

/**
 * The materials a picker offers, in the order it shows them with nothing typed (by name). `keep` says which:
 * `inMyLibrary` for what you can weigh (dilutions), as «My library» in the add bar.
 */
export function pickOptionsOf(catalog: Catalog, keep: (m: CatalogMaterial) => boolean): PickOption[] {
  const options: PickOption[] = [];
  const shadowed = shadowedByYours(catalog);
  for (const m of catalog.materials.values()) {
    if (!isOffered(m) || shadowed.has(m.id) || !keep(m)) continue;
    const f = searchFieldsOf(catalog, m);
    const detail = m.ownerId !== null ? (m.supplier ?? m.product ?? undefined) : texts.picker.common;
    options.push({
      id: m.id,
      name: m.name,
      material: { name: m.name },
      group: m.ownerId !== null ? "own" : m.solvent ? "diluent" : "base",
      code: f.abbreviation ?? "",
      cas: f.cas,
      search: f.search,
      folded: f.folded,
      ...(detail ? { detail } : {}),
    });
  }
  return options.sort((a, b) => a.name.localeCompare(b.name, "es") || (a.group === "own" ? -1 : 0) - (b.group === "own" ? -1 : 0));
}

/** Your versions of a common material that are still in use (not frozen formulas, not archived), by name. */
export const versionsOf = (catalog: Catalog, commonId: string): CatalogMaterial[] =>
  [...catalog.materials.values()]
    .filter((m) => m.basedOnId === commonId && m.ownerId !== null && isOffered(m))
    .sort((a, b) => a.name.localeCompare(b.name, "es") || (a.supplier ?? "").localeCompare(b.supplier ?? "", "es"));

/**
 * The common materials you have a version of (V3-5). In a picker your version stands for them: your bottles hang from it,
 * not from the common one (2026-12-11: the plan took the common Veramoss and «Rockrose labdanum», which have no bottles,
 * while your 9.99 % and 19.99 % bottles are of your versions). Found by the common's name as well (searchFieldsOf).
 */
export function shadowedByYours(catalog: Catalog): ReadonlySet<string> {
  const shadowed = new Set<string>();
  for (const m of catalog.materials.values()) {
    if (m.basedOnId && m.ownerId !== null && isOffered(m)) shadowed.add(m.basedOnId);
  }
  // A common one with bottles of yours of its own (made on it in the app) stays: hiding it would hide them.
  for (const id of shadowed) if ((catalog.dilutions?.get(id) ?? []).some((d) => !d.archivedAt)) shadowed.delete(id);
  return shadowed;
}

/**
 * What you can dilute and weigh: as «My library» in the add bar (bench/library.ts), your versions and
 * the common materials you marked «I have it»; not the diluents, which are poured, not diluted.
 */
export const inMyBench = (catalog: Catalog) => (m: CatalogMaterial): boolean => !m.solvent && isOffered(m) && (m.ownerId !== null || catalog.have.has(m.id));

/**
 * The diluents to pour, one list for every screen (2026-11-26; there were six, almost alike): the common ones first,
 * then yours, each by name. «Add & weigh», «New dilution», the bottle's form, the importer and «Comes diluted» read it.
 */
export const diluentsOf = (catalog: Catalog): CatalogMaterial[] =>
  [...catalog.materials.values()].filter((m) => m.solvent).sort((a, b) => (a.ownerId ? 1 : 0) - (b.ownerId ? 1 : 0) || a.name.localeCompare(b.name, "es"));
