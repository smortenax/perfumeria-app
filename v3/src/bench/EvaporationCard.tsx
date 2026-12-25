import { useId, useState, type CSSProperties } from "react";
import type { Ratio } from "../core/arith/ratio";
import { formatDecimal } from "../core/display";
import { PALETTE } from "../families/palette";
import { drawn } from "../format/numbers";
import { STOPS, type BlotterGroup, type BlotterMaterial } from "./evaporation";
import { wholeShareText } from "./format";
import { texts } from "../i18n/bench";
import "./evaporation.css";

const t = texts.evaporation;
/** A value known only as it runs, for the CSS to use (R1: a variable, never a design value). */
const cssVar = (name: `--${string}`, value: string | number | undefined) => ({ [name]: value }) as CSSProperties;
/** The materials named in each state; the rest, counted. */
const NAMED = 6;

function Name({ material: m, minimum }: { material: BlotterMaterial; minimum: boolean }) {
  const colour = m.family ? PALETTE.get(m.family)?.light : undefined;
  return (
    <li>
      <i className="blotter-dot" style={cssVar("--dot", colour)} aria-hidden="true" />
      {m.name}
      {minimum && m.known && ` ${t.atLeast(formatDecimal(m.known.hours, m.known.hours.isInteger() ? 0 : 1))}`}
    </li>
  );
}

/**
 * The evaporation slider (F5, V3-90), in the bench's side: from just applied to two weeks, which
 * materials are still on the blotter, fading, not known, probably gone or without hours (V3-151).
 * Moving it changes nothing of the formula. An orientation, said under it.
 */
export function EvaporationCard(props: { at: (hours: Ratio) => BlotterGroup[] | null }) {
  const [stop, setStop] = useState(0);
  const id = useId();
  const groups = props.at(STOPS[stop]);
  if (!groups) {
    return (
      <section className="card evaporation-card" aria-label={t.title}>
        <span className="chart-title">{t.title}</span>
        <p className="muted small">{t.empty}</p>
      </section>
    );
  }
  return (
    <section className="card evaporation-card" aria-label={t.title}>
      <span className="chart-title">{t.title}</span>
      <label className="evaporation-slider" htmlFor={id}>
        <span className="muted small">{t.slider}</span>
        <input id={id} type="range" min={0} max={STOPS.length - 1} step={1} value={stop} aria-valuetext={t.stops[stop]} onChange={(ev) => setStop(Number(ev.target.value))} />
      </label>
      <span className="evaporation-scale" aria-hidden="true">
        <span>{t.stops[0]}</span>
        <strong>{t.stops[stop]}</strong>
        <span>{t.stops[STOPS.length - 1]}</span>
      </span>
      <div className="blotter-bar" aria-hidden="true">
        {groups.map((g) => (
          <i key={g.state} className={`blotter-${g.state}`} style={cssVar("--share", drawn(g.share, 6))} />
        ))}
      </div>
      <div aria-live="polite" className="evaporation-now">
        {groups.map((g) => (
          <div key={g.state} className="blotter-group">
            <i className={`blotter-swatch blotter-${g.state}`} aria-hidden="true" />
            <div>
              <strong>{t.group(t.states[g.state], wholeShareText(g.share))}</strong>
              <ul>
                {g.materials.slice(0, NAMED).map((m) => (
                  <Name key={m.key} material={m} minimum={g.state === "unsure"} />
                ))}
                {g.materials.length > NAMED && <li>{t.andMore(g.materials.length - NAMED)}</li>}
              </ul>
            </div>
          </div>
        ))}
      </div>
      <p className="muted small">{t.orientation}</p>
    </section>
  );
}
