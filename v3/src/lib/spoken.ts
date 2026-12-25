import type { Ratio } from "../core/arith/ratio";
import { parseMass, parsePercent, type MassUnit } from "../core/arith/units";
import { fold } from "./search";

/**
 * What a dictated phrase says, one field at a time (the user, 2026-12-10: «primero identificando el material y luego
 * identificando los gramos… que no tenga que identificarlo todo de golpe»). Pure, so it can be tested: the recognizer
 * only turns the voice into text, and what that text means is read here, the same every time. What cannot be read is
 * null, never 0 (§1.2): the field stays empty and waits.
 *
 * The voice speaks Spanish (es-ES); the recognizer may write a figure in digits («120», «0,12») or in words
 * («ciento veinte», «cero coma uno dos»). Both are read.
 */

/** Lower case, without accents or the marks around words. */
export const spokenWords = (text: string): string[] =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(\d)\s*%/g, "$1 %")
    .replace(/[¿?¡!;:"«»()]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[.,]+|[.,]+$/g, ""))
    .filter((w) => w !== "");

const UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700,
  ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};
const SINGLE_DIGIT = new Set(["cero", "uno", "un", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"]);

/** A whole number said in words or digits («ciento veinte», «mil doscientos», «120»); null when it is not one. */
function wholeOf(words: readonly string[]): string | null {
  if (words.length === 0) return null;
  if (words.length === 1 && /^\d+$/.test(words[0])) return words[0];
  let total = 0;
  let current = 0;
  let any = false;
  for (const w of words) {
    if (w === "y") continue;
    if (w === "mil") {
      total += (current || 1) * 1000;
      current = 0;
      any = true;
    } else if (w in UNITS) {
      current += UNITS[w];
      any = true;
    } else if (/^\d+$/.test(w)) {
      current += Number(w);
      any = true;
    } else return null;
  }
  return any ? String(total + current) : null;
}

/** The figures after the comma: said one by one («cero cuatro dos» → «042») or as a number («ciento veinte» → «120»). */
function decimalsOf(words: readonly string[]): string | null {
  if (words.length === 0) return null;
  if (words.length === 1 && /^\d+$/.test(words[0])) return words[0];
  if (words.every((w) => SINGLE_DIGIT.has(w) || /^\d$/.test(w))) return words.map((w) => (/^\d$/.test(w) ? w : String(UNITS[w]))).join("");
  // «cero cero ciento veinte»: the zeros first, then the number.
  const zeros = words.findIndex((w) => w !== "cero");
  const rest = wholeOf(words.slice(zeros));
  return rest === null ? null : "0".repeat(zeros) + rest;
}

/** A number as a decimal text with a dot («0,12» → «0.12», «cero coma uno dos» → «0.12»); null when it is not one. */
export function spokenNumber(words: readonly string[]): string | null {
  const joined = words.join(" ");
  // A figure in digits: the comma is the decimal mark; a dot before three figures, the thousands (es-ES).
  // «0.120» is never thousands: a keyboard in English writes the decimals with a dot (2026-12-25).
  const digits = /^([1-9]\d{0,2}(?:\.\d{3})+|\d+)(?:,(\d+))?$|^(\d+)\.(\d{1,2}|\d{4,}|(?<=^0\.)\d{3})$/.exec(joined);
  if (digits) return digits[3] !== undefined ? `${digits[3]}.${digits[4]}` : digits[1].replace(/\./g, "") + (digits[2] ? `.${digits[2]}` : "");
  const mark = words.findIndex((w) => w === "coma" || w === "punto");
  if (mark < 0) return wholeOf(words);
  const whole = mark === 0 ? "0" : wholeOf(words.slice(0, mark));
  const decimals = decimalsOf(words.slice(mark + 1));
  return whole === null || decimals === null ? null : `${whole}.${decimals}`;
}

const MG = new Set(["mg", "miligramo", "miligramos", "mili", "milis", "milligram", "milligrams"]);
const G = new Set(["g", "gr", "gramo", "gramos", "gram", "grams"]);

/**
 * A mass said aloud, in micrograms: «ciento veinte», «120 mg», «cero coma doce gramos». Without a unit it is in `unit`,
 * the one the box shows (mg by default). null when it is not a mass the scale can show.
 */
export function spokenMass(text: string, unit: MassUnit): bigint | null {
  let words = spokenWords(text);
  let said: MassUnit = unit;
  const last = words[words.length - 1];
  if (last && MG.has(last)) said = "mg";
  else if (last && G.has(last)) said = "g";
  if (last && (MG.has(last) || G.has(last))) words = words.slice(0, -1);
  // «120mg», written together.
  const glued = words.length === 1 ? /^([\d.,]+)(mg|g)$/.exec(words[0]) : null;
  if (glued) {
    words = [glued[1]];
    said = glued[2] as MassUnit;
  }
  const number = spokenNumber(words);
  if (number === null) return null;
  try {
    return parseMass(number, said);
  } catch {
    return null;
  }
}

/** Where a dictated bottle points: the material as you have it, its factory bottle, or a strength to find the closest. */
export type SpokenBottle = { readonly kind: "asHad" } | { readonly kind: "factory" } | { readonly kind: "percent"; readonly fraction: Ratio };

const AS_HAD = ["puro", "pura", "neat", "tal cual", "como lo tengo", "como la tengo", "sin diluir", "al cien", "cien por cien", "100 %"];

/** A bottle said aloud: «puro», «de fábrica», «al diez», «10 %», «al cero coma uno por ciento». null when it says none. */
export function spokenBottle(text: string): SpokenBottle | null {
  const words = spokenWords(text);
  const phrase = words.join(" ");
  if (/\bfabrica\b|\bfactory\b/.test(phrase)) return { kind: "factory" };
  if (AS_HAD.some((w) => phrase === w || phrase === `al ${w}` || phrase === `el ${w}`)) return { kind: "asHad" };
  // «al diez por ciento», «10 %»: the figure, without the words around it.
  let figure = words[0] === "al" || words[0] === "el" || words[0] === "a" ? words.slice(1) : [...words];
  figure = figure.filter((w) => w !== "%");
  if (figure.length >= 2 && figure[figure.length - 2] === "por" && (figure[figure.length - 1] === "ciento" || figure[figure.length - 1] === "cien")) figure = figure.slice(0, -2);
  const number = spokenNumber(figure);
  if (number === null) return null;
  try {
    return { kind: "percent", fraction: parsePercent(number) };
  } catch {
    return null;
  }
}

/** The words that move the dictation instead of filling a field. */
export type SpokenCommand = "next" | "material" | "bottle" | "mass" | "stop";

const COMMANDS: Record<string, SpokenCommand> = {
  siguiente: "next", "otro material": "next", nuevo: "next", next: "next",
  material: "material", "cambia material": "material", "corrige material": "material",
  frasco: "bottle", bote: "bottle", dilucion: "bottle", "cambia frasco": "bottle", "corrige frasco": "bottle",
  peso: "mass", gramos: "mass", miligramos: "mass", "cambia peso": "mass", "corrige peso": "mass",
  para: "stop", parar: "stop", stop: "stop", "para el dictado": "stop", "deja de escuchar": "stop",
};

/** A command, when the whole phrase is one; null otherwise (then it fills the field being dictated). */
export function spokenCommand(text: string): SpokenCommand | null {
  return COMMANDS[spokenWords(text).join(" ")] ?? null;
}

/**
 * Whether a dictated name can be taken without asking (the user, 2026-12-10: «algún tipo de guardarraíl para que no te vaya
 * a la opción siempre ahí más rápido»): only when one result is left, or the first is named exactly that (one of its names,
 * folded as the search folds them) and the second is not. Otherwise the list stays open for a click.
 */
export function isSurePick(results: readonly { readonly folded: readonly string[] }[], text: string): boolean {
  if (results.length === 1) return true;
  if (results.length === 0) return false;
  const said = fold(text);
  const named = (r: { readonly folded: readonly string[] }) => r.folded.includes(said);
  return named(results[0]) && !named(results[1]);
}

/**
 * Which chip of a row the words name (2026-12-11: «láudano» waits between your two; «láudano Marruecos» is Harrison
 * Joseph's): the place of the only chip whose search text has every word, or null while none or several do. The words
 * and the texts come normalized.
 */
export function namedChip(searches: readonly string[], query: string): number | null {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const named = searches.flatMap((s, i) => (words.length > 0 && words.every((w) => s.includes(w)) ? [i] : []));
  return named.length === 1 ? named[0] : null;
}

const ORDINALS: Record<string, number> = { primero: 1, primera: 1, segundo: 2, segunda: 2, tercero: 3, tercera: 3, cuarto: 4, cuarta: 4, quinto: 5, quinta: 5 };

/**
 * An option said by its number (the plan, 2026-12-10: the bottles and the doubtful names are numbered): «el tres», «la
 * dos», «número cuatro», «opción 1», «segundo», or the number alone. null when it is not one, or past `max`.
 */
export function spokenIndex(text: string, max: number): number | null {
  let words = spokenWords(text);
  if (words.length > 1 && ["el", "la", "numero", "opcion", "num"].includes(words[0])) words = words.slice(1);
  if (words.length > 1 && words[0] === "numero") words = words.slice(1);
  if (words.length !== 1) return null;
  const w = words[0];
  const n = ORDINALS[w] ?? (/^\d+$/.test(w) ? Number(w) : w in UNITS ? UNITS[w] : null);
  return n !== null && n >= 1 && n <= max ? n : null;
}

/** A bottle said aloud, among `count` numbered ones: «el tres» is the third; «al tres», 3 %. */
export function spokenBottleChoice(text: string, count: number): { readonly index: number } | SpokenBottle | null {
  const words = spokenWords(text);
  const strength = words[0] === "al" || words[0] === "a" || words.includes("%") || words.includes("por");
  const index = strength ? null : spokenIndex(text, count);
  return index !== null ? { index } : spokenBottle(text);
}

/**
 * How a material's name may sound said in Spanish, to weigh it in the recognizer (2026-12-10: «que los materiales estén
 * muy ponderados cuando estoy en la fase de materiales»): «2-Acetylpyrazine» → «acetilpirazina». A rough guess, only
 * for the recognizer; the search still finds the material by its own names.
 */
export function spokenForm(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b\d+(,\d+)*-/g, "")
    .replace(/[-_]/g, " ")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/y/g, "i")
    .replace(/k/g, "c")
    .replace(/(\w)ine\b/g, "$1ina")
    .replace(/(\w)one\b/g, "$1ona")
    .replace(/(\w)ate\b/g, "$1ato")
    .replace(/(\w)ide\b/g, "$1ido")
    .replace(/(\w)ene\b/g, "$1eno")
    .replace(/\s+/g, " ")
    .trim();
}
