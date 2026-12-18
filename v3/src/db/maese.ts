import type { CatalogMaterial } from "./catalog";

/**
 * Mark user materials only by their own supplier or house, never by their common.
 * For common glossary entries, keep catalogue matches from sources, notes or supplier.
 */
export function maeseKeys(
  materials: Iterable<Pick<CatalogMaterial, "id" | "ownerId" | "supplier" | "house" | "sources" | "notes">>,
): Set<string> {
  const keys = new Set<string>();
  for (const m of materials) {
    const matches = m.ownerId === null
      ? /maese/i.test(`${m.sources ?? ""} ${m.notes ?? ""} ${m.supplier ?? ""}`)
      : /\bmaese\b/i.test(m.supplier ?? "") || /^maese lab$/i.test(m.house?.trim() ?? "");
    if (matches) keys.add(m.id);
  }
  return keys;
}
