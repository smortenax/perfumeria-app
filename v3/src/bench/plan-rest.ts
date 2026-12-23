import { Ratio } from "../core/arith/ratio";
import type { Change, Formula } from "../core/model/formula";
import { DILUENTS, type Material } from "../core/model/material";
import type { BottleChoice } from "./bottles";

/**
 * The formula as the plan will leave it (V3-144): what it holds plus the plan's steps still to weigh, without the
 * material in hand, whose weight is what is being decided. The usual use is a share of the finished formula, so with a
 * plan the bar measures against that and not against a bottle that is empty or half full. Only a hypothesis to read
 * the bar with: nothing of it is written, and what the formula carries and its warnings stay those of the bottle as it is.
 */

/** A step of the plan still to weigh; `massUg` is null when the plan does not say it in mass. */
export interface RestStep {
  readonly materialId: string;
  /** The bottle it is weighed from; null, the material neat. */
  readonly dilutionId: string | null;
  readonly massUg: Ratio | null;
}

/**
 * Null when there is nothing left to add but the material in hand, or when any step cannot be known (a plan in drops, a
 * material or a bottle not in the copy): a total with a gap in it would pass for the whole one (§1.2).
 */
export function withPlanRest(
  formula: Formula,
  rest: readonly RestStep[],
  inHand: string,
  materialOf: (id: string) => Material | undefined,
  bottlesOf: (id: string) => readonly BottleChoice[],
): Formula | null {
  const steps = rest.filter((s) => s.materialId !== inHand);
  if (steps.length === 0) return null;
  const pours: Change[] = [];
  for (const s of steps) {
    const material = materialOf(s.materialId);
    const bottle = s.dilutionId === null ? null : bottlesOf(s.materialId).find((b) => b.id === s.dilutionId);
    if (!material || bottle === undefined || s.massUg === null) return null;
    // The app's masses are whole micrograms; the plan's, scaled to a batch, are not.
    const massUg = s.massUg.num / s.massUg.den;
    if (massUg <= 0n) continue;
    const [first, second, ...more] = (bottle?.diluents ?? []).map((d) => ({ material: DILUENTS[d.id], fraction: d.share }));
    pours.push({
      kind: "add",
      id: `plan-rest-${s.materialId}`,
      material,
      massUg,
      fraction: bottle?.fraction ?? Ratio.ONE,
      diluent: first?.material ?? null,
      ...(second ? { secondDiluent: second } : {}),
      ...(more.length ? { moreDiluents: more } : {}),
    });
  }
  return pours.length === 0 ? null : { header: formula.header, history: [...formula.history, ...pours] };
}
