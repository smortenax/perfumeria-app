import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { compose } from "../core/compose";
import type { Change, Formula } from "../core/model/formula";
import type { Material } from "../core/model/material";
import { inPlace, poursAsTheyStand, snapFrame, stepsOf, undoOf } from "./undo";

/** Plan v3, step 8.2: undoing adds the opposite event, and composing it gives back what was before. */

const lin: Material = { key: "lin", kind: "base", name: "Linalool" };
const dpg: Material = { key: "dpg", kind: "base", name: "DPG", solvent: true };
const header = { name: "F", intention: "", container: { capacityMl: null, tareUg: 1_000_000n }, workBatchUg: null, finalBatchUg: null };
const formula = (...history: Change[]): Formula => ({ header, history });
const pour: Change = { kind: "add", id: "a1", material: lin, massUg: 1000n, fraction: Ratio.of(1n, 10n), diluent: dpg };
/** The change an undo adds, as the engine reads it once written. */
const applied = (f: Formula, id: string): Formula => {
  const u = undoOf(f);
  if (!("event" in u)) throw new Error(u.refused);
  const e = u.event;
  const change: Change =
    e.kind === "add"
      ? { kind: "add", id, material: e.materialId === "lin" ? lin : dpg, massUg: e.massUg, fraction: e.fraction, diluent: e.diluentId === "dpg" ? dpg : null }
      : e.kind === "set_mass"
        ? { kind: "set-mass", id, target: e.target, massUg: e.massUg }
        : e.kind === "remove"
          ? { kind: "remove", id, target: e.target }
          : (() => {
              throw new Error(e.kind);
            })();
  return formula(...f.history, change);
};
const parts = (f: Formula) => compose(f).parts.map((p) => [p.material.key, p.massUg.toString()]);

describe("undo strikes the last step, whatever it is (8.2; 2026-12-19)", () => {
  const ADD2: Change = { kind: "add", id: "a2", material: lin, massUg: 3000n, fraction: Ratio.ONE, diluent: null };
  const reweigh: Change = { kind: "reweigh", id: "w", grossUg: 1_002_000n, tareUg: 1_000_000n };
  /** Undoes n times, each time on what the last undo left. */
  const undone = (f: Formula, n: number): Formula => (n === 0 ? f : undone(applied(f, `u${n}`), n - 1));

  it("a pour is taken away", () => {
    expect(parts(applied(formula(pour), "u1"))).toEqual([]);
  });

  it("a new mass goes back to the one before", () => {
    const f = formula(pour, { kind: "set-mass", id: "s1", target: "a1", massUg: 3000n });
    expect(parts(applied(f, "u1"))).toEqual(parts(formula(pour)));
  });

  it("a line taken away comes back where it was, even with a reweighing after it", () => {
    const f = formula(pour, ADD2, reweigh, { kind: "remove", id: "r1", target: "a1" });
    expect(parts(applied(f, "u1"))).toEqual(parts(formula(pour, ADD2, reweigh)));
  });

  it("a reweighing, or a «Remove weight», goes back: as if it had never been weighed", () => {
    // The user, 2026-12-19: 178 mg taken out instead of 18, and undo said «A reweighing cannot be undone».
    expect(parts(applied(formula(pour, ADD2, reweigh), "u1"))).toEqual(parts(formula(pour, ADD2)));
  });

  it("a note goes back", () => {
    expect(undoOf(formula(pour, { kind: "note", id: "n", text: "x" }))).toEqual({ event: { kind: "remove", target: "n" }, target: "n" });
  });

  it("undoing again goes one more step back, down to nothing", () => {
    const f = formula(pour, ADD2, reweigh, { kind: "note", id: "n", text: "x" });
    expect(parts(undone(f, 2))).toEqual(parts(formula(pour, ADD2)));
    expect(parts(undone(f, 3))).toEqual(parts(formula(pour)));
    expect(parts(undone(f, 4))).toEqual([]);
    expect(undoOf(undone(f, 4))).toEqual({ refused: "empty" });
  });

  it("redoing strikes the undo, and the step is back", () => {
    const once = applied(formula(pour, ADD2, reweigh), "u1");
    const again = formula(...once.history, { kind: "remove", id: "x", target: "u1" });
    expect(parts(again)).toEqual(parts(formula(pour, ADD2, reweigh)));
    // And undoing after the redo takes the same step away again.
    expect(undoOf(again)).toEqual({ event: { kind: "remove", target: "w" }, target: "w" });
    expect(stepsOf(again.history)).toEqual(["a1", "a2", "w"]);
  });

  it("an empty history has nothing to undo", () => {
    expect(undoOf(formula())).toEqual({ refused: "empty" });
  });
});

describe("the pours as they stand (2026-12-14)", () => {
  it("carry their corrected mass, and leave out those taken away", () => {
    const second: Change = { ...pour, id: "a2", massUg: 39_000_000n };
    const history: Change[] = [pour, second, { kind: "set-mass", id: "s", target: "a2", massUg: 39_000n }, { kind: "remove", id: "r", target: "a1" }];
    expect(poursAsTheyStand(history, 4).map((c) => [c.id, c.massUg])).toEqual([["a2", 39_000n]]);
    // Before the corrections were made, the pours as they were.
    expect(poursAsTheyStand(history, 2).map((c) => [c.id, c.massUg])).toEqual([["a1", 1000n], ["a2", 39_000_000n]]);
  });
});

describe("a correction changes its step in place (the user, 2026-12-19)", () => {
  // «la propia instancia de la pesada cambie, no que haya una instancia después que te lo edite».
  const ADD2: Change = { kind: "add", id: "a2", material: lin, massUg: 3000n, fraction: Ratio.ONE, diluent: null };
  const w: Change = { kind: "reweigh", id: "w", grossUg: 1_002_000n, tareUg: 1_000_000n };
  const history: Change[] = [pour, w, ADD2, { kind: "set-mass", id: "s", target: "w", massUg: 900n }, { kind: "remove", id: "r", target: "a1" }, { kind: "remove", id: "rr", target: "r" }];

  it("each correction goes right after its step, and the formula comes out the same", () => {
    expect(inPlace(history).map((c) => c.id)).toEqual(["a1", "r", "rr", "w", "s", "a2"]);
    expect(parts(formula(...inPlace(history)))).toEqual(parts(formula(...history)));
  });

  it("a frame takes the corrections of its last step with it", () => {
    const shown = inPlace(history);
    expect(snapFrame(shown, 1)).toBe(3);
    expect(snapFrame(shown, 4)).toBe(5);
    expect(snapFrame(shown, 0)).toBe(0);
    // Up to the reweighing, it is already the corrected one: 900 µg left of the pour.
    expect(compose(formula(...shown), snapFrame(shown, 4)).totalUg.eq(Ratio.of(900n))).toBe(true);
  });
});
