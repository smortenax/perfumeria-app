import type { ReactNode } from "react";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { kindOf, removeJob, type JobKind, type PrintJob, type PrintLine } from "./jobs";
import type { PastBatch } from "./past-batches";
import { canReachPrinter } from "./printer";
import type { Printer } from "./usePrinter";

const t = texts.labels;

/** One batch: its name opens its labels; «Print» sends them all; maybe «Remove». */
function BatchRow({ name, lines, p, onPrint, children }: { name: string; lines: readonly PrintLine[]; p: Printer; onPrint: () => void; children?: ReactNode }) {
  return (
    <li>
      <details>
        <summary className="labels-batch-name">{name}</summary>
        <ul className="labels-batch-lines">
          {lines.map((l, i) => (
            <li key={i}>
              <strong>{l.big}</strong> {l.small}
            </li>
          ))}
        </ul>
      </details>
      {canReachPrinter() && (
        <Button variant="primary" disabled={p.busy} onClick={onPrint}>
          {t.print(lines.length)}
        </Button>
      )}
      {children}
    </li>
  );
}

/** The kept labels of one kind (dilution batches or formula tests), each with its «Print» and «Remove». */
export function SavedJobs({ jobs, kind, p, onChange }: { jobs: readonly PrintJob[]; kind: JobKind; p: Printer; onChange: (jobs: PrintJob[]) => void }) {
  const mine = jobs.filter((j) => kindOf(j) === kind);
  if (mine.length === 0) return null;
  const title = kind === "formula" ? t.keptTests : t.batches;
  return (
    <section className="labels-batches" aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {mine.map((j) => (
          <BatchRow key={j.id} name={t.batch(j.day, j.savedAt, j.lines.length)} lines={j.lines} p={p} onPrint={() => void p.print(j.lines)}>
            <Button onClick={() => onChange(removeJob(j.id))}>{t.removeBatch}</Button>
          </BatchRow>
        ))}
      </ul>
    </section>
  );
}

/**
 * The batches of the bottles made before «Add & weigh» kept their text (past-batches.ts): one per upload,
 * built from the bottles, so there is nothing to remove. Printing marks those bottles printed.
 */
export function PastBatches({ batches, p, onPrinted }: { batches: readonly PastBatch[]; p: Printer; onPrinted: (ids: readonly string[]) => void }) {
  if (batches.length === 0) return null;
  const print = async (b: PastBatch) => {
    const done = await p.print(b.lines);
    if (done > 0) onPrinted(b.ids.slice(0, done));
  };
  return (
    <section className="labels-batches" aria-label={t.pastBatches}>
      <h3>{t.pastBatches}</h3>
      <ul>
        {batches.map((b) => (
          <BatchRow key={b.key} name={t.pastBatch(b.savedAt, b.from, b.to, b.lines.length)} lines={b.lines} p={p} onPrint={() => void print(b)} />
        ))}
      </ul>
    </section>
  );
}
