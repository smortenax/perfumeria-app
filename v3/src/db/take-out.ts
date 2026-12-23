import { and, eq, inArray } from "drizzle-orm";
import { Ratio } from "../core/arith/ratio";
import { compose, correctionsOf } from "../core/compose";
import type { Change, Formula } from "../core/model/formula";
import type { Catalog } from "./catalog";
import { addEvent, FormulaLocked, loadFormula, loadFormulas, type NewEvent } from "./formulas";
import * as local from "./local/schema";
import type { LocalDb } from "./materials";
import { uuidv7 } from "./uuid7";

/**
 * Pouring one formula into another and taking it out of the bottle it came from (V3-147). The user,
 * 2026-12-23: «a la vez que lo sumo en un sitio, se quita en el frasco madre». The mother gets the step
 * «Remove weight» writes (a reweigh with the bottle tared), so her proportions stay and her lines go down.
 *
 * The two steps know each other by their ids: they differ in the last bit only (`twinOf`). Nothing new is
 * stored, and it holds on every device. A copy of a formula has new ids, so it never moves the mother.
 */

/** The id of the step at the other end of a transfer; of that one, this one again. */
export const twinOf = (id: string): string => id.slice(0, -1) + (parseInt(id.slice(-1), 16) ^ 1).toString(16);

const whole = (r: Ratio): bigint => r.num / r.den;

/** What a pour takes of the formula itself, to the microgram: poured diluted, its diluent did not come from her bottle. */
export const takenOf = (massUg: bigint, fraction: Ratio): bigint => whole(Ratio.of(massUg).mul(fraction).add(Ratio.of(1n, 2n)));

/** What stays in a bottle after taking some out; null when that is all there is, or more. */
export function leftAfter(totalUg: Ratio, takenUg: bigint): bigint | null {
  const left = whole(totalUg) - takenUg;
  return left > 0n ? left : null;
}

/** The mother's bottle cannot give what was asked: too little in it, or locked. */
export class CannotTakeOut extends Error {
  constructor(
    readonly formula: string,
    readonly why: "short" | "locked",
  ) {
    super(why === "locked" ? `«${formula}» is locked, so its bottle was left as it was` : `«${formula}» does not hold that much, so its bottle was left as it was`);
  }
}

/** The step a chain of corrections ends in: itself, when it is not one. */
function rootOf(history: readonly Change[], id: string): Change | undefined {
  const byId = new Map(history.map((c) => [c.id, c]));
  let c = byId.get(id);
  while (c && (c.kind === "remove" || c.kind === "set-mass")) c = byId.get(c.target);
  return c;
}

/** What was in the bottle just before a step, with the steps before it as they stand now (corrected later or not). */
function totalBefore(f: Formula, stepId: string): Ratio {
  const at = f.history.findIndex((c) => c.id === stepId);
  const before = new Set(f.history.slice(0, at).map((c) => c.id));
  const history = f.history.filter((c) => before.has(rootOf(f.history, c.id)?.id ?? ""));
  return compose({ ...f, history }).totalUg;
}

async function nameOf(db: LocalDb, ownerId: string, formulaId: string) {
  return (await loadFormulas(db, ownerId)).find((f) => f.id === formulaId)?.name ?? "";
}

/**
 * Adds a step to a formula (`addEvent`) and keeps the mother of a transfer in step with it: a pour that
 * comes out of `from` takes its weight out of her, and undoing, correcting or putting back such a pour
 * does the same there. Any other step only touches its own formula.
 */
export async function addStep(db: LocalDb, catalog: Catalog, ownerId: string, formulaId: string, event: NewEvent, id: string = uuidv7(), from: string | null = null): Promise<string> {
  if (event.kind === "add" && from) {
    // Checked before anything is written: both steps, or none.
    const mother = (await loadFormulas(db, ownerId)).find((f) => f.id === from);
    if (!mother) throw new Error("not one of your formulas");
    if (mother.markers.includes("locked")) throw new CannotTakeOut(mother.name, "locked");
    const left = leftAfter(compose(await loadFormula(db, catalog, ownerId, from)).totalUg, takenOf(event.massUg, event.fraction));
    if (left === null) throw new CannotTakeOut(mother.name, "short");
    await addEvent(db, ownerId, formulaId, event, id);
    await addEvent(db, ownerId, from, { kind: "reweigh", grossUg: left, tareUg: 0n }, twinOf(id));
    return id;
  }
  if (event.kind !== "remove" && event.kind !== "set_mass") return addEvent(db, ownerId, formulaId, event, id);
  await correct(db, catalog, ownerId, formulaId, [{ event, id }]);
  await settle(db, catalog, ownerId, formulaId, event.target);
  return id;
}

type Correction = Extract<NewEvent, { kind: "remove" | "set_mass" }>;

/**
 * Writes corrections to a formula, and works out again the transfers out of it that came after the step
 * they change. Each one keeps what it took: written as what was left, it would otherwise hold the bottle
 * at that figure (undoing the first of two transfers would give nothing back). A reweighing by hand does
 * hold it, as always: that is what the scale said.
 */
async function correct(db: LocalDb, catalog: Catalog, ownerId: string, formulaId: string, fixes: readonly { readonly event: Correction; readonly id: string }[]): Promise<void> {
  const e = local.formulaEvents;
  const reweighs = await db.select({ id: e.id }).from(e).where(and(eq(e.formulaId, formulaId), eq(e.ownerId, ownerId), eq(e.kind, "reweigh")));
  const pours = reweighs.length ? await db.select({ id: e.id }).from(e).where(and(eq(e.ownerId, ownerId), eq(e.kind, "add"), inArray(e.id, reweighs.map((x) => twinOf(x.id))))) : [];
  if (pours.length === 0) {
    for (const f of fixes) await addEvent(db, ownerId, formulaId, f.event, f.id);
    return;
  }
  const transfers = new Set(pours.map((x) => twinOf(x.id)));
  let f = await loadFormula(db, catalog, ownerId, formulaId);
  const leftOf = (c: Extract<Change, { kind: "reweigh" }>) => correctionsOf(f.history).get(c.id)?.massUg ?? c.grossUg - c.tareUg;
  const changed = fixes.map((x) => rootOf(f.history, x.event.target)?.id);
  const first = f.history.findIndex((c) => changed.includes(c.id));
  const struck = correctionsOf(f.history);
  const later = f.history
    .slice(first + 1)
    .filter((c): c is Extract<Change, { kind: "reweigh" }> => c.kind === "reweigh" && transfers.has(c.id) && !changed.includes(c.id) && !struck.get(c.id)?.removed)
    .map((c) => ({ step: c, taken: whole(totalBefore(f, c.id)) - leftOf(c) }));
  const put = async (event: Correction, id: string) => {
    await addEvent(db, ownerId, formulaId, event, id);
    f = { ...f, history: [...f.history, event.kind === "remove" ? { kind: "remove", id, target: event.target } : { kind: "set-mass", id, target: event.target, massUg: event.massUg }] };
  };
  for (const x of fixes) await put(x.event, x.id);
  for (const { step, taken } of later) {
    const left = leftAfter(totalBefore(f, step.id), taken);
    // With nothing left to take it from, it stays as it was written.
    if (left !== null && left !== leftOf(step)) await put({ kind: "set_mass", target: step.id, massUg: left }, uuidv7());
  }
}

/** After a change to a pour that came out of another bottle: that bottle says the same. */
async function settle(db: LocalDb, catalog: Catalog, ownerId: string, formulaId: string, target: string): Promise<void> {
  // Most changes are not of a transfer: the chain is walked in the table, before loading any formula.
  const rowOf = async (id: string) => (await db.select().from(local.formulaEvents).where(and(eq(local.formulaEvents.id, id), eq(local.formulaEvents.ownerId, ownerId))))[0];
  let row = await rowOf(target);
  while (row?.target) row = await rowOf(row.target);
  if (row?.kind !== "add") return;
  const twin = await rowOf(twinOf(row.id));
  if (twin?.kind !== "reweigh" || !twin.formulaId) return;

  const pourId = row.id;
  const here = await loadFormula(db, catalog, ownerId, formulaId);
  const mother = await loadFormula(db, catalog, ownerId, twin.formulaId);
  const pour = here.history.find((c) => c.id === pourId);
  const out = mother.history.find((c) => c.id === twin.id);
  if (pour?.kind !== "add" || out?.kind !== "reweigh") return;
  const poured = correctionsOf(here.history).get(pour.id);
  const fixes = correctionsOf(mother.history);
  const taken = fixes.get(out.id);

  const events: Correction[] = [];
  if (poured?.removed) {
    if (!taken?.removed) events.push({ kind: "remove", target: out.id });
  } else {
    if (taken?.removed) {
      const striker = [...mother.history].reverse().find((c) => c.kind === "remove" && c.target === out.id && !fixes.get(c.id)?.removed);
      if (striker) events.push({ kind: "remove", target: striker.id });
    }
    const left = leftAfter(totalBefore(mother, out.id), takenOf(poured?.massUg ?? pour.massUg, pour.fraction));
    if (left === null) throw new CannotTakeOut(await nameOf(db, ownerId, twin.formulaId), "short");
    if (left !== (taken?.massUg ?? out.grossUg - out.tareUg)) events.push({ kind: "set_mass", target: out.id, massUg: left });
  }
  try {
    if (events.length > 0) await correct(db, catalog, ownerId, twin.formulaId, events.map((event) => ({ event, id: uuidv7() })));
  } catch (e) {
    throw e instanceof FormulaLocked ? new CannotTakeOut(await nameOf(db, ownerId, twin.formulaId), "locked") : e;
  }
}

/** The steps of a formula that are one end of a transfer, each with the name of the formula at the other end. */
export async function transfersOf(db: LocalDb, ownerId: string, history: readonly Change[], names: ReadonlyMap<string, string>): Promise<ReadonlyMap<string, string>> {
  const ids = history.filter((c) => c.kind === "add" || c.kind === "reweigh").map((c) => twinOf(c.id));
  if (ids.length === 0) return new Map();
  const e = local.formulaEvents;
  const rows = await db.select({ id: e.id, formulaId: e.formulaId }).from(e).where(and(eq(e.ownerId, ownerId), inArray(e.id, ids)));
  return new Map(rows.map((r) => [twinOf(r.id), names.get(r.formulaId ?? "") ?? ""]));
}
