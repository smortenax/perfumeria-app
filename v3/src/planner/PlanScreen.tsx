import { useState } from "react";
import type { LocalDatabase } from "../db/local/database";
import { deletePlan, planFromFormula, startFormula, updatePlan } from "../db/plan-records";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { ConfirmDialog, PromptDialog } from "../ui/Dialog";
import { Planner } from "./Planner";
import { FromThisPlan, StartFromPlan } from "./StartFromPlan";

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
      <Planner
        data={data}
        local={local}
        formulaId={props.id}
        onBack={() => props.onBack(plan !== undefined)}
        onImport={props.onImport}
        above={(rows) =>
          plan ? (
            <>
              <span className="plan-own-actions">
                <Button variant="secondary" onClick={() => setDialog("rename")}>
                  {t.rename}
                </Button>
                <Button variant="danger" onClick={() => setDialog("delete")}>
                  {t.delete}
                </Button>
              </span>
              {rows.length > 0 && (
                <StartFromPlan
                  catalog={data.catalog}
                  plan={plan}
                  rows={rows}
                  workbenches={data.workbenches}
                  started={started}
                  onStart={(input) => startFormula(local.db, local.userId, plan.id, input).then(props.onOpenFormula, props.fail)}
                />
              )}
              <FromThisPlan formulas={started} onOpen={props.onOpenFormula} />
            </>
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
          ) : null
        }
      />
    </>
  );
}
