import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { aromaticShareOf } from "./aromatic-share";
import type { Catalog, CatalogMaterial, Dilution } from "./catalog";

/** V3-129: which materials count only a share of themselves as aromatic matter. */
const m = (id: string, extra: Partial<CatalogMaterial> = {}) => ({ id, name: id, kind: "natural", ownerId: null, solvent: false, form: null, basedOnId: null, ...extra }) as unknown as CatalogMaterial;
const catalogOf = (materials: CatalogMaterial[], dilutions: Array<[string, Dilution[]]> = []) =>
  ({ materials: new Map(materials.map((x) => [x.id, x])), dilutions: new Map(dilutions) }) as unknown as Catalog;
const factory: Dilution = {
  id: "f", fraction: Ratio.fromDecimal("0.1"), solvent: null, madeOn: "2026-11-01", description: null, label: "de fábrica, al 10 %", materialMassUg: null, sourceDilutionId: null, archivedAt: null,
  diluents: [{ id: "f-d", diluentId: "eth", massUg: null, fraction: Ratio.fromDecimal("0.9") }],
};

describe("the aromatic share of a material (V3-129)", () => {
  it("a tincture is estimated at 10 %, between 3 and 20 %; a reduction is Maese's 50 %", () => {
    const tincture = m("ambrette", { form: "tincture" });
    const reduction = m("vanilla-red", { form: "reduction" });
    const c = catalogOf([tincture, reduction]);
    const t = aromaticShareOf(c, tincture)!;
    expect([t.typical.toString(), t.low.toString(), t.high.toString()]).toEqual(["1/10", "3/100", "1/5"]);
    expect(aromaticShareOf(c, reduction)!.typical.toString()).toBe("1/2");
  });

  it("your version inherits the form of the common it is based on", () => {
    const common = m("cardamom", { form: "tincture" });
    const yours = m("my-cardamom", { ownerId: "me", basedOnId: "cardamom" });
    expect(aromaticShareOf(catalogOf([common, yours]), yours)?.typical.toString()).toBe("1/10");
  });

  it("an oil, a diluent, or a tincture kept with its factory bottle count whole: the bottle already carries its alcohol", () => {
    const oil = m("oil", { form: "essential oil" });
    const alcohol = m("eth", { solvent: true, form: "tincture" });
    const amber = m("amber", { form: "tincture" });
    const c = catalogOf([oil, alcohol, amber], [["amber", [factory]]]);
    expect([aromaticShareOf(c, oil), aromaticShareOf(c, alcohol), aromaticShareOf(c, amber)]).toEqual([undefined, undefined, undefined]);
  });
});

describe("what came diluted carries its factory bottle (V3-129)", () => {
  it("with its diluents as the engine's materials", async () => {
    const { aromaticShareField } = await import("./aromatic-share");
    const cocoa = m("cocoa", { form: "absolute" });
    const eth = m("eth", { solvent: true });
    const c = catalogOf([cocoa, eth], [["cocoa", [factory]]]);
    const field = aromaticShareField(c, cocoa, (x) => ({ key: x.id, kind: "base", name: x.name, ...(x.solvent ? { solvent: true } : {}) }));
    expect(field.asHad?.fraction.toString()).toBe("1/10");
    expect(field.asHad?.diluents.map((d) => [d.material.key, d.material.solvent, d.fraction.toString()])).toEqual([["eth", true, "9/10"]]);
    expect(aromaticShareField(c, m("oil"), () => ({ key: "", kind: "base", name: "" }))).toEqual({});
  });
});
