import { Ratio } from "../core/arith/ratio";
import { checkIfra, type IfraData, type IfraMaterial, type IfraSubstance } from "../core/ifra";
import type { Formula } from "../core/model/formula";
import type { Catalog } from "./catalog";
import type { EuAllergen } from "./eu-allergens";
import type { IfraLayer } from "./ifra-layer";
import { fold, loadOf, plus, scale, type Load } from "./ifra-loads";
import { childOf, nodes, type Node } from "./to-ifra";

/**
 * The EU's fragrance allergens of a formula (Annex III of Regulation (EC) 1223/2009, as Regulation
 * (EU) 2023/1545 left it): which entries go on the label of the finished perfume, largest first.
 *
 * It is not IFRA, but it is counted the same way, so the engine of IFRA does it (src/core/ifra.ts):
 * each entry is a «substance» whose ceiling is its threshold (0,001 % of the finished product, a
 * perfume being left on the skin), and what each material brings of it adds up wherever it comes
 * from (the same linalool from a molecule and from a lavender oil is one sum). A material's
 * composition is opened as IFRA's adapter opens it (src/db/to-ifra.ts: its components, the user's
 * version over the common one, IFRA's annex for a natural), so a figure counts here as it counts there:
 * a figure of the literature is a bound, never a certainty (V3-7).
 *
 * - An entry for a whole natural (ylang, lavender, rose…) is declared by its own name, and what the
 *   natural carries of other entries (its linalool, its geraniol) is declared too: both count.
 * - A substance of the list is itself: its isomers inside it are not more of it.
 * - A natural, a base or a provisional material without a composition may carry any allergen: it is
 *   named apart, never counted as free (§1.2).
 */

export const ALLERGEN_KEY = "eu:";
export const NO_COMPOSITION = "No data on its constituents: it may carry allergens the app cannot see.";

/** The parts an entry may name, and how a material's part (in English or Spanish) says them. */
const PARTS: Readonly<Record<string, RegExp>> = {
  flower: /flower|flor|petal|blossom/,
  leaf: /leaf|leaves|hoja|needle|aguja/,
  twig: /twig|ramita|branch|rama/,
  peel: /peel|piel|cascara|rind|zest|fruit|fruto/,
  bark: /bark|corteza/,
};

/** A part the data do not give could be any (§1.2): it matches. One they give must be one the entry names. */
function partMatches(entry: EuAllergen, part: string | null | undefined): boolean {
  const text = fold(part ?? "");
  if (entry.parts.length === 0 || text === "") return true;
  return entry.parts.some((p) => PARTS[p]?.test(text));
}

/** The entries a member of a material's tree is. */
export function entriesOf(allergens: readonly EuAllergen[], n: Node): EuAllergen[] {
  const names = new Set([...n.identity.names, ...(n.id.startsWith("name:") ? [n.id.slice(5)] : [])].map(fold));
  // The annex gives one CAS to the flower and the peel oil of the bitter orange: a natural's part decides.
  const direct = allergens.filter(
    (e) =>
      (e.cas.some((c) => n.identity.cas.includes(c)) || [e.labelName, ...e.names].some((x) => names.has(fold(x)))) &&
      (e.kind === "substance" || partMatches(e, n.identity.part)),
  );
  if (direct.length > 0 || n.kind !== "natural") return direct;
  // A natural by its species and part: of two entries of one species («citrus aurantium» and
  // «citrus aurantium bergamia»), the most specific.
  const species = fold(n.identity.species ?? "");
  if (!species) return [];
  const bySpecies = allergens
    .filter((e) => e.kind === "natural" && partMatches(e, n.identity.part))
    .map((e) => ({ e, length: Math.max(0, ...e.species.map(fold).filter((s) => species === s || species.startsWith(`${s} `)).map((s) => s.length)) }))
    .filter((x) => x.length > 0);
  const longest = Math.max(0, ...bySpecies.map((x) => x.length));
  return bySpecies.filter((x) => x.length === longest).map((x) => x.e);
}

const keyOf = (e: EuAllergen) => `${ALLERGEN_KEY}${e.ref}`;

/** The engine's data for the EU's allergens, for every material of the catalog. */
export function toAllergens(catalog: Catalog, layer: IfraLayer, allergens: readonly EuAllergen[]): IfraData {
  const node = nodes(catalog, layer);
  const substances = new Map<string, IfraSubstance>(
    allergens.map((e) => [
      keyOf(e),
      { key: keyOf(e), name: e.labelName, limit: e.leaveOn, amendment: `Regulation (EC) 1223/2009, Annex III, entry ${e.ref}`, cas: e.cas },
    ]),
  );
  const memo = new Map<string, Node>();
  const nodeOf = (id: string) => memo.get(id) ?? memo.set(id, node(id)).get(id)!;
  const materials = new Map<string, IfraMaterial>();
  for (const material of catalog.materials.values()) {
    if (material.kind === "provisional") {
      // Only a name, and perhaps a CAS: the substance of the list it says it is (the provisional benzyl
      // salicylate, CAS 118-58-1), or nothing known of it, never free (§1.4).
      const hits = entriesOf(allergens, nodeOf(material.id)).filter((e) => e.kind === "substance");
      materials.set(
        material.id,
        hits.length > 0
          ? { status: "checked", substances: hits.map((e) => ({ key: keyOf(e), fraction: Ratio.ONE })), conditions: [] }
          : { status: "unchecked", substances: [], conditions: [] },
      );
      continue;
    }
    const loads = new Map<string, Load>();
    const pending = new Set<string>();
    const walk = (id: string, load: Load, seen: readonly string[]) => {
      if (seen.includes(id)) throw new Error(`A material that contains itself: ${[...seen, id].join(" → ")}`);
      const n = nodeOf(id);
      const hits = entriesOf(allergens, n);
      for (const e of hits) {
        const before = loads.get(keyOf(e));
        loads.set(keyOf(e), before ? plus(before, load) : load);
      }
      // A substance of the list is itself: its isomers are not more of it.
      if (hits.some((e) => e.kind === "substance")) return;
      if (n.components.length === 0) {
        if (n.kind !== "molecule" && n.kind !== "substance") pending.add(NO_COMPOSITION);
        return;
      }
      for (const c of n.components) walk(childOf(c), scale(loadOf(c), load), [...seen, id]);
    };
    walk(material.id, { known: Ratio.ONE, upper: Ratio.ONE }, []);
    materials.set(material.id, {
      status: "checked",
      substances: [...loads].map(([key, l]) => (l.known ? { key, fraction: l.known } : { key, fraction: null, upper: l.upper })),
      conditions: [],
      ...(pending.size ? { pending: [...pending] } : {}),
    });
  }
  return { substances, materials };
}

/** One entry on the label: its share of the finished product, with the data and in the worst case. */
export interface AllergenLine {
  readonly ref: string;
  readonly name: string;
  readonly knownShare: Ratio;
  readonly worstShare: Ratio;
  /** Over the threshold with what is known; otherwise only the worst case takes it over. */
  readonly sure: boolean;
  /** The materials it comes from, largest first. */
  readonly from: readonly string[];
}

export interface AllergenLabel {
  /** What goes on the label, largest first (in the worst case): every entry that could pass its threshold. */
  readonly lines: readonly AllergenLine[];
  /** The materials whose composition is not known: they may carry allergens not on the list. */
  readonly unknown: readonly string[];
  /** Without a final batch, the bottle as it is was taken as the perfume. */
  readonly finalAssumed: boolean;
  /** The label's text: «Linalool, Limonene, Coumarin». */
  readonly text: string;
}

/** The allergens a finished perfume declares (leave-on: above 0,001 % of the final batch), largest first. */
export function allergenLabel(formula: Formula, data: IfraData, allergens: readonly EuAllergen[]): AllergenLabel {
  const report = checkIfra(formula, data);
  const refOf = new Map(allergens.map((e) => [keyOf(e), e.ref]));
  const final = report.finalUg;
  const lines = final.isZero()
    ? []
    : report.checks
        .map((c) => ({
          ref: refOf.get(c.substance.key) ?? "",
          name: c.substance.name,
          knownShare: c.knownUg.div(final),
          worstShare: c.worstUg.div(final),
          sure: c.knownUg.div(final).gt(c.substance.limit),
          over: c.worstUg.div(final).gt(c.substance.limit),
          from: c.sources.map((s) => s.material.name),
        }))
        .filter((l) => l.over)
        .sort((a, b) => b.worstShare.cmp(a.worstShare) || a.name.localeCompare(b.name))
        .map(({ over: _over, ...line }) => line);
  return {
    lines,
    unknown: [...new Set([...report.unchecked, ...report.pending.map((p) => p.material)])],
    finalAssumed: report.finalAssumed,
    text: lines.map((l) => l.name).join(", "),
  };
}
