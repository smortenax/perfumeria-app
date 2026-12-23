import "./ruler.css";
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import type { Composition } from "../core/compose";
import { formatMilligrams } from "../core/display";
import type { Material } from "../core/model/material";
import { percent } from "../format/numbers";
import { texts } from "../i18n/bench";
import { fitting, placeOn, rangeOf, rulerOf, type Drop, type PointKind, type PointPour, type Ruler, type Scale } from "./ruler";
import { boundsOf, type MaterialIfra, type Preview, type UsageBand, type Zone, type ZoneBounds } from "./usage-bar";

const t = texts.ruler;
const place = (at: number, wide = 0) => ({ "--at": `${at * 100}%`, "--wide": `${wide * 100}%` }) as CSSProperties;
const mg = (ug: Ratio) => formatMilligrams(ug, ug.lt(Ratio.of(100)) ? 2 : ug.lt(Ratio.of(10_000)) ? 1 : 0);
const pct = (share: Ratio) => percent(share, share.lt(Ratio.of(1, 1000)) ? 3 : share.lt(Ratio.of(1, 10)) ? 2 : 1);
/** The px of a label of the row: its characters in the figures' font, and the air after it. */
const labelPx = (text: string) => text.length * 7.4 + 8;
const zoneName = (zone: Zone | "nodata") => (zone === "nodata" ? t.noUsage : t.zones[zone]);
const STEP_ORDER = [1, 5, 2];

/** The bar's own width in px, to know which labels fit. */
function useWidth() {
  const ref = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(440);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const read = () => node.clientWidth > 0 && setWidth(node.clientWidth);
    read();
    const watcher = new ResizeObserver(read);
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return [ref, width] as const;
}

function pourText(pour: PointPour): string {
  if (pour.kind === "pour" || pour.kind === "underDrop") return mg(pour.ug);
  return pour.kind === "passed" ? t.passed : t.noMass;
}

/** The frontiers written first when two are too close to be read. */
const IMPORTANCE: readonly PointKind[] = ["limit", "usualTo", "usualFrom", "trace", "accent"];

interface Stretch {
  readonly zone: Zone | "nodata";
  readonly from: number;
  readonly to: number;
}

/** The zones of the bar (V3-133) on the ruler's own scale. */
export function stretchesOf(scale: Scale, bounds: ZoneBounds): Stretch[] {
  const limitAt = bounds.limit === null ? 1 : placeOn(scale, bounds.limit);
  const minAt = bounds.min === null ? 0 : placeOn(scale, bounds.min);
  const all: Stretch[] =
    bounds.max === null
      ? [{ zone: "nodata", from: 0, to: limitAt }]
      : [
          { zone: "trace", from: 0, to: Math.min(minAt, limitAt) },
          { zone: "usual", from: minAt, to: Math.min(placeOn(scale, bounds.max), limitAt) },
          { zone: "accent", from: placeOn(scale, bounds.max), to: limitAt },
        ];
  return [...all, { zone: "over" as const, from: limitAt, to: 1 }].filter((s) => s.to > s.from);
}

/**
 * One bar read from both sides (V3-142). Over it, how many mg of the bottle in hand take the
 * material to each frontier, with a line at each round weight; under it, the share of the aromatic
 * matter at the same places. The upright line is what is being typed: only it moves.
 */
export function UsageRuler(props: { ruler: Ruler; bounds: ZoneBounds; holds: Ratio | null; share: Ratio | null; typing: boolean; label: string }) {
  const { ruler, bounds, holds, share } = props;
  const { scale } = ruler;
  const frontiers = IMPORTANCE.flatMap((kind) => ruler.points.filter((p) => p.kind === kind))
    .map((p) => ({ ...p, at: placeOn(scale, p.share) }));
  const [ref, width] = useWidth();
  const sized = <T extends { readonly text: string }>(label: T) => ({ ...label, wide: labelPx(label.text) / width });
  const weights = fitting(
    [
    ...frontiers.filter((p) => p.pour.kind !== "unknown").map((p) => ({ key: p.kind as string, at: p.at, text: pourText(p.pour), kind: p.pour.kind === "underDrop" ? `${p.kind} under` : (p.kind as string) })),
    ...ruler.ticks.filter((k) => !k.underDrop).sort((a, b) => STEP_ORDER.indexOf(a.step) - STEP_ORDER.indexOf(b.step)).map((k) => ({ key: k.ug.toString(), at: k.at, text: mg(k.ug), kind: "round" })),
    ].map(sized),
  );
  const shares = fitting(frontiers.map((p) => sized({ kind: p.kind, at: p.at, text: `${p.estimated ? "≈ " : ""}${pct(p.share)}` })));
  return (
    <span ref={ref} className="ruler" role="img" aria-label={props.label}>
      <span className="ruler-row weights">
        {weights.map((w) => (
          <span key={w.key} className={`ruler-label ${w.kind}`} style={place(w.at)}>
            {w.text}
          </span>
        ))}
      </span>
      <span className="ruler-ticks">
        {ruler.ticks.map((k) => (
          <span key={k.ug.toString()} className={k.underDrop ? "ruler-tick under" : "ruler-tick"} style={place(k.at)} title={k.underDrop ? t.tickUnderDrop(mg(k.ug)) : mg(k.ug)} />
        ))}
        {frontiers.map((p) => (
          <span key={p.kind} className={`ruler-tick frontier ${p.kind}`} style={place(p.at)} title={t.point(t.points[p.kind], pourText(p.pour), pct(p.share), p.estimated)} />
        ))}
      </span>
      <span className="ruler-bar">
        {stretchesOf(scale, bounds).map((s) => (
          <span key={s.zone} className={`ruler-zone zone-${s.zone}`} style={place(s.from, s.to - s.from)} title={s.zone === "nodata" ? t.noUsage : texts.materialCard.zones[s.zone]}>
            {(s.to - s.from) * width >= labelPx(zoneName(s.zone)) && <span className="ruler-zone-name">{zoneName(s.zone)}</span>}
          </span>
        ))}
      </span>
      <span className="ruler-row shares">
        {shares.map((p) => (
          <span key={p.kind} className={`ruler-label ${p.kind}`} style={place(p.at)}>
            {p.text}
          </span>
        ))}
      </span>
      {holds !== null && props.typing && <span className="ruler-held" style={place(placeOn(scale, holds))} title={texts.materialCard.holds(pct(holds))} />}
      {share !== null && <span className="ruler-now" style={place(placeOn(scale, share))} />}
    </span>
  );
}

/** What the card and «Add» both read: the ruler of the bottle in hand, or null when there is none. */
export interface PourReading {
  readonly material: Material | null;
  readonly composition: Composition | null;
  readonly ifra: MaterialIfra | null;
  readonly band: UsageBand | undefined;
  readonly draft: Preview | null;
  readonly productFactor: Ratio | null;
  readonly drop: Drop | null;
  /** Read against the formula with the rest of its plan in it (V3-144), not the bottle as it is. */
  readonly withPlan?: boolean;
}

export function readRuler(r: PourReading): Ruler | null {
  if (!r.material) return null;
  const bounds = boundsOf(r.band, r.ifra, r.productFactor, r.draft?.limit);
  return rulerOf({ material: r.material, composition: r.composition, band: r.band, bounds, draft: r.draft, drop: r.drop });
}

const rangeText = (pour: PointPour) => (pour.kind === "underDrop" ? `${mg(pour.ug)} (${t.underDrop})` : pourText(pour));

/** «Min» and «max» of the bottle in hand, beside «Add» (V3-142). */
export function AddRange(props: PourReading) {
  const ruler = readRuler(props);
  if (!ruler || !props.material || !props.draft) return null;
  const range = rangeOf(ruler, props.composition, props.material, props.draft);
  const max = range.max.kind === "none" ? t.noLimit : range.max.kind === "unknown" ? t.limitUnknown : range.max.kind === "passed" ? t.noRoom : rangeText(range.max);
  return (
    <span className="add-range">
      <span title={t.minHelp}>
        {t.min} <span className="num">{range.min.kind === "unknown" ? t.noMass : rangeText(range.min)}</span>
      </span>
      <span title={props.withPlan ? t.maxHelpPlan : t.maxHelp}>
        {t.max} <span className="num">{max}</span>
      </span>
    </span>
  );
}
