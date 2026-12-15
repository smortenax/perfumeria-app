import { Ratio } from "../arith/ratio";
import type { Vector } from "./vector";

/**
 * The four kinds of material (decisions §2.1). Each one gets its own visual
 * signal in the interface, so an own name is never mistaken for a base one.
 *
 * - base: a known material of the reference data, keyed by its CAS;
 * - own: registered by the user, with the fields of a base one or with marked gaps;
 * - provisional: just a name, so the work never stops to define it;
 * - formula: a formula used as a material, frozen as its vector (§2.4).
 */
export type MaterialKind = "base" | "own" | "provisional" | "formula";

export interface Material {
  /**
   * Stable identity: "cas:…", "own:…", "prov:…", "vec:…" or, for the built-in
   * diluents, "solv:…". Two lines with the same key are the same substance.
   */
  readonly key: string;
  readonly kind: MaterialKind;
  readonly name: string;
  /**
   * The CAS of a base material, when it has one. It travels in the formula file, so a
   * later glossary can find the material again if its key changes (P44).
   */
  readonly cas?: string;
  /** A carrier, not aromatic matter: DPG, alcohol… */
  readonly solvent?: boolean;
  /** Only for kind "formula": what it is made of, flat and exact. */
  readonly vector?: Vector;
  /**
   * The part of a unit of it, as you have it, that is aromatic matter, when that is not all of it: a
   * tincture is mostly the alcohol it was macerated in (V3-102, V3-129). Absent, all of it is. It only
   * moves the count of the aromatic matter: the bottle still holds the whole mass, and IFRA reads the
   * material as it is, with its own composition.
   */
  readonly aromaticShare?: AromaticShare;
  /**
   * How it came, when it came diluted (its factory bottle, V3-112): the fraction of it in that bottle and
   * the diluents that carry the rest, each with its share of the bottle. A pour of it at 100 % with no
   * diluent cannot have been neat: it was poured from that bottle, and is read so (V3-129).
   */
  readonly asHad?: { readonly fraction: Ratio; readonly diluents: ReadonlyArray<{ readonly material: Material; readonly fraction: Ratio }> };
}

/** An aromatic share with its base (§1.1): an estimate carries its range, never one number alone. */
export interface AromaticShare {
  /** The figure the composition counts. */
  readonly typical: Ratio;
  /** The ends of what it can be; equal to `typical` when the product says it. */
  readonly low: Ratio;
  readonly high: Ratio;
  /** Where it comes from, in words: the product's sheet, or the estimate and its source. */
  readonly basis: string;
}

/** Aromatic matter in a unit of the material, at a reading of its share: none for a diluent. */
export function aromaticPerUnit(material: Material, at: "typical" | "low" | "high" = "typical"): Ratio {
  if (material.solvent) return Ratio.ZERO;
  return material.aromaticShare?.[at] ?? Ratio.ONE;
}

/**
 * A provisional material is known by its name (P44): the same name in any formula is
 * the same material, whatever its capitals, accents or spaces.
 */
export function provisionalKey(name: string): string {
  const folded = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return `prov:${folded}`;
}

/**
 * The diluents of the app (decisions §4): DPG and alcohol are the two offered
 * by default; the rest come from the menu of other diluents. A diluent is
 * checked against IFRA like any material when it has a standard (benzyl
 * benzoate does).
 */
export const DILUENTS = {
  dpg: { key: "solv:dpg", kind: "base", name: "DPG", solvent: true },
  alcohol: { key: "solv:alcohol", kind: "base", name: "Alcohol", solvent: true },
  ipm: { key: "solv:ipm", kind: "base", name: "IPM", solvent: true },
  dep: { key: "solv:dep", kind: "base", name: "DEP", solvent: true },
  tec: { key: "solv:tec", kind: "base", name: "TEC", solvent: true },
  triacetina: { key: "solv:triacetina", kind: "base", name: "Triacetin", solvent: true },
  bb: { key: "solv:bb", kind: "base", name: "Benzyl benzoate", solvent: true },
} as const satisfies Record<string, Material>;
