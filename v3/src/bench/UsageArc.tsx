import { ARC, pointAt, type ArcView } from "./usage-arc";

/** Where the amber dot of a partial reading sits: just past the right end of the arc. */
const PARTIAL_DOT = pointAt(1.06, ARC.radius);

/**
 * The usage arc of a line of the composition (V3-134): the zones of the usual-use strip (V3-133)
 * on an arc of 140°, a needle where the material stands and a thin tick at the typical use. The
 * colours are the strip's, from the tokens, in `composition-plan.css`. Without a usual use the arc
 * is grey and dotted with a neutral needle, never in colour (§1.2). A limit that may be optimistic
 * is drawn amber until it is reached, and a small amber dot closes the arc. Without an arc (a
 * solvent), an empty slot.
 */
export function UsageArc(props: { arc: ArcView | undefined }) {
  const { arc } = props;
  if (!arc) {
    return <span className="usage-arc empty" aria-hidden="true" />;
  }
  return (
    <span className={`usage-arc${arc.noData ? " nodata" : arc.zone ? ` at-${arc.zone}` : ""}${arc.partial ? " partial" : ""}`} role="img" aria-label={arc.label} title={arc.label}>
      <svg viewBox={`0 0 ${ARC.width} ${ARC.height}`} width={ARC.width} height={ARC.height} aria-hidden="true">
        {arc.segments.map((s) => (
          <path key={s.zone} className={`arc-seg zone-${s.zone}`} d={s.path} fill="none" strokeWidth={ARC.stroke} />
        ))}
        {arc.typical && <line className="arc-typical" {...arc.typical} />}
        {arc.needleLine && <line className="arc-needle" {...arc.needleLine} strokeLinecap="round" />}
        {arc.partial && <circle className="arc-partial" cx={PARTIAL_DOT.x} cy={PARTIAL_DOT.y} r={2} />}
      </svg>
    </span>
  );
}
