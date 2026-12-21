import { useEffect, useMemo, useRef, useState } from "react";
import type { Material } from "../core/model/material";
import { normalize } from "../db/search";
import { useDictationTarget, type DictationTarget } from "../ui/dictation-slot";
import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { LocalDatabase } from "../db/local/database";
import { useLastBottles } from "../db/last-bottles";
import { fixedRatio } from "../format/numbers";
import { texts } from "../i18n/en";
import { MassInput } from "../ui/MassInput";
import { mgToUg } from "../format/mass";
import { bottleOptions } from "./bottles";
import { againstPlan, planLinesOf, planQueue, targetFor, type Against, type QueueItem } from "./lines";
import { usePlan } from "./Planner";
import "./plan-queue.css";

const t = texts.planQueue;

/** What the bench shows of its plan: weighed against it (V3-98), and its queue. */
export function usePlanOnBench(
  local: LocalDatabase,
  formulaId: string,
  catalog: Catalog,
  weighed: readonly { readonly key: string; readonly name: string; readonly massUg: Ratio; readonly solvent: boolean }[],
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
  return { plan, against, poured, done, lastBottles: useLastBottles(local), pending };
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

/**
 * The plan's steps on the bench (V3-125; the user, 2026-12-10: «una especie de cola… donde se vayan poniendo los materiales
 * automáticamente»): each material in the plan's order with its bottle and what to put, scaled to the formula's batch (what
 * «Make it at» set). The step that comes is open: its bottles, the box for what the scale says and «Add»; about four
 * steps are in view, and the list scrolls to the one that comes. A step can be chosen out of order.
 */
export function PlanSteps(props: {
  catalog: Catalog;
  plan: ReturnType<typeof usePlan>;
  poured: ReadonlyMap<string, Ratio>;
  /** The formula's work batch: the plan is scaled to it; null keeps the plan's amounts. */
  batchUg: bigint | null;
  name: string;
  /** Pours the material from that bottle (null: as you have it), what the scale said in micrograms. */
  onPour: (materialId: string, dilutionId: string | null, massUg: bigint) => void;
  /** For the dictation (2026-12-21): the step's material as the bench has it, and its bottles as the add bar offers them. */
  materialOf?: (materialId: string) => Material | undefined;
  bottlesOf?: (materialId: string) => readonly { readonly id: string }[];
}) {
  const items = useMemo(() => planQueue(props.catalog, props.plan, props.batchUg, props.poured), [props.catalog, props.plan, props.batchUg, props.poured]);
  const [chosen, setChosen] = useState<string | null>(null);
  const current = items.find((i) => i.materialId === chosen && !i.done) ?? items.find((i) => !i.done) ?? null;
  const [bottles, setBottles] = useState<ReadonlyMap<string, string | null>>(new Map());
  const [mass, setMass] = useState("");
  const open = useRef<HTMLLIElement>(null);
  useEffect(() => {
    open.current?.scrollIntoView({ block: "nearest" });
  }, [current?.materialId]);
  // The dictation above (2026-12-21: «que también pueda … dictar el peso»): the open step is the material, its bottle is
  // chosen; a weight said is poured from it, and the next step opens. A step's name said opens that step.
  const dictation = useDictationTarget<DictationTarget<{ readonly id: string }>>("plan");
  dictation.current = {
    selected: current ? (props.materialOf?.(current.materialId) ?? null) : null,
    bottles: current ? (props.bottlesOf?.(current.materialId) ?? []) : [],
    skipBottle: true,
    hear(text) {
      const said = normalize(text).trim();
      const step = items.find((i) => !i.done && normalize(i.name).includes(said)) ?? items.find((i) => !i.done && said.includes(normalize(i.name)));
      if (step) setChosen(step.materialId);
    },
    chooseResult: () => false,
    pickBottle(b) {
      if (current) setBottles((now) => new Map(now).set(current.materialId, b === "neat" ? null : b.id));
    },
    pour(ug) {
      if (!current || ug <= 0n) return;
      props.onPour(current.materialId, bottleOf(current), ug);
      setMass("");
      setChosen(null);
    },
    release: () => setChosen(null),
  };
  if (items.length === 0) return null;
  const bottleOf = (i: QueueItem) => (bottles.has(i.materialId) ? bottles.get(i.materialId)! : i.dilutionId);
  const optionsOf = (i: QueueItem) => bottleOptions(props.catalog, i.materialId);
  // Another bottle carries the same pure matter: what to put of it is pure ÷ its strength.
  const targetOf = (i: QueueItem) => {
    const o = optionsOf(i).find((b) => b.id === bottleOf(i));
    return i.pureUg && o ? targetFor(i.pureUg, o.fraction) : i.targetUg;
  };
  const pour = (i: QueueItem) => {
    const typed = mass.trim() === "" ? null : mgToUg(mass);
    const goal = targetOf(i);
    const ug = typed ?? (goal ? goal.num / goal.den : null);
    if (ug === null || ug <= 0n) return;
    props.onPour(i.materialId, bottleOf(i), ug);
    setMass("");
    setChosen(null);
  };
  return (
    <section className="plan-steps" aria-label={t.head(props.name)}>
      <div className="plan-steps-row plan-steps-headings" aria-hidden="true">
        <span />
        <span>{t.head(props.name)}</span>
        <span>{t.bottle}</span>
        <span className="num">{t.toPut}</span>
        <span>{t.scale}</span>
      </div>
      <ol className="plan-steps-list">
        {items.map((i) => {
          const isOpen = i === current;
          const options = optionsOf(i);
          const goal = targetOf(i);
          const pill = options.find((b) => b.id === bottleOf(i))?.pill ?? "—";
          return (
            <li key={i.materialId} ref={isOpen ? open : undefined} className={`plan-steps-row${isOpen ? " open" : ""}${i.done ? " done" : ""}`}>
              <span className="plan-steps-mark" aria-hidden="true">
                {i.done ? "✓" : isOpen ? "›" : "○"}
              </span>
              {isOpen ? (
                <strong className="plan-steps-name">{i.name}</strong>
              ) : i.done ? (
                <span className="plan-steps-name">{i.name}</span>
              ) : (
                <button type="button" className="plan-steps-name" title={t.step(i.name)} onClick={() => setChosen(i.materialId)}>
                  {i.name}
                </button>
              )}
              <span className="plan-steps-bottles">
                {isOpen ? (
                  options.map((b) => (
                    <button
                      key={b.id ?? `neat-${b.pill}`}
                      type="button"
                      className="plan-steps-pill"
                      aria-pressed={b.id === bottleOf(i)}
                      title={b.detail}
                      onClick={() => setBottles((now) => new Map(now).set(i.materialId, b.id))}
                    >
                      {b.pill}
                    </button>
                  ))
                ) : (
                  <span className="plan-steps-pill" aria-pressed="true">
                    {pill}
                  </span>
                )}
              </span>
              <span className="num figure">{goal ? mg(goal) : t.noAmount}</span>
              {isOpen ? (
                <span className="plan-steps-weigh">
                  <MassInput
                    base="mg"
                    value={mass}
                    placeholder={goal ? mgText(goal) : undefined}
                    onChange={setMass}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") pour(i);
                    }}
                    aria-label={t.massOf(i.name)}
                  />
                  <button type="button" className="plan-steps-add" title={t.addTitle(i.name)} disabled={mass.trim() === "" && goal === null} onClick={() => pour(i)}>
                    {t.add}
                  </button>
                </span>
              ) : (
                <span className="muted">{i.done ? t.weighed : "—"}</span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
