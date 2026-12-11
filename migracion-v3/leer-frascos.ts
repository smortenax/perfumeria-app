/**
 * Reads, and only reads, the bottles and the versions of your account, for batch 86. From here the
 * session sees only what went in through batches; the bottles you made in the app (25-26 Nov,
 * 2-3 Dec) live only in your account. Batch 86 compares your list of bottles with this, so that a
 * bottle you already have gets its exact % and does not come in twice.
 *
 * It writes two CSVs in migracion-v3/tandas/86-tus-frascos-exactos/cuenta/ and changes nothing in
 * the database (a read-only transaction).
 *
 *   node migracion-v3/leer-frascos.ts <the email of your account> --nube   (the cloud: DATABASE_URL_CLOUD of v3/.env.local)
 *   node migracion-v3/leer-frascos.ts <email>                              (the local Supabase)
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { writeTable } from "./lib/csv.ts";

const postgres = createRequire(join(process.cwd(), "v3/package.json"))("postgres");
const OUT = "migracion-v3/tandas/86-tus-frascos-exactos/cuenta";
const email = process.argv[2];
if (!email) {
  console.error("Uso: node migracion-v3/leer-frascos.ts <el correo de tu cuenta> --nube");
  process.exit(1);
}

function cloudUrl(): string {
  const line = readFileSync("v3/.env.local", "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL_CLOUD="));
  if (!line) throw new Error("v3/.env.local no tiene DATABASE_URL_CLOUD.");
  return line.slice("DATABASE_URL_CLOUD=".length).trim().replace(/^"(.*)"$/, "$1");
}

const url = process.argv.includes("--nube")
  ? cloudUrl()
  : (process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:55322/postgres");
const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  const users = await sql`select id from auth.users where lower(email) = lower(${email})`;
  if (users.length !== 1) throw new Error(`No hay ninguna cuenta con el correo ${email} en esa base.`);
  const owner: string = users[0].id;
  const [materials, bottles] = await sql.begin("read only", async (db: typeof sql) => [
    await db`
      select id, name, based_on_id, supplier, product, status, aliases::text as aliases, owner_id is null as common
      from materials
      where owner_id = ${owner} or id in (select material_id from lab_dilutions where user_id = ${owner})`,
    await db`
      select id, material_id, fraction::text as fraction, solvent, made_on, label, description,
        material_mass_ug::text as material_mass_ug, source_dilution_id, archived_at::text as archived_at
      from lab_dilutions where user_id = ${owner}`,
  ]);
  writeTable(`${OUT}/materiales.csv`, ["id", "name", "based_on_id", "supplier", "product", "status", "aliases", "common"], materials);
  writeTable(
    `${OUT}/frascos.csv`,
    ["id", "material_id", "fraction", "solvent", "made_on", "label", "description", "material_mass_ug", "source_dilution_id", "archived_at"],
    bottles,
  );
  console.log(`Leído de la cuenta de ${email}: ${materials.length} materiales (tuyos, y los comunes de los que cuelga algún frasco) y ${bottles.length} frascos, en ${OUT}/. No se ha cambiado nada.`);
} finally {
  await sql.end();
}
