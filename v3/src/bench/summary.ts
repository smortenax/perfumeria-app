import { Ratio } from "../core/arith/ratio";
import type { Part } from "../core/compose";
import type { Family } from "../db/catalog";
import type { BlotterHours } from "./blotter-hours";
import { evaporation, ONE_DAY, type BlotterMaterial } from "./evaporation";
import { byNote } from "./notes";

/**
 * The formula in a few lines, with what they rest on (F6, V3-89, V3-151): computed from its own data, not
 * written by a model. Every share is of the aromatic matter (the diluents are no family and no note).
 * What a material does not say is counted apart and named, never given to another family or note. It
 * says how much of the aromatic matter has the data and how much of it is disputed, not a «confidence»:
 * having the data does not make it right.
 */

export type Lack = "family" | "note" | "hours";
export type Lead = "top" | "heart" | "base";

export interface FormulaSummary {
  /** The known families, the largest first: at most three. */
  readonly families: readonly { readonly family: Family; readonly share: Ratio }[];
  /** How many known families there are in all, for «and N more». */
  readonly familyCount: number;
  /** Top, heart and base, each over the aromatic matter; the rest is `noNote`. */
  readonly notes: { readonly top: Ratio; readonly heart: Ratio; readonly base: Ratio };
  /** The note that weighs most, when one does more than the others and its data covers half or more. */
  readonly lead: Lead | null;
  /** What a day on a blotter does, by the slider's states: the first to go first, the heaviest first. */
  readonly afterADay: { readonly gone: readonly string[]; readonly fading: readonly string[] };
  /** Share of the aromatic matter whose family, note and hours are known, and whose hours are disputed. */
  readonly coverage: { readonly family: Ratio; readonly note: Ratio; readonly hours: Ratio; readonly hoursDisputed: Ratio };
  /** The materials that lack any of them, the heaviest first. */
  readonly missing: readonly { readonly key: string; readonly name: string; readonly share: Ratio; readonly lacks: readonly Lack[] }[];
}

const HALF = Ratio.of(1, 2);

/** null when there is nothing aromatic in the formula: then there is nothing to sum up. */
export function formulaSummary(parts: readonly Part[], familyOf: (key: string) => Family | null, tierOf: (key: string) => string | null | undefined, hoursOf: (key: string) => BlotterHours | null): FormulaSummary | null {
  const aromatic = parts.filter((p) => !p.material.solvent);
  const total = Ratio.sum(aromatic.map((p) => p.massUg));
  if (total.isZero()) return null;

  const byFamily = new Map<Family, Ratio>();
  let familyKnown = Ratio.ZERO;
  for (const p of aromatic) {
    const family = familyOf(p.material.key);
    if (!family) continue;
    byFamily.set(family, (byFamily.get(family) ?? Ratio.ZERO).add(p.massUg));
    familyKnown = familyKnown.add(p.massUg);
  }
  const families = [...byFamily.entries()]
    .map(([family, mass]) => ({ family, share: mass.div(total) }))
    .sort((a, b) => b.share.cmp(a.share) || a.family.localeCompare(b.family));

  const groups = byNote(aromatic, tierOf, total);
  const shareOf = (note: string) => groups.find((g) => g.note === note)?.share ?? Ratio.ZERO;
  const notes = { top: shareOf("top"), heart: shareOf("heart"), base: shareOf("base") };
  const noteKnown = notes.top.add(notes.heart).add(notes.base);
  const unknownNote = new Set(groups.find((g) => g.note === "unknown")?.parts.map((p) => p.material.key) ?? []);

  // One note leads only when it weighs more than each of the others, and the notes are known for at
  // least half the matter: a lead read on a quarter of the formula would say more than the data does.
  const ranked = (["top", "heart", "base"] as const).map((n) => [n, notes[n]] as const).sort((a, b) => b[1].cmp(a[1]));
  const lead = noteKnown.cmp(HALF) >= 0 && ranked[0][1].cmp(ranked[1][1]) > 0 ? ranked[0][0] : null;

  // One line per material: the same one poured twice is counted once.
  const missingBy = new Map<string, { key: string; name: string; mass: Ratio; lacks: Lack[] }>();
  for (const p of aromatic) {
    const lacks: Lack[] = [];
    if (!familyOf(p.material.key)) lacks.push("family");
    if (unknownNote.has(p.material.key)) lacks.push("note");
    if (!hoursOf(p.material.key)) lacks.push("hours");
    if (lacks.length === 0) continue;
    const was = missingBy.get(p.material.key);
    missingBy.set(p.material.key, { key: p.material.key, name: p.material.name, mass: (was?.mass ?? Ratio.ZERO).add(p.massUg), lacks });
  }
  const missing = [...missingBy.values()]
    .map((m) => ({ key: m.key, name: m.name, share: m.mass.div(total), lacks: m.lacks }))
    .sort((a, b) => b.share.cmp(a.share) || a.name.localeCompare(b.name, "es"));

  const day = evaporation(aromatic, ONE_DAY, hoursOf, familyOf) ?? [];
  const namesIn = (state: string) => [...new Set((day.find((g) => g.state === state)?.materials ?? []).map((m) => m.name))];
  const shareWith = (has: (m: BlotterMaterial) => boolean) => Ratio.sum(day.flatMap((g) => g.materials.filter(has)).map((m) => m.share));
  const coverage = {
    family: familyKnown.div(total),
    note: noteKnown,
    hours: shareWith((m) => m.known !== null),
    hoursDisputed: shareWith((m) => m.known?.disputed === true),
  };
  return { families: families.slice(0, 3), familyCount: families.length, notes, lead, afterADay: { gone: namesIn("gone"), fading: namesIn("fading") }, coverage, missing };
}
