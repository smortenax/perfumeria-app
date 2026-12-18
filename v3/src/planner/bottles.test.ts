import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import { bottleOptions, bottleSaid, startOf } from "./bottles";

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
  it("lists the material as you have it, then your bottles from strongest to weakest", () => {
    // Was newest first; the user, 2026-12-10, approved a fixed order so each box stays in its place.
    expect(bottleOptions(catalog, "tolu").map((o) => o.id)).toEqual([null, "b10", "b1"]);
    expect(bottleOptions(catalog, "tolu").map((o) => o.pill)).toEqual(["neat", "10 %", "1 %"]);
  });
  it("finds the bottle said aloud: the closest strength, never one twice away", () => {
    expect(bottleSaid(catalog, "tolu", { kind: "percent", fraction: Ratio.of(1, 10) })).toBe("b10");
    expect(bottleSaid(catalog, "tolu", { kind: "percent", fraction: Ratio.of(1, 100) })).toBe("b1");
    expect(bottleSaid(catalog, "tolu", { kind: "percent", fraction: Ratio.of(1, 4) })).toBeUndefined();
    expect(bottleSaid(catalog, "tolu", { kind: "asHad" })).toBeNull();
    expect(bottleSaid(catalog, "tolu", { kind: "factory" })).toBeNull();
  });
  it("starts from the bottle you weighed last, while you still have it", () => {
    expect(startOf(catalog, "tolu", "b1")).toBe("b1");
    expect(startOf(catalog, "tolu", "gone")).toBeNull();
    expect(startOf(catalog, "musc")).toBe("f5");
    expect(bottleOptions(catalog, "musc", "m1").map((o) => [o.pill, o.factory, o.last])).toEqual([["5 %", true, false], ["1 %", false, true]]);
  });
  it("takes «de fábrica» as the bottle it came in, at its strength", () => {
    expect(bottleOptions(catalog, "musc").map((o) => o.id)).toEqual(["f5", "m1"]);
    // It came at 5 %: no «100 % neat» box (2026-12-11: «no lo tengo neat, lo tengo al 10% en DPG»).
    expect(bottleSaid(catalog, "musc", { kind: "factory" })).toBe("f5");
    expect(bottleSaid(catalog, "musc", { kind: "asHad" })).toBe("f5");
    expect(bottleSaid(catalog, "musc", { kind: "percent", fraction: Ratio.of(5, 100) })).toBe("f5");
    expect(bottleSaid(catalog, "musc", { kind: "percent", fraction: Ratio.of(1, 100) })).toBe("m1");
  });
});
