import { Ratio } from "../core/arith/ratio";
import type { Catalog, CatalogMaterial, Family } from "../db/catalog";
import type { PlanRow } from "../db/plans";
import { familyOf } from "../families/palette";
import { defaultShape, type PlanLine, type ShapeId } from "./profile";

/** A field of a material, or of the one it is based on: your version says only what it changes. */
function inherited<K extends keyof CatalogMaterial>(catalog: Catalog, material: CatalogMaterial, key: K): CatalogMaterial[K] | null {
  let m: CatalogMaterial | undefined = material;
  for (let i = 0; m && i < 10; i++) {
    if (m[key] !== null && m[key] !== undefined) return m[key];
    m = m.basedOnId ? catalog.materials.get(m.basedOnId) : undefined;
  }
  return null;
}

/** A plan line as the planner reads it, with what it shows beside: its default shape and whether the user picked another. */
export interface ShownLine extends PlanLine {
  readonly rowId: string;
  readonly picked: ShapeId | null;
  readonly fallback: ShapeId | null;
  /** The group an imported plan put it in (V3-100): only shown. */
  readonly group: string | null;
  /** Weighed on the scale (2026-12-10): what it said, in micrograms of its bottle; null in drops or not yet weighed. */
  readonly massUg: bigint | null;
  /** The bottle it is weighed from; null for the material as you have it. */
  readonly dilutionId: string | null;
  /** The bottle's pure matter (1 as you have it); null when the bottle is no longer in the copy. */
  readonly fraction: Ratio | null;
  /** In a weighed plan, what it still lacks to count: its mass, or a bottle that is there. null when it counts. */
  readonly pending: "mass" | "bottle" | null;
}

/**
 * A plan is weighed (2026-12-10) unless it counts drops: then some line has drops and none has a mass. An empty plan,
 * and one whose lines were all added to weigh, is weighed.
 */
export const isWeighedPlan = (rows: readonly Pick<PlanRow, "massUg" | "parts">[]): boolean =>
  rows.some((r) => r.massUg !== null) || !rows.some((r) => r.parts.sign() > 0);

/** The bottle's pure matter: 1 for the material as you have it; null for a bottle that is not among the material's. */
export function fractionOf(catalog: Catalog, materialId: string, dilutionId: string | null): Ratio | null {
  if (dilutionId === null) return Ratio.ONE;
  return catalog.dilutions?.get(materialId)?.find((d) => d.id === dilutionId)?.fraction ?? null;
}

const UG_PER_MG = Ratio.of(1000);

/** The plan's rows with their materials' data. A material not in the copy keeps its line, with nothing known. */
export function planLinesOf(catalog: Catalog, rows: readonly PlanRow[]): ShownLine[] {
  const weighed = isWeighedPlan(rows);
  return rows.map((r) => {
    const fraction = fractionOf(catalog, r.materialId, r.dilutionId);
    const pending = !weighed ? null : r.massUg === null ? "mass" : fraction === null ? "bottle" : null;
    // A weighed line counts by its pure matter, in mg (mass × the bottle's fraction): the parts are only relative.
    const parts = !weighed ? r.parts : pending === null ? Ratio.of(r.massUg!).mul(fraction!).div(UG_PER_MG) : Ratio.ZERO;
    const m = catalog.materials.get(r.materialId);
    const hours = m ? inherited(catalog, m, "tenacityHours") : null;
    const fallback = m
      ? defaultShape({ name: m.name, form: inherited(catalog, m, "form"), tier: inherited(catalog, m, "tier") }, hours === null ? null : Number(hours.num) / Number(hours.den))
      : null;
    const family: Family | null = m ? familyOf(catalog, m) : null;
    return {
      key: r.materialId,
      rowId: r.id,
      name: m?.name ?? "—",
      family,
      parts,
      impact: m ? inherited(catalog, m, "impact") : null,
      hours,
      shape: r.shape ?? fallback,
      picked: r.shape,
      fallback,
      group: r.groupName,
      massUg: r.massUg,
      dilutionId: r.dilutionId,
      fraction,
      pending,
    };
  });
}

/** One material, planned against weighed: each as a share of its own aromatic total. null where it is not. */
export interface Against {
  readonly key: string;
  readonly name: string;
  readonly planned: Ratio | null;
  readonly weighed: Ratio | null;
}

/**
 * What is weighed against the plan (V3-98: the plan is the formula's template): each material's share
 * of the planned parts and of the aromatic matter weighed, both exact. Solvents are left out of both.
 * Planned first, in its order; then what is weighed and was not planned.
 */
export function againstPlan(
  plan: readonly { readonly key: string; readonly name: string; readonly parts: Ratio }[],
  weighed: readonly { readonly key: string; readonly name: string; readonly massUg: Ratio; readonly solvent: boolean }[],
): Against[] {
  const planTotal = Ratio.sum(plan.map((p) => p.parts));
  const aromatic = weighed.filter((w) => !w.solvent);
  const weighedTotal = Ratio.sum(aromatic.map((w) => w.massUg));
  const massOf = new Map<string, Ratio>();
  for (const w of aromatic) massOf.set(w.key, (massOf.get(w.key) ?? Ratio.ZERO).add(w.massUg));
  const share = (x: Ratio | undefined, of: Ratio) => (x === undefined || of.isZero() ? null : x.div(of));
  const planned = plan.map((p) => ({ key: p.key, name: p.name, planned: share(p.parts, planTotal), weighed: share(massOf.get(p.key), weighedTotal) }));
  const inPlan = new Set(plan.map((p) => p.key));
  const extra = [...new Map(aromatic.filter((w) => !inPlan.has(w.key)).map((w) => [w.key, w.name])).entries()].map(([key, name]) => ({
    key,
    name,
    planned: null,
    weighed: share(massOf.get(key), weighedTotal),
  }));
  return [...planned, ...extra];
}

/** One material waiting on the bench (2026-12-10: «una especie de cola encima del buscador»), in the plan's order. */
export interface QueueItem {
  readonly materialId: string;
  readonly name: string;
  /** The bottle of the plan; null for the material as you have it. */
  readonly dilutionId: string | null;
  /** What to put of that bottle for the batch, in micrograms, exact; null for a plan in drops or a line not weighed. */
  readonly targetUg: Ratio | null;
  /** The pure matter it carries for the batch, in micrograms; null as above. */
  readonly pureUg: Ratio | null;
  /** Already poured in the formula: what it asked for (nine tenths of it, the scale's way), or anything of it in a plan in drops. */
  readonly done: boolean;
}

/** Done at nine tenths of the pure matter asked for: a pour a little short of the mark is the step done. */
const DONE_AT = Ratio.of(9n, 10n);

/**
 * The plan as a queue for the bench: each line with what to weigh, scaled to `batchUg` (the whole mixture as weighed in
 * the plan, bottles with their diluents, goes to that); null keeps the plan's own amounts. A line weighed from another
 * bottle on the bench keeps its pure matter (`targetFor`). `poured` is the pure matter of each material the formula has
 * already: the step asks for the rest (2026-12-11: a formula started in the plan's own bottle already has the plan's
 * pours in it), and is done when it has (nearly) all.
 */
export function planQueue(catalog: Catalog, rows: readonly PlanRow[], batchUg: bigint | null, poured: ReadonlyMap<string, Ratio>): QueueItem[] {
  const lines = planLinesOf(catalog, rows);
  const weighed = isWeighedPlan(rows);
  const total = Ratio.sum(lines.filter((l) => l.pending === null && l.massUg !== null).map((l) => Ratio.of(l.massUg!)));
  const k = batchUg === null || total.isZero() ? Ratio.ONE : Ratio.of(batchUg).div(total);
  return lines.map((l) => {
    const counts = weighed && l.pending === null && l.massUg !== null;
    const has = poured.get(l.key) ?? Ratio.ZERO;
    const asked = counts ? Ratio.of(l.massUg!).mul(l.fraction!).mul(k) : null;
    const rest = asked === null ? null : asked.cmp(has) > 0 ? asked.sub(has) : Ratio.ZERO;
    return {
      materialId: l.key,
      name: l.name,
      dilutionId: l.dilutionId,
      targetUg: rest === null ? null : rest.div(l.fraction!),
      pureUg: rest,
      done: has.sign() > 0 && (asked === null || has.cmp(asked.mul(DONE_AT)) >= 0),
    };
  });
}

/**
 * The step that comes (V3-148; the user, 2026-12-24: «una vez hecho una adición del material, aunque no sea la adición
 * exacta, me manda el material siguiente»). `session`: the materials poured since the bench opened, oldest first. From the
 * last of them that is in the plan, down; at the end, the ones skipped above. One poured in this session is not asked for
 * again, short or not: a click in the list brings it back. Before any pour, the first with nothing of it in, so a formula
 * opened again half done does not start over at a short one; if all have something (a plan made in its own bottle), the
 * first not done. null when nothing comes.
 */
export function nextStep(items: readonly QueueItem[], session: readonly string[], poured: ReadonlyMap<string, Ratio>): QueueItem | null {
  const visited = new Set(session);
  const open = (i: QueueItem) => !i.done && !visited.has(i.materialId);
  const last = session.filter((id) => items.some((i) => i.materialId === id)).pop();
  if (last === undefined) return items.find((i) => open(i) && !(poured.get(i.materialId)?.sign() ?? 0)) ?? items.find(open) ?? null;
  const at = items.findIndex((i) => i.materialId === last);
  return items.slice(at + 1).find(open) ?? items.slice(0, at).find(open) ?? null;
}

/** What to put of another bottle to carry the same pure matter: pure ÷ its fraction. */
export const targetFor = (pureUg: Ratio, fraction: Ratio): Ratio => pureUg.div(fraction);
