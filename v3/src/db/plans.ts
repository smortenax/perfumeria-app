import { and, eq, or } from "drizzle-orm";
import { Ratio } from "../core/arith/ratio";
import { SHAPE_IDS, type ShapeId } from "../planner/profile";
import { numericFromRatio, ratioFromNumeric } from "./exact";
import * as local from "./local/schema";
import type { LocalDb } from "./materials";

/**
 * The plan of a formula (V3-98, «Plantilla de la fórmula»): its materials in relative parts, without
 * grams, and the shape each fades along when the user picks one. One line per material.
 */

export interface PlanRow {
  readonly id: string;
  readonly materialId: string;
  /** Relative parts, exact. */
  readonly parts: Ratio;
  /** The user's pick; null takes the material's default. */
  readonly shape: ShapeId | null;
  readonly position: number;
  /** The block, link or floor it belongs to, as an imported plan names it (V3-100); null without one. */
  readonly groupName: string | null;
  /**
   * What the scale said, in micrograms of the bottle `dilutionId` (the user, 2026-12-10: «hacerlo los miligramos en la báscula
   * gota a gota»); null in a line counted in drops, or one not weighed yet.
   */
  readonly massUg: bigint | null;
  /** The bottle it is weighed from; null for the material as you have it. */
  readonly dilutionId: string | null;
}

const stamp = () => new Date().toISOString();
const isShape = (s: unknown): s is ShapeId => typeof s === "string" && (SHAPE_IDS as readonly string[]).includes(s);

/**
 * What a plan's lines hang from (V3-125): one of your formulas, or one of your plans on its own. Their ids are uuids, so
 * one id says which; the line takes it in its column.
 */
type Holder = { readonly formulaId: string; readonly planId?: undefined } | { readonly planId: string; readonly formulaId?: undefined };

async function ownHolder(db: LocalDb, ownerId: string, holderId: string): Promise<Holder> {
  const [f] = await db.select({ id: local.formulas.id }).from(local.formulas).where(and(eq(local.formulas.id, holderId), eq(local.formulas.ownerId, ownerId)));
  if (f) return { formulaId: holderId };
  const [p] = await db.select({ id: local.plans.id }).from(local.plans).where(and(eq(local.plans.id, holderId), eq(local.plans.ownerId, ownerId)));
  if (p) return { planId: holderId };
  throw new Error("not one of your formulas or plans");
}

const linesOf = (holderId: string) => or(eq(local.formulaPlanLines.formulaId, holderId), eq(local.formulaPlanLines.planId, holderId));

const massOf = (text: string | null | undefined): bigint | null => {
  if (!text || !/^\d+$/.test(text.trim())) return null;
  const v = BigInt(text.trim());
  return v > 0n ? v : null;
};

/** The plan of one of your formulas, or one of your plans (V3-125), in the order it was written. */
export async function loadPlan(db: LocalDb, ownerId: string, holderId: string): Promise<PlanRow[]> {
  const rows = await db.select().from(local.formulaPlanLines).where(and(linesOf(holderId), eq(local.formulaPlanLines.ownerId, ownerId)));
  return rows
    .map((r) => ({ id: r.id, materialId: r.materialId ?? "", parts: ratioFromNumeric(r.parts) ?? Ratio.ZERO, shape: isShape(r.shape) ? r.shape : null, position: r.position ?? 0, groupName: r.groupName ?? null, massUg: massOf(r.massUg), dilutionId: r.dilutionId ?? null }))
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

/** Parts as the server's numeric takes them: exact, never negative. */
function decimal(parts: Ratio): string {
  if (parts.sign() < 0) throw new RangeError("parts cannot be negative");
  return numericFromRatio(parts);
}

/** Adds a material to the plan, or sets its parts if it is already there. Returns the line's id. */
export async function setPlanParts(db: LocalDb, ownerId: string, holderId: string, materialId: string, parts: Ratio): Promise<string> {
  const holder = await ownHolder(db, ownerId, holderId);
  const plan = await loadPlan(db, ownerId, holderId);
  const there = plan.find((l) => l.materialId === materialId);
  if (there) {
    await db.update(local.formulaPlanLines).set({ parts: decimal(parts), updatedAt: stamp() }).where(eq(local.formulaPlanLines.id, there.id));
    return there.id;
  }
  const id = crypto.randomUUID();
  const position = plan.reduce((max, l) => Math.max(max, l.position + 1), 0);
  await db
    .insert(local.formulaPlanLines)
    .values({ id, ownerId, ...holder, materialId, parts: decimal(parts), shape: null, position, createdAt: stamp(), updatedAt: stamp() });
  return id;
}

/** Picks the shape a line fades along; null goes back to the material's default. */
export async function setPlanShape(db: LocalDb, ownerId: string, lineId: string, shape: ShapeId | null): Promise<void> {
  await db
    .update(local.formulaPlanLines)
    .set({ shape, updatedAt: stamp() })
    .where(and(eq(local.formulaPlanLines.id, lineId), eq(local.formulaPlanLines.ownerId, ownerId)));
}

export async function removePlanLine(db: LocalDb, ownerId: string, lineId: string): Promise<void> {
  await db.delete(local.formulaPlanLines).where(and(eq(local.formulaPlanLines.id, lineId), eq(local.formulaPlanLines.ownerId, ownerId)));
}

/** Copies a plan to another formula or plan of yours (a new version takes its mother's plan; V3-125, a formula started from a plan takes it). */
export async function copyPlan(db: LocalDb, ownerId: string, fromId: string, toId: string): Promise<void> {
  const holder = await ownHolder(db, ownerId, toId);
  for (const l of await loadPlan(db, ownerId, fromId)) {
    await db.insert(local.formulaPlanLines).values({
      id: crypto.randomUUID(),
      ownerId,
      ...holder,
      materialId: l.materialId,
      parts: decimal(l.parts),
      shape: l.shape,
      position: l.position,
      groupName: l.groupName,
      massUg: l.massUg?.toString() ?? null,
      dilutionId: l.dilutionId,
      createdAt: stamp(),
      updatedAt: stamp(),
    });
  }
}

/**
 * A line weighed on the scale (2026-12-10), added at the end: its material, the bottle it is weighed from (null: as you have
 * it) and, when already said, what the scale shows. Its parts stay 0: a weighed line counts by its mass. Returns its id.
 */
export async function addWeighedLine(
  db: LocalDb,
  ownerId: string,
  holderId: string,
  line: { readonly materialId: string; readonly dilutionId: string | null; readonly massUg: bigint | null },
): Promise<string> {
  const holder = await ownHolder(db, ownerId, holderId);
  const plan = await loadPlan(db, ownerId, holderId);
  if (plan.some((l) => l.materialId === line.materialId)) throw new Error("that material is already in the plan");
  if (line.massUg !== null && line.massUg <= 0n) throw new RangeError("a mass is above 0");
  const id = crypto.randomUUID();
  const position = plan.reduce((max, l) => Math.max(max, l.position + 1), 0);
  await db.insert(local.formulaPlanLines).values({
    id,
    ownerId,
    ...holder,
    materialId: line.materialId,
    parts: "0",
    shape: null,
    position,
    massUg: line.massUg?.toString() ?? null,
    dilutionId: line.dilutionId,
    createdAt: stamp(),
    updatedAt: stamp(),
  });
  return id;
}

/**
 * Changes one field of a line and leaves the others as they are (the user, 2026-12-10: «se pueda cambiar al frasco correcto
 * sin que se quite el material y sin que se quiten los gramos»). A new material takes the bottle the caller says (its own
 * bottles are not the old one's); the shape goes back to the new material's default.
 */
export async function editPlanLine(
  db: LocalDb,
  ownerId: string,
  holderId: string,
  lineId: string,
  change: { readonly materialId: string; readonly dilutionId: string | null } | { readonly dilutionId: string | null } | { readonly massUg: bigint | null },
): Promise<void> {
  const plan = await loadPlan(db, ownerId, holderId);
  const line = plan.find((l) => l.id === lineId);
  if (!line) throw new Error("not a line of this plan");
  let set: Partial<typeof local.formulaPlanLines.$inferInsert>;
  if ("materialId" in change) {
    if (plan.some((l) => l.id !== lineId && l.materialId === change.materialId)) throw new Error("that material is already in the plan");
    set = { materialId: change.materialId, dilutionId: change.dilutionId, shape: null };
  } else if ("massUg" in change) {
    if (change.massUg !== null && change.massUg <= 0n) throw new RangeError("a mass is above 0");
    set = { massUg: change.massUg?.toString() ?? null };
  } else {
    set = { dilutionId: change.dilutionId };
  }
  await db
    .update(local.formulaPlanLines)
    .set({ ...set, updatedAt: stamp() })
    .where(and(eq(local.formulaPlanLines.id, lineId), eq(local.formulaPlanLines.ownerId, ownerId)));
}

/** A line to write into a plan: its material, exact parts, its shape (null: the default) and its group. */
export interface NewPlanLine {
  readonly materialId: string;
  readonly parts: Ratio;
  readonly shape: ShapeId | null;
  readonly groupName: string | null;
  /** A template line (2026-12-21): what to put of its bottle, in micrograms (null: said at the scale)… */
  readonly massUg?: bigint | null;
  /** …and the bottle it is weighed from (null: as you have it). Present only in a weighed line. */
  readonly dilutionId?: string | null;
}

/**
 * Writes an imported plan into one of your formulas, all at once or nothing (V3-100).
 * «replace»: the plan becomes these lines, in this order. «add»: the lines it did not have go at the end,
 * and those it had take the new parts (and the shape and group, when the new line says one); the rest stay.
 */
export async function replacePlan(
  db: LocalDb,
  ownerId: string,
  holderId: string,
  lines: readonly NewPlanLine[],
  mode: "replace" | "add" = "replace",
): Promise<void> {
  const holder = await ownHolder(db, ownerId, holderId);
  const seen = new Set<string>();
  for (const l of lines) {
    if (seen.has(l.materialId)) throw new Error("a material appears twice in the plan");
    seen.add(l.materialId);
    if (l.shape !== null && !isShape(l.shape)) throw new Error(`unknown shape: ${String(l.shape)}`);
    decimal(l.parts);
    if (l.massUg !== undefined && l.massUg !== null && l.massUg <= 0n) throw new RangeError("a mass is above 0");
  }
  const weighedOf = (l: NewPlanLine) => (l.dilutionId !== undefined ? { massUg: l.massUg?.toString() ?? null, dilutionId: l.dilutionId } : {});
  const before = await loadPlan(db, ownerId, holderId);
  await db.transaction(async (tx) => {
    const insert = (l: NewPlanLine, position: number) =>
      tx.insert(local.formulaPlanLines).values({
        id: crypto.randomUUID(),
        ownerId,
        ...holder,
        materialId: l.materialId,
        parts: decimal(l.parts),
        shape: l.shape,
        position,
        groupName: l.groupName,
        ...weighedOf(l),
        createdAt: stamp(),
        updatedAt: stamp(),
      });
    if (mode === "replace") {
      await tx.delete(local.formulaPlanLines).where(and(linesOf(holderId), eq(local.formulaPlanLines.ownerId, ownerId)));
      for (const [i, l] of lines.entries()) await insert(l, i);
      return;
    }
    let next = before.reduce((max, l) => Math.max(max, l.position + 1), 0);
    for (const l of lines) {
      const there = before.find((b) => b.materialId === l.materialId);
      if (!there) {
        await insert(l, next++);
        continue;
      }
      await tx
        .update(local.formulaPlanLines)
        .set({ parts: decimal(l.parts), ...(l.shape !== null ? { shape: l.shape } : {}), ...(l.groupName !== null ? { groupName: l.groupName } : {}), ...weighedOf(l), updatedAt: stamp() })
        .where(eq(local.formulaPlanLines.id, there.id));
    }
  });
}
