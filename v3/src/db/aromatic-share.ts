import { Ratio } from "../core/arith/ratio";
import type { AromaticShare, Material } from "../core/model/material";
import type { Catalog, CatalogMaterial } from "./catalog";
import { factoryBottleOf } from "./factory";

/**
 * How much of a material, as you have it, is aromatic matter (V3-129, from V3-102): the user, 2026-12-15,
 * «aunque haya 100 miligramos de tintura de ambreta, de esos 100 miligramos a lo mejor la materia aromática
 * son 30 miligramos o 20 miligramos … descuajaringa el porcentaje final del perfume».
 *
 * - A tincture is mostly the alcohol it was made in. Its share is the estimate of V3-102: 10 %, between
 *   3 % and 20 % (Scentspiracy, citing Arctander and Sell). Maese Lab's sheets give the «Cantidad de Cargas»
 *   and the alcohol's degree, not the share.
 * - A reduction of a tincture: Maese Lab, who makes them, gives «Pureza 50% - Bioetanol 96º 50%».
 * - A material with its factory bottle («Comes diluted», V3-112) is the pure one: the bottle carries its
 *   alcohol, and the pour its fraction. Counting a share on top would take it out twice.
 * - Anything else is all aromatic matter: no share.
 *
 * It is read from the material or, for your version of a common one, from the common it is based on.
 */
const SCENT = "Scentspiracy, https://www.scentspiracy.com/blog/tinctures-in-perfumery-definition-and-overview";
const TINCTURE: AromaticShare = {
  typical: Ratio.fromDecimal("0.1"),
  low: Ratio.fromDecimal("0.03"),
  high: Ratio.fromDecimal("0.2"),
  basis: `Estimate for a tincture whose product does not say it (V3-102): 10 %, between 3 and 20 %. ${SCENT}: «The ratio of raw material to alcohol is typically between 3% and 20% by weight» (Arctander, 1960, p. 11); «10-15% by weight: Standard ratio for strongly aromatic botanicals» (Sell, 2006, p. 146)`,
};
const HALF = Ratio.fromDecimal("0.5");
const REDUCTION: AromaticShare = {
  typical: HALF,
  low: HALF,
  high: HALF,
  basis: "Maese Lab, the maker of its reductions of tinctures, https://maeselab.com/vainilla-bourbon-extra-red-tintura/: «Pureza 50% - Bioetanol 96º 50%»",
};

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** The form of the material, its own or that of the material it is based on. */
function formOf(catalog: Catalog, m: CatalogMaterial): string {
  const seen = new Set<string>();
  for (let at: CatalogMaterial | undefined = m; at && !seen.has(at.id); at = at.basedOnId ? catalog.materials.get(at.basedOnId) : undefined) {
    seen.add(at.id);
    if (at.form) return fold(at.form);
  }
  return "";
}

export function aromaticShareOf(catalog: Catalog, m: CatalogMaterial): AromaticShare | undefined {
  if (m.solvent || m.kind === "frozen") return undefined;
  const form = formOf(catalog, m);
  const share = form === "tincture" || form === "tintura" ? TINCTURE : form === "reduction" || form === "reduccion" ? REDUCTION : undefined;
  if (!share) return undefined;
  if (factoryBottleOf(catalog, m.id)) return undefined;
  return share;
}

/**
 * The fields the engine's material carries (V3-129): a tincture, its share of aromatic matter; a material
 * that came diluted, its factory bottle, so a pour of it recorded neat is read as poured from that bottle.
 */
export function aromaticShareField(catalog: Catalog, m: CatalogMaterial, engine: (m: CatalogMaterial) => Material): Pick<Material, "aromaticShare" | "asHad"> {
  const share = aromaticShareOf(catalog, m);
  if (share) return { aromaticShare: share };
  const bottle = m.solvent || m.kind === "frozen" ? undefined : factoryBottleOf(catalog, m.id);
  const diluents = (bottle?.diluents ?? []).map((d) => {
    const material = catalog.materials.get(d.diluentId);
    return material ? { material: engine(material), fraction: d.fraction } : null;
  });
  if (!bottle || diluents.length === 0 || diluents.some((d) => d === null)) return {};
  return { asHad: { fraction: bottle.fraction, diluents: diluents as Array<{ material: Material; fraction: typeof bottle.fraction }> } };
}
