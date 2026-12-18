import { describe, expect, it } from "vitest";
import { lastBottlesOf } from "./last-bottles";

describe("the bottle you weighed last", () => {
  it("keeps the newest per material", () => {
    const last = lastBottlesOf([
      { material_id: "tolu", dilution_id: "b1" },
      { material_id: "geo", dilution_id: "g01" },
      { material_id: "tolu", dilution_id: "b10" },
    ]);
    expect([...last]).toEqual([["tolu", "b1"], ["geo", "g01"]]);
  });
});
