import { useId, useState } from "react";
import { Button } from "../Button";
import { deleteFormula, FormulaInUse, type FormulaRecord, moveFormula } from "../db/formulas";
import type { LocalDatabase } from "../db/local/database";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { Modal } from "../ui/Dialog";

const t = texts.library;

/**
 * What can be done with a formula from its row in Formulation, without opening it (the user, 2026-12-23: «que pueda borrar
 * una fórmula desde el propio sitio donde veo los bancos»): move it to another bench, or delete it, asking first.
 */
export function FormulaActions(props: { data: GlossaryData; local: LocalDatabase; formula: FormulaRecord; onClose: () => void }) {
  const { data, local, formula } = props;
  const [deleting, setDeleting] = useState(false);
  const [bench, setBench] = useState(formula.workbenchId);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const run = (work: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    work().then(props.onClose, (e: unknown) => {
      setError(e instanceof FormulaInUse ? t.inUse(e.materials) : t.notDone(e instanceof Error ? e.message : String(e)));
      setBusy(false);
    });
  };
  if (deleting)
    return (
      <Modal key="delete" danger title={t.deleteTitle} acceptLabel={t.deleteConfirm} error={error} onCancel={props.onClose} onAccept={() => run(() => deleteFormula(local.db, data.catalog, local.userId, formula.id))}>
        <p className="help">{t.deleteText(formula.name)}</p>
      </Modal>
    );
  return (
    <Modal
      key="move"
      title={t.actionsTitle(formula.name)}
      acceptLabel={t.move}
      error={error}
      onCancel={props.onClose}
      onAccept={() => (bench === formula.workbenchId ? props.onClose() : run(() => moveFormula(local.db, local.userId, formula.id, bench)))}
    >
      <label className="field" htmlFor={id}>
        <span>{t.moveTo}</span>
        <select id={id} value={bench} onChange={(e) => setBench(e.target.value)}>
          {[...data.workbenches]
            .sort((a, b) => a.name.localeCompare(b.name, "es"))
            .map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
        </select>
      </label>
      <p className="help">{t.moveHelp}</p>
      <Button variant="danger" onClick={() => setDeleting(true)}>
        {t.delete}
      </Button>
    </Modal>
  );
}
