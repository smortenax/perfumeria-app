import { describe, expect, it } from "vitest";
import { Ratio } from "../core/arith/ratio";
import type { Dilution } from "../db/catalog";
import { labelCode, parseLabelCode } from "./code";
import { dilutionLabel, trialLabel, type LabelMaterial } from "./content";
import { fitText, layoutFor } from "./layout";
import { tapeOf, TAPES } from "./media";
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
  it("says material, strength in its diluents, CAS and date", () => {
    expect(dilutionLabel((id) => materials.get(id), "berg", bottle({ diluents: [dil("dpg")] }))).toEqual({
      code: "PF1:D:3F2A9C1E7B4D4E8A9F102C3D4E5F6A7B",
      title: "Bergamot",
      strength: "10 % in DPG",
      footer: "CAS 8007-75-8 · 2026-11-18",
      cas: "8007-75-8",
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
  it("with the bottle weighed full, says the day, the full weight and the tare instead of the CAS", () => {
    const at = (w: Parameters<typeof dilutionLabel>[3]) => dilutionLabel((id) => materials.get(id), "berg", bottle({ diluents: [dil("dpg")] }), w).footer;
    expect(at({ fullUg: 23_456_000n, tareUg: 12_345_000n })).toBe("2026-11-18 · Full 23.456 g · Tare 12.345 g");
    expect(at({ fullUg: 23_456_000n, tareUg: null })).toBe("2026-11-18 · Full 23.456 g");
    expect(at(null)).toBe("CAS 8007-75-8 · 2026-11-18");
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
