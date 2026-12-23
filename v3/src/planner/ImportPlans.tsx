import { useId, useMemo, useState } from "react";
import { Button } from "../Button";
import { createWorkbench } from "../db/formulas";
import type { LocalDatabase } from "../db/local/database";
import { importFormula } from "../db/plan-records";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { NO_PICKS, benchFor, benchNameOf, type Picks, planFileName, planFileText, planLines, readPlan, readyLines, reviewPlan } from "./plan-review";
import { PlanReviewTable } from "./PlanReviewTable";
import "../dilution/dilutions.css";
import "./planner.css";

const t = texts.importPlans;
const one = texts.importPlan;

/** The select's value for a bench of its own, not made yet. */
const NEW = "new";

interface Entry {
  readonly id: number;
  readonly fileName: string;
  /** null: the file could not be opened. */
  readonly text: string | null;
  /** What you changed by hand; what you did not is proposed from the file. */
  readonly bench?: string;
  readonly newBench?: string;
  readonly name?: string;
  readonly chosen: Picks;
  readonly bottles: Picks;
  readonly open: boolean;
  /** The formula it became, once imported; a failure is kept so that it can be tried again. */
  readonly formulaId?: string;
  readonly failure?: string;
}

/**
 * «Import plans» (the user, 2026-12-23: «que pueda importar el plan dentro de un banco, importar otro plan dentro de otro
 * banco y así sin tener como que luego entrar dentro del plan»): several files at once, each a new formula with its plan in
 * its own bench, one of yours or a new one named after the file. Each file is reviewed as in «Import a plan»; only the button writes.
 */
export function ImportPlans(props: { data: GlossaryData; local: LocalDatabase; onOpen: (formulaId: string) => void; onClose: () => void }) {
  const { data, local } = props;
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [prefix, setPrefix] = useState("");
  const [saving, setSaving] = useState(false);
  const ids = { file: useId(), prefix: useId() };
  const change = (id: number, changes: Partial<Entry>) => setEntries((all) => all.map((e) => (e.id === id ? { ...e, ...changes } : e)));

  const add = async (files: readonly File[]) => {
    const read = await Promise.all(files.map(async (f) => ({ fileName: f.name, text: await planFileText(f).catch(() => null) })));
    setEntries((all) => {
      const from = all.reduce((max, e) => Math.max(max, e.id + 1), 0);
      return [...all, ...read.map((r, i) => ({ ...r, id: from + i, chosen: NO_PICKS, bottles: NO_PICKS, open: false }))];
    });
  };

  const reviewed = useMemo(
    () =>
      new Map(
        entries.map((e) => {
          const base = planFileName(e.fileName);
          const read = e.text?.trim() ? readPlan(e.text, base) : null;
          const plan = read?.ok ? read.plan : null;
          const problem = !read
            ? one.unreadable
            : read.ok
              ? null
              : "table" in read
                ? one.tableRefused[read.problem]
                : read.problem === "unknown-format"
                  ? one.unknownFormat(read.format ?? "")
                  : one.refused[read.problem];
          return [e.id, { plan, problem, matches: plan ? reviewPlan(plan, data.catalog, data.index, local.userId) : [], base }] as const;
        }),
      ),
    // The picks change no reading: only the files do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entries.map((e) => e.id).join(","), data.catalog, data.index, local.userId],
  );

  const rows = entries.map((e) => {
    const { plan, problem, matches, base } = reviewed.get(e.id)!;
    const proposed = benchNameOf(base);
    const yours = benchFor(proposed, data.workbenches);
    const bench = e.bench ?? yours?.id ?? NEW;
    const newBench = e.newBench ?? `${prefix}${proposed}`;
    const name = e.name ?? plan?.name ?? base;
    const { lines, repeated } = readyLines(data.catalog, matches, e.chosen, e.bottles);
    const ready = plan !== null && lines.length > 0 && name.trim() !== "" && (bench !== NEW || newBench.trim() !== "") && e.formulaId === undefined;
    return { e, plan, problem, matches, bench, newBench, name, lines, repeated, ready, left: matches.length - lines.length };
  });
  const toImport = rows.filter((r) => r.ready);
  const waiting = toImport.reduce((n, r) => n + r.left, 0);
  const done = entries.filter((e) => e.formulaId !== undefined).length;

  const confirm = async () => {
    setSaving(true);
    // Two files for the same new bench share it: it is made once.
    const made = new Map<string, string>();
    for (const r of toImport) {
      try {
        let workbenchId = r.bench;
        if (workbenchId === NEW) {
          const key = r.newBench.trim();
          workbenchId = made.get(key) ?? (await createWorkbench(local.db, local.userId, { name: key }));
          made.set(key, workbenchId);
        }
        const formulaId = await importFormula(local.db, local.userId, {
          name: r.name.trim(),
          workbenchId,
          notes: one.note(r.plan!.name ?? "—", r.plan!.source, r.plan!.created),
          lines: planLines(data.catalog, r.lines, r.e.bottles),
        });
        change(r.e.id, { formulaId, bench: workbenchId, failure: undefined, open: false });
      } catch (error) {
        // The others go on; this one stays, to try again in the bench made for it.
        const benchId = made.get(r.newBench.trim());
        change(r.e.id, { failure: one.failed(error instanceof Error ? error.message : String(error)), ...(r.bench === NEW && benchId ? { bench: benchId } : {}) });
      }
    }
    setSaving(false);
  };

  return (
    <section
      className="dilutions import-sheet import-plan"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!saving) void add([...e.dataTransfer.files]);
      }}
    >
      <div className="title-bar">
        <h2 className="page-title">{t.title}</h2>
        <span className="buttons">
          <Button variant="secondary" onClick={props.onClose}>
            {done > 0 ? t.close : one.cancel}
          </Button>
        </span>
      </div>
      <p className="hint">{t.hint}</p>
      <div className="import-file-fields">
        <label className="field" htmlFor={ids.file}>
          <span>
            {t.files} <span className="hint">{t.drop}</span>
          </span>
          <input
            id={ids.file}
            type="file"
            multiple
            disabled={saving}
            accept=".json,.xlsx,.csv,.tsv,.txt,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              // The same file can be chosen again after it is taken off the list.
              e.target.value = "";
              void add(files);
            }}
          />
        </label>
        <label className="field" htmlFor={ids.prefix}>
          {t.prefix}
          <input id={ids.prefix} value={prefix} placeholder={t.prefixHint} disabled={saving} onChange={(e) => setPrefix(e.target.value)} />
        </label>
      </div>
      {rows.length > 0 && (
        <>
          <ul className="import-files">
            {rows.map((r) => {
              const { e } = r;
              const fixed = saving || e.formulaId !== undefined;
              return (
                <li key={e.id} aria-label={e.fileName}>
                  <div className="import-file-head">
                    <strong>{e.fileName}</strong>
                    {r.plan && <span className="hint">{e.formulaId !== undefined ? t.imported(r.lines.length, r.matches.length) : one.count(r.matches.length, r.lines.length)}</span>}
                    {r.plan && r.left > 0 && e.formulaId === undefined && <span className="hint import-problem">{t.left(r.left)}</span>}
                    <span className="buttons">
                      {e.formulaId !== undefined ? (
                        <Button variant="secondary" onClick={() => props.onOpen(e.formulaId!)}>
                          {t.open}
                        </Button>
                      ) : (
                        <>
                          {r.plan && (
                            <Button variant="secondary" aria-expanded={e.open} disabled={saving} onClick={() => change(e.id, { open: !e.open })}>
                              {e.open ? t.hide : t.review}
                            </Button>
                          )}
                          <Button variant="secondary" disabled={saving} onClick={() => setEntries((all) => all.filter((x) => x.id !== e.id))}>
                            {t.takeOff}
                          </Button>
                        </>
                      )}
                    </span>
                  </div>
                  {r.problem && <p className="hint import-problem">{r.problem}</p>}
                  {e.failure && <p className="hint import-problem">{e.failure}</p>}
                  {r.plan && (
                    <div className="import-file-fields">
                      <label className="field">
                        <span>{t.bench}</span>
                        <select value={r.bench} disabled={fixed} onChange={(x) => change(e.id, { bench: x.target.value })}>
                          <option value={NEW}>{t.newBench}</option>
                          {[...data.workbenches]
                            .sort((a, b) => a.name.localeCompare(b.name, "es"))
                            .map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name}
                              </option>
                            ))}
                        </select>
                      </label>
                      {r.bench === NEW && (
                        <label className="field">
                          <span>{t.newBenchName}</span>
                          <input value={r.newBench} disabled={fixed} onChange={(x) => change(e.id, { newBench: x.target.value })} />
                        </label>
                      )}
                      <label className="field">
                        <span>{t.formula}</span>
                        <input value={r.name} disabled={fixed} onChange={(x) => change(e.id, { name: x.target.value })} />
                      </label>
                    </div>
                  )}
                  {e.open && r.plan && (
                    <PlanReviewTable
                      catalog={data.catalog}
                      matches={r.matches}
                      repeated={r.repeated}
                      chosen={e.chosen}
                      bottles={e.bottles}
                      onChoose={(line, id) => change(e.id, { chosen: new Map(e.chosen).set(line, id) })}
                      onBottle={(line, id) => change(e.id, { bottles: new Map(e.bottles).set(line, id) })}
                    />
                  )}
                  {e.open && r.repeated.length > 0 && <p className="hint import-problem">{one.repeated(r.repeated.join(", "))}</p>}
                </li>
              );
            })}
          </ul>
          <p className="hint" role="status">
            {[done > 0 ? t.done(done) : null, waiting > 0 ? t.waiting(waiting) : null].filter((x) => x).join(" ")}
          </p>
          {(toImport.length > 0 || done === 0) && (
            <div className="actions">
              <Button variant="primary" disabled={toImport.length === 0 || saving} onClick={() => void confirm()}>
                {saving ? one.saving : t.confirm(toImport.length)}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
