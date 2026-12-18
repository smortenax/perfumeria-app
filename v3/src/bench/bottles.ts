import { Ratio } from "../core/arith/ratio";
import { DILUENTS } from "../core/model/material";
import type { GlossaryData } from "../db/useGlossary";
import { DILUENT_NAMES } from "../db/v3-repository";
import { fixedRatio } from "../format/numbers";
import { isFactoryBottle } from "../db/factory";
import type { SpokenBottle } from "../lib/spoken";

/**
 * Your bottles of a material, as the add bar offers them (V3-67): a tab each, above the dilution.
 * Each diluent is one of the bar's (DPG, alcohol…), found by the name of its common material, as the
 * bar's own diluents are (v3-repository.ts); a bottle with a diluent the bar does not have is not
 * offered, rather than guessed.
 */
export interface BottleChoice {
  readonly id: string;
  /** «al 10 %», or the exact figure when it has no name. */
  readonly label: string;
  readonly fraction: Ratio;
  /** In order: the bar's diluent and its share of the bottle. */
  readonly diluents: readonly { readonly id: keyof typeof DILUENTS; readonly share: Ratio }[];
  /** It came made (db/factory.ts): the material is poured from it by default. */
  readonly factory: boolean;
  /** The day it was made, as kept («2026-10-15»); null when unknown. */
  readonly madeOn?: string | null;
}

/** A percent as a cell of the bar writes it: «9.97», without trailing zeros. */
export function percentCell(fraction: Ratio): string {
  return fixedRatio(fraction.mul(Ratio.of(100n)), 4).replace(/\.?0+$/, "");
}

export function bottlesFor(data: Pick<GlossaryData, "catalog">, materialKey: string): BottleChoice[] {
  const barIdOf = (diluentId: string): keyof typeof DILUENTS | null => {
    const name = data.catalog.materials.get(diluentId)?.name ?? "";
    const found = Object.entries(DILUENT_NAMES).find(([, re]) => re.test(name));
    const id = found?.[0].replace(/^solv:/, "");
    return id && id in DILUENTS ? (id as keyof typeof DILUENTS) : null;
  };
  return (data.catalog.dilutions.get(materialKey) ?? [])
    .filter((d) => !d.archivedAt && d.diluents.length > 0)
    .flatMap((d): BottleChoice[] => {
      const diluents = d.diluents.map((x) => ({ id: barIdOf(x.diluentId), share: x.fraction }));
      if (diluents.some((x) => x.id === null)) return [];
      return [{ id: d.id, label: d.label ?? `${percentCell(d.fraction)} %`, fraction: d.fraction, diluents: diluents as BottleChoice["diluents"], factory: !d.sourceDilutionId && isFactoryBottle(d), madeOn: d.madeOn }];
    })
    .sort((a, b) => a.fraction.cmp(b.fraction));
}

/**
 * The bottles in the order the add bar shows them, which never moves (2026-12-10): the one that came made first, then
 * yours from strongest to weakest.
 */
export function orderedBottles(bottles: readonly BottleChoice[]): BottleChoice[] {
  const factory = bottles.find((b) => b.factory);
  const mine = bottles.filter((b) => b !== factory).sort((a, b) => b.fraction.cmp(a.fraction));
  return factory ? [factory, ...mine] : mine;
}

/**
 * A bottle said aloud, among a material's (2026-12-11, the plan's dictation in the formula): by its place as the boxes
 * show it («el primero»: «neat» first when nothing came made), «de fábrica», «puro» (as you have it: what came made, or
 * neat), or a strength, which takes the closest of yours, never more than twice away. "neat" is the neat box; null, none.
 */
export function spokenBottleIn(bottles: readonly BottleChoice[], said: { readonly index: number } | SpokenBottle): BottleChoice | "neat" | null {
  const ordered = orderedBottles(bottles);
  const factory = ordered.find((b) => b.factory);
  if ("index" in said) return (factory ? ordered : (["neat", ...ordered] as const))[said.index - 1] ?? null;
  if (said.kind === "factory") return factory ?? null;
  if (said.kind === "asHad" || said.fraction.eq(Ratio.ONE)) return factory ?? "neat";
  const far = (b: BottleChoice) => {
    const r = b.fraction.div(said.fraction);
    return r.gt(Ratio.ONE) ? r : Ratio.ONE.div(r);
  };
  const best = [...ordered].sort((a, b) => far(a).cmp(far(b)))[0];
  return best && !far(best).gt(Ratio.of(2)) ? best : null;
}
