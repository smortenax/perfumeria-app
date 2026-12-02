import type { ReactNode } from "react";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { kindOf, removeJob, type EarlierBatch, type JobKind, type PrintJob, type PrintLine } from "./jobs";
import { canReachPrinter } from "./printer";
import type { Printer } from "./usePrinter";

const t = texts.labels;

/**
 * The kept labels of one kind (dilution batches or formula tests), each with its «Print» and «Remove»,
 * and, for dilutions, the uploads before the app kept batches (`earlier`). All of them in one locker that
 * opens and closes (the user, 2026-12-02: «que no queden todos los batches como lineas … sino que esten
 * guardados en un desplegable y sea como un casillero»); closed at first.
 */
export function SavedJobs({
  jobs,
  kind,
  p,
  onChange,
  earlier = [],
  onPrinted,
}: {
  jobs: readonly PrintJob[];
  kind: JobKind;
  p: Printer;
  onChange: (jobs: PrintJob[]) => void;
  earlier?: readonly EarlierBatch[];
  /** The bottles of an earlier day whose labels came out. */
  onPrinted?: (ids: readonly string[]) => void;
}) {
  const mine = jobs.filter((j) => kindOf(j) === kind);
  if (mine.length === 0 && earlier.length === 0) return null;
  const title = kind === "formula" ? t.keptTests : t.batches;
  const printEarlier = async (b: EarlierBatch) => {
    const done = await p.print(b.lines);
    if (done > 0) onPrinted?.(b.ids.slice(0, done));
  };
  return (
    <details className="labels-batches">
      <summary>{t.locker(title, mine.length + earlier.length)}</summary>
      {mine.length > 0 && (
        <ul>
          {mine.map((j) => (
            <Batch key={j.id} name={t.batch(j.day, j.savedAt, j.lines.length)} lines={j.lines} p={p} onPrint={() => void p.print(j.lines)}>
              <Button onClick={() => onChange(removeJob(j.id))}>{t.removeBatch}</Button>
            </Batch>
          ))}
        </ul>
      )}
      {earlier.length > 0 && (
        <>
          <h4 title={t.earlierHelp}>{t.earlier}</h4>
          <ul>
            {earlier.map((b) => (
              <Batch key={b.key} name={t.earlierBatch(b.savedAt, b.from, b.to, b.lines.length)} lines={b.lines} p={p} onPrint={() => void printEarlier(b)} />
            ))}
          </ul>
        </>
      )}
    </details>
  );
}

/** One batch: its name, which opens to its labels, and its «Print». */
function Batch({ name, lines, p, onPrint, children }: { name: string; lines: readonly PrintLine[]; p: Printer; onPrint: () => void; children?: ReactNode }) {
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
