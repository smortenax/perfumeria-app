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

// Count active pours, and carry the event ids for matching the visible history frame.
export const PAD_SQL = `
  SELECT a.id, a.material_id, a.dilution_id
  FROM formula_events a
  LEFT JOIN formula_events r ON r.target = a.id AND r.kind = 'remove' AND r.formula_id = a.formula_id
  WHERE a.kind = 'add' AND a.owner_id = ? AND a.material_id IS NOT NULL AND r.id IS NULL
  ORDER BY a.created_at DESC, a.id DESC`;

export function padUsage(rows: readonly { id: string; material_id: string; dilution_id: string | null }[]) {
  const counts = new Map<string, number>();
  const bottles = new Map<string, string>();
  for (const row of rows) {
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
