import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { DILUENTS, type Material } from "../core/model/material";
import { pourOf } from "./plan-pour";

const tolu: Material = { key: "tolu", kind: "base", name: "Tolu balsam" };

describe("a pour from the plan's steps (V3-125)", () => {
  it("as you have it is neat; from a bottle, its strength and its diluents", () => {
    expect(pourOf(tolu, 40_000n, null, null)).toMatchObject({ kind: "add", massUg: 40_000n, fraction: Ratio.ONE, diluent: null });
    const half = { id: "b1", label: "50 %", fraction: Ratio.of(1, 2), diluents: [{ id: "dpg" as const, share: Ratio.of(1, 2) }], factory: false };
    expect(pourOf(tolu, 40_000n, half, "b1")).toMatchObject({ fraction: Ratio.of(1, 2), diluent: DILUENTS.dpg });
    const mix = { ...half, diluents: [{ id: "alcohol" as const, share: Ratio.of(3, 10) }, { id: "dpg" as const, share: Ratio.of(1, 5) }] };
    expect(pourOf(tolu, 40_000n, mix, "b1")).toMatchObject({ diluent: DILUENTS.alcohol, secondDiluent: { material: DILUENTS.dpg, fraction: Ratio.of(1, 5) } });
  });

  it("a bottle the bar does not know is not guessed", () => {
    expect(pourOf(tolu, 40_000n, null, "gone")).toBeNull();
  });
});
