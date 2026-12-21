import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Dilution } from "../db/catalog";
import { labelCode, parseLabelCode } from "./code";
import { dilutionLabel, nameParts, sameNames, trialLabel, type LabelMaterial } from "./content";
import { fitText, labelText, layoutFor, placeLabel, WEIGHTS, type Measure } from "./layout";
import { printDots, tapeOf, TAPES } from "./media";
import { qrMatrix } from "./qr";

const ID = "3f2a9c1e-7b4d-4e8a-9f10-2c3d4e5f6a7b";

describe("label code (V3-110)", () => {
  it("names a bottle in a short code and reads back its id", () => {
    const code = labelCode("dilution", ID);
    expect(code).toBe("PF1:D:3F2A9C1E7B4D4E8A9F102C3D4E5F6A7B");
    expect(parseLabelCode(code)).toEqual({ kind: "dilution", id: ID });
    expect(parseLabelCode(` ${labelCode("material", ID)}\n`)).toEqual({ kind: "material", id: ID });
  });
  it("keeps an id that is not a UUID as it is, and ignores codes that are not ours", () => {
    expect(parseLabelCode(labelCode("material", "m-0042"))).toEqual({ kind: "material", id: "m-0042" });
    expect(parseLabelCode("https://example.com")).toBeNull();
    expect(parseLabelCode("PF1:X:abc")).toBeNull();
  });
  it("fits a bottle's code in a version 2 QR (25 modules), so it prints at 3 dots a module on 12 mm", () => {
    expect(qrMatrix(labelCode("dilution", ID)).length).toBe(25);
    const layout = layoutFor(tapeOf("GAP_12X40"), 25);
    expect(layout.qr.module).toBe(3);
    expect(layout.qr.y + layout.qr.side).toBeLessThanOrEqual(layout.height);
    expect(layout.width).toBe(296); // 37 mm on a 40 mm label: the print stays clear of the gap.
    expect(layout.text.width).toBeGreaterThan(170); // 3 mm less than before: the print now stops short of the gap.
  });
});

const materials = new Map<string, LabelMaterial>([
  ["berg", { name: "Bergamot (FCF)", abbreviation: "Brg", cas: "8007-75-8" }],
  ["dpg", { name: "DPG (dipropylene glycol)", abbreviation: "Dipr", cas: "25265-71-8" }],
  ["eth", { name: "Ethanol", abbreviation: null, cas: "64-17-5" }],
  ["myst", { name: "Mystery base", abbreviation: null, cas: null }],
  ["cin", { name: "Cinnamalva 50% (DPG)", abbreviation: null, cas: "1885-38-7" }],
  ["hyd", { name: "Hydroxyambran 50% IPM", abbreviation: null, cas: null }],
  ["c12", { name: "Aldehyde C-12 MNA 10 %", abbreviation: null, cas: null }],
]);
const bottle = (over: Partial<Dilution>): Dilution => ({
  id: ID, fraction: Ratio.of(1n, 10n), solvent: null, madeOn: "2026-11-18", description: null, label: "al 10 %",
  materialMassUg: null, sourceDilutionId: null, archivedAt: null, diluents: [], ...over,
});
const dil = (diluentId: string) => ({ id: diluentId, diluentId, massUg: null, fraction: Ratio.of(9n, 10n) });

describe("dilution label content", () => {
  it("says the name alone, its strength in its diluents, and small the day and what describes it", () => {
    expect(dilutionLabel((id) => materials.get(id), "berg", bottle({ diluents: [dil("dpg")] }))).toEqual({
      code: "PF1:D:3F2A9C1E7B4D4E8A9F102C3D4E5F6A7B",
      title: "Bergamot",
      strength: "10 % in DPG",
      footer: "2026-11-18 · FCF",
      date: "2026-11-18",
    });
    expect(dilutionLabel((id) => materials.get(id), "berg", bottle({ diluents: [dil("eth"), dil("dpg")] })).strength).toBe("10 % in Ethanol + DPG");
  });
  it("leaves out what is unknown and says «Pure» for an undiluted bottle", () => {
    const pure = dilutionLabel((id) => materials.get(id), "myst", bottle({ fraction: Ratio.of(1n), label: null, madeOn: null }));
    expect(pure.strength).toBe("Pure");
    expect(pure.footer).toBe("");
    expect(dilutionLabel((id) => materials.get(id), "berg", bottle({ solvent: "DPG" })).strength).toBe("10 % in DPG");
  });
  it("names the material without the % of the bottle it came in: one % on the label, the bottle's own", () => {
    const of = (id: string) => dilutionLabel((x) => materials.get(x), id, bottle({ diluents: [dil("dpg")] }));
    expect(of("cin")).toMatchObject({ title: "Cinnamalva", strength: "10 % in DPG" });
    expect(of("hyd").title).toBe("Hydroxyambran");
    expect(of("c12").title).toBe("Aldehyde C-12 MNA");
    expect(of("berg").title).toBe("Bergamot");
  });
  it("puts the shop out of the name, the maker and the technical name small (V3-140)", () => {
    const oxo = { name: "Oxophorone (4-oxoisophorone), Perfumiarz", abbreviation: null, cas: null, supplier: "Perfumiarz", house: "Sigma Aldrich" };
    expect(dilutionLabel((id) => (id === "oxo" ? oxo : materials.get(id)), "oxo", bottle({ diluents: [dil("eth")] }))).toMatchObject({
      title: "Oxophorone",
      footer: "2026-11-18 · Sigma Aldrich · 4-oxoisophorone",
    });
    const noHouse = dilutionLabel(() => ({ ...oxo, house: null }), "oxo", bottle({ madeOn: null }));
    expect(noHouse.footer).toBe("Perfumiarz · 4-oxoisophorone");
    expect(dilutionLabel(() => ({ ...oxo, house: "Firmenich (dsm-firmenich), code 974656" }), "oxo", bottle({ madeOn: null })).footer).toBe("Firmenich · 4-oxoisophorone");
  });
  it("prints the maker and the shop without their notes", () => {
    const of = (m: Partial<LabelMaterial>) => dilutionLabel(() => ({ name: "Limón", abbreviation: null, cas: null, ...m }), "l", bottle({ madeOn: null })).footer;
    expect(of({ supplier: "Olfatorium (kit de iniciación)" })).toBe("Olfatorium");
    expect(of({ house: "Symrise\nSymrise" })).toBe("Symrise");
    expect(of({ house: "—", supplier: "PCW" })).toBe("PCW");
  });
  it("splits a name into what identifies it and what describes it", () => {
    const parts = (name: string, supplier: string | null = null) => nameParts({ name, abbreviation: null, cas: null, supplier });
    expect(parts("Petitgrain bigarade, aceite esencial, Perfumiarz", "Perfumiarz")).toEqual({ title: "Petitgrain bigarade", details: ["aceite esencial"] });
    expect(parts("Lavandula hybrida (flower, lavandin extra), essential oil")).toEqual({ title: "Lavandula hybrida", details: ["essential oil", "flower, lavandin extra"] });
    expect(parts("Clary sage essential oil, Perfumiarz", "Perfumiarz")).toEqual({ title: "Clary sage", details: ["essential oil"] });
    expect(parts("Cedarwood Virginia oil, rectified")).toEqual({ title: "Cedarwood Virginia", details: ["oil", "rectified"] });
    expect(parts("Absoluto de Tabaco")).toEqual({ title: "Tabaco", details: ["absoluto"] });
    expect(parts("Meta Cresol 10% (DPG)")).toEqual({ title: "Meta Cresol", details: [] });
    expect(parts("(R)-(+)-pulegone")).toEqual({ title: "(R)-(+)-pulegone", details: [] });
    expect(parts("Terranol")).toEqual({ title: "Terranol", details: [] });
  });
  it("keeps in the big name what tells apart two of your materials of one name", () => {
    const oman = { name: "Olíbano (Omán), aceite esencial", abbreviation: null, cas: null };
    const sacra = { name: "Olíbano (Boswellia sacra), aceite esencial", abbreviation: null, cas: null };
    const of = (list: LabelMaterial[]) => dilutionLabel(() => oman, "o", bottle({}), sameNames(list));
    expect(of([oman, sacra])).toMatchObject({ title: "Olíbano Omán", footer: "2026-11-18 · aceite esencial" });
    expect(of([oman, { ...oman }]).title).toBe("Olíbano");
  });
});

describe("where a label's text goes (V3-140)", () => {
  const measure: Measure = (text, size) => ({ width: text.length * size * 0.55, up: size * 0.72, down: size * 0.2 });
  const place = (big: string, small: string, tape = "GAP_12X40") => placeLabel(labelText(big, small), printDots(tapeOf(tape)), 96, measure);
  const by = (p: ReturnType<typeof place>, weight: number) => p.texts.filter((x) => x.weight === weight);

  it("reads the kept lines back in parts, also those kept before", () => {
    expect(labelText("Oxophorone · 2 % in Ethanol", "2026-12-21 · Sigma Aldrich · 4-oxoisophorone")).toEqual({
      name: "Oxophorone", strength: "2 % in Ethanol", left: "2026-12-21", maker: "Sigma Aldrich", detail: "4-oxoisophorone",
    });
    expect(labelText("Wool · 10 %", "CAS 91079-01-5 · 2026-11-24")).toMatchObject({ left: "2026-11-24", maker: "CAS 91079-01-5" });
    expect(labelText("Lejía v3", "Test 2026-11-26 · 10.000 g")).toMatchObject({ name: "Lejía v3", strength: "", left: "Test 2026-11-26", maker: "10.000 g" });
    expect(labelText("Neroli", "")).toEqual({ name: "Neroli", strength: "", left: "", maker: "", detail: "" });
  });
  it("gives the name the most room and the strength about half its size", () => {
    const p = place("Terranol · 2 % in Ethanol", "2026-12-21 · Symrise");
    const [name] = by(p, WEIGHTS.name);
    const [strength] = by(p, WEIGHTS.strength);
    expect(name.size).toBeGreaterThan(40);
    expect(strength.size / name.size).toBeGreaterThanOrEqual(0.45);
    expect(strength.size / name.size).toBeLessThanOrEqual(0.66);
    expect(by(p, WEIGHTS.small).map((x) => [x.text, x.align])).toEqual([["2026-12-21", "left"], ["Symrise", "right"]]);
    expect(p.cut).toBe(false);
  });
  it("splits a long name in two lines when that makes it bigger", () => {
    expect(by(place("Dimethyl hydroquinone extra · 1 % in Ethanol", "2026-12-21 · Sigma"), WEIGHTS.name).length).toBe(2);
  });
  it("puts the % beside a name that leaves a blank, and not under one that fills its line (V3-141)", () => {
    const right = (big: string) => by(place(big, "2026-12-21 · Firmenich"), WEIGHTS.strength).map((x) => [x.text, x.align]);
    expect(right("Cedarwood Virginia · 10 % in Ethanol")).toEqual([["10 %", "right"], ["in Ethanol", "right"]]);
    expect(right("Cade · 10 % in DPG")).toEqual([["10 %", "right"], ["in DPG", "right"]]);
    expect(right("Tabanon · 10 % in Ethanol")).toEqual([["10 % in Ethanol", "left"]]);
  });
  it("lets the % grow where a short first line leaves room, and not where it does not", () => {
    const share = (big: string) => {
      const p = place(big, "2026-12-21 · Firmenich");
      return by(p, WEIGHTS.strength)[0].size / by(p, WEIGHTS.name)[0].size;
    };
    expect(share("Dimethyl hydroquinone · 2 % in Ethanol")).toBeGreaterThan(1);
    expect(share("Cedarwood Virginia · 10 % in Ethanol")).toBeLessThan(1);
  });
  it("breaks a name after a long prefix, never after «de»", () => {
    const lines = (big: string) => by(place(big, "2026-12-21 · Symrise"), WEIGHTS.name).map((x) => x.text);
    expect(lines("Gamma-valerolactona · Pure")).toEqual(["Gamma-", "valerolactona"]);
    expect(lines("Acetato de bencilo · Pure")).toEqual(["Acetato", "de bencilo"]);
  });
  it("keeps the kind of product whole and cuts the maker for it", () => {
    const small = by(place("Olíbano · 10 % in Ethanol", "2026-12-21 · Harrison Joseph · aceite, enebro"), WEIGHTS.small).map((x) => x.text);
    expect(small[1]).toMatch(/^Harr.*… · aceite$/);
  });
  it("never spills or overlaps, on any tape; the name and the day are never cut for the technical name", () => {
    const names = ["PADMA", "Oxophorone", "Dimethyl hydroquinone", "Aldehído alfa-hexil cinámico", "Methyl beta-naphthyl ketone"];
    for (const tape of TAPES) for (const name of names) for (const strength of ["Pure", "0.1 % in Ethanol + IPM"]) {
      const width = printDots(tape);
      const { texts } = place(`${name} · ${strength}`, "2026-12-21 · Sigma Aldrich · phenylacetaldehyde dimethyl acetal", tape.id);
      expect(texts.filter((x) => x.weight === WEIGHTS.name).map((x) => x.text).join(" ").replace("- ", "-")).toBe(name);
      expect(texts.some((x) => x.text === "2026-12-21")).toBe(true);
      const boxes = texts.map((x) => {
        const m = measure(x.text, x.size, x.weight);
        const left = x.align === "left" ? x.x : x.x - m.width;
        return { left, right: left + m.width, top: x.baseline - m.up, bottom: x.baseline + m.down };
      });
      for (const b of boxes) {
        expect(b.left).toBeGreaterThanOrEqual(23.9);
        expect(b.right).toBeLessThanOrEqual(width - 23.9);
        expect(b.top).toBeGreaterThanOrEqual(0);
        expect(b.bottom).toBeLessThanOrEqual(96);
      }
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
        const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
        expect(apart, `${tape.id} ${name}`).toBe(true);
      }));
    }
  });
});

describe("text fitting", () => {
  const measure = (text: string, size: number) => text.length * size * 0.5;
  it("takes the largest size that fits, and cuts with «…» below the smallest", () => {
    expect(fitText("Bergamot", 100, 28, 16, measure)).toEqual({ text: "Bergamot", size: 25 });
    const cut = fitText("Labdanum absolute cistus ladaniferus", 100, 28, 16, measure);
    expect(cut.size).toBe(16);
    expect(cut.text.endsWith("…")).toBe(true);
    expect(measure(cut.text, 16)).toBeLessThanOrEqual(100);
  });
  it("lays out every tape of the P15 with room for text", () => {
    for (const tape of TAPES) expect(layoutFor(tape, 25).text.width).toBeGreaterThan(90);
  });
});

describe("the P15 driver", () => {
  it("turns a 12 × 40 mm label into an L11 raster job of 96 dots a row", async () => {
    const { WebMarklifePrinter, DEVICES } = await import("@thermal-label/marklife-web");
    const { printLabel } = await import("./printer");
    const sent: Uint8Array[] = [];
    const transport = {
      connected: true,
      write: async (data: Uint8Array) => void sent.push(data),
      read: async () => new Uint8Array(),
      close: async () => {},
    };
    const printer = new WebMarklifePrinter(DEVICES.P15, transport as never, { interChunkDelayMs: 0 });
    const width = 320, height = 96;
    const data = new Uint8Array(width * height * 4).fill(255);
    for (let i = 0; i < 40 * 4; i += 4) data[i] = data[i + 1] = data[i + 2] = 0; // a black stroke
    await printLabel(printer, { width, height, data }, tapeOf("GAP_12X40"));
    const bytes = Uint8Array.from(sent.flatMap((x) => [...x]));
    const enable = bytes.findIndex((b, i) => b === 0x10 && bytes[i + 1] === 0xff && bytes[i + 2] === 0xf1);
    expect(enable).toBeGreaterThanOrEqual(0);
    // GS v 0: 12 bytes a row (96 dots) and 320 rows, the label turned to the head.
    const at = bytes.findIndex((b, i) => b === 0x1d && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x30);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(bytes[at + 4] | (bytes[at + 5] << 8)).toBe(12);
    expect(bytes[at + 6] | (bytes[at + 7] << 8)).toBe(320);
    expect(sent.every((x) => x.length <= 95)).toBe(true);
  });
});

describe("the label test page (two lines, no QR)", () => {
  it("reads one label a line, «big | small», blank lines skipped", async () => {
    const { parseRows } = await import("./LabelTest");
    expect(parseRows("Wool Absolute · 10 % Ethanol | CAS 91079-01-5 · 2026-11-24\n\n  Only big  \n")).toEqual([
      { big: "Wool Absolute · 10 % Ethanol", small: "CAS 91079-01-5 · 2026-11-24" },
      { big: "Only big", small: "" },
    ]);
  });
  it("a 15 mm continuous tape cut at 70 mm: 560 rows of 96 dots", async () => {
    const { WebMarklifePrinter, DEVICES } = await import("@thermal-label/marklife-web");
    const { printLabel } = await import("./printer");
    const sent: Uint8Array[] = [];
    const transport = { connected: true, write: async (d: Uint8Array) => void sent.push(d), read: async () => new Uint8Array(), close: async () => {} };
    const printer = new WebMarklifePrinter(DEVICES.P15, transport as never, { interChunkDelayMs: 0 });
    const tape = tapeOf("CONTINUOUS_15MM_70");
    expect(tape).toMatchObject({ key: "CONTINUOUS_15MM", length: 70, continuous: true });
    const width = 560, height = 96;
    await printLabel(printer, { width, height, data: new Uint8Array(width * height * 4).fill(255) }, tape);
    const bytes = Uint8Array.from(sent.flatMap((x) => [...x]));
    const at = bytes.findIndex((b, i) => b === 0x1d && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x30);
    expect(bytes[at + 4] | (bytes[at + 5] << 8)).toBe(12);
    expect(bytes[at + 6] | (bytes[at + 7] << 8)).toBe(560);
  });
});

describe("test label of a formula (2026-11-26)", () => {
  it("puts the name and its strength big, the day and the weight small", () => {
    const l = trialLabel({ name: "Lejía v3", day: "2026-11-26", massUg: 10_000_000n, concentration: Ratio.of(1, 5) });
    expect(l).toEqual({ big: "Lejía v3 · 20 %", small: "Test 2026-11-26 · 10.000 g" });
  });
  it("leaves out what is not known, and a strength of 100 % (no alcohol yet)", () => {
    expect(trialLabel({ name: "  ", day: "2026-11-26", massUg: null, concentration: null })).toEqual({ big: "—", small: "Test 2026-11-26" });
    expect(trialLabel({ name: "Neroli", day: "2026-11-26", massUg: 0n, concentration: Ratio.ONE }).big).toBe("Neroli");
  });
  it("writes a small strength with two figures", () => {
    expect(trialLabel({ name: "Acorde", day: "2026-11-26", massUg: 2_500_000n, concentration: Ratio.of(3, 200) }).big).toBe("Acorde · 1.5 %");
  });
});
