import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { NewEvent } from "../db/formulas";
import type { PlanRow } from "../db/plans";

/**
 * «In the same bottle» (2026-12-11; the user: «si lo utilizo en el mismo bote, habrá que tener en cuenta la mezcla que ya
 * hay … o si selecciono que no voy a utilizarlo, pues que no me tenga en cuenta lo que ya he pesado»): what the plan's lines
 * weighed goes into the new formula as poured, each from its bottle, so the steps ask only for the rest and the
 * composition (and IFRA) counts it. A line with no mass, or from a bottle whose diluents the app does not know, is left
 * out and listed: it is weighed again.
 */
export function planPours(catalog: Catalog, rows: readonly PlanRow[]): { readonly pours: NewEvent[]; readonly left: string[] } {
  const pours: NewEvent[] = [];
  const left: string[] = [];
  for (const r of rows) {
    if (r.massUg === null || r.massUg <= 0n) continue;
    if (r.dilutionId === null) {
      pours.push({ kind: "add", materialId: r.materialId, massUg: r.massUg, fraction: Ratio.ONE, diluentId: null });
      continue;
    }
    const bottle = catalog.dilutions.get(r.materialId)?.find((d) => d.id === r.dilutionId);
    const [first, second, ...more] = bottle?.diluents ?? [];
    if (!bottle || (!first && !bottle.fraction.eq(Ratio.ONE))) {
      left.push(r.materialId);
      continue;
    }
    pours.push({
      kind: "add",
      materialId: r.materialId,
      massUg: r.massUg,
      fraction: bottle.fraction,
      diluentId: first?.diluentId ?? null,
      // The first diluent takes what is left, as the add bar pours a bottle (bench/plan-pour.ts).
      ...(second ? { secondDiluent: { materialId: second.diluentId, fraction: second.fraction } } : {}),
      ...(more.length ? { moreDiluents: more.map((d) => ({ materialId: d.diluentId, fraction: d.fraction })) } : {}),
      dilutionId: bottle.id,
    });
  }
  return { pours, left };
}
