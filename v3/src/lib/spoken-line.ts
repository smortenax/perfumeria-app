import { spokenWords } from "./spoken";

/**
 * A whole weighing in one line (2026-12-25): the phone's keyboard writes everything said at once, «linalool al diez por
 * ciento, ciento veinte miligramos», where the app's own dictation asks field by field (lib/spoken.ts). This only cuts the
 * line in its three parts; each is read by the same functions as when it is said alone. A part not said is null.
 *
 * The weight counts only with its unit: names end in figures too («Habanolide 100»).
 */
export interface SpokenLine {
  readonly material: string | null;
  readonly bottle: string | null;
  readonly mass: string | null;
}

const MASS_UNITS = new Set(["mg", "miligramo", "miligramos", "mili", "milis", "milligram", "milligrams", "g", "gr", "gramo", "gramos", "gram", "grams"]);
const AS_HAD = ["como lo tengo", "como la tengo", "cien por cien", "de fabrica", "sin diluir", "tal cual", "factory", "neat", "puro", "pura"];

/** How big a number word is: a number is said from big to small («ciento veinte», never «veinte ciento»). */
const SIZE = new Map<string, number>([
  ...["cero", "un", "uno", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"].map((w) => [w, 1] as const),
  ...["diez", "once", "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho", "diecinueve"].map((w) => [w, 2] as const),
  ...["veinte", "veintiun", "veintiuno", "veintiuna", "veintidos", "veintitres", "veinticuatro", "veinticinco", "veintiseis", "veintisiete", "veintiocho", "veintinueve"].map((w) => [w, 2] as const),
  ...["treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"].map((w) => [w, 2] as const),
  ...["cien", "ciento", "mil"].map((w) => [w, w === "mil" ? 4 : 3] as const),
  ...["dosc", "tresc", "cuatroc", "quin", "seisc", "setec", "ochoc", "novec"].flatMap((w) => [[`${w}ientos`, 3] as const, [`${w}ientas`, 3] as const]),
]);

/** Where the number that ends before `end` starts; `end` when there is none. */
function numberStart(words: readonly string[], end: number): number {
  if (/^\d/.test(words[end - 1] ?? "")) return end - 1;
  // «cero coma uno dos»: the figures after the mark come one by one, so the whole run is one number.
  let run = end;
  while (run > 0 && (SIZE.has(words[run - 1]) || ["y", "coma", "punto"].includes(words[run - 1]))) run--;
  const mark = Math.max(words.slice(run, end).lastIndexOf("coma"), words.slice(run, end).lastIndexOf("punto"));
  let at = mark < 0 ? end : run + mark;
  let size = 0;
  while (at > run) {
    const w = words[at - 1];
    // «treinta y cinco»: the «y» joins, it does not start a number.
    if (w === "y" && at < end && SIZE.get(words[at]) === 1) {
      at--;
      continue;
    }
    const next = SIZE.get(w);
    if (next === undefined || next <= size) break;
    size = next;
    at--;
  }
  return words[at] === "y" ? at + 1 : at;
}

const text = (words: readonly string[]): string | null => (words.length > 0 ? words.join(" ") : null);

export function spokenLine(line: string): SpokenLine {
  let words = spokenWords(line);
  let mass: string | null = null;
  const last = words[words.length - 1] ?? "";
  if (/^[\d.,]+(mg|g)$/.test(last)) {
    mass = last;
    words = words.slice(0, -1);
  } else if (MASS_UNITS.has(last)) {
    const start = numberStart(words, words.length - 1);
    if (start < words.length - 1) {
      mass = words.slice(start).join(" ");
      words = words.slice(0, start);
    }
  }
  let bottle: string | null = null;
  const percent = words[words.length - 1] === "%" ? words.length - 1 : /^(ciento|cien)$/.test(words[words.length - 1] ?? "") && words[words.length - 2] === "por" ? words.length - 2 : -1;
  const said = words.join(" ");
  const asHad = AS_HAD.find((w) => said === w || said.endsWith(` ${w}`));
  if (percent > 0 || !asHad) {
    // «al diez», «10 %»: a figure alone is the name's, unless «al» or the percent says it is the bottle's.
    const end = percent > 0 ? percent : words.length;
    const start = numberStart(words, end);
    const led = start < end && ["al", "a"].includes(words[start - 1] ?? "");
    if (start < end && (led || percent > 0)) {
      const from = led ? start - 1 : start;
      bottle = words.slice(from).join(" ");
      words = words.slice(0, from);
    }
  } else {
    bottle = asHad;
    words = words.slice(0, words.length - asHad.split(" ").length);
  }
  return { material: text(words), bottle, mass };
}
