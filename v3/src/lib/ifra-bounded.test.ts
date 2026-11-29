import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { COUMARIN } from "../core/fixtures/ifra-f001";
import { checkIfra, type IfraData, type IfraSubstance } from "../core/ifra";
import type { Change, Formula, FormulaHeader } from "../core/model/formula";
import type { Material } from "../core/model/material";
import { boundedIn, boundedKindOf, kindOf, MARGIN } from "./ifra-bounded";

/** V3-114: bounded with margin (worst case up to half the ceiling) or tight (above), never within (V3-7). */

const G = 1_000_000n;
const header: FormulaHeader = { name: "prueba", intention: "", container: null, workBatchUg: null, finalBatchUg: null };
const pct = (text: string) => Ratio.fromDecimal(text).div(Ratio.of(100));
const add = (id: string, material: Material, massUg: bigint): Change => ({ kind: "add", id, material, massUg, fraction: Ratio.ONE, diluent: null });
const reading = (report: ReturnType<typeof checkIfra>) => report.readings.find((r) => r.base === report.base)!;

describe("a bounded substance, with margin or tight (V3-114)", () => {
  // A pure natural whose coumarin comes only from the literature, at most `upper` of it; coumarin's ceiling is 1,5 %.
  const natural = (upper: string): IfraData => ({
    substances: new Map([[COUMARIN.key, COUMARIN]]),
    materials: new Map([["t:natural", { status: "checked", substances: [{ key: COUMARIN.key, fraction: null, upper: pct(upper) }], conditions: [] }]]),
  });
  const material: Material = { key: "t:natural", kind: "base", name: "Natural" };
  const formula: Formula = { header, history: [add("n", material, 1n * G)] };
  const kindAt = (upper: string) => {
    const report = checkIfra(formula, natural(upper));
    expect(report.checks[0].verdict).toBe("bounded");
    return boundedKindOf(report, reading(report));
  };

  it("half the ceiling is still with margin: «hasta el 50 %»", () => {
    expect(kindAt("0,5")).toBe("margin"); // a third of 1,5 %
    expect(kindAt("0,75")).toBe("margin"); // exactly half
  });

  it("past half the ceiling it is tight, and still bounded, not unknown", () => {
    expect(kindAt("0,76")).toBe("tight");
    expect(kindAt("1,5")).toBe("tight"); // right at the ceiling
  });

  it("says how much of the ceiling the worst case uses", () => {
    const report = checkIfra(formula, natural("1"));
    const [only] = boundedIn(report, reading(report));
    expect(only.key).toBe(COUMARIN.key);
    expect(only.used?.eq(Ratio.of(2n, 3n))).toBe(true);
  });

  it("nothing bounded gives no kind: within and unknown are not bounded", () => {
    const within: IfraData = {
      substances: new Map([[COUMARIN.key, COUMARIN]]),
      materials: new Map([["t:natural", { status: "checked", substances: [{ key: COUMARIN.key, fraction: pct("1") }], conditions: [] }]]),
    };
    const report = checkIfra(formula, within);
    expect(report.checks[0].verdict).toBe("within");
    expect(boundedKindOf(report, reading(report))).toBeNull();
    const over = checkIfra(formula, natural("2"));
    expect(over.checks[0].verdict).toBe("unknown");
    expect(boundedKindOf(over, reading(over))).toBeNull();
  });
});

describe("a bounded group summed against its ceilings (V3-114)", () => {
  const oilA: Material = { key: "t:oil-a", kind: "base", name: "Aceite A" };
  const oilB: Material = { key: "t:oil-b", kind: "base", name: "Aceite B" };
  const neutral: Material = { key: "t:neutro", kind: "base", name: "Neutro" };
  const data = (upperB: string): IfraData => ({
    substances: new Map<string, IfraSubstance>([
      ["s:a", { key: "s:a", name: "A", limit: pct("2"), amendment: "51", combined: "foto" }],
      ["s:b", { key: "s:b", name: "B", limit: pct("0,4"), amendment: "51", combined: "foto" }],
    ]),
    materials: new Map([
      [oilA.key, { status: "checked", substances: [{ key: "s:a", fraction: Ratio.ONE }], conditions: [] }],
      [oilB.key, { status: "checked", substances: [{ key: "s:b", fraction: null, upper: pct(upperB) }], conditions: [] }],
      [neutral.key, { status: "checked", substances: [], conditions: [] }],
    ]),
  });
  // 1 g: 0,2 % of A (10 % of its ceiling) and 10 % of oil B, whose B is at most `upperB`.
  const bottle: Formula = { header, history: [add("a", oilA, 2_000n), add("b", oilB, 100_000n), add("n", neutral, 898_000n)] };
  const groupOf = (upperB: string) => {
    const report = checkIfra(bottle, data(upperB));
    return boundedIn(report, reading(report)).find((b) => b.key === "foto");
  };

  it("adds the shares of its members: 10 % + 25 % is with margin", () => {
    const g = groupOf("1"); // B at most 0,1 % of the bottle: 25 % of 0,4 %
    expect(g?.used?.eq(pct("35"))).toBe(true);
    expect(g?.kind).toBe("margin");
  });

  it("10 % + 75 % is tight", () => {
    const g = groupOf("3");
    expect(g?.used?.eq(pct("85"))).toBe(true);
    expect(g?.kind).toBe("tight");
  });
});

describe("the threshold (V3-114)", () => {
  it("is half the ceiling, and what cannot be measured is tight", () => {
    expect(MARGIN.eq(Ratio.of(1n, 2n))).toBe(true);
    expect(kindOf(Ratio.of(1n, 2n))).toBe("margin");
    expect(kindOf(pct("50,001"))).toBe("tight");
    expect(kindOf(null)).toBe("tight");
  });
});
