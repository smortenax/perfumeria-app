import type { Ratio } from "../core/arith/ratio";
import { ratioFromNumeric } from "./exact";
import * as local from "./local/schema";
import type { LocalDb } from "./materials";

/**
 * The EU's fragrance allergens as the app reads them: one entry of Annex III of Regulation (EC)
 * 1223/2009, as Regulation (EU) 2023/1545 left it. Above its threshold in the finished product, an
 * entry is declared in the list of ingredients by its label name. A substance is matched by its CAS;
 * a natural by its CAS, its glossary names, or its species and part.
 */
export interface EuAllergen {
  readonly ref: string;
  readonly labelName: string;
  readonly names: readonly string[];
  readonly cas: readonly string[];
  readonly kind: "substance" | "natural";
  readonly species: readonly string[];
  readonly parts: readonly string[];
  /** 0,001 % in a product left on the skin, as a perfume. */
  readonly leaveOn: Ratio;
  readonly rinseOff: Ratio;
  readonly source: string;
}

type Row = typeof local.euAllergens.$inferSelect;

function exact(text: string | null, what: string): Ratio {
  const value = ratioFromNumeric(text);
  if (value === null) throw new Error(`Missing ${what}`);
  return value;
}

/** The entries from their rows: pure, so that it is tested without a database. */
export function buildEuAllergens(rows: readonly Row[]): EuAllergen[] {
  return rows
    .map((r): EuAllergen => {
      if (r.kind !== "substance" && r.kind !== "natural") throw new Error(`Unknown kind of allergen: ${r.kind}`);
      return {
        ref: r.annexRef ?? "",
        labelName: r.labelName ?? "",
        names: r.names ?? [],
        cas: r.cas ?? [],
        kind: r.kind,
        species: r.species ?? [],
        parts: r.parts ?? [],
        leaveOn: exact(r.leaveOnThreshold, `the threshold of ${r.labelName}`),
        rinseOff: exact(r.rinseOffThreshold, `the threshold of ${r.labelName}`),
        source: r.source ?? "",
      };
    })
    .sort((a, b) => Number(a.ref) - Number(b.ref));
}

/** The entries as the copy holds them: none until they are loaded and downloaded. */
export async function loadEuAllergens(db: LocalDb): Promise<EuAllergen[]> {
  return buildEuAllergens(await db.select().from(local.euAllergens));
}
