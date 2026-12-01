import { useMemo, useState } from "react";
import type { Dilution } from "../db/catalog";
import { archiveBottle, type BottleInput, createBottle, describeBottle, updateBottle } from "../db/dilutions";
import type { LocalDatabase } from "../db/local/database";
import { percent, today } from "../format/numbers";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { FailureNote } from "../FailureNote";
import { bottleOf, plan, storedBottle } from "./calc";
import { Button } from "../Button";
import { DiluentPicker } from "./DiluentPicker";
import { digitsPercentToFraction } from "../format/percent";
import { massText, mgText, mgToUg } from "../format/mass";
import { MassInput, useMassUnit } from "../ui/MassInput";
import { PercentInput } from "../ui/PercentInput";
import { diluentsOf } from "../db/material-search";
import { bottleText } from "./Dilutions";

const t = texts.dilutions;

interface Row {
  readonly diluentId: string;
  /** Its share of the bottle in the calculator («30»), or «» for the rest. */
  readonly share: string;
  /** What was weighed, in mg («9033»), as «Add & weigh» keeps it. */
  readonly mg: string;
}

/** A bottle of yours to correct (V3-67): its weights, its name, date and note, or the archive. A new one is NewDilution (V3-79). */
export function BottleEditor({
  data,
  local,
  materialId,
  bottle,
  onDone,
  onCancel,
  onArchived,
}: {
  data: GlossaryData;
  local: LocalDatabase;
  materialId: string;
  bottle: Dilution;
  onDone: (id: string) => void;
  onCancel: () => void;
  /** Said after archiving, with Undo (not after taking a bottle out of the archive). */
  onArchived?: (bottle: Dilution) => void;
}) {
  const diluents = useMemo(() => diluentsOf(data.catalog), [data]);
  const name = (id: string) => data.catalog.materials.get(id)?.name ?? "—";
  const [label, setLabel] = useState(bottle?.label ?? "");
  const [sourceId, setSourceId] = useState<string | null>(bottle?.sourceDilutionId ?? null);
  const [target, setTarget] = useState("10");
  // The weights are kept in mg, as «Add & weigh» keeps them; the boxes and the figures show them in the app's unit
  // (ui/MassInput.tsx: mg to start, g with its button).
  const [unit] = useMassUnit();
  const [total, setTotal] = useState("10000");
  const [materialMg, setMaterialMg] = useState(bottle?.materialMassUg ? mgText(bottle.materialMassUg) : "");
  const firstDpg = diluents.find((d) => /dpg|dipropilen/i.test(d.name))?.id ?? diluents[0]?.id ?? "";
  const [rows, setRows] = useState<Row[]>(
    bottle && bottle.diluents.length > 0
      ? // Made from another bottle, only what was added is weighed here; a bottle without weights (batch 19) shows its diluents, to weigh again.
        bottle.diluents
          .filter((x) => !bottle.sourceDilutionId || x.massUg !== null)
          .map((x, i, list) => ({
            diluentId: x.diluentId,
            share: i === list.length - 1 ? "" : percent(x.fraction, 2).replace(" %", ""),
            mg: x.massUg !== null ? mgText(x.massUg) : "",
          }))
      : [{ diluentId: firstDpg, share: "", mg: "" }],
  );
  const [madeOn, setMadeOn] = useState(bottle?.madeOn ?? today());
  const [note, setNote] = useState(bottle?.description ?? "");
  const [error, setError] = useState<string | null>(null);

  const sources = materialId ? (data.catalog.dilutions.get(materialId) ?? []).filter((d) => d.id !== bottle?.id && d.diluents.length > 0) : [];
  const source = sources.find((d) => d.id === sourceId);
  const sourceBottle = source ? { fraction: source.fraction, diluents: source.diluents.map((d) => ({ diluentId: d.diluentId, fraction: d.fraction })) } : undefined;

  const setRow = (i: number, change: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...change } : r)));
  const calculate = () => {
    setError(null);
    try {
      const want = digitsPercentToFraction(target);
      const amount = mgToUg(total);
      if (!want || !amount) throw new Error(t.resultUnknown);
      const p = plan(
        want,
        amount,
        rows.map((r) => ({ diluentId: r.diluentId, share: r.share.trim() ? digitsPercentToFraction(r.share) : null })),
        sourceBottle,
      );
      setMaterialMg(mgText(p.materialUg));
      setRows(rows.map((r) => ({ ...r, mg: mgText(p.diluents.find((d) => d.diluentId === r.diluentId)?.massUg ?? 0n) })));
      if (!label.trim()) setLabel(`at ${target.trim()} %`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const weighed = (() => {
    const m = mgToUg(materialMg);
    const ds = rows.map((r) => ({ diluentId: r.diluentId, massUg: mgToUg(r.mg) }));
    if (!m || m <= 0n || ds.some((d) => !d.massUg || d.massUg <= 0n)) return null;
    try {
      return { input: { materialUg: m, diluents: ds as { diluentId: string; massUg: bigint }[] }, bottle: storedBottle(bottleOf({ materialUg: m, diluents: ds as { diluentId: string; massUg: bigint }[], source: sourceBottle })) };
    } catch {
      return null;
    }
  })();

  // Nothing weighed written on a bottle that has its figure: only its name, date and note change.
  const onlyWords = !!bottle && !weighed && !materialMg.trim() && rows.every((r) => !r.mg.trim());
  const save = () => {
    if (bottle && onlyWords) {
      void describeBottle(local.db, local.userId, bottle.id, { label, madeOn, description: note }).then(
        () => onDone(bottle.id),
        (e: unknown) => setError(t.failed(e instanceof Error ? e.message : String(e))),
      );
      return;
    }
    if (!materialId || !weighed) return;
    const input: BottleInput = { materialId, label, madeOn, description: note, materialUg: weighed.input.materialUg, sourceDilutionId: sourceId, diluents: weighed.input.diluents };
    const done = bottle ? updateBottle(local.db, local.userId, bottle.id, input).then(() => bottle.id) : createBottle(local.db, local.userId, input);
    void done.then(onDone, (e: unknown) => setError(t.failed(e instanceof Error ? e.message : String(e))));
  };

  return (
    <section className="dilutions bottle-editor">
      <div className="title-bar">
        <button type="button" className="link" onClick={onCancel}>
          ← {t.back}
        </button>
        <h2 className="page-title">{bottle ? `${name(materialId ?? "")} · ${bottle.label ?? percent(bottle.fraction, 2)}` : t.newBottle}</h2>
      </div>

      <p>
        {t.material}: <strong>{name(materialId)}</strong>
      </p>

      {materialId && (
        <>
          {bottle && <p className="hint">{t.correctHint}</p>}
          {sources.length > 0 && (
            <label className="field">
              {t.fromBottle}
              <select value={sourceId ?? ""} onChange={(e) => setSourceId(e.target.value || null)}>
                <option value="">{t.fromNothing}</option>
                {sources.map((d) => (
                  <option key={d.id} value={d.id}>
                    {bottleText(data, d)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <fieldset className="calculator">
            <legend>{t.calculator}</legend>
            <p className="hint">{t.calculatorHint}</p>
            <div className="pair">
              <label className="field">
                {t.target}
                <PercentInput value={target} onChange={setTarget} />
              </label>
              <label className="field">
                {t.total}
                <MassInput base="mg" value={total} onChange={setTotal} />
              </label>
            </div>
            {rows.map((r, i) => (
              <div key={i} className="diluent-row">
                <div className="field diluent-field">
                  <span className="field-label">{t.diluent}</span>
                  <DiluentPicker label={t.diluent} diluents={diluents} value={r.diluentId} onChange={(id) => setRow(i, { diluentId: id })} />
                </div>
                <label className="field share">
                  {t.share}
                  <PercentInput value={r.share} placeholder={t.rest} onChange={(v) => setRow(i, { share: v })} />
                </label>
                {rows.length > 1 && (
                  <button type="button" className="link" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                    {t.removeDiluent}
                  </button>
                )}
              </div>
            ))}
            <div className="actions">
              <Button
                variant="secondary"
                onClick={() => setRows([...rows, { diluentId: diluents.find((d) => !rows.some((r) => r.diluentId === d.id))?.id ?? firstDpg, share: "", mg: "" }])}
              >
                {t.addDiluent}
              </Button>
              <Button variant="primary" onClick={calculate}>
                {t.calculate}
              </Button>
            </div>
          </fieldset>

          <fieldset className="weighed">
            <legend>{t.weighed}</legend>
            <p className="hint">{t.weighedHint}</p>
            <label className="field">
              {source ? t.sourceGrams(source.label ?? percent(source.fraction, 2)) : t.materialGrams}
              <MassInput base="mg" value={materialMg} onChange={setMaterialMg} />
            </label>
            {rows.map((r, i) => (
              <label key={i} className="field">
                {t.diluentGrams(name(r.diluentId))}
                <MassInput base="mg" value={r.mg} onChange={(v) => setRow(i, { mg: v })} />
              </label>
            ))}
            <p className="result" role="status">
              {weighed
                ? t.result(percent(weighed.bottle.fraction, 4), `${massText(weighed.bottle.totalUg, unit)} ${unit}`)
                : bottle
                  ? t.resultNow(percent(bottle.fraction, 4))
                  : t.resultUnknown}
            </p>
          </fieldset>

          <label className="field">
            {t.label}
            <input value={label} onChange={(e) => setLabel(e.target.value)} />
            <small className="hint">{t.labelHint}</small>
          </label>
          <label className="field">
            {t.madeOn}
            <input type="date" value={madeOn} onChange={(e) => setMadeOn(e.target.value)} />
          </label>
          <label className="field">
            {t.note}
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <FailureNote message={error} />
          <div className="actions">
            <Button variant="primary" disabled={!weighed && !onlyWords} onClick={save}>
              {t.save}
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              {t.cancel}
            </Button>
            {bottle && (
              <Button
                variant="secondary"
                onClick={() =>
                  void archiveBottle(local.db, local.userId, bottle.id, !bottle.archivedAt).then(
                    () => {
                      if (!bottle.archivedAt) onArchived?.(bottle);
                      onCancel();
                    },
                    (e: unknown) => setError(t.failed(String(e))),
                  )
                }
              >
                {bottle.archivedAt ? t.unarchive : t.archive}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
