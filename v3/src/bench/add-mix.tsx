import { Ratio } from "../core/arith/ratio";
import { parsePercent } from "../core/arith/units";
import type { Material } from "../core/model/material";
import type { SecondDiluent } from "../core/model/formula";
import { texts } from "../i18n/bench";
import { diluentMaterial, type DiluentId, type Dilution } from "./prefs";
import type { BottleChoice } from "./bottles";

/** The add bar's mixtures of diluents and its switch, apart from the bar so it stays under its size (R7). */

const t = texts.addBar;

export const samePercent = (a: string, b: string) => a.replace(",", ".") === b.replace(",", ".");

/**
 * A mixture of two diluents in the bar, while its switch is on (2026-10-08), as its cells say it:
 * the material's %, beside it the % of the first diluent (the upper one), and the second diluent,
 * which takes the rest.
 */
export interface Mix {
  readonly percent: string;
  readonly firstPercent: string;
  readonly first: DiluentId;
  readonly second: DiluentId;
}

export const mixFrom = (d: Dilution): Mix | null =>
  d.mix ? { percent: d.percent, firstPercent: d.mix.percent, first: d.diluent, second: d.mix.diluent } : null;

export const mixDilution = (m: Mix): Dilution => ({ percent: m.percent, diluent: m.first, mix: { percent: m.firstPercent, diluent: m.second } });

/** A diluent added to a mixture beyond the two (V3-67): its diluent and its % of what is poured. */
export interface Extra {
  readonly id: DiluentId;
  readonly percent: string;
}

/**
 * The mixture read as `add` reads it: the fraction of pure matter and the diluents; or what is wrong,
 * and in which cell. The extra diluents (V3-67) carry their %, as the upper one; the lower one takes the rest.
 */
export function readMix(
  m: Mix,
  extras: readonly Extra[] = [],
): { fraction: Ratio; diluent: Material; secondDiluent: SecondDiluent; moreDiluents?: SecondDiluent[] } | { error: string; at?: 0 | 1 } {
  const first = diluentMaterial(m.first);
  const second = diluentMaterial(m.second);
  if (!first || !second || first.key === second.key) return { error: t.badDiluent };
  const more: SecondDiluent[] = [];
  for (const x of extras) {
    const material = diluentMaterial(x.id);
    if (!material || [first.key, second.key, ...more.map((d) => d.material.key)].includes(material.key)) {
      return { error: t.badDiluent };
    }
    try {
      const share = parsePercent(x.percent);
      if (share.eq(Ratio.ONE)) throw new RangeError();
      more.push({ material, fraction: share });
    } catch {
      return { error: t.badMixPercent(material.name) };
    }
  }
  let fraction: Ratio;
  try {
    fraction = parsePercent(m.percent);
  } catch {
    return { error: t.badPercent, at: 0 };
  }
  if (fraction.eq(Ratio.ONE)) return { error: t.mixPure, at: 0 };
  let share: Ratio;
  try {
    share = parsePercent(m.firstPercent);
  } catch {
    return { error: t.badMixPercent(first.name), at: 1 };
  }
  const rest = Ratio.ONE.sub(fraction).sub(share).sub(Ratio.sum(more.map((d) => d.fraction)));
  if (rest.sign() <= 0) {
    return { error: t.noRest(second.name), at: 1 };
  }
  return { fraction, diluent: first, secondDiluent: { material: second, fraction: rest }, ...(more.length ? { moreDiluents: more } : {}) };
}

/** What is left for the lower diluent, while every % can be read; null while not. */
export function restOf(m: Mix, extras: readonly Extra[] = []): Ratio | null {
  try {
    return Ratio.ONE.sub(parsePercent(m.percent))
      .sub(parsePercent(m.firstPercent))
      .sub(Ratio.sum(extras.map((x) => parsePercent(x.percent))));
  } catch {
    return null;
  }
}

/** Whether a pour is exactly one of your bottles (V3-67): then it says it came from it. */
export function isBottle(b: BottleChoice, fraction: Ratio, diluents: readonly { key: string; share: Ratio }[]): boolean {
  if (!b.fraction.eq(fraction) || b.diluents.length !== diluents.length) return false;
  return b.diluents.every((d) => {
    const key = diluentMaterial(d.id)?.key;
    return diluents.some((x) => x.key === key && x.share.eq(d.share));
  });
}

/** The × that lets go of the material or takes a diluent away. */
export const Cross = (props: { size: number; stroke: number }) => (
  <svg width={props.size} height={props.size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth={props.stroke} strokeLinecap="round" aria-hidden="true">
    <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" />
  </svg>
);

export function Switch(props: { checked: boolean; label: string; title?: string; className?: string; onChange: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      tabIndex={-1}
      className={props.className ? `switch ${props.className}` : "switch"}
      title={props.title}
      onClick={() => props.onChange(!props.checked)}
    >
      <span className={props.checked ? "track on" : "track"}>
        <span className="knob" />
      </span>
      {props.label}
    </button>
  );
}
