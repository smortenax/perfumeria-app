import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { PlanRow } from "../db/plans";
import { planPours } from "./plan-pours";

const ETHANOL = "ethanol-id";
const tenth = { id: "b10", fraction: Ratio.of(1, 10), diluents: [{ id: "x", diluentId: ETHANOL, massUg: null, fraction: Ratio.of(9, 10) }] };
const bare = { id: "old", fraction: Ratio.of(1, 10), diluents: [] };
const catalog = { dilutions: new Map([["benzoin", [tenth, bare]]]) } as unknown as Catalog;
const row = (materialId: string, massUg: bigint | null, dilutionId: string | null): PlanRow => ({ id: materialId, materialId, parts: Ratio.ZERO, shape: null, position: 0, groupName: null, massUg, dilutionId });

describe("in the plan's own bottle (2026-12-11: «habrá que tener en cuenta la mezcla que ya hay»)", () => {
  it("pours what the plan weighed, each from its bottle", () => {
    const { pours, left } = planPours(catalog, [row("benzoin", 40_000n, "b10"), row("vanillin", 5_000n, null), row("musk", null, null)]);
    expect(pours).toEqual([
      { kind: "add", materialId: "benzoin", massUg: 40_000n, fraction: Ratio.of(1, 10), diluentId: ETHANOL, dilutionId: "b10" },
      { kind: "add", materialId: "vanillin", massUg: 5_000n, fraction: Ratio.ONE, diluentId: null },
    ]);
    expect(left).toEqual([]);
  });

  it("a bottle whose diluent is not known is weighed again", () => {
    expect(planPours(catalog, [row("benzoin", 1_000n, "old")])).toEqual({ pours: [], left: ["benzoin"] });
  });
});
