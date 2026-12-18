import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Ratio } from "../core/arith/ratio";
import { compose } from "../core/compose";
import { COUMARIN } from "../core/fixtures/ifra-f001";
import { checkIfra, type IfraData } from "../core/ifra";
import type { Change, Formula } from "../core/model/formula";
import { DILUENTS, type Material } from "../core/model/material";
import type { UsageData } from "../lib/catalog/catalog";
import { ARC, arcOf, arcPath, arcsOf, pointAt } from "./usage-arc";
import { boundsOf, type MaterialIfra, type UsageBand } from "./usage-bar";
import { UsageArc } from "./UsageArc";

// The usage arc of the composition (V3-134), scaled on each material's usual use (V3-135): the
// left third is two decades below its minimum, the middle third its minimum to its maximum, the
// right third its maximum to ten times it. Without a usual use, the card's strip (0,001 % to 100 %).

const pct = (n: number, d = 100) => Ratio.of(n, d);
const band: UsageBand = { min: pct(1, 1000), typical: pct(1), max: pct(10), fuente: "test" };
const limited = (share: Ratio | null): MaterialIfra => ({
  status: "ok",
  base: "now",
  partial: false,
  marginUg: null,
  marginLimitedBy: null,
  solo: null,
  aggregate: share === null ? null : { totalUg: Ratio.ONE, share, limitedBy: COUMARIN.key },
});

describe("the geometry of the arc", () => {
  it("sweeps 140° centred on the top: the ends are level, the middle is the top", () => {
    const left = pointAt(0);
    const right = pointAt(1);
    const top = pointAt(0.5);
    expect(left.y).toBe(right.y);
    expect(left.x + right.x).toBeCloseTo(2 * ARC.cx, 1);
    expect(top).toEqual({ x: ARC.cx, y: ARC.cy - ARC.radius });
    // Everything stays inside the box, stroke included.
    for (const p of [left, right, top]) {
      expect(p.x - ARC.stroke / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + ARC.stroke / 2).toBeLessThanOrEqual(ARC.width);
      expect(p.y - ARC.stroke / 2).toBeGreaterThanOrEqual(0);
    }
  });

  it("a stretch is a small arc from its start to its end", () => {
    expect(arcPath(0, 1)).toBe(`M ${pointAt(0).x} ${pointAt(0).y} A ${ARC.radius} ${ARC.radius} 0 0 1 ${pointAt(1).x} ${pointAt(1).y}`);
  });
});

describe("the arc of a material (V3-134)", () => {
  it("the four zones in order, the needle where the share falls and the typical tick", () => {
    const arc = arcOf(pct(4, 100), boundsOf(band, limited(pct(50)), null));
    expect(arc.segments.map((s) => s.zone)).toEqual(["trace", "usual", "accent", "over"]);
    expect(arc.segments[0].from).toBe(0);
    expect(arc.segments[1].from).toBeCloseTo(1 / 3, 9); // the minimum, 0,1 %
    expect(arc.segments[2].from).toBeCloseTo(2 / 3, 9); // the maximum, 10 %
    // The limit, 50 %, is five times the maximum: log10(5) of the decade past it.
    expect(arc.segments[3].from).toBeCloseTo(2 / 3 + Math.log10(5) / 3, 6);
    expect(arc.segments[3].to).toBe(1);
    expect(arc.zone).toBe("usual");
    // 4 % in a usual use of 0,1 % to 10 % (two decades): log10(40) / 2 of the middle third.
    expect(arc.needle).toBeCloseTo(1 / 3 + Math.log10(40) / 2 / 3, 6);
    expect(arc.typical).not.toBeNull();
    expect(arc.noData).toBe(false);
    expect(arc.label).toBe("Usual use · 4.00 % (usual 0.100 % – 10.00 %) · limit 50.00 %");
  });

  it("over its maximum is a heavy accent; at the limit, past it", () => {
    const bounds = boundsOf(band, limited(pct(50)), null);
    expect(arcOf(pct(20), bounds).zone).toBe("accent");
    expect(arcOf(pct(50), bounds).zone).toBe("over");
    expect(arcOf(pct(5, 10_000), bounds).zone).toBe("trace");
  });

  it("without a usual use: grey and dotted, no zone made up (§1.2)", () => {
    const arc = arcOf(pct(4), boundsOf(undefined, limited(null), null));
    expect(arc.noData).toBe(true);
    expect(arc.segments.map((s) => s.zone)).toEqual(["nodata"]);
    expect(arc.zone).toBeNull();
    expect(arc.label.startsWith("No usual-use data · 4.00 %")).toBe(true);
  });

  it("an unknown limit is never free: no red stretch, and the words say it", () => {
    const arc = arcOf(pct(4), boundsOf(band, { status: "unknown" }, null));
    expect(arc.segments.map((s) => s.zone)).not.toContain("over");
    expect(arc.label).toContain("limit unknown");
  });

  it("with no minimum, everything up to the maximum is the usual use", () => {
    const arc = arcOf(pct(1, 10_000), boundsOf({ max: pct(10), fuente: "test" }, limited(null), null));
    expect(arc.segments.map((s) => s.zone)).toEqual(["usual", "accent"]);
    expect(arc.zone).toBe("usual");
    expect(arc.label).toContain("usual up to 10.00 %");
  });

  it("a band of the finished product is brought to the concentrate; without a final batch, no zone", () => {
    const product: UsageBand = { ...band, basis: "finished_product" };
    expect(arcOf(pct(4), boundsOf(product, limited(null), Ratio.of(5))).label).toContain("brought to the concentrate");
    const none = arcOf(pct(4), boundsOf(product, limited(null), null));
    expect(none.noData).toBe(true);
    expect(none.label).toContain("no final batch");
  });

  it("nothing aromatic in the bottle: no needle", () => {
    const arc = arcOf(null, boundsOf(band, limited(null), null));
    expect(arc.needle).toBeNull();
    expect(arc.needleLine).toBeNull();
  });
});

describe("the arcs of a composition", () => {
  const G = 1_000_000n;
  const coumarin: Material = { key: "t:cumarina", kind: "base", name: "Cumarina" };
  const neutral: Material = { key: "t:neutro", kind: "base", name: "Neutro" };
  const tincture: Material = { key: "t:tintura", kind: "base", name: "Tintura", aromaticShare: { typical: pct(10), low: pct(10), high: pct(10), basis: "test" } } as Material;
  const ethanol: Material = DILUENTS.alcohol;
  const data: IfraData = {
    substances: new Map([[COUMARIN.key, COUMARIN]]),
    materials: new Map([
      [coumarin.key, { status: "checked", substances: [{ key: COUMARIN.key, fraction: Ratio.ONE }], conditions: [] }],
      [neutral.key, { status: "checked", substances: [], conditions: [] }],
      [tincture.key, { status: "checked", substances: [], conditions: [] }],
    ]),
  } as unknown as IfraData;
  const add = (id: string, material: Material, massUg: bigint): Change => ({ kind: "add", id, material, massUg, fraction: Ratio.ONE, diluent: null });
  const formula: Formula = {
    header: { name: "arc", intention: "", container: null, workBatchUg: null, finalBatchUg: 10n * G },
    history: [add("1", coumarin, G / 100n), add("2", neutral, G - G / 100n), add("3", tincture, G), add("4", ethanol, 8n * G)],
  } as unknown as Formula;
  const usage = new Map<string, UsageData>([[coumarin.key, { min: pct(1, 1000), max: pct(10), sources: "test", consensus: "consenso" }]]);

  it("one arc per aromatic material, none for the solvent; the share is of the aromatic matter, a tincture its share", () => {
    const composition = compose(formula);
    const report = checkIfra(formula, data);
    const arcs = arcsOf(formula, data, composition, report, (key) => usage.get(key));
    expect([...arcs.keys()].sort()).toEqual([coumarin.key, neutral.key, tincture.key].sort());
    // Aromatic matter: 0,01 g + 0,99 g + a tenth of 1 g = 1,1 g; coumarin is 0,01 / 1,1 of it.
    // Coumarin is inside its usual 0,1 % to 10 %: log10(0,909 % / 0,1 %) / 2 of the middle third.
    expect(arcs.get(coumarin.key)?.needle).toBeCloseTo(1 / 3 + Math.log10(0.01 / 1.1 / 0.001) / 2 / 3, 6);
    // The tincture has no usual use: its needle stays on the card's strip, 0,1 / 1,1 of it.
    expect(arcs.get(tincture.key)?.needle).toBeCloseTo((Math.log10(0.1 / 1.1) + 5) / 5, 6);
    expect(arcs.get(coumarin.key)?.zone).toBe("usual");
    expect(arcs.get(neutral.key)?.noData).toBe(true);
  });
});

/** The arc as it is drawn: its classes say the colours (composition-plan.css), its label the words. */
const drawnArc = (arc: ReturnType<typeof arcOf>) => renderToStaticMarkup(createElement(UsageArc, { arc }));
const classOf = (html: string) => /class="(usage-arc[^"]*)"/.exec(html)?.[1] ?? "";
const segmentsIn = (html: string) => [...html.matchAll(/class="arc-seg zone-([a-z]+)"/g)].map((m) => m[1]);

describe("a limit that may be optimistic (Codex review of #162, P1)", () => {
  const partial = (share: Ratio | null): MaterialIfra => ({
    status: "ok",
    base: "now",
    partial: true,
    marginUg: null,
    marginLimitedBy: null,
    solo: null,
    aggregate: share === null ? null : { totalUg: Ratio.ONE, share, limitedBy: COUMARIN.key },
  });
  const words = "the limit may be optimistic: something could not be checked";

  it("complete IFRA with a known limit: red stretch, no amber, no warning", () => {
    const arc = arcOf(pct(4), boundsOf(band, limited(pct(50)), null), false);
    const html = drawnArc(arc);
    expect(arc.partial).toBe(false);
    expect(classOf(html)).toBe("usage-arc at-usual");
    expect(segmentsIn(html)).toContain("over");
    expect(html).not.toContain("arc-partial");
    expect(arc.label).not.toContain(words);
  });

  it("partial IFRA with a known limit: the limit amber, the dot, and the words in title and aria-label", () => {
    const arc = arcOf(pct(4), boundsOf(band, partial(pct(50)), null), true);
    const html = drawnArc(arc);
    expect(classOf(html)).toBe("usage-arc at-usual partial");
    expect(segmentsIn(html)).toContain("over");
    expect(html).toContain("arc-partial");
    expect(arc.label).toContain(words);
    expect(html).toContain(`aria-label="${arc.label}"`);
    expect(html).toContain(`title="${arc.label}"`);
  });

  it("partial IFRA with no ceiling to work out: no limit stretch, but the dot and the words", () => {
    const arc = arcOf(pct(4), boundsOf(band, partial(null), null), true);
    const html = drawnArc(arc);
    expect(segmentsIn(html)).not.toContain("over");
    expect(html).toContain("arc-partial");
    expect(arc.label).toContain(words);
  });

  it("unknown IFRA: no limit stretch, no amber dot, and «limit unknown»", () => {
    const arc = arcOf(pct(4), boundsOf(band, { status: "unknown" }, null), false);
    const html = drawnArc(arc);
    expect(segmentsIn(html)).not.toContain("over");
    expect(html).not.toContain("arc-partial");
    expect(arc.label).toContain("limit unknown");
  });

  it("partial IFRA with the limit reached or passed: past the limit stays red, and the words stay", () => {
    for (const share of [pct(50), pct(70)]) {
      const arc = arcOf(share, boundsOf(band, partial(pct(50)), null), true);
      const html = drawnArc(arc);
      expect(arc.zone).toBe("over");
      // `at-over` keeps the stretch and the needle red over the amber of `partial` (composition-plan.css).
      expect(classOf(html)).toBe("usage-arc at-over partial");
      expect(arc.label.startsWith("Past the limit")).toBe(true);
      expect(arc.label).toContain(words);
    }
  });
});

describe("without a usual use the arc is grey and dotted, whatever the limit (Codex review of #162, P1)", () => {
  const product: UsageBand = { ...band, basis: "finished_product" };
  const cases: Array<[string, ReturnType<typeof boundsOf>, Ratio]> = [
    ["no band, no limit", boundsOf(undefined, limited(null), null), pct(4)],
    ["no band, under a known limit", boundsOf(undefined, limited(pct(50)), null), pct(4)],
    ["no band, at the limit", boundsOf(undefined, limited(pct(50)), null), pct(50)],
    ["no band, past the limit", boundsOf(undefined, limited(pct(50)), null), pct(70)],
    ["a finished-product band that cannot be converted, with a known limit", boundsOf(product, limited(pct(50)), null), pct(70)],
  ];
  for (const [name, bounds, share] of cases) {
    it(name, () => {
      const arc = arcOf(share, bounds);
      const html = drawnArc(arc);
      expect(arc.segments.map((s) => [s.zone, s.from, s.to])).toEqual([["nodata", 0, 1]]);
      expect(segmentsIn(html)).toEqual(["nodata"]);
      // `nodata` and no `at-…`: the needle is drawn neutral (composition-plan.css), never red.
      expect(classOf(html)).toBe("usage-arc nodata");
      expect(html).toContain("arc-needle");
      if (bounds.limit !== null) expect(arc.label).toContain("limit 50.00 %");
    });
  }
  it("no band and a partial IFRA reading: still grey and dotted, but the amber dot and the words stay (second review of #162)", () => {
    const partialLimit: MaterialIfra = { ...limited(pct(50)), partial: true } as MaterialIfra;
    const arc = arcOf(pct(4), boundsOf(undefined, partialLimit, null), true);
    const html = drawnArc(arc);
    expect(segmentsIn(html)).toEqual(["nodata"]);
    expect(classOf(html)).toBe("usage-arc nodata partial");
    expect(html).toContain("arc-partial");
    expect(arc.label).toContain("the limit may be optimistic: something could not be checked");
  });
  it("past the limit, the words still say it", () => {
    expect(arcOf(pct(70), boundsOf(undefined, limited(pct(50)), null)).label.startsWith("Past the limit · 70.00 %")).toBe(true);
  });
});

describe("every arc reads the same way, whatever the material's usual use (the user, 2026-12-18; V3-135)", () => {
  // The user's bench: Veraspice at 16,4 % with a usual use up to 1 %; Hedione at 8,96 % with 1 % to 30 %.
  const veraspice = arcOf(pct(16_422, 100_000), boundsOf({ max: pct(1), fuente: "Perfumers Apprentice", basis: "undeclared" }, null, null));
  const hedione = arcOf(pct(8_955, 100_000), boundsOf({ min: pct(1), max: pct(30), fuente: "test" }, null, null));

  it("sixteen times the usual maximum sits at the end of the arc; inside the usual use, in the middle third", () => {
    expect(veraspice.zone).toBe("accent");
    expect(veraspice.needle).toBe(1);
    expect(hedione.zone).toBe("usual");
    expect(hedione.needle).toBeGreaterThan(1 / 3);
    expect(hedione.needle).toBeLessThan(2 / 3);
  });

  it("the zones take the same thirds for every material", () => {
    const thirds = (a: typeof hedione) => a.segments.map((s) => [s.zone, Math.round(s.from * 1e6) / 1e6, Math.round(s.to * 1e6) / 1e6]);
    expect(thirds(hedione)).toEqual([["trace", 0, 0.333333], ["usual", 0.333333, 0.666667], ["accent", 0.666667, 1]]);
    // Without a minimum, the usual use starts at the left end.
    expect(thirds(veraspice)).toEqual([["usual", 0, 0.666667], ["accent", 0.666667, 1]]);
  });

  it("the words say how far past the usual maximum", () => {
    expect(veraspice.label).toContain("16× the usual maximum");
    expect(hedione.label).not.toContain("the usual maximum");
  });

  it("a limit under the maximum cuts the usual use", () => {
    const arc = arcOf(pct(4), boundsOf({ min: pct(1), max: pct(10), fuente: "test" }, limited(pct(5)), null));
    expect(arc.segments.map((s) => s.zone)).toEqual(["trace", "usual", "over"]);
  });
});
