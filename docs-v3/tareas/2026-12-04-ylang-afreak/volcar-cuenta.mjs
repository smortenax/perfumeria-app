// Dumps the user's own rows (materials, material_components, regulations, lab_materials) from the cloud, read-only.
// Run from the repo root: node docs-v3/tareas/2026-12-04-ylang-afreak/volcar-cuenta.mjs <email> <folder>
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
const postgres = createRequire(join(process.cwd(), "v3/package.json"))("postgres");
const line = readFileSync("v3/.env.local","utf8").split(/\r?\n/).find(l=>l.startsWith("DATABASE_URL_CLOUD="));
const sql = postgres(line.slice(19).trim().replace(/^"(.*)"$/,"$1"), { max: 1 });
const out = join(process.argv[3], "cuenta"); (await import("node:fs")).mkdirSync(out, { recursive: true });
const cell = (v) => { if (v===null||v===undefined) return ""; if (v instanceof Date) v=v.toISOString(); else if (typeof v==="object") v=JSON.stringify(v); v=String(v); return /[",\n\r]/.test(v)?`"${v.replace(/"/g,'""')}"`:v; };
try {
  const [u] = await sql`select id from auth.users where email=${process.argv[2]}`;
  console.log("user", u.id); writeFileSync(join(out, "user.txt"), u.id);
  const owned = {};
  for (const t of ["materials","material_components","regulations","lab_materials"]) {
    const cols = (await sql`select column_name from information_schema.columns where table_schema='public' and table_name=${t}`).map(c=>c.column_name);
    const oc = cols.includes("owner_id") ? "owner_id" : cols.includes("user_id") ? "user_id" : null;
    let rows;
    if (t==="material_components" && !oc) rows = await sql`select * from material_components where material_id in (select id from materials where owner_id=${u.id})`;
    else if (t==="regulations" && !oc) rows = await sql`select * from regulations where material_id in (select id from materials where owner_id=${u.id})`;
    else rows = await sql.unsafe(`select * from ${t} where ${oc} = $1`, [u.id]);
    console.log(t, oc, rows.length);
    if (!rows.length) continue;
    const keys = Object.keys(rows[0]);
    writeFileSync(join(out, t+".csv"), [keys.join(","), ...rows.map(r=>keys.map(k=>cell(r[k])).join(","))].join("\n")+"\n");
  }
} finally { await sql.end(); }
