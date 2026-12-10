import { useEffect, useState } from "react";
import type { LocalDatabase } from "./local/database";

/**
 * The bottle you weighed last of each material, in any formula (the user, 2026-12-10: «que te ponga el último bote utilizado
 * como default… muchas veces vas a ir utilizando el mismo repetidas veces»). It comes from what is already kept: each pour
 * says the bottle it came from (formula_events.dilution_id, V3-67), and so does each weighed plan line. Nothing new is saved.
 */
export const LAST_BOTTLES_SQL = `
  SELECT material_id, dilution_id FROM (
    SELECT material_id, dilution_id, created_at AS at FROM formula_events
      WHERE kind = 'add' AND dilution_id IS NOT NULL AND material_id IS NOT NULL
    UNION ALL
    SELECT material_id, dilution_id, updated_at AS at FROM formula_plan_lines
      WHERE dilution_id IS NOT NULL AND mass_ug IS NOT NULL AND material_id IS NOT NULL
  ) ORDER BY at DESC`;

/** The newest per material, from rows newest first. */
export function lastBottlesOf(rows: readonly { readonly material_id: string; readonly dilution_id: string }[]): Map<string, string> {
  const last = new Map<string, string>();
  for (const r of rows) if (!last.has(r.material_id)) last.set(r.material_id, r.dilution_id);
  return last;
}

export function useLastBottles(local: LocalDatabase): ReadonlyMap<string, string> {
  const [last, setLast] = useState<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    const abort = new AbortController();
    local.powerSync.watch(LAST_BOTTLES_SQL, [], { onResult: (r) => setLast(lastBottlesOf((r.rows?._array ?? []) as { material_id: string; dilution_id: string }[])) }, { signal: abort.signal });
    return () => abort.abort();
  }, [local]);
  return last;
}
