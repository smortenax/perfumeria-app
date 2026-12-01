import { useMemo, useState } from "react";
import type { FormulaRecord } from "../db/formulas";
import { todayIso } from "../db/macerations";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { ownConcentration } from "../lib/recipe";
import { trialLabel, type TrialInfo } from "./content";
import { readJobs, type PrintJob } from "./jobs";
import { SavedJobs } from "./SavedJobs";
import { TrialLabel, TrialPreview } from "./TrialLabel";
import type { Printer } from "./usePrinter";

const t = texts.labels;

/** What a formula's record lends its test label (without its pours: the weight is the final batch, if set). */
export function trialInfoOf(f: Pick<FormulaRecord, "name" | "workBatchUg" | "finalBatchUg">): Omit<TrialInfo, "day"> {
  return { name: f.name, massUg: f.finalBatchUg, concentration: ownConcentration(f.workBatchUg, f.finalBatchUg) };
}

/**
 * «Formulas» in Labels (the user, 2026-12-01: «deberia estar separado la parte de etiquetas de fórmulas
 * o de formulaciones de las etiquetas de materiales, para que no se haga tan grande»): the test labels
 * kept from the bench, and a test label for any of your formulas, the most recently changed first.
 */
export function FormulaLabels({ formulas, p, jobs, onJobs }: { formulas: readonly FormulaRecord[]; p: Printer; jobs: readonly PrintJob[]; onJobs: (jobs: PrintJob[]) => void }) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [editing, setEditing] = useState<FormulaRecord | null>(null);
  const day = todayIso();
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return formulas
      .filter((f) => !q || f.name.toLowerCase().includes(q))
      .map((f) => ({ f, label: trialLabel({ ...trialInfoOf(f), day }) }))
      .sort((a, b) => (b.f.updatedAt ?? b.f.createdAt ?? "").localeCompare(a.f.updatedAt ?? a.f.createdAt ?? ""));
  }, [formulas, query, day]);
  const picked = rows.filter((x) => chosen.has(x.f.id));
  const toggle = (id: string) =>
    setChosen((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <SavedJobs jobs={jobs} kind="formula" p={p} onChange={onJobs} />
      <div className="labels-pick">
        <input type="search" value={query} placeholder={t.formulaSearchHint} aria-label={t.formulaSearch} onChange={(e) => setQuery(e.target.value)} />
        <Button variant="primary" disabled={p.busy || picked.length === 0} onClick={() => void p.print(picked.map((x) => x.label))}>
          {t.print(picked.length)}
        </Button>
        <Button disabled={chosen.size === 0} onClick={() => setChosen(new Set())}>
          {t.none}
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="hint">{t.noFormulas}</p>
      ) : (
        <ul className="labels-list">
          {rows.map((x) => (
            <li key={x.f.id}>
              <label>
                <input type="checkbox" checked={chosen.has(x.f.id)} onChange={() => toggle(x.f.id)} />
                <TrialPreview big={x.label.big} small={x.label.small} tape={p.tape} />
              </label>
              <Button onClick={() => setEditing(x.f)}>{t.editLabel}</Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <TrialLabel
          info={trialInfoOf(editing)}
          onClose={() => setEditing(null)}
          onKept={() => onJobs(readJobs())}
        />
      )}
    </>
  );
}
