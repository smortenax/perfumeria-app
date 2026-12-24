import { useEffect, useMemo, useRef, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { LocalDatabase } from "../db/local/database";
import { useLastBottles } from "../db/last-bottles";
import { fixedRatio } from "../format/numbers";
import type { PlannedPour } from "../lib/planned-pour";
import { texts } from "../i18n/en";
import { bottleOptions } from "./bottles";
import { againstPlan, isWeighedPlan, nextStep, planLinesOf, planQueue, type Against, type QueueItem } from "./lines";
import { usePlan } from "./Planner";
import { replacePlan } from "../db/plans";
import { ConfirmDialog } from "../ui/Dialog";
import "./plan-queue.css";

const t = texts.planQueue;

/** The pours made since the bench opened, or since the plan changed, oldest first. */
export interface SessionPours {
  readonly materials: readonly string[];
  /** The last one, to know when another comes. */
  readonly last: string | null;
}

/** The pours of the formula that were not there when it was opened with this plan; one undone is not among them. */
function useSessionPours(plan: ReturnType<typeof usePlan>, lines: ReadonlyMap<string, { readonly material: { readonly key: string } }>): SessionPours {
  const key = plan.map((r) => `${r.id}:${r.massUg}:${r.dilutionId}`).join();
  const [start, setStart] = useState(() => ({ key, ids: new Set(lines.keys()) }));
  if (start.key !== key) setStart({ key, ids: new Set(lines.keys()) });
  return useMemo(() => {
    const now = [...lines].filter(([id]) => !start.ids.has(id));
    return { materials: now.map(([, l]) => l.material.key), last: now[now.length - 1]?.[0] ?? null };
  }, [lines, start]);
}

/** What the bench shows of its plan: weighed against it (V3-98), and its queue. */
export function usePlanOnBench(
  local: LocalDatabase,
  formulaId: string,
  catalog: Catalog,
  weighed: readonly { readonly key: string; readonly name: string; readonly massUg: Ratio; readonly solvent: boolean }[],
  /** The formula's pours as they stand, in order, by their id. */
  lines: ReadonlyMap<string, { readonly material: { readonly key: string } }>,
  batchUg: bigint | null = null,
): {
  readonly plan: ReturnType<typeof usePlan>;
  readonly against: Against[];
  /** The pure matter of each material the formula has (micrograms). */
  readonly poured: ReadonlyMap<string, Ratio>;
  /** The plan's materials whose step is done. */
  readonly done: ReadonlySet<string>;
  readonly lastBottles: ReadonlyMap<string, string>;
  /** What the plan still has to weigh (V3-125), for the composition's grey lines: its bottle and what to put. */
  readonly pending: readonly PendingLine[];
  /** The same, in figures: what the usual-use bar counts as poured (V3-144). */
  readonly rest: readonly { readonly materialId: string; readonly dilutionId: string | null; readonly massUg: Ratio | null }[];
  /** What the plan says of each of its materials, however it is chosen in the bench (V3-148). */
  readonly planned: ReadonlyMap<string, PlannedPour>;
  readonly session: SessionPours;
} {
  const plan = usePlan(local, formulaId);
  const poured = useMemo(() => new Map(weighed.filter((w) => w.massUg.sign() > 0).map((w) => [w.key, w.massUg] as const)), [weighed]);
  const against = useMemo(() => {
    if (plan.length === 0) return [];
    // A weighed plan counts by pure matter (planner/lines.ts); a line not weighed yet is left out, never 0.
    const lines = planLinesOf(catalog, plan).filter((l) => l.pending === null);
    return againstPlan(lines.map((l) => ({ key: l.key, name: l.name, parts: l.parts })), weighed);
  }, [plan, weighed, catalog]);
  // The bottle you weighed last of each material: the add bar starts from it (2026-12-10).
  const queue = useMemo(() => planQueue(catalog, plan, batchUg, poured), [catalog, plan, batchUg, poured]);
  const done = useMemo(() => new Set(queue.filter((i) => i.done).map((i) => i.materialId)), [queue]);
  const pending = useMemo(
    () =>
      queue
        .filter((i) => !i.done)
        .map((i) => ({ key: i.materialId, name: i.name, bottle: bottleOptions(catalog, i.materialId).find((b) => b.id === i.dilutionId)?.pill ?? "—", toPut: i.targetUg ? mg(i.targetUg) : null })),
    [catalog, queue],
  );
  const rest = useMemo(() => queue.filter((i) => !i.done).map((i) => ({ materialId: i.materialId, dilutionId: i.dilutionId, massUg: i.targetUg })), [queue]);
  const planned = useMemo(() => {
    // In drops, a line without a bottle says nothing of where it is poured from.
    const none = isWeighedPlan(plan) ? null : undefined;
    return new Map(queue.map((i): [string, PlannedPour] => [i.materialId, { bottle: i.dilutionId ?? none, goalMg: goalOf(i) }]));
  }, [plan, queue]);
  const session = useSessionPours(plan, lines);
  return { plan, against, poured, done, lastBottles: useLastBottles(local), pending, rest, planned, session };
}

/** A plan line not weighed yet, as the composition shows it in grey (V3-125). */
export interface PendingLine {
  readonly key: string;
  readonly name: string;
  readonly bottle: string;
  /** What to put, in mg; null in a plan in drops. */
  readonly toPut: string | null;
}

/** A mass in mg, to the milligram the scale shows: rounded only here. */
const mgText = (ug: Ratio) => fixedRatio(ug.div(Ratio.of(1000)), ug.cmp(Ratio.of(10_000)) < 0 ? 1 : 0);
const mg = (ug: Ratio) => `${mgText(ug)} mg`;
/** What is left to put of a step, for the add bar's box; null when it is done or the plan does not say. */
const goalOf = (i: QueueItem) => (i.targetUg && !i.done ? mgText(i.targetUg) : null);

/**
 * The plan's steps beside the add bar (V3-125; the user, 2026-12-10: «una especie de cola… donde se vayan poniendo los
 * materiales automáticamente»): each material in the plan's order with its bottle and what to put, scaled to the formula's
 * batch (what «Make it at» set). It only picks (the user, 2026-12-21: «si le quitas la parte en la que se pesa al plan y el
 * plan es simplemente el material con la dilución a la izquierda y luego lo de pesado a la derecha de normal … la parte de
 * scale y de agregar ya funciona porque sería la misma»): the step that comes goes into the add bar by itself, with its
 * bottle and what to put in grey, and the add bar weighs it, by hand or by voice. When it is poured, exact or not, the next
 * one down comes (V3-148, nextStep). A step can be chosen out of order with a click.
 */
export function PlanSteps(props: {
  catalog: Catalog;
  plan: ReturnType<typeof usePlan>;
  poured: ReadonlyMap<string, Ratio>;
  session: SessionPours;
  /** The formula's work batch: the plan is scaled to it; null keeps the plan's amounts. */
  batchUg: bigint | null;
  name: string;
  /** Puts the step in the add bar: the material, its bottle (null: as you have it) and what to put, in mg. */
  onPick: (materialId: string, dilutionId: string | null, goalMg: string | null) => void;
  /**
   * Changing the plan from the bench (the user, 2026-12-21: «importar un plan por encima y también que se pueda quitar el
   * plan actual … dentro de la propia parte de formulación»): its formula, to remove it, and the import, over it.
   */
  formula?: { readonly local: LocalDatabase; readonly id: string; readonly onImport?: () => void };
}) {
  const [clearing, setClearing] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const f = props.formula;
  const items = useMemo(() => planQueue(props.catalog, props.plan, props.batchUg, props.poured), [props.catalog, props.plan, props.batchUg, props.poured]);
  // The step clicked, until something is poured: then the next one comes from there.
  const { materials, last } = props.session;
  const [chosen, setChosen] = useState<{ readonly id: string; readonly after: string | null } | null>(null);
  const clicked = chosen && chosen.after === last ? items.find((i) => i.materialId === chosen.id && !i.done) : undefined;
  const current = clicked ?? nextStep(items, materials, props.poured);
  const open = useRef<HTMLLIElement>(null);
  const pick = (i: QueueItem) => props.onPick(i.materialId, i.dilutionId, goalOf(i));
  const onPick = useRef(pick);
  onPick.current = pick;
  // The step that comes goes into the add bar once, when it comes and after each pour, which empties the bar: what you search by hand in between stays there.
  useEffect(() => {
    open.current?.scrollIntoView({ block: "nearest" });
    if (current) onPick.current(current);
  }, [current?.materialId, last]); // eslint-disable-line react-hooks/exhaustive-deps
  if (items.length === 0) return null;
  const pill = (i: QueueItem) => bottleOptions(props.catalog, i.materialId).find((b) => b.id === i.dilutionId)?.pill ?? "—";
  return (
    <section className="plan-steps" aria-label={t.head(props.name)}>
      <p className="plan-steps-title">
        <strong>{t.head(props.name)}</strong> <span className="muted small">{t.weighedOf(items.filter((i) => i.done).length, items.length)}</span>
      </p>
      {f && (
        <p className="plan-steps-actions">
          {f.onImport && (
            <button type="button" className="link" title={t.importOtherTitle} onClick={f.onImport}>
              {t.importOther}
            </button>
          )}
          <button type="button" className="link" onClick={() => setClearing(true)}>
            {t.clear}
          </button>
        </p>
      )}
      {failed && <p className="error small">{failed}</p>}
      {f && clearing && (
        <ConfirmDialog
          title={t.clearTitle}
          text={t.clearText}
          danger
          acceptLabel={t.clear}
          onConfirm={() => void replacePlan(f.local.db, f.local.userId, f.id, []).then(() => setFailed(null), (e: unknown) => setFailed(t.clearFailed(e instanceof Error ? e.message : String(e))))}
          onClose={() => setClearing(false)}
        />
      )}
      <ol className="plan-steps-list">
        {items.map((i) => {
          const isOpen = i === current;
          return (
            <li key={i.materialId} ref={isOpen ? open : undefined} className={`plan-steps-row${isOpen ? " open" : ""}${i.done ? " done" : ""}`}>
              <span className="plan-steps-mark" aria-hidden="true">
                {i.done ? "✓" : isOpen ? "›" : "○"}
              </span>
              <button
                type="button"
                className="plan-steps-name"
                title={t.pick(i.name)}
                onClick={() => {
                  setChosen({ id: i.materialId, after: last });
                  pick(i);
                }}
              >
                {i.name}
              </button>
              <span className="plan-steps-pill">{pill(i)}</span>
              <span className="num figure">{i.done ? t.weighed : i.targetUg ? mg(i.targetUg) : t.noAmount}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
