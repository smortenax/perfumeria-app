/**
 * Loads into your account, in one go and in order, every batch of yours that may still be pending
 * (the user, 2026-12-03: «con un copy-paste … se carguen todas las cosas que faltan por cargar»).
 * For each batch, in the order of PENDING:
 *   1. it must be approved (each CSV with its hash in aprobadas.csv), or it stops there;
 *   2. a check first (cargar-laboratorio.ts --prueba): loads and undoes it, and says how many rows
 *      are new, changed or the same;
 *   3. all the same → already loaded, nothing to do;
 *      rows you already have that would change → not loaded (you changed them in the app, and a load
 *      would undo it), unless --forzar; it says which batch, so you can look with --prueba;
 *      a new bottle of a material that already has one of yours made the same day → not loaded
 *      (you may have entered it by hand), unless --forzar;
 *      otherwise → loaded for real (cargar-laboratorio.ts, the same checks and one transaction).
 * Any error stops it: the batches after it may need it (59 needs 58; 80 needs 58 and 59).
 * Run again, it does nothing new.
 *
 *   node migracion-v3/cargar-pendientes.ts <the email of your account> --nube
 *   node migracion-v3/cargar-pendientes.ts <email>                 (the local Supabase)
 *   node migracion-v3/cargar-pendientes.ts <email> --nube --forzar (loads also what the checks hold back)
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";

/** Your batches that may not be in your account yet (approved for it, not by the publishing Action), in load order. */
const PENDING = [
  "53-tu-ambar-gris",
  "58-tus-altas-maese-18-nov",
  "59-frascos-17-nov",
  "66-tus-frascos-perfumiarz-19-nov",
  "68-tu-peomosa",
  "70-tus-nombres-constituyentes",
  "73-tus-aislados-guia",
  "76-tu-frasco-de-ajenjo",
  "78-tu-eugenol-guia",
  "79-tus-frascos-de-fabrica",
  "80-frascos-18-19-nov",
  "81-narcisse-puro",
  "82-formula-ylang-base", // a formula: loaded by cargar-formula.ts
  "84-archivar-repetidos",
  "85-tu-salicilato-de-bencilo",
  "86-tus-frascos-exactos",
  "87-tus-dos-laudanos",
  "88-sin-neat",
  // 89-tu-geranio-bulgaro: out (2026-12-21). Its «I have it» was already in the account, made in the app, and the load stopped there.
  "96-tus-productos-perfumiarz-13-dic", // needs batch 95 (common) published first
  // 97-archivar-tocoferol: out (2026-12-21). It archives the Tocopherol without a shop (7e7126d0), which holds your
  // bottle and 4 weighings; batch 98 archived the other one (Maese Lab, empty). It waits for the user to choose which stays.
  "98-archivar-repetidos", // already loaded from the PC on 2026-12-21: here it reads «ya estaba cargada»
];

const email = process.argv[2];
const cloud = process.argv.includes("--nube");
const force = process.argv.includes("--forzar");
if (!email || email.startsWith("--")) {
  console.error("Uso: node migracion-v3/cargar-pendientes.ts <el correo de tu cuenta> --nube");
  process.exit(1);
}

const approved = parseCsvRecords(readFileSync("migracion-v3/tandas/aprobadas.csv", "utf8"));
const unapproved = (batch: string) =>
  readdirSync(join("migracion-v3/tandas", batch))
    .filter((f) => f.endsWith(".csv"))
    .filter((f) => {
      const hash = createHash("sha256").update(readFileSync(join("migracion-v3/tandas", batch, f), "utf8"), "utf8").digest("hex");
      return approved.filter((r) => r.tanda === batch && r.archivo === f).at(-1)?.sha256 !== hash;
    });

/** cargar-laboratorio.ts for one batch (cargar-formula.ts for a formula); its lines, or it throws with them. */
function load(batch: string, check: boolean): string[] {
  const script = existsSync(join("migracion-v3/tandas", batch, "formula.csv")) ? "migracion-v3/cargar-formula.ts" : "migracion-v3/cargar-laboratorio.ts";
  const args = [script, email, `--tanda=${batch}`, ...(cloud ? ["--nube"] : []), ...(check ? ["--prueba"] : [])];
  const run = spawnSync(process.execPath, args, { encoding: "utf8" });
  const lines = `${run.stdout ?? ""}`.split(/\r?\n/).filter(Boolean);
  if (run.status !== 0) {
    // The error's own line (Node prints the stack and its version after it).
    const err = `${run.stderr ?? ""}`.split(/\r?\n/);
    const at = err.findIndex((l) => /^\w*Error\b/.test(l.trim()));
    const message = at < 0 ? err.filter(Boolean).slice(0, 1) : err.slice(at, ((e) => (e < 0 ? undefined : e))(err.findIndex((l, i) => i > at && /^\s+at /.test(l))));
    throw new Error(`${batch}${check ? " (prueba)" : ""}: ${message.join("\n").trim() || "falló"}`);
  }
  return lines;
}

/** What the check says: rows new, changed and the same; cells and rows that the batch would still change or delete. */
function tally(lines: string[]) {
  let fresh = 0;
  let changed = 0;
  let same = 0;
  let cells = 0;
  let removed = 0;
  for (const line of lines) {
    const t = /: \d+ filas; (\d+) nuevas, (\d+) cambiadas, (\d+) iguales\./.exec(line);
    if (t) [fresh, changed, same] = [fresh + Number(t[1]), changed + Number(t[2]), same + Number(t[3])];
    const c = /cambiar\.csv: \d+ cambios; (\d+) encontraron/.exec(line);
    if (c) cells += Number(c[1]);
    const b = /; (\d+) borradas,/.exec(line);
    if (b) removed += Number(b[1]);
  }
  return { fresh, changed, same, cells, removed };
}

// The account and its bottles, to see a bottle you may have entered by hand before the batch.
const postgres = createRequire(join(process.cwd(), "v3/package.json"))("postgres");
const url = cloud
  ? (() => {
      const line = readFileSync("v3/.env.local", "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL_CLOUD="));
      if (!line) throw new Error("v3/.env.local no tiene DATABASE_URL_CLOUD: no se carga nada.");
      return line.slice("DATABASE_URL_CLOUD=".length).trim().replace(/^"(.*)"$/, "$1");
    })()
  : (process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:55322/postgres");
const sql = postgres(url, { max: 1, onnotice: () => {} });

async function twins(batch: string): Promise<string[]> {
  const file = join("migracion-v3/tandas", batch, "lab_dilutions.csv");
  if (!existsSync(file)) return [];
  const rows = parseCsvRecords(readFileSync(file, "utf8"));
  const found = await sql`
    select d.id, d.label, d.made_on, m.name
    from lab_dilutions d join materials m on m.id = d.material_id
    join auth.users u on u.id = d.user_id and lower(u.email) = lower(${email})
    where d.archived_at is null
      and (d.material_id::text, d.made_on) in (select * from unnest(${rows.map((r) => r.material_id)}::text[], ${rows.map((r) => r.made_on)}::text[]))
      and d.id <> all(${rows.map((r) => r.id)}::uuid[])`;
  return found.map((r: { name: string; label: string | null; made_on: string }) => `${r.name} (${r.label ?? "sin nombre"}, ${r.made_on})`);
}

const summary: string[] = [];
try {
  for (const batch of PENDING) {
    const missing = unapproved(batch);
    if (missing.length > 0) {
      summary.push(`${batch}: SIN APROBAR (${missing.join(", ")}). Paro aquí: apruébala y vuelve a lanzar.`);
      break;
    }
    const twin = await twins(batch);
    const check = tally(load(batch, true));
    if (check.fresh === 0 && check.changed === 0 && check.cells === 0 && check.removed === 0) {
      summary.push(`${batch}: ya estaba cargada${check.same > 0 ? ` (${check.same} filas iguales)` : ""}.`);
      continue;
    }
    if (!force && check.changed > 0) {
      summary.push(`${batch}: NO cargada. ${check.changed} filas que ya tienes cambiarían (¿las cambiaste en la app?). Míralo con: node migracion-v3/cargar-laboratorio.ts ${email} --tanda=${batch}${cloud ? " --nube" : ""} --prueba ; o cárgala igual con --forzar.`);
      continue;
    }
    if (!force && twin.length > 0) {
      summary.push(`${batch}: NO cargada. Ya tienes frasco del mismo material y del mismo día: ${twin.join("; ")}. Si lo diste de alta a mano, archívalo o lanza con --forzar.`);
      continue;
    }
    const lines = load(batch, false);
    summary.push(`${batch}: CARGADA. ${lines.filter((l) => !l.startsWith("En la cuenta")).join(" ")}`);
  }
} catch (error) {
  summary.push(`ERROR, paro aquí: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
console.log(`\nCuenta ${email}${cloud ? " (nube)" : " (local)"}:`);
for (const line of summary) console.log(`- ${line}`);
