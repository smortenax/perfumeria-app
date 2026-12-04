import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { list, timestamps } from "./columns";

/**
 * Part of the browser's copy (schema.ts, which exports these too): the rules of IFRA's layer and the
 * EU's fragrance allergens, regulation layers written only by the loading script.
 */
export const ifraVariantRules = sqliteTable("ifra_variant_rules", {
  id: text("id").primaryKey(),
  standardId: text("standard_id"),
  field: text("field"),
  match: text("match"),
  pattern: text("pattern"),
  variant: text("variant"),
  ...timestamps,
});

export const ifraSpecExclusions = sqliteTable("ifra_spec_exclusions", {
  id: text("id").primaryKey(),
  standardId: text("standard_id"),
  process: text("process"),
  note: text("note"),
  ...timestamps,
});

/** The EU's fragrance allergens (Annex III of Regulation (EC) 1223/2009), as the server keeps them. */
export const euAllergens = sqliteTable("eu_allergens", {
  id: text("id").primaryKey(),
  annexRef: text("annex_ref"),
  labelName: text("label_name"),
  names: list("names"),
  cas: list("cas"),
  kind: text("kind"),
  species: list("species"),
  parts: list("parts"),
  leaveOnThreshold: text("leave_on_threshold"),
  rinseOffThreshold: text("rinse_off_threshold"),
  source: text("source"),
  ...timestamps,
});
