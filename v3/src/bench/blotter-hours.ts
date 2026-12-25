import { Ratio } from "../core/arith/ratio";
import type { Catalog, CatalogMaterial } from "../db/catalog";

/** A material's hours on a blotter, with how far they reach (V3-151). */
export interface BlotterHours {
  readonly hours: Ratio;
  /** The source gives a minimum («> 172 hours»), or the top of its scale: how much longer, nobody says. */
  readonly atLeast: boolean;
  /** The sources do not agree on them (V3-17). */
  readonly disputed: boolean;
}

/** TGSC writes 400 h for all that lasts 400 h or more (Zarzo, 2012, Sensors 13(1), 463-483). */
const SCALE_TOP = Ratio.of(400);
const MINIMUM = /(?:>|\bover\b|\bmore than\b|\bat least\b)\s*\d|\d\s*\+/i;

/** Whether a figure is a minimum: its source's words say so (its links apart), or it is the scale's top. */
export function isMinimum(hours: Ratio, source: string | null): boolean {
  return hours.eq(SCALE_TOP) || MINIMUM.test((source ?? "").replace(/https?:\/\/\S+/g, ""));
}

/** The material's own hours or those of the common one it is based on (V3-5), as the orb reads them. */
export function blotterHoursOf(catalog: Catalog, key: string): BlotterHours | null {
  let m: CatalogMaterial | undefined = catalog.materials.get(key);
  for (let i = 0; m && i < 10; i++) {
    if (m.tenacityHours) return { hours: m.tenacityHours, atLeast: isMinimum(m.tenacityHours, m.tenacitySource), disputed: m.disputedFields.includes("tenacity_hours") };
    m = m.basedOnId ? catalog.materials.get(m.basedOnId) : undefined;
  }
  return null;
}
