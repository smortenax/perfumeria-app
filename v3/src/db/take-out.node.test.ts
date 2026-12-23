import { wrapPowerSyncWithDrizzle } from "@powersync/drizzle-driver";
import { PowerSyncDatabase } from "@powersync/node";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { compose } from "../core/compose";
import { addEvent, copyFormula, createFormula, createWorkbench, freezeFormula, loadFormula, updateFormula } from "./formulas";
import { AppSchema, tables } from "./local/schema";
import * as local from "./local/schema";
import { loadCatalog, type LocalDb } from "./materials";
import { addStep, CannotTakeOut, takenOf, transfersOf, twinOf } from "./take-out";
import { uuidv7 } from "./uuid7";

const ME = "11111111-1111-4111-8111-111111111111";
const [A, B, DPG] = ["aaaaaaaa-0000-4000-8000-000000000001", "aaaaaaaa-0000-4000-8000-000000000002", "aaaaaaaa-0000-4000-8000-000000000003"];
let copy: PowerSyncDatabase;
let db: LocalDb;
let folder: string;

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), "perfumeria-v3-take-out-"));
  copy = new PowerSyncDatabase({ schema: AppSchema, database: { dbFilename: "take-out.sqlite", dbLocation: folder } });
  db = wrapPowerSyncWithDrizzle(copy, { schema: tables });
  for (const [id, name] of [[A, "Tobacco"], [B, "Cardamom"], [DPG, "DPG"]]) await db.insert(local.materials).values({ id, ownerId: null, name, kind: "molecule", solvent: id === DPG, aliases: [], otherCas: [], disputedFields: [] });
});

afterAll(async () => {
  await copy.close();
  rmSync(folder, { recursive: true, force: true });
});

describe("a formula poured into another comes out of its own bottle (V3-147)", () => {
  let mother: string;
  let here: string;
  let block: string;
  const pour = (materialId: string, massUg: bigint) => ({ kind: "add", materialId, massUg, fraction: Ratio.ONE, diluentId: null }) as const;
  const catalog = () => loadCatalog(db, ME);
  const formula = async (id: string) => loadFormula(db, await catalog(), ME, id);
  const total = async (id: string) => compose(await formula(id)).totalUg.toString();
  const step = async (event: Parameters<typeof addStep>[4], from?: string) => addStep(db, await catalog(), ME, here, event, uuidv7(), from ?? null);

  beforeEach(async () => {
    const bench = await createWorkbench(db, ME, { name: "Luis" });
    mother = await createFormula(db, ME, { name: "Desde arriba", workbenchId: bench });
    await addEvent(db, ME, mother, pour(A, 750_000n));
    await addEvent(db, ME, mother, pour(B, 250_000n));
    block = await freezeFormula(db, ME, mother, { name: "Desde arriba" });
    here = await createFormula(db, ME, { name: "Luis", workbenchId: bench });
  });

  it("goes in here and comes out there, with the mother's proportions as they were", async () => {
    await step(pour(block, 200_000n), mother);
    expect(await total(here)).toBe("200000");
    const lines = compose(await formula(mother)).lines.map((l) => l.massUg.toString());
    expect(lines).toEqual(["600000", "200000"]);
  });

  it("without the switch, the mother is not touched", async () => {
    await step(pour(block, 200_000n));
    expect(await total(mother)).toBe("1000000");
  });

  it("undoing gives it back, redoing takes it out again, and so on", async () => {
    const p = await step(pour(block, 200_000n), mother);
    const undo = await step({ kind: "remove", target: p });
    expect(await total(mother)).toBe("1000000");
    const redo = await step({ kind: "remove", target: undo });
    expect(await total(mother)).toBe("800000");
    await step({ kind: "remove", target: redo });
    expect(await total(mother)).toBe("1000000");
  });

  it("a corrected mass is corrected there, also when the correction is undone", async () => {
    const p = await step(pour(block, 200_000n), mother);
    const fix = await step({ kind: "set_mass", target: p, massUg: 300_000n });
    expect(await total(mother)).toBe("700000");
    await step({ kind: "remove", target: fix });
    expect(await total(mother)).toBe("800000");
  });

  it("counts what came before as it stands, and what was added to the mother afterwards stays", async () => {
    const first = (await formula(mother)).history[0].id;
    const p = await step(pour(block, 200_000n), mother);
    await addEvent(db, ME, mother, pour(B, 100_000n));
    await addEvent(db, ME, mother, { kind: "set_mass", target: first, massUg: 950_000n });
    await step({ kind: "set_mass", target: p, massUg: 300_000n });
    // 1.2 g before, 0.3 g out, 0.1 g added later.
    expect(await total(mother)).toBe("1000000");
  });

  it("two transfers from one mother: undoing the first gives back only the first", async () => {
    const p = await step(pour(block, 200_000n), mother);
    await step(pour(block, 100_000n), mother);
    expect(await total(mother)).toBe("700000");
    await step({ kind: "remove", target: p });
    expect(await total(mother)).toBe("900000");
  });

  it("correcting the mother herself keeps what each transfer took; a reweighing by hand holds the bottle", async () => {
    const first = (await formula(mother)).history[0].id;
    await step(pour(block, 200_000n), mother);
    await addStep(db, await catalog(), ME, mother, { kind: "set_mass", target: first, massUg: 950_000n });
    expect(await total(mother)).toBe("1000000");
    const p = await step(pour(block, 100_000n), mother);
    await addEvent(db, ME, mother, { kind: "reweigh", grossUg: 880_000n, tareUg: 0n });
    await step({ kind: "remove", target: p });
    expect(await total(mother)).toBe("880000");
  });

  it("poured diluted, only the formula's part comes out", async () => {
    await step({ kind: "add", materialId: block, massUg: 500_000n, fraction: Ratio.of(1n, 10n), diluentId: DPG }, mother);
    expect(await total(mother)).toBe("950000");
    expect(takenOf(15n, Ratio.of(1n, 10n))).toBe(2n);
  });

  it("asking for all there is, or from a locked mother, writes neither step", async () => {
    await expect(step(pour(block, 1_000_000n), mother)).rejects.toThrow(CannotTakeOut);
    await updateFormula(db, ME, mother, { markers: ["locked"] });
    await expect(step(pour(block, 1_000n), mother)).rejects.toThrow("locked");
    expect((await formula(here)).history).toEqual([]);
    expect((await formula(mother)).history.length).toBe(2);
  });

  it("each end says the other, and a copy of the formula leaves the mother alone", async () => {
    const p = await step(pour(block, 200_000n), mother);
    expect(twinOf(twinOf(p))).toBe(p);
    const names = new Map([[mother, "Desde arriba"], [here, "Luis"]]);
    expect([...(await transfersOf(db, ME, (await formula(here)).history, names))]).toEqual([[p, "Desde arriba"]]);
    expect([...(await transfersOf(db, ME, (await formula(mother)).history, names))]).toEqual([[twinOf(p), "Luis"]]);
    const twin = await copyFormula(db, ME, here, { name: "Luis v2", asVersion: true });
    const poured = (await formula(twin)).history[0].id;
    await addStep(db, await catalog(), ME, twin, { kind: "remove", target: poured });
    expect(await total(mother)).toBe("800000");
  });
});
