import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Formula } from "../core/model/formula";
import { DILUENTS } from "../core/model/material";
import { type Amount, type Authority, type Catalog, type CatalogMaterial, type Component, type MaterialFields, type MaterialKind, NO_EVOLUTION, NO_PHYSICAL } from "./catalog";
import type { EuAllergen } from "./eu-allergens";
import type { IfraLayer } from "./ifra-layer";
import { allergenLabel, toAllergens } from "./to-allergens";

/**
 * The EU's allergens of a finished perfume (Annex III, Regulation (EU) 2023/1545): declared above
 * 0,001 % of the final batch, largest first, wherever they come from. The user, 2026-12-04: «una
 * función que te calcule exactamente los alérgenos que se tienen que declarar».
 */

const pct = (text: string) => Ratio.fromDecimal(text).div(Ratio.of(100n));
const FIELDS: MaterialFields = {
  solvent: false, aliases: [], cas: null, otherCas: [], species: null, part: null, process: null, chemotype: null, inci: null,
  origin: null, abbreviation: null, abbreviationOrigin: null, categoryId: null, form: null, basedOnId: null, grade: null, supplier: null,
  product: null, productUrl: null, lot: null, purchasedOn: null, originRegion: null, status: null, purity: null, house: null, code: null, odorTarget: null, synthesis: null, isomers: null, family: null,
  color: null, familyDetail: null, facets: null, tier: null, tenacityHours: null, tenacitySource: null, strengthSource: null, impact: null, impactSource: null, evolution: NO_EVOLUTION,
  strength: null, threshold: null, diffusion: null, blendEffect: null, role: null, recommendedDilution: null, cost: null, handling: null,
  physical: NO_PHYSICAL, notes: null, sources: null, confidence: null, disputedFields: [], ifraUnverified: null,
};
let n = 0;
const part = (cas: string | null, name: string, amount: Amount, authority: Authority): Component => ({
  id: `c${++n}`, componentId: null, componentCas: cas, componentName: name, amount, authority, source: "test",
});
const exact = (text: string): Amount => ({ kind: "exact", value: pct(text) });
const max = (text: string): Amount => ({ kind: "max", value: pct(text) });
const material = (id: string, kind: MaterialKind, extra: Partial<CatalogMaterial> = {}): CatalogMaterial =>
  ({ ...FIELDS, id, ownerId: null, name: id, kind, components: [], regulations: [], doses: [], descriptors: [], relations: [], references: [], ...extra });
const catalogOf = (...materials: CatalogMaterial[]): Catalog => ({
  materials: new Map(materials.map((m) => [m.id, m])), categories: new Map(), have: new Set(), dilutions: new Map(), evaluations: new Map(), axes: new Map(), dataCommit: null,
});
const LAYER: IfraLayer = { standards: new Map(), byCas: new Map(), annex: [] };

const entry = (ref: string, labelName: string, cas: string[], extra: Partial<EuAllergen> = {}): EuAllergen => ({
  ref, labelName, names: [labelName], cas, kind: "substance", species: [], parts: [], leaveOn: pct("0.001"), rinseOff: pct("0.01"), source: "test", ...extra,
});
const ALLERGENS: EuAllergen[] = [
  entry("84", "Linalool", ["78-70-6"]),
  entry("88", "Limonene", ["138-86-3", "5989-27-5"]),
  entry("77", "Coumarin", ["91-64-5"]),
  entry("360", "Lavandula Oil/ Extract", ["8000-28-0"], { kind: "natural", species: ["lavandula angustifolia"], names: ["Lavandula Angustifolia Oil"] }),
  entry("347", "Cananga Odorata Oil/Extract", ["8006-81-3"], { kind: "natural", species: ["cananga odorata"], parts: ["flower"] }),
  entry("350", "Citrus Aurantium Flower Oil", ["72968-50-4", "8028-48-6"], { kind: "natural", species: ["citrus aurantium"], parts: ["flower"] }),
  entry("351", "Citrus Aurantium Peel Oil", ["72968-50-4", "8028-48-6"], { kind: "natural", species: ["citrus aurantium"], parts: ["peel"] }),
  entry("352", "Citrus Aurantium Bergamia Peel Oil", ["8007-75-8"], { kind: "natural", species: ["citrus aurantium bergamia", "citrus bergamia"] }),
];

/** A perfume of 10 g: these materials, pure, and alcohol up to the 10 g. */
function perfume(lines: ReadonlyArray<readonly [string, bigint]>): Formula {
  const used = lines.reduce((s, [, ug]) => s + ug, 0n);
  return {
    header: { name: "perfume", intention: "", container: null, workBatchUg: null, finalBatchUg: null },
    history: [
      ...lines.map(([key, ug], i) => ({ kind: "add" as const, id: `${i}`, material: { key, kind: "base" as const, name: key }, massUg: ug, fraction: Ratio.ONE, diluent: null })),
      { kind: "add", id: "alcohol", material: DILUENTS.alcohol, massUg: 10_000_000n - used, fraction: Ratio.ONE, diluent: null },
    ],
  };
}
const labelOf = (catalog: Catalog, lines: ReadonlyArray<readonly [string, bigint]>) => allergenLabel(perfume(lines), toAllergens(catalog, LAYER, ALLERGENS), ALLERGENS);

describe("the allergens of a finished perfume", () => {
  const linalool = material("Linalool", "molecule", { cas: "78-70-6" });
  const coumarin = material("Coumarin", "molecule", { cas: "91-64-5" });
  const lavender = material("Lavender oil", "natural", {
    species: "Lavandula angustifolia",
    components: [part("78-70-6", "Linalool", exact("30"), "product"), part("138-86-3", "Limonene", max("1"), "literature")],
  });

  it("declares what passes 0,001 % of the final batch, largest first, and not what stays below", () => {
    // 50 mg of linalool in 10 g: 0,5 %. 0,5 mg of coumarin: 0,005 %. 0,05 mg of coumarin would be 0,0005 %.
    const label = labelOf(catalogOf(linalool, coumarin), [["Linalool", 50_000n], ["Coumarin", 500n]]);
    expect(label.lines.map((l) => [l.name, l.sure])).toEqual([["Linalool", true], ["Coumarin", true]]);
    expect(label.text).toBe("Linalool, Coumarin");
    expect(label.lines[0].knownShare.toString()).toBe("1/200");
    expect(labelOf(catalogOf(coumarin), [["Coumarin", 50n]]).lines).toEqual([]);
  });

  it("adds up one substance from every material, and declares a listed oil and what it carries", () => {
    // 10 mg of linalool + 100 mg of lavender oil (30 mg of linalool, at most 1 mg of limonene).
    const label = labelOf(catalogOf(linalool, lavender), [["Linalool", 10_000n], ["Lavender oil", 100_000n]]);
    expect(label.lines.map((l) => l.name)).toEqual(["Lavandula Oil/ Extract", "Linalool", "Limonene"]);
    expect(label.lines[1].knownShare.toString()).toBe(Ratio.of(40_000n, 10_000_000n).toString());
    // The literature's limonene is a bound, not a certainty: declared on its worst case, marked as such.
    expect(label.lines[2].sure).toBe(false);
    expect(label.lines[1].from).toEqual(["Lavender oil", "Linalool"]);
  });

  it("finds a natural by its species and part when it has no CAS, and names apart what has no composition", () => {
    const ylang = material("Ylang extra", "natural", { species: "Cananga odorata", part: "flor" });
    const label = labelOf(catalogOf(ylang), [["Ylang extra", 20_000n]]);
    expect(label.lines.map((l) => l.name)).toEqual(["Cananga Odorata Oil/Extract"]);
    expect(label.unknown).toEqual(["Ylang extra"]);
  });

  it("tells the flower from the peel of a bitter orange that share a CAS, and bergamot from both", () => {
    const neroli = material("Neroli", "natural", { cas: "8028-48-6", species: "Citrus aurantium", part: "flower" });
    const bergamot = material("Bergamot", "natural", { species: "Citrus aurantium bergamia", part: "peel" });
    const label = labelOf(catalogOf(neroli, bergamot), [["Neroli", 2_000n], ["Bergamot", 1_000n]]);
    expect(label.lines.map((l) => l.name)).toEqual(["Citrus Aurantium Flower Oil", "Citrus Aurantium Bergamia Peel Oil"]);
  });

  it("takes a provisional material with the CAS of a listed substance as that substance", () => {
    const salicylate = material("Benzyl salicylate (provisional)", "provisional", { cas: "118-58-1" });
    const unknown = material("Something", "provisional");
    const allergens = [...ALLERGENS, entry("75", "Benzyl Salicylate", ["118-58-1"])];
    const label = allergenLabel(perfume([["Benzyl salicylate (provisional)", 5_000n], ["Something", 5_000n]]), toAllergens(catalogOf(salicylate, unknown), LAYER, allergens), allergens);
    expect(label.lines.map((l) => [l.name, l.sure])).toEqual([["Benzyl Salicylate", true]]);
    expect(label.unknown).toEqual(["Something"]);
  });

  it("does not count a molecule of the list twice through its own isomers", () => {
    const limonene = material("d-Limonene", "molecule", { cas: "5989-27-5", components: [part("138-86-3", "Limonene", exact("95"), "product")] });
    const label = labelOf(catalogOf(limonene), [["d-Limonene", 10_000n]]);
    expect(label.lines.map((l) => [l.name, l.knownShare.toString()])).toEqual([["Limonene", "1/1000"]]);
  });
});
