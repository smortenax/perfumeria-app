import type { Catalog } from "../db/catalog";
import { mgText } from "../format/mass";
import { texts } from "../i18n/en";
import { choiceOf, type PlanMatch } from "./plan-match";
import { bottleOptions } from "./bottles";
import { partsText } from "./parts-text";
import { bottleFor, type Picks, templateOf } from "./plan-review";

const t = texts.importPlan;

/** The review of a plan file, line by line: what it says, the material found and, in a template, its bottle; each can be changed. */
export function PlanReviewTable(props: {
  catalog: Catalog;
  matches: readonly PlanMatch[];
  repeated: readonly number[];
  chosen: Picks;
  bottles: Picks;
  onChoose: (line: number, materialId: string | null) => void;
  onBottle: (line: number, dilutionId: string | null) => void;
}) {
  const { catalog, matches, repeated, chosen, bottles } = props;
  const table = matches.some((m) => templateOf(m.line) !== undefined);
  const label = (id: string) => {
    const m = catalog.materials.get(id);
    return m ? `${m.name}${m.cas ? ` · ${m.cas}` : ""} · ${m.ownerId === null ? t.common : t.yours}` : "—";
  };
  return (
    <div className="import-plan-table">
      <table className="import-list">
        <thead>
          <tr>
            <th scope="col">{t.line}</th>
            <th scope="col">{t.fileSays}</th>
            <th scope="col" className="num">
              {table ? t.amount : t.parts}
            </th>
            <th scope="col">{t.found}</th>
            {table && <th scope="col">{t.bottle}</th>}
          </tr>
        </thead>
        <tbody>
          {matches.map((m) => {
            const value = choiceOf(m, chosen);
            const tl = templateOf(m.line);
            const bottle = value && tl ? bottleFor(catalog, m, value, bottles) : null;
            const off = value === null || repeated.includes(m.line.index) || bottle?.dilutionId === undefined && tl !== undefined;
            const pct = tl?.template.bottle?.kind === "percent" ? tl.template.bottle.text : "";
            return (
              <tr key={m.line.index} className={off ? "import-off" : undefined}>
                <td className="num">{m.line.index}</td>
                <td>
                  <strong>{m.line.material || "—"}</strong>
                  <span className="hint">
                    {" "}
                    {[tl?.template.variant, pct ? `${pct} %` : null, tl?.template.diluent, m.line.cas, m.line.group, m.line.shape ? `${t.shape}: ${texts.planner.shapes[m.line.shape]}` : null]
                      .filter((x) => x)
                      .join(" · ")}
                  </span>
                  {m.line.problem && <span className="hint import-problem"> · {t.problem[m.line.problem]}</span>}
                  {tl?.templateProblem && <span className="hint import-problem"> · {t.templateProblem[tl.templateProblem]}</span>}
                </td>
                <td className="num">{tl ? (tl.template.massUg !== null ? `${mgText(tl.template.massUg)} mg` : t.noAmount) : m.line.parts ? partsText(m.line.parts) : "—"}</td>
                <td>
                  <span className={`status-chip import-${m.status === "invalid" ? "missing" : m.status}`}>{t.status[m.status]}</span>
                  {m.by && <span className="hint"> {t.by[m.by]}</span>}
                  {m.candidates.length > 0 && (
                    <select
                      aria-label={`${t.found}, ${t.line.toLowerCase()} ${m.line.index}`}
                      value={value ?? ""}
                      onChange={(e) => props.onChoose(m.line.index, e.target.value || null)}
                    >
                      <option value="">{t.skip}</option>
                      {m.candidates.map((c) => (
                        <option key={c.id} value={c.id}>
                          {label(c.id)}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                {tl && (
                  <td>
                    {value && (
                      <select
                        aria-label={t.pickBottle(m.line.material)}
                        value={bottle?.dilutionId === undefined ? "" : (bottle.dilutionId ?? "neat")}
                        onChange={(e) => props.onBottle(m.line.index, e.target.value === "neat" ? null : e.target.value || null)}
                      >
                        {bottle?.dilutionId === undefined && <option value="">—</option>}
                        {bottleOptions(catalog, value).map((o) => (
                          <option key={o.id ?? `neat-${o.pill}`} value={o.id ?? "neat"}>
                            {[o.pill, o.detail].filter((x) => x).join(" · ")}
                          </option>
                        ))}
                      </select>
                    )}
                    {value && bottle?.dilutionId === undefined && pct && <span className="hint import-problem"> {t.noBottle(pct)}</span>}
                    {value && bottle?.dilutionId !== undefined && bottle.off && !bottles.has(m.line.index) && pct && <span className="hint"> {t.bottleOff(pct)}</span>}
                    {value && bottle?.notPure && <span className="hint import-problem"> {t.notPure}</span>}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
