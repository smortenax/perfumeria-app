import { useMemo, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { LocalDatabase } from "../db/local/database";
import { useLastBottles } from "../db/last-bottles";
import { fixedRatio } from "../format/numbers";
import { texts } from "../i18n/en";
import { MassInput } from "../ui/MassInput";
import { mgToUg } from "../format/mass";
import { bottleOptions } from "./bottles";
import { againstPlan, planLinesOf, planQueue, type Against, type QueueItem } from "./lines";
import { usePlan } from "./Planner";
import "./plan-queue.css";

const t = texts.planQueue;

/** What the bench shows of its plan: weighed against it (V3-98), and its queue. */
export function usePlanOnBench(
  local: LocalDatabase,
  formulaId: string,
  catalog: Catalog,
  weighed: readonly { readonly key: string; readonly name: string; readonly massUg: Ratio; readonly solvent: boolean }[],
): { readonly plan: ReturnType<typeof usePlan>; readonly against: Against[]; readonly poured: ReadonlySet<string>; readonly lastBottles: ReadonlyMap<string, string> } {
  const plan = usePlan(local, formulaId);
  const poured = useMemo(() => new Set(weighed.filter((w) => w.massUg.sign() > 0).map((w) => w.key)), [weighed]);
  const against = useMemo(() => {
    if (plan.length === 0) return [];
    // A weighed plan counts by pure matter (planner/lines.ts); a line not weighed yet is left out, never 0.
    const lines = planLinesOf(catalog, plan).filter((l) => l.pending === null);
    return againstPlan(lines.map((l) => ({ key: l.key, name: l.name, parts: l.parts })), weighed);
  }, [plan, weighed, catalog]);
  // The bottle you weighed last of each material: the add bar starts from it (2026-12-10).
  return { plan, against, poured, lastBottles: useLastBottles(local) };
}

/** A mass in mg, to the milligram the scale shows: rounded only here. */
const mg = (ug: Ratio, places = 0) => `${fixedRatio(ug.div(Ratio.of(1000)), places)} mg`;

/**
 * The plan as a queue over the bench's search (the user, 2026-12-10: «una especie de cola encima del buscador donde se
 * vayan poniendo los materiales automáticamente»): each material in the plan's order, with its bottle and what to put,
 * scaled to the batch. A click puts it in the add bar with that figure faint in the box; what is poured is marked done.
 */
export function PlanQueue(props: {
  catalog: Catalog;
  plan: ReturnType<typeof usePlan>;
  poured: ReadonlySet<string>;
  /** Puts the material in the add bar, with its bottle (null: as you have it) and what to put, in mg (null: none). */
  onPick: (item: QueueItem, goalMg: string | null) => void;
}) {
  const [batch, setBatch] = useState("");
  const batchUg = batch.trim() === "" ? null : mgToUg(batch);
  const items = useMemo(() => planQueue(props.catalog, props.plan, batchUg, props.poured), [props.catalog, props.plan, batchUg, props.poured]);
  if (items.length === 0) return null;
  const next = items.find((i) => !i.done);
  const bottleName = (i: QueueItem) => {
    const b = bottleOptions(props.catalog, i.materialId).find((x) => x.id === i.dilutionId);
    return b ? `${b.pill} · ${b.detail}` : "—";
  };
  const pick = (i: QueueItem) => props.onPick(i, i.targetUg ? fixedRatio(i.targetUg.div(Ratio.of(1000)), 0) : null);
  return (
    <section className="plan-queue" aria-label={t.title}>
      <div className="plan-queue-head">
        <strong>{t.title}</strong>
        <label className="plan-queue-batch" title={t.batchHelp}>
          {t.batch}
          <MassInput base="mg" value={batch} onChange={setBatch} aria-label={t.batch} />
        </label>
        {next ? (
          <button type="button" className="plan-queue-next" onClick={() => pick(next)}>
            {t.next}: {next.name}
          </button>
        ) : (
          <span className="muted">{t.allDone}</span>
        )}
      </div>
      <ol className="plan-queue-items">
        {items.map((i) => (
          <li key={i.materialId} className={[i.done ? "done" : "", i === next ? "next" : ""].join(" ").trim() || undefined}>
            <button type="button" title={t.pick(i.name)} onClick={() => pick(i)}>
              <span className="plan-queue-name">{i.name}</span>
              <small>
                {bottleName(i)} · {i.targetUg ? t.put(mg(i.targetUg)) : t.noAmount}
                {i.pureUg && i.targetUg && !i.pureUg.eq(i.targetUg) ? ` (${t.pure(mg(i.pureUg, 3))})` : ""}
                {i.done ? ` · ${t.done}` : ""}
              </small>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
