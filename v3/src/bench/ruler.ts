import { Ratio } from "../core/arith/ratio";
import type { Composition } from "../core/compose";
import type { Material } from "../core/model/material";
import type { Catalog } from "../db/catalog";
import { drawn } from "../format/numbers";
import { carriedOf } from "./material-card";
import { aromaticOfUnit, pourFor, shareAt, type MaterialIfra, type Pour, type Preview, type UsageBand, type ZoneBounds } from "./usage-bar";

/**
 * The ruler of the usual use (V3-142): the points of the strip, each with the mg of the bottle in
 * hand that reach it, and what is said beside «Add». Every mass is exact; only places are floats.
 *
 * Why its lines are where they are: the bar is one log scale of the share of the aromatic matter,
 * because a dose counts by times and not by sums (from 1 to 2 mg is the step from 10 to 20). Under it
 * go the shares; over it, round weights one can read on the balance (1, 2, 5, 10, 20, 50…), each at the
 * share it leaves, worked out with the bottle's dilution and what the formula already holds. So the
 * lines are not a division of the bar: they close up as the material comes to dominate the formula,
 * since each further mg moves its share less.
 *
 * What a point is, from the user's scale (2026-12-22): the usual use is the centre; a perceptible
 * trace is a quarter of its low end; a strong accent, three times its high end. When a source gives
 * less than the two ends, `bandOf` works out the rest and marks it estimated.
 */
export type PointKind = "trace" | "usualFrom" | "usualTo" | "accent" | "limit";

/** What is asked of a point: pour this much, it is already passed, it is under a drop, or it cannot be said. */
export type PointPour = { readonly kind: "pour" | "underDrop"; readonly ug: Ratio } | { readonly kind: "passed" } | { readonly kind: "unknown" };

export interface RulerPoint {
  readonly kind: PointKind;
  /** Share of the aromatic matter. */
  readonly share: Ratio;
  readonly pour: PointPour;
  /** Worked out by the app from what the source gives, not said by it. */
  readonly estimated: boolean;
}

/** A line of the ruler at a round weight of the bottle in hand, where that weight leaves the material. */
export interface Tick {
  readonly ug: Ratio;
  /** Along the bar, 0 to 1. */
  readonly at: number;
  /** Less than a drop: the line is drawn, but its weight is never proposed. */
  readonly underDrop: boolean;
  /** Its first figure: a 1 is written before a 5, and a 5 before a 2, when not all fit. */
  readonly step: 1 | 2 | 5;
}

/** The two shares the bar runs between, on a log scale. */
export interface Scale {
  readonly from: number;
  readonly to: number;
}

/** A drop: the least that can be put of the bottle in hand. */
export interface Drop {
  readonly ug: Ratio;
}

export interface Ruler {
  readonly points: readonly RulerPoint[];
  readonly scale: Scale;
  readonly ticks: readonly Tick[];
  readonly drop: Drop | null;
  /** The dilution at which a drop no longer goes past the start of the usual use (or the trace); null when not needed. */
  readonly dilute: { readonly to: Ratio; readonly point: PointKind } | null;
}

/** The weight of a drop, from the user's figures (2026-12-22), at the top of each range: ethanol 15–20 mg, DPG ~30, balsams and resins ~40. */
const DROP_UG = { ethanol: Ratio.of(20_000), other: Ratio.of(30_000), resin: Ratio.of(40_000) } as const;
const ETHANOL_CAS = "64-17-5";

/** The drop of a pour: its diluent's when it has one; poured neat, a resin's or an ordinary liquid's. */
export function dropOf(pour: Pick<Pour, "fraction" | "diluent">, form: string | null): Drop {
  if (pour.diluent) {
    const ethanol = pour.diluent.key === "solv:alcohol" || pour.diluent.cas === ETHANOL_CAS;
    return { ug: ethanol ? DROP_UG.ethanol : DROP_UG.other };
  }
  return { ug: form !== null && /resinoid|balsam|resin/i.test(form) ? DROP_UG.resin : DROP_UG.other };
}

/** The form of a material («resinoid»), or that of the common one it is based on (V3-5). */
export function formOf(catalog: Catalog, key: string): string | null {
  const m = catalog.materials.get(key);
  return m?.form ?? (m?.basedOnId ? (catalog.materials.get(m.basedOnId)?.form ?? null) : null);
}

/** The largest of 1, 2 and 5 times a power of ten that is not over `x`: a dilution one would make. */
function roundDilution(x: Ratio): Ratio {
  let step = Ratio.ONE;
  for (let i = 0; i < 12; i++, step = step.div(Ratio.of(10))) {
    for (const k of [5, 2, 1]) {
      const candidate = step.mul(Ratio.of(k, 10));
      if (!candidate.gt(x)) return candidate;
    }
  }
  return step;
}

const FULL: Scale = { from: 0.00001, to: 1 };

/**
 * The stretch of shares the bar shows: from half the first point to twice the last one (at most all
 * of the aromatic matter), so that a material used at 0.01 % has as much room as one used at 10 %.
 * It depends on the material and the formula, never on the weight being typed: only the line moves.
 */
export function scaleOf(points: readonly RulerPoint[], bounds: ZoneBounds): Scale {
  const shares = points.flatMap((p) => (p.share.sign() > 0 ? [drawn(p.share, 12)] : []));
  if (bounds.max === null || shares.length === 0) return FULL;
  return { from: Math.max(FULL.from / 100, Math.min(...shares) / 2), to: Math.min(1, Math.max(...shares) * 2) };
}

/** Where a share falls on the bar, 0 to 1, held to its ends; a share of zero is its left end. */
export function placeOn(scale: Scale, share: Ratio): number {
  const x = drawn(share, 12);
  if (x <= scale.from) return 0;
  return Math.min(1, Math.log(x / scale.from) / Math.log(scale.to / scale.from));
}

/** The round weights that fall inside the bar, from a hundredth of a mg to a kilo. */
function ticksOf(scale: Scale, shareOf: (ug: Ratio) => Ratio | null, drop: Drop): Tick[] {
  const out: Tick[] = [];
  for (let decade = 10; decade <= 1_000_000_000; decade *= 10) {
    for (const k of [1, 2, 5] as const) {
      const ug = Ratio.of(decade * k);
      const share = shareOf(ug);
      const at = share === null ? 0 : placeOn(scale, share);
      if (at > 0 && at < 1) out.push({ ug, at, underDrop: ug.lt(drop.ug), step: k });
    }
  }
  return out;
}

/**
 * Which labels fit in a row: they come in order of importance, each with its place and its width as
 * parts of the bar, and one that would touch another gives way.
 */
export function fitting<T extends { readonly at: number; readonly wide: number }>(labels: readonly T[]): T[] {
  const kept: T[] = [];
  for (const label of labels) {
    if (kept.every((k) => Math.abs(k.at - label.at) >= (k.wide + label.wide) / 2)) kept.push(label);
  }
  return kept;
}

/** The trace and the strong accent of a band already brought to the concentrate (`boundsOf`). */
function endsOf(band: UsageBand | undefined, bounds: ZoneBounds): { trace: Ratio | null; accent: Ratio | null } {
  if (!band || bounds.max === null) return { trace: null, accent: null };
  const trace =
    band.estimated?.min !== true
      ? (bounds.min?.div(Ratio.of(4)) ?? null)
      : bounds.typical !== null
        ? bounds.typical.div(Ratio.of(30))
        : bounds.max.div(Ratio.of(90));
  // With the high end estimated from a typical figure, the accent starts at it: no point of its own.
  const accent = band.estimated?.max === true ? null : bounds.max.mul(Ratio.of(3));
  return { trace, accent: accent !== null && accent.lt(Ratio.ONE) ? accent : null };
}

/**
 * The ruler of the material for the bottle in hand. Null for a solvent, or when its aromatic part
 * is not known. A point at or past the limit is left out: the limit stands for it.
 */
export function rulerOf(input: {
  readonly material: Material;
  readonly composition: Composition | null;
  readonly band: UsageBand | undefined;
  readonly bounds: ZoneBounds;
  /** The bottle in hand; without one the bar has its shares and no mg. */
  readonly draft: Preview | null;
  readonly drop: Drop | null;
}): Ruler | null {
  const { material, composition, band, bounds, draft, drop } = input;
  const q = aromaticOfUnit(material);
  if (material.solvent || q === null || q.sign() <= 0) return null;
  const carried = carriedOf(composition, material);
  const aromaticUg = composition?.aromaticUg ?? Ratio.ZERO;
  const measure = (ug: Ratio | null): PointPour => {
    if (ug === null) return { kind: "unknown" };
    if (ug.sign() <= 0) return { kind: "passed" };
    return { kind: drop && ug.lt(drop.ug) ? "underDrop" : "pour", ug };
  };
  // With nothing aromatic in the bottle whatever is poured is all of it: a share has no mass yet.
  const at = (share: Ratio) => measure(!draft || aromaticUg.isZero() ? null : pourFor(share, q, carried, aromaticUg, draft.fraction));

  const { trace, accent } = endsOf(band, bounds);
  const points: RulerPoint[] = [];
  const push = (kind: PointKind, share: Ratio | null, estimated: boolean) => {
    if (share === null || (bounds.limit !== null && !share.lt(bounds.limit))) return;
    points.push({ kind, share, pour: at(share), estimated });
  };
  push("trace", trace, true);
  push("usualFrom", bounds.min, band?.estimated?.min === true);
  push("usualTo", bounds.max, band?.estimated?.max === true);
  push("accent", accent, true);
  if (bounds.limit !== null) {
    points.push({ kind: "limit", share: bounds.limit, pour: measure(draft?.limit.kind === "at" ? draft.limit.bottleUg : null), estimated: false });
  }

  // The start of the usual use first: a bottle weak enough for the trace could be too weak for the rest.
  const small = (["usualFrom", "trace"] as const).map((k) => points.find((p) => p.kind === k)).find((p) => p?.pour.kind === "underDrop");
  const dilute =
    draft && drop && small?.pour.kind === "underDrop" ? { to: roundDilution(draft.fraction.mul(small.pour.ug).div(drop.ug)), point: small.kind } : null;
  const scale = scaleOf(points, bounds);
  return { points, scale, ticks: !draft || !drop || aromaticUg.isZero() ? [] : ticksOf(scale, (ug) => shareAt(carried.pureUg.add(ug.mul(draft.fraction)), q, carried, aromaticUg), drop), drop, dilute };
}

/** How much of the limit «max» leaves: 90 % of it, never the exact figure (the user's proposal, 2026-12-22). */
export const SAFE_SHARE = Ratio.of(90, 100);

/**
 * «Min» and «max» beside «Add» (V3-142): the perceptible trace, and 90 % of what the limit allows
 * in total, both in mg of the bottle in hand. `none` is a known absence of limit; `unknown` is not.
 */
export interface PourRange {
  readonly min: PointPour;
  readonly max: PointPour | { readonly kind: "none" };
}

export function rangeOf(ruler: Ruler, composition: Composition | null, material: Material, draft: Preview): PourRange {
  const min = ruler.points.find((p) => p.kind === "trace")?.pour ?? { kind: "unknown" as const };
  if (draft.limit.kind !== "at") {
    return { min, max: { kind: draft.limit.kind === "none" ? "none" : "unknown" } };
  }
  const held = carriedOf(composition, material).pureUg;
  const total = held.add(draft.limit.bottleUg.mul(draft.fraction)).mul(SAFE_SHARE);
  const ug = total.sub(held).div(draft.fraction);
  return { min, max: ug.sign() <= 0 ? { kind: "passed" } : { kind: ruler.drop && ug.lt(ruler.drop.ug) ? "underDrop" : "pour", ug } };
}

/**
 * How much of its limit the material takes (V3-142), the rest of the formula held as it is: what
 * it carries, with the pour, over what it carries at the limit. 1 is the limit. Null without one.
 */
export function limitUsed(composition: Composition | null, material: Material, ifra: MaterialIfra | null, draft: Preview | null): Ratio | null {
  const held = carriedOf(composition, material).pureUg;
  if (draft) {
    if (draft.limit.kind !== "at") return null;
    const top = held.add(draft.limit.bottleUg.mul(draft.fraction));
    return top.sign() <= 0 ? null : held.add(Ratio.of(draft.massUg).mul(draft.fraction)).div(top);
  }
  const top = ifra?.status === "ok" ? ifra.aggregate?.totalUg : undefined;
  return !top || top.sign() <= 0 ? null : held.div(top);
}
