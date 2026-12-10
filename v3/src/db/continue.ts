import { addEvent, createFormula, freezeFormula } from "./formulas";
import type { LocalDb } from "./materials";
import { Ratio } from "../core/arith/ratio";

/**
 * «Continue in a new formula» (V3-125; the user, 2026-12-10: mandar la mezcla actual a una fórmula nueva con la cantidad
 * que se añade): the mix as it is now is kept as a material (a frozen formula, V3-49, so later changes to it do not change
 * it) and poured, as one block, into a new formula of yours with the mass you say. Returns the new formula's id.
 */
export async function continueInNewFormula(
  db: LocalDb,
  ownerId: string,
  formulaId: string,
  input: { readonly name: string; readonly blockName: string; readonly workbenchId: string; readonly massUg: bigint },
): Promise<string> {
  if (input.massUg <= 0n) throw new RangeError("a pour weighs above 0");
  const block = await freezeFormula(db, ownerId, formulaId, { name: input.blockName });
  const id = await createFormula(db, ownerId, { name: input.name, workbenchId: input.workbenchId });
  await addEvent(db, ownerId, id, { kind: "add", materialId: block, massUg: input.massUg, fraction: Ratio.ONE, diluentId: null });
  return id;
}
