import { readStored, writeStored } from "../storage";
/**
 * The print text of each batch of dilutions, kept apart from the app's data (the user, 2026-11-24:
 * «se tendria que registrar en texto a parte para no crear conflicto con los datos de guardado de la
 * app … y tenga una parte extra que guarde en el formato de impresora para que cuando le das al boton
 * de imprimir se pase ahi y se imprima»). Saving a batch in «Add & weigh» saves its bottles as always
 * and, besides, one job here: each label's two lines, as the P15 prints them. It lives in this
 * browser only (localStorage); it never touches the database or its sync.
 */

/** One label as the printer takes it: the big line and the small one. */
export interface PrintLine {
  readonly big: string;
  readonly small: string;
}

/**
 * What a job labels: bottles of dilutions (a batch of «Add & weigh») or test bottles of a formula. The
 * user, 2026-12-01: «deberia estar separado la parte de etiquetas de fórmulas o de formulaciones de las
 * etiquetas de materiales, para que no se haga tan grande». Jobs kept before 2026-12-01 have none:
 * they are batches of dilutions, except the test labels, which say «Test» in their small line.
 */
export type JobKind = "dilution" | "formula";

/** One batch's labels, ready to print. */
export interface PrintJob {
  readonly id: string;
  readonly kind?: JobKind;
  /** When the batch was saved (ISO). */
  readonly savedAt: string;
  /** The batch's «Made on» date. */
  readonly day: string | null;
  readonly lines: readonly PrintLine[];
}

/** What a job labels; an old job without a kind is told by its lines (trialLabel's small line starts «Test »). */
export function kindOf(job: PrintJob): JobKind {
  if (job.kind === "formula" || job.kind === "dilution") return job.kind;
  return job.lines.length > 0 && job.lines.every((l) => l.small.startsWith("Test ")) ? "formula" : "dilution";
}

/** The last batches kept; older ones drop off. */
export const KEEP = 50;

/** Reads the stored text; anything that is not a job is left out. */
export function parseJobs(raw: string | null): PrintJob[] {
  try {
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list.filter(
      (j): j is PrintJob =>
        !!j &&
        typeof j.id === "string" &&
        typeof j.savedAt === "string" &&
        Array.isArray(j.lines) &&
        j.lines.every((l: unknown) => !!l && typeof (l as PrintLine).big === "string" && typeof (l as PrintLine).small === "string"),
    );
  } catch {
    return [];
  }
}

/** The jobs with this one first, the newest kept. */
export function withJob(jobs: readonly PrintJob[], job: PrintJob): PrintJob[] {
  return [job, ...jobs.filter((j) => j.id !== job.id)].slice(0, KEEP);
}

/** A job as the label test page's text: one label a line, «big | small». */
export function jobText(job: PrintJob): string {
  return job.lines.map((l) => (l.small ? `${l.big} | ${l.small}` : l.big)).join("\n");
}

export function readJobs(): PrintJob[] {
  return parseJobs(readStored("labelJobs"));
}

function write(jobs: readonly PrintJob[]): boolean {
  return writeStored("labelJobs", JSON.stringify(jobs));
}

/** Keeps a batch's labels; false when this browser does not let the page store anything. */
export function saveJob(job: PrintJob): boolean {
  return write(withJob(readJobs(), job));
}

export function removeJob(id: string): PrintJob[] {
  const next = readJobs().filter((j) => j.id !== id);
  write(next);
  return next;
}
