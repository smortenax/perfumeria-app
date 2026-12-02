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

/**
 * The day the app started keeping batches (the first «Add & weigh» batch, 2026-11-25). The bottles that
 * reached your account before came in uploads of the migration or were saved before batches existed,
 * and have no kept job.
 */
export const FIRST_KEPT_DAY = "2026-11-25";

/** One bottle as an earlier batch takes it: its dilution, when it reached your account, its day and its label. */
export interface EarlierBottle {
  readonly id: string;
  /** When the row was written (created_at): every bottle of one upload shares it. */
  readonly savedAt: string | null;
  readonly day: string | null;
  readonly line: PrintLine;
}

/** The bottles that reached your account together, before the app kept batches. */
export interface EarlierBatch {
  readonly key: string;
  /** When they came in (ISO), or null for bottles without that record, grouped by their day. */
  readonly savedAt: string | null;
  /** The first and last day they were made on. */
  readonly from: string | null;
  readonly to: string | null;
  readonly ids: readonly string[];
  readonly lines: readonly PrintLine[];
}

/** «2026-10-20 17:01:23.56+00» or «2026-10-20T17:01:23.560Z» as ISO, or null. */
function isoOf(stamp: string | null): string | null {
  if (!stamp) return null;
  const d = new Date(stamp.trim().replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * The bottles that reached your account before FIRST_KEPT_DAY, one batch per upload, as they came in (the
 * user, 2026-12-02: «añadir los batches que fueron subidos desde el repositorio … no generes duplicados de
 * los que ya hay solo de las diluciones previas al 25/11» and «se tendran que crear como batches con el
 * historial de como se subieron»). An upload of the migration writes all its rows at one moment, and a save
 * in the app writes its rows within the same minute: the minute they came in is the batch. A bottle with no
 * such record goes with the others of its day. The newest first. Worked out each time, never kept, so they
 * follow any change to the bottles; from FIRST_KEPT_DAY on, the batches are the kept jobs.
 */
export function earlierBatches(bottles: readonly EarlierBottle[], before: string = FIRST_KEPT_DAY): EarlierBatch[] {
  const groups = new Map<string, { savedAt: string | null; list: EarlierBottle[] }>();
  for (const b of bottles) {
    const saved = isoOf(b.savedAt);
    if (saved ? saved.slice(0, 10) >= before : b.day !== null && b.day >= before) continue;
    const key = saved ? `saved ${saved.slice(0, 16)}` : `made ${b.day ?? ""}`;
    const g = groups.get(key) ?? { savedAt: saved ? `${saved.slice(0, 16)}:00.000Z` : null, list: [] };
    g.list.push(b);
    groups.set(key, g);
  }
  const order = (g: { savedAt: string | null; list: EarlierBottle[] }) => g.savedAt ?? g.list[0]?.day ?? "";
  return [...groups.entries()]
    .sort(([, a], [, b]) => order(b).localeCompare(order(a)))
    .map(([key, g]) => {
      const sorted = [...g.list].sort((x, y) => x.line.big.localeCompare(y.line.big, "es"));
      const days = g.list.map((x) => x.day).filter((d): d is string => !!d).sort();
      return { key, savedAt: g.savedAt, from: days[0] ?? null, to: days[days.length - 1] ?? null, ids: sorted.map((x) => x.id), lines: sorted.map((x) => x.line) };
    });
}
