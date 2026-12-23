import type { Dilution } from "../db/catalog";
import { isFactoryBottle } from "../db/factory";
import { dilutionLabel, linesOf, type LabelMaterial, type SameNames } from "./content";
import type { PrintLine } from "./jobs";

/**
 * The batches of the bottles made before «Add & weigh» kept their print text (the user, 2026-12-02:
 * «añadir los batches que fueron subidos desde el repositorio directamente en los desplegables de los
 * batches de etiquetas … no generes duplicados de los que ya hay solo de las diluciones previas al
 * 25/11», and then «se tendran que crear como batches con el historial de como se subieron»). A batch is
 * the bottles that reached your account together: an upload of the migration writes all its rows at one
 * moment, and a save in the app writes its rows within the same minute, so the minute of created_at is
 * the batch. A bottle with no such record goes with the others made on its day. Built from the bottles
 * themselves, never stored: nothing is duplicated, and a bottle you change or archive changes its batch.
 * Factory bottles are left out: you did not make them.
 */

/** The first day whose batches «Add & weigh» kept (jobs.ts): bottles made from it on are in those. */
export const KEPT_FROM = "2026-11-25";

export interface PastBatch {
  readonly key: string;
  /** The minute they reached your account (ISO), or null for bottles without that record. */
  readonly savedAt: string | null;
  /** The first and last day they were made on. */
  readonly from: string | null;
  readonly to: string | null;
  /** The bottles, by their id (to mark them printed). */
  readonly ids: readonly string[];
  readonly lines: readonly PrintLine[];
}

/** «2026-10-20 17:01:23.56+00» (the cloud) or «2026-10-20T17:01:23.560Z» (the app) as ISO, or null. */
export function isoOf(stamp: string | null | undefined): string | null {
  if (!stamp) return null;
  const d = new Date(stamp.trim().replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function pastBatches(
  bottles: readonly { readonly materialId: string; readonly d: Dilution }[],
  materialOf: (id: string) => LabelMaterial | undefined,
  same?: SameNames,
  before: string = KEPT_FROM,
): PastBatch[] {
  type Item = { id: string; day: string | null; title: string; lines: PrintLine };
  const groups = new Map<string, { savedAt: string | null; list: Item[] }>();
  for (const x of bottles) {
    if (x.d.archivedAt || isFactoryBottle(x.d)) continue;
    if (x.d.madeOn && x.d.madeOn >= before) continue;
    const label = dilutionLabel(materialOf, x.materialId, x.d, same);
    const saved = isoOf(x.d.createdAt);
    const minute = saved ? `${saved.slice(0, 16)}:00.000Z` : null;
    const key = minute ? `saved ${minute}` : `made ${x.d.madeOn ?? ""}`;
    const g = groups.get(key) ?? { savedAt: minute, list: [] };
    g.list.push({ id: x.d.id, day: x.d.madeOn, title: label.title, lines: linesOf(label) });
    groups.set(key, g);
  }
  // The newest first; those without a record by their day, and the ones with no date at all last.
  const order = (g: { savedAt: string | null; list: Item[] }) => g.savedAt ?? g.list[0]?.day ?? "";
  return [...groups]
    .sort(([, a], [, b]) => {
      const x = order(a);
      const y = order(b);
      return x === "" ? 1 : y === "" ? -1 : y.localeCompare(x);
    })
    .map(([key, g]) => {
      const sorted = [...g.list].sort((a, b) => a.title.localeCompare(b.title, "es"));
      const days = g.list.map((x) => x.day).filter((d): d is string => !!d).sort();
      return {
        key,
        savedAt: g.savedAt,
        from: days[0] ?? null,
        to: days[days.length - 1] ?? null,
        ids: sorted.map((x) => x.id),
        lines: sorted.map((x) => x.lines),
      };
    });
}
