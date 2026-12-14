import { correctionsOf, replay } from "../core/compose";
import type { Change, Formula } from "../core/model/formula";
import type { NewEvent } from "../db/formulas";

/**
 * Undo in the v3 (plan 8.2): a history is only added to, so undoing adds the opposite of the last
 * change. A pour is taken away; a new mass goes back to the one before; a line taken away is poured
 * again as it was. A reweighing and a note have no exact opposite: those are refused, and said so.
 *
 * A correction amends its pour where it was poured (compose.ts, `correctionsOf`), so a new mass goes
 * back to the mass the pour had before, as weighed. A line taken away is poured again at the end:
 * the same thing only while no reweighing came after it, which would have weighed it; with one, it
 * is refused («reweighed»).
 */
export type Undo = { readonly event: NewEvent } | { readonly refused: "empty" | "reweigh" | "note" | "missing" | "reweighed" };

export function undoOf(formula: Formula): Undo {
  const n = formula.history.length;
  const last = formula.history[n - 1];
  if (!last) return { refused: "empty" };
  switch (last.kind) {
    case "add":
      return { event: { kind: "remove", target: last.id } };
    case "reweigh":
      return { refused: "reweigh" };
    case "note":
      return { refused: "note" };
    case "set-mass":
    case "remove": {
      const pour = formula.history.find((c): c is Extract<typeof c, { kind: "add" }> => c.kind === "add" && c.id === last.target);
      if (!pour) return { refused: "missing" };
      const before = correctionsOf(formula.history, n - 1).get(last.target);
      if (before?.removed) return { refused: "missing" };
      const massUg = before?.massUg ?? pour.massUg;
      if (last.kind === "set-mass") return { event: { kind: "set_mass", target: last.target, massUg } };
      const at = formula.history.indexOf(pour);
      if (formula.history.slice(at + 1, n - 1).some((c) => c.kind === "reweigh")) return { refused: "reweighed" };
      // The line as it stood, for what it was poured with.
      if (!replay(formula, n - 1).some((line) => line.id === last.target)) return { refused: "missing" };
      return {
        event: {
          kind: "add",
          materialId: pour.material.key,
          massUg,
          fraction: pour.fraction,
          diluentId: pour.diluent?.key ?? null,
          ...(pour.secondDiluent ? { secondDiluent: { materialId: pour.secondDiluent.material.key, fraction: pour.secondDiluent.fraction } } : {}),
          ...(pour.moreDiluents?.length ? { moreDiluents: pour.moreDiluents.map((d) => ({ materialId: d.material.key, fraction: d.fraction })) } : {}),
        },
      };
    }
  }
}

/**
 * The pours of a frame as they stand (2026-12-14): with their corrected mass, and without those taken
 * away, which stay in the history struck through and count for nothing.
 */
export function poursAsTheyStand(history: readonly Change[], upTo: number): Extract<Change, { kind: "add" }>[] {
  const fixes = correctionsOf(history, upTo);
  return history
    .slice(0, upTo)
    .filter((c): c is Extract<Change, { kind: "add" }> => c.kind === "add" && !fixes.get(c.id)?.removed)
    .map((c) => ({ ...c, massUg: fixes.get(c.id)?.massUg ?? c.massUg }));
}
