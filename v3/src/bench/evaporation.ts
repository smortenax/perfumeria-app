import { Ratio } from "../core/arith/ratio";
import type { Part } from "../core/compose";
import type { Family } from "../db/catalog";
import type { BlotterHours } from "./blotter-hours";

/**
 * What is left on the blotter as the hours pass (F5, V3-90), by states (V3-151): the hours are a
 * material's alone and neat, and the sources miss by about double or half, so nothing leaves at its
 * hour: it fades around it. An orientation, never a measure. What has no hours is said apart: never
 * taken as gone, never as still there.
 */

/** The slider's stops, in hours: up to two weeks, as the TGSC scale tells nothing apart past 400 h. */
export const STOPS: readonly Ratio[] = [0, 1, 4, 12, 24, 72, 168, 336].map((h) => Ratio.of(h));
export const ONE_DAY = Ratio.of(24);
const DOUBLE = Ratio.of(2);

/** In the order the card tells them. */
export const STATES = ["there", "fading", "unsure", "gone", "none"] as const;
export type BlotterState = (typeof STATES)[number];

/**
 * There until half its hours, fading until double, then probably gone. With a minimum, there until it
 * and not known after: it is never said to be gone.
 */
export function stateAt(known: BlotterHours | null, at: Ratio): BlotterState {
  if (!known) return "none";
  if (known.atLeast) return at.lt(known.hours) ? "there" : "unsure";
  if (at.mul(DOUBLE).lt(known.hours)) return "there";
  return at.lt(known.hours.mul(DOUBLE)) ? "fading" : "gone";
}

export interface BlotterMaterial {
  readonly key: string;
  readonly name: string;
  readonly family: Family | null;
  /** Of the aromatic matter as poured. */
  readonly share: Ratio;
  readonly known: BlotterHours | null;
}

export interface BlotterGroup {
  readonly state: BlotterState;
  readonly share: Ratio;
  /** The heaviest first; the gone, the first to go first. */
  readonly materials: readonly BlotterMaterial[];
}

/** The states that hold something, in their order; null when there is nothing aromatic to evaporate. */
export function evaporation(parts: readonly Part[], at: Ratio, hoursOf: (key: string) => BlotterHours | null, familyOf: (key: string) => Family | null): BlotterGroup[] | null {
  const aromatic = parts.filter((p) => !p.material.solvent);
  const total = Ratio.sum(aromatic.map((p) => p.massUg));
  if (total.isZero()) return null;
  const all = aromatic.map(({ material: { key, name }, massUg }) => ({ key, name, family: familyOf(key), share: massUg.div(total), known: hoursOf(key) }));
  const heaviest = (a: BlotterMaterial, b: BlotterMaterial) => b.share.cmp(a.share) || a.name.localeCompare(b.name, "es");
  const first = (a: BlotterMaterial, b: BlotterMaterial) => (a.known && b.known ? a.known.hours.cmp(b.known.hours) : 0) || heaviest(a, b);
  return STATES.map((state) => {
    const materials = all.filter((m) => stateAt(m.known, at) === state).sort(state === "gone" ? first : heaviest);
    return { state, share: Ratio.sum(materials.map((m) => m.share)), materials };
  }).filter((g) => g.materials.length > 0);
}
