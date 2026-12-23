import { and, eq } from "drizzle-orm";
import { addEvent, createFormula, type NewEvent } from "./formulas";
import * as local from "./local/schema";
import type { LocalDb } from "./materials";
import { copyPlan, type NewPlanLine, replacePlan } from "./plans";

/**
 * Your plans on their own (V3-125, the user, 2026-12-10: «el plan en cierta manera debería ir antes de la fórmula… del plan
 * puedes pasar a una fórmula»). Its lines are written as a formula's (db/plans.ts, with the plan's id); a formula started
 * from it takes a copy of them and remembers where it came from.
 */

export interface PlanRecord {
  readonly id: string;
  /** The workbench it was made for, when it was. */
  readonly workbenchId: string | null;
  readonly name: string;
  readonly notes: string;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
}

const stamp = () => new Date().toISOString();

function nonEmpty(name: string): string {
  const v = name.trim();
  if (v === "") throw new Error("a plan has a name");
  return v;
}

export async function loadPlans(db: LocalDb, ownerId: string): Promise<PlanRecord[]> {
  const rows = await db.select().from(local.plans).where(eq(local.plans.ownerId, ownerId));
  return rows.map((p) => ({ id: p.id, workbenchId: p.workbenchId ?? null, name: p.name ?? "", notes: p.notes ?? "", createdAt: p.createdAt, updatedAt: p.updatedAt }));
}

async function ownPlan(db: LocalDb, ownerId: string, id: string) {
  const [p] = await db.select().from(local.plans).where(and(eq(local.plans.id, id), eq(local.plans.ownerId, ownerId)));
  if (!p) throw new Error("not one of your plans");
  return p;
}

async function ownBench(db: LocalDb, ownerId: string, id: string) {
  const [w] = await db.select().from(local.workbenches).where(and(eq(local.workbenches.id, id), eq(local.workbenches.ownerId, ownerId)));
  if (!w) throw new Error("not one of your workbenches");
}

export async function createPlan(db: LocalDb, ownerId: string, input: { readonly name: string; readonly workbenchId?: string | null; readonly notes?: string }): Promise<string> {
  if (input.workbenchId) await ownBench(db, ownerId, input.workbenchId);
  const id = crypto.randomUUID();
  await db.insert(local.plans).values({ id, ownerId, workbenchId: input.workbenchId ?? null, name: nonEmpty(input.name), notes: input.notes ?? "", createdAt: stamp(), updatedAt: stamp() });
  return id;
}

export async function updatePlan(db: LocalDb, ownerId: string, id: string, changes: { readonly name?: string; readonly notes?: string }): Promise<void> {
  await ownPlan(db, ownerId, id);
  await db
    .update(local.plans)
    .set({ ...(changes.name !== undefined ? { name: nonEmpty(changes.name) } : {}), ...(changes.notes !== undefined ? { notes: changes.notes } : {}), updatedAt: stamp() })
    .where(eq(local.plans.id, id));
}

/**
 * Deletes a plan and its lines. The formulas started from it stay, with their own copy of its lines; they only forget it
 * (as the server does: its lines go by cascade, the formulas' link is set to null).
 */
export async function deletePlan(db: LocalDb, ownerId: string, id: string): Promise<void> {
  await ownPlan(db, ownerId, id);
  await db.transaction(async (tx) => {
    await tx.delete(local.formulaPlanLines).where(and(eq(local.formulaPlanLines.planId, id), eq(local.formulaPlanLines.ownerId, ownerId)));
    await tx.update(local.formulas).set({ planId: null, updatedAt: stamp() }).where(and(eq(local.formulas.planId, id), eq(local.formulas.ownerId, ownerId)));
    await tx.delete(local.plans).where(eq(local.plans.id, id));
  });
}

/** A plan of yours from a formula's plan (V3-125): the formula keeps its own; the new plan takes a copy, in its workbench. */
export async function planFromFormula(db: LocalDb, ownerId: string, formulaId: string, name: string): Promise<string> {
  const [f] = await db.select().from(local.formulas).where(and(eq(local.formulas.id, formulaId), eq(local.formulas.ownerId, ownerId)));
  if (!f) throw new Error("not one of your formulas");
  const id = await createPlan(db, ownerId, { name, workbenchId: f.workbenchId });
  await copyPlan(db, ownerId, formulaId, id);
  return id;
}

/**
 * An imported plan as a new formula of a workbench, with its lines («Import plans», 2026-12-23). If its lines cannot be
 * written the formula is taken away again, so trying once more leaves no empty copy behind.
 */
export async function importFormula(
  db: LocalDb,
  ownerId: string,
  input: { readonly name: string; readonly workbenchId: string; readonly notes: string; readonly lines: readonly NewPlanLine[] },
): Promise<string> {
  const id = await createFormula(db, ownerId, { name: input.name, workbenchId: input.workbenchId, notes: input.notes });
  try {
    await replacePlan(db, ownerId, id, input.lines);
  } catch (e) {
    await db.delete(local.formulas).where(and(eq(local.formulas.id, id), eq(local.formulas.ownerId, ownerId)));
    throw e;
  }
  return id;
}

/**
 * «Start a formula from this plan» (V3-125): a new formula in the workbench you say, with a copy of the plan's lines (its
 * own from then on) and the plan it came from. `batchUg`, «Make it at», goes to its work batch: the bench's queue scales
 * the plan to it. null leaves the plan's own amounts.
 */
export async function startFormula(
  db: LocalDb,
  ownerId: string,
  planId: string,
  input: {
    readonly name: string;
    readonly workbenchId: string;
    readonly batchUg: bigint | null;
    /** In the plan's own bottle (2026-12-11): what the plan weighed, poured in first (planner/plan-pours.ts); none, an empty bottle. */
    readonly pours?: readonly NewEvent[];
  },
): Promise<string> {
  const plan = await ownPlan(db, ownerId, planId);
  const id = await createFormula(db, ownerId, { name: input.name, workbenchId: input.workbenchId, planId, workBatchUg: input.batchUg, notes: plan.notes ?? "" });
  await copyPlan(db, ownerId, planId, id);
  for (const pour of input.pours ?? []) await addEvent(db, ownerId, id, pour);
  return id;
}
