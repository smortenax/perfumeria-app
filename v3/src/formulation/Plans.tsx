import { useEffect, useState } from "react";
import type { LocalDatabase } from "../db/local/database";
import { normalize } from "../db/search";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { EmptyState } from "../EmptyState";
import { Button } from "../Button";
import { Chip } from "../ui/Chip";
import { PromptDialog } from "../ui/Dialog";

const t = texts.plans;

/**
 * The «Plans» tab of Formulation (V3-125; the user, 2026-12-10: «el plan en cierta manera debería ir antes de la fórmula… del
 * plan puedes pasar a una fórmula»): your plans on their own, each with its materials and the formulas started from it.
 * A plan opens in the planner, where its formulas start.
 */
export function Plans(props: {
  data: GlossaryData;
  local: LocalDatabase;
  query: string;
  onOpen: (planId: string) => void;
  onNew: (name: string) => void;
  onImport?: () => void;
}) {
  const { data } = props;
  const lines = usePlanLineCounts(props.local);
  const [asking, setAsking] = useState(false);
  const words = normalize(props.query).split(/\s+/).filter((w) => w);
  const bench = (id: string | null) => (id ? (data.workbenches.find((w) => w.id === id)?.name ?? null) : null);
  const shown = data.plans
    .filter((p) => words.every((w) => normalize(`${p.name} ${bench(p.workbenchId) ?? ""}`).includes(w)))
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  const actions = (
    <span className="buttons">
      {props.onImport && (
        <Button variant="secondary" onClick={props.onImport}>
          {texts.importPlan.button}
        </Button>
      )}
      <Button variant="primary" onClick={() => setAsking(true)}>
        {t.newPlan}
      </Button>
    </span>
  );
  return (
    <div className="plans-tab">
      {asking && (
        <PromptDialog
          title={t.newPlan}
          label={t.newPlanName}
          help={t.newPlanHelp}
          acceptLabel={texts.library.create}
          submit={(v) => {
            if (v.trim() === "") return texts.library.nameNeeded;
            props.onNew(v.trim());
            return null;
          }}
          onClose={() => setAsking(false)}
        />
      )}
      {data.plans.length === 0 ? (
        <EmptyState title={t.none} text={t.noneText}>
          {actions}
        </EmptyState>
      ) : (
        <>
          <div className="bench-head">{actions}</div>
          <ul className="formula-rows">
            {shown.map((p) => {
              const formulas = data.formulas.filter((f) => f.planId === p.id).length;
              return (
                <li key={p.id} className="formula-row-wrap">
                  <button type="button" className="formula-row" onClick={() => props.onOpen(p.id)}>
                    <span className="formula-main">
                      <span className="formula-name">{p.name}</span>
                      <span className="formula-detail">
                        {[t.lines(lines.get(p.id) ?? 0), t.formulas(formulas), bench(p.workbenchId) ? t.forBench(bench(p.workbenchId)!) : null].filter((x) => x).join(" · ")}
                      </span>
                      {p.notes.trim() && <span className="formula-detail formula-notes">{p.notes.trim().split("\n")[0]}</span>}
                    </span>
                    {formulas > 0 && <Chip>{t.formulas(formulas)}</Chip>}
                    <span className="formula-open" aria-hidden="true">
                      →
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/** How many lines each plan of yours has, live. */
function usePlanLineCounts(local: LocalDatabase): ReadonlyMap<string, number> {
  const [counts, setCounts] = useState<ReadonlyMap<string, number>>(new Map());
  useEffect(() => {
    const abort = new AbortController();
    local.powerSync.watch(
      "SELECT plan_id AS planId, count(*) AS n FROM formula_plan_lines WHERE plan_id IS NOT NULL GROUP BY plan_id",
      [],
      { onResult: (r) => setCounts(new Map(((r.rows?._array ?? []) as { planId: string; n: number }[]).map((x) => [x.planId, Number(x.n)]))) },
      { signal: abort.signal },
    );
    return () => abort.abort();
  }, [local]);
  return counts;
}
