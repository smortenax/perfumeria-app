import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { Dilution } from "../db/catalog";
import { nominalPercent, shortName } from "../db/bottle-names";
import { dateTime } from "../format/numbers";
import { defaultStart, startingPoints } from "../db/starting";
import { percent } from "../format/numbers";
import { texts } from "../i18n/en";
import type { SpokenBottle } from "../lib/spoken";

const t = texts.planner;

/**
 * A bottle a plan line can be weighed from, as a small box (the user, 2026-12-10: «que no ocupe tanto espacio los cuadros y
 * que quepan varios»): its strength in the box, and what goes with it (diluent, day) in one line below, for the chosen one.
 */
export interface BottleOption {
  /** The bottle, or null for the material itself. */
  readonly id: string | null;
  /** What the box says: «neat», «1 %». */
  readonly pill: string;
  /** The bottle it came in («de fábrica»). */
  readonly factory: boolean;
  /** The one you weighed last of this material, anywhere. */
  readonly last: boolean;
  /** The line below the boxes when it is the chosen one: its diluents and the day it was made. */
  readonly detail: string;
  /** Its pure matter: 1 for the material itself. */
  readonly fraction: Ratio;
}

const madeOn = (d: Dilution): string | null => {
  const day = d.madeOn ? new Date(`${d.madeOn}T12:00:00`) : null;
  return day && !Number.isNaN(day.getTime()) ? dateTime(day, { day: "numeric", month: "short", year: "2-digit" }) : null;
};

/**
 * The boxes of a material, in a fixed order so each stays in its place: as you have it (neat, or its factory bottle), then
 * your bottles from strongest to weakest, then 100 % neat for what came diluted. `lastUsed`: the bottle you weighed last.
 */
export function bottleOptions(catalog: Catalog, materialId: string, lastUsed?: string): BottleOption[] {
  const diluent = (id: string) => shortName(catalog.materials.get(id));
  const purity = catalog.materials.get(materialId)?.purity;
  const points = startingPoints(catalog, materialId);
  const mine = points.filter((p) => p.kind === "bottle").sort((a, b) => b.bottle!.fraction.cmp(a.bottle!.fraction));
  return [...points.filter((p) => p.kind === "asHad"), ...mine, ...points.filter((p) => p.kind === "pure100")].map((p): BottleOption => {
    if (p.kind === "pure100") return { id: null, pill: t.pure100, factory: false, last: false, detail: t.pure100Detail, fraction: Ratio.ONE };
    if (p.bottle) {
      const what = t.inDiluents(p.bottle.diluents.map((x) => diluent(x.diluentId)).join(" + "));
      const day = madeOn(p.bottle);
      return {
        id: p.id,
        pill: nominalPercent(p.bottle.fraction, p.bottle.label),
        factory: p.kind === "asHad",
        last: p.id === lastUsed,
        detail: [what, p.kind === "asHad" ? t.fromFactory : day ? t.madeOn(day) : null].filter((x) => x).join(" · "),
        fraction: p.bottle.fraction,
      };
    }
    return { id: null, pill: t.neat, factory: false, last: false, detail: purity ? t.neatDetail(percent(purity, 2)) : t.neatDetail(null), fraction: Ratio.ONE };
  });
}

/**
 * Where a new line starts: the bottle you weighed last of this material, while you still have it (the user, 2026-12-10:
 * «que te ponga el último bote utilizado como default»); if none, as you have it (its factory bottle, when it came diluted).
 */
export function startOf(catalog: Catalog, materialId: string, lastUsed?: string): string | null {
  const live = lastUsed !== undefined && startingPoints(catalog, materialId).some((p) => p.id === lastUsed);
  return live ? lastUsed : defaultStart(catalog, materialId);
}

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
