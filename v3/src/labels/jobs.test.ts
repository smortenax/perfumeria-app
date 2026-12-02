import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { labelPercent, linesOf } from "./content";
import { jobText, KEEP, kindOf, parseJobs, withJob, type PrintJob } from "./jobs";
import { earlierBatches } from "./jobs";

const pct = (p: string) => Ratio.fromDecimal(p).div(Ratio.of(100n));

describe("the % a label prints (the user, 2026-11-24)", () => {
  it("from 10 % up, a whole number, from the % you made it at", () => {
    expect(labelPercent(pct("9.94"), "at 10 %")).toBe("10 %");
    expect(labelPercent(pct("15.2"), "at 15 %")).toBe("15 %");
    expect(labelPercent(pct("29.71"), "at 30 %")).toBe("30 %");
    expect(labelPercent(pct("46.92"), null)).toBe("47 %");
  });
  it("below 10 %, two figures: a decimal only where it is small", () => {
    expect(labelPercent(pct("1.49"), "at 1.5 %")).toBe("1.5 %");
    expect(labelPercent(pct("2.31"), null)).toBe("2.3 %");
    expect(labelPercent(pct("1.003"), "at 1 %")).toBe("1 %");
    expect(labelPercent(pct("5.04"), "at 5 %")).toBe("5 %");
    expect(labelPercent(pct("0.249"), "at 0.25 %")).toBe("0.25 %");
    expect(labelPercent(pct("0.0098"), null)).toBe("0.0098 %");
  });
  it("what was weighed, when it is far from the % you gave", () => {
    expect(labelPercent(pct("7.81"), "at 10 %")).toBe("7.8 %");
  });
});

describe("a batch's print text, kept apart (2026-11-24)", () => {
  const job = (id: string): PrintJob => ({ id, savedAt: "2026-11-24T12:00:00Z", day: "2026-11-24", lines: [{ big: "Wool · 10 % in Ethanol", small: "CAS 91079-01-5 · 2026-11-24" }] });
  it("reads back what it wrote, and nothing that is not a job", () => {
    expect(parseJobs(JSON.stringify([job("a"), { id: 3 }, null]))).toEqual([job("a")]);
    expect(parseJobs("not json")).toEqual([]);
    expect(parseJobs(null)).toEqual([]);
  });
  it("puts the newest first and keeps the last ones", () => {
    let list: PrintJob[] = [];
    for (let i = 0; i < KEEP + 5; i++) list = withJob(list, job(String(i)));
    expect(list.length).toBe(KEEP);
    expect(list[0].id).toBe(String(KEEP + 4));
  });
  it("is the label page's text: «big | small», one a line", () => {
    expect(jobText(job("a"))).toBe("Wool · 10 % in Ethanol | CAS 91079-01-5 · 2026-11-24");
    expect(linesOf({ code: "", title: "Wool", strength: "10 % in Ethanol", footer: "2026-11-24", cas: "", date: "" })).toEqual({ big: "Wool · 10 % in Ethanol", small: "2026-11-24" });
  });
});

describe("kindOf (Labels › Materials and Formulas, 2026-12-01)", () => {
  const at = (lines: PrintJob["lines"], kind?: PrintJob["kind"]): PrintJob => ({ id: "x", savedAt: "2026-12-01T00:00:00Z", day: null, lines, ...(kind ? { kind } : {}) });
  it("takes the kind a job was kept with", () => {
    expect(kindOf(at([{ big: "Wool · 10 %", small: "Test" }], "dilution"))).toBe("dilution");
    expect(kindOf(at([{ big: "Lejía v3", small: "" }], "formula"))).toBe("formula");
  });
  it("tells an old job by its lines: test labels say «Test <day>»", () => {
    expect(kindOf(at([{ big: "Lejía v3 · 20 %", small: "Test 2026-11-26 · 10.000 g" }]))).toBe("formula");
    expect(kindOf(at([{ big: "Wool Absolute · 10 %", small: "CAS 8031-44-6 · 2026-11-24" }]))).toBe("dilution");
    expect(kindOf(at([]))).toBe("dilution");
  });
});

describe("earlierBatches", () => {
  const bottle = (id: string, savedAt: string | null, day: string | null, big: string) => ({ id, savedAt, day, line: { big, small: day ?? "" } });
  it("makes one batch per upload, as it came in, newest first, and leaves the kept days out", () => {
    const got = earlierBatches([
      bottle("a", "2026-10-20 17:01:23.562873+00", "2026-08-04", "Vetiver · 10 %"),
      bottle("e", "2026-10-20 17:01:23.562873+00", "2026-10-08", "Ambrox · 10 %"),
      bottle("f", "2026-11-11T01:58:12.039Z", "2026-11-11", "Iso E · 10 %"),
      bottle("g", "2026-11-11T01:58:12.076Z", "2026-11-11", "Hedione · 10 %"),
      bottle("b", "2026-11-25T21:16:53.755Z", "2026-11-25", "Cinnamalva · 10 %"),
      bottle("c", null, null, "Rose · 1 %"),
    ]);
    expect(got.map((b) => [b.savedAt, b.from, b.to, b.ids])).toEqual([
      ["2026-11-11T01:58:00.000Z", "2026-11-11", "2026-11-11", ["g", "f"]],
      ["2026-10-20T17:01:00.000Z", "2026-08-04", "2026-10-08", ["e", "a"]],
      [null, null, null, ["c"]],
    ]);
  });
});
