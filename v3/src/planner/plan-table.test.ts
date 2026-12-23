import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { type Catalog, type CatalogMaterial, type MaterialFields, NO_EVOLUTION, NO_PHYSICAL } from "../db/catalog";
import { indexCatalog } from "../db/search";
import { matchPlanLine } from "../import/plan-match";
import { onTopOf, proposeBottle, templateFromRows, templateFromText, withVariant, type TemplateLine } from "./plan-table";

/** A formula template as a table (2026-12-21): materials, variant, bottle and amount, for the bench's plan steps. */

const FIELDS: MaterialFields = {
  solvent: false, aliases: [], cas: null, otherCas: [], species: null, part: null, process: null, chemotype: null, inci: null,
  origin: null, abbreviation: null, abbreviationOrigin: null, categoryId: null, form: null, basedOnId: null, grade: null, supplier: null,
  product: null, productUrl: null, lot: null, purchasedOn: null, originRegion: null, status: null, purity: null, house: null, code: null, odorTarget: null, synthesis: null, isomers: null, family: null,
  color: null, familyDetail: null, facets: null, tier: null, tenacityHours: null, tenacitySource: null, strengthSource: null, impact: null, impactSource: null, evolution: NO_EVOLUTION,
  strength: null, threshold: null, diffusion: null, blendEffect: null, role: null, recommendedDilution: null, cost: null, handling: null,
  physical: NO_PHYSICAL, notes: null, sources: null, confidence: null, disputedFields: [], ifraUnverified: null,
};
const m = (id: string, name: string, extra: Partial<CatalogMaterial> = {}): CatalogMaterial => ({
  ...FIELDS, id, ownerId: null, name, kind: "natural", components: [], regulations: [], doses: [], descriptors: [], relations: [], references: [], ...extra,
});
const ME = "me";
const bottle = (id: string, fraction: Ratio, madeOn: string, diluentId = "dpg", label: string | null = null) => ({
  id, fraction, solvent: null, madeOn, description: null, label, materialMassUg: null, sourceDilutionId: null, archivedAt: null,
  diluents: [{ id: `${id}-d`, diluentId, massUg: null, fraction: Ratio.ONE.sub(fraction) }],
});
const materials = [
  m("labdanum", "Labdanum absolute"),
  m("lab-maese", "Labdanum absolute (Maese)", { ownerId: ME, basedOnId: "labdanum", supplier: "Maese Lab", origin: "Spain" }),
  m("lab-morocco", "Labdanum absolute (Morocco)", { ownerId: ME, basedOnId: "labdanum", origin: "Morocco" }),
  m("tolu", "Tolu balsam", { ownerId: ME }),
  m("dpg", "DPG (dipropylene glycol)", { solvent: true, abbreviation: "DPG" }),
  m("ipm", "IPM (isopropyl myristate)", { solvent: true, abbreviation: "IPM" }),
];
const catalog = {
  materials: new Map(materials.map((x) => [x.id, x])),
  have: new Set<string>(),
  categories: new Map(),
  dilutions: new Map([["tolu", [bottle("t10", Ratio.of(99, 1000), "2026-11-01"), bottle("t10ipm", Ratio.of(1, 10), "2026-11-05", "ipm"), bottle("t1", Ratio.of(1, 100), "2026-11-02")]]]),
} as unknown as Catalog;
const index = indexCatalog(catalog);

describe("reading a template table", () => {
  it("reads a Spanish sheet pasted with tabs: material, variant, % of the bottle, diluent and mg, with a decimal comma", () => {
    const r = templateFromText(["Prueba Navidad", "Material\tVariante\t% frasco\tDiluyente\tmg", "Láudano\tMaese\t\t\t120,5", "Tolu balsam\t\t10 %\tDPG\t40", "", "Total\t\t\t\t160,5"].join("\n"), "andreu-v4");
    if (!r.ok) throw new Error(r.problem);
    expect(r.plan.name).toBe("andreu-v4");
    expect(r.plan.lines).toHaveLength(2);
    const [laudano, tolu] = r.plan.lines;
    expect([laudano.material, laudano.template.variant, laudano.template.bottle, laudano.template.massUg]).toEqual(["Láudano", "Maese", { kind: "asHad" }, 120_500n]);
    expect([tolu.template.bottle, tolu.template.diluent, tolu.template.massUg]).toEqual([{ kind: "percent", fraction: Ratio.of(1, 10), text: "10" }, "DPG", 40_000n]);
  });

  it("reads CSV in English, grams too, and a Spanish CSV with semicolons", () => {
    const en = templateFromText("material,bottle %,g,group\nTolu balsam,1,0.25,base\n");
    if (!en.ok) throw new Error(en.problem);
    expect([en.plan.lines[0].template.massUg, en.plan.lines[0].group]).toEqual([250_000n, "base"]);
    const es = templateFromText("Material;%;Cantidad (mg)\nTolu balsam;1;12,3\n");
    if (!es.ok) throw new Error(es.problem);
    expect(es.plan.lines[0].template.massUg).toBe(12_300n);
  });

  it("a row without amount is said at the scale; what is not read says so, and is never taken as neat or as 0", () => {
    const r = templateFromRows([["Material", "%", "mg"], ["Tolu balsam", "", ""], ["Tolu balsam", "diez", "abc"], ["Tolu balsam", "puro", "5"]]);
    if (!r.ok) throw new Error(r.problem);
    expect(r.plan.lines.map((l) => [l.template.massUg, l.templateProblem])).toEqual([[null, null], [null, "bottle"], [5000n, null]]);
    expect(r.plan.lines[1].template.bottle).toBeNull();
  });

  it("refuses a table without a «Material» column, or without rows", () => {
    expect(templateFromText("name,mg\nx,1")).toEqual({ ok: false, problem: "no-material" });
    expect(templateFromText("Material,mg\n")).toEqual({ ok: false, problem: "no-lines" });
  });
});

describe("a template line against your materials and bottles", () => {
  const lineOf = (material: string, variant: string | null): TemplateLine => ({
    index: 1, material, materialId: null, cas: null, parts: null, shape: null, group: null, problem: null,
    template: { variant, bottle: { kind: "asHad" }, diluent: null, massUg: null }, templateProblem: null,
  });
  const match = (material: string, variant: string | null) => {
    const l = lineOf(material, variant);
    return withVariant(matchPlanLine(l, catalog, index, ME), variant, catalog, index, ME);
  };

  it("the variant picks which of your versions it is: supplier or origin", () => {
    expect(matchPlanLine(lineOf("Labdanum absolute", null), catalog, index, ME).status).toBe("doubtful");
    expect([match("Labdanum absolute", "Maese").status, match("Labdanum absolute", "Maese").candidates[0].id]).toEqual(["found", "lab-maese"]);
    expect(match("Labdanum absolute", "Morocco").candidates[0].id).toBe("lab-morocco");
  });

  it("a variant none of them says leaves the line for you to choose", () => {
    expect(match("Tolu balsam", "Siam").status).toBe("doubtful");
    expect(match("Tolu balsam", null).status).toBe("found");
  });

  const row = (pct: string | null, diluent: string | null = null) => ({
    variant: null,
    bottle: pct === null ? ({ kind: "asHad" } as const) : { kind: "percent" as const, fraction: Ratio.fromDecimal(pct).div(Ratio.of(100)), text: pct },
    diluent,
    massUg: null,
  });

  it("proposes the bottle: as you have it, the closest %, the one in the diluent named; never one twice away", () => {
    expect(proposeBottle(catalog, "tolu", row(null))).toEqual({ dilutionId: null, off: false });
    expect(proposeBottle(catalog, "tolu", row("1"))).toEqual({ dilutionId: "t1", off: false });
    expect(proposeBottle(catalog, "tolu", row("10"))).toEqual({ dilutionId: "t10ipm", off: false });
    expect(proposeBottle(catalog, "tolu", row("10", "DPG"))).toEqual({ dilutionId: "t10", off: true });
    expect(proposeBottle(catalog, "tolu", row("25")).dilutionId).toBeUndefined();
    expect(proposeBottle(catalog, "tolu", { ...row(null), bottle: null }).dilutionId).toBeUndefined();
  });

  it("a row that says pure tells when the material's own bottle came diluted (2026-12-23, Sandalmysore)", () => {
    const read = templateFromText("Material,% frasco,mg\nTolu balsam,puro,5\nTolu balsam,,5\nTolu balsam,100,5\n");
    if (!read.ok) throw new Error(read.problem);
    const [pure, asHad, hundred] = read.plan.lines.map((l) => l.template);
    const factory = { ...catalog, dilutions: new Map([["tolu", [bottle("f50", Ratio.of(1, 2), "2026-11-01", "dpg", "de fábrica, al 50 %")]]]) } as unknown as Catalog;
    expect(proposeBottle(factory, "tolu", pure)).toEqual({ dilutionId: "f50", off: true, notPure: true });
    expect(proposeBottle(factory, "tolu", hundred).notPure).toBe(true);
    expect(proposeBottle(factory, "tolu", asHad)).toEqual({ dilutionId: "f50", off: false });
    // It came neat: pure is what it takes, and there is nothing to say.
    expect(proposeBottle(catalog, "tolu", pure)).toEqual({ dilutionId: null, off: false });
  });
});

describe("a template on top of what is weighed (2026-12-21)", () => {
  it("asks for what the formula has, in the line's bottle, plus the file's amount", () => {
    // 50 mg pure already in; the line is 131 mg of a 10 % bottle: 500 mg of that bottle carry the 50, plus 131.
    expect(onTopOf(131000n, Ratio.of(50000n), Ratio.fromDecimal("0.1"))).toBe(631000n);
    expect(onTopOf(131000n, Ratio.of(1n), Ratio.fromDecimal("0.3"))).toBe(131004n);
    expect(onTopOf(131000n, undefined, Ratio.ONE)).toBe(131000n);
    expect(onTopOf(131000n, Ratio.of(5n), null)).toBe(131000n);
  });
});
