import type { Catalog, CatalogMaterial } from "../db/catalog";
import { dayOf } from "../format/numbers";
import { texts } from "../i18n/en";

/**
 * «Exportar paleta» (docs/a-futuro.md; the user, 2026-10-15): your inventory in one click.
 *
 * What counts as yours (the user, 2026-12-05: «hay algún material que simplemente no tengo y que
 * está ahí … revisar antes todos los materiales por consistencia a ver si de verdad los tengo y
 * cortar duplicados como salicilato de bencilo»). Before, every material with your name on it went
 * in, and three kinds of rows slipped through: the provisional names the import of your old formulas
 * created (a name in a formula, not a bottle: Benzyl salicylate twice, «trufa abs»…), the diluents,
 * and what you marked used up or archived. Now, a proposal of the session the user approved («Todo eso
 * bien»):
 * - your versions and your own materials, and the common ones you marked «I have it» (unless a version
 *   of yours stands for them already); never a frozen formula, which is a formula;
 * - not a diluent (DPG, ethanol, IPM), nor what is «depleted» or «archived»;
 * - a provisional one only with a bottle of yours or marked «I have it»;
 * - two with the same name, shop and product are one: the one with more bottles stays.
 * What is left out is said, with why, so that it can be checked.
 */

export type LeftOutWhy = "diluent" | "used-up" | "only-in-formulas" | "duplicate";

export interface LeftOut {
  readonly material: CatalogMaterial;
  readonly why: LeftOutWhy;
  /** For a duplicate, the one that stays. */
  readonly of?: CatalogMaterial;
}

export interface PaletteSelection {
  readonly kept: readonly CatalogMaterial[];
  readonly left: readonly LeftOut[];
}

/** The bottles of yours still in use (not archived). */
export const liveBottles = (catalog: Catalog, id: string) => (catalog.dilutions.get(id) ?? []).filter((d) => !d.archivedAt);

export function paletteMaterials(catalog: Catalog): PaletteSelection {
  const all = [...catalog.materials.values()];
  const have = catalog.have ?? new Set<string>();
  const own = all.filter((m) => m.ownerId !== null && m.kind !== "frozen");
  const versioned = new Set(own.map((m) => m.basedOnId).filter((x): x is string => !!x));
  const marked = all.filter((m) => m.ownerId === null && m.kind !== "frozen" && have.has(m.id) && !versioned.has(m.id));
  const base = (m: CatalogMaterial) => (m.basedOnId ? catalog.materials.get(m.basedOnId) : undefined);
  const bottles = (m: CatalogMaterial) => liveBottles(catalog, m.id).length;

  const left: LeftOut[] = [];
  const candidates: CatalogMaterial[] = [];
  for (const m of [...own, ...marked]) {
    if (m.solvent || base(m)?.solvent) left.push({ material: m, why: "diluent" });
    else if (m.status === "depleted" || m.status === "archived") left.push({ material: m, why: "used-up" });
    else if (m.kind === "provisional" && bottles(m) === 0 && !have.has(m.id)) left.push({ material: m, why: "only-in-formulas" });
    else candidates.push(m);
  }

  const key = (m: CatalogMaterial) => [m.name, m.supplier, m.product].map((x) => (x ?? "").trim().toLowerCase()).join("|");
  const groups = new Map<string, CatalogMaterial[]>();
  for (const m of candidates) groups.set(key(m), [...(groups.get(key(m)) ?? []), m]);
  const kept: CatalogMaterial[] = [];
  for (const group of groups.values()) {
    const [first, ...rest] = [...group].sort((a, b) => bottles(b) - bottles(a) || (have.has(b.id) ? 1 : 0) - (have.has(a.id) ? 1 : 0) || a.id.localeCompare(b.id));
    kept.push(first);
    for (const m of rest) left.push({ material: m, why: "duplicate", of: first });
  }
  const byName = (a: CatalogMaterial, b: CatalogMaterial) => a.name.localeCompare(b.name, "es");
  return { kept: kept.sort(byName), left: left.sort((a, b) => byName(a.material, b.material)) };
}

/**
 * Each material by the name that identifies it without doubt, the one it was registered with. Two
 * with the same name say their shop or product, so that neither is lost; one that still repeats says
 * its kind.
 */
export function namesOf(list: readonly CatalogMaterial[]): Map<string, string> {
  const count = (key: (m: CatalogMaterial) => string) => {
    const n = new Map<string, number>();
    for (const m of list) n.set(key(m), (n.get(key(m)) ?? 0) + 1);
    return n;
  };
  const byName = count((m) => m.name.trim().toLowerCase());
  const named = (m: CatalogMaterial) => {
    const name = m.name.trim();
    if ((byName.get(name.toLowerCase()) ?? 0) < 2) return name;
    const which = [m.supplier, m.product].filter((x) => x).join(", ");
    return which ? `${name} (${which})` : name;
  };
  const once = count((m) => named(m).toLowerCase());
  return new Map(list.map((m) => [m.id, (once.get(named(m).toLowerCase()) ?? 0) < 2 ? named(m) : `${named(m)} [${m.kind}]`]));
}

/** The names of the palette, in order. */
export function paletteOf(catalog: Catalog): string[] {
  const { kept } = paletteMaterials(catalog);
  const names = namesOf(kept);
  return kept.map((m) => names.get(m.id) ?? m.name).sort((a, b) => a.localeCompare(b, "es"));
}

/** The palette as Markdown: a title, how many and when, one line per material, and what was left out. */
export function paletteMarkdown(selection: PaletteSelection, date: Date): string {
  const t = texts.glossary.paletteLeftOut;
  const names = namesOf(selection.kept);
  const list = selection.kept.map((m) => names.get(m.id) ?? m.name).sort((a, b) => a.localeCompare(b, "es"));
  const head = `# My palette\n\n${list.length === 1 ? "1 material" : `${list.length} materials`} · ${dayOf(date)}\n\n${list.map((n) => `- ${n}`).join("\n")}\n`;
  if (selection.left.length === 0) return head;
  const why = (l: LeftOut) => (l.why === "duplicate" ? t.duplicateOf(l.of ? (names.get(l.of.id) ?? l.of.name) : "") : t[l.why]);
  return `${head}\n## ${t.title(selection.left.length)}\n\n${selection.left.map((l) => `- ${l.material.name} · ${why(l)}`).join("\n")}\n`;
}
