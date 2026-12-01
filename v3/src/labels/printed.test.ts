import { describe, expect, it } from "vitest";
import { hasPrintedLabel, PRINTED_DAYS } from "./printed";

describe("which bottles have a printed label (2026-12-01)", () => {
  const none = new Set<string>();
  it("the batches of 25 and 26 November were printed; the rest were named by hand", () => {
    expect(PRINTED_DAYS).toEqual(["2026-11-25", "2026-11-26"]);
    expect(hasPrintedLabel({ id: "a", madeOn: "2026-11-25" }, none)).toBe(true);
    expect(hasPrintedLabel({ id: "b", madeOn: "2026-11-26" }, none)).toBe(true);
    expect(hasPrintedLabel({ id: "c", madeOn: "2026-11-19" }, none)).toBe(false);
    expect(hasPrintedLabel({ id: "d", madeOn: null }, none)).toBe(false);
  });
  it("a bottle printed from the app since counts as labelled, whatever its day", () => {
    expect(hasPrintedLabel({ id: "c", madeOn: "2026-11-19" }, new Set(["c"]))).toBe(true);
  });
});
