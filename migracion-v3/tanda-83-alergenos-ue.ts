/**
 * Batch 83 (2026-12-04), common: the EU's fragrance allergens that are declared on the label of a
 * cosmetic product (Annex III of Regulation (EC) 1223/2009, as Regulation (EU) 2023/1545 left it):
 * 81 entries, one row each, for the app to say which ones a finished perfume declares.
 * The user, 2026-12-04: «dentro de la fórmula haya una función que te calcule exactamente los
 * alérgenos que se tienen que declarar».
 *
 * From migracion-v3/web/alergenos-ue/anexo-iii.csv, transcribed on 2026-12-04 from:
 * - Regulation (EU) 2023/1545, OJ L 188, 27.7.2023, its annex (EUR-Lex, CELEX 32023R1545): the 17
 *   entries it replaced and the 45 it added (327 to 371), with the term each is declared as;
 * - AGES (Austrian Agency for Health and Food Safety), «New fragrance regulation in cosmetics»
 *   (updated 23.02.2026), table «These allergenic fragrances have been regulated to date: with
 *   mandatory declaration (Annex III of Regulation (EC) 1223/2009)»: the 19 entries of 2003 that it
 *   kept as they were (67 to 92). Two of the original 26 are banned now (Annex II): HICC and
 *   butylphenyl methylpropional; they are not here.
 *
 * Thresholds, from the annex: «0,001 % in leave-on products», «0,01 % in rinse-off products».
 * Proposal of the session: the species and parts of each natural entry, read from its name, so that
 * a natural without its CAS is still found; and other names of the same species (Syzygium aromaticum,
 * Cinnamomum verum, Citrus bergamia, Aloysia citrodora), marked below.
 *
 *   node migracion-v3/tanda-83-alergenos-ue.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, mdCell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/83-alergenos-ue";
const FROM = "migracion-v3/web/alergenos-ue/anexo-iii.csv";
const SAID = "el usuario, 2026-12-04: «dentro de la fórmula haya una función que te calcule exactamente los alérgenos que se tienen que declarar … cuando lo dé como perfume, le puedo dar un botón que sea crear la etiqueta de alérgenos»";
const SOURCES: Readonly<Record<string, string>> = {
  "2023/1545": "Regulation (EU) 2023/1545, OJ L 188, 27.7.2023, Annex (EUR-Lex CELEX 32023R1545), read 2026-12-04",
  AGES: "AGES, «New fragrance regulation in cosmetics» (updated 23.02.2026), https://www.ages.at/en/human/cosmetics/cosmetic-information-for-companies/new-fragrance-regulation-in-cosmetics, table of Annex III allergens with mandatory declaration, read 2026-12-04",
};

/** The naturals: species (lower case) and the parts the entry names, if any. «*» marks a name the annex does not use (proposal). */
const NATURALS: Readonly<Record<string, { species: string[]; parts?: string[] }>> = {
  "91": { species: ["evernia prunastri"] },
  "92": { species: ["evernia furfuracea", "pseudevernia furfuracea*"] },
  "109": { species: ["pinus mugo"], parts: ["leaf", "twig"] },
  "114": { species: ["pinus pumila"], parts: ["leaf", "twig"] },
  "122": { species: ["cedrus atlantica"] },
  "124": { species: [] },
  "154": { species: ["myroxylon balsamum var. pereirae", "myroxylon balsamum pereirae", "myroxylon pereirae"] },
  "196": { species: ["lippia citriodora", "aloysia citrodora*"] },
  "347": { species: ["cananga odorata"], parts: ["flower"] },
  "348": { species: ["cinnamomum cassia"], parts: ["leaf"] },
  "349": { species: ["cinnamomum zeylanicum", "cinnamomum verum*"], parts: ["bark"] },
  "350": { species: ["citrus aurantium"], parts: ["flower"] },
  "351": { species: ["citrus aurantium", "citrus sinensis"], parts: ["peel"] },
  "352": { species: ["citrus aurantium bergamia", "citrus bergamia*"] },
  "353": { species: ["citrus limon"] },
  "354": { species: ["cymbopogon citratus", "cymbopogon schoenanthus", "cymbopogon flexuosus"] },
  "355": { species: ["eucalyptus globulus"] },
  "356": { species: ["eugenia caryophyllus", "syzygium aromaticum*"] },
  "357": { species: ["jasminum grandiflorum", "jasminum officinale"] },
  "358": { species: ["juniperus virginiana"] },
  "359": { species: ["laurus nobilis"] },
  "360": { species: ["lavandula hybrida", "lavandula intermedia", "lavandula angustifolia", "lavandula x intermedia*", "lavandula officinalis*"] },
  "361": { species: ["mentha piperita", "mentha x piperita*"] },
  "362": { species: ["mentha spicata", "mentha viridis"] },
  "363": { species: ["narcissus poeticus", "narcissus pseudonarcissus", "narcissus jonquilla", "narcissus tazetta"] },
  "364": { species: ["pelargonium graveolens"] },
  "365": { species: ["pogostemon cablin"] },
  "366": { species: ["rosa damascena", "rosa alba", "rosa canina", "rosa centifolia", "rosa gallica", "rosa moschata", "rosa rugosa"], parts: ["flower"] },
  "367": { species: ["santalum album"] },
};

const split = (text: string, by: RegExp) => [...new Set(text.split(by).map((x) => x.trim()).filter((x) => x && x !== "-"))];
const rows: Record<string, Cell>[] = [];
const report: string[] = [];
for (const r of parseCsvRecords(readFileSync(FROM, "utf8"))) {
  const natural = NATURALS[r.ref];
  const cas = split(r.cas, /\s*\/\s*/);
  for (const c of cas) if (!/^\d{2,7}-\d{2}-\d$/.test(c)) throw new Error(`Entrada ${r.ref}: «${c}» no es un CAS`);
  const names = split(r.glossary_name, /\s*;\s*/);
  const labelName = r.label_wording === "self" ? names[0] : r.label_wording;
  if (r.label_wording === "self" && names.length !== 1) throw new Error(`Entrada ${r.ref}: varios nombres y ningún término: ${r.glossary_name}`);
  const source = SOURCES[r.source];
  if (!source) throw new Error(`Entrada ${r.ref}: fuente desconocida ${r.source}`);
  rows.push({
    id: uuidFor(`eu-allergen:${r.ref}`),
    annex_ref: r.ref,
    label_name: labelName,
    names,
    cas,
    kind: natural ? "natural" : "substance",
    species: natural ? natural.species.map((s) => s.replace("*", "")) : [],
    parts: natural?.parts ?? [],
    leave_on_threshold: "0.00001",
    rinse_off_threshold: "0.0001",
    source: `${source}: entry ${r.ref}, «${r.chemical_name}»`,
  });
  report.push(`| ${r.ref} | ${mdCell(labelName)} | ${natural ? "natural" : "sustancia"} | ${cas.join(", ") || "—"} | ${natural ? mdCell(natural.species.join(", ") + (natural.parts ? ` (${natural.parts.join(", ")})` : "")) : ""} | ${r.source} |`);
}
if (rows.length !== 81) throw new Error(`${rows.length} entradas: el anexo III tiene 81 con etiqueta`);

writeTable(join(OUT, "eu_allergens.csv"), ["id", "annex_ref", "label_name", "names", "cas", "kind", "species", "parts", "leave_on_threshold", "rinse_off_threshold", "source"], rows);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 83 · Los alérgenos de la UE que se declaran en la etiqueta

*Generada por \`migracion-v3/tanda-83-alergenos-ue.ts\` (2026-12-04). Común: una tabla nueva, \`eu_allergens\`. Sin aprobar.*

**Por qué:** ${SAID}.

**Qué:** las **81 entradas** del Anexo III del Reglamento (CE) 1223/2009 que se declaran en la lista de ingredientes, tal como las dejó el Reglamento (UE) 2023/1545: se declaran por encima del **0,001 %** del producto final si se queda en la piel (un perfume) y del 0,01 % si se aclara. Obligatorio para todo producto nuevo desde el 31-jul-2026; lo que ya estaba en el mercado, hasta el 31-jul-2028.

- **62 entradas del 2023/1545** (EUR-Lex): las 17 que reemplazó y las 45 nuevas (327 a 371), con el término con que se declaran («Citral», «Rose Ketones», «Lavandula Oil/ Extract»…).
- **19 entradas de 2003 que siguen igual** (67 a 92), de la tabla de la AGES (agencia austriaca de seguridad alimentaria y sanitaria). No he podido leer el anexo III consolidado en EUR-Lex: la página se corta antes. El HICC y el butylphenyl methylpropional (Lilial) ya no están: ahora están prohibidos (Anexo II).
- **Propuesta de la sesión:** para encontrar un natural que no tenga su CAS en la app, cada entrada de natural lleva la especie y, si el anexo la nombra, la parte (la flor del ylang, la hoja de la casia, la piel de la naranja). Añado sinónimos de especie que el anexo no usa (Syzygium aromaticum, Cinnamomum verum, Citrus bergamia, Aloysia citrodora, Pseudevernia furfuracea, Lavandula x intermedia y officinalis, Mentha x piperita).

| Nº | Se declara como | Tipo | CAS | Especie (parte) | Fuente |
|---|---|---|---|---|---|
${report.join("\n")}
`,
  "utf8",
);
console.log(`Tanda 83: ${rows.length} entradas. ${OUT}/informe.md`);
