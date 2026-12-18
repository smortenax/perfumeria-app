import { useState } from "react";
import type { Catalog } from "../db/catalog";
import { versionsOf } from "../db/material-search";
import type { PlanRow } from "../db/plans";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { startOf } from "./bottles";

const t = texts.planner;

/** A plan line on a common material you have your own version of: the version it goes to, when there is only one. */
export interface Swap {
  readonly row: PlanRow;
  readonly common: string;
  /** Your version, when there is one; null when there are several and you choose. */
  readonly to: { readonly id: string; readonly name: string } | null;
  readonly choices: readonly string[];
}

/**
 * The lines of a plan that took a common material although you have your own (2026-12-11: the plan took the common
 * Veramoss and «Rockrose labdanum», which have no bottles, while your bottles are of your versions). Pure: what to change.
 */
export function swapsOf(catalog: Catalog, rows: readonly PlanRow[]): Swap[] {
  const inPlan = new Set(rows.map((r) => r.materialId));
  return rows.flatMap((row): Swap[] => {
    const m = catalog.materials.get(row.materialId);
    if (!m || m.ownerId !== null) return [];
    const yours = versionsOf(catalog, m.id).filter((v) => !inPlan.has(v.id));
    if (yours.length === 0) return [];
    return [{ row, common: m.name, to: yours.length === 1 ? { id: yours[0].id, name: yours[0].name } : null, choices: yours.map((v) => `${v.name}${v.supplier ? ` (${v.supplier})` : ""}`) }];
  });
}

/**
 * Says which lines are on a common material while you have your own, and moves them to yours with one click, keeping
 * what the scale said. With several of yours, it names
 * them: the line's material is changed by hand.
 */
export function UseYours(props: {
  catalog: Catalog;
  rows: readonly PlanRow[];
  lastUsed: ReadonlyMap<string, string>;
  onSwap: (rowId: string, materialId: string, dilutionId: string | null) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const swaps = swapsOf(props.catalog, props.rows);
  if (swaps.length === 0) return null;
  const auto = swaps.filter((s) => s.to !== null);
  const swapAll = async () => {
    setBusy(true);
    try {
      // A line already weighed keeps its bottle «as you have it», so what the scale said means the same; one not weighed
      // takes your bottle you weighed last, or as you have it.
      for (const s of auto) await props.onSwap(s.row.id, s.to!.id, s.row.massUg !== null ? null : startOf(props.catalog, s.to!.id, props.lastUsed.get(s.to!.id)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="use-yours" role="status">
      <p>
        <strong>{t.useYoursTitle(swaps.length)}</strong> {t.useYoursText}
      </p>
      <ul>
        {swaps.map((s) => (
          <li key={s.row.id}>{s.to ? t.useYoursLine(s.common, s.to.name) : t.useYoursSeveral(s.common, s.choices.join(", "))}</li>
        ))}
      </ul>
      {auto.length > 0 && (
        <Button variant="primary" disabled={busy} onClick={() => void swapAll()}>
          {t.useYoursGo(auto.length)}
        </Button>
      )}
    </section>
  );
}
