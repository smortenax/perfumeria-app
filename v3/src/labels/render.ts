import type { LabelContent } from "./content";
import { fitText, labelText, layoutFor, placeLabel, WEIGHTS } from "./layout";
import { HEAD_DOTS, printDots, type Tape } from "./media";
import { qrMatrix } from "./qr";

/** The printer has only these two: the tape, and a dot burnt on it. */
const PAPER = "#fff";
const INK = "#000";
const FONT = '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", "Segoe UI", sans-serif';

/**
 * Draws one label in black on white, at the printer's own dots (8 per mm), landscape: QR on the left,
 * the material, its strength and the CAS and date on the right. The canvas is the preview and its
 * pixels are what goes to the printer.
 */
export function drawLabel(content: LabelContent, tape: Tape, canvas: HTMLCanvasElement = document.createElement("canvas")): HTMLCanvasElement {
  const matrix = qrMatrix(content.code);
  const layout = layoutFor(tape, matrix.length);
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas in this browser.");
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, layout.width, layout.height);
  ctx.fillStyle = INK;
  const { x, y, module } = layout.qr;
  matrix.forEach((row, r) => row.forEach((dark, c) => dark && ctx.fillRect(x + c * module, y + r * module, module, module)));

  const measure = (weight: number) => (text: string, size: number) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    return ctx.measureText(text).width;
  };
  // On a short label the CAS and the date go on two lines rather than be cut: the date is read, too.
  const footer = content.footer && measure(500)(content.footer, 12) > layout.text.width ? content.footer.split(" · ") : [content.footer];
  const lines = [
    { text: content.title, weight: 700, max: 30, min: 14 },
    { text: content.strength, weight: 600, max: 24, min: 12 },
    ...footer.map((text) => ({ text, weight: 500, max: footer.length > 1 ? 14 : 17, min: 11 })),
  ].filter((l) => l.text);
  const fitted = lines.map((l) => ({ ...l, ...fitText(l.text, layout.text.width, l.max, l.min, measure(l.weight)) }));
  // Spread the lines down the label: each one's height is its size; what is left goes between them.
  const used = fitted.reduce((sum, l) => sum + l.size, 0);
  const gap = fitted.length > 1 ? Math.max(2, (layout.text.height - used) / (fitted.length - 1)) : 0;
  let top = layout.text.y + (fitted.length > 1 ? 0 : (layout.text.height - used) / 2);
  ctx.textBaseline = "top";
  for (const l of fitted) {
    ctx.font = `${l.weight} ${l.size}px ${FONT}`;
    ctx.fillText(l.text, layout.text.x, Math.round(top));
    top += l.size + gap;
  }
  return canvas;
}

/**
 * Draws the text of a label kept as two lines, no QR (`placeLabel` says where each part goes): the name
 * as big as it fits, its strength at half, the small print at the bottom. The sizes are in dots (8 a millimetre).
 */
export function drawText(
  big: string,
  small: string,
  tape: Tape,
  canvas: HTMLCanvasElement = document.createElement("canvas"),
): { canvas: HTMLCanvasElement; bigSize: number; smallSize: number; cut: boolean } {
  canvas.width = printDots(tape);
  canvas.height = HEAD_DOTS;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas in this browser.");
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  const { texts, cut } = placeLabel(labelText(big, small), canvas.width, canvas.height, (text, size, weight) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    const m = ctx.measureText(text);
    return { width: m.width, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
  });
  for (const x of texts) {
    ctx.font = `${x.weight} ${x.size}px ${FONT}`;
    ctx.textAlign = x.align;
    ctx.fillText(x.text, x.x, x.baseline);
  }
  const sizeOf = (weight: number) => texts.find((x) => x.weight === weight)?.size ?? 0;
  return { canvas, bigSize: sizeOf(WEIGHTS.name), smallSize: sizeOf(WEIGHTS.small), cut };
}

/**
 * The pixels of a drawn label, as the driver takes them (RGBA), already pure black or white: the
 * grey edges of the letters are decided here, so the driver's dithering has nothing to scatter and
 * the QR stays crisp. The canvas shows the same.
 */
export function pixelsOf(canvas: HTMLCanvasElement): { width: number; height: number; data: Uint8Array } {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas in this browser.");
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  blackAndWhite(image.data);
  ctx.putImageData(image, 0, 0);
  return { width: image.width, height: image.height, data: new Uint8Array(image.data.buffer.slice(0)) };
}

/** Every pixel to black or white, by its lightness (below 160 of 255, black). */
export function blackAndWhite(rgba: Uint8ClampedArray): void {
  for (let i = 0; i < rgba.length; i += 4) {
    const light = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    const v = light < 160 ? 0 : 255;
    rgba[i] = rgba[i + 1] = rgba[i + 2] = v;
    rgba[i + 3] = 255;
  }
}

/**
 * Draws a ready-made picture as one label, at the printer's dots: scaled to the head's height without
 * smoothing (a picture already 96 dots high goes dot for dot, so a QR in it stays crisp), from the
 * left edge, and cut at the tape's length if it is longer.
 */
export function drawImage(image: CanvasImageSource & { width: number; height: number }, tape: Tape, canvas: HTMLCanvasElement = document.createElement("canvas")): HTMLCanvasElement {
  canvas.width = printDots(tape);
  canvas.height = HEAD_DOTS;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas in this browser.");
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const scale = HEAD_DOTS / image.height;
  ctx.drawImage(image, 0, 0, Math.round(image.width * scale), HEAD_DOTS);
  return canvas;
}
