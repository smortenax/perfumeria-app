import type { Catalog } from "../db/catalog";
import { percent } from "../format/numbers";
import { bottleChoice } from "./grid";
import type { StartingPoint } from "../db/starting";

export { defaultStart, liveBottles, startingPoints, type StartingPoint } from "../db/starting";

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
