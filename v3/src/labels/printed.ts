import { readStoredJson, writeStored } from "../storage";

/**
 * Which bottles already carry a printed label (2026-12-01). The user: «las tandas que se crearon y que
 * tienen etiquetas son las que se imprimieron, es decir las de las ultimas tandas del 25 y 26 de
 * noviembre, el resto no tienen». So a bottle made on one of those days has one; from now on, every
 * bottle printed from the app is noted here (in this browser, like the print jobs: labels/jobs.ts). The
 * rest, written by hand, are the ones to give a second label on the pipette's top.
 */
export const PRINTED_DAYS: readonly string[] = ["2026-11-25", "2026-11-26"];

export function readPrinted(): ReadonlySet<string> {
  const list = readStoredJson("labelPrinted");
  return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
}

/** Notes these bottles as printed; the set as it is now. */
export function markPrinted(ids: readonly string[]): ReadonlySet<string> {
  const next = new Set([...readPrinted(), ...ids]);
  if (ids.length > 0) writeStored("labelPrinted", JSON.stringify([...next]));
  return next;
}

/** Whether a bottle has a printed label: made on one of the printed days, or printed from the app since. */
export const hasPrintedLabel = (d: { readonly id: string; readonly madeOn: string | null }, printed: ReadonlySet<string>): boolean =>
  printed.has(d.id) || (d.madeOn !== null && PRINTED_DAYS.includes(d.madeOn));
