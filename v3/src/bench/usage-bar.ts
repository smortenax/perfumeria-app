import { Ratio } from "../core/arith/ratio";
import { compose, type Composition } from "../core/compose";
import { checkIfra, marginOf, type IfraBase, type IfraData, type IfraReport, type IfraSubstance } from "../core/ifra";
import type { Change, Formula, SecondDiluent } from "../core/model/formula";
import { aromaticPerUnit, type Material } from "../core/model/material";
import type { UsageData } from "../lib/catalog/catalog";
import { carriedOf, type Carried } from "./material-card";
import { readingIn } from "./ifra-panel";

/**
 * The numbers behind the bar of the usual use (P57, P58, P59) and behind the IFRA of what is being
 * typed: pure, exact, in `Ratio`. Only the drawing of a share on the strip (`usagePosition`) is a
 * float. Every share on the strip is a share of the aromatic matter of the bottle (§1.1).
 *
 * Notation, all in micrograms: for one material, `m` is its pure mass in the formula (for a
 * formula used as a material, the mass of that formula, solvents of its vector included), `C` what
 * the bottle carries of it now, `q` the aromatic part of a unit of it (1 for an ordinary material,
 * the sum of the non-solvent proportions of its vector for a formula, 0 for a solvent), `a_s` how
 * much of the substance `s` a unit of it holds in the worst case (a load without data counts 1,
 * §1.2), `L_s` the ceiling of `s`, and, for the bottle: `B` its total, `A` its aromatic matter,
 * `Ca` the aromatic matter of the material in it, `F` the final batch and `W` the work batch.
 */

/**
 * The band of the usual use (E6, P59): a share of the aromatic matter, with its sources. `recommendation`
 * is true when a single source gives it, not a consensus of several. `ceiling` is the use ceiling:
 * the most anyone reports, which is not an IFRA ceiling, with the source it comes from.
 */
export interface UsageBand {
  readonly min?: Ratio;
  /** A tick inside the band, when a source gives a typical figure (V3-133). */
  readonly typical?: Ratio;
  /** Undefined when only the use ceiling is known: no band is drawn, only its mark. */
  readonly max?: Ratio;
  readonly fuente: string;
  readonly recommendation?: boolean;
  readonly ceiling?: { readonly value: Ratio; readonly fuente: string | undefined };
  /** The ends the source does not give, worked out by the app (V3-142): never shown as the source's. */
  readonly estimated?: { readonly min?: true; readonly max?: true };
  /** What its percentages are of (V3-133); missing is the concentrate. */
  readonly basis?: "concentrate" | "finished_product" | "undeclared";
}

/**
 * The ends of the usual use (V3-142), on the user's scale (2026-12-22): with only a typical figure
 * `m`, from m/3 to m×3. With only «up to x», x is the most one is told to use, not the usual high
 * end: its typical figure is taken as x/10, the median of the 94 materials that have both (2026-12-23).
 * With only a minimum there is no band.
 */
function endsOfUsage({ min, typical, max, estimate }: UsageData): Pick<UsageBand, "min" | "max" | "estimated"> {
  const upTo = max !== undefined && min === undefined && typical === undefined;
  const middle = upTo ? max.div(Ratio.of(10)) : typical;
  const high = (upTo ? undefined : max) ?? middle?.mul(Ratio.of(3));
  const top = high?.gt(Ratio.ONE) ? Ratio.ONE : high;
  const low = min ?? middle?.div(Ratio.of(3));
  const estimated = { ...((estimate || !min) && low ? { min: true as const } : {}), ...((estimate || upTo || !max) && top ? { max: true as const } : {}) };
  return { ...(low ? { min: low } : {}), ...(top ? { max: top } : {}), ...(estimated.min || estimated.max ? { estimated } : {}) };
}

/** The band of a catalog entry, or undefined when its usual use is a gap (§1.2). */
export function bandOf(usage: UsageData | undefined): UsageBand | undefined {
  return usage
    ? {
        ...endsOfUsage(usage),
        ...(usage.typical ? { typical: usage.typical } : {}),
        ...(usage.basis ? { basis: usage.basis } : {}),
        fuente: usage.sources,
        recommendation: usage.consensus === "recomendacion",
        ...(usage.ceiling
          ? { ceiling: { value: usage.ceiling, fuente: usage.ceilingSource } }
          : usage.max && !usage.min && !usage.typical
            ? { ceiling: { value: usage.max, fuente: usage.sources } }
            : {}),
      }
    : undefined;
}

/**
 * The red flag of P60: the usual use reaches past the IFRA ceiling of the material alone, in the
 * base and the batches of this formula. IFRA rules (P37); the band is a guide, so the card says
 * it in red and the figure is looked at closely. False when either side is unknown (§1.2).
 */
export function bandOverIfra(band: UsageBand | undefined, ifra: MaterialIfra | null): boolean {
  const share = ifra?.status === "ok" ? ifra.solo?.share : null;
  return band?.max !== undefined && share !== null && share !== undefined && band.max.gt(share);
}

/** What one unit of mass of a material is made of, in IFRA terms. `unknown` is never a number (§1.2). */
type Unit =
  | { readonly kind: "unknown" }
  | {
      readonly kind: "known";
      /** `a_s` by substance key, in the order the material lists them (a tie is won by the first, as in `marginOf`). */
      readonly per: ReadonlyMap<string, Ratio>;
      readonly aromatic: Ratio;
      /** A constituent of the material could not be checked: its figures can be optimistic. */
      readonly pending: boolean;
    };

/**
 * The same expansion `marginOf` makes of a pour of fraction 1 (§2.4, §3.6): the pure matter, or the
 * components of a formula in their proportion. A diluent of the app with nothing to check adds no
 * substances; a material with no IFRA data makes the whole unknown.
 */
export function unitOf(material: Material, data: IfraData): Unit {
  const made: Array<{ readonly material: Material; readonly weight: Ratio }> = [];
  if (material.kind === "formula") {
    if (!material.vector) {
      return { kind: "unknown" };
    }
    for (const c of material.vector.components) {
      made.push({ material: c.material, weight: c.proportion });
    }
  } else {
    made.push({ material, weight: Ratio.ONE });
  }
  const per = new Map<string, Ratio>();
  let aromatic = Ratio.ZERO;
  let pending = false;
  for (const { material: part, weight } of made) {
    // A tincture brings only its share of aromatic matter (V3-129).
    aromatic = aromatic.add(weight.mul(aromaticPerUnit(part)));
    if (part.solvent && part.kind === "base" && !data.materials.has(part.key)) {
      continue; // a diluent with nothing to check
    }
    const info = part.kind === "provisional" ? undefined : data.materials.get(part.key);
    if (!info || info.status === "unchecked") {
      return { kind: "unknown" };
    }
    pending = pending || (info.pending ?? []).length > 0;
    for (const { key, fraction } of info.substances) {
      if (data.substances.has(key)) {
        per.set(key, (per.get(key) ?? Ratio.ZERO).add(weight.mul(fraction ?? Ratio.ONE)));
      }
    }
  }
  return { kind: "known", per, aromatic, pending };
}

/**
 * The most of the material, in total, that its own substances allow, when nothing else counts
 * (P59): the largest `m` with `a·m` under the ceiling in the base. The divisor of the product is
 * `F` ("now"), the bottle `B_o + m` ("bottle") or that bottle brought to the final batch,
 * `(B_o + m)·F/W` ("completed"), with `B_o = B − C` what the bottle holds without the material.
 * Solving `a·m ≤ L·P` for `m`:
 * - now:       m ≤ L·F / a
 * - bottle:    m·(a − L) ≤ L·B_o                ⇒ m ≤ L·B_o / (a − L)      when a > L
 * - completed: m·(a·W − L·F) ≤ L·F·B_o          ⇒ m ≤ L·F·B_o / (a·W − L·F)  when a·W > L·F
 * Where the slope is not positive the substance never sets a ceiling (null). They are the
 * equations of `marginOf` with nothing held (S = 0) and the bottle without the material.
 */
function soloCeiling(
  base: IfraBase,
  a: Ratio,
  limit: Ratio,
  batches: { readonly bottleWithoutUg: Ratio; readonly finalUg: Ratio; readonly workUg: Ratio },
): Ratio | null {
  const { bottleWithoutUg: Bo, finalUg: F, workUg: W } = batches;
  if (base === "now") {
    return limit.mul(F).div(a);
  }
  const slope = base === "bottle" ? a.sub(limit) : a.mul(W).sub(limit.mul(F));
  if (slope.sign() <= 0) {
    return null;
  }
  return (base === "bottle" ? limit.mul(Bo) : limit.mul(F).mul(Bo)).div(slope);
}

/** One ceiling of the bar: how much of the material, and what that is of the aromatic matter. */
export interface Cap {
  /** Total pure mass of the material at the ceiling (µg): for the aggregate, what it carries plus its margin. */
  readonly totalUg: Ratio;
  /** Share of the aromatic matter at that mass; null when the bottle would hold no aromatic matter at all. */
  readonly share: Ratio | null;
  readonly limitedBy: string;
}

/**
 * The IFRA of one material, as the card draws it:
 * - unknown: it cannot be checked; never a figure, never green (§1.2);
 * - ok: `marginUg` is the aggregate margin of the material poured pure (null: no ceiling), `solo`
 *   and `aggregate` are the two marks of the strip (null: no ceiling; for a solvent, both are).
 * `partial` says the figures could be optimistic (§1.2): the mark goes amber.
 */
export type MaterialIfra =
  | { readonly status: "unknown" }
  | {
      readonly status: "ok";
      readonly base: IfraBase;
      readonly partial: boolean;
      readonly marginUg: Ratio | null;
      readonly marginLimitedBy: string | null;
      readonly solo: Cap | null;
      readonly aggregate: Cap | null;
    };

/**
 * The share of the aromatic matter the material is when it weighs `totalUg` and the rest of the
 * bottle stays as it is: the aromatic matter moves by `q·(m − C)`, so
 * share = (Ca + q·(m − C)) / (A + q·(m − C)). Null when there would be no aromatic matter.
 */
export function shareAt(totalUg: Ratio, aromaticPerUnit: Ratio, carried: Carried, aromaticUg: Ratio): Ratio | null {
  const delta = aromaticPerUnit.mul(totalUg.sub(carried.pureUg));
  const whole = aromaticUg.add(delta);
  return whole.sign() <= 0 ? null : carried.countedUg.add(delta).div(whole);
}

/**
 * The two ceilings of a material and its margin (P57, P59), in one base (P58):
 * - solo: `soloCeiling` over every substance it carries, the lowest wins; it leaves out what the
 *   other materials add to the same substances;
 * - aggregate: `marginOf` of the material poured pure: it counts what the bottle already holds of
 *   the substance wherever it comes from (§5.3). Its total is `C + y` for the margin `y`.
 * Both are turned into a share of the aromatic matter with `shareAt`. The aggregate never lies
 * above the solo one, but for a material already over its ceiling, which has a margin of zero.
 * A solvent has no share of the aromatic matter: no marks, only the margin.
 */
export function ifraOfMaterial(
  formula: Formula,
  data: IfraData,
  composition: Composition,
  report: IfraReport,
  material: Material,
  upTo?: number,
  chosen?: IfraBase,
): MaterialIfra {
  // The base of the panel's switch (E4), or the report's when the header lacks it.
  const base = readingIn(report, chosen).base;
  const margin = marginOf(formula, data, { material, fraction: Ratio.ONE, diluent: null }, base, upTo);
  const unit = unitOf(material, data);
  if (margin.kind === "unknown" || unit.kind === "unknown") {
    return { status: "unknown" };
  }
  const carried = carriedOf(composition, material);
  const header = formula.header;
  const batches = {
    bottleWithoutUg: composition.totalUg.sub(carried.pureUg),
    finalUg: header.finalBatchUg === null ? Ratio.ZERO : Ratio.of(header.finalBatchUg),
    workUg: header.workBatchUg === null ? Ratio.ZERO : Ratio.of(header.workBatchUg),
  };
  const marks = !material.solvent;

  let solo: Cap | null = null;
  if (marks) {
    let least: { totalUg: Ratio; key: string } | null = null;
    for (const [key, a] of unit.per) {
      if (a.sign() <= 0) {
        continue;
      }
      const limit = (data.substances.get(key) as IfraSubstance).limit;
      const ceiling = soloCeiling(base, a, limit, batches);
      if (ceiling !== null && (least === null || ceiling.lt(least.totalUg))) {
        least = { totalUg: ceiling, key };
      }
    }
    if (least) {
      solo = { totalUg: least.totalUg, share: shareAt(least.totalUg, unit.aromatic, carried, composition.aromaticUg), limitedBy: least.key };
    }
  }
  let aggregate: Cap | null = null;
  if (marks && margin.kind === "bounded") {
    const totalUg = carried.pureUg.add(margin.pouredUg);
    aggregate = { totalUg, share: shareAt(totalUg, unit.aromatic, carried, composition.aromaticUg), limitedBy: margin.limitedBy };
  }
  return {
    status: "ok",
    base,
    partial: margin.partial || report.partial || unit.pending,
    marginUg: margin.kind === "bounded" ? margin.pouredUg : null,
    marginLimitedBy: margin.kind === "bounded" ? margin.limitedBy : null,
    solo,
    aggregate,
  };
}

/** What is being typed in the add bar, read: the same fields as an `add` change (P57). */
export interface Pour {
  readonly material: Material;
  readonly massUg: bigint;
  readonly fraction: Ratio;
  readonly diluent: Material | null;
  readonly secondDiluent?: SecondDiluent;
  /** The third diluent and on (V3-67). */
  readonly moreDiluents?: readonly SecondDiluent[];
}

/**
 * A constituent the pour moves close to its ceiling or past it (V3-133): an IFRA substance, a
 * manufacturer's cap, or a group summed against its ceilings. `used` is the worst case over the
 * ceiling, in the base of the reading: 1 is the ceiling. Null for a prohibited substance, whose
 * ceiling of zero cannot be a share of anything.
 */
export interface NearCeiling {
  readonly key: string;
  readonly name: string;
  readonly kind: "ifra" | "supplier" | "group";
  readonly used: Ratio | null;
  /** The same before the pour. */
  readonly before: Ratio | null;
  /** Part of it is a worst case: a load without data counts whole (§1.2). */
  readonly worstCase: boolean;
}

/**
 * From what share of its ceiling a constituent the pour moves is said while typing (V3-133). The
 * user, 2026-12-18: «con un baremo de más o menos 5 %, de pasarte con IFRA, pues que te lo diga».
 */
export const NEAR_CEILING = Ratio.of(95, 100);

/** The limit of a pour (V3-133): unknown (never free, §1.2), none, or at a mass of the bottle in hand. */
export type PourLimit =
  | { readonly kind: "unknown" }
  | { readonly kind: "none" }
  | { readonly kind: "at"; readonly bottleUg: Ratio; readonly share: Ratio | null; readonly limitedBy: string; readonly partial: boolean };

/** What adding the pour would do: where it leaves the material on the strip, and which ceilings it breaks. */
export interface Preview {
  /** The pour as typed: a mass of zero while the weight is still empty, to read the bottle alone. */
  readonly massUg: bigint;
  /** What of the bottle being poured is the material (V3-133): the mg of each zone are of this bottle. */
  readonly fraction: Ratio;
  /** Share of the aromatic matter the material would be after adding it; null when it is not aromatic matter. */
  readonly share: Ratio | null;
  /** The constituents the pour moves to 95 % of their ceiling or past it, the closest first (V3-133). */
  readonly near: readonly NearCeiling[];
  /**
   * The limit for the bottle in hand (V3-133): how much of it fits before a ceiling is passed,
   * counting what the rest of the formula brings and the mass its diluent adds, and the share of
   * the aromatic matter the material would then be. It is the frontier of «past the limit».
   */
  readonly limit: PourLimit;
  /** Substances that are within their ceiling now and would pass it (verdict «exceeds» in the base). */
  readonly breaks: readonly { readonly key: string; readonly name: string }[];
  /** Substances already over their ceiling that the pour would load even more. */
  readonly worsens: readonly { readonly key: string; readonly name: string }[];
}

/**
 * IFRA while typing (P57): checks the formula plus the pour, as `checkIfra` does, and compares it
 * with the formula as it stands, in the base of the panel's switch or else of the report (P58, E4). Nothing is added to the formula:
 * the pour is a hypothetical last change. A substance breaks the ceiling when it is «exceeds» after
 * and was not before; it worsens when it was already «exceeds» and the worst case of it grows.
 * `before` is the report of the formula as it stands, which the bench already has.
 */
export function previewPour(formula: Formula, data: IfraData, before: IfraReport, pour: Pour, chosen?: IfraBase): Preview {
  const base = readingIn(before, chosen).base;
  const change: Change = {
    kind: "add",
    id: "preview",
    material: pour.material,
    massUg: pour.massUg,
    fraction: pour.fraction,
    diluent: pour.diluent,
    ...(pour.secondDiluent ? { secondDiluent: pour.secondDiluent } : {}),
    ...(pour.moreDiluents?.length ? { moreDiluents: pour.moreDiluents } : {}),
  };
  // A pour with no weight yet changes nothing: it only says which bottle is in hand (V3-133).
  const after: Formula = pour.massUg > 0n ? { header: formula.header, history: [...formula.history, change] } : formula;
  const report = pour.massUg > 0n ? checkIfra(after, data) : before;
  const verdictOf = (r: IfraReport, key: string) => r.readings.find((x) => x.base === base)?.checks.find((c) => c.key === key)?.verdict;
  const breaks: Array<{ key: string; name: string }> = [];
  const worsens: Array<{ key: string; name: string }> = [];
  for (const check of report.checks) {
    if (verdictOf(report, check.substance.key) !== "exceeds") {
      continue;
    }
    const was = before.checks.find((c) => c.substance.key === check.substance.key);
    const item = { key: check.substance.key, name: check.substance.name };
    if (verdictOf(before, check.substance.key) !== "exceeds") {
      breaks.push(item);
    } else if (was && check.worstUg.gt(was.worstUg)) {
      worsens.push(item);
    }
  }
  const composition = compose(after);
  const carried = carriedOf(composition, pour.material);
  const share =
    pour.material.solvent || carried.baseUg.isZero() || carried.base !== "aromatic" ? null : carried.countedUg.div(carried.baseUg);
  const near = pour.massUg > 0n ? nearCeilings(before, report, base) : [];
  return { massUg: pour.massUg, fraction: pour.fraction, share, breaks, worsens, near, limit: pourLimit(formula, data, pour, base) };
}

/**
 * The limit of the bottle in hand (V3-133): `marginOf` of the pour as it is, with its fraction and
 * its diluent, in the formula as it stands. A diluent adds mass, and in the bottle and completed
 * bases that mass dilutes the product: a bottle at 10 % fits more than a tenth of the pure
 * material's room. Its share is where the material would stand on the strip at that mass.
 */
export function pourLimit(formula: Formula, data: IfraData, pour: Pour, base: IfraBase): PourLimit {
  const margin = marginOf(formula, data, { material: pour.material, fraction: pour.fraction, diluent: pour.diluent }, base);
  if (margin.kind === "unknown") {
    return { kind: "unknown" };
  }
  if (margin.kind === "unbounded") {
    return { kind: "none" };
  }
  const composition = compose(formula);
  const carried = carriedOf(composition, pour.material);
  const q = aromaticOfUnit(pour.material);
  const totalUg = carried.pureUg.add(margin.pouredUg.mul(pour.fraction));
  const share = pour.material.solvent || q === null ? null : shareAt(totalUg, q, carried, composition.aromaticUg);
  return { kind: "at", bottleUg: margin.pouredUg, share, limitedBy: margin.limitedBy, partial: margin.partial };
}

/**
 * The constituents a pour moves to `NEAR_CEILING` of their ceiling or past it (V3-133): those whose
 * worst case over the ceiling grows with the pour, in the base `base`. The others are not said
 * while typing: they are not the sensitive ones. A prohibited substance the pour adds to is always
 * said. The groups are summed as `checkIfra` sums them, each member over its own ceiling.
 */
export function nearCeilings(before: IfraReport, after: IfraReport, base: IfraBase): NearCeiling[] {
  const out: NearCeiling[] = [];
  const finalOf = (report: IfraReport, supplier: boolean) => (supplier ? report.supplierReadings : report.readings).find((r) => r.base === base)?.finalUg;
  const usedOf = (ug: Ratio, finalUg: Ratio | undefined, limit: Ratio): Ratio | null =>
    limit.isZero() ? null : finalUg && !finalUg.isZero() ? ug.div(finalUg).div(limit) : Ratio.ZERO;
  for (const supplier of [false, true]) {
    const checks = supplier ? after.supplierChecks : after.checks;
    const was = supplier ? before.supplierChecks : before.checks;
    const finalAfter = finalOf(after, supplier);
    const finalBefore = finalOf(before, supplier);
    for (const check of checks) {
      const prior = was.find((c) => c.substance.key === check.substance.key);
      const priorUg = prior?.worstUg ?? Ratio.ZERO;
      if (!check.worstUg.gt(priorUg)) {
        continue; // the pour does not bring any of it
      }
      const limit = check.substance.limit;
      const used = usedOf(check.worstUg, finalAfter, limit);
      const usedBefore = usedOf(priorUg, finalBefore, limit);
      // It moves only if its share of the ceiling grows: a weak pour can dilute it in the bottle.
      if (used !== null && (used.lt(NEAR_CEILING) || (usedBefore !== null && !used.gt(usedBefore)))) {
        continue;
      }
      out.push({
        key: check.substance.key,
        name: check.substance.name,
        kind: supplier ? "supplier" : "ifra",
        used,
        before: usedBefore,
        worstCase: !check.worstUg.eq(check.knownUg),
      });
    }
  }
  const finalAfter = finalOf(after, false);
  const finalBefore = finalOf(before, false);
  const groupSum = (report: IfraReport, group: string, finalUg: Ratio | undefined) => {
    const members = report.checks.filter((c) => c.substance.combined === group && !c.substance.supplier && c.substance.limit.sign() > 0);
    return {
      sum: finalUg && !finalUg.isZero() ? Ratio.sum(members.map((c) => c.worstUg.div(finalUg).div(c.substance.limit))) : Ratio.ZERO,
      worstCase: members.some((c) => !c.worstUg.eq(c.knownUg)),
    };
  };
  for (const { group } of after.combinedChecks) {
    const now = groupSum(after, group, finalAfter);
    const then = groupSum(before, group, finalBefore);
    if (now.sum.gt(then.sum) && !now.sum.lt(NEAR_CEILING)) {
      out.push({ key: `group:${group}`, name: group, kind: "group", used: now.sum, before: then.sum, worstCase: now.worstCase });
    }
  }
  // The prohibited first, then the closest to its ceiling.
  return out.sort((a, b) => (a.used === null ? -1 : b.used === null ? 1 : b.used.cmp(a.used)));
}

/** The zones of the strip (V3-133), from the bottom: a trace, the usual use, a heavy accent, past the limit. */
export type Zone = "trace" | "usual" | "accent" | "over";

/**
 * The frontiers of the zones, all as a share of the aromatic matter (V3-133):
 * - `min`, `typical`, `max`: the usual use, in the concentrate; null when not known (§1.2);
 * - `limit`: the IFRA ceiling with what the other materials bring (the aggregate cap), the
 *   manufacturers' caps included; null when there is none or it is not known, which `limitKnown` tells apart;
 * - `basis`: how the band reached the concentrate: as it was given, from the finished product
 *   with this formula's batches, undeclared (drawn as the concentrate, and said), or not at all.
 * The use ceiling (the most anyone cites) is a mark, never the limit (the user, 2026-12-18).
 */
export interface ZoneBounds {
  readonly min: Ratio | null;
  readonly typical: Ratio | null;
  readonly max: Ratio | null;
  readonly ceiling: Ratio | null;
  readonly limit: Ratio | null;
  readonly limitKnown: boolean;
  readonly basis: "concentrate" | "converted" | "undeclared" | "unconvertible" | "none";
}

/**
 * What a share of the finished product is of the aromatic matter, for this formula (V3-133): the
 * product the IFRA reading divides by (`finalUg` in the base) over the aromatic matter of the
 * bottle. A material that is `p` of the product is `p × finalUg / A` of the aromatic matter. Null
 * when the bottle has no aromatic matter yet: then nothing can be converted.
 */
export function productPerAromatic(report: IfraReport | null, aromaticUg: Ratio, chosen?: IfraBase): Ratio | null {
  if (!report || aromaticUg.isZero()) {
    return null;
  }
  const finalUg = readingIn(report, chosen).finalUg;
  return finalUg.isZero() ? null : finalUg.div(aromaticUg);
}

/** The frontiers of the zones of a material (V3-133); `factor` is `productPerAromatic`. */
export function boundsOf(band: UsageBand | undefined, ifra: MaterialIfra | null, factor: Ratio | null, pour?: PourLimit): ZoneBounds {
  // The bottle in hand, when there is one (its diluent counts); else the material poured pure.
  const limitKnown = pour ? pour.kind !== "unknown" : ifra?.status === "ok";
  const limit = pour ? (pour.kind === "at" ? pour.share : null) : ifra?.status === "ok" ? (ifra.aggregate?.share ?? null) : null;
  if (!band) {
    return { min: null, typical: null, max: null, ceiling: null, limit, limitKnown, basis: "none" };
  }
  const product = band.basis === "finished_product";
  if (product && factor === null) {
    return { min: null, typical: null, max: null, ceiling: null, limit, limitKnown, basis: "unconvertible" };
  }
  // A share of the aromatic matter is at most the whole of it.
  const scale = (x: Ratio | undefined) => {
    if (x === undefined) return null;
    const y = product ? x.mul(factor as Ratio) : x;
    return y.gt(Ratio.ONE) ? Ratio.ONE : y;
  };
  return {
    min: scale(band.min),
    typical: scale(band.typical),
    max: scale(band.max),
    ceiling: scale(band.ceiling?.value),
    limit,
    limitKnown,
    basis: product ? "converted" : band.basis === "undeclared" ? "undeclared" : "concentrate",
  };
}

/**
 * The zone a share falls in (V3-133): past the limit when it reaches it; without a usual use known,
 * null, never a zone made up; over its maximum, a heavy accent, which is not an error; under its
 * minimum, a trace. With no minimum, everything up to the maximum is the usual use.
 */
export function zoneOf(share: Ratio, bounds: ZoneBounds): Zone | null {
  if (bounds.limit !== null && !share.lt(bounds.limit)) {
    return "over";
  }
  if (bounds.max === null) {
    return null;
  }
  if (share.gt(bounds.max)) {
    return "accent";
  }
  return bounds.min !== null && share.lt(bounds.min) ? "trace" : "usual";
}

/**
 * What one unit of the material brings of aromatic matter, IFRA aside: 1 for an ordinary
 * material, its share for a tincture (V3-129), the sum of its components for a formula.
 */
export function aromaticOfUnit(material: Material): Ratio | null {
  if (material.kind !== "formula") {
    return material.solvent ? Ratio.ZERO : aromaticPerUnit(material);
  }
  if (!material.vector) {
    return null;
  }
  return Ratio.sum(material.vector.components.map((c) => c.proportion.mul(aromaticPerUnit(c.material))));
}

/**
 * How much of the bottle in hand takes the material to the share `share` of the aromatic matter
 * (V3-133), in µg of the bottle: the inverse of `shareAt`. From (Ca + q·Δ) / (A + q·Δ) = s,
 * Δ = (s·A − Ca) / (q·(1 − s)) of the material, and Δ / f of a bottle that is `f` of it. Zero when
 * the formula is already past it; null when no amount reaches it (a share of 100 %, nothing aromatic).
 */
export function pourFor(share: Ratio, aromaticPerUnit: Ratio, carried: Carried, aromaticUg: Ratio, fraction: Ratio): Ratio | null {
  if (!share.lt(Ratio.ONE) || aromaticPerUnit.sign() <= 0 || fraction.sign() <= 0) {
    return null;
  }
  const delta = share.mul(aromaticUg).sub(carried.countedUg).div(aromaticPerUnit.mul(Ratio.ONE.sub(share)));
  return delta.sign() <= 0 ? Ratio.ZERO : delta.div(fraction);
}

/**
 * A stable text for a pour, to know whether the draft changed without comparing objects: what is
 * recomputed is only what this text changes.
 */
export function pourKey(pour: Pour | null): string {
  const second = pour?.secondDiluent ? `|${pour.secondDiluent.material.key}|${pour.secondDiluent.fraction.toString()}` : "";
  const more = (pour?.moreDiluents ?? []).map((d) => `|${d.material.key}|${d.fraction.toString()}`).join("");
  return pour ? `${pour.material.key}|${pour.massUg}|${pour.fraction.toString()}|${pour.diluent?.key ?? ""}${second}${more}` : "";
}
