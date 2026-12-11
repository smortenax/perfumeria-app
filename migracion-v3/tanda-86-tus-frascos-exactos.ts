/**
 * Batch 86 (2026-12-11): into YOUR ACCOUNT, never into the common data. Your list of bottles, every
 * one with its exact %, made to agree with what your account has. The user, 2026-12-11: «yo voy a
 * ver si puedo sacar los datos de todas las diluciones … los pasaré aquí para que se suban a la app
 * por si acaso alguno no está y que se estandaricen todos»; and, with the list: «Ahí creo que sí
 * que están todas las distribuciones de todas las cosas hechas perfectas. Y los que no miran los
 * datos, que creo que hay 4 justo que no ponen los datos concretos, los revisamos justo antes de
 * subirlo todo a la app».
 *
 * Three inputs, all in tandas/86-tus-frascos-exactos/:
 *   - origen/frascos-diluciones.csv: your list (451 bottles: 230 factory ones, 221 made by you).
 *   - cuenta/materiales.csv and cuenta/frascos.csv: what your account has, read by
 *     `node migracion-v3/leer-frascos.ts <your email> --nube` (it only reads). From here the session
 *     sees only what came in through batches, not the bottles you made in the app.
 *   - The lab's materias-primas/_datos/frascos.csv at LAB_COMMIT (LAB, default ../Perfumery): it ties the lab's
 *     MAT-… ids to the app's bottles, and so to the app's material.
 *
 * For each bottle of the list that is a dilution (made by you, or a factory bottle that comes
 * diluted), against the bottles of your account of the same material:
 *   - it is there (the same % within 5 %, the same day first): its % becomes the exact one, and if it
 *     hangs from the common material or another of yours, it moves to your version (PR #146: what
 *     you saw with Veramoss and the labdanums);
 *   - it is not: it comes in new, hanging from your version and from the bottle it was made from;
 *   - spent («depleted») and still live in your account: it is archived.
 * A pure factory bottle is the material itself in the app: nothing to load. A bottle without its %
 * is left out and listed, for you to look at before loading. Nothing in your account that the list
 * does not have is touched: it is listed.
 *
 * The app's fraction is of the product as it came: the list's real % already multiplies by the purity
 * of the factory bottle (95 % alpha-pinene), and the app keeps the purity on the material. So the
 * fraction is the real % divided by that purity.
 *
 *   node migracion-v3/tanda-86-tus-frascos-exactos.ts
 * Approved with `aprobar.ts --cuenta 86-tus-frascos-exactos "…"`, loaded with
 * `cargar-laboratorio.ts <your email> --nube --tanda=86-tus-frascos-exactos`.
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/86-tus-frascos-exactos";
const LAB = process.env.LAB ?? "../Perfumery";
/** The lab's commit its bottles are read from (M2): perfumeria-lab, 2026-12-08, PR #27. */
const LAB_COMMIT = "b0d0c333ce57c604f17c5e55dd2548db4af82fcd";
const TODAY = "2026-12-11";
type Row = Record<string, string>;
type Rec = Record<string, Cell>;
const read = (path: string): Row[] => parseCsvRecords(readFileSync(path, "utf8"));

for (const f of ["origen/frascos-diluciones.csv", "cuenta/materiales.csv", "cuenta/frascos.csv"]) {
  if (!existsSync(join(OUT, f))) {
    console.error(`Falta ${OUT}/${f}. La cuenta se lee con: node migracion-v3/leer-frascos.ts <tu correo> --nube`);
    process.exit(1);
  }
}
/**
 * What the user corrected of the list, 2026-12-11. The wormwood: «en la Ajenjo hay una parte que era
 * una muestra, que esa estaba al 5%, pero luego lo compré puro … tenía uno puro y lo he diluido … El
 * que tenía de muestra ya se lo regalé a un amigo … no hace falta que haya un frasco del Ajenjo al
 * 5%». So the 10 % hangs from the pure oil, not from the sample, and the sample goes out; the 1 %
 * keeps its share of the 10 % (0,093032). The indole «at 0.1 %» (BTL-000525) says 99,27 % of the 1 %
 * bottle, 0,9874 %; the user: «del indol tengo uno al 0,1%, porque diluí desde el 1%»: the weight of
 * the list is wrong, and it stays out until its weights are known.
 */
const DROPPED: Readonly<Record<string, string>> = {
  "BTL-000016": "la muestra de ajenjo al 5 %: ya no la tienes (la regalaste)",
  "BTL-000525": "indol «at 0.1 %»: tu lista dice 99,27 % del frasco al 1 % (0,9874 %), y tú dices 0,1 %; faltan los pesos",
};
const FIXED: Readonly<Record<string, Partial<Row>>> = {
  "BTL-000215": { hecho_de: "PRD-ajenjo-aceite-esencial-perfumiarz", pct_real: "9.9981" }, // 0,099981 of the pure oil
  "BTL-000373": { pct_real: "0.930143239" }, // 0,093032 × 9,9981 %, rounded at 9 decimals
};
const list = read(join(OUT, "origen/frascos-diluciones.csv"))
  .filter((r) => !DROPPED[r.frasco])
  .map((r) => ({ ...r, ...FIXED[r.frasco] }) as Row);
const accountMaterials = read(join(OUT, "cuenta/materiales.csv"));
const accountBottles = read(join(OUT, "cuenta/frascos.csv"));
const labBottles = parseCsvRecords(
  execSync(`git -C "${LAB}" show ${LAB_COMMIT}:materias-primas/_datos/frascos.csv`, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }),
);

const DILUENTS: Readonly<Record<string, { id: string; name: string }>> = {
  "DIL-ethanol": { id: "8c6d2ffa-b0e9-562e-815c-a77973deb67e", name: "Etanol" },
  "DIL-dpg": { id: "2027b1c9-0d48-5111-b189-2011b3fef123", name: "DPG" },
  "DIL-ipm": { id: "cf125c5d-97fa-5752-a44b-642f7f3361f9", name: "IPM" },
  "DIL-tec": { id: "baae0ff9-eb1b-59e5-9e4e-31f84686acdb", name: "TEC" },
};

/**
 * Where a material of the list could not be found by the lab's bottles or by name, the session
 * says which of yours it is (a proposal of the session, in the report). Filled after reading the
 * account: MAT-… → the id of your version.
 */
const BY_HAND: Readonly<Record<string, string>> = {
  // Batch 58, your Maese Lab materials of 18 Nov (their English names hide the Spanish ones).
  "MAT-osmanto-absoluto": "3e8ed69c-f632-5234-a338-dd456de4f654", // Osmanthus absolute
  "MAT-tocoferol": "8a4fec3a-bd2a-5863-b55e-d266010f6e78", // Tocopherol (vitamin E)
  // Batch 66, your Perfumiarz bottles of 19 Nov: the product's own name.
  "MAT-tujopseno-natural": "9a01e26b-6134-5358-bf39-e2627e4e9710", // Thujopsene natural
  "MAT-ylang-ylang-extra-aceite-esencial": "3fb50db5-acaa-586b-9f87-e83578246b08", // Ylang Ylang Oil Extra
  "MAT-acetato-de-bornilo": "230bde4f-e14e-5b2d-b359-90e1ef82e6e8", // Bornyl Acetate
  "MAT-cafe-absoluto": "c4797f88-af87-5920-9270-bc8fa3a5d24d", // Coffee Absolute
  "MAT-delta-decalactona": "6140b382-9197-518f-9daa-d2e654519b0a", // Delta Decalactone
  "MAT-etil-linalol": "9fc06753-e66c-58c5-991e-80a64417caef", // Ethyl Linalool
  "MAT-gamma-valerolactona": "0461137a-fd9a-53f0-b72f-31aff555da4b", // Gamma Valerolactone
  "MAT-isolongifoleno": "a4084471-3c0b-590a-9bc1-5ae0d926f19b", // Isolongifolene
  "MAT-jengibre-fresco-aceite": "bda01cb2-d8e2-5d09-8bb8-f493a6606d34", // Ginger Oil Fresh (Madagascar)
  "MAT-lana-absoluto": "87204505-c135-54b2-8426-fa69560c1e12", // Wool Absolute
  "MAT-olibano-oman-aceite-esencial": "344e0f06-7a90-56e3-adf1-8fe8917f48bb", // Olibanum Oil (Oman)
  "MAT-pelargonato-de-etilo": "7c0b0fef-d6ee-5b87-9881-9a219cfb08c5", // Ethyl Pelargonate
  "MAT-petitgrain-bigarade-aceite-esencial": "27326dca-c41c-549d-902a-e073d478aa4d", // Petitgrain Bigarade
  "MAT-roble-extracto-co2": "fd0cca53-77c2-5700-9080-de31aad76c07", // Oakwood Chip SFE (SFE: CO2 extract)
  "MAT-yuzu-destilado-aceite-esencial": "27ba6b05-6b5c-5f4e-ad71-3535c7b82a41", // Yuzu Distilled
};

// ── Exact decimals ──────────────────────────────────────────────────────────────────────────────
type Q = { n: bigint; d: bigint };
function q(text: string): Q {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text.trim());
  if (!m) throw new Error(`«${text}» no es un número`);
  const decimals = m[2] ?? "";
  return { n: BigInt(m[1] + decimals), d: 10n ** BigInt(decimals.length) };
}
/** A fraction as text, exact when it ends; else rounded half up at 10 decimals. */
function decimalOf({ n, d }: Q): string {
  const PLACES = 10n;
  const scaled = (2n * n * 10n ** PLACES + d) / (2n * d);
  const digits = scaled.toString().padStart(Number(PLACES) + 1, "0");
  return `${digits.slice(0, -Number(PLACES))}.${digits.slice(-Number(PLACES))}`.replace(/\.?0+$/, "");
}
const ratio = (a: string) => Number(a);
const pctText = (fraction: string, digits = 4) =>
  (Number(fraction) * 100).toLocaleString("es-ES", { maximumFractionDigits: digits, useGrouping: false });

/** «at 0.1 %», «al 0.5 %», «factory bottle»: one way of writing it, «al 0,1 %» and «de fábrica». */
function labelOf(r: Row): string | null {
  const number = /(\d+(?:[.,]\d+)?)\s*%/.exec(r.etiqueta)?.[1]?.replace(".", ",");
  // A factory bottle says so; a bottle you made straight from the product («at 10 %») is yours.
  const factory = r.hecho_de.startsWith("PRD-") && /factory|fábrica|as bought/i.test(r.etiqueta || "factory");
  if (number) return factory ? `de fábrica, al ${number} %` : `al ${number} %`;
  return factory ? "de fábrica" : r.etiqueta || null;
}
/** The figure a name says («at 10 %», «al 10 %» → 10); NaN without one, which equals nothing. */
const numberIn = (label: string) => Number(/(\d+(?:[.,]\d+)?)\s*%/.exec(label)?.[1]?.replace(",", ".") ?? NaN);
/** The % its name says, to catch a name and a weight that do not agree (Indol «at 0.1 %» at 0.9874 %). */
const nominalOf = (r: Row) => Number(/(\d+(?:[.,]\d+)?)\s*%/.exec(r.etiqueta)?.[1]?.replace(",", ".") ?? NaN);

// ── Names ───────────────────────────────────────────────────────────────────────────────────────
const norm = (s: string) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[™®]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const aliasesOf = (m: Row): string[] => {
  try {
    const list: unknown = m.aliases ? JSON.parse(m.aliases) : [];
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return m.aliases.replace(/^\{|\}$/g, "").split(",").map((a) => a.replace(/^"|"$/g, ""));
  }
};
// The names of the common materials, from every batch (the account has only those its bottles hang from).
const commonName = new Map<string, string>();
const commonNames = new Map<string, string[]>();
for (const dir of readdirSync("migracion-v3/tandas").sort()) {
  const file = join("migracion-v3/tandas", dir, "materials.csv");
  if (!existsSync(file)) continue;
  for (const r of read(file)) {
    if (r.based_on_id || !r.name) continue;
    commonName.set(r.id, r.name);
    commonNames.set(r.id, [...new Set([...(commonNames.get(r.id) ?? []), r.name, ...aliasesOf(r)])]);
  }
}
const material = new Map(accountMaterials.map((m) => [m.id, m]));
const nameOf = (id: string) => material.get(id)?.name ?? commonName.get(id) ?? id.slice(0, 8);
const versionText = (id: string) => {
  const name = nameOf(id);
  const supplier = material.get(id)?.supplier;
  return supplier && !name.includes(supplier) ? `${name} (${supplier})` : name;
};
const mine = accountMaterials.filter((m) => m.common !== "true" && m.status !== "archived");
const baseOf = (id: string) => material.get(id)?.based_on_id || id;

// ── Which material of yours each MAT of the list is ─────────────────────────────────────────────
const bottleById = new Map(accountBottles.map((b) => [b.id, b]));
const liveCount = (id: string) => accountBottles.filter((b) => b.material_id === id && !b.archived_at).length;
const supplierOf = (sup: string) => norm(sup.replace(/^SUP-/, "").replace(/-/g, " ")).split(" ")[0];
const pickBySupplier = (ids: string[], sup: string): string[] => {
  const s = supplierOf(sup);
  const same = ids.filter((id) => s && norm(material.get(id)?.supplier ?? "").includes(s));
  return same.length > 0 ? same : ids;
};
const best = (ids: string[]) => [...new Set(ids)].sort((a, b) => liveCount(b) - liveCount(a) || a.localeCompare(b))[0];

type Resolved = { id: string; how: string } | { id: null; how: string };
function resolve(mat: string, name: string, supplier: string): Resolved {
  if (BY_HAND[mat]) {
    if (!material.has(BY_HAND[mat])) return { id: null, how: `tu versión ${BY_HAND[mat].slice(0, 8)} (tandas 58 y 66) aún no está en tu cuenta: carga antes las pendientes` };
    return { id: BY_HAND[mat], how: "a mano (propuesta de la sesión)" };
  }
  const viaLab = labBottles.filter((l) => l.material_id === mat && bottleById.has(l.id)).map((l) => bottleById.get(l.id)!.material_id);
  const versions = (base: string) => mine.filter((m) => m.based_on_id === base).map((m) => m.id);
  if (viaLab.length > 0) {
    const ownVersions = viaLab.filter((id) => material.get(id)?.based_on_id);
    if (ownVersions.length > 0) return { id: best(pickBySupplier(ownVersions, supplier)), how: "por sus frascos del laboratorio" };
    const fromCommon = pickBySupplier(viaLab.flatMap(versions), supplier);
    if (fromCommon.length > 0) return { id: best(fromCommon), how: "tu versión del común del que cuelgan sus frascos" };
  }
  const n = norm(name);
  const named = mine.filter((m) =>
    [m.name, ...aliasesOf(m), ...(commonNames.get(m.based_on_id) ?? []), material.get(m.based_on_id)?.name ?? ""].some((x) => x && norm(x) === n),
  );
  if (named.length > 0) return { id: best(pickBySupplier(named.map((m) => m.id), supplier)), how: "por el nombre" };
  return { id: null, how: viaLab.length > 0 ? `solo el común «${nameOf(viaLab[0])}», sin versión tuya` : "no encontrado en tu cuenta" };
}

// ── The list: which bottles are dilutions, and their fraction in the app ────────────────────────
const byBtl = new Map(list.map((r) => [r.frasco, r]));
const factoryOf = (r: Row): Row => (r.hecho_de.startsWith("BTL-") ? factoryOf(byBtl.get(r.hecho_de)!) : r);
const isPurityOnly = (r: Row) => r.hecho_de.startsWith("PRD-") && r.fraccion_propia === "1" && !r.disolventes;
/** The fraction as the app keeps it: real % ÷ 100 ÷ the purity of the factory bottle it comes from. */
function appFraction(r: Row): string | null {
  if (!r.pct_real) return null;
  const real = q(r.pct_real);
  const factory = factoryOf(r);
  const purity = isPurityOnly(factory) ? q(factory.pct_real) : { n: 100n, d: 1n };
  return decimalOf({ n: real.n * purity.d, d: real.d * purity.n });
}
/**
 * How far apart the app and the list can be and still say the same: the list's last digit (its %,
 * divided by the purity) and the six decimals the batches keep. Within that the app's figure stays,
 * since it comes from the weights; beyond it (an «al 10 %» typed in the app, 9,8677 % weighed) the
 * list's goes in.
 */
function roundingOf(r: Row): number {
  const digits = r.pct_real.split(".")[1]?.length ?? 0;
  const factory = factoryOf(r);
  const purity = isPurityOnly(factory) ? Number(factory.pct_real) / 100 : 1;
  return (0.5 * 10 ** -(digits + 2)) / purity + 0.5e-6;
}
const depth = (r: Row): number => (r.hecho_de.startsWith("BTL-") ? 1 + depth(byBtl.get(r.hecho_de)!) : 0);
const bottles = list.filter((r) => !(r.hecho_de.startsWith("PRD-") && (r.pct_real === "100" || isPurityOnly(r))));
const pureFactory = list.length - bottles.length;
bottles.sort((a, b) => depth(a) - depth(b) || a.frasco.localeCompare(b.frasco));

// ── Match each MAT's bottles with the account's ────────────────────────────────────────────────
const resolved = new Map<string, Resolved>();
const keyOf = (r: Row) => `${r.material_id}|${r.proveedor}`;
for (const r of list) if (!resolved.has(keyOf(r))) resolved.set(keyOf(r), resolve(r.material_id, r.material, r.proveedor));
const familyOf = (target: string) => {
  const base = baseOf(target);
  return new Set([target, base, ...accountMaterials.filter((m) => m.based_on_id === base).map((m) => m.id)]);
};
const TOLERANCE = 0.05;
const appIdOf = new Map<string, string>(); // BTL-… → the app's bottle
const claimed = new Set<string>();
const conflicted = new Set<string>(); // BTL-… left out: the same bottle as one of the account, at another %
for (const key of [...new Set(bottles.map(keyOf))].sort()) {
  const target = resolved.get(key)!;
  if (!target.id) continue;
  const family = familyOf(target.id);
  const ours = bottles.filter((r) => keyOf(r) === key && r.pct_real);
  const theirs = accountBottles.filter((b) => family.has(b.material_id));
  // The same day first; then a live bottle of the list before a spent one (two at 1,44 % of osmanthus); then the closest.
  const pairs: Array<{ r: Row; b: Row; score: [number, number, number] }> = [];
  for (const r of ours) {
    const f = ratio(appFraction(r)!);
    for (const b of theirs) {
      const diff = Math.abs(ratio(b.fraction) - f) / f;
      if (diff <= TOLERANCE) pairs.push({ r, b, score: [b.made_on === r.hecho_el ? 0 : 1, r.estado === "depleted" ? 1 : 0, diff] });
    }
  }
  pairs.sort((x, y) => x.score[0] - y.score[0] || x.score[1] - y.score[1] || x.score[2] - y.score[2] || x.r.frasco.localeCompare(y.r.frasco) || x.b.id.localeCompare(y.b.id));
  for (const { r, b } of pairs) {
    if (appIdOf.has(r.frasco) || claimed.has(b.id)) continue;
    appIdOf.set(r.frasco, b.id);
    claimed.add(b.id);
  }
}

// ── What the batch writes ──────────────────────────────────────────────────────────────────────
const newBottles: Rec[] = [];
const diluents: Rec[] = [];
const changes: Rec[] = [];
const report = { fixed: [] as string[], moved: [] as string[], fresh: [] as string[], archived: [] as string[], same: 0, noPct: [] as string[], noMaterial: new Map<string, string[]>(), archivedThere: [] as string[], otherVersion: [] as string[], conflicts: [] as string[], misnamed: [] as string[] };
const source = (r: Row) => `tu lista de frascos (frascos-diluciones.csv, 2026-12-11), ${r.frasco}`;
for (const r of bottles) {
  const target = resolved.get(keyOf(r))!;
  const fraction = appFraction(r);
  const what = `${r.material} ${r.etiqueta ? `«${r.etiqueta}»` : ""} (${r.frasco})`;
  if (!fraction) {
    report.noPct.push(`${what}: ${r.estado}, sin % en la lista`);
    continue;
  }
  if (!target.id) {
    const list = report.noMaterial.get(r.material) ?? [];
    list.push(`${r.frasco} ${pctText(fraction)} %`);
    report.noMaterial.set(r.material, list);
    continue;
  }
  const nominal = nominalOf(r);
  if (nominal > 0 && !r.hecho_de.startsWith("PRD-") && Math.max(nominal / Number(r.pct_real), Number(r.pct_real) / nominal) > 1.2)
    report.misnamed.push(`${r.material} «${r.etiqueta}» (${r.frasco}): pesado al ${pctText(String(Number(r.pct_real) / 100), 6)} %`);
  const there = appIdOf.get(r.frasco);
  if (there) {
    const b = bottleById.get(there)!;
    let touched = false;
    if (Math.abs(ratio(b.fraction) - ratio(fraction)) > roundingOf(r)) {
      changes.push({ table: "lab_dilutions", id: b.id, column: "fraction", before: b.fraction, after: fraction });
      report.fixed.push(`| ${r.material} | ${b.label || "—"} | ${pctText(b.fraction)} % | **${pctText(fraction, 6)} %** | ${r.hecho_el || "—"} |`);
      touched = true;
    }
    const onCommon = material.get(b.material_id)?.common === "true" || !material.get(b.material_id)?.based_on_id;
    if (b.material_id !== target.id && !onCommon) {
      report.otherVersion.push(`| ${r.material} ${pctText(fraction)} % (${r.frasco}) | ${nameOf(b.material_id)} (${material.get(b.material_id)?.supplier || "—"}) | ${nameOf(target.id)} (${material.get(target.id)?.supplier || "—"}) |`);
    } else if (b.material_id !== target.id) {
      changes.push({ table: "lab_dilutions", id: b.id, column: "material_id", before: b.material_id, after: target.id });
      report.moved.push(`| ${r.material} | ${b.label || "—"} | ${nameOf(b.material_id)}${material.get(b.material_id)?.common === "true" ? " (común)" : ""} | ${nameOf(target.id)} (${material.get(target.id)?.supplier || "—"}) |`);
      touched = true;
    }
    if (r.estado === "depleted" && !b.archived_at) {
      changes.push({ table: "lab_dilutions", id: b.id, column: "archived_at", before: "", after: `${TODAY}T12:00:00+01:00` });
      report.archived.push(`${r.material} ${b.label || pctText(fraction)}`);
      touched = true;
    }
    if (r.estado !== "depleted" && b.archived_at) report.archivedThere.push(`${r.material} ${pctText(fraction)} % (${r.frasco}, ${r.estado} en tu lista; archivado en la app)`);
    if (!touched) report.same++;
    continue;
  }
  if (r.estado === "depleted") continue; // spent and never in the app: nothing to bring
  const family = familyOf(target.id);
  // The same day and the same name, or the same %, as a bottle of the account: the same bottle at
  // another %, or a bottle your list has twice (osmanthus: its mother as a factory bottle and as yours).
  const twin = accountBottles.find(
    (b) =>
      family.has(b.material_id) && b.made_on && b.made_on === r.hecho_el &&
      (numberIn(b.label ?? "") === numberIn(r.etiqueta) || Math.abs(ratio(b.fraction) - ratio(fraction)) / ratio(fraction) <= TOLERANCE),
  );
  // The user, 2026-12-11: «si hay algo que está mal, lo más probable es que esté mal en la app y no que esté mal en el
  // formato». The same bottle, the list's % fits its name and the app's is far from it (thujopsene «at 5 %» at 98 %): the
  // list's goes in.
  const off = (pct: number) => Math.max(pct / numberIn(r.etiqueta), numberIn(r.etiqueta) / pct) > 1.2;
  if (twin && !claimed.has(twin.id) && !off(Number(r.pct_real)) && off(ratio(twin.fraction) * 100)) {
    claimed.add(twin.id);
    appIdOf.set(r.frasco, twin.id);
    changes.push({ table: "lab_dilutions", id: twin.id, column: "fraction", before: twin.fraction, after: fraction });
    report.fixed.push(`| ${r.material} | ${twin.label || "—"} | ${pctText(twin.fraction)} % | **${pctText(fraction, 6)} %** (la app no cuadraba con su nombre) | ${r.hecho_el || "—"} |`);
    continue;
  }
  if (twin || conflicted.has(r.hecho_de)) {
    conflicted.add(r.frasco);
    const twice = twin && claimed.has(twin.id);
    if (twin) claimed.add(twin.id);
    report.conflicts.push(
      twin
        ? `| ${r.material} «${labelOf(r)}», ${r.hecho_el} | ${pctText(twin.fraction)} %${twice ? ", ya emparejado con otro de tu lista" : ""} | ${pctText(fraction, 6)} % (${r.frasco}) |`
        : `| ${r.material} «${labelOf(r)}», ${r.hecho_el || "—"} | — | ${pctText(fraction, 6)} % (${r.frasco}), hecho de un frasco en conflicto |`,
    );
    continue;
  }
  const id = uuidFor(`frasco:lista:${r.frasco}`);
  appIdOf.set(r.frasco, id);
  const parent = r.hecho_de.startsWith("BTL-") ? appIdOf.get(r.hecho_de) ?? null : null;
  const kinds = r.disolventes ? r.disolventes.split(";") : [];
  newBottles.push({
    id,
    user_id: null,
    material_id: target.id,
    fraction,
    solvent: null,
    made_on: r.hecho_el || null,
    description: [
      r.hecho_de.startsWith("PRD-") ? "Frasco de fábrica" : `Hecho de ${r.hecho_de}${parent ? "" : " (ese frasco no está en la app)"}`,
      r.masa_mg ? `${r.masa_mg} mg` : null,
      r.estado === "pending" ? "pendiente en tu lista" : null,
      source(r),
    ]
      .filter(Boolean)
      .join("; ") + ".",
    label: labelOf(r),
    material_mass_ug: null,
    source_dilution_id: parent,
    archived_at: null,
  });
  const shares = r.fracciones_disolvente ? r.fracciones_disolvente.split(";") : [];
  kinds.forEach((kind, position) => {
    const diluent = DILUENTS[kind];
    if (!diluent) throw new Error(`${r.frasco}: disolvente ${kind} sin id`);
    // One diluent: the rest of the bottle (as batch 80). Several: the shares your list gives.
    const share = kinds.length === 1 ? decimalOf({ n: q(fraction).d - q(fraction).n, d: q(fraction).d }) : shares[position];
    diluents.push({ id: uuidFor(`frasco:${id}:${diluent.id}`), dilution_id: id, user_id: null, diluent_id: diluent.id, mass_ug: null, fraction: share, position });
  });
  report.fresh.push(`| ${r.material} | ${versionText(target.id)} | **${pctText(fraction, 6)} %** | ${labelOf(r) || "—"} | ${r.hecho_el || "—"} | ${kinds.map((k) => DILUENTS[k].name).join(" + ") || "—"} | ${r.estado} |`);
}

// The account's bottles of these materials that the list does not have: listed, not touched.
const families = new Set([...resolved.values()].flatMap((t) => (t.id ? [...familyOf(t.id)] : [])));
const notInList = accountBottles
  .filter((b) => families.has(b.material_id) && !claimed.has(b.id) && !b.archived_at)
  .map((b) => `${nameOf(b.material_id)} ${pctText(b.fraction)} %${b.label ? ` «${b.label}»` : ""}${b.made_on ? `, ${b.made_on}` : ""}`)
  .sort();

writeTable(join(OUT, "lab_dilutions.csv"), ["id", "user_id", "material_id", "fraction", "solvent", "made_on", "description", "label", "material_mass_ug", "source_dilution_id", "archived_at"], newBottles);
writeTable(join(OUT, "lab_dilution_diluents.csv"), ["id", "dilution_id", "user_id", "diluent_id", "mass_ug", "fraction", "position"], diluents);
writeTable(join(OUT, "cambiar.csv"), ["table", "id", "column", "before", "after"], changes);

const table = (head: string, rows: string[]) => (rows.length ? `${head}\n${rows.join("\n")}\n` : "Ninguno.\n");
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 86 · Tus frascos, con su % exacto

*Generada por \`migracion-v3/tanda-86-tus-frascos-exactos.ts\` (${TODAY}). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-laboratorio.ts <correo> --nube --tanda=86-tus-frascos-exactos\`, **después de las tandas pendientes** (\`cargar-pendientes.ts\`). Sin aprobar.*

**Por qué:** el usuario, 2026-12-11: «los pasaré aquí para que se suban a la app por si acaso alguno no está y que se estandaricen todos».

**De dónde:** tu lista (${list.length} frascos) contra lo que tiene tu cuenta (${accountBottles.length} frascos, leídos con \`leer-frascos.ts\`), unidos por los frascos del laboratorio en \`perfumeria-lab@${LAB_COMMIT.slice(0, 7)}\`. ${pureFactory} son frascos de fábrica puros: en la app son el material mismo y no se cargan como frasco.

## Resumen

- Iguales, no se tocan: **${report.same}**
- Se les pone el % exacto: **${report.fixed.length}**
- Se pasan a tu versión del material: **${report.moved.length}**
- Nuevos: **${report.fresh.length}**
- Se archivan (agotados en tu lista): **${report.archived.length}**
- El mismo frasco a otro %, sin cargar hasta que decidas: **${report.conflicts.length}**
- Sin % en tu lista, a revisar antes de cargar: **${report.noPct.length}**
- Materiales que no encuentro entre los tuyos: **${report.noMaterial.size}**

## Corregido o apartado por lo que dijiste (2026-12-11)

${Object.entries(DROPPED).map(([b, why]) => `- Fuera ${b}: ${why}.`).join("\n")}
- El ajenjo al 10 % (BTL-000215) sale del aceite puro, no de la muestra: 9,9981 %, como en la app. El de 1 % (BTL-000373), 0,930143 %.

## A revisar antes de cargar

${report.noPct.map((x) => `- ${x}`).join("\n") || "Ninguno."}

## Emparejados a mano (propuesta de la sesión)

Tu lista los llama en español y tu versión tiene el nombre del producto; la sesión dice cuál es cuál.

${[...new Set(list.filter((r) => BY_HAND[r.material_id] && material.has(BY_HAND[r.material_id])).map((r) => `- ${r.material} → ${versionText(BY_HAND[r.material_id])}`))].join("\n") || "Ninguno."}

## Materiales sin versión tuya

Sus frascos no entran hasta saber de qué material tuyo cuelgan.

${[...report.noMaterial].map(([m, b]) => `- **${m}** (${resolvedText(m)}): ${b.join(", ")}`).join("\n") || "Ninguno."}

## % exacto

${table("| Material | Nombre en la app | Antes | Ahora | Hecho el |\n|---|---|---|---|---|", report.fixed)}
## Pasan a tu versión

${table("| Material | Frasco | Colgaba de | Pasa a |\n|---|---|---|---|", report.moved)}
## Nuevos

${table("| Material | Tu versión | % | Nombre | Hecho el | Disolvente | En tu lista |\n|---|---|---|---|---|---|---|", report.fresh)}
## El mismo frasco, a otro % (no se cargan: tú decides)

Mismo material y mismo día que uno de tu cuenta, con el mismo nombre o el mismo %: o es el mismo frasco a otro %, o tu lista lo tiene dos veces. Y los frascos que salen de ellos.

${table("| Frasco | En la app | En tu lista |\n|---|---|---|", report.conflicts)}
## El nombre y el peso no cuadran

${report.misnamed.map((x) => `- ${x}`).join("\n") || "Ninguno."}

## En otro material tuyo (no se mueven: tú decides)

${table("| En tu lista | Cuelga en la app de | La lista lo pone en |\n|---|---|---|", report.otherVersion)}
## Se archivan

${report.archived.map((x) => `- ${x}`).join("\n") || "Ninguno."}

## Archivados en la app, vivos en tu lista (no se tocan)

${report.archivedThere.map((x) => `- ${x}`).join("\n") || "Ninguno."}

## En tu cuenta y no en tu lista (no se tocan)

${notInList.map((x) => `- ${x}`).join("\n") || "Ninguno."}
`,
  "utf8",
);
function resolvedText(materialName: string): string {
  const r = list.find((x) => x.material === materialName)!;
  return resolved.get(keyOf(r))!.how;
}
console.log(
  `Tanda 86: ${report.same} iguales, ${report.fixed.length} con % exacto, ${report.moved.length} a tu versión, ${report.fresh.length} nuevos, ${report.archived.length} archivados, ${report.conflicts.length} en conflicto, ${report.noPct.length} sin %, ${report.noMaterial.size} materiales sin versión tuya.`,
);
