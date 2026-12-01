import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { ifraLabel, WARN } from "./ifra-label";

/** A formula's IFRA as one label (F20): what is not known is never within. */

// One substance with a ceiling of 1 %, in a product of 10 000 µg: `worst` µg of it in the worst case (V3-114).
const report = (
  asIs: "yes" | "no" | "unknown",
  extra: { partial?: boolean; bounded?: boolean; worst?: number; unchecked?: string[]; pending?: number } = {},
) => ({
  asIs,
  partial: extra.partial ?? false,
  base: "bottle",
  checks: [{ verdict: extra.bounded ? "bounded" : "within", substance: { key: "s", limit: Ratio.of(1n, 100n) }, worstUg: Ratio.of(extra.worst ?? 0) }],
  combinedChecks: [],
  readings: [{ base: "bottle", finalUg: Ratio.of(10_000), checks: [{ key: "s", verdict: extra.bounded ? "bounded" : "within" }], combined: [] }],
  unchecked: extra.unchecked ?? [],
  pending: Array.from({ length: extra.pending ?? 0 }, () => ({ material: "m", text: "t" })),
}) as unknown as Parameters<typeof ifraLabel>[0];

describe("a formula's IFRA label (F20)", () => {
  it("over, partial, within at worst, within; empty with nothing aromatic", () => {
    expect(ifraLabel(report("no"), true)).toBe("exceeds");
    expect(ifraLabel(report("unknown"), true)).toBe("partial");
    expect(ifraLabel(report("yes", { bounded: true }), true)).toBe("bounded");
    expect(ifraLabel(report("yes", { bounded: true, worst: 100 }), true)).toBe("tight");
    expect(ifraLabel(report("yes"), true)).toBe("within");
    expect(ifraLabel(report("yes"), false)).toBe("empty");
  });
  it("a material or constituent without data is never within", () => {
    expect(ifraLabel(report("yes", { unchecked: ["Cypriol"] }), true)).toBe("partial");
    expect(ifraLabel(report("yes", { pending: 1 }), true)).toBe("partial");
    expect(ifraLabel(report("yes", { partial: true }), true)).toBe("partial");
  });
  it("over wins over unknown", () => {
    expect(ifraLabel(report("no", { unchecked: ["x"] }), true)).toBe("exceeds");
  });
});

describe("bounded with margin or tight (V3-114)", () => {
  it("up to half the ceiling at worst is with margin; past it, tight", () => {
    expect(ifraLabel(report("yes", { bounded: true, worst: 50 }), true)).toBe("bounded");
    expect(ifraLabel(report("yes", { bounded: true, worst: 51 }), true)).toBe("tight");
  });
  it("Home warns about a tight one, after over and partial", () => {
    expect(WARN).toEqual(["exceeds", "partial", "tight"]);
  });
});
