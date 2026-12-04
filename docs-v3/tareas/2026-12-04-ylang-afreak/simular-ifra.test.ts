import { wrapPowerSyncWithDrizzle } from "@powersync/drizzle-driver";
import { PowerSyncDatabase } from "@powersync/node";
import { getTableColumns, getTableName } from "drizzle-orm";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "vitest";
import { Ratio } from "../src/core/arith/ratio";
import { checkIfra, type IfraReport } from "../src/core/ifra";
import { DILUENTS } from "../src/core/model/material";
import { parseCsvRecords } from "../src/lib/csv";
import { engineMaterial } from "../src/db/formulas";
import { loadIfraLayer } from "../src/db/ifra-layer";
import { AppSchema, tables } from "../src/db/local/schema";
import { loadCatalog, type LocalDb } from "../src/db/materials";
import { cleanName, effective, ifraCard, toIfra } from "../src/db/to-ifra";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { formulaFromJson } from "../src/core/io/formula-json";
import { vectorId } from "../src/core/model/vector";

/**
 * The IFRA audit of every material (2026-11-27). The user: «probar que todos los materiales tengan ifra
 * en orden … que no haya el bug de la bergamota con 2000% por encima de ifra con una gota». Off by
 * default; it runs only when asked:
 *
 *   AUDITORIA=<carpeta de salida> [AUDITORIA_TANDAS=<carpeta de tandas>] [AUDITORIA_EXTRA=54-bergamota] npx vitest run scripts/auditoria-ifra.test.ts
 *
 * It loads datos/ (the common data) into a copy with no network, and, with AUDITORIA_TANDAS, the
 * approved batches of the user's account (the ones that are not in datos/tandas.csv) as the account's,
 * in their order; AUDITORIA_EXTRA adds common batches not approved yet, to see what they change. For each
 * material it pours one drop, 30 mg, in a 2 g bottle with alcohol (V3-103), and writes what the IFRA
 * panel would say: auditoria.json (with the panel's own text, drawn as the workbench draws it, for the
 * materials you have), and auditoria.csv with one row per material and standard.
 */

/**
 * IFRA simulation of formula exports (perfumeria/formula/2) with the user's own materials, read-only.
 * Not part of the app: copy it to v3/scripts/ to run it, and delete it afterwards.
 *   1. node docs-v3/tareas/2026-12-04-ylang-afreak/volcar-cuenta.mjs <email> <folder>   (the account's rows, from the cloud)
 *   2. SIM=<folder> FILES=<name>,<name> npx vitest run scripts/simular-ifra.test.ts      (reads <folder>/<name>.json, writes <name>-ifra.txt)
 * A formula used as a material is exported with its formula id, not its vector id (bug): it is re-keyed here.
 */
const S = process.env.SIM!;
const DATOS = join(__dirname, "../datos");
const TABLES = ["material_categories", "materials", "material_components", "regulations", "lab_materials", "ifra_standards", "ifra_limits", "ifra_substances", "ifra_annex", "ifra_variant_rules", "ifra_spec_exclusions"];
function plainDecimal(text: string): string {
  const m = /^(-?)(\d+)(?:\.(\d+))?e-(\d+)$/i.exec(text);
  if (!m) return text;
  const digits = m[2] + (m[3] ?? "");
  return `${m[1]}0.${"0".repeat(Number(m[4]) - m[2].length)}${digits}`;
}
const pct = (r: Ratio) => r.mul(Ratio.of(100n)).toFixed(4);
it("ifra", async () => {
  const folder = mkdtempSync(join(tmpdir(), "ylang-ifra-"));
  const copy = new PowerSyncDatabase({ schema: AppSchema, database: { dbFilename: "a.sqlite", dbLocation: folder } });
  const db = wrapPowerSyncWithDrizzle(copy, { schema: tables }) as unknown as LocalDb;
  const columns = new Map<string, Map<string, string>>();
  for (const t of Object.values(tables)) {
    const c = getTableColumns(t as never) as Record<string, { name: string; columnType: string }>;
    columns.set(getTableName(t as never), new Map(Object.values(c).map((x) => [x.name, x.columnType])));
  }
  const load = async (file: string, table: string) => {
    const known = columns.get(table);
    if (!known || !existsSync(file)) return;
    for (const r of parseCsvRecords(readFileSync(file, "utf8"))) {
      const keys = Object.keys(r).filter((k) => known.has(k));
      const values = keys.map((k) => {
        const v: string | null = r[k] === "" ? null : plainDecimal(r[k]);
        if (v === "true") return 1;
        if (v === "false") return 0;
        return known.get(k) === "SQLiteInteger" && v !== null ? Number(v) : v;
      });
      await copy.execute(`insert or replace into ${table} (${keys.join(",")}) values (${keys.map(() => "?").join(",")})`, values);
    }
  };
  for (const t of TABLES) await load(join(DATOS, `${t}.csv`), t);
  for (const t of TABLES) await load(join(S, "cuenta", `${t}.csv`), t);
  const catalog = await loadCatalog(db, readFileSync(join(S, "cuenta", "user.txt"), "utf8").trim());
  const layer = await loadIfraLayer(db);
  const ifra = toIfra(catalog, layer);
  for (const name of process.env.FILES!.split(",")) {
    const doc = JSON.parse(readFileSync(join(S, name + ".json"), "utf8"));
    for (const [k, e] of Object.entries<any>({ ...doc.materials })) {
      if (e.kind !== "formula") continue;
      const comps = e.vector.map(([mk, pr]: [string, string]) => ({ material: { key: mk, kind: doc.materials[mk].kind, name: doc.materials[mk].name }, proportion: Ratio.parse(pr) }));
      const id = vectorId(comps);
      doc.materials[id] = e; delete doc.materials[k];
      for (const h of doc.history) if (h.material === k) h.material = id;
    }
    const formula = formulaFromJson(JSON.stringify(doc));
    const report = checkIfra(formula, ifra);
    const f = report.finalUg;
    const lines: string[] = [`asIs ${report.asIs} final ${f.toFixed(0)} unchecked ${report.unchecked.map((u: any) => u.name ?? u.material?.name ?? JSON.stringify(u)).join("; ")}`];
    const r = (c: any) => Number(c.worstUg.div(f).div(c.substance.limit.isZero() ? Ratio.ONE : c.substance.limit).toFixed(8));
    for (const c of [...report.checks].sort((a, b) => r(b) - r(a)).slice(0, 12)) {
      const times = c.substance.limit.isZero() ? "prohibited" : c.worstUg.div(f).div(c.substance.limit).toFixed(3);
      const minK = c.substance.limit.isZero() ? "-" : c.knownUg.div(c.substance.limit).div(Ratio.of(1000n)).toFixed(0);
      const minW = c.substance.limit.isZero() ? "-" : c.worstUg.div(c.substance.limit).div(Ratio.of(1000n)).toFixed(0);
      const src = c.sources.slice(0, 4).map((s) => `${s.material.name}: ${pct(s.knownUg.div(f))}/${pct(s.worstUg.div(f))}`).join("; ");
      lines.push(`${c.verdict}\t${c.substance.name.slice(0, 30)}\tlimit ${pct(c.substance.limit)}\tknown ${pct(c.knownUg.div(f))}\tworst ${pct(c.worstUg.div(f))}\tx${times}\tminFinal mg ${minK}/${minW}\t${src}`);
    }
    writeFileSync(join(S, name + "-ifra.txt"), lines.join("\n") + "\n");
  }
  await copy.close();
  rmSync(folder, { recursive: true, force: true });
}, 600_000);
