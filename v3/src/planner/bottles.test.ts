import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import { bottleOptions, bottleSaid } from "./bottles";

const bottle = (id: string, fraction: Ratio, madeOn: string, label: string | null = null) => ({
  id, fraction, solvent: null, madeOn, description: null, label, materialMassUg: null, sourceDilutionId: null, archivedAt: null,
  diluents: [{ id: `${id}-d`, diluentId: "dpg", massUg: null, fraction: Ratio.ONE.sub(fraction) }],
});
const catalog = {
  materials: new Map([
    ["tolu", { id: "tolu", name: "Tolu balsam", purity: null }],
    ["musc", { id: "musc", name: "Muscenone", purity: null }],
    ["dpg", { id: "dpg", name: "DPG (dipropylene glycol)", purity: null }],
  ]),
  dilutions: new Map([["tolu", [bottle("b10", Ratio.of(99, 1000), "2026-11-01"), bottle("b1", Ratio.of(1, 100), "2026-11-02")]],
    ["musc", [bottle("f5", Ratio.of(5, 100), "2026-10-01", "De fábrica, al 5 %"), bottle("m1", Ratio.of(1, 100), "2026-11-03")]],
  ]),
} as unknown as Catalog;

describe("the bottles of a plan line", () => {
  it("lists the material as you have it, then your bottles", () => {
    expect(bottleOptions(catalog, "tolu").map((o) => o.id)).toEqual([null, "b1", "b10"]);
  });
  it("finds the bottle said aloud: the closest strength, never one twice away", () => {
    expect(bottleSaid(catalog, "tolu", { kind: "percent", fraction: Ratio.of(1, 10) })).toBe("b10");
    expect(bottleSaid(catalog, "tolu", { kind: "percent", fraction: Ratio.of(1, 100) })).toBe("b1");
    expect(bottleSaid(catalog, "tolu", { kind: "percent", fraction: Ratio.of(1, 4) })).toBeUndefined();
    expect(bottleSaid(catalog, "tolu", { kind: "asHad" })).toBeNull();
    expect(bottleSaid(catalog, "tolu", { kind: "factory" })).toBeNull();
  });
  it("takes «de fábrica» as the bottle it came in, at its strength", () => {
    expect(bottleOptions(catalog, "musc").map((o) => o.id)).toEqual(["f5", "m1", null]);
    expect(bottleSaid(catalog, "musc", { kind: "factory" })).toBe("f5");
    expect(bottleSaid(catalog, "musc", { kind: "asHad" })).toBe("f5");
    expect(bottleSaid(catalog, "musc", { kind: "percent", fraction: Ratio.of(5, 100) })).toBe("f5");
    expect(bottleSaid(catalog, "musc", { kind: "percent", fraction: Ratio.of(1, 100) })).toBe("m1");
  });
});
