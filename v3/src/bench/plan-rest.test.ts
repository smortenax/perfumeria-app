import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { compose } from "../core/compose";
import { checkIfra, type IfraData } from "../core/ifra";
import type { Formula } from "../core/model/formula";
import type { Material } from "../core/model/material";
import { drawn } from "../format/numbers";
import type { BottleChoice } from "./bottles";
import { withPlanRest, type RestStep } from "./plan-rest";
import { dropOf, rangeOf, rulerOf } from "./ruler";
import { bandOf, boundsOf, previewPour } from "./usage-bar";
import { DILUENTS } from "../core/model/material";

// The user's own plan (2026-12-23): three absolutes, 101 mg at 50 %, 250 mg at 10 % and 51 mg at 50 %, nothing weighed.
const dec = (x: string) => Ratio.fromDecimal(x);
const mat = (key: string): Material => ({ key, kind: "base", name: key });
const [bran, hay, immortelle] = [mat("bran"), mat("hay"), mat("immortelle")];
const materials = new Map([bran, hay, immortelle].map((m) => [m.key, m]));
const bottle = (id: string, fraction: string): BottleChoice => ({ id, label: id, fraction: dec(fraction), diluents: [{ id: "alcohol", share: Ratio.ONE.sub(dec(fraction)) }], factory: false });
const bottles: Record<string, BottleChoice[]> = { bran: [bottle("bran50", "0.5")], hay: [bottle("hay10", "0.1")], immortelle: [bottle("imm50", "0.5")] };
const step = (materialId: string, dilutionId: string, mg: number): RestStep => ({ materialId, dilutionId, massUg: Ratio.of(mg * 1000) });
const plan = [step("bran", "bran50", 101), step("hay", "hay10", 250), step("immortelle", "imm50", 51)];
const empty: Formula = { header: { name: "beer", intention: "", container: null, workBatchUg: null, finalBatchUg: null }, history: [] };
const whole = (rest: readonly RestStep[], inHand = "bran", formula = empty) => withPlanRest(formula, rest, inHand, (id) => materials.get(id), (id) => bottles[id] ?? []);
const data: IfraData = { substances: new Map(), materials: new Map([...materials.keys()].map((k) => [k, { status: "checked" as const, substances: [], conditions: [] }])) };

describe("the bar with a plan and the bottle empty (V3-144)", () => {
  it("counts the other steps as poured, by their pure matter, and not the one in hand", () => {
    const made = compose(whole(plan)!);
    expect(drawn(made.aromaticUg, 3)).toBe(50_500); // 25 mg of hay and 25.5 mg of immortelle
    expect(made.parts.some((p) => p.material.key === "bran")).toBe(false);
  });
  it("so each point has its mg from the first pour: 0.1–1 % of the bran at 50 %", () => {
    const formula = whole(plan)!;
    const pour = { material: bran, massUg: 0n, fraction: dec("0.5"), diluent: DILUENTS.alcohol };
    const composition = compose(formula);
    const draft = previewPour(formula, data, checkIfra(formula, data), pour);
    const band = bandOf({ min: dec("0.001"), max: dec("0.01"), consensus: "consenso", sources: "test" });
    const ruler = rulerOf({ material: bran, composition, band, bounds: boundsOf(band, null, null, draft.limit), draft, drop: dropOf(pour, null) })!;
    const mg = (kind: string) => { const p = ruler.points.find((x) => x.kind === kind)!.pour; return "ug" in p ? drawn(p.ug, 1) / 1000 : null; };
    expect([mg("usualFrom"), mg("usualTo")]).toEqual([0.1011, 1.0202]);
    expect(ruler.ticks.length).toBeGreaterThan(0);
    expect(rangeOf(ruler, composition, bran, draft).max.kind).toBe("none");
  });
  it("adds to what is already in the bottle, without touching the formula", () => {
    const started: Formula = { ...empty, history: [{ kind: "add", id: "a", material: hay, massUg: 250_000n, fraction: dec("0.1"), diluent: DILUENTS.alcohol }] };
    const made = compose(whole([plan[0], plan[2]], "bran", started)!);
    expect(drawn(made.aromaticUg, 3)).toBe(50_500);
    expect(started.history.length).toBe(1);
  });
  it("is nothing when only the one in hand is left, or when a step cannot be known", () => {
    expect(whole([plan[0]])).toBeNull();
    expect(whole([])).toBeNull();
    expect(whole([plan[0], { ...plan[1], massUg: null }])).toBeNull();
    expect(whole([plan[0], { ...plan[1], dilutionId: "gone" }])).toBeNull();
    expect(whole([plan[0], step("unknown", "x", 5)])).toBeNull();
  });
  it("a scaled plan has parts of a microgram: whole ones are counted", () => {
    expect(whole([plan[0], { ...plan[1], massUg: Ratio.of(1000, 3) }])!.history[0]).toMatchObject({ massUg: 333n });
  });
});
