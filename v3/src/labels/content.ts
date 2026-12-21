import type { Dilution } from "../db/catalog";
import { decimal } from "../format/numbers";
import { Ratio } from "../core/arith/ratio";
import { shortName } from "../dilution/grid";
import { gramsText } from "../format/mass";
import { labelCode } from "./code";

/** What a material lends a label. */
export interface LabelMaterial {
  readonly name: string;
  readonly abbreviation: string | null;
  readonly cas: string | null;
  /** The shop it came from, which your versions carry at the end of their name («Oxophorone, Perfumiarz»). */
  readonly supplier?: string | null;
  /** Who makes it. */
  readonly house?: string | null;
}

/** One label, before it is drawn: its QR code and what it says (V3-110, V3-140). */
export interface LabelContent {
  readonly code: string;
  /** Only the name that identifies the material («Oxophorone»), to be read from afar. */
  readonly title: string;
  /** «10 % in DPG», «2 % in Ethanol + DPG», «Pure». */
  readonly strength: string;
  /** «2026-12-21 · Sigma Aldrich · 4-oxoisophorone»: the day, the maker, the technical name. What is unknown is left out, never guessed. */
  readonly footer: string;
  /** The day it was made, or «» when unknown. */
  readonly date: string;
}

/** What kind of product it is («essential oil», «absoluto»), which goes with the small print, not in the big name (V3-141). */
const KIND = "essential oil|oil|EO|absolute|resinoid|aceite esencial|aceite|absoluto|resinoide|esencia|tincture|tintura";
const KIND_LAST = new RegExp(`^(.*?\\S)\\s+(${KIND})$`, "i");
const KIND_FIRST = new RegExp(`^(${KIND})\\s+(?:de|of)\\s+(\\S.*)$`, "i");
const KIND_DETAIL = new RegExp(`^(?:${KIND}|extracto|extract|co2 extract)(?:[\\s,]|$)`, "i");
/** The diluent of the bottle it came in («Meta Cresol 10% (DPG)»): it is not this bottle's, so it is not printed. */
const FACTORY_DILUENT = /^(?:DPG|IPM|TEC|DEP|PG|BB|ethanol|etanol)$/i;
/** «Essential Oil» as «essential oil»; «EO» stays. */
const lower = (kind: string): string => (kind === kind.toUpperCase() ? kind : kind.toLowerCase());
/** Whether a detail of a name says what kind of product it is («aceite esencial de corteza», «tintura comercial»). */
export const isKind = (detail: string): boolean => KIND_DETAIL.test(detail);

/** A material's name in parts: what identifies it, and what only describes it («4-oxoisophorone», «aceite esencial»). */
export interface NameParts {
  readonly title: string;
  readonly details: readonly string[];
}

/**
 * Splits a material's name for its label (V3-140; the user, 2026-12-21: «el nombre que lo identifica lo más grande
 * posible»). «Oxophorone (4-oxoisophorone), Perfumiarz» is «Oxophorone» and «4-oxoisophorone»: the shop goes, and so
 * does the strength it came at (the user, 2026-12-01: «no es Cinamalva al 50% al 10% de PG, es Cinamalva al 10% de
 * PG»). The kind of product goes first among the details (the user, 2026-12-21: «si es aceite esencial y todas estas
 * cosas … se pone abajo»). Brackets that belong to a chemical name, «(R)-(+)-pulegone», stay. The name in the data does not change.
 */
export function nameParts(m: LabelMaterial): NameParts {
  let name = m.name.trim();
  const shop = m.supplier?.trim();
  if (shop && name.toLowerCase().endsWith(`, ${shop.toLowerCase()}`)) name = name.slice(0, -shop.length - 2).trim();
  const details: string[] = [];
  let title = name.replace(/\s+\(([^()]*)\)(?=[\s,]|$)/g, (_, inside: string) => {
    if (inside.trim()) details.push(inside.trim());
    return "";
  });
  const comma = title.indexOf(", ");
  if (comma > 0) {
    details.push(title.slice(comma + 2).trim());
    title = title.slice(0, comma);
  }
  const last = KIND_LAST.exec(title.trim());
  const first = last ? null : KIND_FIRST.exec(title.trim());
  if (last) {
    title = last[1];
    details.unshift(lower(last[2]));
  } else if (first) {
    title = first[2][0].toUpperCase() + first[2].slice(1);
    details.unshift(lower(first[1]));
  }
  const shown = details.filter((x) => !FACTORY_DILUENT.test(x)).sort((a, b) => Number(isKind(b)) - Number(isKind(a)));
  const bare = title
    .replace(/\s*\d+(?:[.,]\d+)?\s*%(?:\s+(?:in\s+)?[A-Za-z]{2,4}\b)?/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { title: bare || title.trim() || name, details: shown };
}

/** The materials' details by title, to tell apart two that would carry the same name. */
export type SameNames = ReadonlyMap<string, readonly (readonly string[])[]>;

export function sameNames(materials: Iterable<LabelMaterial>): SameNames {
  const map = new Map<string, (readonly string[])[]>();
  for (const m of materials) {
    const { title, details } = nameParts(m);
    const key = title.toLowerCase();
    map.set(key, [...(map.get(key) ?? []), details]);
  }
  return map;
}

/** A maker or shop without its notes («Olfatorium (kit de iniciación)», «Firmenich (dsm-firmenich), code 974656»), on one line. */
const plainName = (x: string | null | undefined): string => x?.trim().split(/\s+\(|,|\s+[—·]\s+|\s*\n/)[0].replace(/^[—-]$/, "").trim() ?? "";

/** Who makes it; if unknown, the shop. */
const makerOf = (m: LabelMaterial): string => plainName(m.house) || plainName(m.supplier);

/**
 * The label of one bottle of yours (V3-140): its material's name alone, its strength and diluents, and small, the day it
 * was made, the maker and the technical name. Two of your materials with one name («Olíbano (Omán)», «Olíbano
 * (Boswellia sacra)») keep in the big name the detail that tells them apart (`same`). The full weight and the
 * tare are not printed: they are kept in the bottle's note.
 */
export function dilutionLabel(materialOf: (id: string) => LabelMaterial | undefined, materialId: string, d: Dilution, same?: SameNames): LabelContent {
  const material = materialOf(materialId);
  const diluents = d.diluents.length > 0 ? d.diluents.map((x) => shortName(materialOf(x.diluentId))).join(" + ") : (d.solvent?.trim() ?? "");
  const pct = labelPercent(d.fraction, d.label);
  const pure = diluents === "" && d.fraction.num === d.fraction.den;
  const { title, details } = material ? nameParts(material) : { title: "—", details: [] };
  const others = same?.get(title.toLowerCase()) ?? [];
  const apart = details.find((x) => others.some((o) => !o.includes(x)));
  return {
    code: labelCode("dilution", d.id),
    title: apart ? `${title} ${apart}` : title,
    strength: pure ? "Pure" : diluents ? `${pct} in ${diluents}` : pct,
    footer: [d.madeOn, material ? makerOf(material) : null, details.filter((x) => x !== apart && x !== makerOf(material!)).join(", ")].filter((x): x is string => !!x).join(" · "),
    date: d.madeOn ?? "",
  };
}

/**
 * A bottle's strength as its label prints it (the user, 2026-11-24: «el % de impresion se hace con el
 * valor redondeado con 2 unidades de valor nominal 10%, 15%, 30%... solo decimal en el caso que sea
 * numeros muy pequeños como cuando hay 1,5% o 2.3%»): the percentage you made it at when it is close to
 * what was weighed, otherwise what was weighed; from 10 % up, a whole number («10 %», «15 %», «47 %»);
 * below, two figures («1.5 %», «2.3 %», «0.25 %»), with no trailing zero («1 %»). Never zero (§1.2).
 */
export function labelPercent(fraction: Ratio, label: string | null): string {
  const real = Number(decimal(fraction.mul(Ratio.of(100)), 6));
  const given = label?.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1];
  const typed = given === undefined ? NaN : Number(given.replace(",", "."));
  const close = real >= 1 ? Math.max(0.5, real * 0.1) : real * 0.2;
  const value = typed > 0 && Math.abs(typed - real) <= close ? typed : real;
  if (value >= 10) return `${Math.round(value)} %`;
  return `${Number(value.toPrecision(2))} %`;
}

/** A label as the text kept to print it (jobs.ts): name and strength, then the small print. `placeLabel` takes it apart again. */
export const linesOf = (l: LabelContent): { big: string; small: string } => ({ big: `${l.title} · ${l.strength}`, small: l.footer });

/** What a test of a formula lends its label: its name, the day it is made, what it weighs and its strength. */
export interface TrialInfo {
  readonly name: string;
  /** The day the test is made («2026-11-26»). */
  readonly day: string;
  /** The test bottle's weight in micrograms: the final batch when there is one, otherwise what was poured. */
  readonly massUg: bigint | null;
  /** The concentrate's share of the final batch (working ÷ final), when both are set and it is below 100 %. */
  readonly concentration: Ratio | null;
}

/**
 * The label of a test of a formula (the user, 2026-11-26: «diseñar una etiqueta para cuando se hagan
 * pruebas de perfumes asi se puede desde la formulacion sacar etiqueta»), in the two lines the P15
 * prints: the formula and its strength big («Lejía v3 · 20 %»), the day and the weight small
 * («Test 2026-11-26 · 10.000 g»). What is not known is left out, never guessed (§1.2).
 * Session's proposal: the user can change both lines before printing.
 */
export function trialLabel(x: TrialInfo): { big: string; small: string } {
  const name = x.name.trim() || "—";
  const strong = x.concentration && x.concentration.sign() > 0 && x.concentration.lt(Ratio.ONE) ? labelPercent(x.concentration, null) : null;
  return {
    big: strong ? `${name} · ${strong}` : name,
    small: [`Test ${x.day}`, x.massUg && x.massUg > 0n ? `${gramsText(x.massUg)} g` : null].filter((s): s is string => !!s).join(" · "),
  };
}
