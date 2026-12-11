import { type CSSProperties, useId, useMemo, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import { formatGrams, formatMilligrams } from "../core/display";
import type { Catalog } from "../db/catalog";
import type { FormulaRecord, Workbench } from "../db/formulas";
import type { PlanRecord } from "../db/plan-records";
import type { PlanRow } from "../db/plans";
import { gramsText, mgToUg, scaleGramsToUg } from "../format/mass";
import { dateTime, drawn } from "../format/numbers";
import { texts } from "../i18n/en";
import { readStored, writeStored } from "../storage";
import { Button } from "../Button";
import { bottleOptions } from "./bottles";
import { makeAt } from "./make-at";
import "./start-plan.css";

const t = texts.plans;
const PRESETS = ["1.000", "1.500", "2.000", "5.000"];
/** The slider's ends, in mg: half a gram to ten, where a trial is made. */
const LOW = 500;
const HIGH = 10_000;

/**
 * «Start a formula from this plan» (V3-125; the user, 2026-12-10: «regular en cuánto quieres hacer… de 1 gramo, de 1,5 o 2
 * gramos»): the plan at the size you make it, each line with what to put of its bottle, in red what falls below the
 * smallest you can weigh, and from which size every line can be weighed. Then the bench and the name, and it starts.
 */
export function StartFromPlan(props: {
  catalog: Catalog;
  plan: PlanRecord;
  rows: readonly PlanRow[];
  workbenches: readonly Workbench[];
  /** The formulas already started from it, for the next name. */
  started: readonly FormulaRecord[];
  onStart: (input: { readonly name: string; readonly workbenchId: string; readonly batchUg: bigint | null; readonly sameBottle: boolean }) => Promise<void>;
}) {
  const { catalog, plan, rows } = props;
  const ids = { size: useId(), min: useId(), bench: useId(), name: useId(), where: useId() };
  // In the plan's own bottle or an empty one (2026-12-11: «que haya una opción para seleccionar si quiero que esto sea parte
  // de la formulación o simplemente hacerlo con un bote vacío»). Empty, as before, unless you say so.
  const [sameBottle, setSameBottle] = useState(false);
  const [size, setSize] = useState("1.000");
  const [minimum, setMinimumText] = useState(() => readStored("scaleMinimum") ?? "");
  const setMinimum = (v: string) => {
    setMinimumText(v);
    writeStored("scaleMinimum", v);
  };
  const [bench, setBench] = useState(plan.workbenchId ?? props.workbenches[0]?.id ?? "");
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const minUg = mgToUg(minimum);
  const own = useMemo(() => makeAt(catalog, rows, null, null), [catalog, rows]);
  const sizeUg = own.scalable ? scaleGramsToUg(size) : null;
  const made = useMemo(() => makeAt(catalog, rows, sizeUg !== null && sizeUg > 0n ? sizeUg : null, minUg), [catalog, rows, sizeUg, minUg]);
  const g = (ug: Ratio) => formatGrams(ug, ug.cmp(Ratio.of(10_000_000)) < 0 ? 3 : 1);
  const mg = (ug: Ratio) => formatMilligrams(ug, ug.cmp(Ratio.of(10_000)) < 0 ? 1 : 0);
  const sizeShown = sizeUg ? formatGrams(Ratio.of(sizeUg)) : null;
  const ownTotal = Ratio.sum(own.lines.flatMap((l) => (l.targetUg ? [l.targetUg] : [])));
  const bottle = (materialId: string, dilutionId: string | null) => bottleOptions(catalog, materialId).find((b) => b.id === dilutionId)?.pill ?? "—";
  const sliderMg = sizeUg ? Math.min(HIGH, Math.max(LOW, Number(sizeUg / 1000n))) : LOW;
  // Where «every line» starts, along the slider: a mark in the track, as a CSS variable (R1).
  const from = made.everyLineFromUg;
  const fromAt = from ? Math.min(1, Math.max(0, (drawn(from, 0) / 1000 - LOW) / (HIGH - LOW))) : null;
  const nextName = name ?? t.nameOf(plan.name, props.started.length + 1);
  const ready = bench !== "" && nextName.trim() !== "" && !busy && (sizeUg === null || sizeUg > 0n || !own.scalable);
  const start = () => {
    setBusy(true);
    void props.onStart({ name: nextName.trim(), workbenchId: bench, batchUg: own.scalable ? sizeUg : null, sameBottle: own.scalable && sameBottle }).finally(() => setBusy(false));
  };

  return (
    <section className="start-plan" aria-labelledby={`${ids.size}-title`}>
      <div className="start-plan-main">
        <div className="start-plan-head">
          <h2 id={`${ids.size}-title`}>{t.start}</h2>
          <span className="muted">{t.startHelp}</span>
        </div>
        {own.scalable ? (
          <>
            <div className="start-plan-size">
              <label htmlFor={ids.size}>{t.makeAt}</label>
              <input id={ids.size} className="start-plan-grams" inputMode="decimal" value={size} onChange={(e) => setSize(e.target.value)} />
              <span className="muted">{t.onScale}</span>
              <span className="start-plan-presets">
                {PRESETS.map((p) => (
                  <button key={p} type="button" className="start-plan-preset" aria-pressed={size === p} onClick={() => setSize(p)}>
                    {Number(p)} g
                  </button>
                ))}
              </span>
            </div>
            <div className="start-plan-slider" style={fromAt === null ? undefined : ({ "--from": fromAt } as CSSProperties)}>
              <input
                type="range"
                min={LOW}
                max={HIGH}
                step={50}
                value={sliderMg}
                aria-label={t.makeAt}
                onChange={(e) => setSize(gramsText(BigInt(e.target.value) * 1000n))}
              />
              {fromAt !== null && <span className="start-plan-from" aria-hidden="true" />}
              <span className="start-plan-scale">
                <span>{formatGrams(Ratio.of(LOW * 1000), 1)}</span>
                <span className={from ? "start-plan-every" : "muted"}>{from ? t.everyLineFrom(g(from)) : t.minimumUnset}</span>
                <span>{formatGrams(Ratio.of(HIGH * 1000), 0)}</span>
              </span>
            </div>
          </>
        ) : (
          <p className="muted">{t.inDrops}</p>
        )}
        <table className="start-plan-lines">
          <thead>
            <tr>
              <th>{t.material}</th>
              <th>{t.bottle}</th>
              <th className="num">{t.inPlan}</th>
              <th className="num">{sizeShown ? t.toPut(sizeShown) : t.toPut("—")}</th>
            </tr>
          </thead>
          <tbody>
            {made.lines.map((l, i) => (
              <tr key={l.materialId} className={l.below ? "below" : undefined}>
                <td>
                  {l.name}
                  {l.below && minUg !== null && <small> · {t.below(formatMilligrams(Ratio.of(minUg), 0))}</small>}
                </td>
                <td className="figure">{bottle(l.materialId, l.dilutionId)}</td>
                <td className="num figure">{own.lines[i]?.targetUg ? mg(own.lines[i].targetUg!) : t.noAmount}</td>
                <td className="num figure strong">{l.targetUg ? mg(l.targetUg) : t.noAmount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {own.scalable && <p className="muted">{t.planSize(g(ownTotal))}</p>}
      </div>
      <div className="start-plan-side">
        <label className="field" htmlFor={ids.min}>
          {t.minimum}
          <span className="start-plan-min">
            <input id={ids.min} inputMode="decimal" value={minimum} onChange={(e) => setMinimum(e.target.value)} />
            <span className="muted">mg</span>
          </span>
          <small className="muted">{t.minimumHelp}</small>
        </label>
        <label className="field" htmlFor={ids.bench}>
          {t.bench}
          {props.workbenches.length === 0 ? (
            <span className="muted">{t.noBench}</span>
          ) : (
            <select id={ids.bench} value={bench} onChange={(e) => setBench(e.target.value)}>
              {props.workbenches.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          )}
        </label>
        {own.scalable && (
          <fieldset className="field start-plan-where" aria-labelledby={ids.where}>
            <legend id={ids.where}>{t.where}</legend>
            <label>
              <input type="radio" name={ids.where} checked={!sameBottle} onChange={() => setSameBottle(false)} />
              <span>
                {t.emptyBottle}
                <small className="muted">{t.emptyBottleHelp}</small>
              </span>
            </label>
            <label>
              <input type="radio" name={ids.where} checked={sameBottle} onChange={() => setSameBottle(true)} />
              <span>
                {t.sameBottle}
                <small className="muted">{t.sameBottleHelp}</small>
              </span>
            </label>
          </fieldset>
        )}
        <label className="field" htmlFor={ids.name}>
          {t.name}
          <input id={ids.name} value={nextName} onChange={(e) => setName(e.target.value)} />
        </label>
        <Button variant="primary" disabled={!ready} onClick={start}>
          {t.go(own.scalable ? sizeShown : null)}
        </Button>
        <small className="muted">{t.goHelp}</small>
      </div>
    </section>
  );
}

/** The formulas started from a plan (V3-125), newest last: each opens in the bench. */
export function FromThisPlan(props: { formulas: readonly FormulaRecord[]; onOpen: (id: string) => void }) {
  const day = (iso: string | null) => (iso ? dateTime(new Date(iso), { day: "numeric", month: "short" }) : "");
  const list = [...props.formulas].sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
  return (
    <section className="from-plan" aria-label={t.fromThis}>
      <h2>{t.fromThis}</h2>
      {list.length === 0 ? (
        <p className="muted">{t.fromThisNone}</p>
      ) : (
        <ul>
          {list.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => props.onOpen(f.id)}>
                <strong>{f.name}</strong>
                <small>{t.formulaCard(day(f.createdAt), f.workBatchUg ? formatGrams(Ratio.of(f.workBatchUg)) : null)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
