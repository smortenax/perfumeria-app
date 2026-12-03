import { useMemo, useState } from "react";
import { createBottle, createUnweighedBottle } from "../db/dilutions";
import type { LocalDatabase } from "../db/local/database";
import { percent, today } from "../format/numbers";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { saveKind, weighedFromPlan, windowState, type WindowMode, type WindowRow } from "./window";
import "./dilutions.css";
import { Button } from "../Button";
import { DiluentPicker } from "./DiluentPicker";
import { factoryBottleOf } from "../db/factory";
import { MaterialPicker } from "../ui/MaterialPicker";
import { MassInput, useMassUnit } from "../ui/MassInput";
import { PercentInput } from "../ui/PercentInput";
import { diluentsOf, inMyBench, pickOptionsOf } from "../db/material-search";
import { searchEntriesOf } from "../db/v3-repository";
import { percentToFraction } from "../format/percent";
import { massText, mgText, mgToUg } from "../format/mass";
import { FailureNote } from "../FailureNote";
import { Pill } from "../ui/Chip";
import { startingPoints, startingText } from "./starting";
import { shortName } from "./grid";

const t = texts.dilutions;
const w = t.window;

/**
 * «New dilution» (V3-79): one window for the four ways — a bottle you already have (no weights), from
 * the material weighed, from another bottle and from the total. Docked on «Dilutions», a pop-up
 * elsewhere: it only takes the material to start with and says when it is done.
 */
export function NewDilution({
  data,
  local,
  materialId: initialMaterial,
  onDone,
  onCancel,
}: {
  data: GlossaryData;
  local: LocalDatabase;
  materialId: string | null;
  onDone: (id: string) => void;
  onCancel: () => void;
}) {
  const name = (id: string) => data.catalog.materials.get(id)?.name ?? "—";
  const diluents = useMemo(() => diluentsOf(data.catalog), [data]);
  // The same list and search as «My library» in the add bar (2026-11-26): your versions and what you marked «I have it».
  const materials = useMemo(() => pickOptionsOf(data.catalog, inMyBench(data.catalog)), [data]);
  const firstDpg = diluents.find((d) => /dpg|dipropylene|dipropilen/i.test(d.name))?.id ?? diluents[0]?.id ?? "";

  const [materialId, setMaterial] = useState<string | null>(initialMaterial);
  // A material that came made starts from its factory bottle (batch 66), never from pure: see factory.ts.
  const factoryOf = (id: string | null) => (id ? (factoryBottleOf(data.catalog, id)?.id ?? null) : null);
  const setMaterialId = (id: string | null) => {
    setMaterial(id);
    setSourceId(factoryOf(id));
  };
  // A bottle you have is the usual case (audit F-03): it comes first.
  const [mode, setMode] = useState<WindowMode>("have");
  const [sourceId, setSourceId] = useState<string | null>(() => factoryOf(initialMaterial));
  const [target, setTarget] = useState("10");
  const [rows, setRows] = useState<WindowRow[]>([{ diluentId: firstDpg, share: "", weighed: "" }]);
  const [drive, setDrive] = useState<"material" | "total" | null>(null);
  // The weights are kept in mg, as «Add & weigh» keeps them; the boxes and the figures show them in the app's unit
  // (ui/MassInput.tsx: mg to start, g with its button), the same in both windows (the user, 2026-12-01).
  const [unit] = useMassUnit();
  const mass = (ug: bigint) => `${massText(ug, unit)} ${unit}`;
  const [materialMg, setMaterialMg] = useState("");
  const [totalMg, setTotalMg] = useState("");
  const [weighedMaterial, setWeighedMaterial] = useState("");
  const [label, setLabel] = useState("");
  const [madeOn, setMadeOn] = useState(today());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sources = materialId ? (data.catalog.dilutions.get(materialId) ?? []).filter((d) => !d.archivedAt && d.diluents.length > 0) : [];
  const source = sources.find((d) => d.id === sourceId);
  const sourceBottle = source ? { fraction: source.fraction, diluents: source.diluents.map((d) => ({ diluentId: d.diluentId, fraction: d.fraction })) } : undefined;
  const state = windowState({ target, source: sourceBottle, rows, drive, materialMg, totalMg, weighedMaterial });
  const sourceName = source ? percent(source.fraction, 2) : null;
  const saving = saveKind(mode, state);

  const setRow = (i: number, change: Partial<WindowRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...change } : r)));
  const diluentList = (list: readonly { diluentId: string; massUg: bigint }[]) => list.map((d) => w.diluentMass(mass(d.massUg), name(d.diluentId))).join(" + ");

  const common = () => ({ materialId: materialId!, label: label.trim() || `at ${target.trim()} %`, madeOn, description: note, sourceDilutionId: sourceId });
  const finish = (saving: Promise<string>) => void saving.then(onDone, (e: unknown) => setError(t.failed(e instanceof Error ? e.message : String(e))));
  const saveUnweighed = () =>
    finish(
      createUnweighedBottle(local.db, local.userId, {
        ...common(),
        target: percentToFraction(target)!,
        diluents: rows.map((r) => ({ diluentId: r.diluentId, share: r.share.trim() ? percentToFraction(r.share) : null })),
      }),
    );
  const saveWeighed = () =>
    finish(
      createBottle(local.db, local.userId, {
        ...common(),
        materialUg: mgToUg(weighedMaterial)!,
        diluents: rows.map((r) => ({ diluentId: r.diluentId, massUg: mgToUg(r.weighed)! })),
      }),
    );

  return (
    <section className="dilutions new-dilution" aria-label={t.newBottle}>
      {/* The title on the left, «Cancel» a button to press (audit F-12). */}
      <div className="title-bar">
        <h2 className="page-title">{t.newBottle}</h2>
        <span className="buttons">
          <Button variant="secondary" onClick={onCancel}>
            {t.cancel}
          </Button>
        </span>
      </div>

      {materialId ? (
        <p className="nd-material">
          {t.material}: <strong>{name(materialId)}</strong>{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              setMaterialId(null);
              setSourceId(null);
            }}
          >
            {t.change}
          </button>
        </p>
      ) : (
        <div className="field">
          <MaterialPicker label={t.material} placeholder={t.pickMaterial} options={materials} entries={searchEntriesOf(data)} onPick={setMaterialId} />
        </div>
      )}

      {materialId && (
        <>
          <div className="field nd-mode" role="group" aria-label={w.modeLabel}>
            <span className="pills">
              {(["have", "calculate"] as const).map((m) => (
                <Pill key={m} pressed={mode === m} onPress={() => setMode(m)}>
                  {w.modes[m]}
                </Pill>
              ))}
            </span>
          </div>
          {mode === "have" && <p className="hint">{w.haveHint}</p>}
          <div className="field nd-from" role="group" aria-label={w.from}>
            <span className="nd-label">{w.from}</span>
            <span className="pills">
              {materialId &&
                startingPoints(data.catalog, materialId).map((p) => (
                  <Pill key={p.id ?? ""} pressed={sourceId === p.id} onPress={() => setSourceId(p.id)} title={p.bottle?.label ?? undefined}>
                    {startingText(data.catalog, materialId, p, (id) => shortName(data.catalog.materials.get(id)), texts.dilutions.weigh.start)}
                  </Pill>
                ))}
            </span>
          </div>


          <label className="field nd-target">
            {mode === "have" ? w.haveTarget : t.target}
            <PercentInput value={target} onChange={setTarget} />
          </label>

          {rows.map((r, i) => (
            <div key={i} className="diluent-row">
              <div className="field diluent-field">
                <span className="field-label">{t.diluent}</span>
                <DiluentPicker label={t.diluent} diluents={diluents} value={r.diluentId} onChange={(id) => setRow(i, { diluentId: id })} />
              </div>
              {rows.length > 1 && (
                <label className="field share">
                  {t.share}
                  <PercentInput value={r.share} placeholder={t.rest} onChange={(v) => setRow(i, { share: v })} />
                </label>
              )}
              {rows.length > 1 && (
                <button type="button" className="link" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                  {t.removeDiluent}
                </button>
              )}
            </div>
          ))}
          <Button
            variant="secondary"
            className="nd-add-diluent"
            onClick={() => setRows([...rows, { diluentId: diluents.find((d) => !rows.some((r) => r.diluentId === d.id))?.id ?? firstDpg, share: "", weighed: "" }])}
          >
            + {t.diluent}
          </Button>

          {mode === "calculate" && state.examples.length > 0 && (
            <ul className="nd-examples" aria-label={w.examples}>
              {state.examples.map((e) => (
                <li key={e.totalUg.toString()}>{w.example(mass(e.totalUg), mass(e.plan.materialUg), diluentList(e.plan.diluents))}</li>
              ))}
            </ul>
          )}

          {mode === "calculate" && (
          <div className="nd-amounts">
            <label className="field">
              {sourceName ? w.sourceWeighed(sourceName) : w.materialWeighed}
              <MassInput
                base="mg"
                value={drive === "total" && state.plan ? mgText(state.plan.materialUg) : materialMg}
                onChange={(v) => {
                  setDrive("material");
                  setMaterialMg(v);
                }}
              />
            </label>
            <span className="nd-or">{w.orTotal}</span>
            <label className="field">
              {w.totalWanted}
              <MassInput
                base="mg"
                value={drive === "material" && state.plan ? mgText(state.plan.totalUg) : totalMg}
                onChange={(v) => {
                  setDrive("total");
                  setTotalMg(v);
                }}
              />
            </label>
          </div>
          )}
          {mode === "calculate" && state.plan && (
            <div className="nd-plan-row">
              <p className="nd-plan" role="status">
                {drive === "material" ? w.add(diluentList(state.plan.diluents)) : w.weigh(`${mass(state.plan.materialUg)} ${sourceName ?? name(materialId)} + ${diluentList(state.plan.diluents)}`)}
              </p>
              <Button
                variant="secondary"
                title={w.fillWeighedHint}
                onClick={() => {
                  const filled = weighedFromPlan(state.plan!, rows);
                  setWeighedMaterial(filled.material);
                  setRows(filled.rows);
                }}
              >
                {w.fillWeighed}
              </Button>
            </div>
          )}

          {/* A bottle you have: its weights folded, optional; one to calculate: in view. */}
          <details className="weighed" open={mode === "calculate" || undefined}>
            <summary>{mode === "have" ? w.refine : w.weighedReally}</summary>
            <p className="hint">{w.weighedReallyHint}</p>
            <div className="nd-weights">
              <label className="field">
                {sourceName ? w.sourceWeighed(sourceName) : t.materialGrams}
                <MassInput base="mg" value={weighedMaterial} onChange={setWeighedMaterial} />
              </label>
              {rows.map((r, i) => (
                <label key={i} className="field">
                  {t.diluentGrams(name(r.diluentId))}
                  <MassInput base="mg" value={r.weighed} onChange={(v) => setRow(i, { weighed: v })} />
                </label>
              ))}
            </div>
            {state.weighed && (
              <p className="result" role="status">
                {w.exactNow(percent(state.weighed.fraction, 4), mass(state.weighed.totalUg))}
              </p>
            )}
          </details>

          <label className="field">
            {t.label}
            <input value={label} placeholder={`at ${target.trim()} %`} onChange={(e) => setLabel(e.target.value)} />
          </label>
          <div className="pair">
            <label className="field">
              {t.madeOn}
              <input type="date" value={madeOn} onChange={(e) => setMadeOn(e.target.value)} />
            </label>
            <label className="field">
              {t.note}
              <input value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>

          <FailureNote message={state.problem && w.problem[state.problem]} />
          <FailureNote message={error} />
          <div className="actions">
            {mode === "calculate" && (
              <Button variant="secondary" disabled={!state.aimed} onClick={saveUnweighed}>
                {w.saveUnweighed}
              </Button>
            )}
            <Button variant="primary" disabled={saving === null} onClick={saving === "weighed" ? saveWeighed : saveUnweighed}>
              {mode === "have" ? w.save : w.saveWeighed}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
