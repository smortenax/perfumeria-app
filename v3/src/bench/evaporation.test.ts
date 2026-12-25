import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Part } from "../core/compose";
import type { Catalog, Family } from "../db/catalog";
import { texts } from "../i18n/bench";
import { blotterHoursOf, isMinimum, type BlotterHours } from "./blotter-hours";
import { evaporation, STOPS, stateAt } from "./evaporation";

/** What is left on the blotter (F5, V3-90), by states (V3-151): an orientation. */

const part = (key: string, mg: number, solvent = false): Part => ({ material: { key, name: key, solvent } as Part["material"], massUg: Ratio.of(mg * 1000) });
const known = (hours: number, atLeast = false): BlotterHours => ({ hours: Ratio.of(hours), atLeast, disputed: false });
const HOURS: Record<string, BlotterHours> = { bergamot: known(4), lavender: known(3), iris: known(48), musk: known(172, true) };
const FAMILY: Record<string, Family> = { bergamot: "citrus", iris: "floral" };
const at = (h: number) => evaporation(formula, Ratio.of(h), (k) => HOURS[k] ?? null, (k) => FAMILY[k] ?? null)!;
const formula = [part("bergamot", 200), part("lavender", 100), part("iris", 300), part("musk", 300), part("fondo", 100), part("dpg", 500, true)];
const read = (h: number) => at(h).map((g) => [g.state, g.share.toFixed(2), g.materials.map((m) => m.key).join(" ")]);

describe("what is left on the blotter (F5)", () => {
  it("just applied, all that has hours is there; what has none is apart, never taken as there", () => {
    expect(read(0)).toEqual([["there", "0.90", "iris musk bergamot lavender"], ["none", "0.10", "fondo"]]);
  });

  it("fades from half its hours to double them, then is probably gone, the first to go first", () => {
    expect(stateAt(known(48), Ratio.of(23))).toBe("there");
    expect(stateAt(known(48), Ratio.of(24))).toBe("fading");
    expect(stateAt(known(48), Ratio.of(95))).toBe("fading");
    expect(stateAt(known(48), Ratio.of(96))).toBe("gone");
    expect(read(24)).toEqual([["there", "0.30", "musk"], ["fading", "0.30", "iris"], ["gone", "0.30", "lavender bergamot"], ["none", "0.10", "fondo"]]);
  });

  it("never calls gone what its source only gives a minimum for: past it, it is not known", () => {
    expect(stateAt(known(172, true), Ratio.of(171))).toBe("there");
    expect(stateAt(known(172, true), Ratio.of(172))).toBe("unsure");
    expect(read(336)).toEqual([["unsure", "0.30", "musk"], ["gone", "0.60", "lavender bergamot iris"], ["none", "0.10", "fondo"]]);
  });

  it("every stop adds up to the whole aromatic matter, and has its words", () => {
    for (const s of STOPS) expect(Ratio.sum(evaporation(formula, s, (k) => HOURS[k] ?? null, () => null)!.map((g) => g.share)).eq(Ratio.ONE)).toBe(true);
    expect(STOPS.every((s, i) => i === 0 || STOPS[i - 1].lt(s))).toBe(true);
    expect(texts.evaporation.stops.length).toBe(STOPS.length);
  });

  it("has nothing to evaporate with nothing aromatic", () => {
    expect(evaporation([part("dpg", 1, true)], STOPS[0], () => null, () => null)).toBeNull();
  });
});

describe("hours that are a minimum (V3-151)", () => {
  it("reads it in the source's words, or in the top of the TGSC scale", () => {
    const h = Ratio.of(172);
    expect(isMinimum(h, "Fraterworks, https://x.com/a: «Lasts > 172 hours on a smelling strip», by batch 46")).toBe(true);
    expect(isMinimum(h, "Fraterworks: «Over 200 hours on a smelling strip»")).toBe(true);
    expect(isMinimum(h, "TGSC, https://x.com/a?b=>9: «Substantivity: 172 hour(s) at 100.00 %»")).toBe(false);
    expect(isMinimum(h, null)).toBe(false);
    expect(isMinimum(Ratio.of(400), "lab: hours on a smelling strip, neat material, TGSC scale")).toBe(true);
  });

  it("takes a version's hours, or those of the common material it is based on, with their dispute", () => {
    const row = (o: object) => ({ tenacityHours: null, tenacitySource: null, disputedFields: [], basedOnId: null, ...o });
    const catalog = { materials: new Map([["mine", row({ basedOnId: "common" })], ["common", row({ tenacityHours: Ratio.of(400), disputedFields: ["tenacity_hours"] })], ["bare", row({})]]) } as unknown as Catalog;
    expect(blotterHoursOf(catalog, "mine")).toMatchObject({ atLeast: true, disputed: true });
    expect(blotterHoursOf(catalog, "bare")).toBeNull();
  });
});
