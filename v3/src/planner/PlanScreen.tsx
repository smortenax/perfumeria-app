import { useState } from "react";
import type { LocalDatabase } from "../db/local/database";
import { deletePlan, planFromFormula, startFormula, updatePlan } from "../db/plan-records";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { ConfirmDialog, PromptDialog } from "../ui/Dialog";
import { Planner, usePlan } from "./Planner";
import { UseYours } from "./UseYours";
import { editPlanLine } from "../db/plans";
import { useLastBottles } from "../db/last-bottles";
import { FromThisPlan, StartFromPlan } from "./StartFromPlan";
import { planPours } from "./plan-pours";

const t = texts.plans;

/**
 * The planner of a formula, or (V3-125) of a plan of yours on its own: then «Start a formula from this plan» and the
 * formulas started from it go above its lines, with renaming and deleting it. A formula's plan can be saved as a plan.
 */
export function PlanScreen(props: {
  data: GlossaryData;
  local: LocalDatabase;
  id: string;
  /** Back: to the plans when it is a plan of its own, to the bench when a formula's. */
  onBack: (ownPlan: boolean) => void;
  onImport: () => void;
  onOpenFormula: (id: string) => void;
  onOpenPlan: (id: string) => void;
  fail: (e: unknown) => void;
}) {
  const { data, local } = props;
  const plan = data.plans.find((p) => p.id === props.id);
  const formula = plan ? undefined : data.formulas.find((f) => f.id === props.id);
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  // Two places that need not share the screen (the user, 2026-12-10: «que vivan en sitios separados»): first the plan
  // (dictate and pick), then, past the arrow on the right, starting a formula from it.
  const [step, setStep] = useState<"plan" | "start">("plan");
  const rows = usePlan(local, props.id);
  const lastUsed = useLastBottles(local);
  const started = plan ? data.formulas.filter((f) => f.planId === plan.id) : [];
  return (
    <>
      {plan && dialog === "rename" && (
        <PromptDialog
          title={t.rename}
          label={t.newPlanName}
          initial={plan.name}
          acceptLabel={t.rename}
          submit={(v) => {
            if (v.trim() === "") return texts.library.nameNeeded;
            void updatePlan(local.db, local.userId, plan.id, { name: v }).catch(props.fail);
            return null;
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {plan && dialog === "delete" && (
        <ConfirmDialog
          title={t.deleteTitle(plan.name)}
          text={t.deleteText}
          danger
          acceptLabel={t.delete}
          onConfirm={() => void deletePlan(local.db, local.userId, plan.id).then(() => props.onBack(true), props.fail)}
          onClose={() => setDialog(null)}
        />
      )}
      {plan && step === "start" ? (
        <div className="planner plan-start-step">
          <header className="planner-head">
            <button type="button" className="planner-back" aria-label={t.backToPlan} title={t.backToPlan} onClick={() => setStep("plan")}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 3L5 8l5 5" />
              </svg>
            </button>
            <span className="planner-crumb">
              {t.crumb} / {plan.name} /
            </span>
            <h1>{t.startShort}</h1>
          </header>
          {rows.length > 0 ? (
            <StartFromPlan
              catalog={data.catalog}
              plan={plan}
              rows={rows}
              workbenches={data.workbenches}
              started={started}
              onStart={({ sameBottle, ...input }) =>
                startFormula(local.db, local.userId, plan.id, { ...input, pours: sameBottle ? planPours(data.catalog, rows).pours : [] }).then(props.onOpenFormula, props.fail)
              }
            />
          ) : (
            <p className="muted">{t.emptyPlan}</p>
          )}
          <FromThisPlan formulas={started} onOpen={props.onOpenFormula} />
        </div>
      ) : (
        <Planner
          data={data}
          local={local}
          formulaId={props.id}
          onBack={() => props.onBack(plan !== undefined)}
          onImport={props.onImport}
          above={() => (
            <>
            <UseYours
              catalog={data.catalog}
              rows={rows}
              lastUsed={lastUsed}
              onSwap={(rowId, materialId, dilutionId) => editPlanLine(local.db, local.userId, props.id, rowId, { materialId, dilutionId }).catch(props.fail)}
            />
            {plan ? (
              <span className="plan-own-actions">
                <Button variant="secondary" onClick={() => setDialog("rename")}>
                  {t.rename}
                </Button>
                <Button variant="danger" onClick={() => setDialog("delete")}>
                  {t.delete}
                </Button>
              </span>
            ) : formula && rows.length > 0 ? (
              <span className="plan-own-actions">
                <Button
                  variant="secondary"
                  title={t.saveAsPlanTitle}
                  onClick={() => void planFromFormula(local.db, local.userId, formula.id, formula.name).then(props.onOpenPlan, props.fail)}
                >
                  {t.saveAsPlan}
                </Button>
              </span>
            ) : null}
            </>
          )}
        />
      )}
      {/* The arrow on the right: from the plan to starting a formula from it. */}
      {plan && step === "plan" && (
        <button type="button" className="plan-next" title={t.start} onClick={() => setStep("start")}>
          <span className="plan-next-text">{t.startArrow(started.length)}</span>
          <span className="plan-next-arrow" aria-hidden="true">
            →
          </span>
        </button>
      )}
    </>
  );
}
