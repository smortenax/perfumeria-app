/**
 * Batch 105 (2026-12-25), common: the composition of eleven naturals and bases, first of the two batches the user
 * chose («A: en dos tandas», 2026-12-25, on the card «¿Qué composiciones aproximadas cargo en los materiales?»).
 *
 * The figures are SHRPA's (S-26, S-50), PR #187: fifteen CMP- tables, copied unchanged into
 * migracion-v3/web/gcms-aproximados-1/. Nothing is typed here but which table goes to which material:
 *   - `declared`: the house's own document of the product the user bought. One figure → `exact`; a safety data
 *     sheet's band → `range`, read from the printed band the row note keeps. An exact figure beats the band.
 *   - `approximate`: other lots of the same plant and process. `range` from the lowest to the highest analysis,
 *     0 when one of them does not report it. Kept from 1 % up, and every EU allergen or IFRA-regulated substance
 *     whatever its size. Peaks the certificate does not identify are left out.
 * Authority `literature`: bounded in IFRA, never within (V3-7). What a material already has wins, except the rows
 * of DROP, which this batch takes out on purpose.
 *
 *   node migracion-v3/tanda-105-gcms-aproximados-1.ts
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, mdCell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const BASE = process.env.BASE ?? "801d99e";
const OUT = "migracion-v3/tandas/105-gcms-aproximados-1";
const IN = "migracion-v3/web/gcms-aproximados-1";
type Rec = Record<string, Cell>;
const show = (path: string) => execSync(`git show ${BASE}:${path}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const read = (path: string) => parseCsvRecords(readFileSync(path, "utf8")) as Rec[];

interface Source { readonly cmp: string; readonly cite: string }
interface Material { readonly id: string; readonly name: string; readonly how: "declared" | "approximate"; readonly from: readonly Source[]; readonly skip?: Readonly<Record<string, string>> }
const perfumiarz = (file: string) => `https://perfumiarz.com/cdn/shop/files/${file}`;

const MATERIALS: readonly Material[] = [
  {
    id: "a21c3f03-679b-56bd-ac45-b4cc95d088cf", name: "Tolu balsam, resinoid", how: "declared",
    from: [
      { cmp: "CMP-tolu-resinoide-certificado", cite: `Firmenich, IFRA certificate (01-24) and EU allergen list (09-23) of the resinoid sold by Perfumiarz, ${perfumiarz("W20726_IFRA_01-24.pdf")}` },
      { cmp: "CMP-tolu-resinoide-sds", cite: `Firmenich, safety data sheet (01-24) of the resinoid sold by Perfumiarz, section 3, ${perfumiarz("W20726_FDSu_01-24.pdf")}` },
    ],
    skip: { "Isoeugenol, E": "Isoeugenol", Cinnamaldehyde: "Cinnamal" },
  },
  {
    id: "49ea9a32-0751-5759-9f43-9811d76b4d54", name: "Black pepper, absolute", how: "declared",
    from: [
      { cmp: "CMP-pimienta-negra-absoluto-alergenos", cite: "Firmenich, EU allergen list of the absolute sold by Perfumiarz (SHRPA, documents/SUP-perfumiarz/PRD-pimienta-negra-absoluto-perfumiarz/)" },
      { cmp: "CMP-pimienta-negra-absoluto-sds", cite: "Firmenich, safety data sheet v7.1 (28-04-2022) of the absolute sold by Perfumiarz, section 3 (SHRPA, documents/SUP-perfumiarz/PRD-pimienta-negra-absoluto-perfumiarz/)" },
    ],
    skip: { "alpha-Pinene": "Pinene", "beta-Pinene": "Pinene" },
  },
  {
    id: "40f89c9f-8ef5-5f92-87a9-31d9454a3194", name: "Wormwood, essential oil", how: "declared",
    from: [{ cmp: "CMP-ajenjo-certificado", cite: "PCW (Grasse), IFRA 51 certificate ABS-1 (14/03/2025) and EU allergen list of the oil sold by Perfumiarz (SHRPA, documents/SUP-perfumiarz/PRD-ajenjo-aceite-esencial-perfumiarz/)" }],
  },
  {
    id: "0cdb7271-5a6c-593b-8073-836ad051cbae", name: "Ginger root, essential oil", how: "declared",
    from: [
      { cmp: "CMP-jengibre-fresco-certificado", cite: `IFF, IFRA 51 certificate 00071656 (February 28, 2025) of the fresh Madagascar oil sold by Perfumiarz, ${perfumiarz("H07131_IFRA_02-25.pdf")}` },
      { cmp: "CMP-jengibre-fresco-sds", cite: `IFF, safety data sheet (12-22) of the fresh Madagascar oil sold by Perfumiarz, section 3, ${perfumiarz("H07131_FDSpl_12-22.pdf")}` },
    ],
    skip: { "alpha-Cedrene": "Cedrene" },
  },
  {
    id: "e885d87e-90c3-5be4-bf02-87abf93d2fc9", name: "Auranone", how: "declared",
    from: [{ cmp: "CMP-auranone-sds", cite: `Firmenich, safety data sheet W01900 (03-25), section 3, ${perfumiarz("W01900_FDSpl_03-25.pdf")}` }],
    skip: { "1-(2,6,6-Trimethyl-1-cyclohexen-1-yl)-1-penten-3-one, (1E)- (methyl beta-ionone)": "Methyl ionone, mixed isomers" },
  },
  {
    id: "5b667d33-88cc-57ef-b266-9c2f68238683", name: "Rockrose labdanum", how: "approximate",
    from: [{ cmp: "CMP-laudano-eden-coa", cite: "Eden Botanicals, certificates of analysis, SKU 490 lots 32 and 33 (absolute of Cistus ladaniferus, Spain), https://docs.edenbotanicals.com/COA/490_Labdanum_Absolute_Clear_COA_33.pdf" }],
  },
  {
    id: "14edcb90-06fd-51e0-9194-56778ab5abc7", name: "Frankincense (Boswellia sacra), essential oil", how: "approximate",
    from: [
      { cmp: "CMP-olibano-sacra-eden-coa", cite: "Eden Botanicals, certificates of analysis, SKU 337 lots 15, 17 and 25 (Boswellia sacra, Oman), https://docs.edenbotanicals.com/COA/337_Frankincense_Oman_COA_25.pdf" },
      { cmp: "CMP-olibano-sacra-hayashi-1998", cite: "Hayashi et al. 1998, J. Essent. Oil Res. 10, 25-30 (Omani oil), as transcribed at https://scent.vn/pages/oil/olibanum-african-oman-2932" },
    ],
  },
  {
    id: "7c27cec2-aaf6-510f-a49f-7e94fd626f20", name: "Myrrh, essential oil", how: "approximate",
    from: [{ cmp: "CMP-mirra-eden-coa", cite: "Eden Botanicals, certificates of analysis, SKU 605 lots 21, 22, 24, 25 and 27 (Commiphora myrrha, Somalia), https://docs.edenbotanicals.com/COA/605_Myrrh_Somalia_COA_27.pdf" }],
  },
  {
    id: "f508019d-d671-5b65-8cd0-45df69026eae", name: "Opopanax, essential oil", how: "approximate",
    from: [{ cmp: "CMP-opoponax-eden-coa", cite: "Eden Botanicals, certificates of analysis, SKU 678 lots 6 and 7 (Commiphora erythraea var. glabrescens, Somalia), https://docs.edenbotanicals.com/COA/678_Opopanax_Wild_COA_7.pdf" }],
  },
  {
    id: "f5d717d2-a948-5705-8b66-1a9b62450fe7", name: "Cypriol / Nagarmotha EO", how: "approximate",
    from: [
      { cmp: "CMP-cypriol-eden-coa-29", cite: "Eden Botanicals, certificate of analysis, SKU 625 lot 29 (Cyperus scariosus, India), https://docs.edenbotanicals.com/COA/625_Nagarmotha_Cypriol_COA_29.pdf" },
      { cmp: "CMP-cypriol-garg-1989", cite: "Garg et al. 1989 (Proc. 11th Int. Congress of Essential Oils, vol. 4, 161-165), as transcribed at https://scent.vn/pages/oil/cyperus-scariosus-233" },
    ],
  },
];

/**
 * Peaks that one certificate splits or labels differently, added together: material → name in the app → for each
 * analysis, the printed peaks. Every other constituent is matched by its name.
 */
const JOINED: Readonly<Record<string, ReadonlyArray<{ readonly name: string; readonly cas: string | null; readonly why: string; readonly peaks: Readonly<Record<string, readonly string[]>> }>>> = {
  "Opopanax, essential oil": [
    { name: "alpha-Santalene (with cis-alpha-bergamotene)", cas: "512-61-8", why: "lot 6 gives both as one peak, so lot 7's two are added", peaks: { "lot 6": ["ALPHA-CIS-BERGAMOTENE + ALPHA-SANTALENE"], "lot 7": ["alpha-Santalene", "cis-alpha-Bergamotene"] } },
    { name: "beta-Bisabolene", cas: "495-61-4", why: "lot 6 prints this peak as cis-alpha-bisabolene; read by its size and place against lot 7", peaks: { "lot 6": ["CIS-ALPHA-BISABOLENE"], "lot 7": ["beta-Bisabolene"] } },
    { name: "alpha-Bisabolol (isomers)", cas: "515-69-5", why: "the certificates' alpha, cis-alpha and epi-alpha-bisabolol, added: IFRA limits alpha-bisabolol", peaks: { "lot 6": ["CIS-ALPHA-BISABOLOL", "ALPHA-BISABOLOL", "EPI-ALPHA-BISABOLOL"], "lot 7": ["CIS-ALPHA-BISABOLOL", "ALPHA-BISABOLOL", "EPI-ALPHA-BISABOLOL"] } },
    { name: "cis-alpha-Bisabolene", cas: null, why: "lot 6 prints this peak as beta-bisabolene; read by its size and place against lot 7", peaks: { "lot 6": ["beta-Bisabolene"], "lot 7": ["CIS-ALPHA-BISABOLENE"] } },
  ],
  "Frankincense (Boswellia sacra), essential oil": [
    { name: "Pinocarveol", cas: "5947-36-4", why: "Eden's trans-pinocarveol and Hayashi's pinocarveol, read as the same", peaks: { "lot 15": ["trans-PINOCARVEOL"], "lot 17": ["trans-PINOCARVEOL"], "lot 25": ["trans-PINOCARVEOL"], "1": ["Pinocarveol, (+/-)-"] } },
  ],
  "Myrrh, essential oil": [
    { name: "Furanoeudesma-1,3-diene", cas: null, why: "lot 27 prints it as the 1,4-diene, but its own «PRIMARY CONSTITUENTS» line names the 1,3-diene", peaks: { "lot 21": ["Furanoeudesma-1,3-diene"], "lot 22": ["Furanoeudesma-1,3-diene"], "lot 24": ["Furanoeudesma-1,3-diene"], "lot 25": ["Furanoeudesma-1,3-diene"], "lot 27": ["FURANOEUDESMA 1,4 DIENE"] } },
  ],
};

/** Rows of the app this batch takes out: material, a mark of their source, their CAS (none: all with that mark) and why. */
const DROP: ReadonlyArray<{ readonly material: string; readonly mark: string; readonly cas?: readonly string[]; readonly rows: number; readonly why: string }> = [
  { material: "7c27cec2-aaf6-510f-a49f-7e94fd626f20", mark: "table «What Myrrh gum is made of»", rows: 11, why: "son del aire sobre la goma, no del aceite" },
  { material: "f508019d-d671-5b65-8cd0-45df69026eae", mark: "table «What Opoponax is made of»", rows: 6, why: "son porcentajes de la fracción de hidrocarburos, no del aceite" },
  { material: "fad2e266-92d9-5b6c-8543-6c879feb8d3f", mark: "table «What Galbanum is made of»", cas: ["80-56-8", "127-91-3", "138-86-3", "106-24-1"], rows: 4, why: "repiten lo que ya declara el documento del aceite (pineno 74 %, limoneno 10 %, geraniol 0,002 %)" },
];
/** EU allergens and IFRA substances the certificates name another way, without their CAS. */
const CAS_BY_NAME: Readonly<Record<string, readonly [string, string]>> = { "BENZENEMETHANOL, 4-METHOXY-": ["105-13-5", "Anise alcohol"], CUMINAL: ["122-03-2", "Cuminaldehyde"], LONGIFOLENE: ["475-20-7", "Longifolene"] };
const UNIDENTIFIED = /^(aromatic compound|aliphatic|unknown|acetyl-8,12-epoxygermacra-1,4-7-11-$)/i;

const comps = show("v3/datos/material_components.csv");
const header = comps.slice(0, comps.indexOf("\n")).split(",");
const all = parseCsvRecords(comps) as Rec[];
const common = (parseCsvRecords(show("v3/datos/materials.csv")) as Rec[]).filter((m) => !m.owner_id);
const nameOf = (id: Cell) => String(common.find((m) => m.id === id)?.name ?? "");

const casIn = (text: string) => [...text.matchAll(/\b\d{2,7}-\d{2}-\d\b/g)].map((m) => m[0]);
const regulated = new Set([
  ...(read("datos/ifra/51/estandar-cas.csv").map((r) => String(r.cas))),
  ...casIn(readFileSync("migracion-v3/web/alergenos-ue/anexo-iii.csv", "utf8")),
]);

const dropped: Rec[] = [];
for (const d of DROP) {
  const rows = all.filter((r) => r.material_id === d.material && String(r.source).includes(d.mark) && (!d.cas || d.cas.includes(String(r.component_cas))));
  if (rows.length !== d.rows) throw new Error(`${nameOf(d.material)}: se esperaban ${d.rows} filas que quitar y hay ${rows.length}`);
  dropped.push(...rows);
}
const gone = new Set(dropped.map((r) => r.id));
const stays = all.filter((r) => !gone.has(r.id));

const text = (n: number) => String(Number(n.toFixed(8)));
const pct = (n: Cell) => `${(Number(n) * 100).toLocaleString("es-ES", { maximumFractionDigits: 4 })} %`;
const amount = (r: Rec) => (r.amount_kind === "range" ? `${pct(r.min).replace(" %", "")} a ${pct(r.max)}` : pct(r.value));
const top = (r: Rec) => Number(r.value ?? r.max);
/** The certificates shout: «ALPHA-PHOTOSANTALOL A» → «alpha-Photosantalol A». */
const tidy = (name: string) => {
  const s = /[a-z]{4}/.test(name.replace(/^(alpha|beta|gamma|delta|trans|cis)-/, "")) ? name : name.toLowerCase();
  const spaced = s.replace(/^(alpha|beta|gamma|delta) /, "$1-").replace(/^(\d) /, "$1-");
  const [, pre, rest] = spaced.match(/^((?:(?:alpha|beta|gamma|delta|trans|cis|p|\d)-)*)(.*)$/)!;
  return pre + rest.charAt(0).toUpperCase() + rest.slice(1).replace(/ a$/, " A");
};
/** «LIMONENE – III/88» and «d-Limonene» are the limonene of the certificates. */
const plain = (name: string) => name.toLowerCase().replace(/\s*[–-]\s*iii\/\d+$/, "").replace(/\*$/, "").replace(/^d-/, "").trim();

const added: Rec[] = [];
const kept: string[] = [];
const small: string[] = [];
const report: string[] = [];
for (const m of MATERIALS) {
  if (nameOf(m.id) !== m.name) throw new Error(`${m.name}: no está en lo común de ${BASE}`);
  const existing = stays.filter((r) => r.material_id === m.id);
  const mine: Rec[] = [];
  const used = new Set<string>();
  const push = (cas: string | null, name: string, cells: Partial<Rec>, source: string) => {
    const was = existing.find((e) => (cas && e.component_cas === cas) || plain(String(e.component_name)) === plain(name));
    if (was) { kept.push(`| ${m.name} | ${mdCell(name)} ${amount(cells as Rec)} | ${amount(was)}, de ${mdCell(String(was.source).split(",")[0])} |`); return; }
    if (mine.some((r) => (cas && r.component_cas === cas) || r.component_name === name)) throw new Error(`${m.name} · ${name}: dos veces`);
    mine.push({
      id: uuidFor(`comp:tanda105:${m.id}:${cas ?? name}`), material_id: m.id, component_id: null, component_cas: cas, component_name: name,
      amount_kind: null, value: null, min: null, max: null, ...cells, authority: "literature", source,
    });
  };

  if (m.how === "declared") {
    for (const s of m.from) {
      const rows = read(join(IN, `${s.cmp}.csv`)).filter((r) => !String(r.analysis).startsWith("high end"));
      for (const r of rows) {
        const name = String(r.constituent);
        if (used.has(name)) continue; // the exact figure of the document before
        const other = m.skip?.[name];
        if (other) {
          if (![...used].includes(other) && !existing.some((e) => e.component_name === other)) throw new Error(`${m.name} · ${name}: falta ${other}`);
          kept.push(`| ${m.name} | ${mdCell(name)} ${String(r.note).match(/printed ([\d.-]+ %)/)?.[1] ?? pct(r.fraction)} | ya cuenta como «${mdCell(other)}» |`);
          continue;
        }
        used.add(name);
        const band = String(r.note ?? "").match(/^printed ([\d.]+)-([\d.]+) %/);
        if (band && Math.abs(Number(band[1]) / 100 - Number(r.fraction)) > 1e-9) throw new Error(`${m.name} · ${name}: la banda no cuadra`);
        const cells = band ? { amount_kind: "range", min: text(Number(band[1]) / 100), max: text(Number(band[2]) / 100) } : { amount_kind: "exact", value: text(Number(r.fraction)) };
        push(r.cas ? String(r.cas) : null, name, cells, `${s.cite}; ${band ? `band printed: ${band[1]}-${band[2]} %` : `printed: ${text(Number(r.fraction) * 100)} %`}; the house's figure for the product, not an analysis of the bottle; SHRPA ${s.cmp} (PR #187); batch 105`);
      }
    }
  } else {
    const analyses = m.from.flatMap((s) => {
      const rows = read(join(IN, `${s.cmp}.csv`));
      return [...new Set(rows.map((r) => String(r.analysis)))].map((a) => ({ label: a, rows: new Map(rows.filter((r) => r.analysis === a).map((r) => [String(r.constituent), r])) }));
    });
    const cite = `APPROXIMATE: ${m.from.map((s) => s.cite).join("; ")}; ${analyses.length === 1 ? "one analysis" : `${analyses.length} analyses, lowest to highest (0: one does not report it)`}, not the bottle bought; SHRPA ${m.from.map((s) => s.cmp).join(" and ")} (PR #187); batch 105`;
    const range = (v: readonly number[]) => ({ amount_kind: "range", min: text(Math.min(...v)), max: text(Math.max(...v)) });
    for (const j of JOINED[m.name] ?? []) {
      const v = analyses.map((a) => (j.peaks[a.label] ?? []).reduce((sum, p) => {
        const r = a.rows.get(p);
        if (!r) throw new Error(`${m.name} · ${a.label}: falta «${p}»`);
        return sum + Number(r.fraction);
      }, 0));
      if (v.some((x) => x === 0)) throw new Error(`${m.name} · ${j.name}: un análisis sin pico`);
      for (const peaks of Object.values(j.peaks)) for (const p of peaks) used.add(p);
      push(j.cas, j.name, range(v), `${cite}; ${j.why}`);
    }
    for (const name of new Set(analyses.flatMap((a) => [...a.rows.keys()]))) {
      if (used.has(name)) continue;
      const found = analyses.map((a) => a.rows.get(name));
      const v = found.map((r) => Number(r?.fraction ?? 0));
      const cas = CAS_BY_NAME[name]?.[0] ?? (String(found.find((r) => r?.cas)?.cas ?? "") || null);
      if (Math.max(...v) < 0.01 && !(cas && regulated.has(cas))) { small.push(`${m.name}: ${name}`); continue; }
      if (UNIDENTIFIED.test(name)) { kept.push(`| ${m.name} | ${mdCell(name)} ${pct(Math.max(...v))} | no se añade: el certificado no da el nombre completo de la sustancia |`); continue; }
      push(cas, CAS_BY_NAME[name]?.[1] ?? tidy(name), range(v), cite);
    }
  }
  mine.sort((a, b) => top(b) - top(a) || String(a.component_name).localeCompare(String(b.component_name)));
  const least = [...existing, ...mine].reduce((s, r) => s + Number(r.value ?? r.min ?? 0), 0);
  if (least > 1) throw new Error(`${m.name}: los mínimos suman ${least}`);
  added.push(...mine);
  report.push(`### ${m.name}\n\n${m.how === "declared" ? "**Del papel de tu producto.**" : "**Aproximada** (otros lotes de la misma planta y proceso)."} Añade ${mine.length}; suma al menos el ${pct(Math.round(least * 1000) / 1000)}. De ${m.from.map((s) => `\`${s.cmp}\``).join(" y ")}.\n\n| Constituyente | CAS | % |\n|---|---|---|\n${mine.map((r) => `| ${mdCell(String(r.component_name))} | ${r.component_cas ?? ""} | ${amount(r)} |`).join("\n")}`);
}
const ids = [...stays, ...added].map((r) => r.id);
if (new Set(ids).size !== ids.length) throw new Error("Ids repetidos");

mkdirSync(OUT, { recursive: true });
writeTable(join(OUT, "material_components.csv"), header, [...stays, ...added]);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 105 · Composiciones aproximadas, primera de dos

*Generada por \`migracion-v3/tanda-105-gcms-aproximados-1.ts\` sobre lo común de \`${BASE}\`. Reescribe \`material_components.csv\`: añade ${added.length} filas y quita ${dropped.length}. Común: se aprueba sin \`--cuenta\`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué composiciones aproximadas cargo en los materiales?»: «A: en dos tandas». Antes, 2026-12-19: «tener un GSMC aproximado de los materiales que voy a usar va a ser mejor que no tener nada en absoluto».

**Qué:** cinco materiales con lo que declara la casa de tu propio producto, y cinco con análisis publicados de la misma planta y proceso (cada fuente dice «APPROXIMATE»); en el gálbano solo se quitan filas repetidas. Autoridad \`literature\`: en IFRA salen **acotados, nunca dentro**. Tus versiones lo heredan y tus datos mandan. El script calcula cada cifra desde las tablas crudas de SHRPA (PR #187).

**Qué entra:** todo lo que llega al 1 % en algún análisis, y todo alérgeno de la UE o sustancia de IFRA con su CAS, por pequeña que sea. Quedan fuera ${small.length} constituyentes menores; están en las tablas de SHRPA.

**Qué cambia en IFRA** (\`v3/scripts/auditoria-ifra.test.ts\`, una gota de 30 mg en 2 g, antes y después): ningún material pasa a estar por encima de un límite. El bálsamo de tolú y el absoluto de pimienta negra dejan de salir sin datos. El citral del jengibre sube del 11 al 28 % de su techo. **Ojo con el ajenjo:** la app sigue contando la tuyona del anexo de IFRA (45 %), porque el anexo manda sobre la literatura, y el certificado de la casa dice 60 %. Se corrige cuando el ajenjo esté en tu cuenta, con autoridad de producto.

## Lo que se quita

| Material | Constituyente | Decía | Por qué |
|---|---|---|---|
${dropped.map((r) => `| ${nameOf(r.material_id)} | ${mdCell(String(r.component_name))} | ${amount(r)} | ${DROP.find((d) => d.material === r.material_id)!.why} |`).join("\n")}

## Lo que se añade

${report.join("\n\n")}

## Lo que no se añade

| Material | Constituyente | Por qué: lo que ya cuenta |
|---|---|---|
${kept.join("\n")}
`,
  "utf8",
);
console.log(`${OUT}: +${added.length}, -${dropped.length}, ${kept.length} apartadas, ${small.length} menores`);
