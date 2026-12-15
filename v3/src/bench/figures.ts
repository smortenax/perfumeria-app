import { Ratio } from "../core/arith/ratio";
import type { Composition } from "../core/compose";

/**
 * What the bench's four big figures read from the composition (audit F-15 L2, V3-93): the share of the
 * bottle that is aromatic matter and how many aromatic materials it holds. null when there is nothing in
 * the bottle: then the figure says «—», never 0 %.
 */
export interface HeadFigureValues {
  readonly aromaticShare: Ratio | null;
  /** Where the share can fall when a tincture's share in it is an estimate (V3-129); null when it is exact. */
  readonly aromaticRange?: { readonly low: Ratio; readonly high: Ratio } | null;
  readonly materials: number;
}

export function headFigures(composition: Composition | null): HeadFigureValues {
  if (!composition || composition.totalUg.isZero()) return { aromaticShare: null, materials: 0 };
  const { low, high } = composition.aromaticRangeUg;
  const exact = low.eq(composition.aromaticUg) && high.eq(composition.aromaticUg);
  return {
    aromaticShare: composition.aromaticUg.div(composition.totalUg),
    aromaticRange: exact ? null : { low: low.div(composition.totalUg), high: high.div(composition.totalUg) },
    materials: composition.parts.filter((p) => !p.material.solvent).length,
  };
}

/**
 * What in the bottle is not aromatic matter, for its frame: the diluents, and what the tinctures bring that
 * is not their share (V3-129), under one name, so the frame still adds up to the whole bottle.
 */
export function bottleSolvents(composition: Composition, carrierName: string): Array<{ readonly name: string; readonly massUg: Ratio }> {
  const solvents = composition.parts.filter((p) => p.material.solvent).map((p) => ({ name: p.material.name, massUg: p.massUg }));
  const carrier = Ratio.sum(composition.parts.filter((p) => !p.material.solvent).map((p) => p.massUg)).sub(composition.aromaticUg);
  return carrier.isZero() ? solvents : [...solvents, { name: carrierName, massUg: carrier }];
}
