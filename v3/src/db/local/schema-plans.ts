import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { timestamps } from "./columns";

/** Part of the browser's copy (schema.ts, which exports these too): the plans, of a formula or on their own. */

/** A plan of yours on its own (V3-125): its lines carry its id in formula_plan_lines. */
export const plans = sqliteTable("plans", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id"),
  workbenchId: text("workbench_id"),
  name: text("name"),
  notes: text("notes"),
  ...timestamps,
});

/** The plan of a formula (V3-98): its materials in relative parts, and the shape the user picked. */
export const formulaPlanLines = sqliteTable("formula_plan_lines", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id"),
  formulaId: text("formula_id"),
  /** The plan of yours it belongs to (V3-125), instead of a formula. */
  planId: text("plan_id"),
  materialId: text("material_id"),
  parts: text("parts"),
  shape: text("shape"),
  position: integer("position"),
  groupName: text("group_name"),
  /** Weighed on the scale (2026-12-10), in micrograms of the bottle `dilution_id`; null for a line in drops. */
  massUg: text("mass_ug"),
  dilutionId: text("dilution_id"),
  ...timestamps,
});
