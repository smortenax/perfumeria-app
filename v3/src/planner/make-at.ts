import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { PlanRow } from "../db/plans";
import { planQueue } from "./lines";

/** One line of the plan at the size you make it (V3-125): what to put of its bottle, and whether the scale can weigh it. */
export interface MadeLine {
  readonly materialId: string;
  readonly name: string;
  readonly dilutionId: string | null;
  /** What to put of its bottle, in micrograms, exact; null for a line in drops or not weighed yet (never 0). */
  readonly targetUg: Ratio | null;
  /** Below the smallest you can weigh; false when either is not known. */
  readonly below: boolean;
}

export interface MadeAt {
  readonly lines: readonly MadeLine[];
  /** Whether «Make it at» means anything: a weighed plan with some line that counts. A plan in drops has no grams. */
  readonly scalable: boolean;
  /** The smallest batch at which every line that counts reaches the smallest you can weigh; null without one or the other. */
  readonly everyLineFromUg: Ratio | null;
}

/**
 * «Make it at» (V3-125, the user, 2026-12-10: «regular en cuánto quieres hacer… si lo quieres hacer de 1 gramo, de 1,5 o 2
 * gramos»): the plan scaled to `batchUg` (the whole mixture, bottles with their diluents, as the bench's queue does; null
 * keeps the plan's own amounts), each line marked when it falls below `minUg`, the smallest you can weigh.
 */
export function makeAt(catalog: Catalog, rows: readonly PlanRow[], batchUg: bigint | null, minUg: bigint | null): MadeAt {
  const queue = planQueue(catalog, rows, batchUg, new Set());
  const min = minUg === null || minUg <= 0n ? null : Ratio.of(minUg);
  const lines = queue.map((q) => ({
    materialId: q.materialId,
    name: q.name,
    dilutionId: q.dilutionId,
    targetUg: q.targetUg,
    below: min !== null && q.targetUg !== null && q.targetUg.cmp(min) < 0,
  }));
  // The plan's own amounts (unscaled): the smallest line sets the batch from which all can be weighed.
  const own = planQueue(catalog, rows, null, new Set()).flatMap((q) => (q.targetUg ? [q.targetUg] : []));
  const scalable = own.length > 0;
  const total = Ratio.sum(own);
  const smallest = own.reduce<Ratio | null>((s, x) => (s === null || x.cmp(s) < 0 ? x : s), null);
  const everyLineFromUg = min === null || smallest === null || smallest.isZero() ? null : min.mul(total).div(smallest);
  return { lines, scalable, everyLineFromUg };
}
