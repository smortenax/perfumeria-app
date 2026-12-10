import { sql } from "drizzle-orm";
import { type AnyPgColumn, bigint, check, date, index, numeric, pgTable, smallint, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";
import { labDilutions, materials } from "./materials";

/**
 * The formulas' tables (plan v3, phase 7; plan §34, V3-10, V3-19, V3-20). Each user's own: no
 * common rows. A formula is its header and its history; the composition is not stored, it is
 * derived from the history by the engine (plan §42, decisions §3.4).
 *
 * Masses are integers of micrograms (bigint), fractions `numeric`: never a float (plan §38).
 */

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};
const owner = () =>
  uuid("owner_id")
    .notNull()
    .default(sql`auth.uid()`)
    .references(() => authUsers.id, { onDelete: "cascade" });

/** A workbench (V3-10): a compartment of yours for one perfume or idea; what is made in it stays in it. */
export const workbenches = pgTable(
  "workbenches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: owner(),
    name: text("name").notNull(),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("workbenches_owner_idx").on(t.ownerId), check("workbenches_name", sql`length(trim(${t.name})) > 0`)],
);

/**
 * A plan of yours on its own (V3-125, the user, 2026-12-10: «el plan en cierta manera debería ir antes de la fórmula… del
 * plan puedes pasar a una fórmula»): its lines are in formula_plan_lines, with its id; the formulas started from it carry it.
 */
export const plans = pgTable(
  "plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: owner(),
    /** The workbench it was made for, when it was; a plan can stand alone. */
    workbenchId: uuid("workbench_id").references(() => workbenches.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    notes: text("notes").notNull().default(""),
    ...timestamps,
  },
  (t) => [index("plans_owner_idx").on(t.ownerId), check("plans_name", sql`length(trim(${t.name})) > 0`)],
);

/** The markers that take a formula out to a general folder (V3-19, V3-20): a closed list. */
export const FORMULA_MARKERS = ["accord", "finished", "favorite", "locked"] as const;

export const formulas = pgTable(
  "formulas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: owner(),
    /** Every formula lives in one workbench (V3-19); a new version is born in its mother's. */
    workbenchId: uuid("workbench_id")
      .notNull()
      .references(() => workbenches.id, { onDelete: "restrict" }),
    /** The version it comes from (P44); null when the mother is deleted. */
    parentId: uuid("parent_id").references((): AnyPgColumn => formulas.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    /** What it is for, in free text (P23). */
    intention: text("intention").notNull().default(""),
    /** Free notes on the formula (F7, V3-78): what you think of it, what to try next. */
    notes: text("notes").notNull().default(""),
    /** The container: its capacity, and its tare once weighed (unknown until then, §1.2). */
    containerCapacityMl: numeric("container_capacity_ml"),
    containerTareUg: bigint("container_tare_ug", { mode: "bigint" }),
    /** The work batch, and the final one with the alcohol, on which IFRA is measured. */
    workBatchUg: bigint("work_batch_ug", { mode: "bigint" }),
    finalBatchUg: bigint("final_batch_ug", { mode: "bigint" }),
    markers: text("markers").array().notNull().default(sql`'{}'::text[]`),
    /** Its part in the workbench («corazón», «salida»): free and optional; the app does nothing with it (V3-20). */
    role: text("role"),
    /** The plan it was started from (V3-125); null when it was not, or the plan is deleted. */
    planId: uuid("plan_id").references(() => plans.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    index("formulas_owner_idx").on(t.ownerId),
    index("formulas_plan_idx").on(t.planId),
    index("formulas_workbench_idx").on(t.workbenchId),
    index("formulas_parent_idx").on(t.parentId),
    check("formulas_name", sql`length(trim(${t.name})) > 0`),
    check("formulas_markers", sql`${t.markers} <@ array['accord', 'finished', 'favorite', 'locked']::text[]`),
    check("formulas_not_own_parent", sql`${t.parentId} is null or ${t.parentId} <> ${t.id}`),
    check("formulas_capacity", sql`${t.containerCapacityMl} is null or ${t.containerCapacityMl} > 0`),
    check("formulas_tare", sql`${t.containerTareUg} is null or ${t.containerTareUg} >= 0`),
    check("formulas_batches", sql`(${t.workBatchUg} is null or ${t.workBatchUg} > 0) and (${t.finalBatchUg} is null or ${t.finalBatchUg} > 0)`),
  ],
);

export const EVENT_KINDS = ["add", "set_mass", "remove", "reweigh", "note"] as const;

/**
 * One change of a formula's history (decisions §3.4), as the engine's `Change`. Only added, never
 * changed: undoing adds the opposite event (plan 8.2). The order is the id's: a UUID v7 made on
 * the device, with its time, so that two devices without network do not clash (plan 7.2).
 */
export const formulaEvents = pgTable(
  "formula_events",
  {
    id: uuid("id").primaryKey(),
    formulaId: uuid("formula_id")
      .notNull()
      .references(() => formulas.id, { onDelete: "cascade" }),
    /** The formula's owner, copied whatever the writer sends: the sync filters by it. */
    ownerId: uuid("owner_id").references(() => authUsers.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    /** add: the material poured, its mass as weighed, its final fraction of pure matter and its diluent(s). */
    materialId: uuid("material_id").references(() => materials.id, { onDelete: "restrict" }),
    massUg: bigint("mass_ug", { mode: "bigint" }),
    fraction: numeric("fraction"),
    diluentId: uuid("diluent_id").references(() => materials.id, { onDelete: "restrict" }),
    secondDiluentId: uuid("second_diluent_id").references(() => materials.id, { onDelete: "restrict" }),
    secondFraction: numeric("second_fraction"),
    /** set_mass, remove: the add event it changes. */
    target: uuid("target"),
    /** reweigh: gross weight and tare. */
    grossUg: bigint("gross_ug", { mode: "bigint" }),
    tareUg: bigint("tare_ug", { mode: "bigint" }),
    /** note: its text. */
    text: text("text"),
    /** add: the bottle of yours it was poured from (V3-67), when it was; its figures above are what count. */
    dilutionId: uuid("dilution_id").references((): AnyPgColumn => labDilutions.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("formula_events_formula_idx").on(t.formulaId),
    index("formula_events_owner_idx").on(t.ownerId),
    check("formula_events_kind", sql`${t.kind} in ('add', 'set_mass', 'remove', 'reweigh', 'note')`),
    check("formula_events_dilution", sql`${t.dilutionId} is null or ${t.kind} = 'add'`),
    // Each kind carries what it needs and nothing else (plan 7.2).
    check(
      "formula_events_shape",
      sql`case ${t.kind}
        when 'add' then ${t.materialId} is not null and ${t.massUg} > 0 and ${t.fraction} > 0 and ${t.fraction} <= 1
          and (${t.fraction} = 1 or ${t.diluentId} is not null)
          and ((${t.secondDiluentId} is null and ${t.secondFraction} is null)
            or (${t.secondDiluentId} is not null and ${t.secondFraction} > 0 and ${t.fraction} + ${t.secondFraction} < 1))
          and ${t.target} is null and ${t.grossUg} is null and ${t.tareUg} is null and ${t.text} is null
        when 'set_mass' then ${t.target} is not null and ${t.massUg} > 0 and ${t.materialId} is null and ${t.fraction} is null
          and ${t.diluentId} is null and ${t.grossUg} is null and ${t.tareUg} is null and ${t.text} is null
        when 'remove' then ${t.target} is not null and ${t.materialId} is null and ${t.massUg} is null and ${t.fraction} is null
          and ${t.diluentId} is null and ${t.grossUg} is null and ${t.tareUg} is null and ${t.text} is null
        when 'reweigh' then ${t.grossUg} is not null and ${t.tareUg} >= 0 and ${t.grossUg} > ${t.tareUg} and ${t.materialId} is null
          and ${t.massUg} is null and ${t.target} is null and ${t.text} is null
        when 'note' then length(trim(coalesce(${t.text}, ''))) > 0 and ${t.materialId} is null and ${t.massUg} is null
          and ${t.target} is null and ${t.grossUg} is null
        else false end`,
    ),
  ],
);

/**
 * The third diluent of a pour and on (V3-67, 2026-10-19: «los diluyentes que hagan falta»): the engine's
 * moreDiluents. The second stays in formula_events (second_diluent_id), as before. Only added, with
 * its pour, as the history.
 */
export const formulaEventDiluents = pgTable(
  "formula_event_diluents",
  {
    id: uuid("id").primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => formulaEvents.id, { onDelete: "cascade" }),
    /** The formula's owner, copied from the pour: the sync filters by it. */
    ownerId: uuid("owner_id").references(() => authUsers.id, { onDelete: "cascade" }),
    /** 3, 4…: its place among the diluents of the pour. */
    position: smallint("position").notNull(),
    diluentId: uuid("diluent_id")
      .notNull()
      .references(() => materials.id, { onDelete: "restrict" }),
    /** Its share of what was poured. */
    fraction: numeric("fraction").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("formula_event_diluents_owner_idx").on(t.ownerId),
    unique("formula_event_diluents_once").on(t.eventId, t.position),
    check("formula_event_diluents_position", sql`${t.position} >= 3`),
    check("formula_event_diluents_fraction", sql`${t.fraction} > 0 and ${t.fraction} < 1`),
  ],
);

/**
 * A formula macerating (V3-83, F21): optional, from the day you start it; Home shows its days and its
 * checks (7, 14 and 28 days). The notes of each check go to the formula's notes. Ended when you say so.
 */
export const macerations = pgTable(
  "macerations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: owner(),
    formulaId: uuid("formula_id")
      .notNull()
      .references(() => formulas.id, { onDelete: "cascade" }),
    startedOn: date("started_on").notNull(),
    endedOn: date("ended_on"),
    /** The checks already noted (7, 14, 28): a check reached and not noted is the one Home asks for. */
    checked: smallint("checked").array().notNull().default(sql`'{}'::smallint[]`),
    ...timestamps,
  },
  (t) => [
    index("macerations_owner_idx").on(t.ownerId),
    index("macerations_formula_idx").on(t.formulaId),
    check("macerations_dates", sql`${t.endedOn} is null or ${t.endedOn} >= ${t.startedOn}`),
  ],
);

/** The shapes a plan line can fade along (V3-98): the planner's five. */
export const PLAN_SHAPES = ["fleeting", "top", "heart", "plateau", "linear"] as const;

/**
 * The plan of a formula (V3-98, «Plantilla de la fórmula»): what it will carry and how much of each,
 * in relative parts, without grams, before weighing. The planner draws how they share the space as the
 * hours pass; the bench compares what is weighed with it. `shape` is the user's pick; null takes the
 * material's default.
 */
export const formulaPlanLines = pgTable(
  "formula_plan_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: owner(),
    /** The formula whose plan it is, or (V3-125) the plan of yours it belongs to: one of the two, never both. */
    formulaId: uuid("formula_id").references(() => formulas.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => plans.id, { onDelete: "cascade" }),
    materialId: uuid("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "restrict" }),
    /** Relative parts, exact: 20 and 10 is the same as 2 and 1. */
    parts: numeric("parts").notNull(),
    shape: text("shape"),
    /** The order the user wrote them in. */
    position: smallint("position").notNull().default(0),
    /**
     * The block, link or floor the line belongs to, as the imported plan names it (V3-100). Only kept
     * and shown: the weight of a group is still to be decided (the proposal's point 4).
     */
    groupName: text("group_name"),
    /**
     * Weighed on the scale, drop by drop (the user, 2026-12-10: «hacerlo los miligramos en la báscula gota a gota, tal y como
     * se van aplicando»): what the scale said, in micrograms, of the bottle in `dilution_id`. null: a line in drops (`parts`).
     */
    massUg: bigint("mass_ug", { mode: "bigint" }),
    /** The bottle it was weighed from; null for the material as you have it (its factory bottle, when it has one, has its id). */
    dilutionId: uuid("dilution_id").references(() => labDilutions.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    index("formula_plan_lines_owner_idx").on(t.ownerId),
    index("formula_plan_lines_formula_idx").on(t.formulaId),
    index("formula_plan_lines_plan_idx").on(t.planId),
    unique("formula_plan_lines_material").on(t.formulaId, t.materialId),
    unique("formula_plan_lines_plan_material").on(t.planId, t.materialId),
    check("formula_plan_lines_holder", sql`num_nonnulls(${t.formulaId}, ${t.planId}) = 1`),
    check("formula_plan_lines_parts", sql`${t.parts} >= 0`),
    check("formula_plan_lines_mass", sql`${t.massUg} is null or ${t.massUg} > 0`),
    check("formula_plan_lines_shape", sql`${t.shape} is null or ${t.shape} in ('fleeting', 'top', 'heart', 'plateau', 'linear')`),
  ],
);
