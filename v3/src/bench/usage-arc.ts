import { Ratio } from "../core/arith/ratio";
import type { Composition } from "../core/compose";
import { formatPercent } from "../core/display";
import type { IfraBase, IfraData, IfraReport } from "../core/ifra";
import type { Formula } from "../core/model/formula";
import type { UsageData } from "../lib/catalog/catalog";
import { texts } from "../i18n/bench";
import { usagePosition } from "./material-card";
import { segmentsOf } from "./MaterialCard";
import { bandOf, boundsOf, ifraOfMaterial, productPerAromatic, zoneOf, type MaterialIfra, type Zone, type ZoneBounds } from "./usage-bar";

const t = texts.composition.arc;

/**
 * The usage arc of a line of the composition (V3-134): the strip of the usual use of the material
 * card (V3-133) bent into an arc of 140°, with the same zones, the same log scale and the same
 * frontiers (`segmentsOf`), on the aromatic matter. Pure: the drawing is `UsageArc.tsx`.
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

const pct = (x: Ratio) => formatPercent(x, x.lt(Ratio.of(1, 100)) ? 3 : 2);

/** The words of the arc: «Usual use · 4.4 % (usual 1 – 8 %)», and the limit when it matters. */
function labelOf(share: Ratio | null, zone: Zone | null, bounds: ZoneBounds, partial: boolean): string {
  const where = share === null ? t.nothing : pct(share);
  const head = `${zone ? t.zones[zone] : t.noUsage} · ${where}`;
  const band = bounds.max === null ? null : bounds.min === null ? t.bandUpTo(pct(bounds.max)) : t.band(pct(bounds.min), pct(bounds.max));
  const limit = !bounds.limitKnown ? t.limitUnknown : bounds.limit === null ? null : t.limit(pct(bounds.limit));
  const basis = bounds.basis === "converted" ? t.converted : bounds.basis === "undeclared" ? t.undeclared : bounds.basis === "unconvertible" ? t.unconvertible : null;
  return [band ? `${head} (${band})` : head, limit, partial ? t.partial : null, basis].filter(Boolean).join(" · ");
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
  const segments = noData ? [{ zone: "nodata" as const, from: 0, to: 1 }] : segmentsOf(bounds);
  const needle = share === null || share.sign() <= 0 ? null : usagePosition(share);
  const typicalAt = bounds.typical === null ? null : usagePosition(bounds.typical);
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
