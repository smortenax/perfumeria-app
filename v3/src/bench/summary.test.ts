import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Part } from "../core/compose";
import type { Family } from "../db/catalog";
import type { BlotterHours } from "./blotter-hours";
import { formulaSummary } from "./summary";

/** The formula summed up (F6, V3-89): exact shares of the aromatic matter. */

const part = (key: string, mg: number, solvent = false): Part => ({ material: { key, name: key.toUpperCase(), solvent } as Part["material"], massUg: Ratio.of(mg * 1000) });
const FAMILY: Record<string, Family> = { iris: "floral", cedar: "woody", birch: "woody", bergamot: "citrus" };
const TIER: Record<string, string> = { iris: "heart", cedar: "base", birch: "heart_base", bergamot: "top" };
const familyOf = (key: string) => FAMILY[key] ?? null;
const tierOf = (key: string) => TIER[key];
const known = (hours: number, atLeast = false, disputed = false): BlotterHours => ({ hours: Ratio.of(hours), atLeast, disputed });
const HOURS: Record<string, BlotterHours> = { bergamot: known(8), iris: known(40), cedar: known(400, true, true), birch: known(200), musk: known(300) };
const hoursOf = (key: string) => HOURS[key] ?? null;

describe("the formula summed up (F6)", () => {
  it("gives each family and note its exact share of the aromatic matter, the diluents apart", () => {
    const s = formulaSummary([part("iris", 200), part("cedar", 500), part("bergamot", 300), part("dpg", 1000, true)], familyOf, tierOf, hoursOf)!;
    expect(s.families.map((f) => [f.family, f.share.toFixed(2)])).toEqual([["woody", "0.50"], ["citrus", "0.30"], ["floral", "0.20"]]);
    expect([s.notes.top, s.notes.heart, s.notes.base].map((r) => r.toFixed(2))).toEqual(["0.30", "0.20", "0.50"]);
    expect(s.lead).toBe("base");
    expect(s.missing).toEqual([]);
  });

  it("never gives what a material does not say to another family or note: it names it, heaviest first", () => {
    const s = formulaSummary([part("iris", 300), part("mystery", 100), part("cedar", 200), part("fondo", 400), part("fondo", 0)], familyOf, tierOf, hoursOf)!;
    expect(s.coverage.family.eq(Ratio.of(1, 2))).toBe(true);
    expect(s.notes.heart.add(s.notes.base).eq(Ratio.of(1, 2))).toBe(true);
    expect(s.missing.map((m) => [m.name, m.share.toFixed(2), m.lacks])).toEqual([
      ["FONDO", "0.40", ["family", "note", "hours"]],
      ["MYSTERY", "0.10", ["family", "note", "hours"]],
    ]);
  });

  it("names no lead on less than half the matter, nor on a tie", () => {
    expect(formulaSummary([part("iris", 100), part("fondo", 900)], familyOf, tierOf, hoursOf)!.lead).toBeNull();
    expect(formulaSummary([part("iris", 100), part("cedar", 100)], familyOf, tierOf, hoursOf)!.lead).toBeNull();
  });

  it("keeps three families and says how many there are", () => {
    const s = formulaSummary([part("iris", 1), part("cedar", 2), part("bergamot", 3), part("musk", 4)], (k) => (k === "musk" ? "animal" : familyOf(k)), tierOf, hoursOf)!;
    expect(s.families.map((f) => f.family)).toEqual(["animal", "citrus", "woody"]);
    expect(s.familyCount).toBe(4);
  });

  it("says what a day does and what the hours rest on, the disputed apart", () => {
    const s = formulaSummary([part("bergamot", 300), part("iris", 200), part("cedar", 400), part("fondo", 100)], familyOf, tierOf, hoursOf)!;
    expect(s.afterADay).toEqual({ gone: ["BERGAMOT"], fading: ["IRIS"] });
    expect([s.coverage.hours, s.coverage.hoursDisputed].map((r) => r.toFixed(2))).toEqual(["0.90", "0.40"]);
    expect(s.missing.map((m) => [m.name, m.lacks])).toEqual([["FONDO", ["family", "note", "hours"]]]);
  });

  it("has nothing to sum up with nothing aromatic", () => {
    expect(formulaSummary([], familyOf, tierOf, hoursOf)).toBeNull();
    expect(formulaSummary([part("dpg", 1000, true)], familyOf, tierOf, hoursOf)).toBeNull();
  });
});
