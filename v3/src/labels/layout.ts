import { isKind } from "./content";
import { HEAD_DOTS, printDots, type Tape } from "./media";

/** Where things go on a label, in printer dots, laid out landscape (the driver turns it to the head). */
export interface LabelLayout {
  readonly width: number;
  readonly height: number;
  /** The QR's top-left corner and the side of one module, in dots (whole dots, so every module prints crisp). */
  readonly qr: { readonly x: number; readonly y: number; readonly module: number; readonly side: number };
  readonly text: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

/** Blank at each end of a die-cut label, where the gap may wander: 1.5 mm. */
const END_MARGIN = 12;
/** The light border a QR needs to be found: 2 modules (the standard asks 4; 2 reads on a phone and saves room). */
const QUIET_MODULES = 2;
const GAP = 6;

export function layoutFor(tape: Tape, qrModules: number): LabelLayout {
  const width = printDots(tape);
  const height = HEAD_DOTS;
  const module = Math.max(1, Math.floor(height / (qrModules + 2 * QUIET_MODULES)));
  const side = module * qrModules;
  const qr = { x: END_MARGIN + module * QUIET_MODULES, y: Math.floor((height - side) / 2), module, side };
  const textX = qr.x + side + module * QUIET_MODULES + GAP;
  return { width, height, qr, text: { x: textX, y: 4, width: width - END_MARGIN - textX, height: height - 8 } };
}

/**
 * The largest font size, from `max` down to `min`, at which `text` fits `width`; at `min`, the text
 * cut with «…» until it fits. `measure` is the canvas's (or a test's) width of a text at a size.
 */
export function fitText(text: string, width: number, max: number, min: number, measure: (text: string, size: number) => number): { text: string; size: number } {
  for (let size = max; size >= min; size--) if (measure(text, size) <= width) return { text, size };
  let cut = text;
  while (cut.length > 1 && measure(`${cut}…`, min) > width) cut = cut.slice(0, -1);
  return { text: `${cut.trimEnd()}…`, size: min };
}

/** A label's text by where it goes (V3-140). */
export interface LabelText {
  readonly name: string;
  readonly strength: string;
  /** Bottom left: the day. */
  readonly left: string;
  /** Bottom right: the maker, and the technical name. */
  readonly maker: string;
  readonly detail: string;
}

const DAY = /\d{4}-\d{2}-\d{2}/;

/** The two lines kept to print («Oxophorone · 2 % in Ethanol», «2026-12-21 · Sigma Aldrich · 4-oxoisophorone») back in parts. */
export function labelText(big: string, small: string): LabelText {
  const at = big.lastIndexOf(" · ");
  const parts = small.split(" · ").filter((x) => x);
  const day = parts.findIndex((x) => DAY.test(x));
  const [left] = day < 0 ? [""] : parts.splice(day, 1);
  const [maker = "", ...detail] = parts;
  return { name: at > 0 ? big.slice(0, at) : big, strength: at > 0 ? big.slice(at + 3) : "", left, maker, detail: detail.join(" · ") };
}

/** A text's width and its ink above and below the baseline, in dots. */
export type Measure = (text: string, size: number, weight: number) => { readonly width: number; readonly up: number; readonly down: number };

/** The same measure, remembering what it measured: placing one label asks for the same few texts many times. */
function remembered(measure: Measure): Measure {
  const seen = new Map<string, ReturnType<Measure>>();
  return (text, size, weight) => {
    const key = `${weight} ${size} ${text}`;
    let m = seen.get(key);
    if (!m) seen.set(key, (m = measure(text, size, weight)));
    return m;
  };
}

/** A size no text of this width can pass: where to start looking for the largest that fits (widths grow with the size). */
const ceilingFor = (text: string, weight: number, width: number, measure: Measure): number => Math.ceil((width / Math.max(1, measure(text, 100, weight).width)) * 105) + 1;

export interface PlacedText {
  readonly text: string;
  readonly size: number;
  readonly weight: number;
  readonly x: number;
  readonly baseline: number;
  readonly align: "left" | "right";
}

/**
 * Blank at each end of a label, where a die-cut gap may wander: 3 mm. With 1.5 mm the first letter of
 * each label came out cut on a real P15 with 12 × 40 mm labels (photo of the user, 2026-11-24).
 */
const END = 24;
const EDGE = 3;
/** Between the name, the strength and the small print. */
const LINE_GAP = 5;
/** The small print: the size «Oxophorone (4-oxoisophorone), Perfumiarz» came out at, a touch bigger (the user, 2026-12-21: «ese tamaño es perfecto»). */
const SMALL = 14;
const STRENGTH_MIN = 18;
/** How far the strength may grow, against the name, into the room that is left: never as big as the name. */
const STRENGTH_MAX_SHARE = 0.85;
const FLOOR = 12;
/** The least room worth giving a cut technical name beside the strength. */
const DETAIL_ROOM = 90;
/** Beside the name (V3-141): the least share of its size for the %, and the most for the diluents, never smaller than the small print. */
const BESIDE_MIN_SHARE = 0.65;
const DILUENT_MAX_SHARE = 0.65;
/** Beside a short first line («Dimethyl»), the % grows into the room left, up to a touch over the name (the user, 2026-12-21: «un poquito más grande»). */
const BESIDE_GROWN_SHARE = 1.15;
/** What stays blank between the two then, so the % does not read as part of the name. */
const BESIDE_GROWN_GAP = 48;
/** The same with the % above its diluents, beside a short name in one line, which is much bigger. */
const STACKED_MIN_SHARE = 0.4;
const STACKED_DILUENT_SHARE = 0.4;
const BESIDE_GAP = 12;
/**
 * How well a label must read with the strength beside the name, against one under the other, to take it: better when one
 * under the other fills the width («Tabanon», which the user finds right); a touch worse will do when it leaves a blank.
 */
const BESIDE_GAIN = { filled: 1.08, blank: 0.85 } as const;
/** The blank at the right, as a share of the width, from which a label counts as not filled. */
const BLANK_SHARE = 0.2;
export const WEIGHTS = { name: 700, strength: 650, small: 500 } as const;

/**
 * Every way to put a name in two lines: broken at a space, or after the hyphen of a long prefix («Gamma-|valerolactona»);
 * never leaving a «de» at the end of a line nor a «/» at the start of the next («Acetato|de bencilo»).
 */
function pairsOf(name: string): [string, string][] {
  return [...name.matchAll(/(?<! (?:de|del|of)) (?!\/)|(?<=\p{L}{4}-)(?=\p{L}{4})/gu)].map((x) => [name.slice(0, x.index), name.slice(x.index + x[0].length)]);
}

/** A name in two lines where that leaves the longer one shortest; null when it cannot be broken. */
function halves(name: string, width: (text: string) => number): [string, string] | null {
  let best: [string, string] | null = null;
  for (const pair of pairsOf(name)) if (!best || Math.max(...pair.map(width)) < Math.max(...best.map(width))) best = pair;
  return best;
}

/** A piece of the strength at the right of the name: beside which of its lines, and how far above that line's baseline. */
interface RightText {
  readonly text: string;
  readonly size: number;
  readonly line: number;
  readonly lift: number;
}

/** A name with its strength at its right. */
interface Beside {
  readonly lines: readonly string[];
  readonly size: number;
  readonly strength: number;
  readonly right: readonly RightText[];
}

/**
 * The best label with the strength in the blank at the right of the name (V3-141). With the name in two lines, «10 %» goes
 * beside the first and «in Ethanol» beside the second, or all of it beside a short second line; with a short name
 * in one line («Cade»), «10 %» goes above «in Ethanol». The name takes the largest size that leaves the % its least
 * share; then the % and the diluents grow into what is left.
 */
function besideName(label: LabelText, room: number, most: number, high: (lines: readonly string[], size: number) => number, measure: Measure): Beside | null {
  if (!label.strength) return null;
  const at = label.strength.indexOf(" in ");
  const [percent, diluent] = at > 0 ? [label.strength.slice(0, at), label.strength.slice(at + 1)] : [label.strength, ""];
  const wide = (text: string, size: number, weight: number) => measure(text, size, weight).width;
  const free = (line: string, size: number) => room - wide(line, size, WEIGHTS.name) - BESIDE_GAP;
  // The largest size from `max` down to `min` at which `text` takes no more than `width`, and passes; 0 if none does.
  const largest = (text: string, max: number, min: number, width: number, fits: (size: number) => boolean = () => true) => {
    if (!text || width <= 0) return 0;
    for (let s = Math.min(Math.max(min, Math.round(max)), ceilingFor(text, WEIGHTS.strength, width, measure)); s >= min; s--) if (wide(text, s, WEIGHTS.strength) <= width && fits(s)) return s;
    return 0;
  };
  const percentAt = (text: string, line: string, size: number, share: number, fits?: (s: number) => boolean) =>
    largest(text, size * STRENGTH_MAX_SHARE, Math.max(STRENGTH_MIN, Math.round(size * share)), free(line, size), fits);
  const diluentAt = (line: string, size: number) => largest(diluent, size * DILUENT_MAX_SHARE, SMALL, free(line, size));

  const ways: { readonly lines: readonly string[]; readonly at: (size: number) => Beside | null }[] = [];
  for (const lines of pairsOf(label.name)) {
    ways.push({ lines, at: (size) => {
      const p = percentAt(percent, lines[0], size, BESIDE_MIN_SHARE);
      const d = diluentAt(lines[1], size);
      if (!p || (diluent && !d)) return null;
      return { lines, size, strength: p, right: [{ text: percent, size: p, line: 0, lift: 0 }, { text: diluent, size: d, line: 1, lift: 0 }] };
    } });
    ways.push({ lines, at: (size) => {
      const s = percentAt(label.strength, lines[1], size, BESIDE_MIN_SHARE);
      return s ? { lines, size, strength: s, right: [{ text: label.strength, size: s, line: 1, lift: 0 }] } : null;
    } });
  }
  ways.push({ lines: [label.name], at: (size) => {
    // Both within the height of the name's own letters.
    const d = largest(diluent, size * STACKED_DILUENT_SHARE, SMALL, free(label.name, size));
    if (diluent && !d) return null;
    const lift = d ? Math.ceil(measure(diluent, d, WEIGHTS.strength).up) + LINE_GAP : 0;
    const p = percentAt(percent, label.name, size, STACKED_MIN_SHARE, (s) => lift + measure(percent, s, WEIGHTS.strength).up + measure(percent, s, WEIGHTS.strength).down <= measure(label.name, size, WEIGHTS.name).up);
    return p ? { lines: [label.name], size, strength: p, right: [{ text: percent, size: p, line: 0, lift: lift && lift + Math.ceil(measure(percent, p, WEIGHTS.strength).down) }, { text: diluent, size: d, line: 0, lift: 0 }] } : null;
  } });

  let best: Beside | null = null;
  for (const { lines, at: placeAt } of ways) {
    const top = Math.min(2 * most, ...lines.map((x) => ceilingFor(x, WEIGHTS.name, room, measure)));
    for (let size = top; size >= FLOOR; size--) {
      if (high(lines, size) > most || lines.some((x) => wide(x, size, WEIGHTS.name) > room)) continue;
      const found = placeAt(size);
      if (!found || besideHigh(found, measure) > most) continue;
      if (!best || scoreOf(found) > scoreOf(best)) best = found;
      break;
    }
  }
  return best;
}

/** The same label with the % beside the first of two lines as big as a wide blank there lets it; the name keeps its size. */
function grown(x: Beside, room: number, most: number, measure: Measure): Beside {
  const [first, ...rest] = x.right;
  if (x.lines.length < 2 || first.line !== 0) return x;
  const free = room - measure(x.lines[0], x.size, WEIGHTS.name).width - BESIDE_GROWN_GAP;
  for (let s = Math.round(x.size * BESIDE_GROWN_SHARE); s > first.size; s--) {
    const bigger: Beside = { ...x, strength: s, right: [{ ...first, size: s }, ...rest] };
    if (measure(first.text, s, WEIGHTS.strength).width <= free && besideHigh(bigger, measure) <= most) return bigger;
  }
  return x;
}

/** The ink above a line's baseline: its own, or that of the strength beside it («gamma-» is lower than «10 %»). */
const inkAbove = (x: Beside, line: number, measure: Measure): number =>
  Math.max(measure(x.lines[line], x.size, WEIGHTS.name).up, ...x.right.filter((r) => r.text && r.line === line).map((r) => r.lift + measure(r.text, r.size, WEIGHTS.strength).up));
const besideHigh = (x: Beside, measure: Measure): number => x.lines.reduce((sum, line, i) => sum + inkAbove(x, i, measure) + measure(line, x.size, WEIGHTS.name).down + (i ? EDGE : 0), 0);

/** How well a label reads from afar: the name counts double the strength. */
const scoreOf = (x: { readonly size: number; readonly strength: number }): number => x.size + x.strength / 2;

/**
 * Where a label's text goes (V3-140; the user, 2026-12-21: «el nombre que lo identifica lo más grande posible … lo otro a
 * la mitad»): the name as big as the label lets it, in one line or two; under it the strength at half
 * its size, or bigger where a wide name leaves height; or, when the name leaves a blank at its right, the
 * strength there and the name bigger (V3-141, `besideName`); at the bottom, small, the day on the left and the maker
 * and technical name on the right. When those do not fit in a row, the technical name goes above
 * the maker, beside the strength; what does not fit is cut with «…», the technical name first and then the
 * maker, but never the kind of product («essential oil», V3-141).
 */
export function placeLabel(label: LabelText, width: number, height: number, measureText: Measure): { readonly texts: readonly PlacedText[]; readonly cut: boolean } {
  const measure = remembered(measureText);
  const room = width - 2 * END;
  const wide = (text: string, size: number, weight: number) => measure(text, size, weight).width;
  const small = (text: string) => wide(text, SMALL, WEIGHTS.small);
  const cutTo = (text: string, max: number) => fitText(text, max, SMALL, SMALL, (x) => small(x)).text;
  // The kind of product, which the detail starts with, is kept whole: the maker is cut to make room for it.
  const kind = isKind(label.detail) ? label.detail.split(", ")[0] : "";
  const cornerFor = (max: number): string => {
    const plain = cutTo(corner, max);
    if (!kind || plain.includes(kind)) return plain;
    const makerRoom = max - small(` · ${kind}`);
    const maker = small(label.maker) <= makerRoom ? label.maker : cutTo(label.maker, makerRoom);
    return maker.length > 3 && small(maker) <= makerRoom ? `${maker} · ${kind}` : cutTo(kind, max);
  };
  const corner = [label.maker, label.detail].filter((x) => x).join(" · ");
  const ink = measure("Hg", SMALL, WEIGHTS.small);
  const base = height - EDGE - Math.ceil(ink.down);
  // The lowest the strength may reach: the top of the small print, or the label's edge when there is none.
  const end = label.left || corner ? base - Math.ceil(ink.up) - LINE_GAP : height - EDGE;

  const high = (lines: readonly string[], size: number) => lines.reduce((sum, x, i) => sum + measure(x, size, WEIGHTS.name).up + measure(x, size, WEIGHTS.name).down + (i ? EDGE : 0), 0);
  const strengthHigh = (size: number) => {
    if (!label.strength) return 0;
    const m = measure(label.strength, size, WEIGHTS.strength);
    return LINE_GAP + m.up + m.down;
  };
  const strengthFits = (size: number) => wide(label.strength, size, WEIGHTS.strength) <= room;
  const strengthFor = (size: number) => {
    let s = Math.max(STRENGTH_MIN, Math.round(size / 2));
    while (s > FLOOR && !strengthFits(s)) s--;
    return s;
  };
  const sizeOf = (lines: readonly string[]) => {
    for (let size = Math.min(height, ...lines.map((x) => ceilingFor(x, WEIGHTS.name, room, measure))); size >= FLOOR; size--)
      if (lines.every((x) => wide(x, size, WEIGHTS.name) <= room) && EDGE + high(lines, size) + strengthHigh(strengthFor(size)) <= end) return size;
    return 0;
  };
  const two = halves(label.name, (x) => wide(x, SMALL, WEIGHTS.name));
  let lines: readonly string[] = [label.name];
  let size = sizeOf(lines);
  const split = two ? sizeOf(two) : 0;
  if (two && split > size) [lines, size] = [two, split];
  if (size === 0) {
    size = FLOOR;
    lines = [fitText(label.name, room, FLOOR, FLOOR, (x, s) => wide(x, s, WEIGHTS.name)).text];
  }
  let strength = strengthFor(size);
  while (strength < Math.round(size * STRENGTH_MAX_SHARE) && strengthFits(strength + 1) && EDGE + high(lines, size) + strengthHigh(strength + 1) <= end) strength++;

  const beside = besideName(label, room, end - EDGE, high, measure);
  const widest = Math.max(...lines.map((x) => wide(x, size, WEIGHTS.name)), wide(label.strength, strength, WEIGHTS.strength));
  const gain = room - widest > room * BLANK_SHARE ? BESIDE_GAIN.blank : BESIDE_GAIN.filled;
  const aside = beside && scoreOf(beside) > scoreOf({ size, strength }) * gain ? grown(beside, room, end - EDGE, measure) : null;
  if (aside) [lines, size] = [aside.lines, aside.size];

  const texts: PlacedText[] = [];
  const put = (text: string, s: number, weight: number, baseline: number, align: "left" | "right" = "left") => {
    if (text) texts.push({ text, size: s, weight, x: align === "left" ? END : width - END, baseline: Math.round(baseline), align });
  };
  // With the strength beside, the height a name leaves goes above, between and below its lines.
  const air = aside ? Math.max(0, end - EDGE - besideHigh(aside, measure)) / (lines.length + 1) : 0;
  let y = EDGE + air;
  lines.forEach((x, i) => {
    const m = measure(x, size, WEIGHTS.name);
    y += (aside ? inkAbove(aside, i, measure) : m.up) + (i ? EDGE + air : 0);
    put(x, size, WEIGHTS.name, y);
    for (const r of aside?.right ?? []) if (r.line === i) put(r.text, r.size, WEIGHTS.strength, y - r.lift, "right");
    y += m.down;
  });
  const strengthText = aside ? "" : label.strength && fitText(label.strength, room, strength, strength, (x, s) => wide(x, s, WEIGHTS.strength)).text;
  if (strengthText) {
    const spare = Math.max(0, end - y - strengthHigh(strength));
    put(strengthText, strength, WEIGHTS.strength, y + LINE_GAP + spare / 2 + measure(strengthText, strength, WEIGHTS.strength).up);
  }
  const left = label.left ? cutTo(label.left, room) : "";
  put(left, SMALL, WEIGHTS.small, base);
  const row = room - (left ? small(left) + 10 : 0);
  const besideStrength = strengthText ? room - wide(strengthText, strength, WEIGHTS.strength) - 12 : 0;
  let shown = corner;
  if (corner && small(corner) > row) {
    if (label.detail && (small(label.detail) <= besideStrength || (!kind && besideStrength >= DETAIL_ROOM))) {
      const detail = cutTo(label.detail, besideStrength);
      const maker = cutTo(label.maker, row);
      put(detail, SMALL, WEIGHTS.small, base - SMALL - 1, "right");
      put(maker, SMALL, WEIGHTS.small, base, "right");
      shown = `${maker} · ${detail}`;
    } else {
      shown = cornerFor(row);
      put(shown, SMALL, WEIGHTS.small, base, "right");
    }
  } else put(corner, SMALL, WEIGHTS.small, base, "right");
  return { texts, cut: lines.join("").replace(/ /g, "") !== label.name.replace(/ /g, "") || (!aside && strengthText !== label.strength) || left !== label.left || shown !== corner };
}
