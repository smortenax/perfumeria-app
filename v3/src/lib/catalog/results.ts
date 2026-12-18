import type { Material } from "../../core/model/material";
import { texts } from "../../i18n/bench";
import { normalize, searchCatalog, type CatalogEntry, type IfraState, type MaterialFamily } from "./catalog";
import { defaultOption, makerIndex, plantIndex } from "./plants";
import { inMyLibrary, type Library } from "./library";

const t = texts.addBar;

/**
 * The rows a search of a material shows (2026-12-03), one shape for every search of the app: the bench's
 * add bar and the dilutions' pickers. The user: «los dos tienen que funcionar igual… el propio buscador
 * deberia referenciar como "token"… de manera que los dos buscadores usen lo mismo para encontrar
 * materiales, la misma lista y el mismo formato». Each row is that token: the material, its icon and
 * family, its other names (chemical, the shop's, the glossary's), the maker's tick and chips, its CAS.
 */
export interface MaterialResult {
  kind: "material";
  material: Material;
  tag: string | null;
  cas: string;
  code?: string;
  state?: IfraState;
  standardName?: string;
  /** Beside a trade name, the chemical one (P38). */
  chemicalName?: string;
  tradeCode?: string;
  icon?: string;
  iconMark?: string;
  iconType?: string;
  family?: MaterialFamily;
  /** The shop's name it was found by, when its own names do not say what was typed. */
  shopName?: string;
  /** The glossary's name, when the user knows it by another (P56). */
  glossaryName?: string;
  /** The other name of the bottle that was typed: it becomes the user's name (P56). */
  bottleName?: string | null;
  /** The tick of P62: the material is documented by its manufacturer's certificate; the maker's name. */
  documented?: string;
  /** The maker or shop of a version of yours that is a row on its own (no common to share a row with): «Perfumiarz». */
  maker?: string;
  /** From Maese Lab's catalogue (2026-11-14). */
  maese?: true;
  supplierShop?: string;
  /** A natural's form and variant, as its chip says them (P54). */
  form?: string;
  variant?: string;
  /**
   * The row of a plant (P54): its forms, one chip each, and the one it starts on. The fields above
   * are those of that option; the chip the user moves to is in the bar's state.
   */
  plant?: {
    readonly key: string;
    readonly name: string;
    readonly options: readonly MaterialResult[];
    readonly at: number;
  };
}

export interface ResultOptions {
  /** «My library» or «All materials» (2026-11-14). */
  readonly library: Library;
  /** The common materials you marked «I have it». */
  readonly have?: ReadonlySet<string> | undefined;
  /** Maese Lab's materials, marked (2026-11-14). */
  readonly maese?: ReadonlySet<string> | undefined;
  /** The name you know a material by (P56), if you gave it one. */
  readonly ownName?: (key: string) => string | undefined;
  /** Whether you used a material already: a plant's row starts on the form you used (P54). */
  readonly used?: (key: string) => boolean;
  /** Which entries may show at all (the dilutions leave out the diluents). */
  readonly keep?: (e: CatalogEntry) => boolean;
  /** At most this many rows (10). */
  readonly limit?: number;
  /** With nothing typed, the entries to list, in their order (a picker's list), folded as the results; without it, nothing. */
  readonly browse?: readonly CatalogEntry[];
}

/** The plants and makers of a list of entries, made once per list (they are slow to build). */
export const indexesOf = (entries: readonly CatalogEntry[]) => ({
  plants: plantIndex(entries),
  makers: makerIndex(entries),
});

/**
 * The rows for what was typed: every word, in any order (lib/search.ts); the naturals of one plant folded in
 * one row with a chip per form (P54), a general material and its makers' products in one row with a chip per
 * maker (P62). Nothing typed, nothing.
 */
export function materialResults(
  entries: readonly CatalogEntry[],
  query: string,
  opts: ResultOptions,
  { plants, makers }: ReturnType<typeof indexesOf> = indexesOf(entries),
): MaterialResult[] {
  const q = normalize(query.trim().replace(/\s+/g, " "));
  if (q === "" && !opts.browse) return [];
  const ownName = opts.ownName ?? (() => undefined);
  const used = opts.used ?? (() => false);
  const limit = opts.limit ?? 10;
  // «My library»: your versions, what you have and the diluents; «All materials», the whole catalogue (2026-11-14).
  const inLibrary = (e: CatalogEntry) => (opts.keep ? opts.keep(e) : true) && (opts.library === "all" || inMyLibrary(e, opts.have));
  const pool = entries.filter(inLibrary);
  const words = q.split(" ");
  const says = (name: string) => words.every((w) => normalize(name).includes(w));
  const shopName = (e: CatalogEntry) => (e.shopNames && !says(`${e.material.name} ${e.chemicalName} ${e.code} ${e.cas}`) ? e.shopNames.find(says) : undefined);
  const toResult = (e: CatalogEntry) => resultOf(e, opts, says);
  // The naturals of one plant are one row, with a chip per form (P54); the rest, one row each.
  const found: MaterialResult[] = [];
  const folded = new Set<string>();
  for (const e of q === "" ? (opts.browse ?? []).filter(inLibrary) : searchCatalog(pool, query, 30)) {
    // A general material and its manufacturers' products are one row, a chip per maker (P62); the
    // user's product goes first, since it is the one documented.
    const generalKey = e.maker?.general ?? (makers.has(e.material.key) ? e.material.key : undefined);
    // In «My library», only the chips of what is in it: the common you do not have stays out.
    const made = generalKey && !e.plant ? makers.get(generalKey)?.filter(inLibrary) : undefined;
    if (made && generalKey) {
      const key = `maker:${generalKey}`;
      if (folded.has(key)) {
        continue;
      }
      folded.add(key);
      const options = made.map((o) => ({
        ...toResult(o),
        form: o.maker ? o.maker.name : "general",
        variant: "",
      }));
      const at = Math.max(0, made.indexOf(e));
      const general = made[0];
      found.push({
        ...options[at],
        plant: {
          key,
          name: ownName(general.material.key) ?? general.material.name,
          options,
          at,
        },
      });
      if (found.length >= limit) {
        break;
      }
      continue;
    }
    const forms = e.plant ? plants.get(e.plant.key)?.filter(inLibrary) : undefined;
    if (forms && e.plant) {
      if (folded.has(e.plant.key)) {
        continue;
      }
      folded.add(e.plant.key);
      const options = forms.map(toResult);
      const at = defaultOption(forms, e, words, shopName(e) !== undefined, used);
      found.push({
        ...options[at],
        plant: { key: e.plant.key, name: e.plant.name, options, at },
      });
    } else {
      found.push(toResult(e));
    }
    if (found.length >= limit) {
      break;
    }
  }
  return found;
}

/**
 * One entry as a row: `says` tells whether a name holds what was typed (the shop's or another name of the
 * bottle shows only when it was found by it). With nothing typed, `says` is false for every name.
 */
export function resultOf(e: CatalogEntry, opts: Pick<ResultOptions, "maese" | "ownName">, says: (name: string) => boolean = () => false): MaterialResult {
  const ownName = opts.ownName ?? (() => undefined);
  const shopName = (x: CatalogEntry) => (x.shopNames && !says(`${x.material.name} ${x.chemicalName} ${x.code} ${x.cas}`) ? x.shopNames.find(says) : undefined);
  const bottleName = (x: CatalogEntry): string | null | undefined => (says(x.material.name) ? null : x.aliases?.find(says));
  return {
    kind: "material",
    material: ownName(e.material.key) ? { ...e.material, name: ownName(e.material.key)! } : e.material,
    ...(ownName(e.material.key) && ownName(e.material.key) !== e.material.name ? { glossaryName: e.material.name } : {}),
    bottleName: bottleName(e),
    tag: e.group === "diluent" ? "diluyente" : e.unreviewed ? t.unreviewed : null,
    cas: e.cas,
    code: e.code,
    icon: e.icon,
    ...(e.iconMark ? { iconMark: e.iconMark } : {}),
    ...(e.iconType ? { iconType: e.iconType } : {}),
    ...(e.state ? { state: e.state } : {}),
    ...(e.standardName ? { standardName: e.standardName } : {}),
    ...(e.tradeName ? { chemicalName: e.chemicalName } : {}),
    ...(e.tradeCode ? { tradeCode: e.tradeCode } : {}),
    ...(e.family ? { family: e.family } : {}),
    ...(shopName(e) ? { shopName: shopName(e) } : {}),
    ...(e.plant ? { form: e.plant.form, variant: e.plant.variant } : {}),
    ...(e.documented ? { documented: e.maker?.name ?? "" } : {}),
    ...(e.maker && !e.supplierShop && !e.maker.general ? { maker: e.maker.name } : {}),
    ...(e.supplierShop ? { supplierShop: e.supplierShop } : opts.maese?.has(e.material.key) ? { maese: true } : {}),
  };
}
