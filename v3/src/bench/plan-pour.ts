import { Ratio } from "../core/arith/ratio";
import type { Change } from "../core/model/formula";
import { DILUENTS, type Material } from "../core/model/material";
import type { BottleChoice } from "./bottles";
import { newId } from "./state";

/**
 * A pour from the plan's steps (V3-125): the material from one of your bottles, as the add bar would pour it from that
 * bottle (its strength and its diluents, the first taking what is left), or as you have it, neat, when `bottle` is null.
 * null when the bottle is not one the bar knows (bottles.ts leaves those out): then the step goes through the add bar.
 */
export function pourOf(material: Material, massUg: bigint, bottle: BottleChoice | null, bottleId: string | null): Change | null {
  if (bottleId === null) return { kind: "add", id: newId(), material, massUg, fraction: Ratio.ONE, diluent: null };
  if (!bottle || bottle.diluents.length === 0) return null;
  const [first, second, ...more] = bottle.diluents.map((d) => ({ material: DILUENTS[d.id] as Material, fraction: d.share }));
  return {
    kind: "add",
    id: newId(),
    material,
    massUg,
    fraction: bottle.fraction,
    diluent: first.material,
    ...(second ? { secondDiluent: second } : {}),
    ...(more.length ? { moreDiluents: more } : {}),
  };
}
