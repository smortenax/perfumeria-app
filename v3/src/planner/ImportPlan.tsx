import { useEffect, useId, useMemo, useState } from "react";
import { Button } from "../Button";
import { FailureNote } from "../FailureNote";
import { createFormula, loadFormula, updateFormula } from "../db/formulas";
import { createPlan, updatePlan } from "../db/plan-records";
import type { LocalDatabase } from "../db/local/database";
import { loadPlan, replacePlan } from "../db/plans";
import { compose } from "../core/compose";
import { fractionOf } from "./lines";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { chosenLines, choiceOf, matchPlan } from "../import/plan-match";
import { Ratio } from "../core/arith/ratio";
import { readXlsxRows } from "../lib/xlsx";
import { mgText } from "../format/mass";
import { bottleOptions } from "./bottles";
import { planFromJson, type PlanFile } from "./plan-json";
import { partsText } from "./parts-text";
import { proposeBottle, onTopOf, templateFromText, withVariant, type ProposedBottle, type TemplateLine } from "./plan-table";
import "../dilution/dilutions.css";
import "./planner.css";

const t = texts.importPlan;

/**
 * «Import a plan» (V3-100): a perfumeria/plan/1 file becomes the plan of one of your formulas. Each
 * line shows what the file says and the material it found (by id, CAS or name), and you choose where it
 * goes: a new formula with the plan's name, or one of yours, replacing its plan or adding to it. Only
 * «Import» writes, all at once.
 *
 * A template table (2026-12-21, planner/plan-table.ts) comes in the same way: each row also finds its bottle among yours
 * and keeps what to put, so it becomes a weighed plan whose steps the bench offers with material and bottle chosen.
 */
export function ImportPlan(props: {
  data: GlossaryData;
  local: LocalDatabase;
  /** Opened from a formula's planner: it is the proposed destination. */
  formulaId?: string;
  /** Opened from a bench in Formulation: a new formula goes there. */
  workbenchId?: string;
  /** From the «Plans» tab (V3-125): the new destination is a plan of its own, not a formula. */
  asPlan?: boolean;
  onDone: (formulaId: string) => void;
  onCancel: () => void;
}) {
  const { data, local } = props;
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  // A JSON object is a plan file; anything else is read as a template table.
  const isJson = text.trim().startsWith("{");
  const read = useMemo(() => {
    if (!text.trim()) return null;
    if (isJson) return planFromJson(text);
    const r = templateFromText(text, fileName);
    return r.ok ? r : { ok: false as const, problem: r.problem, table: true };
  }, [text, isJson, fileName]);
  const plan: PlanFile | null = read?.ok ? read.plan : null;
  const templateOf = (index: number): TemplateLine | undefined => (isJson ? undefined : (plan?.lines[index - 1] as TemplateLine | undefined));
  const matches = useMemo(
    () =>
      plan
        ? matchPlan(plan.lines, data.catalog, data.index, local.userId).map((m) =>
            "template" in m.line ? withVariant(m, (m.line as TemplateLine).template.variant, data.catalog, data.index, local.userId) : m,
          )
        : [],
    [plan, data, local.userId],
  );
  const [chosen, setChosen] = useState<ReadonlyMap<number, string | null>>(new Map());
  const [bottles, setBottles] = useState<ReadonlyMap<number, string | null>>(new Map());
  const { lines: picked, repeated } = chosenLines(matches, chosen);
  /** A template line's bottle: yours if you picked one for this material, else the proposed one (undefined: none near). */
  const bottleFor = (index: number, materialId: string): ProposedBottle => {
    const tl = templateOf(index);
    if (!tl) return { dilutionId: undefined, off: false };
    const pick = bottles.get(index);
    if (pick !== undefined && bottleOptions(data.catalog, materialId).some((o) => o.id === pick)) return { dilutionId: pick, off: false };
    return proposeBottle(data.catalog, materialId, tl.template);
  };
  // A template line without a bottle waits: it is shown, and not imported until you pick one.
  const lines = isJson ? picked : picked.filter((l) => bottleFor(l.match.line.index, l.materialId).dilutionId !== undefined);

  const here = props.formulaId ? data.formulas.find((f) => f.id === props.formulaId) : undefined;
  const herePlan = props.formulaId ? data.plans.find((p) => p.id === props.formulaId) : undefined;
  const [where, setWhere] = useState<"new" | "existing">(here || herePlan ? "existing" : "new");
  const [target, setTarget] = useState<string>(here?.id ?? herePlan?.id ?? "");
  const [bench, setBench] = useState<string>(props.workbenchId ?? here?.workbenchId ?? data.workbenches[0]?.id ?? "");
  const [name, setName] = useState<string | null>(null);
  const [mode, setMode] = useState<"replace" | "add">("replace");
  const [planned, setPlanned] = useState(0);
  useEffect(() => {
    if (where !== "existing" || !target) return setPlanned(0);
    void loadPlan(local.db, local.userId, target).then((p) => setPlanned(p.length));
  }, [where, target, local]);
  // What the destination formula has weighed, pure, by material: a template can go on top of it.
  const [had, setHad] = useState<ReadonlyMap<string, Ratio>>(new Map());
  const [onTop, setOnTop] = useState(false);
  const toFormula = where === "existing" && data.formulas.some((f) => f.id === target);
  useEffect(() => {
    setHad(new Map());
    if (!toFormula) return;
    void loadFormula(local.db, data.catalog, local.userId, target).then(
      (f) => {
        const sums = new Map<string, Ratio>();
        for (const p of compose(f).parts) sums.set(p.material.key, (sums.get(p.material.key) ?? Ratio.ZERO).add(p.massUg));
        setHad(sums);
      },
      () => setHad(new Map()),
    );
  }, [toFormula, target, local, data.catalog]);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const ids = { paste: useId(), file: useId(), name: useId(), bench: useId(), which: useId() };

  const load = (next: string, file: string | null = null) => {
    setText(next);
    setFileName(file);
    setChosen(new Map());
    setBottles(new Map());
    setName(null);
  };
  const [fileProblem, setFileProblem] = useState(false);
  // An .xlsx is read here and shown as the table pasted, with tabs, as in «Import planned dilutions».
  const open = (file: File | undefined) => {
    if (!file) return;
    setFileProblem(false);
    const xlsx = /\.xlsx$/i.test(file.name) || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    const reading = xlsx ? file.arrayBuffer().then(readXlsxRows).then((rows) => rows.map((r) => r.map((c) => c.replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n")) : file.text();
    const base = file.name.replace(/\.(plan\.json|json|xlsx|csv|tsv|txt)$/i, "");
    reading.then((x) => load(x, base), () => setFileProblem(true));
  };
  const newName = name ?? plan?.name ?? "";
  const ready = plan !== null && lines.length > 0 && !saving && (where === "new" ? newName.trim() !== "" && (props.asPlan || bench !== "") : target !== "");
  const confirm = async () => {
    if (!plan) return;
    setSaving(true);
    try {
      const note = t.note(plan.name ?? "—", plan.source, plan.created);
      let id = target;
      const toPlan = data.plans.find((p) => p.id === target);
      if (where === "new") {
        id = props.asPlan
          ? await createPlan(local.db, local.userId, { name: newName.trim(), notes: note })
          : await createFormula(local.db, local.userId, { name: newName.trim(), workbenchId: bench, notes: note });
      } else if (toPlan) {
        await updatePlan(local.db, local.userId, target, { notes: toPlan.notes.trim() ? `${toPlan.notes.trim()}\n${note}` : note });
      } else {
        const notes = data.formulas.find((f) => f.id === target)?.notes.trim() ?? "";
        await updateFormula(local.db, local.userId, target, { notes: notes ? `${notes}\n${note}` : note });
      }
      await replacePlan(
        local.db,
        local.userId,
        id,
        lines.map(({ materialId, match }) => {
          const tl = templateOf(match.line.index);
          if (!tl) return { materialId, parts: match.line.parts!, shape: match.line.shape, groupName: match.line.group };
          // A template line is weighed (V3-124): its parts stay 0 and it counts by what is put of its bottle.
          const dilutionId = bottleFor(match.line.index, materialId).dilutionId ?? null;
          const massUg = onTop && toFormula && tl.template.massUg !== null ? onTopOf(tl.template.massUg, had.get(materialId), fractionOf(data.catalog, materialId, dilutionId)) : tl.template.massUg;
          return { materialId, parts: Ratio.ZERO, shape: null, groupName: match.line.group, massUg, dilutionId };
        }),
        where === "new" ? "replace" : planned > 0 ? mode : "replace",
      );
      props.onDone(id);
    } catch (e) {
      setFailure(t.failed(e instanceof Error ? e.message : String(e)));
      setSaving(false);
    }
  };
  const label = (id: string) => {
    const m = data.catalog.materials.get(id);
    return m ? `${m.name}${m.cas ? ` · ${m.cas}` : ""} · ${m.ownerId === null ? t.common : t.yours}` : "—";
  };
  const benchName = (id: string) => data.workbenches.find((w) => w.id === id)?.name ?? "";

  return (
    <section
      className="dilutions import-sheet import-plan"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        open(e.dataTransfer.files[0]);
      }}
    >
      <div className="title-bar">
        <h2 className="page-title">{t.title}</h2>
        <span className="buttons">
          <Button variant="secondary" onClick={props.onCancel}>
            {t.cancel}
          </Button>
        </span>
      </div>
      <p className="hint">{t.hint}</p>
      <label className="field" htmlFor={ids.file}>
        {t.file} <span className="hint">{t.drop}</span>
      </label>
      <input
        id={ids.file}
        type="file"
        accept=".json,.xlsx,.csv,.tsv,.txt,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(e) => open(e.target.files?.[0])}
      />
      <label className="field" htmlFor={ids.paste}>
        {t.paste}
      </label>
      <textarea id={ids.paste} rows={4} value={text} onChange={(e) => load(e.target.value)} spellCheck={false} />

      <FailureNote message={fileProblem ? t.unreadable : null} />
      <FailureNote
        message={read && !read.ok && ("table" in read ? t.tableRefused[read.problem] : read.problem === "unknown-format" ? t.unknownFormat(read.format ?? "") : t.refused[read.problem])}
      />

      {plan && (
        <>
          <p className="hint">
            {[plan.name ? t.fromFile(plan.name) : null, plan.created ? t.created(plan.created) : null, plan.source].filter((x) => x).join(" · ")}
          </p>
          <p className="hint" role="status">
            {t.count(plan.lines.length, lines.length)}
          </p>
          <div className="import-plan-table">
            <table className="import-list">
              <thead>
                <tr>
                  <th scope="col">{t.line}</th>
                  <th scope="col">{t.fileSays}</th>
                  <th scope="col" className="num">
                    {isJson ? t.parts : t.amount}
                  </th>
                  <th scope="col">{t.found}</th>
                  {!isJson && <th scope="col">{t.bottle}</th>}
                </tr>
              </thead>
              <tbody>
                {matches.map((m) => {
                  const value = choiceOf(m, chosen);
                  const tl = templateOf(m.line.index);
                  const bottle = value && tl ? bottleFor(m.line.index, value) : null;
                  const off = value === null || repeated.includes(m.line.index) || bottle?.dilutionId === undefined && tl !== undefined;
                  const pct = tl?.template.bottle?.kind === "percent" ? tl.template.bottle.text : "";
                  return (
                    <tr key={m.line.index} className={off ? "import-off" : undefined}>
                      <td className="num">{m.line.index}</td>
                      <td>
                        <strong>{m.line.material || "—"}</strong>
                        <span className="hint">
                          {" "}
                          {[tl?.template.variant, pct ? `${pct} %` : null, tl?.template.diluent, m.line.cas, m.line.group, m.line.shape ? `${t.shape}: ${texts.planner.shapes[m.line.shape]}` : null]
                            .filter((x) => x)
                            .join(" · ")}
                        </span>
                        {m.line.problem && <span className="hint import-problem"> · {t.problem[m.line.problem]}</span>}
                        {tl?.templateProblem && <span className="hint import-problem"> · {t.templateProblem[tl.templateProblem]}</span>}
                      </td>
                      <td className="num">{tl ? (tl.template.massUg !== null ? `${mgText(tl.template.massUg)} mg` : t.noAmount) : m.line.parts ? partsText(m.line.parts) : "—"}</td>
                      <td>
                        <span className={`status-chip import-${m.status === "invalid" ? "missing" : m.status}`}>{t.status[m.status]}</span>
                        {m.by && <span className="hint"> {t.by[m.by]}</span>}
                        {m.candidates.length > 0 && (
                          <select
                            aria-label={`${t.found}, ${t.line.toLowerCase()} ${m.line.index}`}
                            value={value ?? ""}
                            onChange={(e) => setChosen(new Map(chosen).set(m.line.index, e.target.value || null))}
                          >
                            <option value="">{t.skip}</option>
                            {m.candidates.map((c) => (
                              <option key={c.id} value={c.id}>
                                {label(c.id)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      {tl && (
                        <td>
                          {value && (
                            <select
                              aria-label={t.pickBottle(m.line.material)}
                              value={bottle?.dilutionId === undefined ? "" : (bottle.dilutionId ?? "neat")}
                              onChange={(e) => setBottles(new Map(bottles).set(m.line.index, e.target.value === "neat" ? null : e.target.value || null))}
                            >
                              {bottle?.dilutionId === undefined && <option value="">—</option>}
                              {bottleOptions(data.catalog, value).map((o) => (
                                <option key={o.id ?? `neat-${o.pill}`} value={o.id ?? "neat"}>
                                  {[o.pill, o.detail].filter((x) => x).join(" · ")}
                                </option>
                              ))}
                            </select>
                          )}
                          {value && bottle?.dilutionId === undefined && pct && <span className="hint import-problem"> {t.noBottle(pct)}</span>}
                          {value && bottle?.dilutionId !== undefined && bottle.off && !bottles.has(m.line.index) && pct && <span className="hint"> {t.bottleOff(pct)}</span>}
                          {value && bottle?.notPure && <span className="hint import-problem"> {t.notPure}</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {repeated.length > 0 && <p className="hint import-problem">{t.repeated(repeated.join(", "))}</p>}
          {matches.some((m) => m.status === "missing") && <p className="hint">{t.missingNote}</p>}
          {!isJson && <p className="hint">{t.templateNote}</p>}

          <fieldset className="import-plan-where">
            <legend>{t.destination}</legend>
            <label className="check">
              <input type="radio" name="plan-where" checked={where === "new"} onChange={() => setWhere("new")} /> {props.asPlan ? t.toNewPlan : t.toNew}
            </label>
            {where === "new" && (
              <div className={props.asPlan ? undefined : "pair"}>
                <label className="field" htmlFor={ids.name}>
                  {t.newName}
                  <input id={ids.name} value={newName} onChange={(e) => setName(e.target.value)} />
                </label>
                {!props.asPlan && <label className="field" htmlFor={ids.bench}>
                  {t.inBench}
                  <select id={ids.bench} value={bench} onChange={(e) => setBench(e.target.value)}>
                    {data.workbenches.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>}
              </div>
            )}
            <label className="check">
              <input type="radio" name="plan-where" checked={where === "existing"} onChange={() => setWhere("existing")} /> {t.toExisting}
            </label>
            {where === "existing" && (
              <>
                <label className="field" htmlFor={ids.which}>
                  {t.which}
                  <select id={ids.which} value={target} onChange={(e) => setTarget(e.target.value)}>
                    <option value="">—</option>
                    {[...data.plans]
                      .sort((a, b) => a.name.localeCompare(b.name, "es"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {texts.plans.crumb}: {p.name}
                        </option>
                      ))}
                    {[...data.formulas]
                      .sort((a, b) => benchName(a.workbenchId).localeCompare(benchName(b.workbenchId), "es") || a.name.localeCompare(b.name, "es"))
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} · {benchName(f.workbenchId)}
                        </option>
                      ))}
                  </select>
                </label>
                {planned > 0 && (
                  <div className="import-plan-mode">
                    <p className="hint">{t.hasPlan(planned)}</p>
                    <label className="check">
                      <input type="radio" name="plan-mode" checked={mode === "replace"} onChange={() => setMode("replace")} /> {t.replace} <span className="hint">· {t.replaceHelp}</span>
                    </label>
                    <label className="check">
                      <input type="radio" name="plan-mode" checked={mode === "add"} onChange={() => setMode("add")} /> {t.add} <span className="hint">· {t.addHelp}</span>
                    </label>
                  </div>
                )}
                {toFormula && !isJson && had.size > 0 && (
                  <label className="check">
                    <input type="checkbox" checked={onTop} onChange={(e) => setOnTop(e.target.checked)} /> {t.onTop} <span className="hint">· {t.onTopHelp(had.size)}</span>
                  </label>
                )}
              </>
            )}
          </fieldset>
          <div className="actions">
            <Button variant="primary" disabled={!ready} onClick={() => void confirm()}>
              {saving ? t.saving : t.confirm}
            </Button>
          </div>
        </>
      )}
      <FailureNote message={failure} onClose={() => setFailure(null)} floating />
    </section>
  );
}
