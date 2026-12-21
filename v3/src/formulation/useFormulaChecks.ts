import { useEffect, useRef, useState } from "react";
import { compose } from "../core/compose";
import { checkIfra } from "../core/ifra";
import { loadFormula } from "../db/formulas";
import type { LocalDatabase } from "../db/local/database";
import { type FamilyShare, familyShares } from "../families/bar";
import type { GlossaryData } from "../db/useGlossary";
import { type IfraLabel, ifraLabel } from "./ifra-label";

export interface FormulaCheck {
  readonly families: readonly FamilyShare[];
  readonly ifra: IfraLabel;
}

/** Each formula's steps, as a stamp: it changes when one of its steps is written. */
const STAMPS_SQL = "SELECT formula_id AS id, count(*) AS n, max(id) AS last FROM formula_events GROUP BY formula_id";

/**
 * Each formula asked for, composed and checked as the bench does (F2, F20), again when one of its own
 * steps is written: a pour on the bench reads that formula again, not all of them (2026-12-21, adding
 * took 20-30 s). Hidden (`active` false), it waits, and catches up when shown. A formula that cannot be
 * read (a material not yet in the copy) is left out, not guessed.
 */
export function useFormulaChecks(local: LocalDatabase, data: GlossaryData, ids: readonly string[], active = true): ReadonlyMap<string, FormulaCheck> {
  const [checks, setChecks] = useState<ReadonlyMap<string, FormulaCheck>>(new Map());
  const [stamps, setStamps] = useState<ReadonlyMap<string, string> | null>(null);
  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    local.powerSync.watch(
      STAMPS_SQL,
      [],
      { onResult: (r) => setStamps(new Map(((r.rows?._array ?? []) as { id: string; n: number; last: string }[]).map((x) => [x.id, `${x.n}:${x.last}`]))) },
      { signal: abort.signal },
    );
    return () => abort.abort();
  }, [local, active]);
  // What each formula was checked at; the catalog or IFRA changing checks them all again.
  const done = useRef<{ data: GlossaryData | null; at: Map<string, string>; checks: Map<string, FormulaCheck> }>({ data: null, at: new Map(), checks: new Map() });
  const key = ids.join(",");
  useEffect(() => {
    if (!active || !stamps) return;
    if (done.current.data !== data) done.current = { data, at: new Map(), checks: new Map() };
    const cache = done.current;
    const wanted = key.split(",").filter((id) => id);
    const stale = wanted.filter((id) => !cache.at.has(id) || cache.at.get(id) !== (stamps.get(id) ?? ""));
    const show = () => setChecks(new Map(wanted.flatMap((id) => (cache.checks.has(id) ? [[id, cache.checks.get(id)!] as const] : []))));
    if (stale.length === 0) return show();
    let live = true;
    void Promise.all(
      stale.map((id) =>
        loadFormula(local.db, data.catalog, local.userId, id).then(
          (formula) => {
            const composition = compose(formula);
            cache.checks.set(id, {
              families: familyShares(composition.aromaticParts, data.catalog),
              ifra: ifraLabel(checkIfra(formula, data.ifra), !composition.aromaticUg.isZero()),
            });
            cache.at.set(id, stamps.get(id) ?? "");
          },
          () => {
            cache.checks.delete(id);
          },
        ),
      ),
    ).then(() => {
      if (live && done.current === cache) show();
    });
    return () => {
      live = false;
    };
  }, [key, stamps, local, data, active]);
  return checks;
}
