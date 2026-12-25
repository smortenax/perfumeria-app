import { describe, expect, it } from "vitest";
import { spokenBottle, spokenMass } from "./spoken";
import { spokenLine } from "./spoken-line";

const parts = (line: string) => {
  const l = spokenLine(line);
  return [l.material, l.bottle, l.mass];
};

describe("a whole weighing dictated with the keyboard's microphone (2026-12-25)", () => {
  it("material, bottle and weight, in digits", () => {
    expect(parts("Linalool al 10 %, 120 mg")).toEqual(["linalool", "al 10 %", "120 mg"]);
    expect(parts("Linalool 10% 120mg")).toEqual(["linalool", "10 %", "120mg"]);
    expect(parts("Iso E Super al 10 0,12 g")).toEqual(["iso e super", "al 10", "0,12 g"]);
  });
  it("in words: two numbers in a row are not added up", () => {
    expect(parts("Linalool al diez por ciento ciento veinte miligramos")).toEqual(["linalool", "al diez por ciento", "ciento veinte miligramos"]);
    expect(parts("linalool al diez ciento veinte miligramos")).toEqual(["linalool", "al diez", "ciento veinte miligramos"]);
    expect(parts("linalool al veinte treinta y cinco miligramos")).toEqual(["linalool", "al veinte", "treinta y cinco miligramos"]);
    expect(parts("bergamota al cero coma cinco por ciento mil doscientos miligramos")).toEqual(["bergamota", "al cero coma cinco por ciento", "mil doscientos miligramos"]);
    expect(parts("vetiver cero coma cero cuatro dos gramos")).toEqual(["vetiver", null, "cero coma cero cuatro dos gramos"]);
  });
  it("as you have it, or from the factory", () => {
    expect(parts("Vetiver puro 35 mg")).toEqual(["vetiver", "puro", "35 mg"]);
    expect(parts("Datilat de fábrica ocho miligramos")).toEqual(["datilat", "de fabrica", "ocho miligramos"]);
  });
  it("a figure with neither unit nor percent belongs to the name", () => {
    expect(parts("Habanolide 100")).toEqual(["habanolide 100", null, null]);
    expect(parts("Habanolide 100 20 mg")).toEqual(["habanolide 100", null, "20 mg"]);
    expect(parts("Aldehyde C-12 al 1 % 5 mg")).toEqual(["aldehyde c-12", "al 1 %", "5 mg"]);
  });
  it("a part alone", () => {
    expect(parts("linalool")).toEqual(["linalool", null, null]);
    expect(parts("al 10 %")).toEqual([null, "al 10 %", null]);
    expect(parts("120 mg")).toEqual([null, null, "120 mg"]);
    expect(parts("miligramos")).toEqual(["miligramos", null, null]);
    expect(parts("")).toEqual([null, null, null]);
  });
  it("its parts are read as when they are said alone", () => {
    const l = spokenLine("linalool al diez por ciento ciento veinte miligramos");
    expect(spokenMass(l.mass!, "g")).toBe(120_000n);
    expect(spokenBottle(l.bottle!)).toMatchObject({ kind: "percent" });
  });
});
