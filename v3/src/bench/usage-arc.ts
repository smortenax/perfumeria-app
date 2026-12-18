import { Ratio } from "../core/arith/ratio";
import type { Composition } from "../core/compose";
import { formatDecimal, formatPercent } from "../core/display";
import type { IfraBase, IfraData, IfraReport } from "../core/ifra";
import type { Formula } from "../core/model/formula";
import type { UsageData } from "../lib/catalog/catalog";
import { texts } from "../i18n/bench";
import { usagePosition } from "./material-card";
import { drawn } from "../format/numbers";
import { bandOf, boundsOf, ifraOfMaterial, productPerAromatic, zoneOf, type MaterialIfra, type Zone, type ZoneBounds } from "./usage-bar";

const t = texts.composition.arc;

/**
 * The usage arc of a line of the composition (V3-134): the zones of the usual-use strip of the
 * material card (V3-133) on an arc of 140°, on the aromatic matter. Unlike the card's strip, which
 * runs from 0,001 % to 100 % for every material, the arc is scaled on each material's own usual use
 * (V3-135), so every arc reads the same way down the list. Pure: the drawing is `UsageArc.tsx`.
 */
export interface ArcSegment {
  readonly zone: Zone | "nodata";
  /** Where it starts and ends along the arc, 0 to 1. */
  readonly from: number;
  readonly to: number;
  /** The SVG path of the stretch, in the arc's own box (`ARC.width` × `ARC.height`). */
  readonly path: string;
}

export interface ArcView {
  /** The zone the material falls in; null when no usual use is known and no limit is reached (§1.2). */
  readonly zone: Zone | null;
  /**
   * True when no usual use is known: the arc is one grey, dotted stretch and its needle neutral,
   * never in colour (§1.2), even when an IFRA limit is known; the limit stays in the words.
   */
  readonly noData: boolean;
  /** The IFRA figures may be optimistic (something could not be checked): the limit is drawn amber and said. */
  readonly partial: boolean;
  readonly segments: readonly ArcSegment[];
  /** Where the material stands along the arc, 0 to 1; null when it carries nothing aromatic. */
  readonly needle: number | null;
  /** The needle as a line in the box, from inside the arc to past it. */
  readonly needleLine: { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number } | null;
  /** The typical use, a thin tick across the arc; null when no source gives one. */
  readonly typical: { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number } | null;
  /** The title and the accessible name: zone, share, band and limit, in words. */
  readonly label: string;
}

/** The arc's box and its geometry: a sweep of 140° centred on the top, about 48 × 28 px. */
export const ARC = { width: 48, height: 28, cx: 24, cy: 25, radius: 19, sweep: 140, stroke: 5 } as const;

/** A coordinate, to the hundredth: enough for a drawing, and stable in a test. */
const coord = (x: number) => Math.round(x * 100) / 100;

/** The point at a place along the arc (0 at the left end, 1 at the right), at a radius. */
export function pointAt(at: number, radius: number = ARC.radius): { x: number; y: number } {
  const angle = ((-ARC.sweep / 2 + ARC.sweep * at) * Math.PI) / 180;
  return { x: coord(ARC.cx + radius * Math.sin(angle)), y: coord(ARC.cy - radius * Math.cos(angle)) };
}

/** The SVG path of the arc between two places: always less than half a turn, so the small arc. */
export function arcPath(from: number, to: number): string {
  const a = pointAt(from);
  const b = pointAt(to);
  return `M ${a.x} ${a.y} A ${ARC.radius} ${ARC.radius} 0 0 1 ${b.x} ${b.y}`;
}

/** A line across the arc at a place, from `inner` to `outer` of the radius. */
function across(at: number, inner: number, outer: number) {
  const a = pointAt(at, ARC.radius - inner);
  const b = pointAt(at, ARC.radius + outer);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}

/** «16×», «1.5×»: how many times the usual maximum, to show. */
const formatDecimalTimes = (x: Ratio) => formatDecimal(x, x.lt(Ratio.of(10)) ? 1 : 0);

const pct = (x: Ratio) => formatPercent(x, x.lt(Ratio.of(1, 100)) ? 3 : 2);

/** The words of the arc: «Usual use · 4.4 % (usual 1 – 8 %)», and the limit when it matters. */
function labelOf(share: Ratio | null, zone: Zone | null, bounds: ZoneBounds, partial: boolean): string {
  const where = share === null ? t.nothing : pct(share);
  const times = share !== null && bounds.max !== null && share.gt(bounds.max) ? t.times(formatDecimalTimes(share.div(bounds.max))) : null;
  const head = `${zone ? t.zones[zone] : t.noUsage} · ${where}`;
  const band = bounds.max === null ? null : bounds.min === null ? t.bandUpTo(pct(bounds.max)) : t.band(pct(bounds.min), pct(bounds.max));
  const limit = !bounds.limitKnown ? t.limitUnknown : bounds.limit === null ? null : t.limit(pct(bounds.limit));
  const basis = bounds.basis === "converted" ? t.converted : bounds.basis === "undeclared" ? t.undeclared : bounds.basis === "unconvertible" ? t.unconvertible : null;
  return [band ? `${head} (${band})` : head, times, limit, partial ? t.partial : null, basis].filter(Boolean).join(" · ");
}

/**
 * The arc of a material from its share of the aromatic matter and the frontiers of its zones
 * (`boundsOf`). `share` is null when the bottle holds no aromatic matter yet. `partial` is the
 * flag of `ifraOfMaterial`: the limit may be optimistic, as the material card says (§1.2).
 * Without a usual use the arc is one dotted stretch, whatever the limit (V3-134): the card's strip
 * keeps its red stretch, the arc does not.
 */
export function arcOf(share: Ratio | null, bounds: ZoneBounds, partial = false): ArcView {
  const zone = share === null ? null : zoneOf(share, bounds);
  const noData = bounds.max === null;
  const scale = noData ? null : scaleOf(bounds);
  // Without a usual use there is no scale of its own: the needle goes on the card's strip, neutral (§1.2).
  const place = (x: Ratio) => (scale ? scale(x) : usagePosition(x));
  const segments = scale ? relativeSegments(bounds, scale) : [{ zone: "nodata" as const, from: 0, to: 1 }];
  const needle = share === null || share.sign() <= 0 ? null : place(share);
  const typicalAt = bounds.typical === null || noData ? null : place(bounds.typical);
  return {
    zone,
    noData,
    partial,
    segments: segments.map((s) => ({ ...s, path: arcPath(s.from, s.to) })),
    needle,
    needleLine: needle === null ? null : across(needle, ARC.stroke + 3, 3),
    typical: typicalAt === null ? null : across(typicalAt, ARC.stroke / 2, ARC.stroke / 2),
    label: labelOf(share, zone, bounds, partial),
  };
}

/** How many decades of the arc each third covers: two below the usual use, one above it. */
const BELOW_DECADES = 2;
const ABOVE_DECADES = 1;

/** The log10 of a ratio of two shares, as a number to draw with. */
const decades = (x: Ratio, of: Ratio) => Math.log10(drawn(x.div(of), 9) || 1e-12);

/**
 * The scale of the arc on a material's usual use (V3-135), the same layout for every material:
 * the left third is below its minimum (two decades down to it), the middle third its usual use
 * (minimum to maximum, on a log scale), the right third above its maximum up to ten times it, and
 * further is held at the end. Without a minimum, or a minimum not below the maximum, a tenth of the
 * maximum marks the middle third's start: the usual use then starts at the left end, as `zoneOf` says.
 */
function scaleOf(bounds: ZoneBounds): (x: Ratio) => number {
  const max = bounds.max as Ratio;
  const min = bounds.min !== null && bounds.min.sign() > 0 && bounds.min.lt(max) ? bounds.min : max.div(Ratio.of(10));
  const band = decades(max, min);
  return (x: Ratio) => {
    if (x.sign() <= 0) return 0;
    if (x.lt(min)) return Math.max(0, 1 / 3 + decades(x, min) / BELOW_DECADES / 3);
    if (!x.gt(max)) return 1 / 3 + decades(x, min) / band / 3;
    return Math.min(1, 2 / 3 + decades(x, max) / ABOVE_DECADES / 3);
  };
}

/**
 * The stretches of the arc on that scale: a trace below the minimum (the usual use, when there is
 * no minimum), the usual use, a heavy accent above the maximum, and past the limit to the end when
 * the limit falls on the arc. A limit below the maximum cuts the stretches before it.
 */
function relativeSegments(bounds: ZoneBounds, scale: (x: Ratio) => number): Array<Omit<ArcSegment, "path">> {
  const limitAt = bounds.limit === null ? 1 : scale(bounds.limit);
  const out: Array<Omit<ArcSegment, "path">> = [];
  const push = (zone: ArcSegment["zone"], from: number, to: number) => {
    const end = Math.min(to, limitAt);
    if (end > from) out.push({ zone, from, to: end });
  };
  const noMin = bounds.min === null || bounds.min.sign() <= 0;
  push(noMin ? "usual" : "trace", 0, 1 / 3);
  push("usual", 1 / 3, 2 / 3);
  push("accent", 2 / 3, 1);
  if (bounds.limit !== null && limitAt < 1) {
    out.push({ zone: "over", from: limitAt, to: 1 });
  }
  // Two stretches of the usual use side by side are one.
  return out.reduce<Array<Omit<ArcSegment, "path">>>((acc, seg) => {
    const last = acc[acc.length - 1];
    if (last && last.zone === seg.zone && last.to === seg.from) acc[acc.length - 1] = { ...last, to: seg.to };
    else acc.push(seg);
    return acc;
  }, []);
}

/**
 * The arc of every aromatic line of the composition, by the key of its material (V3-134). The base
 * is always the aromatic matter, whatever the list shows (a tincture counts its share, V3-129); a
 * solvent has none, and no arc. The IFRA of each material is `ifraOfMaterial`, in the base of the
 * panel (P58), worked out here once per formula and base, never per render.
 */
export function arcsOf(
  formula: Formula,
  data: IfraData,
  composition: Composition,
  report: IfraReport | null,
  usageOf: (key: string) => UsageData | undefined,
  base?: IfraBase,
  upTo?: number,
): ReadonlyMap<string, ArcView> {
  const out = new Map<string, ArcView>();
  const whole = composition.aromaticUg;
  const factor = productPerAromatic(report, whole, base);
  for (const part of composition.aromaticParts) {
    const m = part.material;
    if (m.solvent) continue;
    let ifra: MaterialIfra | null = null;
    if (report) {
      try {
        ifra = ifraOfMaterial(formula, data, composition, report, m, upTo, base);
      } catch {
        ifra = { status: "unknown" }; // what cannot be worked out is never free (§1.2)
      }
    }
    const bounds = boundsOf(bandOf(usageOf(m.key)), ifra, factor);
    // `aromaticParts` already hold the aromatic matter of each (a tincture, its share, V3-129).
    out.set(m.key, arcOf(whole.isZero() ? null : part.massUg.div(whole), bounds, ifra?.status === "ok" && ifra.partial));
  }
  return out;
}
