import { wrapPowerSyncWithDrizzle } from "@powersync/drizzle-driver";
import { PowerSyncDatabase } from "@powersync/node";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { Ratio } from "../core/arith/ratio";
import { continueInNewFormula } from "./continue";
import { addEvent, createFormula, createWorkbench } from "./formulas";
import { AppSchema, tables } from "./local/schema";
import * as local from "./local/schema";
import type { LocalDb } from "./materials";

const ME = "11111111-1111-4111-8111-111111111111";
const BERGAMOT = "aaaaaaaa-0000-4000-8000-000000000001";
let copy: PowerSyncDatabase;
let db: LocalDb;
let folder: string;

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), "perfumeria-v3-continue-"));
  copy = new PowerSyncDatabase({ schema: AppSchema, database: { dbFilename: "continue.sqlite", dbLocation: folder } });
  db = wrapPowerSyncWithDrizzle(copy, { schema: tables });
  await db.insert(local.materials).values({ id: BERGAMOT, ownerId: null, name: "Bergamot", kind: "base", solvent: false, aliases: [], otherCas: [], disputedFields: [] });
});

afterAll(async () => {
  await copy.close();
  rmSync(folder, { recursive: true, force: true });
});

describe("continue in a new formula (V3-125)", () => {
  it("keeps the mix as a material and pours it, as one block, into a new formula with the mass said", async () => {
    const bench = await createWorkbench(db, ME, { name: "Nit" });
    const other = await createWorkbench(db, ME, { name: "Other" });
    const f = await createFormula(db, ME, { name: "Ylang trial", workbenchId: bench });
    await addEvent(db, ME, f, { kind: "add", materialId: BERGAMOT, massUg: 100_000n, fraction: Ratio.ONE, diluentId: null });
    const next = await continueInNewFormula(db, ME, f, { name: "Ylang trial +", blockName: "Ylang trial (mix)", workbenchId: other, massUg: 60_000n });
    const [made] = await db.select().from(local.formulas).where(eq(local.formulas.id, next));
    expect(made.workbenchId).toBe(other);
    const events = await db.select().from(local.formulaEvents).where(eq(local.formulaEvents.formulaId, next));
    expect(events.map((e) => [e.kind, e.massUg])).toEqual([["add", "60000"]]);
    const [block] = await db.select().from(local.materials).where(eq(local.materials.id, events[0].materialId!));
    expect([block.kind, block.name, block.sourceFormulaId]).toEqual(["frozen", "Ylang trial (mix)", f]);
  });
});
