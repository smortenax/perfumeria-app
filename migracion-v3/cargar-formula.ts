/**
 * Loads a formula of yours made by a batch (batch 82, «Ylang · base») into your account: never into
 * the common data. Only what you approved (each CSV with its hash in aprobadas.csv); one transaction.
 * Run again, it changes nothing: a formula that is already there is left as it is (you may have added
 * to it in the app).
 *
 * Each line pours from one of your bottles, as the bench does when you pick it (AddBar, V3-67): the
 * bottle's exact fraction, its first diluent with the rest, its second and further diluents with their
 * shares, and the bottle's id. The bottle is found here, in your account: pinned by id; or by its exact
 * fraction and day; or the nearest to its % among those of that day, or of the window the line gives
 * (bottles the importer brought in, whose ids only your account knows). Not exactly one: nothing is
 * loaded, and it says which line and what it found.
 *
 * The workbench: yours whose name has the batch's hint («ylang»); none, a new one with that name; more
 * than one, it stops.
 *
 *   node migracion-v3/cargar-formula.ts <email> --nube --tanda=82-formula-ylang-base
 *   node migracion-v3/cargar-formula.ts <email> --tanda=82-formula-ylang-base --prueba   (loads and undoes it)
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseCsvRecords } from "../src/data/csv.ts";
import { uuidFor } from "./lib/ids.ts";

const postgres = createRequire(join(process.cwd(), "v3/package.json"))("postgres");
const BATCH = process.argv.find((a) => a.startsWith("--tanda="))?.slice("--tanda=".length);
const email = process.argv[2];
const dryRun = process.argv.includes("--prueba");
if (!email || email.startsWith("--") || !BATCH) {
  console.error("Uso: node migracion-v3/cargar-formula.ts <el correo de tu cuenta> --tanda=<tanda> [--nube] [--prueba]");
  process.exit(1);
}
const FOLDER = `migracion-v3/tandas/${BATCH}`;
const approved = parseCsvRecords(readFileSync("migracion-v3/tandas/aprobadas.csv", "utf8")).filter((r) => r.tanda === BATCH);
const read = (file: string) => {
  const text = readFileSync(join(FOLDER, file), "utf8");
  const hash = createHash("sha256").update(text, "utf8").digest("hex");
  if (!dryRun && approved.filter((r) => r.archivo === file).at(-1)?.sha256 !== hash) {
    throw new Error(`${FOLDER}/${file} no es el que aprobaste (aprobadas.csv): no se carga nada.`);
  }
  return parseCsvRecords(text);
};
const [formula] = read("formula.csv");
const lines = read("lineas.csv");

class DryRun extends Error {
  readonly lines: string[];
  constructor(lines: string[]) {
    super("prueba");
    this.lines = lines;
  }
}

const url = process.argv.includes("--nube")
  ? (() => {
      const line = readFileSync("v3/.env.local", "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL_CLOUD="));
      if (!line) throw new Error("v3/.env.local no tiene DATABASE_URL_CLOUD: no se carga nada.");
      return line.slice("DATABASE_URL_CLOUD=".length).trim().replace(/^"(.*)"$/, "$1");
    })()
  : (process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:55322/postgres");
const sql = postgres(url, { max: 1, onnotice: () => {} });

type Bottle = { id: string; fraction: string; made_on: string | null; label: string | null; diluents: { diluent_id: string; fraction: string }[] };
const pct = (f: string) => `${(Number(f) * 100).toLocaleString("es-ES", { maximumFractionDigits: 4 })} %`;

try {
  const users = await sql`select id from auth.users where lower(email) = lower(${email})`;
  if (users.length !== 1) throw new Error(`No hay ninguna cuenta con el correo ${email} en esa base: créala tú y vuelve a cargar.`);
  const owner: string = users[0].id;
  const out = await sql
    .begin(async (db: typeof sql) => {
      const report: string[] = [];
      const there = await db`select name from formulas where id = ${formula.id}::uuid`;
      if (there.length > 0) {
        report.push(`formulas: 1 filas; 0 nuevas, 0 cambiadas, 1 iguales.`, `«${there[0].name}» ya está en tu cuenta: no se toca.`);
        if (dryRun) throw new DryRun(report);
        return report;
      }
      // The bottle of each line.
      const problems: string[] = [];
      const poured: { line: Record<string, string>; bottle: Bottle | null }[] = [];
      for (const line of lines) {
        if (line.pure === "true") {
          poured.push({ line, bottle: null });
          continue;
        }
        const all: Bottle[] = await db`
          select d.id::text, d.fraction::text, d.made_on, d.label,
            coalesce((select json_agg(json_build_object('diluent_id', x.diluent_id::text, 'fraction', x.fraction::text) order by x.position)
                      from lab_dilution_diluents x where x.dilution_id = d.id), '[]'::json) as diluents
          from lab_dilutions d
          where d.user_id = ${owner} and d.material_id = ${line.material_id}::uuid and d.archived_at is null`;
        const near = (b: Bottle) => Math.abs(Number(b.fraction) / Number(line.nominal) - 1) <= 0.15;
        const found = line.dilution_id
          ? all.filter((b) => b.id === line.dilution_id)
          : line.exact
            ? all.filter((b) => Number(b.fraction) === Number(line.exact) && b.made_on === line.made_on)
            : line.made_on
              ? all.filter((b) => b.made_on === line.made_on && near(b))
              : all.filter((b) => b.made_on !== null && b.made_on >= line.made_from && b.made_on <= line.made_to && near(b));
        const what = `línea ${line.line}, ${line.name} (${line.bottle_text})`;
        if (found.length !== 1) {
          const seen = all.map((b) => `${pct(b.fraction)} del ${b.made_on ?? "?"}${b.label ? ` «${b.label}»` : ""}`).join("; ") || "ninguno";
          problems.push(`${what}: ${found.length === 0 ? "ningún frasco tuyo encaja" : `${found.length} frascos encajan`}. Tus frascos de ese material: ${seen}.`);
          continue;
        }
        if (found[0].diluents.length === 0) {
          problems.push(`${what}: el frasco del ${found[0].made_on} (${pct(found[0].fraction)}) no tiene diluyentes en la app, y una gota de él no se puede contar.`);
          continue;
        }
        poured.push({ line, bottle: found[0] });
      }
      if (problems.length > 0) throw new Error(`No se carga nada:\n- ${problems.join("\n- ")}`);
      // The workbench.
      const hint = formula.workbench_hint;
      const benches = await db`select id::text, name from workbenches where owner_id = ${owner} and name ilike ${"%" + hint + "%"}`;
      if (benches.length > 1) throw new Error(`Tienes ${benches.length} bancos con «${hint}» en el nombre (${benches.map((b: { name: string }) => b.name).join(", ")}): no sé en cuál va.`);
      let bench = benches[0];
      if (!bench) {
        const name = hint.charAt(0).toUpperCase() + hint.slice(1);
        bench = { id: uuidFor(`workbench:${BATCH}`), name };
        await db`insert into workbenches (id, owner_id, name) values (${bench.id}::uuid, ${owner}, ${name})`;
        report.push(`workbenches: 1 filas; 1 nuevas, 0 cambiadas, 0 iguales. Banco nuevo «${name}».`);
      }
      await db`
        insert into formulas (id, owner_id, workbench_id, name, intention, notes)
        values (${formula.id}::uuid, ${owner}, ${bench.id}::uuid, ${formula.name}, ${formula.intention}, ${formula.notes})`;
      let extra = 0;
      for (const { line, bottle } of poured) {
        const [first, second, ...more] = bottle?.diluents ?? [];
        const at = new Date(Number(BigInt("0x" + line.id.replace(/-/g, "").slice(0, 12))));
        await db`
          insert into formula_events (id, formula_id, owner_id, kind, material_id, mass_ug, fraction, diluent_id, second_diluent_id, second_fraction, dilution_id, created_at)
          values (${line.id}::uuid, ${formula.id}::uuid, ${owner}, 'add', ${line.material_id}::uuid, ${line.mass_ug}, ${bottle?.fraction ?? "1"},
            ${first?.diluent_id ?? null}, ${second?.diluent_id ?? null}, ${second?.fraction ?? null}, ${bottle?.id ?? null}, ${at})`;
        let position = 3;
        for (const d of more) {
          await db`
            insert into formula_event_diluents (id, event_id, owner_id, position, diluent_id, fraction)
            values (${uuidFor(`evento:${line.id}:${position}`)}::uuid, ${line.id}::uuid, ${owner}, ${position}, ${d.diluent_id}::uuid, ${d.fraction})`;
          position++;
          extra++;
        }
      }
      report.push(
        `formulas: 1 filas; 1 nuevas, 0 cambiadas, 0 iguales.`,
        `formula_events: ${poured.length} filas; ${poured.length} nuevas, 0 cambiadas, 0 iguales.`,
        ...(extra > 0 ? [`formula_event_diluents: ${extra} filas; ${extra} nuevas, 0 cambiadas, 0 iguales.`] : []),
        `«${formula.name}», en el banco «${bench.name}»: ${poured.length} líneas, ${poured.map((p) => `${p.line.name} ${p.bottle ? pct(p.bottle.fraction) : "puro"}`).join(", ")}.`,
      );
      if (dryRun) throw new DryRun(report);
      return report;
    })
    .catch((error: unknown) => {
      if (error instanceof DryRun) return error.lines;
      throw error;
    });
  for (const line of out) console.log(line);
  console.log(dryRun ? `Prueba en la cuenta de ${email}: todo entró y se deshizo; no queda nada.` : `En la cuenta de ${email}.`);
} finally {
  await sql.end();
}
