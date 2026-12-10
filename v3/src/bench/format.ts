import { Ratio } from "../core/arith/ratio";
import { formatDecimal, formatGrams, formatMilligrams, formatPercent } from "../core/display";
import type { SecondDiluent } from "../core/model/formula";
import { texts } from "../i18n/bench";

const ONE_MG = Ratio.of(1_000);
const TEN_MG = Ratio.of(10_000);
const ONE_G = Ratio.of(1_000_000);

/** A mass to read: grams from 1 g up, milligrams below, with one decimal under 10 mg. */
export function massText(micrograms: Ratio): string {
  if (!micrograms.lt(ONE_G)) {
    return formatGrams(micrograms, 3);
  }
  return formatMilligrams(micrograms, micrograms.lt(TEN_MG) ? 1 : 0);
}

/** Pure matter, derived and exact: milligrams with one decimal below 1 g, as in the sketch («619,0 mg»). */
export function pureText(micrograms: Ratio): string {
  return micrograms.lt(ONE_G) ? formatMilligrams(micrograms, 1) : formatGrams(micrograms, 4);
}

/** The pure mass of a line of the composition, always in mg so the column reads down: «619 mg», «0,5 mg». */
export function amountText(micrograms: Ratio): string {
  return formatMilligrams(micrograms, micrograms.lt(TEN_MG) ? 1 : 0);
}

/** How a line was poured: «619 mg, puro», «110 mg al 50 % en DPG» or, in a mixture, «110 mg al 10 % en DPG 30 % + Alcohol 60 %». */
export function pouredText(massUg: Ratio, fraction: Ratio, diluentName: string | undefined, second?: SecondDiluent, more?: readonly SecondDiluent[]): string {
  if (fraction.eq(Ratio.ONE)) {
    return texts.history.linePure(massText(massUg));
  }
  if (second) {
    const others = [second, ...(more ?? [])];
    const first = Ratio.ONE.sub(fraction).sub(Ratio.sum(others.map((d) => d.fraction)));
    const text = texts.history.lineMixed(massText(massUg), dilutionText(fraction), diluentName ?? "?", dilutionText(first), second.material.name, dilutionText(second.fraction));
    // The third diluent and on (V3-67), after the second.
    return [text, ...(more ?? []).map((d) => `${d.material.name} ${dilutionText(d.fraction)}`)].join(" + ");
  }
  return texts.history.lineDiluted(massText(massUg), dilutionText(fraction), diluentName ?? "?");
}

/**
 * A share in parts of 1000 (V3-58, chosen 2026-10-19: «Unidad y décima»): to the unit, and to a tenth
 * only below 1, so that a small material does not read as 0. A view: the formula stays in grams.
 */
export function partsText(part: Ratio, total: Ratio): string {
  if (total.isZero()) return "—";
  const parts = part.mul(Ratio.of(1000)).div(total);
  if (parts.lt(Ratio.ONE)) {
    const tenths = parts.mul(Ratio.of(10));
    const rounded = (2n * tenths.num + tenths.den) / (2n * tenths.den);
    return rounded === 0n && !parts.isZero() ? "< 0,1" : `0,${rounded.toString()}`.replace("0,10", "1");
  }
  return ((2n * parts.num + parts.den) / (2n * parts.den)).toString();
}

/** A fraction as a percent without trailing zeros: 1/10 is "10 %", 1/200 is "0,5 %". */
export function dilutionText(fraction: Ratio): string {
  const text = formatDecimal(fraction.mul(Ratio.of(100)), 3).replace(/\.?0+$/, "");
  return `${text} %`;
}

/**
 * A part's share of the bottle (§1.1: % of the bottle, of pure matter). Traces
 * under 1 mg go in ppm, and the exact figure is kept for the tooltip (Banco v2, §7).
 */
export function shareText(part: Ratio, total: Ratio): { text: string; exact: string } {
  const fraction = total.isZero() ? Ratio.ZERO : part.div(total);
  const exact = formatPercent(fraction, 6);
  if (part.lt(ONE_MG)) {
    return { text: `${formatDecimal(fraction.mul(Ratio.of(1_000_000)), 0)} ${texts.composition.ppm}`, exact };
  }
  return { text: formatPercent(fraction, 3), exact };
}

/** Weighing warnings of the Banco v2 (§7), for a 1 mg scale: under 20 mg shows its error, under 5 mg is unweighable. */
export function weighingWarning(massUg: bigint): { kind: "unweighable" | "error"; text: string } | null {
  if (massUg < 5_000n) {
    return { kind: "unweighable", text: texts.history.unweighable };
  }
  if (massUg < 20_000n) {
    return { kind: "error", text: texts.history.weighError(formatPercent(Ratio.of(1_000n, massUg), 0)) };
  }
  return null;
}

/**
 * The letters of a material's piece in the dock, as in the sketch: the initials
 * of the first two words («IE»), or the first two letters of one («He»). Locants
 * and single letters of chemical names («1,2,3…», «alpha-») are skipped.
 */
export function initials(name: string): string {
  const words = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^A-Za-z]+/)
    .filter((w) => w.length >= 2 && !/^(alpha|beta|gamma|delta|cis|trans|tert|sec|iso)$/i.test(w));
  if (words.length === 0) {
    return "?";
  }
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return words[0][0].toUpperCase() + words[0][1];
}

/** The bottle and its grams in one line, for a phone (audit F-06 L2): what it holds and its tare. */
/** The bottle and its grams in one short line (V3-125: «se podría resumir en una línea corta»). */
export function weighSummary(totalUg: Ratio, tareUg: bigint | null, work: bigint | null = null, final: bigint | null = null): string {
  const g = (ug: bigint | null) => (ug === null ? null : formatGrams(Ratio.of(ug), 3));
  return texts.grams.summary(formatGrams(totalUg, 3), g(tareUg), g(work), g(final));
}

const ONE_PERCENT = Ratio.of(1, 100);
const ALMOST_ALL = Ratio.of(99, 100);
/** From here a share would round to 100 %. */
const ROUNDS_TO_ALL = Ratio.of(199, 200);
/**
 * A share to read, whole. One that is there but under 1 % reads «<1 %», never «0 %»; one short of all,
 * «>99 %», never «100 %»: what is missing is never rounded away.
 */
export const wholeShareText = (r: Ratio): string =>
  !r.isZero() && r.lt(ONE_PERCENT)
    ? `<${formatPercent(ONE_PERCENT, 0)}`
    : r.lt(Ratio.ONE) && !r.lt(ROUNDS_TO_ALL)
      ? `>${formatPercent(ALMOST_ALL, 0)}`
      : formatPercent(r, 0);
