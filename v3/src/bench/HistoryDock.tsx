import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Ratio } from "../core/arith/ratio";
import { correctionsOf, type Correction, type Line } from "../core/compose";
import { formatGrams } from "../core/display";
import type { Change } from "../core/model/formula";
import type { MaterialFamily } from "../lib/catalog/catalog";
import { texts } from "../i18n/bench";
import { familyText } from "../ui/family";
import { initials, massText, pouredText, pureText, weighingWarning } from "./format";
import { isCorrection } from "./undo";
import saved from "../../designboard.composition.json";
import config from "../../designboard.config";
import { ComposedScreen, makeLibrary, pickArtboard, setTokenNaming, starterComposition, useComposition } from "../designboard/runtime";
import { HistoryProvider } from "../designboard/library/perfumeria/history/HistoryContext";
import type { HistoryData, HistoryItem, HistoryLabels } from "../designboard/library/perfumeria/history/history";

const t = texts.history;

type Add = Extract<Change, { kind: "add" }>;


function describe(change: Change, adds: ReadonlyMap<string, Add>, corrections: ReadonlyMap<string, Correction>, steps?: ReadonlyMap<string, Change>, to?: string): { title: string; sub: string } {
  const struck = corrections.get(change.id)?.removed ?? false;
  switch (change.kind) {
    case "add": {
      const fix = corrections.get(change.id);
      const sub = pouredText(Ratio.of(fix?.massUg ?? change.massUg), change.fraction, change.diluent?.name, change.secondDiluent, change.moreDiluents);
      return {
        title: change.material.name,
        sub: fix?.removed ? t.struck(sub) : fix?.massUg !== undefined ? t.corrected(sub, massText(Ratio.of(change.massUg))) : sub,
      };
    }
    case "set-mass":
      return { title: adds.get(change.target)?.material.name ?? "?", sub: t.setMass("", massText(Ratio.of(change.massUg))).replace(/^: /, "") };
    case "remove": {
      const pour = adds.get(change.target);
      if (pour) return { title: pour.material.name, sub: t.removeOf("").replace(/^: /, "") };
      // An undo of a step that is not a pour (2026-12-19): a reweighing, a note, a correction, an undo.
      const step = steps?.get(change.target);
      const what = step ? describe(step, adds, new Map(), steps).title : "?";
      return { title: what, sub: t.undoOf("").replace(/^: /, "") };
    }
    case "reweigh": {
      const fix = corrections.get(change.id)?.massUg;
      // What was poured from here into another formula (V3-147).
      if (to !== undefined) {
        const left = t.leftHere(formatGrams(Ratio.of(fix ?? change.grossUg - change.tareUg), 3));
        return { title: t.pouredInto(to), sub: struck ? t.struck(left) : left };
      }
      const sub = fix !== undefined ? t.reweighCorrected(formatGrams(Ratio.of(fix), 3), formatGrams(Ratio.of(change.grossUg), 3)) : t.reweigh(formatGrams(Ratio.of(change.grossUg), 3));
      return { title: texts.menu.reweigh.replace("…", ""), sub: struck ? t.struck(sub) : sub };
    }
    case "note":
      return { title: t.note, sub: struck ? t.struck(`«${change.text}»`) : `«${change.text}»` };
  }
}

/** What goes under a chip: what was poured (as corrected), or the mass it was changed to. */
function amountOf(change: Change, corrections: ReadonlyMap<string, Correction>): string | null {
  if (change.kind === "add") return `+${massText(Ratio.of(corrections.get(change.id)?.massUg ?? change.massUg))}`;
  if (change.kind === "set-mass") return `→ ${massText(Ratio.of(change.massUg))}`;
  return null;
}

// The board's runtime names tokens as this app does (--surface-raised, --size-text-md), the same rule
// the board uses for this config.
setTokenNaming(config.cssVarOf);

/** The fichas the composition may use, from the board's config: the bar's ground and the three pieces. */
const LIBRARY = makeLibrary(config.components);

const LABELS: HistoryLabels = {
  title: t.title,
  changes: t.changes,
  asWeighed: t.asWeighed,
  ofCount: t.ofCount,
  toEnd: t.toEnd,
  play: t.play,
  pause: t.pause,
  goStart: t.goStart,
  goEnd: t.goEnd,
  empty: t.empty,
};

/** The width the bar is given, kept up to date. */
function useBoxWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 1440 : window.innerWidth));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth || window.innerWidth);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/**
 * The history as a dock (§10.1): every change in its order, even when a material repeats; on
 * hover it grows and says material and quantity; notes are marks in it. Docked at the bottom of
 * the window while the bench scrolls (V3-73).
 *
 * Since task C4 its look comes from Designboard: the composition file places the play button,
 * the track and the count, and sets their sizes and colours with the product's tokens. This
 * wrapper keeps the same API as before (Bench.tsx does not change): it turns the history into
 * the items the pieces read, provides them, picks the screen for the width (390 up to 40 rem,
 * 1440 above) and draws it as wide as the bench.
 */
export function HistoryDock(props: {
  history: readonly Change[];
  frame: number | null;
  selectedId: string | null;
  playing: boolean;
  /** The steps that are one end of a transfer, with the formula at the other end (V3-147). */
  transfers?: ReadonlyMap<string, string>;
  onSelect: (id: string | null) => void;
  onFrame: (frame: number | null) => void;
  onTogglePlay: () => void;
  /** The material's icon in the glossary: its trade abbreviation or its code (P37, P39). */
  iconOf?: (key: string) => { text: string; mark?: string; type?: string } | undefined;
  /** The material's orb (V3-73); without one, its icon. */
  orbOf?: (key: string) => ReactNode;
  /** Each addition shows the family of its material (P48). */
  familyOf?: (key: string) => MaterialFamily | undefined;
  /** What rides just above the history: the bench's toast (vault pass F-03). */
  children?: ReactNode;
}) {
  const { ref, width } = useBoxWidth();
  const { history, iconOf, orbOf, familyOf } = props;

  const items = useMemo<HistoryItem[]>(() => {
    const adds = new Map(history.filter((c): c is Add => c.kind === "add").map((c) => [c.id, c]));
    const corrections = correctionsOf(history);
    const steps = new Map(history.map((c) => [c.id, c]));
    // A correction changes its step, in place (2026-12-19): it is not a chip of its own.
    return history.filter((c) => !isCorrection(c)).map((change) => {
      const info = describe(change, adds, corrections, steps, props.transfers?.get(change.id));
      const item: HistoryItem = { id: change.id, kind: change.kind, title: info.title, sub: info.sub, amount: amountOf(change, corrections) };
      if (change.kind !== "add" && corrections.get(change.id)?.removed) item.struck = true;
      if (change.kind === "add") {
        const fix = corrections.get(change.id);
        if (fix?.removed) item.struck = true;
        item.warning = fix?.removed ? null : (weighingWarning(fix?.massUg ?? change.massUg)?.kind ?? null);
        item.icon = iconOf?.(change.material.key) ?? { text: initials(change.material.name) };
        const orb = orbOf?.(change.material.key);
        // The bench's orbs are drawn at the chip's size it asks for (orbOf(28)); the size the track offers is not used yet.
        if (orb) item.orb = () => orb;
        const family = familyOf?.(change.material.key);
        if (family) item.family = { colour: family.family.colour, title: familyText(family) };
      }
      return item;
    });
  }, [history, iconOf, orbOf, familyOf, props.transfers]);

  // The dock counts the steps it shows; the bench, every change written (corrections included).
  const shown = history.flatMap((c, i) => (isCorrection(c) ? [] : [i]));
  const data: HistoryData = {
    items,
    frame: props.frame === null ? null : shown.filter((i) => i < (props.frame as number)).length,
    selectedId: props.selectedId,
    playing: props.playing,
    onSelect: props.onSelect,
    onFrame: (k) => props.onFrame(k === null ? null : k === 0 ? 0 : (shown[k - 1] ?? history.length - 1) + 1),
    onTogglePlay: props.onTogglePlay,
    labels: LABELS,
  };

  // The file built in; under `npm run dev`, the same file followed live, so a save on the board shows here.
  // Without a readable file, the board's starter (designboard.config.ts), never an empty bar.
  const { composition } = useComposition(import.meta.env.DEV ? "/designboard.composition.json" : null, {
    initial: saved,
    fallback: () => starterComposition(config),
    library: LIBRARY,
  });
  const board = (composition && pickArtboard(composition, width)) ?? pickArtboard(starterComposition(config), width)!;

  return (
    <div className="history-bar" ref={ref} style={{ "--dock-h": `${board.height}px` } as CSSProperties}>
      <HistoryProvider value={data}>
        <ComposedScreen board={board} library={LIBRARY} fit="width" />
      </HistoryProvider>
      {props.children}
    </div>
  );
}

/** What one change is, and what can be done with it: over the dock. */
export function ChangeDetail(props: {
  change: Change;
  index: number;
  history: readonly Change[];
  current: ReadonlyMap<string, Line>;
  transfers?: ReadonlyMap<string, string>;
  onEditMass: (line: Add) => void;
  onRemove: (line: Add) => void;
  /** Takes a step away that is not a pour, or puts back one taken away: strikes it, or what struck it (2026-12-19). */
  onStrike: (id: string) => void;
  /** Corrects a reweighing where it was made: what it found was left, as it stands now. */
  onEditReweigh: (id: string, index: number, leftUg: Ratio) => void;
  onFrame: (frame: number) => void;
  onClose: () => void;
}) {
  const { change } = props;
  const adds = new Map(props.history.filter((c): c is Add => c.kind === "add").map((c) => [c.id, c]));
  const corrections = correctionsOf(props.history);
  const steps = new Map(props.history.map((c) => [c.id, c]));
  const struck = corrections.get(change.id)?.removed ?? false;
  // What struck it, when nothing struck that in turn: «Put it back» strikes it (2026-12-19).
  const striker = struck ? [...props.history].reverse().find((c) => c.kind === "remove" && c.target === change.id && !corrections.get(c.id)?.removed) : undefined;
  const line = change.kind === "add" ? props.current.get(change.id) : undefined;
  const fix = change.kind === "add" ? corrections.get(change.id) : undefined;
  // A weighing warning is about the mass it stands at now, as corrected (a 3048 g typo, once fixed, is not one).
  const warning = change.kind === "add" && !fix?.removed ? weighingWarning(fix?.massUg ?? change.massUg) : null;
  const info = describe(change, adds, corrections, steps, props.transfers?.get(change.id));
  return (
    <div className="change-detail">
      <p className="detail-title">
        <span className="num muted">{props.index + 1}.</span> {fix?.removed ? <s>{info.title}</s> : <strong>{info.title}</strong>} · {info.sub}
      </p>
      {change.kind === "add" && line && (
        <p className="small">
          {t.pure(pureText(line.massUg.mul(line.fraction)))}
          {!line.massUg.eq(Ratio.of(fix?.massUg ?? change.massUg)) && ` · ${t.nowInBottle(massText(line.massUg))}`}
        </p>
      )}
      {change.kind === "add" && fix?.removed && <p className="small muted">{t.removed}</p>}
      {change.kind !== "add" && struck && <p className="small muted">{t.stepRemoved}</p>}
      {change.kind === "add" && props.transfers?.has(change.id) && <p className="small muted">{t.outOf(props.transfers.get(change.id) as string)}</p>}
      {warning && <p className={`small warn-${warning.kind}`}>{warning.text}</p>}
      <div className="detail-actions">
        {change.kind === "add" && line && (
          <>
            <button type="button" onClick={() => props.onEditMass({ ...change, massUg: fix?.massUg ?? change.massUg })}>
              {t.editMass}
            </button>
            <button type="button" onClick={() => props.onRemove(change)}>
              {t.remove}
            </button>
          </>
        )}
        {change.kind === "reweigh" && !struck && (
          <button type="button" onClick={() => props.onEditReweigh(change.id, props.index, Ratio.of(corrections.get(change.id)?.massUg ?? change.grossUg - change.tareUg))}>
            {t.editReweigh}
          </button>
        )}
        {(change.kind === "reweigh" || change.kind === "note") && !struck && (
          <button type="button" onClick={() => props.onStrike(change.id)}>
            {t.remove}
          </button>
        )}
        {striker && (
          <button type="button" onClick={() => props.onStrike(striker.id)}>
            {t.restore}
          </button>
        )}
        <button type="button" onClick={() => props.onFrame(props.index + 1)}>
          {t.seeHere}
        </button>
        <button type="button" className="link" onClick={props.onClose}>
          {t.close}
        </button>
      </div>
    </div>
  );
}
