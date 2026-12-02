import type { Dilution } from "../db/catalog";
import { isFactoryBottle } from "../db/factory";
import { dilutionLabel, linesOf, type LabelMaterial } from "./content";
import type { PrintLine } from "./jobs";

/**
 * The batches of the bottles made before «Add & weigh» kept their print text (the user, 2026-12-02:
 * «añadir los batches que fueron subidos desde el repositorio directamente en los desplegables de los
 * batches de etiquetas … no generes duplicados de los que ya hay solo de las diluciones previas al
 * 25/11»). Those bottles came in batches of the migration with the day they were made, so a batch is
 * the bottles of one day. Built from the bottles themselves, never stored: nothing is duplicated, and a
 * bottle you change or archive changes its batch. Factory bottles are left out: you did not make them.
 */

/** The first day whose batches «Add & weigh» kept (jobs.ts): from it on, those are the batches. */
export const KEPT_FROM = "2026-11-25";

export interface PastBatch {
  /** The day the bottles were made, or null for those without one. */
  readonly day: string | null;
  /** The bottles, by their id (to mark them printed). */
  readonly ids: readonly string[];
  readonly lines: readonly PrintLine[];
}

export function pastBatches(
  bottles: readonly { readonly materialId: string; readonly d: Dilution }[],
  materialOf: (id: string) => LabelMaterial | undefined,
  before: string = KEPT_FROM,
): PastBatch[] {
  const byDay = new Map<string, { materialId: string; d: Dilution; title: string; lines: PrintLine }[]>();
  for (const x of bottles) {
    if (x.d.archivedAt || isFactoryBottle(x.d)) continue;
    if (x.d.madeOn && x.d.madeOn >= before) continue;
    const label = dilutionLabel(materialOf, x.materialId, x.d);
    const day = x.d.madeOn ?? "";
    const list = byDay.get(day) ?? [];
    list.push({ ...x, title: label.title, lines: linesOf(label) });
    byDay.set(day, list);
  }
  return [...byDay]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : b.localeCompare(a)))
    .map(([day, list]) => {
      const sorted = [...list].sort((a, b) => a.title.localeCompare(b.title, "es"));
      return { day: day || null, ids: sorted.map((x) => x.d.id), lines: sorted.map((x) => x.lines) };
    });
}
