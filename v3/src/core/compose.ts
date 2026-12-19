import { Ratio } from "./arith/ratio";
import type { Change, Formula, SecondDiluent } from "./model/formula";
import { aromaticPerUnit, type Material } from "./model/material";
import { makeVector, type Vector } from "./model/vector";

/** A line of the formula as it stands after replaying the history. */
export interface Line {
  /** The ID of the change that poured it. */
  readonly id: string;
  readonly material: Material;
  /** Exact: whole micrograms when weighed, a fraction after reweighing. */
  readonly massUg: Ratio;
  /** Final fraction of pure matter in what was poured. */
  readonly fraction: Ratio;
  readonly diluent: Material | null;
  /** With a mixture of two diluents, the second one and its share of what was poured. */
  readonly secondDiluent?: SecondDiluent;
  /** The third diluent and on (V3-67), each with its share of what was poured. */
  readonly moreDiluents?: readonly SecondDiluent[];
}

/** How much of one substance is in the bottle. */
export interface Part {
  readonly material: Material;
  readonly massUg: Ratio;
}

export interface Composition {
  /** The current lines, in the order they were poured. */
  readonly lines: readonly Line[];
  /** What is in the bottle, one entry per substance, largest first; solvents included. */
  readonly parts: readonly Part[];
  /** Everything in the bottle. */
  readonly totalUg: Ratio;
  /**
   * The aromatic matter: pure matter that is not a solvent, and of a material that is not all aromatic
   * matter (a tincture, V3-129), its share of it.
   */
  readonly aromaticUg: Ratio;
  /** Where the aromatic matter can fall, when a share in it is an estimate; both equal `aromaticUg` otherwise. */
  readonly aromaticRangeUg: { readonly low: Ratio; readonly high: Ratio };
  /** The aromatic matter one entry per substance, largest first: the view of the smell. No solvents. */
  readonly aromaticParts: readonly Part[];
}

/** The aromatic matter a part brings (V3-129): the whole of it, a share of a tincture, nothing of a diluent. */
export function aromaticOf(part: Part, at: "typical" | "low" | "high" = "typical"): Ratio {
  return part.massUg.mul(aromaticPerUnit(part.material, at));
}

/**
 * What the corrections of a history say about each pour, up to a frame: the mass it is now taken
 * to have been poured with (the last «set-mass» to it), and whether it was taken away.
 *
 * A correction amends its pour, where it was poured (the user, 2026-12-14: «lo que se debería hacer
 * sería editar la entrada en la que se puso el material»): a figure dictated as 3048 g instead of
 * 3.048 mg was never in the bottle, so a reweighing made after it must not have counted it. Until
 * then a correction was applied at the end, after any reweighing, which had already scaled
 * everything against the wrong total.
 */
export interface Correction {
  /**
   * The mass it is now taken to have been poured with, when a «set-mass» changed it. Of a reweighing
   * (2026-12-19), what it found was left: gross less tare, as corrected.
   */
  readonly massUg?: bigint;
  /** Taken away: it stays in the history, struck through, and counts for nothing. */
  readonly removed: boolean;
}

/** What a step needs to be told apart from the others: its id, its kind and what it points at. */
export interface StepRef {
  readonly id: string;
  readonly kind: string;
  readonly target?: string | null;
}

/**
 * The steps struck through by a «remove» (2026-12-19). The user: «el botón de echar para atrás puede
 * echar para atrás cualquier paso». A «remove» strikes any earlier step: a pour, a reweighing (or a
 * «Remove weight»), a note, a correction or another «remove», which then counts for nothing and gives
 * back what it took. A step always points back, so reading from the end says which removes stand.
 */
export function struckOf(changes: readonly StepRef[], upTo = changes.length): Set<string> {
  const struck = new Set<string>();
  for (let i = Math.min(upTo, changes.length) - 1; i >= 0; i--) {
    const c = changes[i];
    if (c.kind === "remove" && c.target && !struck.has(c.id)) struck.add(c.target);
  }
  return struck;
}

export function correctionsOf(changes: readonly Change[], upTo = changes.length, strict = false): Map<string, Correction> {
  const history = changes.slice(0, upTo);
  const kinds = new Map(history.map((c) => [c.id, c.kind]));
  const struck = struckOf(history);
  const out = new Map<string, Correction>();
  for (const id of struck) if (kinds.get(id) !== undefined) out.set(id, { removed: true });
  for (const change of history) {
    if (change.kind !== "set-mass" && change.kind !== "remove") continue;
    const target = kinds.get(change.target);
    const fits = change.kind === "remove" ? target !== undefined : target === "add" || target === "reweigh";
    if (!fits) {
      // The bench and the history draw what they can; only replaying (strict) says the history is broken.
      if (!strict) continue;
      throw new Error(`Change ${change.id} points at a step that does not exist: ${change.target}`);
    }
    if (change.kind === "remove" || struck.has(change.id)) continue;
    if (change.massUg <= 0n) {
      if (!strict) continue;
      throw new RangeError(`Change ${change.id}: a mass must be greater than zero`);
    }
    out.set(change.target, { ...(out.get(change.target) ?? { removed: false }), massUg: change.massUg });
  }
  return out;
}

/**
 * Replays the history up to a frame (all of it by default) and returns the
 * lines as they stand. There is a single source of truth: the history (§3.4).
 *
 * The corrections recorded up to that frame amend their pours (`correctionsOf`): a pour enters with
 * its corrected mass, or not at all when it was taken away, and the reweighings after it scale
 * what was really there. The corrections stay in the history as frames that change nothing more.
 */
export function replay(formula: Formula, upTo = formula.history.length): Line[] {
  const corrections = correctionsOf(formula.history, upTo, true);
  const lines = new Map<string, Line>();
  for (const change of formula.history.slice(0, upTo)) {
    switch (change.kind) {
      case "add": {
        checkAdd(change.material, change.fraction, change.diluent, change.massUg, change.secondDiluent, change.moreDiluents);
        const correction = corrections.get(change.id);
        if (correction?.removed) break;
        lines.set(change.id, {
          id: change.id,
          material: change.material,
          massUg: Ratio.of(correction?.massUg ?? change.massUg),
          ...pouredAsHad(change),
        });
        break;
      }
      case "set-mass":
      case "remove":
        // Already applied to their pour, above.
        break;
      case "reweigh": {
        // Struck through (2026-12-19): it was never weighed.
        const correction = corrections.get(change.id);
        if (correction?.removed) break;
        // The tare it was weighed with, not today's: a variation in a new vial keeps
        // the reweighings of the old one right (§3.2). Corrected, what it is now said was left.
        const remaining = Ratio.of(correction?.massUg ?? change.grossUg - change.tareUg);
        if (remaining.sign() <= 0) {
          throw new RangeError(`Change ${change.id}: the gross weight is not above the tare`);
        }
        const current = Ratio.sum([...lines.values()].map((line) => line.massUg));
        // Every pour before it was taken away afterwards: there is nothing it could have weighed.
        if (current.isZero()) break;
        // Everything is scaled alike: true for what leaves the vial by use, not for
        // what evaporates, which takes the alcohol and the top notes first (§3.5).
        const factor = remaining.div(current);
        for (const line of [...lines.values()]) {
          lines.set(line.id, { ...line, massUg: line.massUg.mul(factor) });
        }
        break;
      }
      case "note":
        break;
    }
  }
  return [...lines.values()];
}

/**
 * What a pour carried (V3-129): as it was recorded or, when it was recorded neat (100 %, no diluent) and
 * the material only exists diluted (its factory bottle), as poured from that bottle. The user, 2026-12-15:
 * «Las que tenga en mi stock se tienen que ponderar todas … la del cacao es porque es una dilución en realidad».
 */
function pouredAsHad(change: Extract<Change, { kind: "add" }>): Pick<Line, "fraction" | "diluent" | "secondDiluent" | "moreDiluents"> {
  const asHad = change.material.asHad;
  const others = asHad ? Ratio.sum([asHad.fraction, ...asHad.diluents.slice(1).map((d) => d.fraction)]) : Ratio.ONE;
  if (asHad && change.fraction.eq(Ratio.ONE) && !change.diluent && asHad.diluents.length > 0 && asHad.fraction.sign() > 0 && others.lt(Ratio.ONE)) {
    const [first, second, ...more] = asHad.diluents;
    return {
      fraction: asHad.fraction,
      diluent: first.material,
      ...(second ? { secondDiluent: second } : {}),
      ...(more.length ? { moreDiluents: more } : {}),
    };
  }
  return {
    fraction: change.fraction,
    diluent: change.diluent,
    ...(change.secondDiluent ? { secondDiluent: change.secondDiluent } : {}),
    ...(change.moreDiluents?.length ? { moreDiluents: change.moreDiluents } : {}),
  };
}

/** Splits one line into the substances it brings: pure matter and diluent (or the two of a mixture). */
export function breakdown(line: Line): Part[] {
  const pure = line.massUg.mul(line.fraction);
  const parts: Part[] = [];
  if (line.material.kind === "formula") {
    const vector = line.material.vector;
    if (!vector) {
      throw new Error(`"${line.material.name}" is a formula without its vector`);
    }
    for (const component of vector.components) {
      parts.push({ material: component.material, massUg: pure.mul(component.proportion) });
    }
  } else {
    parts.push({ material: line.material, massUg: pure });
  }
  const diluted = line.massUg.sub(pure);
  if (!diluted.isZero()) {
    // checkAdd guarantees a diluent whenever the fraction is below 1, and a share of it beside a second one.
    // The second diluent and the ones after it carry their shares; the first takes what is left.
    const others = [...(line.secondDiluent ? [line.secondDiluent] : []), ...(line.moreDiluents ?? [])];
    const shares = others.map((d) => ({ material: d.material, massUg: line.massUg.mul(d.fraction) }));
    parts.push({ material: line.diluent as Material, massUg: diluted.sub(Ratio.sum(shares.map((s) => s.massUg))) });
    parts.push(...shares);
  }
  return parts;
}

/** The composition at a frame of the history (all of it by default). */
export function compose(formula: Formula, upTo?: number): Composition {
  const lines = replay(formula, upTo);
  const byKey = new Map<string, Part>();
  for (const part of lines.flatMap(breakdown)) {
    const previous = byKey.get(part.material.key);
    byKey.set(part.material.key, previous ? { ...previous, massUg: previous.massUg.add(part.massUg) } : part);
  }
  const parts = [...byKey.values()].sort((a, b) => b.massUg.cmp(a.massUg));
  const totalUg = Ratio.sum(lines.map((line) => line.massUg));
  const aromaticParts = parts
    .filter((p) => !p.material.solvent)
    .map((p) => ({ material: p.material, massUg: aromaticOf(p) }))
    .sort((a, b) => b.massUg.cmp(a.massUg));
  const aromaticUg = Ratio.sum(aromaticParts.map((p) => p.massUg));
  const at = (end: "low" | "high") => Ratio.sum(parts.map((p) => aromaticOf(p, end)));
  return { lines, parts, totalUg, aromaticUg, aromaticRangeUg: { low: at("low"), high: at("high") }, aromaticParts };
}

/** Freezes the current composition as a material (§2.4, §3.6): exact, flat, diluents included. */
export function vectorOf(formula: Formula): Vector {
  const { parts } = compose(formula);
  return makeVector(parts.map((part) => ({ material: part.material, amount: part.massUg })));
}

function checkAdd(material: Material, fraction: Ratio, diluent: Material | null, massUg: bigint, second?: SecondDiluent, more?: readonly SecondDiluent[]): void {
  if (massUg <= 0n) {
    throw new RangeError(`"${material.name}": a mass must be greater than zero`);
  }
  if (fraction.sign() <= 0 || fraction.gt(Ratio.ONE)) {
    throw new RangeError(`"${material.name}": the fraction of pure matter must be above 0 and at most 1`);
  }
  if (fraction.lt(Ratio.ONE) && !diluent) {
    // An unknown diluent cannot silently vanish (§1.2): the add bar always carries one.
    throw new Error(`"${material.name}" is diluted but has no diluent`);
  }
  if (second) {
    if (!diluent || !fraction.lt(Ratio.ONE)) {
      throw new Error(`"${material.name}": a second diluent needs a first one`);
    }
    if (second.material.key === diluent.key) {
      throw new Error(`"${material.name}": the two diluents of a mixture are the same`);
    }
    if (second.fraction.sign() <= 0 || !fraction.add(second.fraction).lt(Ratio.ONE)) {
      // Each of the two must be there: a mixture where one gets nothing is a pour with one diluent.
      throw new RangeError(`"${material.name}": the second diluent must take above 0 and leave some to the first`);
    }
  }
  if (more && more.length > 0) {
    if (!second || !diluent) {
      throw new Error(`"${material.name}": a third diluent needs a first and a second one`);
    }
    const keys = [diluent.key, second.material.key, ...more.map((d) => d.material.key)];
    if (new Set(keys).size !== keys.length) {
      throw new Error(`"${material.name}": the diluents of a mixture are the same`);
    }
    if (more.some((d) => d.fraction.sign() <= 0) || !Ratio.sum([fraction, second.fraction, ...more.map((d) => d.fraction)]).lt(Ratio.ONE)) {
      // As with two: each takes something, and the first is left some.
      throw new RangeError(`"${material.name}": each diluent must take above 0 and leave some to the first`);
    }
  }
}
