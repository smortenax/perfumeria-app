import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { type Catalog, type CatalogMaterial, type Dilution, type MaterialFields, NO_EVOLUTION, NO_PHYSICAL } from "../db/catalog";
import { paletteMarkdown, paletteMaterials, paletteOf } from "./palette-export";
import { paletteHtml, paletteRows, shortText } from "./palette-page";

/**
 * «Exportar paleta» (the user, 2026-10-15) and what counts as yours (the user, 2026-12-05: «hay algún
 * material que simplemente no tengo … cortar duplicados como salicilato de bencilo»).
 */

const FIELDS: MaterialFields = {
  solvent: false, aliases: [], cas: null, otherCas: [], species: null, part: null, process: null, chemotype: null, inci: null,
  origin: null, abbreviation: null, abbreviationOrigin: null, categoryId: null, form: null, basedOnId: null, grade: null, supplier: null,
  product: null, productUrl: null, lot: null, purchasedOn: null, originRegion: null, status: null, purity: null, house: null, code: null, odorTarget: null, synthesis: null, isomers: null, family: null,
  color: null, familyDetail: null, facets: null, tier: null, tenacityHours: null, tenacitySource: null, strengthSource: null, impact: null, impactSource: null, evolution: NO_EVOLUTION,
  strength: null, threshold: null, diffusion: null, blendEffect: null, role: null, recommendedDilution: null, cost: null, handling: null,
  physical: NO_PHYSICAL, notes: null, sources: null, confidence: null, disputedFields: [], ifraUnverified: null,
};
const m = (id: string, name: string, extra: Partial<CatalogMaterial> = {}): CatalogMaterial => ({
  ...FIELDS, id, ownerId: "me", name, kind: "molecule", components: [], regulations: [], doses: [], descriptors: [], relations: [], references: [], ...extra,
});
const bottle = (id: string, fraction: Ratio, extra: Partial<Dilution> = {}): Dilution => ({
  id, fraction, solvent: null, madeOn: null, description: null, label: null, materialMassUg: null, sourceDilutionId: null, archivedAt: null, diluents: [], ...extra,
});
const catalogOf = (materials: CatalogMaterial[], dilutions: Record<string, Dilution[]> = {}, have: string[] = []) =>
  ({ materials: new Map(materials.map((x) => [x.id, x])), have: new Set(have), dilutions: new Map(Object.entries(dilutions)) }) as unknown as Catalog;

describe("the palette of your materials", () => {
  it("lists yours, not the common ones nor your frozen formulas, in order, two of one name by their shop", () => {
    const catalog = catalogOf(
      [
        m("c", "Hedione", { ownerId: null }),
        m("1", "Iso E Super"),
        m("2", "Hedione", { supplier: "Perfumiarz" }),
        m("3", "Hedione", { supplier: "Fraterworks" }),
        m("4", "Base ambarada casera", { kind: "provisional" }),
        m("5", "Corazón", { kind: "frozen" }),
      ],
      {},
      ["4"],
    );
    expect(paletteOf(catalog)).toEqual(["Base ambarada casera", "Hedione (Fraterworks)", "Hedione (Perfumiarz)", "Iso E Super"]);
  });

  it("leaves out what you do not have: a provisional name from a formula, a diluent, what is used up", () => {
    const catalog = catalogOf(
      [
        m("bs1", "Benzyl salicylate", { kind: "provisional" }),
        m("bs2", "Benzyl salicylate", { kind: "provisional" }),
        m("asph", "asph", { kind: "provisional" }),
        m("dpg", "DPG (dipropylene glycol)", { solvent: true }),
        m("old", "Rose Crystals", { status: "archived" }),
        m("gone", "Calone", { status: "depleted" }),
        m("low", "Hedione", { status: "running_low" }),
      ],
      { asph: [bottle("d1", Ratio.of(1, 10))] },
    );
    const { kept, left } = paletteMaterials(catalog);
    expect(kept.map((x) => x.id)).toEqual(["asph", "low"]);
    expect(left.map((l) => [l.material.id, l.why])).toEqual([
      ["bs1", "only-in-formulas"],
      ["bs2", "only-in-formulas"],
      ["gone", "used-up"],
      ["dpg", "diluent"],
      ["old", "used-up"],
    ]);
  });

  it("brings in the common ones you marked «I have it», unless a version of yours stands for them", () => {
    const catalog = catalogOf(
      [m("c1", "Peomosa", { ownerId: null }), m("c2", "Ambrox", { ownerId: null }), m("v2", "Ambrox", { basedOnId: "c2" }), m("c3", "Calone", { ownerId: null })],
      {},
      ["c1", "c2"],
    );
    expect(paletteOf(catalog)).toEqual(["Ambrox", "Peomosa"]);
  });

  it("keeps one of two with the same name, shop and product: the one with bottles", () => {
    const shop = { supplier: "Maese Lab", product: "Aceite Esencial de Artemisa" };
    const catalog = catalogOf([m("a", "Mugwort", shop), m("b", "Mugwort", shop)], { b: [bottle("d", Ratio.of(1, 10))] });
    const selection = paletteMaterials(catalog);
    expect(selection.kept.map((x) => x.id)).toEqual(["b"]);
    expect(selection.left).toEqual([{ material: catalog.materials.get("a"), why: "duplicate", of: catalog.materials.get("b") }]);
    expect(paletteMarkdown(selection, new Date("2026-12-05T12:00:00Z"))).toBe(
      "# My palette\n\n1 material · 2026-12-05\n\n- Mugwort\n\n## Left out (1)\n\n- Mugwort · the same as «Mugwort» (same name, shop and product)\n",
    );
  });

  it("as Markdown: a title, how many and when, one line each", () => {
    const catalog = catalogOf([m("a", "A"), m("b", "B")]);
    expect(paletteMarkdown(paletteMaterials(catalog), new Date("2026-10-15T12:00:00Z"))).toBe("# My palette\n\n2 materials · 2026-10-15\n\n- A\n- B\n");
  });
});

describe("the palette page to share", () => {
  const catalog = catalogOf(
    [
      m("dpg", "DPG (dipropylene glycol)", { solvent: true, abbreviation: "DPG" }),
      m("c", "Ionone alpha", { ownerId: null, cas: "127-41-3", family: "floral", tier: "heart_base", facets: "violet, woody", impact: 6, tenacityHours: Ratio.of(112) }),
      m("v", "Alpha ionone", { basedOnId: "c" }),
      m("g", "Guaiacol", { cas: "90-05-1", descriptors: [{ id: "x", source: "web", text: "Glooshi: a curl of dry campfire smoke" }] }),
    ],
    {
      v: [
        bottle("d1", Ratio.of(1, 10), { label: "de fábrica, al 10 %", diluents: [{ id: "x", diluentId: "dpg", massUg: null, fraction: Ratio.of(9, 10) }] }),
        bottle("d2", Ratio.of(1, 100), { label: "al 1 %", sourceDilutionId: "d1" }),
      ],
      g: [bottle("d3", Ratio.of(1, 100), { solvent: "Ethanol" }), bottle("d4", Ratio.of(1, 10), { label: "de fábrica", archivedAt: "2026-11-01" })],
    },
  );

  it("one row a material: what your version leaves empty from its common one, how it came if diluted (not your dilutions), the smell in a few words", () => {
    expect(paletteRows(catalog, paletteMaterials(catalog))).toEqual([
      { name: "Alpha ionone", cas: "127-41-3", family: "floral", tier: "heart_base", hours: 112, impact: 6, description: "violet, woody", asItCame: "10 % DPG" },
      { name: "Guaiacol", cas: "90-05-1", family: null, tier: null, hours: null, impact: null, description: "a curl of dry campfire smoke", asItCame: null },
    ]);
  });

  it("cuts a long description at a word", () => {
    expect(shortText("one two three four", 12)).toBe("one two…");
    expect(shortText("short", 12)).toBe("short");
  });

  it("is one page with its data and its script, and nothing in the data can close the script", () => {
    const html = paletteHtml([{ name: "</script><b>", cas: null, family: null, tier: null, hours: null, impact: null, description: "", asItCame: null }], new Date("2026-12-05T12:00:00Z"));
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("1 material · 2026-12-05");
    expect(html).toContain("--surface-raised");
    expect(html).not.toContain("</script><b>");
    expect(html.match(/<\/script>/g)?.length).toBe(2);
  });

  it("writes the list in the page, grouped by family, so it reads where scripts do not run (the iPhone's Files)", () => {
    const html = paletteHtml(paletteRows(catalog, paletteMaterials(catalog)), new Date("2026-12-05T12:00:00Z"));
    expect(html.match(/class="pp-row"/g)?.length).toBe(2);
    expect(html).toContain('<span class="pp-name">Alpha ionone</span>');
    expect(html).toContain("5 days");
    expect(html).toContain("Comes at 10 % DPG");
    expect(html).toMatch(/Floral <small>1<\/small>[\s\S]*No family <small>1<\/small>/);
    expect(html).toContain('id="pp-tools" hidden');
  });
});
