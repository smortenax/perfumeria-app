import { describe, expect, it } from "vitest";
import { Ratio } from "./arith/ratio";
import { compose, vectorOf } from "./compose";
import type { Change, Formula, FormulaHeader } from "./model/formula";
import { DILUENTS, type Material } from "./model/material";
import { canonicalVector, makeVector } from "./model/vector";

const G = 1_000_000n; // micrograms in a gram
const MG = 1_000n; // micrograms in a milligram

const base = (key: string): Material => ({ key: `cas:${key}`, kind: "base", name: key });
const A = base("A");
const B = base("B");
const C = base("C");
const D = base("D");
const ALCOHOL = DILUENTS.alcohol;

const header: FormulaHeader = { name: "prueba", intention: "", container: null, workBatchUg: null, finalBatchUg: null };

let seq = 0;
const add = (material: Material, massUg: bigint, percent = "100", diluent: Material | null = null): Change => ({
  kind: "add",
  id: `c${++seq}`,
  material,
  massUg,
  fraction: Ratio.fromDecimal(percent).div(Ratio.of(100)),
  diluent,
});
const formula = (...history: Change[]): Formula => ({ header, history });
const asMaterial = (name: string, f: Formula): Material => {
  const vector = vectorOf(f);
  return { key: vector.id, kind: "formula", name, vector };
};
const massOf = (f: Formula, material: Material) =>
  compose(f).parts.find((p) => p.material.key === material.key)?.massUg ?? Ratio.ZERO;

describe("compose: the composition comes from the history", () => {
  it("T1: absolute and relative concentrations and strength", () => {
    // A 10 g pure, B 20 g at 10 % in alcohol, alcohol 70 g.
    const f = formula(add(A, 10n * G), add(B, 20n * G, "10", ALCOHOL), add(ALCOHOL, 70n * G));
    const c = compose(f);
    expect(c.totalUg.eq(Ratio.of(100n * G))).toBe(true);
    expect(c.aromaticUg.eq(Ratio.of(12n * G))).toBe(true);
    expect(massOf(f, ALCOHOL).eq(Ratio.of(88n * G))).toBe(true);
    expect(massOf(f, A).div(c.totalUg).toString()).toBe("1/10");
    expect(massOf(f, B).div(c.totalUg).toString()).toBe("1/50");
    expect(massOf(f, A).div(c.aromaticUg).toFixed(5)).toBe("0.83333");
    expect(c.aromaticUg.div(c.totalUg).toString()).toBe("3/25");
  });

  it("T6: a formula used as a material is flat and exact, even when it holds another", () => {
    const y = formula(add(B, 250n * MG), add(C, 750n * MG));
    const x = formula(add(A, 500n * MG), add(asMaterial("Y", y), 500n * MG));
    const xm = asMaterial("X", x);
    expect(xm.vector?.components.map((c) => `${c.material.name} ${c.proportion}`)).toEqual(["A 1/2", "B 1/8", "C 3/8"]);
    const f = formula(add(xm, 30n * G));
    expect(massOf(f, A).eq(Ratio.of(15n * G))).toBe(true);
    expect(massOf(f, B).eq(Ratio.of(3_750_000n))).toBe(true);
    expect(massOf(f, C).eq(Ratio.of(11_250_000n))).toBe(true);
    expect(compose(f).totalUg.eq(Ratio.of(30n * G))).toBe(true);
  });

  it("T7: a substance that arrives by two ways is added up", () => {
    const z = formula(add(A, 3n * G), add(D, 1n * G));
    const f = formula(add(A, 5n * G), add(asMaterial("Z", z), 4n * G));
    expect(massOf(f, A).eq(Ratio.of(8n * G))).toBe(true);
    expect(compose(f).parts.filter((p) => p.material.key === A.key)).toHaveLength(1);
  });

  it("edits freely: a new mass, a removed line", () => {
    const first = add(A, 10n * G);
    const second = add(B, 5n * G);
    const f = formula(
      first,
      second,
      { kind: "set-mass", id: "e1", target: first.id, massUg: 2n * G },
      { kind: "remove", id: "e2", target: second.id },
    );
    const c = compose(f);
    expect(c.lines.map((l) => l.material.name)).toEqual(["A"]);
    expect(c.totalUg.eq(Ratio.of(2n * G))).toBe(true);
  });

  it("each change is a frame: the composition can be read at any point", () => {
    const f = formula(add(A, 1n * G), { kind: "note", id: "n1", text: "evaluar" }, add(B, 1n * G));
    expect(compose(f, 1).lines).toHaveLength(1);
    expect(compose(f, 2).lines).toHaveLength(1);
    expect(compose(f).lines).toHaveLength(2);
  });

  it("reweighing scales everything to what is really left (§3.5)", () => {
    // A 10 g recipe in a vial of 20 g tare, of which 2 g were used elsewhere.
    const withTare: Formula = {
      header: { ...header, container: { capacityMl: null, tareUg: 20n * G } },
      history: [add(A, 5n * G), add(B, 5n * G), { kind: "reweigh", id: "r1", grossUg: 28n * G, tareUg: 20n * G }, add(C, 1n * G)],
    };
    const c = compose(withTare);
    expect(massOf(withTare, A).eq(Ratio.of(4n * G))).toBe(true);
    // Adding 1 g over the 8 g really left gives 1/9, not the 1/11 of the recipe.
    expect(massOf(withTare, C).div(c.totalUg).toString()).toBe("1/9");
  });

  it("refuses a gross weight that is not above its tare, and a diluted line without its diluent", () => {
    expect(() => compose(formula(add(A, G), { kind: "reweigh", id: "r", grossUg: 5n * G, tareUg: 5n * G }))).toThrow(/tare/);
    expect(() => compose(formula(add(A, G, "10")))).toThrow(/diluent/);
  });

  it("a reweighing keeps the tare it was weighed with, even when the formula moves to a new vial (§3.2)", () => {
    const weighed: Formula = {
      header: { ...header, container: { capacityMl: null, tareUg: 20n * G } },
      history: [add(A, 10n * G), { kind: "reweigh", id: "r1", grossUg: 28n * G, tareUg: 20n * G }],
    };
    const moved: Formula = { ...weighed, header: { ...weighed.header, container: { capacityMl: null, tareUg: 35n * G } } };
    expect(compose(weighed).totalUg.eq(Ratio.of(8n * G))).toBe(true);
    expect(compose(moved).totalUg.eq(Ratio.of(8n * G))).toBe(true);
  });

  it("the vector ID depends on the composition only: same parts, same ID; any edit, a new one", () => {
    const one = makeVector([
      { material: A, amount: Ratio.of(1) },
      { material: B, amount: Ratio.of(3) },
    ]);
    const same = makeVector([
      { material: B, amount: Ratio.of(30) },
      { material: A, amount: Ratio.of(10) },
    ]);
    const edited = makeVector([
      { material: B, amount: Ratio.of(31) },
      { material: A, amount: Ratio.of(10) },
    ]);
    expect(same.id).toBe(one.id);
    expect(edited.id).not.toBe(one.id);
    expect(canonicalVector(one.components)).toBe("vector/1\ncas:A\t1/4\ncas:B\t3/4");
    expect(one.id).toMatch(/^vec:[0-9a-f]{64}$/);
  });
});

describe("compose: a pour in a mixture of two diluents (2026-10-08)", () => {
  const DPG = DILUENTS.dpg;
  type Add = Extract<Change, { kind: "add" }>;
  const pour = (...args: Parameters<typeof add>): Add => add(...args) as Add;
  // A at 10 % in DPG 30 % + alcohol 60 %: the second diluent carries its share of what was poured.
  const mixed = (material: Material, massUg: bigint, percent: string, second: Material, secondPercent: string): Change => ({
    ...pour(material, massUg, percent, DPG),
    secondDiluent: { material: second, fraction: Ratio.fromDecimal(secondPercent).div(Ratio.of(100)) },
  });

  it("splits what is not pure matter between the two diluents, exactly", () => {
    const f = formula(mixed(A, 1n * G, "10", ALCOHOL, "60"));
    const c = compose(f);
    expect(massOf(f, A).eq(Ratio.of(100n * MG))).toBe(true);
    expect(massOf(f, DPG).eq(Ratio.of(300n * MG))).toBe(true);
    expect(massOf(f, ALCOHOL).eq(Ratio.of(600n * MG))).toBe(true);
    expect(c.totalUg.eq(Ratio.of(1n * G))).toBe(true);
    // Only A is aromatic matter: both diluents are solvents.
    expect(c.aromaticUg.eq(Ratio.of(100n * MG))).toBe(true);
    expect(c.lines[0].secondDiluent?.material.key).toBe(ALCOHOL.key);
  });

  it("adds each diluent to the same diluent poured by other lines, and keeps the split through a reweighing", () => {
    const f = formula(mixed(A, 1n * G, "10", ALCOHOL, "60"), add(B, 1n * G, "50", ALCOHOL), { kind: "reweigh", id: "r", grossUg: G, tareUg: 0n });
    // Before: alcohol 600 mg + 500 mg; then everything at half.
    expect(massOf(f, ALCOHOL).eq(Ratio.of(550n * MG))).toBe(true);
    expect(massOf(f, DPG).eq(Ratio.of(150n * MG))).toBe(true);
    expect(massOf(f, A).eq(Ratio.of(50n * MG))).toBe(true);
    expect(compose(f).parts.filter((p) => p.material.key === ALCOHOL.key)).toHaveLength(1);
  });

  it("a third of a mixture stays exact: no rounding in the split", () => {
    // 1 % of A, 33 % DPG, 66 % alcohol in 3 mg.
    const f = formula(mixed(A, 3n * MG, "1", ALCOHOL, "66"));
    expect(massOf(f, A).toString()).toBe("30");
    expect(massOf(f, DPG).toString()).toBe("990");
    expect(massOf(f, ALCOHOL).toString()).toBe("1980");
  });

  it("a formula used as a material can be poured in a mixture too", () => {
    const y = formula(add(B, 250n * MG), add(C, 750n * MG));
    const f = formula(mixed(asMaterial("Y", y), 1n * G, "20", ALCOHOL, "50"));
    expect(massOf(f, B).eq(Ratio.of(50n * MG))).toBe(true);
    expect(massOf(f, C).eq(Ratio.of(150n * MG))).toBe(true);
    expect(massOf(f, DPG).eq(Ratio.of(300n * MG))).toBe(true);
    expect(massOf(f, ALCOHOL).eq(Ratio.of(500n * MG))).toBe(true);
  });

  // V3-67 (2026-10-19): «los diluyentes que hagan falta». Two were the most a pour could carry.
  it("splits among three diluents or more, each with its share and the first with the rest", () => {
    const IPM = DILUENTS.ipm;
    const f = formula({ ...(mixed(A, 1n * G, "10", ALCOHOL, "30") as Add), moreDiluents: [{ material: IPM, fraction: Ratio.of(1, 5) }] });
    expect(massOf(f, A).eq(Ratio.of(100n * MG))).toBe(true);
    expect(massOf(f, ALCOHOL).eq(Ratio.of(300n * MG))).toBe(true);
    expect(massOf(f, IPM).eq(Ratio.of(200n * MG))).toBe(true);
    expect(massOf(f, DPG).eq(Ratio.of(400n * MG))).toBe(true);
    expect(compose(f).totalUg.eq(Ratio.of(1n * G))).toBe(true);
    expect(() => compose(formula({ ...(mixed(A, G, "10", ALCOHOL, "30") as Add), moreDiluents: [{ material: ALCOHOL, fraction: Ratio.of(1, 10) }] }))).toThrow(/same/);
    expect(() => compose(formula({ ...(mixed(A, G, "10", ALCOHOL, "30") as Add), moreDiluents: [{ material: IPM, fraction: Ratio.of(3, 5) }] }))).toThrow(/leave some/);
    expect(() => compose(formula({ ...pour(A, G, "10", DPG), moreDiluents: [{ material: IPM, fraction: Ratio.of(1, 5) }] }))).toThrow(/second one/);
  });

  it("refuses a mixture that is not one: pure matter, no first diluent, the same diluent twice, or nothing left for one", () => {
    const second = { material: ALCOHOL, fraction: Ratio.of(1, 2) };
    expect(() => compose(formula({ ...pour(A, G), secondDiluent: second }))).toThrow(/first one/);
    expect(() => compose(formula({ ...pour(A, G, "10", DPG), secondDiluent: { material: DPG, fraction: Ratio.of(1, 2) } }))).toThrow(/same/);
    // 10 % of A and 90 % of alcohol leave nothing to the DPG.
    expect(() => compose(formula(mixed(A, G, "10", ALCOHOL, "90")))).toThrow(/leave some/);
    expect(() => compose(formula({ ...pour(A, G, "10", DPG), secondDiluent: { material: ALCOHOL, fraction: Ratio.ZERO } }))).toThrow(/above 0/);
  });
});

describe("a correction amends its pour, where it was poured (the user, 2026-12-14)", () => {
  // Angels Symphony: a pour dictated as 3048 g instead of 3.048 mg, a reweighing of what was
  // really in the bottle, and then the wrong pour taken away. Before, the reweighing had scaled
  // everything against the 3048 g, and taking it away at the end left the rest at 0.02 %.
  it("a pour taken away after a reweighing was never weighed by it", () => {
    const wrong = add(B, 3048n * G);
    const f = formula(add(A, 300n * MG), add(C, 300n * MG), wrong, { kind: "reweigh", id: "r", grossUg: 540n * MG, tareUg: 0n }, add(D, 18n * MG), { kind: "remove", id: "x", target: wrong.id });
    const c = compose(f);
    expect(c.totalUg.eq(Ratio.of(558n * MG))).toBe(true);
    expect(massOf(f, A).eq(Ratio.of(270n * MG))).toBe(true);
    expect(massOf(f, B).isZero()).toBe(true);
    expect(massOf(f, D).eq(Ratio.of(18n * MG))).toBe(true);
    // The pour stays in the history: the correction is one more frame.
    expect(f.history).toHaveLength(6);
  });

  it("a new mass after a reweighing is the mass it was poured with, and the reweighing scales it", () => {
    const wrong = add(B, 39n * G);
    const f = formula(add(A, 61n * MG), wrong, { kind: "reweigh", id: "r", grossUg: 90n * MG, tareUg: 0n }, { kind: "set-mass", id: "s", target: wrong.id, massUg: 39n * MG });
    // 61 + 39 = 100 mg poured; 90 mg left: everything at 90 %.
    expect(massOf(f, A).eq(Ratio.of(549n * 100n))).toBe(true);
    expect(massOf(f, B).eq(Ratio.of(351n * 100n))).toBe(true);
  });

  it("a frame before the correction shows the pour as it was then; the corrections of the frame, from the start", () => {
    const wrong = add(B, 3048n * G);
    const f = formula(add(A, 300n * MG), wrong, { kind: "reweigh", id: "r", grossUg: 300n * MG, tareUg: 0n }, { kind: "remove", id: "x", target: wrong.id });
    expect(compose(f, 3).totalUg.eq(Ratio.of(300n * MG))).toBe(true);
    expect(massOf(formula(...f.history.slice(0, 3)), B).isZero()).toBe(false);
    expect(massOf(f, A).eq(Ratio.of(300n * MG))).toBe(true);
  });

  it("a reweighing with every pour before it taken away weighs nothing, and does not break the formula", () => {
    const only = add(A, 300n * MG);
    const f = formula(only, { kind: "reweigh", id: "r", grossUg: 200n * MG, tareUg: 0n }, add(B, 10n * MG), { kind: "remove", id: "x", target: only.id });
    expect(compose(f).totalUg.eq(Ratio.of(10n * MG))).toBe(true);
  });

  it("a correction that points at no pour is refused", () => {
    expect(() => compose(formula(add(A, G), { kind: "remove", id: "x", target: "nope" }))).toThrow(/does not exist/);
  });
});

describe("any step can be struck or corrected, where it was made (the user, 2026-12-19)", () => {
  // «He quitado 178 o algo así … el reweight que eran 18 miligramos»: a «Remove weight» of 178 mg typed
  // instead of 18, and work after it. Before, a reweighing could be neither undone nor corrected: undo
  // refused it and a «remove» or a new mass only pointed at a pour.
  const removeWeight = (leftUg: bigint): Change => ({ kind: "reweigh", id: "w", grossUg: leftUg, tareUg: 0n });
  const before = [add(A, 300n * MG), add(B, 300n * MG)];
  const after = add(C, 18n * MG);
  const parts = (f: Formula) => compose(f).parts.map((p) => [p.material.key, p.massUg.toString()]);

  it("a «Remove weight» corrected to what really came out is as if that had been typed", () => {
    const f = formula(...before, removeWeight(422n * MG), after, { kind: "set-mass", id: "s", target: "w", massUg: 582n * MG });
    expect(parts(f)).toEqual(parts(formula(...before, removeWeight(582n * MG), after)));
    expect(compose(f).totalUg.eq(Ratio.of(600n * MG))).toBe(true);
  });

  it("a reweighing struck through never scaled anything; what came after stays as it was poured", () => {
    const f = formula(...before, removeWeight(422n * MG), after, { kind: "remove", id: "x", target: "w" });
    expect(parts(f)).toEqual(parts(formula(...before, after)));
  });

  it("striking the strike puts the step back", () => {
    const f = formula(...before, removeWeight(422n * MG), { kind: "remove", id: "x", target: "w" }, { kind: "remove", id: "y", target: "x" });
    expect(parts(f)).toEqual(parts(formula(...before, removeWeight(422n * MG))));
  });

  it("a struck correction gives back the mass before it", () => {
    const p = add(A, 300n * MG);
    const f = formula(p, { kind: "set-mass", id: "s1", target: p.id, massUg: 200n * MG }, { kind: "set-mass", id: "s2", target: p.id, massUg: 100n * MG }, { kind: "remove", id: "x", target: "s2" });
    expect(compose(f).totalUg.eq(Ratio.of(200n * MG))).toBe(true);
  });

  it("a new mass points only at a pour or a reweighing", () => {
    expect(() => compose(formula(add(A, G), { kind: "note", id: "n", text: "x" }, { kind: "set-mass", id: "s", target: "n", massUg: G }))).toThrow(/does not exist/);
  });
});

describe("compose: a tincture is mostly its alcohol (V3-129)", () => {
  // The user, 2026-12-15: «aunque haya 100 miligramos de tintura de ambreta, de esos 100 miligramos a lo
  // mejor la materia aromática son 30 miligramos o 20 miligramos». Before, a tincture poured as it came
  // counted whole as aromatic matter: 100 mg of it led the formula and raised its % of aromatic matter.
  const share = (typical: string, low: string, high: string) => ({
    typical: Ratio.fromDecimal(typical),
    low: Ratio.fromDecimal(low),
    high: Ratio.fromDecimal(high),
    basis: "test",
  });
  const TINCTURE: Material = { key: "own:tincture", kind: "own", name: "Ambrette, tincture", aromaticShare: share("0.1", "0.03", "0.2") };

  it("counts only its share, with the range of the estimate", () => {
    // 100 mg of tincture, 50 mg of A, 850 mg of alcohol.
    const f = formula(add(TINCTURE, 100n * MG), add(A, 50n * MG), add(ALCOHOL, 850n * MG));
    const c = compose(f);
    expect(c.totalUg.eq(Ratio.of(1000n * MG))).toBe(true);
    // 10 mg of the tincture and 50 mg of A: 6 %, not 15 %.
    expect(c.aromaticUg.eq(Ratio.of(60n * MG))).toBe(true);
    expect(c.aromaticRangeUg.low.eq(Ratio.of(53n * MG))).toBe(true);
    expect(c.aromaticRangeUg.high.eq(Ratio.of(70n * MG))).toBe(true);
    // A leads the smell; the tincture, as poured, still weighs its 100 mg in the bottle.
    expect(c.aromaticParts.map((p) => p.material.key)).toEqual([A.key, TINCTURE.key]);
    expect(massOf(f, TINCTURE).eq(Ratio.of(100n * MG))).toBe(true);
  });

  it("a material without a share counts whole, and its range is the figure itself", () => {
    const c = compose(formula(add(A, 50n * MG), add(ALCOHOL, 50n * MG)));
    expect(c.aromaticUg.eq(Ratio.of(50n * MG))).toBe(true);
    expect(c.aromaticRangeUg.low.eq(c.aromaticUg) && c.aromaticRangeUg.high.eq(c.aromaticUg)).toBe(true);
  });
});

describe("compose: a pour recorded neat of what only exists diluted (V3-129)", () => {
  // The user, 2026-12-15: «la del cacao es porque es una dilución en realidad». Your cocoa came at 10 % in
  // alcohol; pours of it recorded at 100 % before its factory bottle was said counted ten times its matter.
  const COCOA: Material = {
    key: "own:cocoa",
    kind: "own",
    name: "Cocoa, absolute",
    asHad: { fraction: Ratio.fromDecimal("0.1"), diluents: [{ material: ALCOHOL, fraction: Ratio.fromDecimal("0.9") }] },
  };

  it("reads it as poured from its factory bottle", () => {
    const c = compose(formula(add(COCOA, 100n * MG), add(A, 10n * MG)));
    expect(massOf(formula(add(COCOA, 100n * MG)), COCOA).eq(Ratio.of(10n * MG))).toBe(true);
    expect(c.aromaticUg.eq(Ratio.of(20n * MG))).toBe(true);
    expect(c.lines[0].diluent?.key).toBe(ALCOHOL.key);
  });

  it("a pour recorded from a bottle keeps what it says", () => {
    const c = compose(formula(add(COCOA, 100n * MG, "1", ALCOHOL)));
    expect(c.aromaticUg.eq(Ratio.of(1n * MG))).toBe(true);
  });
});
