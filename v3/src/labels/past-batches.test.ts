import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Dilution } from "../db/catalog";
import type { LabelMaterial } from "./content";
import { pastBatches } from "./past-batches";

const materials = new Map<string, LabelMaterial>([
  ["berg", { name: "Bergamot (FCF)", abbreviation: null, cas: null }],
  ["amb", { name: "Ambrox", abbreviation: null, cas: null }],
  ["dpg", { name: "DPG (dipropylene glycol)", abbreviation: null, cas: null }],
]);
const of = (id: string) => materials.get(id);
const bottle = (id: string, madeOn: string | null, over: Partial<Dilution> = {}): Dilution => ({
  id, fraction: Ratio.of(1n, 10n), solvent: null, madeOn, description: null, label: "al 10 %", materialMassUg: null,
  sourceDilutionId: null, archivedAt: null, diluents: [{ id: `${id}-d`, diluentId: "dpg", massUg: null, fraction: Ratio.of(9n, 10n) }], ...over,
});

describe("batches of the bottles made before «Add & weigh» kept them", () => {
  it("groups the bottles by day, newest first, by name within a day; none from 25 November on", () => {
    const batches = pastBatches(
      [
        { materialId: "berg", d: bottle("a", "2026-10-10") },
        { materialId: "amb", d: bottle("b", "2026-10-26") },
        { materialId: "berg", d: bottle("c", "2026-10-26") },
        { materialId: "amb", d: bottle("d", "2026-11-25") },
        { materialId: "amb", d: bottle("e", null) },
      ],
      of,
    );
    expect(batches.map((b) => [b.from, b.ids])).toEqual([
      ["2026-10-26", ["b", "c"]],
      ["2026-10-10", ["a"]],
      [null, ["e"]],
    ]);
    expect(batches[0].lines[0]).toEqual({ big: "Ambrox · 10 % in DPG", small: "2026-10-26" });
  });
  it("leaves out archived bottles and factory bottles, which you did not make", () => {
    const batches = pastBatches(
      [
        { materialId: "berg", d: bottle("a", "2026-10-10", { archivedAt: "2026-11-01" }) },
        { materialId: "amb", d: bottle("b", "2026-10-26", { label: "de fábrica, al 10 %" }) },
        { materialId: "amb", d: bottle("c", "2026-10-26", { description: "10 % en DPG — de cata, rebajado del de fábrica" }) },
      ],
      of,
    );
    expect(batches.map((b) => b.ids)).toEqual([["c"]]);
  });
  it("makes one batch per upload, as the bottles reached your account, newest first", () => {
    const batches = pastBatches(
      [
        { materialId: "berg", d: bottle("a", "2026-08-04", { createdAt: "2026-10-20 17:01:23.562873+00" }) },
        { materialId: "amb", d: bottle("b", "2026-10-08", { createdAt: "2026-10-20 17:01:23.562873+00" }) },
        { materialId: "berg", d: bottle("c", "2026-11-11", { createdAt: "2026-11-11T01:58:12.039Z" }) },
        { materialId: "amb", d: bottle("d", "2026-11-11", { createdAt: "2026-11-11T01:58:12.076Z" }) },
        { materialId: "amb", d: bottle("e", "2026-11-20", { createdAt: "2026-11-26T10:00:00.000Z" }) },
        { materialId: "amb", d: bottle("f", "2026-11-25", { createdAt: "2026-11-25T21:16:53.755Z" }) },
        { materialId: "berg", d: bottle("g", "2026-09-01") },
      ],
      of,
    );
    expect(batches.map((b) => [b.savedAt, b.from, b.to, b.ids])).toEqual([
      ["2026-11-26T10:00:00.000Z", "2026-11-20", "2026-11-20", ["e"]],
      ["2026-11-11T01:58:00.000Z", "2026-11-11", "2026-11-11", ["d", "c"]],
      ["2026-10-20T17:01:00.000Z", "2026-08-04", "2026-10-08", ["b", "a"]],
      [null, "2026-09-01", "2026-09-01", ["g"]],
    ]);
  });
});
