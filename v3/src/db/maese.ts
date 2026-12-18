import type { CatalogMaterial } from "./catalog";

type Origin = Pick<CatalogMaterial, "ownerId" | "supplier" | "house">;

export function supplierShop(m: Origin): string | undefined {
  if (m.ownerId === null) return undefined;
  return m.supplier?.split(/ \(| · /, 1)[0].trim() || undefined;
}

/** Catalogue citations say nothing about where a material was bought. */
export function maeseKeys(
  materials: Iterable<Origin & { readonly id: string }>,
): Set<string> {
  const keys = new Set<string>();
  for (const m of materials) {
    const matches = m.ownerId === null
      ? /\bmaese lab\b/i.test(m.supplier ?? "")
      : /\bmaese\b/i.test(m.supplier ?? "") || /^maese lab$/i.test(m.house?.trim() ?? "");
    if (matches) keys.add(m.id);
  }
  return keys;
}
