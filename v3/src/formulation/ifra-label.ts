import type { IfraReport } from "../core/ifra";
import { boundedKindOf } from "../lib/ifra-bounded";

/**
 * A formula's IFRA as one label (F20, V3-78), from reading 1 of its report (§5.4): over, partial,
 * within at worst and tight («tight»: some worst case past half its ceiling, V3-114), within at
 * worst with margin («bounded»), within; and «empty» with nothing aromatic in it. What is not known
 * is never within: an unchecked material or constituent makes it partial (§5.5).
 */
export type IfraLabel = "exceeds" | "partial" | "tight" | "bounded" | "within" | "empty";

export function ifraLabel(
  report: Pick<IfraReport, "asIs" | "partial" | "checks" | "combinedChecks" | "readings" | "base" | "unchecked" | "pending">,
  hasAromatic: boolean,
): IfraLabel {
  if (!hasAromatic) return "empty";
  if (report.asIs === "no") return "exceeds";
  if (report.asIs === "unknown" || report.partial || report.unchecked.length > 0 || report.pending.length > 0) return "partial";
  const reading = report.readings.find((r) => r.base === report.base);
  const kind = reading ? boundedKindOf(report, reading) : null;
  return kind === "tight" ? "tight" : kind === "margin" ? "bounded" : "within";
}

/** The ones Home warns about: over first, then partial, then tight (V3-114). */
export const WARN: readonly IfraLabel[] = ["exceeds", "partial", "tight"];
