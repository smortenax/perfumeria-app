import { useEffect, useMemo, useRef, useState } from "react";
import type { PrinterAdapter } from "@thermal-label/marklife-web";
import { texts } from "../i18n/en";
import { Button } from "../Button";
import { tapeOf, TAPES, type Tape } from "./media";
import { drawImage, drawText, pixelsOf } from "./render";
import { canReachPrinter, connectP15, printRun } from "./printer";
import "./labels.css";
import { readStored, writeStored } from "../storage";
import { fixedNumber } from "../format/numbers";

const t = texts.labels;
const u = texts.labelTest;

/** «big | small», one label a line; blank lines skipped. */
export function parseRows(text: string): { big: string; small: string }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l)
    .map((l) => {
      const at = l.indexOf("|");
      return at < 0 ? { big: l, small: "" } : { big: l.slice(0, at).trim(), small: l.slice(at + 1).trim() };
    });
}

/**
 * The label test page (V3-110; the user, 2026-11-24: «empieza con la página de prueba»): labels typed
 * by hand, two lines and no QR, drawn at the printer's own dots and sent to the P15 by Bluetooth. It
 * needs neither an account nor the app's data, so it can be tried with the printer before anything
 * else is built on it.
 */
export function LabelTest() {
  const [text, setText] = useState<string>(u.example);
  const [tape, setTape] = useState<Tape>(() => tapeOf(readStored("labelTestTape") ?? "GAP_12X40"));
  const pickTape = (id: string) => {
    setTape(tapeOf(id));
    writeStored("labelTestTape", id); // Without storage, chosen again next time.
  };
  const [flip, setFlip] = useState(false);
  const [printer, setPrinter] = useState<PrinterAdapter | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => parseRows(text), [text]);
  const [images, setImages] = useState<{ name: string; bitmap: ImageBitmap }[]>([]);
  const count = images.length > 0 ? images.length : rows.length;
  const pickImages = async (files: FileList | null) => {
    setStatus(null);
    const sorted = Array.from(files ?? []).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const read: { name: string; bitmap: ImageBitmap }[] = [];
    for (const f of sorted) {
      try {
        read.push({ name: f.name, bitmap: await createImageBitmap(f) });
      } catch {
        setStatus(u.imagesFailed(f.name));
      }
    }
    setImages(read);
  };
  useEffect(() => () => void printer?.close(), [printer]);

  const connect = async () => {
    setStatus(null);
    try {
      setPrinter(await connectP15());
      setStatus(t.connected);
    } catch (e) {
      setStatus(t.failed(e instanceof Error ? e.message : String(e)));
    }
  };
  const print = async () => {
    if (!printer || count === 0) return;
    setBusy(true);
    const labels = images.length > 0 ? images.map((im) => () => pixelsOf(drawImage(im.bitmap, tape))) : rows.map((r) => () => pixelsOf(drawText(r.big, r.small, tape).canvas));
    // One label at a time, each once the one before has come out (printer.ts, printRun).
    const end = await printRun(printer, labels, tape, flip, { onLabel: (i) => setStatus(t.printing(i + 1, count)) });
    setBusy(false);
    if (end.why === "lost") setPrinter(null);
    setStatus(end.why === "ok" ? t.printed(count) : end.why === "lost" ? t.lost(end.done, count) : t.failed(end.message ?? ""));
  };

  return (
    <main className="labels label-test">
      <a className="label-test-back" href="/">
        {u.back}
      </a>
      <h1>{u.title}</h1>
      <p className="hint">{u.intro}</p>
      <label className="label-test-rows">
        {u.rows}
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </label>
      <section className="label-test-images">
        <h2>{u.images}</h2>
        <p className="hint">{u.imagesHint}</p>
        <label className="label-test-pick">
          {u.imagesPick}
          <input type="file" accept="image/png,image/*" multiple onChange={(e) => void pickImages(e.target.files)} />
        </label>
        {images.length > 0 && (
          <>
            <span className="hint">{u.imagesCount(images.length)}</span>{" "}
            <Button onClick={() => setImages([])}>{u.imagesClear}</Button>
          </>
        )}
      </section>
      <div className="labels-bar">
        <label className="labels-tape">
          {t.tape}
          <select value={tape.id} onChange={(e) => pickTape(e.target.value)}>
            {TAPES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.continuous ? t.continuous(x.width, x.length) : t.gap(x.width, x.length)}
              </option>
            ))}
          </select>
        </label>
        <label className="labels-flip">
          <input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} />
          {t.flip}
        </label>
        {canReachPrinter() ? (
          <>
            {printer ? (
              <span className="labels-printer">{t.printerName(printer.model)}</span>
            ) : (
              <Button onClick={() => void connect()}>{t.connect}</Button>
            )}
            <Button variant="primary" disabled={!printer || busy || count === 0} onClick={() => void print()}>
              {t.print(count)}
            </Button>
          </>
        ) : (
          <p className="hint">{t.noBluetooth}</p>
        )}
        {status && (
          <span className="labels-status" role="status">
            {status}
          </span>
        )}
      </div>
      <ul className="label-test-list">
        {images.length > 0
          ? images.map((im) => (
              <li key={im.name}>
                <ImagePreview name={im.name} bitmap={im.bitmap} tape={tape} />
              </li>
            ))
          : rows.map((r, i) => (
              <li key={i}>
                <TwoLinePreview big={r.big} small={r.small} tape={tape} />
              </li>
            ))}
      </ul>
    </main>
  );
}

/** The preview's width, twice the label's length in millimetres (labels.css, .label-preview). */
const previewSize = (tape: Tape) => ({ ["--label-dots" as string]: tape.length * 16 });

/** One label at the printer's dots, shown at twice its size in millimetres, with the size each line came out. */
function TwoLinePreview({ big, small, tape }: { big: string; small: string; tape: Tape }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [sizes, setSizes] = useState<{ big: number; small: number; cut: boolean } | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const out = drawText(big, small, tape, canvas);
      pixelsOf(canvas);
      setSizes({ big: out.bigSize, small: out.smallSize, cut: out.cut });
    };
    draw();
    void document.fonts?.ready.then(draw);
  }, [big, small, tape]);
  const mm = (dots: number) => fixedNumber(dots / 8, 1);
  return (
    <figure>
      <canvas ref={ref} className="label-preview" style={previewSize(tape)} role="img" aria-label={`${big} · ${small}`} />
      {sizes && <figcaption className="hint">{sizes.cut ? u.cut : u.sizes(mm(sizes.big), mm(sizes.small))}</figcaption>}
    </figure>
  );
}

/** A picked image as it will print: at the printer's dots and already black or white. */
function ImagePreview({ name, bitmap, tape }: { name: string; bitmap: ImageBitmap; tape: Tape }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    drawImage(bitmap, tape, canvas);
    pixelsOf(canvas);
  }, [bitmap, tape]);
  return (
    <figure>
      <canvas ref={ref} className="label-preview" style={previewSize(tape)} role="img" aria-label={name} />
      <figcaption className="hint">{name}</figcaption>
    </figure>
  );
}
