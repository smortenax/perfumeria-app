import { type CSSProperties, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import { formatDecimal } from "../core/display";
import { PALETTE } from "../families/palette";
import { texts } from "../i18n/en";
import type { ShownLine } from "./lines";
import { dropsOf, partsText } from "./parts-text";
import { SHAPE_IDS, type ShapeId } from "./profile";

const t = texts.planner;
const colour = (l: ShownLine) => (l.family ? (PALETTE.get(l.family)?.light ?? "var(--family-none)") : "var(--family-none)");
const hoursOf = (l: ShownLine) => (l.hours ? Number(l.hours.num) / Number(l.hours.den) : null);

/** A line of a plan in drops (bandeja del laboratorio, 2026-11-18), as it was before the plan was weighed in mg. */
export function DropRow(props: { line: ShownLine; onParts: (parts: Ratio, wait: number) => void; onStep: (by: 1 | -1) => void; onShape: (shape: ShapeId | null) => void; onRemove: () => void }) {
  const l = props.line;
  const [typed, setTyped] = useState<string | null>(null);
  const hours = hoursOf(l);
  // Its family's colour, known only when drawn: a CSS variable, its rule in planner.css (R1).
  const dot = { "--dot": colour(l) } as CSSProperties;
  // Whole drops count as you type; leaving the box writes what it says, or puts back what was there.
  const type = (text: string) => {
    setTyped(text);
    const drops = dropsOf(text);
    if (drops !== null) props.onParts(Ratio.of(drops), 800);
  };
  const commit = () => {
    if (typed === null) return;
    const drops = dropsOf(typed);
    if (drops !== null) props.onParts(Ratio.of(drops), 0);
    setTyped(null);
  };
  return (
    <li className="planner-row">
      <span className="planner-dot coloured" style={dot} aria-hidden="true" />
      <span className="planner-name">
        {l.name}
        {l.group && <small className="planner-group">{l.group}</small>}
        <small>
          {l.impact !== null ? t.impact(l.impact) : <span className="planner-unknown">{t.noImpact}</span>} ·{" "}
          {hours !== null ? t.hours(formatDecimal(l.hours!, l.hours!.isInteger() ? 0 : 1)) : <span className="planner-unknown">{t.noHours}</span>} ·{" "}
          <select aria-label={t.shapeOf(l.name)} value={l.picked ?? ""} onChange={(e) => props.onShape(e.target.value === "" ? null : (e.target.value as ShapeId))}>
            <option value="">{l.fallback ? t.byDefault(t.shapes[l.fallback]) : t.noShape}</option>
            {SHAPE_IDS.map((s) => (
              <option key={s} value={s}>
                {t.shapes[s]}
              </option>
            ))}
          </select>
        </small>
      </span>
      <span className="planner-step">
        <button type="button" aria-label={t.less(l.name)} onClick={() => props.onStep(-1)}>
          −
        </button>
        <input
          inputMode="numeric"
          aria-label={t.partsOf(l.name)}
          aria-invalid={typed !== null && dropsOf(typed) === null}
          value={typed ?? partsText(l.parts)}
          onChange={(e) => type(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <button type="button" aria-label={t.more(l.name)} onClick={() => props.onStep(1)}>
          +
        </button>
        <button type="button" className="planner-remove" aria-label={t.remove(l.name)} title={t.remove(l.name)} onClick={props.onRemove}>
          ×
        </button>
      </span>
    </li>
  );
}

