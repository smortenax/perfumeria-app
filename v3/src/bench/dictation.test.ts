import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import { spokenBottleChoice } from "../lib/spoken";
import { type BottleChoice, orderedBottles, spokenBottleIn } from "./bottles";

const pct = (p: string) => Ratio.fromDecimal(p).div(Ratio.of(100n));
const b = (id: string, p: string, factory = false): BottleChoice => ({ id, label: `${p} %`, fraction: pct(p), diluents: [{ id: "dpg", share: Ratio.ONE.sub(pct(p)) }], factory });
const said = (text: string, bottles: readonly BottleChoice[]) => {
  const c = spokenBottleChoice(text, bottles.length + 1);
  const r = c ? spokenBottleIn(bottles, c) : null;
  return r === null || r === "neat" ? r : r.id;
};

describe("a bottle said aloud in the add bar (2026-12-11, the plan's dictation in the formula)", () => {
  const mine = [b("ten", "10"), b("one", "1"), b("twenty", "20")];
  const madeDiluted = [b("five", "5"), b("factory", "10", true)];

  it("the boxes keep their order: what came made, then yours from strongest to weakest", () => {
    expect(orderedBottles(mine).map((x) => x.id)).toEqual(["twenty", "ten", "one"]);
    expect(orderedBottles(madeDiluted).map((x) => x.id)).toEqual(["factory", "five"]);
  });

  it("a strength takes the closest of yours, never more than twice away", () => {
    expect(said("al diez", mine)).toBe("ten");
    expect(said("al uno por ciento", mine)).toBe("one");
    expect(said("al 18 %", mine)).toBe("twenty");
    expect(said("al cero coma uno", mine)).toBe(null);
  });

  it("«puro» is the material as you have it: neat, or what came made", () => {
    expect(said("puro", mine)).toBe("neat");
    expect(said("puro", madeDiluted)).toBe("factory");
    expect(said("de fábrica", madeDiluted)).toBe("factory");
    expect(said("de fábrica", mine)).toBe(null);
  });

  it("by its place, as the boxes show it: «neat» first when nothing came made", () => {
    expect(said("el primero", mine)).toBe("neat");
    expect(said("el dos", mine)).toBe("twenty");
    expect(said("el primero", madeDiluted)).toBe("factory");
  });
});
