import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import { bottleChoice, shortName } from "../db/bottle-names";
import { defaultStart, startingPoints } from "../db/starting";
import { percent } from "../format/numbers";
import { texts } from "../i18n/en";
import type { SpokenBottle } from "../lib/spoken";

const t = texts.planner;

/** A bottle a plan line can be weighed from, as Dilutions lists them (db/starting.ts): as you have it first. */
export interface BottleOption {
  /** The bottle, or null for the material itself. */
  readonly id: string | null;
  readonly label: string;
  /** Its pure matter: 1 for the material itself. */
  readonly fraction: Ratio;
}

export function bottleOptions(catalog: Catalog, materialId: string): BottleOption[] {
  const diluent = (id: string) => shortName(catalog.materials.get(id));
  const purity = catalog.materials.get(materialId)?.purity;
  return startingPoints(catalog, materialId).map((p) => {
    if (p.kind === "pure100") return { id: null, label: t.pure100, fraction: Ratio.ONE };
    if (p.bottle) return { id: p.id, label: p.kind === "asHad" ? t.asHad(bottleChoice(p.bottle, diluent)) : bottleChoice(p.bottle, diluent), fraction: p.bottle.fraction };
    return { id: null, label: t.asHad(purity ? `${t.neat} · ${percent(purity, 2)}` : t.neat), fraction: Ratio.ONE };
  });
}

/** Where a new line starts: as you have it (its factory bottle, when it came diluted). */
export const startOf = (catalog: Catalog, materialId: string): string | null => defaultStart(catalog, materialId);

/**
 * The bottle a dictated phrase points to: as you have it, or the one closest to the strength said (by ratio: 9.9 % is
 * «al diez», never «al uno»). «De fábrica» is as you have it (the user, 2026-12-10: «para el primer escalón del bote
 * utilizaría el contexto de fábrica… es la manera en la que me lo suelo expresar»): its factory bottle, at the strength it
 * came, or the material itself when it came neat. undefined when the material has no such bottle.
 */
export function bottleSaid(catalog: Catalog, materialId: string, said: SpokenBottle): string | null | undefined {
  if (said.kind === "asHad" || said.kind === "factory") return defaultStart(catalog, materialId);
  const options = bottleOptions(catalog, materialId);
  const far = (o: BottleOption) => {
    const r = o.fraction.div(said.fraction);
    return r.gt(Ratio.ONE) ? r : Ratio.ONE.div(r);
  };
  const best = [...options].sort((a, b) => far(a).cmp(far(b)))[0];
  // More than twice away is not that bottle: «al diez» never takes the 1 %.
  return best && !far(best).gt(Ratio.of(2)) ? best.id : undefined;
}
