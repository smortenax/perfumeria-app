import type { BottleChoice } from "./bottles";
import type { Material } from "../core/model/material";
import type { CatalogEntry } from "../lib/catalog/catalog";
import { proposedWeighing } from "./assumptions";
import { percentOptions, prefsOf } from "./prefs";

export function defaultPour(material: Material, entry?: CatalogEntry) {
  const prefs = prefsOf(material.key);
  const weighing = proposedWeighing(entry, material.solvent, prefs.last !== undefined);
  const percent = material.solvent ? "100" : (weighing?.percent ?? prefs.last?.percent ?? (material.kind === "formula" ? "100" : percentOptions(prefs)[0]));
  return { prefs, weighing, percent };
}

/** Reveal the Add tab before the bar selects the bottle and focuses the quantity. */
export function chooseFromPad(material: Material, bottle: BottleChoice | undefined, reveal: () => void,
  bar: Pick<import("./AddBar").AddBarHandle, "select"> | null) {
  reveal();
  bar?.select(material, { bottle: bottle?.id ?? null, goalMg: null });
}

export interface Pour {
  readonly id: string;
  readonly material: Material;
}

interface Sources {
  pinned: readonly string[];
  adds: readonly Pour[];
  frequent: readonly string[];
  recent: readonly { key: string; date: string }[];
}

// First match owns the material, including when its group is folded.
const criteria = [
  { id: "pinned", keys: (s: Sources) => s.pinned },
  { id: "formula", keys: (s: Sources) => [...s.adds].reverse().map(a => a.material.key) },
  { id: "frequent", keys: (s: Sources) => s.frequent },
  { id: "recent", keys: (s: Sources) => [...s.recent].sort((a, b) => b.date.localeCompare(a.date)).map(b => b.key) },
] as const;

export function padGroups(sources: Sources) {
  const seen = new Set<string>();
  return criteria.map(({ id, keys }) => ({
    id, keys: keys(sources).filter(key => {
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  }));
}

export function padBottle(bottles: readonly BottleChoice[], here?: string, last?: string) {
  return bottles.find(b => b.id === here) ?? bottles.find(b => b.id === last) ?? bottles.find(b => b.factory);
}

/**
 * What the bar pours a material from when it is chosen (V3-148; the user, 2026-12-24: with a plan, «que se me ponga la
 * dirección planeada y si un caso yo lo cambio»). `planned` is the plan's bottle: an id; null, as you have it (its factory
 * bottle, or neat); undefined, the plan says nothing and the last bottle rules, as always. `missing`: the plan's bottle is
 * not among yours any more, so what is put is not the plan's, and the bar says so.
 */
export function startingBottle(bottles: readonly BottleChoice[], planned: string | null | undefined, here?: string, last?: string):
  { readonly bottle: BottleChoice | null; readonly neat: boolean; readonly missing: boolean } {
  const usual = padBottle(bottles, here, last) ?? null;
  if (planned === undefined) return { bottle: usual, neat: false, missing: false };
  if (planned === null) {
    const factory = bottles.find(b => b.factory) ?? null;
    return { bottle: factory, neat: factory === null, missing: false };
  }
  const bottle = bottles.find(b => b.id === planned);
  return { bottle: bottle ?? usual, neat: false, missing: !bottle };
}

// Count active pours, and carry the event ids for matching the visible history frame. The pours and the removals come in one
// plain scan, and a removed pour is left out here: the self-join in SQL had no index (PowerSync's tables are views) and took
// seconds with a few thousand events, on every write, so each «Add» waited for it (the user, 2026-12-21: «tarda como 40
// segundos para que se agregue»).
export const PAD_SQL = `
  SELECT id, kind, material_id, dilution_id, target
  FROM formula_events
  WHERE owner_id = ? AND ((kind = 'add' AND material_id IS NOT NULL) OR kind = 'remove')
  ORDER BY created_at DESC, id DESC`;

export function padUsage(rows: readonly { id: string; kind?: string; material_id: string | null; dilution_id: string | null; target?: string | null }[]) {
  const removed = new Set(rows.flatMap((r) => (r.kind === "remove" && r.target ? [r.target] : [])));
  const counts = new Map<string, number>();
  const bottles = new Map<string, string>();
  for (const row of rows) {
    if (row.kind === "remove" || !row.material_id || removed.has(row.id)) continue;
    counts.set(row.material_id, (counts.get(row.material_id) ?? 0) + 1);
    if (row.dilution_id) bottles.set(row.id, row.dilution_id);
  }
  return { frequent: [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!), bottles };
}

export function formulaBottles(adds: readonly Pour[], bottles: ReadonlyMap<string, string>) {
  const result = new Map<string, string>();
  for (const add of adds) {
    const id = bottles.get(add.id);
    if (id) result.set(add.material.key, id);
  }
  return result;
}
