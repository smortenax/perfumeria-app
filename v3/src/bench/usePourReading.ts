import { useMemo } from "react";
import { compose, type Composition } from "../core/compose";
import { checkIfra, type IfraBase, type IfraData, type IfraReport } from "../core/ifra";
import type { Formula } from "../core/model/formula";
import type { Material } from "../core/model/material";
import type { Catalog } from "../db/catalog";
import type { CatalogEntry } from "../lib/catalog/catalog";
import type { BottleChoice } from "./bottles";
import { type RestStep, withPlanRest } from "./plan-rest";
import { dropOf, formOf } from "./ruler";
import type { PourReading } from "./UsageRuler";
import { bandOf, ifraOfMaterial, pourKey, previewPour, productPerAromatic, type MaterialIfra, type Pour, type Preview } from "./usage-bar";

/** What cannot be worked out (a formula the core refuses) is a gap, never a broken bench. */
function orNull<T>(work: () => T): T | null {
  try {
    return work();
  } catch {
    return null;
  }
}

/**
 * What the material in hand is read against, in the add bar (V3-142): its IFRA and its pour in the bottle as it is, for
 * the margin and the warnings; and the reading of the usual-use bar, against the formula as the plan will leave it when
 * there is a plan with steps to weigh (V3-144), or else the same bottle.
 */
export function usePourReading(input: {
  readonly formula: Formula;
  readonly data: IfraData;
  readonly composition: Composition | null;
  readonly report: IfraReport | null;
  readonly base: IfraBase | undefined;
  /** The step of the history on screen; null at the last one. */
  readonly frame: number | null;
  readonly material: Material | null;
  readonly entry: CatalogEntry | undefined;
  readonly draft: Pour | null;
  readonly catalog: Catalog;
  readonly rest: readonly RestStep[];
  readonly materialOf: (id: string) => Material | undefined;
  readonly bottlesOf: (id: string) => readonly BottleChoice[];
}): { readonly cardIfra: MaterialIfra | null; readonly preview: Preview | null; readonly reading: PourReading } {
  const { formula, data, composition, report, base, frame, material, draft, rest } = input;
  const cardIfra = useMemo(
    () => (material && composition && report ? orNull(() => ifraOfMaterial(formula, data, composition, report, material, frame ?? undefined, base)) : null),
    [formula, frame, composition, report, material, base, data],
  );
  // The key stands for the draft; the formula and the report for the rest.
  const draftKey = pourKey(draft);
  const preview = useMemo(
    () => (draft && report && frame === null ? orNull(() => previewPour(formula, data, report, draft, base)) : null),
    [draftKey, formula, report, frame, base, data], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const planned = useMemo(() => {
    if (!material || frame !== null) return null;
    return orNull(() => {
      const whole = withPlanRest(formula, rest, material.key, input.materialOf, input.bottlesOf);
      if (!whole) return null;
      const [made, checked] = [compose(whole), checkIfra(whole, data)];
      return { formula: whole, composition: made, report: checked, ifra: ifraOfMaterial(whole, data, made, checked, material, undefined, base) };
    });
  }, [formula, frame, rest, material, base, data, input.catalog]); // eslint-disable-line react-hooks/exhaustive-deps
  const plannedPreview = useMemo(
    () => (draft && planned ? orNull(() => previewPour(planned.formula, data, planned.report, draft, base)) : null),
    [draftKey, planned, base, data], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const against = planned ?? { composition, report, ifra: cardIfra };
  return {
    cardIfra,
    preview,
    reading: {
      material,
      composition: against.composition,
      ifra: against.ifra,
      draft: planned ? plannedPreview : preview,
      band: bandOf(input.entry?.usage),
      productFactor: against.composition ? productPerAromatic(against.report, against.composition.aromaticUg, base) : null,
      drop: draft && dropOf(draft, formOf(input.catalog, draft.material.key)),
      withPlan: planned !== null,
    },
  };
}
