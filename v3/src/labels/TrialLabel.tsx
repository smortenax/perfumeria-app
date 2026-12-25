import { useEffect, useRef, useState } from "react";
import { todayIso } from "../db/macerations";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { Modal } from "../ui/Dialog";
import { trialLabel, type TrialInfo } from "./content";
import { saveJob, type PrintLine } from "./jobs";
import type { Tape } from "./media";
import { canReachPrinter } from "./printer";
import { PrinterButtons, PrinterStatus, TapeControls } from "./PrinterControls";
import { drawText, pixelsOf } from "./render";
import { usePrinter } from "./usePrinter";
import "./labels.css";

/** The allergen label of a finished perfume: the bench opens it through this, its one door to Labels. */
export { AllergenLabel, AllergenLabelDoor } from "./AllergenLabel";

const t = texts.labels;
const MAX_COPIES = 20;

/**
 * «Test label» from a formula's options (the user, 2026-11-26: «diseñar una etiqueta para cuando se
 * hagan pruebas de perfumes asi se puede desde la formulacion sacar etiqueta»): the label of a test
 * bottle, filled from the formula (its name and strength big; «Test», the day and the weight small),
 * both lines editable, as many copies as bottles, and printed on the P15 as the bottles' labels are.
 * «Keep in Labels» leaves it in «Saved batches» of Dilutions › Labels, to print it later or from
 * another device (the phone without Bluetooth, say).
 */
export function TrialLabel({ info, onClose, onKept }: { info: Omit<TrialInfo, "day">; onClose: () => void; onKept?: () => void }) {
  const p = usePrinter();
  const [first] = useState(() => trialLabel({ ...info, day: todayIso() }));
  const [big, setBig] = useState(first.big);
  const [small, setSmall] = useState(first.small);
  const [copies, setCopies] = useState(1);
  const lines = (): PrintLine[] => Array.from({ length: copies }, () => ({ big: big.trim(), small: small.trim() }));
  const keep = () => {
    const ok = saveJob({ id: crypto.randomUUID(), kind: "formula", savedAt: new Date().toISOString(), day: todayIso(), lines: lines() });
    p.setStatus(ok ? t.kept(copies) : t.notKept);
    if (ok) onKept?.();
  };
  const reach = canReachPrinter();

  return (
    <Modal
      title={t.trialTitle}
      error={null}
      onCancel={onClose}
      acceptLabel={reach ? t.print(copies) : t.keep}
      onAccept={() => (reach ? void p.print(lines()) : keep())}
    >
      <p className="help">{t.trialHelp}</p>
      <label className="field">
        <span>{t.trialBig}</span>
        <input value={big} onChange={(e) => setBig(e.target.value)} />
      </label>
      <label className="field">
        <span>{t.trialSmall}</span>
        <input value={small} onChange={(e) => setSmall(e.target.value)} />
      </label>
      <label className="field">
        <span>{t.copies}</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_COPIES}
          value={copies}
          onChange={(e) => setCopies(Math.min(MAX_COPIES, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
        />
      </label>
      <TrialPreview big={big.trim()} small={small.trim()} tape={p.tape} />
      <div className="labels-bar trial-printer">
        <TapeControls p={p} />
        <PrinterButtons p={p} />
        {reach && (
          <Button disabled={p.busy} onClick={keep}>
            {t.keep}
          </Button>
        )}
        <PrinterStatus p={p} />
      </div>
    </Modal>
  );
}

/**
 * The bench's own door to the test label (the user, 2026-12-01: «cuando empiezo a hacer la formulación
 * imprimo una etiqueta en la que ponga el nombre de la formulación y la etiqueto. No hace falta como
 * guardarla para ya imprimirlo»): a button always in the formula's head, beside undo and redo, that
 * opens the label of what is on the bench now, the name as typed, saved or not.
 */
export function TrialLabelDoor({ info }: { info: () => Omit<TrialInfo, "day"> }) {
  const [open, setOpen] = useState<Omit<TrialInfo, "day"> | null>(null);
  return (
    <>
      <button type="button" className="tool" aria-label={t.trialDoor} title={t.trialDoor} onClick={() => setOpen(info())}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 9.5V3.5a1 1 0 0 1 1-1h6l6 6-7 7-6-6z" />
          <circle cx="6" cy="6" r="1.2" />
        </svg>
      </button>
      {open && <TrialLabel info={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** A two-line label as the printer will draw it, at its own dots. */
export function TrialPreview({ big, small, tape }: { big: string; small: string; tape: Tape }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => pixelsOf(drawText(big, small, tape, canvas).canvas);
    draw();
    // The font may arrive after the first drawing: draw again once it has.
    void document.fonts?.ready.then(draw);
  }, [big, small, tape]);
  return <canvas ref={ref} className="label-preview" role="img" aria-label={`${big} · ${small}`} />;
}
