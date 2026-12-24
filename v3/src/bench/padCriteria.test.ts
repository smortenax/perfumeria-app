import { expect, it, vi } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Material } from "../core/model/material";
import { chooseFromPad, formulaBottles, padBottle, padGroups, padUsage, startingBottle } from "./padCriteria";

const material = (key: string): Material => ({ key, name: key, kind: "base" });
const adds = ["a", "b", "c", "b"].map((key, index) => ({ id: String(index), material: material(key) }));
const bottle = (id: string, factory = false) => ({ id, label: id, fraction: Ratio.ONE, factory, diluents: [] });

it("assigns each material once, with pins first and the latest pour and preparation first", () => {
  expect(padGroups({
    pinned: ["a"], adds, frequent: ["c", "d", "a"],
    recent: [{ key: "e", date: "2026-01-01" }, { key: "f", date: "2026-11-01" }, { key: "d", date: "2026-12-01" }],
  })).toEqual([
    { id: "pinned", keys: ["a"] }, { id: "formula", keys: ["b", "c"] },
    { id: "frequent", keys: ["d"] }, { id: "recent", keys: ["f", "e"] },
  ]);
});

it("counts across formulas but matches bottles only to visible pours, falling back through the bar defaults", () => {
  const usage = padUsage(["other", "3", "2", "1"].map(id => ({
    id, material_id: id === "2" ? "c" : "b", dilution_id: id,
  })));
  expect(usage.frequent).toEqual(["b", "c"]);
  const here = formulaBottles(adds, usage.bottles).get("b");
  expect(formulaBottles(adds.slice(0, 3), usage.bottles).get("b")).toBe("1");
  const choices = [bottle("factory", true), bottle("other"), bottle("3")];
  expect(padBottle(choices, here, "other")?.id).toBe("3");
  expect(padBottle(choices, "archived", "other")?.id).toBe("other");
  expect(padBottle(choices)?.id).toBe("factory");
  expect(padBottle([])).toBeUndefined();
});

it("reveals Add before handing focus to its quantity field, without pouring", () => {
  const steps: string[] = [];
  const select = vi.fn(() => steps.push("quantity"));
  chooseFromPad(material("b"), bottle("3"), () => steps.push("add"), { select });
  expect(steps).toEqual(["add", "quantity"]);
  expect(select).toHaveBeenCalledWith(material("b"), { bottle: "3", goalMg: null });
});

it("leaves out a pour that was removed, and the removals themselves (2026-12-21: counted in one scan, not a self-join)", () => {
  const usage = padUsage([
    { id: "r1", kind: "remove", material_id: null, dilution_id: null, target: "a2" },
    { id: "a2", kind: "add", material_id: "c", dilution_id: "d2" },
    { id: "a1", kind: "add", material_id: "b", dilution_id: "d1" },
  ]);
  expect(usage.frequent).toEqual(["b"]);
  expect([...usage.bottles.keys()]).toEqual(["a1"]);
});

it("starts from the plan's bottle before the last one, and without a plan from the last, as always (V3-148)", () => {
  const mine = [bottle("b10"), bottle("b1")];
  const factory = [bottle("made", true), ...mine];
  expect(startingBottle(mine, "b1", undefined, "b10")).toMatchObject({ bottle: { id: "b1" }, neat: false, missing: false });
  expect(startingBottle(mine, undefined, undefined, "b10")).toMatchObject({ bottle: { id: "b10" }, missing: false });
  // Planned as you have it: neat, not the last bottle; what came made, from its factory bottle.
  expect(startingBottle(mine, null, undefined, "b10")).toEqual({ bottle: null, neat: true, missing: false });
  expect(startingBottle(factory, null, undefined, "b10")).toMatchObject({ bottle: { id: "made" }, neat: false });
  // The plan's bottle is gone: the usual one, and it says so.
  expect(startingBottle(mine, "archived", undefined, "b10")).toMatchObject({ bottle: { id: "b10" }, missing: true });
});
