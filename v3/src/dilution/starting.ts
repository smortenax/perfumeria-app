import type { Catalog, Dilution } from "../db/catalog";
import { factoryBottleOf } from "../db/factory";
import { percent } from "../format/numbers";
import { bottleChoice } from "./grid";

/**
 * Where a dilution of a material starts from, in the order every picker offers it (the user, 2026-12-03: «la opcion de puro
 * no es hardcodeado el material puro sino el default de como tengo el material»; «un material puede tener purity y comes
 * diluted al mismo tiempo»). First, as you have it: its factory bottle («Comes diluted», V3-112) or, if it came neat, the
 * material itself (with its purity, when it says one). Then the other live bottles of it, the ones you made. Last, only for a
 * material that came diluted, the material at 100 %: what «pure» used to mean, kept for when you also have it neat.
 */
export interface StartingPoint {
  /** The bottle, or null for the material itself. */
  readonly id: string | null;
  readonly kind: "asHad" | "bottle" | "pure100";
  readonly bottle?: Dilution;
}

/** The material's live bottles to weigh from: not archived, that say their diluents; the newest first. */
export function liveBottles(catalog: Catalog, materialId: string): Dilution[] {
  return (catalog.dilutions.get(materialId) ?? []).filter((d) => !d.archivedAt && d.diluents.length > 0).sort((a, b) => (b.madeOn ?? "").localeCompare(a.madeOn ?? ""));
}

export function startingPoints(catalog: Catalog, materialId: string): StartingPoint[] {
  const factory = factoryBottleOf(catalog, materialId);
  const others = liveBottles(catalog, materialId)
    .filter((d) => d.id !== factory?.id)
    .map((d): StartingPoint => ({ id: d.id, kind: "bottle", bottle: d }));
  return factory
    ? [{ id: factory.id, kind: "asHad", bottle: factory }, ...others, { id: null, kind: "pure100" }]
    : [{ id: null, kind: "asHad" }, ...others];
}

/** Where it starts when nothing else is said: as you have it. */
export const defaultStart = (catalog: Catalog, materialId: string): string | null => factoryBottleOf(catalog, materialId)?.id ?? null;

/** A starting point in words: «As I have it · 25 % DPG · 3 Dec 26», «As I have it · neat · 98 %», «10 % DPG · 10 Oct 26», «100 % neat». */
export function startingText(
  catalog: Catalog,
  materialId: string,
  p: StartingPoint,
  diluent: (id: string) => string,
  words: { readonly asHad: (what: string) => string; readonly neat: string; readonly pure100: string },
): string {
  if (p.kind === "pure100") return words.pure100;
  if (p.bottle) return p.kind === "asHad" ? words.asHad(bottleChoice(p.bottle, diluent)) : bottleChoice(p.bottle, diluent);
  const purity = catalog.materials.get(materialId)?.purity;
  return words.asHad(purity ? `${words.neat} · ${percent(purity, 2)}` : words.neat);
}
