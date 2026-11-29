/**
 * Puts back into your account what the lab's nightly copy keeps (S-10 of S-RPA): the 27 tables of
 * yours that perfumeria-lab/datos-app/ holds, one CSV each, as its herramientas/copia-app/copiar.py
 * writes them. For the day Supabase loses your data, or part of it.
 *
 * It only adds: a row of the copy that your account already has (by its id) is left as it is, even
 * if it differs; nothing is changed or deleted. So it can be run on an empty account (a new
 * project) or on one that lost some rows, and run again it adds nothing. Every row gets your id as
 * its owner (a new project gives your account a new id). One transaction: if a row cannot go in,
 * nothing stays, and it says which and why.
 *
 * The order is the one the foreign keys and the database's own checks need, found as it goes: a row
 * that cannot go in yet (a version before its mother, a frozen accord before the event it was frozen
 * at, an event that uses that accord) waits for the next round, until a round adds nothing.
 *
 *   node migracion-v3/restaurar-copia.ts <the email of your account> <the datos-app folder> --prueba   (a check: loads and undoes it)
 *   node migracion-v3/restaurar-copia.ts <email> <folder>                                              (the local Supabase)
 *   node migracion-v3/restaurar-copia.ts <email> <folder> --nube                                       (the cloud: DATABASE_URL_CLOUD of v3/.env.local)
 *
 * What the CSV cannot tell apart: an empty cell is NULL, except in a column that cannot be NULL,
 * where it is an empty text (or an empty list). A text that was empty in a column that can be NULL
 * comes back as NULL.
 *
 * Unlike the batches (cargar-laboratorio.ts), it asks for no approval in aprobadas.csv: these are
 * not new data, they are yours as the app had them; running it is the approval. Nothing of it goes
 * to the common data.
 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseCsv } from "../src/data/csv.ts";

const postgres = createRequire(join(process.cwd(), "v3/package.json"))("postgres");

/** The tables of the copy (perfumeria-lab, herramientas/copia-app/tablas.txt), in the order their foreign keys mostly need; and whose a row is. */
const OWNER: Readonly<Record<string, string>> = {
  materials: "owner_id",
  material_components: "owner_id",
  regulations: "owner_id",
  material_doses: "owner_id",
  material_descriptors: "owner_id",
  material_relations: "owner_id",
  material_references: "owner_id",
  lab_materials: "user_id",
  lab_dilutions: "user_id",
  lab_dilution_diluents: "user_id",
  lab_evaluations: "user_id",
  lab_axes: "user_id",
  workbenches: "owner_id",
  formulas: "owner_id",
  formula_events: "owner_id",
  formula_event_diluents: "owner_id",
  macerations: "owner_id",
  formula_plan_lines: "owner_id",
  shopping_items: "user_id",
  tasting_sessions: "user_id",
  tasting_strips: "user_id",
  tasting_moments: "user_id",
  tasting_families: "user_id",
  tasting_battery: "user_id",
  tasting_curve: "user_id",
  tasting_closures: "user_id",
  tasting_marks: "user_id",
};

const [email, folder] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dryRun = process.argv.includes("--prueba");
if (!email || !folder) {
  console.error("Uso: node migracion-v3/restaurar-copia.ts <el correo de tu cuenta> <la carpeta datos-app> [--prueba] [--nube]");
  process.exit(1);
}
const present = Object.keys(OWNER).filter((t) => existsSync(join(folder, `${t}.csv`)));
if (present.length === 0) throw new Error(`${folder} no tiene ningún CSV de la copia: ¿es la carpeta datos-app del laboratorio?`);
const unknown = Object.keys(OWNER).filter((t) => !present.includes(t));

class DryRun extends Error {
  readonly lines: string[];
  constructor(lines: string[]) {
    super("prueba");
    this.lines = lines;
  }
}

function cloudUrl(): string {
  const line = readFileSync("v3/.env.local", "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL_CLOUD="));
  if (!line) throw new Error("v3/.env.local no tiene DATABASE_URL_CLOUD: no se carga nada.");
  return line.slice("DATABASE_URL_CLOUD=".length).trim().replace(/^"(.*)"$/, "$1");
}

type Pending = { table: string; header: string[]; record: Record<string, unknown> };

/**
 * The rows go as one JSON text that Postgres reads with each column's own type. Sent value by
 * value, the client would read them with its own: it cuts a time to the millisecond and turns the
 * text «true» into false.
 */
function insert(db: typeof sql, table: string, rows: Pending[]) {
  const columns = db(rows[0].header);
  const json = JSON.stringify(rows.map((p) => p.record));
  return db`insert into ${db(table)} (${columns}) select ${columns} from json_populate_recordset(null::${db(table)}, ${json}::text::json)`;
}

const url = process.argv.includes("--nube")
  ? cloudUrl()
  : (process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:55322/postgres");
const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  const users = await sql`select id from auth.users where lower(email) = lower(${email})`;
  if (users.length !== 1) throw new Error(`No hay ninguna cuenta con el correo ${email} en esa base: créala tú y vuelve a cargar.`);
  const owner: string = users[0].id;

  // How each column reads back: lists (Postgres arrays) from JSON, and what an empty cell means.
  const columns = await sql`
    select table_name, column_name, data_type, is_nullable = 'YES' as nullable, is_generated = 'ALWAYS' as generated
    from information_schema.columns where table_schema = 'public' and table_name = any(${present})`;
  const info = new Map<string, { list: boolean; nullable: boolean; generated: boolean }>(
    columns.map((c: { table_name: string; column_name: string; data_type: string; nullable: boolean; generated: boolean }) => [
      `${c.table_name}.${c.column_name}`,
      { list: c.data_type === "ARRAY", nullable: c.nullable, generated: c.generated },
    ]),
  );

  const pending: Pending[] = [];
  const counts = new Map<string, { rows: number; there: number; added: number }>();
  for (const table of present) {
    const [header, ...rows] = parseCsv(readFileSync(join(folder, `${table}.csv`), "utf8"));
    const missing = header.filter((c) => !info.has(`${table}.${c}`));
    if (missing.length) throw new Error(`${table}.csv tiene columnas que la base no tiene (${missing.join(", ")}): la copia es de otra versión de la app.`);
    const kept = header.filter((c) => !info.get(`${table}.${c}`)!.generated);
    const value = (column: string, text: string) => {
      if (column === OWNER[table]) return owner;
      const { list, nullable } = info.get(`${table}.${column}`)!;
      if (text === "") return nullable ? null : list ? [] : "";
      return list ? JSON.parse(text) : text;
    };
    for (const row of rows) {
      pending.push({ table, header: kept, record: Object.fromEntries(kept.map((c) => [c, value(c, row[header.indexOf(c)] ?? "")])) });
    }
    counts.set(table, { rows: rows.length, there: 0, added: 0 });
  }

  const lines = await sql.begin(async (db: typeof sql) => {
    // What is already there: yours stays as it is; someone else's (or common) with the same id stops everything.
    for (const table of present) {
      const ids = pending.filter((p) => p.table === table).map((p) => p.record.id as string);
      if (ids.length === 0) continue;
      const found = await db`select id, ${db(OWNER[table])} as who from ${db(table)} where id = any(${ids}::uuid[])`;
      const theirs = found.filter((r: { who: string | null }) => r.who !== owner).length;
      if (theirs > 0) throw new Error(`${table}: ${theirs} filas de la copia tienen el id de una fila común o de otra cuenta: no se carga nada.`);
      const there = new Set(found.map((r: { id: string }) => r.id));
      counts.get(table)!.there = there.size;
      for (let i = pending.length - 1; i >= 0; i--) if (pending[i].table === table && there.has(pending[i].record.id as string)) pending.splice(i, 1);
    }

    // Rounds: each row that can go in now goes in; the rest wait for the next round.
    let why = new Map<Pending, string>();
    for (let round = 1; pending.length > 0; round++) {
      why = new Map();
      let added = 0;
      // First a table at a time, 500 rows per insert (the usual case, and fast against the cloud) …
      for (const table of present) {
        const rows = pending.filter((p) => p.table === table);
        for (let i = 0; i < rows.length; i += 500) {
          const chunk = rows.slice(i, i + 500);
          try {
            await db.savepoint((s: typeof sql) => insert(s, table, chunk));
          } catch {
            continue; // … and what that refused, row by row, below.
          }
          for (const p of chunk) pending.splice(pending.indexOf(p), 1);
          counts.get(table)!.added += chunk.length;
          added += chunk.length;
        }
      }
      for (const p of [...pending]) {
        try {
          await db.savepoint((s: typeof sql) => insert(s, p.table, [p]));
          pending.splice(pending.indexOf(p), 1);
          counts.get(p.table)!.added++;
          added++;
        } catch (error) {
          why.set(p, error instanceof Error ? error.message : String(error));
        }
      }
      if (added === 0) break;
    }
    if (pending.length > 0) {
      const sample = pending.slice(0, 5).map((p) => `  ${p.table} ${p.record.id}: ${why.get(p)}`);
      throw new Error(`${pending.length} filas no pueden entrar, en ningún orden; no se carga nada. Las primeras:\n${sample.join("\n")}`);
    }

    const out = present.map((t) => {
      const c = counts.get(t)!;
      return `${t}: ${c.rows} filas; ${c.added} añadidas, ${c.there} ya estaban.`;
    });
    if (unknown.length) out.push(`La copia no trae: ${unknown.join(", ")}.`);
    if (dryRun) throw new DryRun(out);
    return out;
  }).catch((error: unknown) => {
    if (error instanceof DryRun) return error.lines;
    throw error;
  });
  for (const line of lines) console.log(line);
  console.log(dryRun ? `Prueba en la cuenta de ${email}: todo entró y se deshizo; no queda nada.` : `En la cuenta de ${email}.`);
} finally {
  await sql.end();
}
