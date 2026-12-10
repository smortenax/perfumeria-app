import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { PlanRow } from "../db/plans";
import { makeAt } from "./make-at";

const catalog = { materials: new Map([["a", { id: "a", name: "A" }], ["b", { id: "b", name: "B" }]]), dilutions: new Map() } as unknown as Catalog;
const row = (materialId: string, massUg: bigint | null, parts = 0): PlanRow => ({ id: materialId, materialId, parts: Ratio.of(parts), shape: null, position: 0, groupName: null, massUg, dilutionId: null });

describe("make it at (V3-125)", () => {
  it("scales a weighed plan to the batch and marks what falls below the smallest you can weigh", () => {
    // 90 mg and 10 mg: at 1 g, 900 mg and 100 mg; at 20 mg, 18 and 2 mg.
    const plan = [row("a", 90_000n), row("b", 10_000n)];
    const at1g = makeAt(catalog, plan, 1_000_000n, 5_000n);
    expect(at1g.lines.map((l) => [l.targetUg?.toString(), l.below])).toEqual([["900000", false], ["100000", false]]);
    const small = makeAt(catalog, plan, 20_000n, 5_000n);
    expect(small.lines.map((l) => l.below)).toEqual([false, true]);
    // Every line reaches 5 mg from 50 mg: 5 × 100 / 10.
    expect(small.everyLineFromUg?.toString()).toBe("50000");
  });

  it("says nothing it does not know: no minimum, no mark; a plan in drops has no grams", () => {
    expect(makeAt(catalog, [row("a", 90_000n)], 1_000n, null).lines[0].below).toBe(false);
    expect(makeAt(catalog, [row("a", 90_000n)], 1_000n, null).everyLineFromUg).toBeNull();
    const drops = makeAt(catalog, [row("a", null, 3), row("b", null, 1)], 1_000_000n, 2_000n);
    expect(drops.scalable).toBe(false);
    expect(drops.lines.map((l) => [l.targetUg, l.below])).toEqual([[null, false], [null, false]]);
  });
});
