import { correctionsOf } from "../core/compose";
import type { Change, Formula } from "../core/model/formula";
import type { NewEvent } from "../db/formulas";

/**
 * Undo in the v3 (plan 8.2): a history is only added to, so undoing adds a step that strikes the last
 * one (compose.ts, `struckOf`). The user, 2026-12-19: «el botón de echar para atrás puede echar para
 * atrás cualquier paso». Any step goes back: a pour, a new mass, a line taken away, a reweighing, a
 * «Remove weight», a note. Struck, it stays in the history and counts for nothing, where it was: the
 * reweighings after a struck pour never weighed it, and a struck reweighing never scaled anything.
 *
 * Undoing again goes one more step back: the strikes made by undoing are not steps themselves. Redoing
 * strikes the strike (`redoOf`), and the step is back.
 */
export type Undo = { readonly event: NewEvent; readonly target: string } | { readonly refused: "empty" };

/**
 * The steps that stand, in their order, the last one on top: what undoing goes back through. A «remove»
 * of the step on top is an undo and takes it off; one of an older step is a step of its own (a line
 * taken away); one of an undo puts its step back on top (a redo).
 */
export function stepsOf(history: readonly Change[]): string[] {
  const stack: string[] = [];
  const undone = new Map<string, string>();
  for (const c of history) {
    if (c.kind !== "remove") {
      stack.push(c.id);
      continue;
    }
    const at = stack.lastIndexOf(c.target);
    if (at >= 0 && at === stack.length - 1) {
      stack.pop();
      undone.set(c.id, c.target);
    } else if (at >= 0) stack.push(c.id);
    else if (undone.has(c.target)) stack.push(undone.get(c.target) as string);
  }
  return stack;
}

export function undoOf(formula: Formula): Undo {
  const steps = stepsOf(formula.history);
  const top = steps[steps.length - 1];
  return top === undefined ? { refused: "empty" } : { event: { kind: "remove", target: top }, target: top };
}

/** Redo: strikes the undo, and its step is back. */
export function redoOf(undoId: string): NewEvent {
  return { kind: "remove", target: undoId };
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
