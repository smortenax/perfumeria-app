/**
 * Batch 82 (2026-12-04): into YOUR ACCOUNT, never into the common data. A new formula, «Ylang · base»,
 * with what you weighed so far for the ylang perfume: the vial of the base, 1.078 g, 32 materials put
 * in by drops. The user, 2026-12-04: «crear la fórmula directamente … que sea la base, la llamas ilang
 * base o lo que sea, y simplemente que esté ahí ya la fórmula … con lo que hay pesado hasta ahora».
 *
 * The lines, as the ylang thread wrote them (respuestas/formula-ylang-base-vial.md, a copy of
 * ylang-companera/app/formula-ylang-base-vial.md in the project files): each material of yours, the
 * bottle it was poured from, the drops and the mass. The masses are an estimate (drops of 15 mg from a
 * dilution, 20 mg pure, scaled to the 1.078 g weighed), and the formula says so.
 *
 * The bottles are found when loading (cargar-formula.ts), in your account: by their exact % and day
 * when the line gives them, else by the nearest % among those made in the window it gives (the ones the
 * importer brought in between 25 Nov and 3 Dec have ids only your account knows). A line whose bottle
 * is not exactly one stops the load and says which.
 *
 *   node migracion-v3/tanda-82-formula-ylang-base.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cell, writeTable } from "./lib/csv.ts";
import { uuidFor, uuidv7For } from "./lib/ids.ts";

const OUT = "migracion-v3/tandas/82-formula-ylang-base";
const SPEC = "migracion-v3/respuestas/formula-ylang-base-vial.md";
const SAID =
  "el usuario, 2026-12-04: «crear la fórmula directamente … que sea la base, la llamas ilang base o lo que sea, y simplemente que esté ahí ya la fórmula, no con todas las cosas, sino con lo que hay pesado hasta ahora»";
/** When the lines are written: one second apart, so the history keeps the order of the dictation. */
const T0 = Date.parse("2026-12-04T02:00:00Z");
const MONTHS: Readonly<Record<string, string>> = { sep: "09", oct: "10", nov: "11", dic: "12" };
/** The bottles the importer brought in, with ids only your account knows (the spec: «por localizar», «1-3 dic»). */
const IMPORTED = { from: "2026-11-25", to: "2026-12-03" };
/** Where two of your bottles say the same (same %, day and diluent), the one the line means. */
const PINNED: Readonly<Record<string, string>> = {
  // Ambermor 5 %, 23 Sep: the amber bottle you work with; the other is «bote de reserva, mismo lote» (batch 8).
  "30": "17d958d5-9f59-531f-81a7-3fcb6ebf4974",
};

const formulaId = uuidFor("formula:ylang-base");
const lines: Record<string, Cell>[] = [];
const report: string[] = [];
for (const m of readFileSync(SPEC, "utf8").matchAll(/^\| (\d+) \| ([^|]+?) \| `([0-9a-f-]{36})` \| ([^|]+?) \| (\d+) \| ([\d.]+) \|$/gm)) {
  const [, n, name, materialId, bottle, drops, mg] = m;
  const pure = /^puro/.test(bottle);
  const pct = /^([\d,]+) %/.exec(bottle)?.[1];
  if (!pure && !pct) throw new Error(`Línea ${n}: «${bottle}» no dice ni puro ni %`);
  // «(26-oct, 0,099889)» or «(17-nov, 0,09931; …)»: the day and the exact %; «(7-oct)»: the day only.
  const dated = /\((\d{1,2})-(sep|oct|nov|dic)(?:, (0,\d+))?[;)]/.exec(bottle);
  const day = dated ? `2026-${MONTHS[dated[2]]}-${dated[1].padStart(2, "0")}` : null;
  const exact = dated?.[3]?.replace(",", ".") ?? null;
  const imported = !pure && !day;
  if (!pure && !day && !/por localizar|1-3 dic/.test(bottle)) throw new Error(`Línea ${n}: «${bottle}» sin fecha ni «por localizar»`);
  if (!/^\d+\.\d$/.test(mg)) throw new Error(`Línea ${n}: «${mg}» mg no es una masa con un decimal`);
  const massUg = BigInt(mg.replace(".", "")) * 100n;
  lines.push({
    id: uuidv7For(T0 + Number(n) * 1000, `formula:ylang-base:${n}`),
    line: n,
    name: name.trim(),
    material_id: materialId,
    mass_ug: massUg.toString(),
    pure: pure ? "true" : "false",
    nominal: pure ? null : String(Number(pct!.replace(",", ".")) / 100),
    exact,
    made_on: day,
    made_from: imported ? IMPORTED.from : null,
    made_to: imported ? IMPORTED.to : null,
    dilution_id: PINNED[n] ?? null,
    drops,
    bottle_text: bottle.trim(),
  });
  report.push(`| ${n} | ${name.trim()} | ${bottle.trim()} | ${drops} | ${mg.replace(".", ",")} | ${pure ? "puro" : exact ? `el del ${day}, exacto` : day ? `el del ${day}, el más cercano al ${pct} %` : `el más cercano al ${pct} % hecho entre el 25-nov y el 3-dic`} |`);
}
const total = lines.reduce((s, l) => s + BigInt(l.mass_ug as string), 0n);
if (lines.length !== 32 || total !== 1_078_000n) throw new Error(`${lines.length} líneas y ${total} µg: no son las 32 líneas ni los 1,078 g de la especificación`);

writeTable(
  join(OUT, "formula.csv"),
  ["id", "name", "intention", "notes", "workbench_hint"],
  [
    {
      id: formulaId,
      name: "Ylang · base",
      intention: "La base del perfume de ylang: el vial del fondo, 1,078 g, hecho por gotas.",
      notes:
        "Masas estimadas: gotas de 15 mg de dilución y de 20 mg de puro, escaladas ×0,852 para que sumen los 1,078 g pesados (hilo «Crear perfume de ylang para compañera», 4-dic). Falta el resto del fondo (×0,7745) y el refuerzo.",
      workbench_hint: "ylang",
    },
  ],
);
writeTable(join(OUT, "lineas.csv"), ["id", "line", "name", "material_id", "mass_ug", "pure", "nominal", "exact", "made_on", "made_from", "made_to", "dilution_id", "drops", "bottle_text"], lines);
writeFileSync(
  join(OUT, "informe.md"),
  `# Tanda 82 · Tu fórmula «Ylang · base»: el vial del fondo, 1,078 g

*Generada por \`migracion-v3/tanda-82-formula-ylang-base.ts\` (2026-12-04). De tu cuenta: se aprueba con \`--cuenta\` y se carga desde tu PC con \`cargar-pendientes.ts\` (va la última, después de la 59, que trae el Norlimbanol en etanol) o con \`cargar-formula.ts <correo> --nube --tanda=82-formula-ylang-base\`. Sin aprobar.*

**Por qué:** ${SAID}.

**Qué:** una fórmula nueva, «Ylang · base», con ${lines.length} líneas que suman **1,078 g**, en el orden del dictado. Cada línea sale de tu frasco, como si la hubieras añadido en el banco eligiendo ese frasco: su % exacto y sus diluyentes. Puedes seguir añadiéndole materiales en la app.

**En qué banco:** en el tuyo que lleve «ylang» en el nombre; si no hay ninguno, en uno nuevo, «Ylang». Si hay más de uno, para y lo dice.

**Las masas son estimadas:** gotas de 15 mg de dilución y de 20 mg de puro, escaladas ×0,852 para sumar lo pesado. Queda escrito en las notas de la fórmula.

| # | Material | Frasco (especificación) | Gotas | mg | Qué frasco busca |
|---|---|---|---|---|---|
${report.join("\n")}

- **Los frascos del importador** (25-nov a 3-dic) solo tienen id en tu cuenta: se buscan al cargar, por material y % más cercano (a menos del 15 %). Si hay dos posibles, o ninguno, no se carga nada y te dice cuál.
- **Ambermor 5 %:** tienes dos frascos iguales del 23-sep; va el ámbar con el que trabajas, no el «bote de reserva».
- **Salicilato de bencilo:** el provisional que tienes en la app (\`1579f2dc…\`), puro.
- **Norlimbanol:** el de etanol del 17-nov (9,931 %), confirmado por el usuario. Viene en la tanda 59.
`,
  "utf8",
);
console.log(`Tanda 82: ${lines.length} líneas, ${total} µg. ${OUT}/informe.md`);
