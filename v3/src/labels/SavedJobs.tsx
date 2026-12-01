import { texts } from "../i18n/en";
import { Button } from "../Button";
import { kindOf, removeJob, type JobKind, type PrintJob } from "./jobs";
import { canReachPrinter } from "./printer";
import type { Printer } from "./usePrinter";

const t = texts.labels;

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
          <li key={j.id}>
            <details>
              <summary className="labels-batch-name">{t.batch(j.day, j.savedAt, j.lines.length)}</summary>
              <ul className="labels-batch-lines">
                {j.lines.map((l, i) => (
                  <li key={i}>
                    <strong>{l.big}</strong> {l.small}
                  </li>
                ))}
              </ul>
            </details>
            {canReachPrinter() && (
              <Button variant="primary" disabled={p.busy} onClick={() => void p.print(j.lines)}>
                {t.print(j.lines.length)}
              </Button>
            )}
            <Button onClick={() => onChange(removeJob(j.id))}>{t.removeBatch}</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
