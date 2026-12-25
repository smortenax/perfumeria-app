import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { spokenBottleChoice, spokenForm, spokenIndex, isSurePick, namedChip, spokenBottle, spokenCommand, spokenMass, spokenNumber, spokenWords } from "./spoken";

describe("a mass said aloud (2026-12-10: «sí que simplemente digo los miligramos»)", () => {
  it("reads digits, as the recognizer writes them", () => {
    expect(spokenMass("120", "mg")).toBe(120_000n);
    expect(spokenMass("120 mg", "g")).toBe(120_000n);
    expect(spokenMass("120mg", "g")).toBe(120_000n);
    expect(spokenMass("0,12 gramos", "mg")).toBe(120_000n);
    expect(spokenMass("1.234", "mg")).toBe(1_234_000n);
    expect(spokenMass("2.5", "mg")).toBe(2_500n);
    expect(spokenMass("0.120 g", "mg")).toBe(120_000n);
  });
  it("reads words", () => {
    expect(spokenMass("ciento veinte", "mg")).toBe(120_000n);
    expect(spokenMass("ciento veinte miligramos", "g")).toBe(120_000n);
    expect(spokenMass("mil doscientos cuarenta y dos", "mg")).toBe(1_242_000n);
    expect(spokenMass("cero coma ciento veinte gramos", "mg")).toBe(120_000n);
    expect(spokenMass("cero coma cero cuatro dos gramos", "mg")).toBe(42_000n);
    expect(spokenMass("treinta y cinco coma cinco", "mg")).toBe(35_500n);
    expect(spokenMass("veintidós", "mg")).toBe(22_000n);
  });
  it("what is not a mass is nothing, never 0", () => {
    expect(spokenMass("", "mg")).toBeNull();
    expect(spokenMass("cero", "mg")).toBeNull();
    expect(spokenMass("bergamota", "mg")).toBeNull();
    expect(spokenMass("ciento perro", "mg")).toBeNull();
    // Finer than a microgram: the scale cannot show it.
    expect(spokenMass("0,0001", "mg")).toBeNull();
  });
});

describe("a number", () => {
  it("keeps the zeros after the comma", () => {
    expect(spokenNumber(spokenWords("cero coma cero cero cinco"))).toBe("0.005");
    expect(spokenNumber(spokenWords("coma cinco"))).toBe("0.5");
  });
});

describe("a bottle said aloud", () => {
  it("as you have it, the factory one, or a strength", () => {
    expect(spokenBottle("puro")).toEqual({ kind: "asHad" });
    expect(spokenBottle("Tal cual")).toEqual({ kind: "asHad" });
    expect(spokenBottle("el de fábrica")).toEqual({ kind: "factory" });
    expect(spokenBottle("al diez")).toEqual({ kind: "percent", fraction: Ratio.of(1, 10) });
    expect(spokenBottle("al 10%")).toEqual({ kind: "percent", fraction: Ratio.of(1, 10) });
    expect(spokenBottle("diez por ciento")).toEqual({ kind: "percent", fraction: Ratio.of(1, 10) });
    expect(spokenBottle("al cero coma uno")).toEqual({ kind: "percent", fraction: Ratio.of(1, 1000) });
    expect(spokenBottle("al uno coma cinco por ciento")).toEqual({ kind: "percent", fraction: Ratio.of(3, 200) });
  });
  it("says none when it is not a bottle", () => {
    expect(spokenBottle("bergamota")).toBeNull();
    expect(spokenBottle("al doscientos")).toBeNull();
  });
});

describe("commands", () => {
  it("are whole phrases only", () => {
    expect(spokenCommand("Siguiente")).toBe("next");
    expect(spokenCommand("corrige frasco")).toBe("bottle");
    expect(spokenCommand("para")).toBe("stop");
    expect(spokenCommand("siguiente bergamota")).toBeNull();
  });
});

describe("a dictated name is taken only when it is sure", () => {
  const r = (...names: string[]) => ({ folded: names });
  it("one result, or the first named exactly that", () => {
    expect(isSurePick([r("acetilpirazine")], "acetilpiracina")).toBe(true);
    expect(isSurePick([r("bergamot"), r("bergamotfcf")], "Bergamot")).toBe(true);
  });
  it("not when two are named that, or none is", () => {
    expect(isSurePick([r("iso e super"), r("isoesuper")], "isoesuper")).toBe(false);
    expect(isSurePick([r("bergamotfcf"), r("bergamotitaly")], "bergamota")).toBe(false);
    expect(isSurePick([], "x")).toBe(false);
  });
});

describe("options said by their number", () => {
  it("reads «el tres», «segunda», a digit", () => {
    expect(spokenIndex("el tres", 4)).toBe(3);
    expect(spokenIndex("La dos", 4)).toBe(2);
    expect(spokenIndex("segunda", 4)).toBe(2);
    expect(spokenIndex("número 1", 4)).toBe(1);
    expect(spokenIndex("uno", 4)).toBe(1);
    expect(spokenIndex("cinco", 4)).toBeNull();
    expect(spokenIndex("bergamota", 4)).toBeNull();
  });
  it("a bottle: «el tres» is the third, «al tres» is 3 %", () => {
    expect(spokenBottleChoice("el tres", 4)).toEqual({ index: 3 });
    expect(spokenBottleChoice("tres", 4)).toEqual({ index: 3 });
    expect(spokenBottleChoice("al tres", 4)).toEqual({ kind: "percent", fraction: Ratio.of(3, 100) });
    expect(spokenBottleChoice("al diez", 4)).toEqual({ kind: "percent", fraction: Ratio.of(1, 10) });
    expect(spokenBottleChoice("puro", 4)).toEqual({ kind: "asHad" });
  });
});

describe("how a name sounds in Spanish, for the recognizer", () => {
  it("turns the English spelling into a Spanish one", () => {
    expect(spokenForm("2-Acetylpyrazine")).toBe("acetilpirazina");
    expect(spokenForm("Tolu balsam")).toBe("tolu balsam");
    expect(spokenForm("DPG (dipropylene glycol)")).toBe("dpg");
    expect(spokenForm("Iso E Super")).toBe("iso e super");
  });
});

describe("a second word picks among the chips (2026-12-11: «si digo laudo, que tiene que esperar a que diga … de Marruecos»)", () => {
  const labdanum = ["rockrose labdanum laudano de jara maese lab", "rockrose labdanum laudano de jara harrison joseph marruecos"];
  it("waits while the words fit both", () => expect(namedChip(labdanum, "laudano")).toBeNull());
  it("takes the one the second word names", () => {
    expect(namedChip(labdanum, "laudano marruecos")).toBe(1);
    expect(namedChip(labdanum, "laudano maese")).toBe(0);
  });
  it("nothing said, nothing taken", () => expect(namedChip(labdanum, " ")).toBeNull());
});
