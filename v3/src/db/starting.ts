import type { Catalog, Dilution } from "./catalog";
import { factoryBottleOf } from "./factory";

/**
 * Where a dilution of a material starts from, in the order every picker offers it (the user, 2026-12-03: «la opcion de puro
 * no es hardcodeado el material puro sino el default de como tengo el material»; «un material puede tener purity y comes
 * diluted al mismo tiempo»). First, as you have it: its factory bottle («Comes diluted», V3-112) or, if it came neat, the
 * material itself (with its purity, when it says one). Then the other live bottles of it, the ones you made. A material that
 * came diluted is not offered at 100 % any more (2026-12-11: «otro me sale como neat, pero no lo tengo neat, lo tengo al 10%
 * en DPG»): what you do not have is not a bottle. `pure100` stays in the type for the pickers that still name it.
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
    ? [{ id: factory.id, kind: "asHad", bottle: factory }, ...others]
    : [{ id: null, kind: "asHad" }, ...others];
}

/** Where it starts when nothing else is said: as you have it. */
export const defaultStart = (catalog: Catalog, materialId: string): string | null => factoryBottleOf(catalog, materialId)?.id ?? null;

