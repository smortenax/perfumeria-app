import { describe, expect, it } from "vitest";
import { benchFor, benchNameOf } from "./plan-review";

describe("the bench of a plan file (several plans, each to its own bench)", () => {
  it("is named by the file's words up to its version or size", () => {
    expect(benchNameOf("ana-6ml-v2-sin-leche")).toBe("Ana");
    expect(benchNameOf("nit-de-crema-v3-6ml-solo-base")).toBe("Nit de crema");
    expect(benchNameOf("acorde_cerveza")).toBe("Acorde cerveza");
    expect(benchNameOf("20 noches")).toBe("20 noches");
    expect(benchNameOf("")).toBe("");
  });

  it("is yours when one has that name, or only one starts like it, word by word", () => {
    const benches = [{ name: "Ana" }, { name: "Joana" }, { name: "Nit de cau" }, { name: "Nit de cremat" }, { name: "Ángel · v3" }];
    expect(benchFor("ana", benches)?.name).toBe("Ana");
    expect(benchFor("Joana melonina upscale", benches)?.name).toBe("Joana");
    expect(benchFor("Angel", benches)?.name).toBe("Ángel · v3");
    expect(benchFor("Nit de", benches)).toBeNull();
    expect(benchFor("Nit de crema", benches)).toBeNull();
    expect(benchFor("Lola", benches)).toBeNull();
    expect(benchFor("Ana", [{ name: "Ana" }, { name: "ANA" }])).toBeNull();
    expect(benchFor("Ana", [{ name: "Navidad · Ana" }, { name: "Navidad · Lola" }])?.name).toBe("Navidad · Ana");
  });
});
