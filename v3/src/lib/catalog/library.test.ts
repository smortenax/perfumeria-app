import { describe, expect, it } from "vitest";
import { inMyLibrary } from "./library";
import { maeseKeys, supplierShop } from "../../db/maese";

const entry = (key: string, group: "own" | "diluent" | "base") => ({ group, material: { key } }) as never;

describe("the add bar's libraries (2026-11-14)", () => {
  it("«My library» takes your versions, what you have and the diluents; not a common you do not have", () => {
    const have = new Set(["had"]);
    expect(inMyLibrary(entry("v", "own"), have)).toBe(true);
    expect(inMyLibrary(entry("had", "base"), have)).toBe(true);
    expect(inMyLibrary(entry("dpg", "diluent"), have)).toBe(true);
    expect(inMyLibrary(entry("other", "base"), have)).toBe(false);
    expect(inMyLibrary(entry("other", "base"), undefined)).toBe(false);
  });

  it("shortens supplier details only on your versions", () => {
    const own = { ownerId: "me", house: null };
    expect(supplierShop({ ...own, supplier: "Harrison Joseph (UK)" })).toBe("Harrison Joseph");
    expect(supplierShop({ ...own, supplier: "Olfatorium · Madrid" })).toBe("Olfatorium");
    expect(supplierShop({ ownerId: null, house: null, supplier: "Perfumiarz" })).toBeUndefined();
  });

  it("ignores catalogue citations on commons and marks user materials only by supplier or house", () => {
    const m = (id: string, extra: object = {}) => ({ id, ownerId: null, house: null, basedOnId: null, sources: null, notes: null, supplier: null, ...extra });
    const keys = maeseKeys([
      m("cardamom-co2", { sources: "Name: Maese Lab, https://maeselab.com/cardamomo-co2/" }),
      m("celestolide", { notes: "Added on 2026-11-06 (batch 47), from Maese Lab's sheet" }),
      m("ambroxan", { sources: "Maese Lab" }),
      m("my-ambroxan", { ownerId: "me", basedOnId: "ambroxan", supplier: "Perfumiarz" }),
      m("common", { supplier: "Maese Lab" }),
      m("bought", { ownerId: "me", supplier: "Maese Lab" }),
      m("reduction", { ownerId: "me", house: "Maese Lab" }),
      m("note", { ownerId: "me", notes: "Compare with maese" }),
      m("citation", { ownerId: "me", sources: "Maese Lab" }),
      m("hedione", { sources: "TGSC" }),
    ]);
    expect([...keys].sort()).toEqual(["bought", "common", "reduction"]);
  });
});
