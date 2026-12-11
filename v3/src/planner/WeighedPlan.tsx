import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import { formatDecimal } from "../core/display";
import type { Catalog } from "../db/catalog";
import type { PickOption } from "../db/material-search";
import { fixedRatio } from "../format/numbers";
import { massText, massToUg } from "../format/mass";
import { texts } from "../i18n/en";
import type { CatalogEntry } from "../lib/catalog/catalog";
import { canDictate, listen, type Listening } from "../lib/speech";
import { spokenBottleChoice, spokenCommand, spokenForm, spokenIndex, spokenMass } from "../lib/spoken";
import { MassInput, useMassUnit } from "../ui/MassInput";
import { MaterialPicker } from "../ui/MaterialPicker";
import { PALETTE } from "../families/palette";
import { bottleOptions, bottleSaid, startOf } from "./bottles";
import type { ShownLine } from "./lines";
import { SHAPE_IDS, type ShapeId } from "./profile";

const t = texts.planner;

type Field = "material" | "bottle" | "mass";
/** Where the voice writes: a line (by its row id) or the new line at the end (null), and which of its fields. */
interface Focus {
  readonly lineId: string | null;
  readonly field: Field;
}

/** One field of a line changed, the others kept (db/plans.ts editPlanLine). */
export type LineChange = { readonly materialId: string; readonly dilutionId: string | null } | { readonly dilutionId: string | null } | { readonly massUg: bigint | null };

/**
 * The plan weighed on the scale, drop by drop (the user, 2026-12-10: «hacerlo los miligramos en la báscula gota a gota»),
 * as the mock-up the user approved that day: one line under the other, in three columns that are three fields (material,
 * bottle, scale), each changed without touching the others («que estén de verdad separados … en la propia
 * infraestructura del programa»). The bottles of the chosen material are boxes to its right, not numbered («no hace
 * falta enumerar estas cosas»).
 *
 * Dictation goes one column at a time: material → bottle → mass → a new line, and the banner says what it is listening
 * for and what it heard («así cuando yo digo material salta a botella y cuando yo digo botella salta a los gramos»). The
 * voice only writes: the name goes into the search, which takes it only when it is sure; otherwise the list waits for a
 * click or its place said («el primero», «la segunda»). Clicking a line's material opens the search there, to pick or type.
 */
export function WeighedPlan(props: {
  catalog: Catalog;
  lines: readonly ShownLine[];
  options: readonly PickOption[];
  /** The materials a line can change to: those not in the plan, and its own. */
  optionsFor: (key: string) => readonly PickOption[];
  entries: readonly CatalogEntry[];
  /** The bottle you weighed last of each material, anywhere (db/last-bottles.ts). */
  lastUsed: ReadonlyMap<string, string>;
  onAdd: (materialId: string, dilutionId: string | null) => Promise<string>;
  onEdit: (line: ShownLine, change: LineChange) => Promise<void>;
  onShape: (line: ShownLine, shape: ShapeId | null) => void;
  onRemove: (line: ShownLine) => void;
}) {
  const [unit] = useMassUnit();
  const [focus, setFocus] = useState<Focus>({ lineId: null, field: "material" });
  const [editing, setEditing] = useState<string | null>(null);
  const [heard, setHeard] = useState<{ readonly lineId: string | null; readonly text: string; readonly n: number; readonly alone?: string } | null>(null);
  const [choose, setChoose] = useState<{ readonly lineId: string | null; readonly index: number; readonly n: number } | null>(null);
  const [said, setSaid] = useState<ReadonlyMap<string, string>>(new Map());
  const [last, setLast] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [hearing, setHearing] = useState("");
  const [listening, setListening] = useState<Listening | null>(null);
  // The listener lives across renders: it reads the plan as it is now.
  const now = useRef({ focus, lines: props.lines, unit, heard });
  now.current = { focus, lines: props.lines, unit, heard };
  const count = useRef(0);
  useEffect(() => () => listening?.stop(), [listening]);
  // The names to weigh in the recognizer: your materials, as written and as they sound in Spanish.
  const phrases = useMemo(() => [...new Set(props.options.flatMap((o) => [o.name, spokenForm(o.name)]).filter((p) => p.length > 2))], [props.options]);

  const remember = (lineId: string, text: string) => setSaid((m) => new Map(m).set(lineId, text));
  const lineOf = (id: string | null) => (id === null ? undefined : now.current.lines.find((l) => l.rowId === id));

  const picked = async (lineId: string | null, materialId: string) => {
    setNote(null);
    setEditing(null);
    setHeard(null);
    setChoose(null);
    const dilutionId = startOf(props.catalog, materialId, props.lastUsed.get(materialId));
    const line = lineOf(lineId);
    if (line) {
      await props.onEdit(line, { materialId, dilutionId });
      setFocus({ lineId, field: "bottle" });
    } else {
      setFocus({ lineId: await props.onAdd(materialId, dilutionId), field: "bottle" });
    }
  };

  const phrase = (text: string) => {
    const { focus: f, lines, unit: u, heard: h } = now.current;
    setLast(text);
    const lastLine = lines[lines.length - 1];
    const command = spokenCommand(text);
    if (command === "stop") return stop();
    if (command === "next") return setFocus({ lineId: null, field: "material" });
    if (command) return setFocus({ lineId: command === "material" ? f.lineId : (f.lineId ?? lastLine?.rowId ?? null), field: command });
    setNote(null);
    if (f.field === "material") {
      // A name in doubt is chosen by its place in the list: «el primero», «la segunda».
      const place = h && h.lineId === f.lineId ? spokenIndex(text, 10) : null;
      if (place !== null) return setChoose({ lineId: f.lineId, index: place, n: ++count.current });
      if (f.lineId !== null) setEditing(f.lineId);
      // Still in doubt from the last name: this word picks among its options (lib MaterialPicker), or starts anew.
      const doubt = h && h.lineId === f.lineId ? h.text : null;
      setHeard(doubt ? { lineId: f.lineId, text: `${doubt} ${text}`, alone: text, n: ++count.current } : { lineId: f.lineId, text, n: ++count.current });
      return;
    }
    const line = lineOf(f.lineId) ?? lastLine;
    if (!line) return setFocus({ lineId: null, field: "material" });
    remember(line.rowId, text);
    if (f.field === "bottle") {
      const options = bottleOptions(props.catalog, line.key, props.lastUsed.get(line.key));
      const what = spokenBottleChoice(text, options.length);
      const id = !what ? undefined : "index" in what ? options[what.index - 1]?.id : bottleSaid(props.catalog, line.key, what);
      if (id === undefined) return setNote(t.notUnderstood(t.fieldNames.bottle, text));
      void props.onEdit(line, { dilutionId: id });
      return setFocus({ lineId: line.rowId, field: "mass" });
    }
    const mass = spokenMass(text, u);
    if (mass === null) return setNote(t.notUnderstood(t.fieldNames.mass, text));
    void props.onEdit(line, { massUg: mass });
    setFocus({ lineId: null, field: "material" });
  };

  const start = () => {
    setNote(null);
    setLast(null);
    listen({
      phrases,
      onPhrase: (text) => phrase(text),
      onHearing: setHearing,
      onError: (e) => {
        setNote(t.dictationError(e));
        setListening(null);
      },
      onEnd: () => setListening(null),
    }).then(setListening, (e: unknown) => setNote(t.dictationError(e instanceof Error ? e.message : String(e))));
  };
  function stop() {
    listening?.stop();
    setListening(null);
    setHearing("");
  }

  const focusName = lineOf(focus.lineId)?.name ?? null;
  const newHeard = heard && heard.lineId === null ? heard : null;
  const newChoose = choose && choose.lineId === null ? choose : null;
  const active = (lineId: string | null, field: Field) => listening !== null && focus.lineId === lineId && focus.field === field;
  return (
    <div className="planner-weighed">
      <div className={listening ? "planner-dictate on" : "planner-dictate"}>
        {canDictate() && (
          <button type="button" className="planner-mic" aria-pressed={listening !== null} title={listening ? t.stopDictating : t.dictate} onClick={listening ? stop : start}>
            <span aria-hidden="true">●</span>
            <span className="sr-only">{listening ? t.stopDictating : t.dictate}</span>
          </button>
        )}
        <div className="planner-dictate-text" aria-live="polite">
          {!canDictate() ? (
            <span className="planner-muted">{t.noDictation}</span>
          ) : listening ? (
            <>
              <strong>{t.listeningTo[focus.field](focusName)}</strong>
              <span className="planner-heard-now">{hearing ? hearing : last ? t.heard(last) : t.commandsHelp}</span>
            </>
          ) : (
            <>
              <strong>{t.dictate}</strong>
              <span className="planner-muted">{t.dictateHelp}</span>
            </>
          )}
        </div>
        {listening && (
          <span className="planner-steps" aria-hidden="true">
            {(["material", "bottle", "mass"] as const).map((f) => (
              <span key={f} className={f === focus.field ? "planner-step-chip on" : "planner-step-chip"}>
                {t.steps[f]}
              </span>
            ))}
          </span>
        )}
      </div>
      {note && <p className="planner-warn">{note}</p>}
      <div className="planner-grid" role="table" aria-label={t.title}>
        <div className="planner-grid-head" role="row">
          <span role="columnheader" />
          <span role="columnheader">{t.material}</span>
          <span role="columnheader">{t.bottle}</span>
          <span role="columnheader">{t.mass}</span>
          <span role="columnheader">{t.pure}</span>
          <span role="columnheader" />
        </div>
        {props.lines.map((l, i) => (
          <WeighedRow
            key={l.rowId}
            n={i + 1}
            catalog={props.catalog}
            lastUsed={props.lastUsed.get(l.key)}
            line={l}
            said={said.get(l.rowId) ?? null}
            listening={listening !== null && focus.lineId === l.rowId}
            active={(f) => active(l.rowId, f)}
            editing={editing === l.rowId}
            heard={heard && heard.lineId === l.rowId ? heard : null}
            choose={choose && choose.lineId === l.rowId ? choose : null}
            optionsFor={props.optionsFor}
            entries={props.entries}
            onEditMaterial={(open) => {
              setEditing(open ? l.rowId : null);
              if (open) setFocus({ lineId: l.rowId, field: "material" });
            }}
            onMaterial={(id) => void picked(l.rowId, id)}
            onEdit={(change) => void props.onEdit(l, change)}
            onFocus={(field) => setFocus({ lineId: l.rowId, field })}
            onShape={(s) => props.onShape(l, s)}
            onRemove={() => props.onRemove(l)}
          />
        ))}
        <div className={active(null, "material") ? "planner-grid-row new listening" : "planner-grid-row new"} role="row">
          <span className="planner-n" role="cell">
            {props.lines.length + 1}
          </span>
          <div className={active(null, "material") ? "planner-cell listen" : "planner-cell"} role="cell">
            <MaterialPicker
              label={t.add}
              hideLabel
              placeholder={t.addPlaceholder}
              options={props.options}
              entries={props.entries}
              quietWhenEmpty
              heard={newHeard}
              choose={newChoose}
              onPick={(id) => void picked(null, id)}
            />
          </div>
          <span className="planner-muted planner-first" role="cell">
            {t.pickFirst}
          </span>
        </div>
      </div>
    </div>
  );
}

function WeighedRow(props: {
  n: number;
  catalog: Catalog;
  lastUsed: string | undefined;
  line: ShownLine;
  said: string | null;
  listening: boolean;
  active: (field: Field) => boolean;
  editing: boolean;
  heard: { readonly text: string; readonly n: number; readonly alone?: string } | null;
  choose: { readonly index: number; readonly n: number } | null;
  optionsFor: (key: string) => readonly PickOption[];
  entries: readonly CatalogEntry[];
  onEditMaterial: (open: boolean) => void;
  onMaterial: (materialId: string) => void;
  onEdit: (change: LineChange) => void;
  onFocus: (field: Field) => void;
  onShape: (shape: ShapeId | null) => void;
  onRemove: () => void;
}) {
  const l = props.line;
  const [unit] = useMassUnit();
  const [typed, setTyped] = useState<string | null>(null);
  const bottles = bottleOptions(props.catalog, l.key, props.lastUsed);
  const chosen = bottles.find((b) => b.id === l.dilutionId);
  const massShownText = typed ?? (l.massUg === null ? "" : massText(l.massUg, unit));
  // The mass is written when the box is left or Enter is pressed: what it says, or nothing when it is empty.
  const commit = () => {
    if (typed === null) return;
    const ug = typed.trim() === "" ? null : massToUg(typed, unit);
    if (typed.trim() === "" || ug !== null) props.onEdit({ massUg: ug });
    setTyped(null);
  };
  const cell = (f: Field) => (props.active(f) ? "planner-cell listen" : "planner-cell");
  const hours = l.hours;
  // Its family's colour, known only when drawn: a CSS variable, its rule in planner.css (R1).
  const dot = { "--dot": l.family ? (PALETTE.get(l.family)?.light ?? "var(--family-none)") : "var(--family-none)" } as CSSProperties;
  return (
    <div className={props.listening ? "planner-grid-row listening" : "planner-grid-row"} role="row">
      <span className="planner-n" role="cell">
        {props.n}
      </span>
      <div className={cell("material")} role="cell">
        {props.editing ? (
          <MaterialPicker
            label={t.material}
            hideLabel
            placeholder={l.name}
            options={props.optionsFor(l.key)}
            entries={props.entries}
            heard={props.heard}
            choose={props.choose}
            autoFocus
            onPick={props.onMaterial}
            onCancel={() => props.onEditMaterial(false)}
          />
        ) : (
          <div className="planner-material-cell">
            <span className="planner-dot coloured" style={dot} aria-hidden="true" />
            <div>
              <button type="button" className="planner-material" title={t.changeMaterial(l.name)} onClick={() => props.onEditMaterial(true)}>
                {l.name}
              </button>
              <small>
                {l.impact !== null ? t.impact(l.impact) : <span className="planner-unknown">{t.noImpact}</span>} ·{" "}
                {hours !== null ? t.hours(formatDecimal(hours, hours.isInteger() ? 0 : 1)) : <span className="planner-unknown">{t.noHours}</span>} ·{" "}
                <select aria-label={t.shapeOf(l.name)} value={l.picked ?? ""} onChange={(e) => props.onShape(e.target.value === "" ? null : (e.target.value as ShapeId))}>
                  <option value="">{l.fallback ? t.byDefault(t.shapes[l.fallback]) : t.noShape}</option>
                  {SHAPE_IDS.map((s) => (
                    <option key={s} value={s}>
                      {t.shapes[s]}
                    </option>
                  ))}
                </select>
                {props.said && <span className="planner-heard"> · {t.heard(props.said)}</span>}
              </small>
            </div>
          </div>
        )}
      </div>
      <div className={cell("bottle")} role="cell">
        <div className="planner-bottles" role="radiogroup" aria-label={t.bottleOf(l.name)}>
          {bottles.map((b) => (
            <button
              key={b.id ?? ""}
              type="button"
              role="radio"
              aria-checked={b.id === l.dilutionId}
              title={b.detail}
              className={b.id === l.dilutionId ? "planner-bottle on" : "planner-bottle"}
              onFocus={() => props.onFocus("bottle")}
              onClick={() => props.onEdit({ dilutionId: b.id })}
            >
              {b.pill}
              {b.factory && <small>{t.factoryTag}</small>}
              {b.last && <small aria-label={t.lastUsed}>★</small>}
            </button>
          ))}
        </div>
        {chosen && <div className="planner-bottle-detail">{chosen.last ? `${chosen.detail} · ${t.lastUsed}` : chosen.detail}</div>}
      </div>
      <div className={cell("mass")} role="cell" onFocus={() => props.onFocus("mass")} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()}>
        <MassInput base={unit} value={massShownText} onChange={setTyped} aria-label={t.massOf(l.name)} />
      </div>
      <span className="planner-fig" role="cell">
        {l.pending ? (
          <span className="planner-tag">{t.pending[l.pending]}</span>
        ) : l.massUg !== null && l.fraction && !l.fraction.eq(Ratio.ONE) ? (
          `${fixedRatio(l.parts, 3)} mg`
        ) : l.massUg !== null ? (
          `${massText(l.massUg, "mg")} mg`
        ) : null}
      </span>
      <button type="button" className="planner-remove" aria-label={t.remove(l.name)} title={t.remove(l.name)} onClick={props.onRemove}>
        ×
      </button>
    </div>
  );
}
