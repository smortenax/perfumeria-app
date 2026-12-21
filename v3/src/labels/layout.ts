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
const STRENGTH_MAX_SHARE = 0.65;
const FLOOR = 12;
/** The least room worth giving a cut technical name beside the strength. */
const DETAIL_ROOM = 90;
export const WEIGHTS = { name: 700, strength: 650, small: 500 } as const;

/** A name in two lines at the space that leaves the longer one shortest; null when it is one word. */
function halves(name: string, width: (text: string) => number): [string, string] | null {
  const words = name.split(" ");
  let best: [string, string] | null = null;
  for (let i = 1; i < words.length; i++) {
    const pair: [string, string] = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    if (!best || Math.max(...pair.map(width)) < Math.max(...best.map(width))) best = pair;
  }
  return best;
}

/**
 * Where a label's text goes (V3-140; the user, 2026-12-21: «el nombre que lo identifica lo más grande posible … lo otro a
 * la mitad»): the name as big as the label lets it, in one line or two; under it the strength at half
 * its size, or up to 65 % where a wide name leaves height; at the bottom, small, the day on the left and the maker
 * and technical name on the right. When those do not fit in a row, the technical name goes above
 * the maker, beside the strength; what does not fit is cut with «…», the technical name first.
 */
export function placeLabel(label: LabelText, width: number, height: number, measure: Measure): { readonly texts: readonly PlacedText[]; readonly cut: boolean } {
  const room = width - 2 * END;
  const wide = (text: string, size: number, weight: number) => measure(text, size, weight).width;
  const small = (text: string) => wide(text, SMALL, WEIGHTS.small);
  const cutTo = (text: string, max: number) => fitText(text, max, SMALL, SMALL, (x) => small(x)).text;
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
    for (let size = height; size >= FLOOR; size--)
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

  const texts: PlacedText[] = [];
  const put = (text: string, s: number, weight: number, baseline: number, align: "left" | "right" = "left") => {
    if (text) texts.push({ text, size: s, weight, x: align === "left" ? END : width - END, baseline: Math.round(baseline), align });
  };
  let y = EDGE;
  lines.forEach((x, i) => {
    const m = measure(x, size, WEIGHTS.name);
    y += m.up + (i ? EDGE : 0);
    put(x, size, WEIGHTS.name, y);
    y += m.down;
  });
  const strengthText = label.strength && fitText(label.strength, room, strength, strength, (x, s) => wide(x, s, WEIGHTS.strength)).text;
  if (strengthText) {
    const spare = Math.max(0, end - y - strengthHigh(strength));
    put(strengthText, strength, WEIGHTS.strength, y + LINE_GAP + spare / 2 + measure(strengthText, strength, WEIGHTS.strength).up);
  }
  const left = label.left ? cutTo(label.left, room) : "";
  put(left, SMALL, WEIGHTS.small, base);
  const row = room - (left ? small(left) + 10 : 0);
  const beside = strengthText ? room - wide(strengthText, strength, WEIGHTS.strength) - 12 : 0;
  let shown = corner;
  if (corner && small(corner) > row) {
    if (label.detail && (small(label.detail) <= beside || beside >= DETAIL_ROOM)) {
      const detail = cutTo(label.detail, beside);
      const maker = cutTo(label.maker, row);
      put(detail, SMALL, WEIGHTS.small, base - SMALL - 1, "right");
      put(maker, SMALL, WEIGHTS.small, base, "right");
      shown = `${maker} · ${detail}`;
    } else {
      shown = cutTo(corner, row);
      put(shown, SMALL, WEIGHTS.small, base, "right");
    }
  } else put(corner, SMALL, WEIGHTS.small, base, "right");
  return { texts, cut: lines.join(" ") !== label.name || strengthText !== label.strength || left !== label.left || shown !== corner };
}
