import { ARC, type ArcView } from "./usage-arc";

/**
 * The usage arc of a line of the composition (V3-134): the zones of the usual-use strip (V3-133)
 * on an arc of 140°, a needle where the material stands and a thin tick at the typical use. The
 * colours are the strip's, from the tokens, in `composition-plan.css`. Without a usual use the arc
 * is grey and dotted, never in colour (§1.2). Without an arc (a solvent), an empty slot.
 */
export function UsageArc(props: { arc: ArcView | undefined }) {
  const { arc } = props;
  if (!arc) {
    return <span className="usage-arc empty" aria-hidden="true" />;
  }
  return (
    <span className={`usage-arc${arc.noData ? " nodata" : ""}${arc.zone ? ` at-${arc.zone}` : ""}`} role="img" aria-label={arc.label} title={arc.label}>
      <svg viewBox={`0 0 ${ARC.width} ${ARC.height}`} width={ARC.width} height={ARC.height} aria-hidden="true">
        {arc.segments.map((s) => (
          <path key={s.zone} className={`arc-seg zone-${s.zone}`} d={s.path} fill="none" strokeWidth={ARC.stroke} />
        ))}
        {arc.typical && <line className="arc-typical" {...arc.typical} />}
        {arc.needleLine && <line className="arc-needle" {...arc.needleLine} strokeLinecap="round" />}
      </svg>
    </span>
  );
}
