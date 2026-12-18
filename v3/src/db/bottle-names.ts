import { Ratio } from "../core/arith/ratio";
import type { Dilution } from "./catalog";
import { dateTime, decimal } from "../format/numbers";

/** How a bottle and its diluents read, wherever one is picked: Dilutions, the bench, the planner. */

/**
 * The strength a bottle is known by (the user, 2026-10-30: «se registrará lo que ponga el usuario»):
 * the percentage you gave it when you made it («at 2.5 %») if it is close to what was weighed; if
 * not, or if you gave none, what was weighed rounded to the nearest whole number («9.94 %» → «10 %»).
 * Below half a percent, to its first figure («0.098 %» → «0.1 %»): never zero (§1.2). The exact
 * figure stays in the bottle and in every calculation; this is only how it reads.
 */
export function nominalPercent(fraction: Ratio, label: string | null): string {
  const real = Number(decimal(fraction.mul(Ratio.of(100)), 6));
  const given = label?.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1];
  const typed = given === undefined ? NaN : Number(given.replace(",", "."));
  const close = real >= 1 ? Math.max(0.5, real * 0.1) : real * 0.2;
  if (typed > 0 && Math.abs(typed - real) <= close) return `${typed} %`;
  if (real >= 0.5) return `${Math.round(real)} %`;
  return `${Number(real.toPrecision(1))} %`;
}

/**
 * A diluent by its short name: its name without what goes in brackets («DPG (dipropylene glycol)» → «DPG»). Not its abbreviation:
 * yours carry the glossary's icon codes («Dipr», «IsM»), which no perfumer says, and the common ones none (F-07, picked 2026-11-02).
 */
export function shortName(m: { readonly name: string; readonly abbreviation: string | null } | undefined): string {
  if (!m) return "—";
  return m.name.replace(/\s*\([^)]*\)\s*$/, "") || m.name;
}

/**
 * A bottle to weigh from, as the pickers list it (the user, 2026-12-03: «el puro · 10 % DPG, 10-oct»): its
 * strength, its diluents and the day it was made, so two bottles of one % are told apart.
 */
export function bottleChoice(d: Dilution, diluent: (id: string) => string): string {
  const day = d.madeOn ? new Date(`${d.madeOn}T12:00:00`) : null;
  const made = day && !Number.isNaN(day.getTime()) ? dateTime(day, { day: "numeric", month: "short", year: "2-digit" }) : null;
  return [`${nominalPercent(d.fraction, d.label)} ${d.diluents.map((x) => diluent(x.diluentId)).join(" + ")}`, made].filter((x) => x).join(" · ");
}
