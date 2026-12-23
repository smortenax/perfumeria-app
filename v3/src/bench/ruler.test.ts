import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { compose } from "../core/compose";
import { checkIfra, type IfraData } from "../core/ifra";
import type { Change, Formula } from "../core/model/formula";
import { DILUENTS, type Material } from "../core/model/material";
import type { Dose } from "../db/catalog";
import { doseOfVersion, doseToShow } from "../db/v3-repository";
import type { UsageData } from "../lib/catalog/catalog";
import { drawn } from "../format/numbers";
import { dropOf, fitting, limitUsed, placeOn, rangeOf, rulerOf, type PointKind } from "./ruler";
import { bandOf, boundsOf, ifraOfMaterial, previewPour, shareAt, zoneOf } from "./usage-bar";
import { carriedOf } from "./material-card";

// The user's own example (2026-12-22): IBQ in a batch of 1,125 mg of aromatic matter. His consensus
// for it is 0.1–1 % of the concentrate; the maker's maximum, 0.3 %.
const dec = (x: string) => Ratio.fromDecimal(x);
const ibq: Material = { key: "ibq", kind: "base", name: "IBQ", cas: "65442-31-1" };
const rest: Material = { key: "rest", kind: "base", name: "The rest" };
const usage: UsageData = { min: dec("0.001"), max: dec("0.01"), basis: "concentrate", consensus: "consenso", sources: "test" };
const dataWith = (cap: string | null): IfraData => ({
  substances: new Map(cap ? [["cap", { key: "cap", name: "IBQ, maker's maximum", limit: dec(cap), amendment: "51" }]] : []),
  materials: new Map([
    [ibq.key, { status: "checked", substances: cap ? [{ key: "cap", fraction: Ratio.ONE }] : [], conditions: [] }],
    [rest.key, { status: "checked", substances: [], conditions: [] }],
  ]),
});
const add = (id: string, material: Material, massUg: bigint): Change => ({ kind: "add", id, material, massUg, fraction: Ratio.ONE, diluent: null });
const lot = (...more: Change[]): Formula => ({
  header: { name: "test", intention: "", container: null, workBatchUg: null, finalBatchUg: null },
  history: [add("rest", rest, 1_125_000n), ...more],
});

function read(massMg: number, fraction: string, options: { cap?: string; usage?: UsageData | null; formula?: Formula; diluent?: Material } = {}) {
  const data = dataWith(options.cap ?? null);
  const formula = options.formula ?? lot();
  const composition = compose(formula);
  const report = checkIfra(formula, data);
  const ifra = ifraOfMaterial(formula, data, composition, report, ibq);
  const f = dec(fraction);
  const pour = { material: ibq, massUg: BigInt(massMg) * 1000n, fraction: f, diluent: f.eq(Ratio.ONE) ? null : (options.diluent ?? DILUENTS.dpg) };
  const draft = previewPour(formula, data, report, pour);
  const band = bandOf(options.usage === null ? undefined : (options.usage ?? usage));
  const bounds = boundsOf(band, ifra, null, draft.limit);
  const ruler = rulerOf({ material: ibq, composition, band, bounds, draft, drop: dropOf(pour, null) })!;
  const point = (kind: PointKind) => ruler.points.find((p) => p.kind === kind);
  return { composition, ifra, draft, bounds, ruler, point, zone: draft.share && zoneOf(draft.share, bounds) };
}
const mgOf = (pour: { kind: string; ug?: Ratio } | undefined) => (pour?.ug ? drawn(pour.ug, 3) / 1000 : null);

describe("the user's example of IBQ (V3-142)", () => {
  it("25 mg at 5 % is 1.25 mg: 0.11 % of the concentrate, the start of the usual use", () => {
    const r = read(25, "0.05", { cap: "0.003" });
    expect(drawn(r.draft.share!, 5)).toBe(0.00111);
    expect(r.zone).toBe("usual");
  });
  it("the same 25 mg neat is 2.2 %: past the maker's maximum of 0.3 %, and a heavy accent without it", () => {
    const r = read(25, "1", { cap: "0.003" });
    expect(drawn(r.draft.share!, 3)).toBe(0.022);
    expect(r.zone).toBe("over");
    expect(read(25, "1").zone).toBe("accent");
  });
});

describe("the points of the ruler", () => {
  it("a quarter of the low end, the two ends and three times the high end, with mg of the bottle in hand", () => {
    const { ruler, point } = read(0, "0.05");
    expect(ruler.points.map((p) => [p.kind, drawn(p.share, 6), p.estimated])).toEqual([
      ["trace", 0.00025, true], ["usualFrom", 0.001, false], ["usualTo", 0.01, false], ["accent", 0.03, true],
    ]);
    // 0.01 = x / (1125 + x) → x = 1125/99 = 11.364 mg neat → 227.273 mg at 5 %.
    expect(mgOf(point("usualTo")?.pour)).toBeCloseTo(227.273, 2);
  });
  it("changing the dilution moves the mg, not the shares", () => {
    const [weak, neat] = [read(0, "0.05"), read(0, "1")];
    expect(mgOf(weak.point("usualTo")?.pour)).toBeCloseTo(mgOf(neat.point("usualTo")?.pour)! * 20, 1);
    expect(neat.ruler.points.map((p) => p.share.toString())).toEqual(weak.ruler.points.map((p) => p.share.toString()));
    expect(neat.ruler.scale).toEqual(weak.ruler.scale);
  });
  it("a point past the limit gives way to it, and the limit is where IFRA breaks", () => {
    const { ruler, point } = read(0, "0.05", { cap: "0.003" });
    expect(ruler.points.map((p) => p.kind)).toEqual(["trace", "usualFrom", "limit"]);
    expect(point("limit")?.pour.kind).toBe("pour");
  });
  it("what the formula already holds counts: a point behind it is passed", () => {
    const { point } = read(0, "0.05", { formula: lot(add("i", ibq, 5_000n)) });
    expect(point("usualFrom")?.pour.kind).toBe("passed");
    expect(point("usualTo")?.pour.kind).toBe("pour");
  });
  it("with nothing in the bottle there are no mg, and with no usual use only the limit", () => {
    const empty = read(0, "0.05", { formula: { ...lot(), history: [] } });
    expect(empty.ruler.ticks).toEqual([]);
    expect(empty.point("usualTo")?.pour.kind).toBe("unknown");
    expect(read(0, "0.05", { usage: null, cap: "0.003" }).ruler.points.map((p) => p.kind)).toEqual(["limit"]);
  });
});

describe("the lines of the ruler", () => {
  it("each stands at the share its round weight leaves, on the bar's log scale", () => {
    const { ruler, composition } = read(0, "0.05");
    const hundred = ruler.ticks.find((k) => k.ug.eq(Ratio.of(100_000)))!;
    const share = shareAt(Ratio.of(5_000), Ratio.ONE, carriedOf(composition, ibq), composition.aromaticUg)!;
    expect(hundred.at).toBe(placeOn(ruler.scale, share));
    expect(ruler.ticks.map((k) => k.at)).toEqual([...ruler.ticks.map((k) => k.at)].sort((a, b) => a - b));
  });
  it("the line of what is typed falls on the line of the same weight", () => {
    const { ruler, draft } = read(100, "0.05");
    expect(ruler.ticks.find((k) => k.ug.eq(Ratio.of(100_000)))!.at).toBe(placeOn(ruler.scale, draft.share!));
  });
  it("labels too close give way to the more important one", () => {
    expect(fitting([{ at: 0.5, wide: 0.1 }, { at: 0.55, wide: 0.1 }, { at: 0.7, wide: 0.1 }]).map((l) => l.at)).toEqual([0.5, 0.7]);
  });
});

describe("never less than a drop", () => {
  it("a drop of ethanol is 20 mg, of DPG 30, of a resin 40", () => {
    const ug = (d: Material | null, form: string | null) => drawn(dropOf({ fraction: Ratio.ONE, diluent: d }, form).ug, 0);
    expect([ug(DILUENTS.alcohol, null), ug(DILUENTS.dpg, null), ug(null, "resinoid"), ug(null, null)]).toEqual([20_000, 30_000, 40_000, 30_000]);
  });
  it("says to dilute: at 5 % the usual use starts at 22.5 mg, under a drop of DPG, and 2 % is enough", () => {
    const { ruler, point } = read(0, "0.05");
    expect(point("usualFrom")?.pour.kind).toBe("underDrop");
    expect(ruler.dilute?.point).toBe("usualFrom");
    expect(ruler.dilute?.to.eq(dec("0.02"))).toBe(true);
    expect(read(0, "0.02").point("usualFrom")?.pour.kind).toBe("pour");
  });
});

describe("min, max and the share of the limit", () => {
  it("max is 90 % of the limit, and min the trace", () => {
    const { ruler, draft, composition } = read(0, "0.05", { cap: "0.003" });
    const range = rangeOf(ruler, composition, ibq, draft);
    expect(draft.limit.kind === "at" && "ug" in range.max && range.max.ug.eq(draft.limit.bottleUg.mul(dec("0.9")))).toBe(true);
    expect(range.min.kind).toBe("underDrop");
  });
  it("no limit and an unknown one are not the same", () => {
    const { ruler, draft, composition } = read(0, "0.05");
    expect(rangeOf(ruler, composition, ibq, draft).max.kind).toBe("none");
    expect(rangeOf(ruler, composition, ibq, { ...draft, limit: { kind: "unknown" } }).max.kind).toBe("unknown");
  });
  it("what is typed over the limit is 1 exactly at it", () => {
    const { ifra, draft, composition } = read(0, "1", { cap: "0.003" });
    if (draft.limit.kind !== "at") throw new Error("no limit");
    const half = { ...draft, massUg: 0n };
    expect(limitUsed(composition, ibq, ifra, half)?.isZero()).toBe(true);
    // 0.003 = x / (1125 + x) → 3.385 mg; 4 mg is 1.18 of it.
    expect(drawn(limitUsed(composition, ibq, ifra, { ...draft, massUg: 4_000n })!, 2)).toBe(1.18);
  });
});

describe("the ends a source does not give", () => {
  const band = (u: Partial<UsageData>) => bandOf({ consensus: "consenso", sources: "test", ...u })!;
  const ends = (u: Partial<UsageData>) => [band(u).min && drawn(band(u).min!, 6), band(u).max && drawn(band(u).max!, 6), band(u).estimated];
  it("only a typical figure: a third and three times; only «up to x»: around x/10; both ends: as given", () => {
    expect(ends({ typical: dec("0.003") })).toEqual([0.001, 0.009, { min: true, max: true }]);
    expect(ends({ max: dec("0.03") })).toEqual([0.001, 0.009, { min: true, max: true }]);
    expect(drawn(band({ max: dec("0.03") }).ceiling!.value, 6)).toBe(0.03);
    expect(ends({ min: dec("0.001"), max: dec("0.01") })).toEqual([0.001, 0.01, undefined]);
    expect(ends({ min: dec("0.001"), max: dec("0.01"), estimate: true })).toEqual([0.001, 0.01, { min: true, max: true }]);
  });
  it("the trace of a typical figure is a thirtieth of it, and its accent starts at the high end", () => {
    const { ruler } = read(0, "0.05", { usage: { typical: dec("0.003"), consensus: "consenso", sources: "test" } });
    expect(ruler.points.map((p) => [p.kind, drawn(p.share, 6)])).toEqual([["trace", 0.0001], ["usualFrom", 0.001], ["usualTo", 0.009]]);
  });
  it("«up to x» has no accent of its own past x, and its trace is that of its typical figure", () => {
    const { ruler } = read(0, "0.05", { usage: { max: dec("0.03"), consensus: "recomendacion", sources: "test" } });
    expect(ruler.points.map((p) => [p.kind, drawn(p.share, 6)])).toEqual([["trace", 0.0001], ["usualFrom", 0.001], ["usualTo", 0.009]]);
  });
  it("of several sources, the one that says its base, and a consensus before a single source", () => {
    const dose = (id: string, extra: Partial<Dose>): Dose => ({ id, min: null, typical: null, max: dec("0.01"), basis: "undeclared", authority: "literature", source: "s", disputed: false, notes: null, ...extra });
    const all = [dose("a", { min: dec("0.001") }), dose("b", { basis: "concentrate" }), dose("c", { basis: "concentrate", authority: "consensus" })];
    expect(doseToShow(all)?.id).toBe("c");
    expect(doseToShow(all.slice(0, 2))?.id).toBe("b");
    expect(doseToShow([])).toBeUndefined();
  });
  it("your version's own figure first, unless it only says «up to» and its common has an audited range", () => {
    const dose = (id: string, extra: Partial<Dose>): Dose => ({ id, min: null, typical: null, max: dec("0.2"), basis: "concentrate", authority: "literature", source: "s", disputed: false, notes: null, ...extra });
    const audited = dose("audited", { min: dec("0.001"), authority: "consensus" });
    expect(doseOfVersion([dose("mine", {})], [audited])?.id).toBe("audited");
    expect(doseOfVersion([dose("mine", { typical: dec("0.02") })], [audited])?.id).toBe("mine");
    expect(doseOfVersion([dose("mine", {})], [dose("reading", { min: dec("0.001") })])?.id).toBe("mine");
    expect(doseOfVersion([], [audited])?.id).toBe("audited");
  });
});
