import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { type Catalog, type CatalogMaterial, type MaterialFields, NO_EVOLUTION, NO_PHYSICAL } from "../db/catalog";
import { againstPlan, isWeighedPlan, nextStep, planLinesOf, planQueue, type QueueItem, targetFor } from "./lines";

const FIELDS: MaterialFields = {
  solvent: false, aliases: [], cas: null, otherCas: [], species: null, part: null, process: null, chemotype: null, inci: null,
  origin: null, abbreviation: null, abbreviationOrigin: null, categoryId: null, form: null, basedOnId: null, grade: null, supplier: null,
  product: null, productUrl: null, lot: null, purchasedOn: null, originRegion: null, status: null, purity: null, house: null, code: null, odorTarget: null, synthesis: null, isomers: null, family: null,
  color: null, familyDetail: null, facets: null, tier: null, tenacityHours: null, tenacitySource: null, strengthSource: null, impact: null, impactSource: null, evolution: NO_EVOLUTION,
  strength: null, threshold: null, diffusion: null, blendEffect: null, role: null, recommendedDilution: null, cost: null, handling: null,
  physical: NO_PHYSICAL, notes: null, sources: null, confidence: null, disputedFields: [], ifraUnverified: null,
};
const material = (id: string, extra: Partial<CatalogMaterial> = {}): CatalogMaterial => ({
  ...FIELDS, id, ownerId: null, name: id, kind: "molecule", components: [], regulations: [], doses: [], descriptors: [], relations: [], references: [], ...extra,
});
const benzoin = material("Benzoin resinoid", { family: "gourmand", tier: "base", impact: 5, tenacityHours: Ratio.of(400) });
const mine = material("My benzoin", { ownerId: "me", basedOnId: "Benzoin resinoid" });
const bare = material("Bare", { kind: "provisional" });
const catalog = { materials: new Map([benzoin, mine, bare].map((m) => [m.id, m])) } as unknown as Catalog;
const row = (materialId: string, parts: number, shape: "heart" | null = null) => ({ id: `row-${materialId}`, materialId, parts: Ratio.of(parts), shape, position: 0, groupName: null, massUg: null, dilutionId: null });

describe("the plan's lines with their materials (V3-98)", () => {
  it("takes impact, hours, family and the default shape, from the material it is based on too", () => {
    const [b, m] = planLinesOf(catalog, [row("Benzoin resinoid", 6), row("My benzoin", 2, "heart")]);
    expect(b).toMatchObject({ key: "Benzoin resinoid", impact: 5, family: "gourmand", shape: "plateau", picked: null, fallback: "plateau" });
    expect(b.hours?.toString()).toBe("400");
    expect(m).toMatchObject({ impact: 5, family: "gourmand", shape: "heart", picked: "heart", fallback: "plateau" });
  });

  it("knows nothing of a material without data, and keeps a line whose material is not in the copy", () => {
    expect(planLinesOf(catalog, [row("Bare", 1)])[0]).toMatchObject({ impact: null, hours: null, shape: null, family: null });
    expect(planLinesOf(catalog, [row("gone", 1)])[0]).toMatchObject({ name: "—", impact: null, shape: null });
  });
});

describe("what is weighed against the plan", () => {
  it("compares shares of the planned parts and of the aromatic matter weighed, without solvents, and adds what was not planned", () => {
    const out = againstPlan(
      [
        { key: "a", name: "A", parts: Ratio.of(3) },
        { key: "b", name: "B", parts: Ratio.of(1) },
      ],
      [
        { key: "a", name: "A", massUg: Ratio.of(600), solvent: false },
        { key: "c", name: "C", massUg: Ratio.of(400), solvent: false },
        { key: "eth", name: "Ethanol", massUg: Ratio.of(9000), solvent: true },
      ],
    );
    expect(out.map((o) => [o.key, o.planned?.toString() ?? null, o.weighed?.toString() ?? null])).toEqual([
      ["a", "3/4", "3/5"],
      ["b", "1/4", null],
      ["c", null, "2/5"],
    ]);
  });
});

describe("a plan weighed on the scale (2026-12-10: «los miligramos en la báscula gota a gota»)", () => {
  const tenth = { id: "b10", fraction: Ratio.of(1, 10), diluents: [{ id: "x", diluentId: "dpg", massUg: null, fraction: Ratio.of(9, 10) }] };
  const withBottles = { ...catalog, dilutions: new Map([["Benzoin resinoid", [tenth]]]) } as unknown as Catalog;
  const weighed = (materialId: string, massUg: bigint | null, dilutionId: string | null = null) => ({ ...row(materialId, 0), massUg, dilutionId });

  it("is weighed when a line has a mass, or no line has drops", () => {
    expect(isWeighedPlan([])).toBe(true);
    expect(isWeighedPlan([row("Bare", 3)])).toBe(false);
    expect(isWeighedPlan([weighed("Bare", null)])).toBe(true);
    expect(isWeighedPlan([row("Bare", 3), weighed("My benzoin", 1000n)])).toBe(true);
  });

  it("counts each line by its pure matter: the mass times its bottle's fraction", () => {
    const [b, m] = planLinesOf(withBottles, [weighed("Benzoin resinoid", 40_000n, "b10"), weighed("My benzoin", 20_000n)]);
    expect(b.parts.eq(Ratio.of(4))).toBe(true); // 40 mg of the 10 % bottle: 4 mg of benzoin
    expect(m.parts.eq(Ratio.of(20))).toBe(true);
    expect(b.pending).toBeNull();
  });

  it("a line not weighed, or from a bottle that is gone, does not count, and says why", () => {
    const [a, b] = planLinesOf(withBottles, [weighed("My benzoin", null), weighed("Benzoin resinoid", 1000n, "gone")]);
    expect(a.pending).toBe("mass");
    expect(b.pending).toBe("bottle");
    expect(a.parts.isZero() && b.parts.isZero()).toBe(true);
  });

  it("goes to the bench as a queue, scaled to the batch, in the plan's order", () => {
    const rows = [weighed("Benzoin resinoid", 40_000n, "b10"), weighed("My benzoin", 60_000n), weighed("Bare", null)];
    const q = planQueue(withBottles, rows, 1_000_000n, new Map([["My benzoin", Ratio.of(600_000)]]));
    expect(q.map((i) => i.materialId)).toEqual(["Benzoin resinoid", "My benzoin", "Bare"]);
    expect(q[0].targetUg!.eq(Ratio.of(400_000))).toBe(true); // 40 of 100 mg → 400 of 1 g
    expect(q[0].pureUg!.eq(Ratio.of(40_000))).toBe(true);
    expect(q[1]).toMatchObject({ done: true });
    expect(q[2]).toMatchObject({ targetUg: null, done: false });
    // From the pure bottle instead, the same benzoin: 40 mg.
    expect(targetFor(q[0].pureUg!, Ratio.ONE).eq(Ratio.of(40_000))).toBe(true);
    expect(planQueue(withBottles, rows, null, new Map())[0].targetUg!.eq(Ratio.of(40_000))).toBe(true);
  });

  it("in the plan's own bottle, the steps ask only for the rest (2026-12-11)", () => {
    // The plan weighed 40 mg of the 10 % benzoin (4 mg pure) and 60 mg of yours; made at 1 g, the bottle has them already.
    const rows = [weighed("Benzoin resinoid", 40_000n, "b10"), weighed("My benzoin", 60_000n)];
    const q = planQueue(withBottles, rows, 1_000_000n, new Map([["Benzoin resinoid", Ratio.of(4_000)], ["My benzoin", Ratio.of(60_000)]]));
    expect(q[0].pureUg!.eq(Ratio.of(36_000))).toBe(true); // 40 mg pure asked, 4 in
    expect(q[0].targetUg!.eq(Ratio.of(360_000))).toBe(true); // 360 mg of the 10 %
    expect(q[0].done).toBe(false);
    // Made at the plan's own size, it is all in already.
    const same = planQueue(withBottles, rows, null, new Map([["Benzoin resinoid", Ratio.of(4_000)], ["My benzoin", Ratio.of(60_000)]]));
    expect(same.every((i) => i.done && i.pureUg!.isZero())).toBe(true);
  });

  it("a plan in drops goes as a queue without amounts", () => {
    expect(planQueue(catalog, [row("Bare", 3)], 1_000_000n, new Map())[0]).toMatchObject({ targetUg: null, pureUg: null });
  });
});

describe("the step that comes after a pour (V3-148)", () => {
  const item = (materialId: string, done = false): QueueItem => ({ materialId, name: materialId, dilutionId: null, targetUg: Ratio.ONE, pureUg: Ratio.ONE, done });
  const some = (...ids: string[]) => new Map(ids.map((id) => [id, Ratio.ONE] as const));
  const next = (items: QueueItem[], session: string[], poured: string[] = session) => nextStep(items, session, some(...poured))?.materialId ?? null;

  it("is the one below, though the pour was short, and never goes back up to it", () => {
    const abcd = ["a", "b", "c", "d"].map((id) => item(id));
    expect(next(abcd, [])).toBe("a");
    expect(next(abcd, ["a"])).toBe("b");
    expect(next([abcd[0], item("b", true), abcd[2], abcd[3]], ["a", "b"])).toBe("c");
    expect(next(abcd, ["a", "b", "c", "d"])).toBeNull();
  });

  it("goes on down from one poured out of order, then to the ones skipped above", () => {
    const abcd = ["a", "b", "c", "d"].map((id) => item(id));
    expect(next(abcd, ["c"])).toBe("d");
    expect(next(abcd, ["c", "d"])).toBe("a");
    expect(next(abcd, ["c", "d", "a"])).toBe("b");
  });

  it("a pour that is not in the plan does not move it, and one undone comes back", () => {
    const abc = ["a", "b", "c"].map((id) => item(id));
    expect(next(abc, ["a", "other"])).toBe("b");
    expect(next(abc, ["a"])).toBe("b"); // «b» undone: it is no longer among the session's
  });

  it("opened again half done, starts at the first with nothing in; in the plan's own bottle, at the first not done", () => {
    const abc = ["a", "b", "c"].map((id) => item(id));
    expect(next(abc, [], ["a"])).toBe("b");
    expect(next([item("a", true), item("b"), item("c")], [], ["a", "b", "c"])).toBe("b");
  });
});
