import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Dilution } from "../db/catalog";
import { inMyBench } from "../db/material-search";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { dilutionLabel, linesOf, sameNames, type LabelContent } from "./content";
import type { tapeOf } from "./media";
import { drawText, pixelsOf } from "./render";
import { PrinterButtons, PrinterStatus, TapeControls } from "./PrinterControls";
import { usePrinter, type Printer } from "./usePrinter";
import { hasPrintedLabel, markPrinted, readPrinted } from "./printed";
import { readJobs, type PrintJob } from "./jobs";
import { kindOf, type PrintJob as Job } from "./jobs";
import { PastBatches, SavedJobs } from "./SavedJobs";
import { pastBatches } from "./past-batches";
import { FormulaLabels } from "./FormulaLabels";
import { readStored, writeStored } from "../storage";
import "./labels.css";

const t = texts.labels;

// Dilutions holds one printer for its three modes, so a bottle printed while weighing and a batch printed
// here go through the same Bluetooth link (a second one would ask for the P15 again).
export { usePrinter, type Printer };
export { markPrinted };
export type { PrintLine } from "./jobs";

/**
 * The printer above «Add & weigh» (the user, 2026-12-01: «tal y como lleno un pote, puedo sacar la
 * etiqueta»): the tape, connect and what happened; each row prints its own label.
 */
export function WeighPrinterBar({ p }: { p: Printer }) {
  return (
    <div className="labels-bar weigh-printer" aria-label={texts.dilutions.weigh.printerBar}>
      <TapeControls p={p} />
      <PrinterButtons p={p} />
      <PrinterStatus p={p} />
    </div>
  );
}
const TABS = ["materials", "formulas"] as const;
type LabelsTab = (typeof TABS)[number];

const drawn = (l: LabelContent, tape: ReturnType<typeof tapeOf>, canvas?: HTMLCanvasElement) => {
  const { big, small } = linesOf(l);
  return drawText(big, small, tape, canvas).canvas;
};

/**
 * «Labels» in Dilutions (V3-110): pick bottles, see each label as it will print, and send them one
 * after another to a Marklife P15 by Bluetooth. Each batch saved in «Add & weigh» has its own «Print»,
 * from the print text kept apart when it was saved (jobs.ts; the user, 2026-11-24: «cada batch de
 * diluciones tenga un boton que sea imprimir una vez finalizado el batch»). Two tabs since 2026-12-01
 * («deberia estar separado la parte de etiquetas de fórmulas o de formulaciones de las etiquetas de
 * materiales»): «Materials», the bottles and their batches; «Formulas», the tests of your formulas.
 */
export function Labels({ data, all, printer }: { data: GlossaryData; all: readonly { materialId: string; d: Dilution }[]; printer?: Printer }) {
  const own = usePrinter();
  const p = printer ?? own;
  const [query, setQuery] = useState("");
  // The bottles still named by hand (2026-12-01): those without a printed label, to give them one.
  const [unlabelled, setUnlabelled] = useState(false);
  const [printed, setPrinted] = useState(readPrinted);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [jobs, setJobs] = useState<PrintJob[]>(readJobs);
  const [tab, setTab] = useState<LabelsTab>(() => (readStored("labelsTab") === "formulas" ? "formulas" : "materials"));
  const pickTab = (x: LabelsTab) => {
    setTab(x);
    writeStored("labelsTab", x);
  };
  const tape = p.tape;

  const materialOf = (id: string) => data.catalog.materials.get(id);
  const same = useMemo(() => sameNames([...data.catalog.materials.values()].filter(inMyBench(data.catalog))), [data]);
  const rows = useMemo(() => {
    const name = (id: string) => data.catalog.materials.get(id)?.name ?? "—";
    const q = query.trim().toLowerCase();
    return all
      .filter((x) => !x.d.archivedAt && (!unlabelled || !hasPrintedLabel(x.d, printed)))
      .map((x) => ({ ...x, label: dilutionLabel(materialOf, x.materialId, x.d, same) }))
      .filter((x) => !q || `${name(x.materialId)} ${x.label.strength} ${x.label.footer}`.toLowerCase().includes(q))
      .sort((a, b) => a.label.title.localeCompare(b.label.title, "es") || (b.d.madeOn ?? "").localeCompare(a.d.madeOn ?? ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, data, query, unlabelled, printed]);
  // The batches before «Add & weigh» kept them: from the bottles, one a day (past-batches.ts).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const past = useMemo(() => pastBatches(all, materialOf, same), [all, data]);
  const picked = rows.filter((x) => chosen.has(x.d.id));
  const printPicked = async () => {
    const done = await p.print(picked.map((x) => linesOf(x.label)));
    if (done > 0) setPrinted(markPrinted(picked.slice(0, done).map((x) => x.d.id)));
  };

  const toggle = (id: string) =>
    setChosen((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <div className="labels">
      <div className="labels-bar">
        <TapeControls p={p} />
        <PrinterButtons p={p}>
          {tab === "materials" && (
            <Button variant="primary" disabled={!p.printer || p.busy || picked.length === 0} onClick={() => void printPicked()}>
              {t.print(picked.length)}
            </Button>
          )}
        </PrinterButtons>
        <PrinterStatus p={p} />
      </div>

      <div className="tabs" role="tablist" aria-label={t.tabsLabel}>
        {TABS.map((x) => (
          <button key={x} type="button" role="tab" id={`labels-tab-${x}`} aria-selected={tab === x} aria-controls="labels-panel" className="tab" onClick={() => pickTab(x)}>
            {t.tabs[x]}
          </button>
        ))}
      </div>

      <div id="labels-panel" role="tabpanel" aria-labelledby={`labels-tab-${tab}`}>
      {tab === "formulas" ? (
        <FormulaLabels formulas={data.formulas} p={p} jobs={jobs} onJobs={setJobs} />
      ) : (
      <>
      <BatchLocker jobs={jobs} past={past.length}>
        <SavedJobs jobs={jobs} kind="dilution" p={p} onChange={setJobs} />
        <PastBatches batches={past} p={p} onPrinted={(ids) => setPrinted(markPrinted(ids))} />
      </BatchLocker>

      <div className="labels-pick">
        <input type="search" value={query} placeholder={t.searchHint} aria-label={t.search} onChange={(e) => setQuery(e.target.value)} />
        <Button onClick={() => setChosen(new Set([...chosen, ...rows.map((x) => x.d.id)]))}>{t.all(rows.length)}</Button>
        <Button disabled={chosen.size === 0} onClick={() => setChosen(new Set())}>
          {t.none}
        </Button>
        <label className="labels-unlabelled" title={t.unlabelledHelp}>
          <input type="checkbox" checked={unlabelled} onChange={(e) => setUnlabelled(e.target.checked)} />
          {t.unlabelledOnly}
        </label>
      </div>

      {rows.length === 0 ? (
        <p className="hint">{t.nothing}</p>
      ) : (
        <ul className="labels-list">
          {rows.map((x) => (
            <li key={x.d.id}>
              <label>
                <input type="checkbox" checked={chosen.has(x.d.id)} onChange={() => toggle(x.d.id)} />
                <LabelPreview content={x.label} tape={tape} />
              </label>
            </li>
          ))}
        </ul>
      )}
      </>
      )}
      </div>
    </div>
  );
}

/**
 * Every batch of bottles in one drawer, closed (the user, 2026-12-02: «haz un sitio donde se contengan
 * todos los batches … que esten guardados en un desplegable y sea como un casillero»). It remembers
 * whether you left it open.
 */
function BatchLocker({ jobs, past, children }: { jobs: readonly Job[]; past: number; children: ReactNode }) {
  const n = jobs.filter((j) => kindOf(j) === "dilution").length + past;
  if (n === 0) return null;
  return (
    <details
      className="labels-locker"
      open={readStored("labelsLocker") === "open"}
      onToggle={(e) => writeStored("labelsLocker", (e.currentTarget as HTMLDetailsElement).open ? "open" : "closed")}
    >
      <summary title={t.lockerHelp}>{t.locker(n)}</summary>
      {children}
    </details>
  );
}

/** One label drawn at the printer's dots and shown at twice its size in millimetres. */
function LabelPreview({ content, tape }: { content: LabelContent; tape: ReturnType<typeof tapeOf> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => pixelsOf(drawn(content, tape, canvas));
    draw();
    // The font may arrive after the first drawing: draw again once it has.
    void document.fonts?.ready.then(draw);
  }, [content, tape]);
  return <canvas ref={ref} className="label-preview" role="img" aria-label={`${content.title} · ${content.strength} · ${content.footer}`} />;
}
