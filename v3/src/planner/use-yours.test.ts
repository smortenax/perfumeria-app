import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import { pickOptionsOf } from "../db/material-search";
import type { PlanRow } from "../db/plans";
import { swapsOf } from "./UseYours";

const m = (id: string, name: string, extra: object = {}) => [id, { id, name, kind: "base", ownerId: null, basedOnId: null, aliases: [], otherCas: [], status: null, supplier: null, product: null, ...extra }] as const;
const catalog = {
  materials: new Map([
    m("vera", "Veramoss"),
    m("myvera", "Veramoss", { ownerId: "me", basedOnId: "vera", supplier: "Maese Lab" }),
    m("lab", "Rockrose labdanum"),
    m("lab-es", "Láudano de jara", { ownerId: "me", basedOnId: "lab", supplier: "Maese Lab" }),
    m("lab-ma", "Láudano de jara", { ownerId: "me", basedOnId: "lab", supplier: "Harrison Joseph" }),
    m("cedar", "Atlas cedarwood"),
  ]),
  dilutions: new Map(),
  have: new Set(),
} as unknown as Catalog;
const row = (materialId: string): PlanRow => ({ id: `r-${materialId}`, materialId, parts: Ratio.ZERO, shape: null, position: 0, groupName: null, massUg: null, dilutionId: null });

describe("your own version stands for the common one (2026-12-11)", () => {
  it("a picker offers yours, found by the common's name, and not the common one", () => {
    const options = pickOptionsOf(catalog, () => true);
    expect(options.map((o) => o.id).sort()).toEqual(["cedar", "lab-es", "lab-ma", "myvera"]);
    expect(options.find((o) => o.id === "lab-es")!.search).toContain("rockrose");
  });

  it("a common one with bottles of yours of its own stays in the picker", () => {
    const withBottle = { ...catalog, dilutions: new Map([["vera", [{ id: "b", archivedAt: null }]]]) } as unknown as Catalog;
    expect(pickOptionsOf(withBottle, () => true).some((o) => o.id === "vera")).toBe(true);
  });

  it("a plan line on the common one goes to yours; with several, you pick", () => {
    const swaps = swapsOf(catalog, [row("vera"), row("lab"), row("cedar")]);
    expect(swaps.map((s) => [s.row.materialId, s.to?.id ?? null])).toEqual([["vera", "myvera"], ["lab", null]]);
    expect(swaps[1].choices).toEqual(["Láudano de jara (Harrison Joseph)", "Láudano de jara (Maese Lab)"]);
  });
});
