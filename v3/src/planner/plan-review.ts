import { Ratio } from "../core/arith/ratio";
import type { Catalog } from "../db/catalog";
import type { NewPlanLine } from "../db/plans";
import { normalize, type SearchIndex } from "../db/search";
import { chosenLines, matchPlan, type PlanMatch } from "./plan-match";
import { readXlsxRows } from "../lib/xlsx";
import { bottleOptions } from "./bottles";
import { planFromJson, type PlanFile } from "./plan-json";
import { proposeBottle, templateFromText, withVariant, type ProposedBottle, type TemplateLine } from "./plan-table";

/**
 * What reading a plan file gives before anything is written, shared by «Import a plan» (one file, V3-100) and «Import
 * plans» (several, each to its own bench): its lines matched with your materials and bottles, and what you picked by hand.
 */

export type Picks = ReadonlyMap<number, string | null>;
export const NO_PICKS: Picks = new Map();

/** A JSON object is a plan file; anything else is read as a template table. */
export const isPlanJson = (text: string) => text.trim().startsWith("{");

export function readPlan(text: string, fileName: string | null) {
  if (isPlanJson(text)) return planFromJson(text);
  const r = templateFromText(text, fileName);
  return r.ok ? r : { ok: false as const, problem: r.problem, table: true as const };
}

/** A file as the text a plan is read from: an .xlsx becomes its table, with tabs, as if pasted. */
export async function planFileText(file: File): Promise<string> {
  const xlsx = /\.xlsx$/i.test(file.name) || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (!xlsx) return file.text();
  const rows = await readXlsxRows(await file.arrayBuffer());
  return rows.map((r) => r.map((c) => c.replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");
}

export const planFileName = (name: string) => name.replace(/\.(plan\.json|json|xlsx|csv|tsv|txt)$/i, "");

/** A line's template row, when the plan came as a table. */
export const templateOf = (line: PlanFile["lines"][number]): TemplateLine | undefined => ("template" in line ? (line as TemplateLine) : undefined);

export function reviewPlan(plan: PlanFile, catalog: Catalog, index: SearchIndex, ownerId: string): PlanMatch[] {
  return matchPlan(plan.lines, catalog, index, ownerId).map((m) => {
    const tl = templateOf(m.line);
    return tl ? withVariant(m, tl.template.variant, catalog, index, ownerId) : m;
  });
}

/** A template line's bottle: yours if you picked one for this material, else the proposed one (undefined: none near). */
export function bottleFor(catalog: Catalog, match: PlanMatch, materialId: string, bottles: Picks): ProposedBottle {
  const tl = templateOf(match.line);
  if (!tl) return { dilutionId: undefined, off: false };
  const pick = bottles.get(match.line.index);
  if (pick !== undefined && bottleOptions(catalog, materialId).some((o) => o.id === pick)) return { dilutionId: pick, off: false };
  return proposeBottle(catalog, materialId, tl.template);
}

/** The lines ready to import: with their material and, in a template, with their bottle; the others wait for you. */
export function readyLines(catalog: Catalog, matches: readonly PlanMatch[], chosen: Picks, bottles: Picks) {
  const { lines, repeated } = chosenLines(matches, chosen);
  return { lines: lines.filter((l) => !templateOf(l.match.line) || bottleFor(catalog, l.match, l.materialId, bottles).dilutionId !== undefined), repeated };
}

/**
 * The lines as the plan keeps them. A template line is weighed (V3-124): its parts stay 0 and it counts by what is put of
 * its bottle; `massOf` changes that amount (to go on top of what is weighed).
 */
export function planLines(
  catalog: Catalog,
  lines: ReturnType<typeof readyLines>["lines"],
  bottles: Picks,
  massOf: (massUg: bigint, materialId: string, dilutionId: string | null) => bigint = (massUg) => massUg,
): NewPlanLine[] {
  return lines.map(({ materialId, match }) => {
    const tl = templateOf(match.line);
    if (!tl) return { materialId, parts: match.line.parts!, shape: match.line.shape, groupName: match.line.group };
    const dilutionId = bottleFor(catalog, match, materialId, bottles).dilutionId ?? null;
    const massUg = tl.template.massUg === null ? null : massOf(tl.template.massUg, materialId, dilutionId);
    return { materialId, parts: Ratio.ZERO, shape: null, groupName: match.line.group, massUg, dilutionId };
  });
}

/** The bench a file's name says: its words up to the version or the size («ana-6ml-v2-sin-leche» → «Ana»). */
export function benchNameOf(fileName: string): string {
  const words = fileName.split(/[\s_-]+/).filter((w) => w);
  const end = words.findIndex((w, i) => i > 0 && /^v?\d/i.test(w));
  const name = (end < 0 ? words : words.slice(0, end)).join(" ");
  return name.slice(0, 1).toUpperCase() + name.slice(1);
}

/**
 * Your bench for a name: the one called so, else the only one whose name starts it or that it starts, word by word
 * («Joana» for «Joana melonina»); what a bench has before « · » can be left out («Ana» for «Navidad · Ana»). Two that
 * could be it, none: you choose.
 */
export function benchFor<B extends { readonly name: string }>(name: string, benches: readonly B[]): B | null {
  const wordsOf = (x: string) => normalize(x).split(/[^\p{L}\p{N}]+/u).filter((w) => w);
  const want = wordsOf(name);
  if (want.length === 0) return null;
  const starts = (a: readonly string[], b: readonly string[]) => a.length > 0 && a.length <= b.length && a.every((w, i) => w === b[i]);
  const names = (b: B) => [b.name, b.name.slice(b.name.indexOf(" · ") + 1)].map(wordsOf);
  const same = benches.filter((b) => names(b).some((n) => n.join(" ") === want.join(" ")));
  if (same.length > 0) return same.length === 1 ? same[0] : null;
  const near = benches.filter((b) => names(b).some((n) => starts(n, want) || starts(want, n)));
  return near.length === 1 ? near[0] : null;
}
