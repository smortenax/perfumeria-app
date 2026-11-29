import { Ratio } from "../core/arith/ratio";
import type { BaseReading, IfraReport } from "../core/ifra";

/**
 * V3-114: a bounded ceiling (§5.5, P31) is «with margin» when even its worst case uses at most
 * half of it, and «tight» above that. The user, 2026-11-29, on the card: «Hasta el 50 % del
 * límite». Neither is ever within (V3-7): the worst case still counts each figure of the
 * literature or of consensus at its maximum, and a lot can go past what was published.
 */
export const MARGIN = Ratio.of(1n, 2n);

export type BoundedKind = "margin" | "tight";

/** How much of its ceiling a worst case uses: 1 is the ceiling. A ceiling of 0 with nothing of it uses nothing; with anything, it is past it. */
function used(worstUg: Ratio, finalUg: Ratio, limit: Ratio): Ratio | null {
  if (finalUg.isZero()) return null;
  if (limit.isZero()) return worstUg.isZero() ? Ratio.ZERO : null;
  return worstUg.div(finalUg).div(limit);
}

/** «margin» up to and including half the ceiling; «tight» above it, or when it cannot be told. */
export function kindOf(share: Ratio | null): BoundedKind {
  return share !== null && !share.gt(MARGIN) ? "margin" : "tight";
}

/**
 * The bounded ceilings of one reading (a base, P58), each with its kind: the substances and the
 * groups summed against their ceilings, in that base. The others (within, unknown, exceeds) are
 * not here.
 */
export function boundedIn(
  report: Pick<IfraReport, "checks" | "combinedChecks">,
  reading: Pick<BaseReading, "finalUg" | "checks" | "combined">,
): Array<{ readonly key: string; readonly used: Ratio | null; readonly kind: BoundedKind }> {
  const out: Array<{ key: string; used: Ratio | null; kind: BoundedKind }> = [];
  const byKey = new Map(report.checks.map((c) => [c.substance.key, c]));
  reading.checks.forEach((c, i) => {
    if (c.verdict !== "bounded") return;
    const check = report.checks[i];
    const share = used(check.worstUg, reading.finalUg, check.substance.limit);
    out.push({ key: c.key, used: share, kind: kindOf(share) });
  });
  for (const g of reading.combined) {
    if (g.verdict !== "bounded") continue;
    const keys = report.combinedChecks.find((c) => c.group === g.group)?.keys ?? [];
    const shares = keys.map((k) => {
      const check = byKey.get(k);
      return check ? used(check.worstUg, reading.finalUg, check.substance.limit) : null;
    });
    const share = shares.length === 0 || shares.some((s) => s === null) ? null : Ratio.sum(shares as Ratio[]);
    out.push({ key: g.group, used: share, kind: kindOf(share) });
  }
  return out;
}

/** The reading as one word: null with nothing bounded; «tight» if any bounded ceiling is tight; else «margin». */
export function boundedKindOf(
  report: Pick<IfraReport, "checks" | "combinedChecks">,
  reading: Pick<BaseReading, "finalUg" | "checks" | "combined">,
): BoundedKind | null {
  const all = boundedIn(report, reading);
  if (all.length === 0) return null;
  return all.some((b) => b.kind === "tight") ? "tight" : "margin";
}
