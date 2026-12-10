import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import { formatDecimal } from "../core/display";
import type { Catalog } from "../db/catalog";
import type { PickOption } from "../db/material-search";
import { fixedRatio } from "../format/numbers";
import { massText, massToUg } from "../format/mass";
import { texts } from "../i18n/en";
import type { CatalogEntry } from "../lib/catalog/catalog";
import { canDictate, listen, type Listening } from "../lib/speech";
import { spokenBottle, spokenCommand, spokenMass } from "../lib/spoken";
import { MassInput, useMassUnit } from "../ui/MassInput";
import { MaterialPicker } from "../ui/MaterialPicker";
import { PALETTE } from "../families/palette";
import { Button } from "../Button";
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
 * The plan weighed on the scale, drop by drop (the user, 2026-12-10: «hacerlo los miligramos en la báscula gota a gota, tal y
 * como se van aplicando»). Each line has three fields, each with its own box, changed without touching the others: the
 * material (the bench's search, `MaterialPicker`), the bottle it comes from, and what the scale shows.
 *
 * Dictation goes one field at a time (2026-12-10: «que no tenga que identificarlo todo de golpe, sino que se vaya
 * identificando conforme lo agrego»): material → bottle → mass, then a new line. The voice only writes: the name goes into
 * the search, which takes it only when it is sure; a bottle or a mass that is not understood leaves the field as it was and
 * says so. Clicking any field fixes it by hand.
 */
export function WeighedPlan(props: {
  catalog: Catalog;
  lines: readonly ShownLine[];
  options: readonly PickOption[];
  /** The materials a line can change to: those not in the plan, and its own. */
  optionsFor: (key: string) => readonly PickOption[];
  entries: readonly CatalogEntry[];
  onAdd: (materialId: string, dilutionId: string | null) => Promise<string>;
  onEdit: (line: ShownLine, change: LineChange) => Promise<void>;
  onShape: (line: ShownLine, shape: ShapeId | null) => void;
  onRemove: (line: ShownLine) => void;
}) {
  const [unit] = useMassUnit();
  const [focus, setFocus] = useState<Focus>({ lineId: null, field: "material" });
  const [editing, setEditing] = useState<string | null>(null);
  const [heard, setHeard] = useState<{ readonly lineId: string | null; readonly text: string; readonly n: number } | null>(null);
  const [said, setSaid] = useState<ReadonlyMap<string, string>>(new Map());
  const [note, setNote] = useState<string | null>(null);
  const [hearing, setHearing] = useState("");
  const [listening, setListening] = useState<Listening | null>(null);
  // The listener lives across renders: it reads the plan as it is now.
  const now = useRef({ focus, lines: props.lines, unit });
  now.current = { focus, lines: props.lines, unit };
  const count = useRef(0);
  useEffect(() => () => listening?.stop(), [listening]);

  const remember = (lineId: string, text: string) => setSaid((m) => new Map(m).set(lineId, text));
  const lineOf = (id: string | null) => (id === null ? undefined : now.current.lines.find((l) => l.rowId === id));

  const picked = async (lineId: string | null, materialId: string) => {
    setNote(null);
    setEditing(null);
    setHeard(null);
    const dilutionId = startOf(props.catalog, materialId);
    const line = lineOf(lineId);
    if (line) {
      await props.onEdit(line, { materialId, dilutionId });
      setFocus({ lineId, field: "bottle" });
    } else {
      setFocus({ lineId: await props.onAdd(materialId, dilutionId), field: "bottle" });
    }
  };

  const phrase = (text: string) => {
    const { focus: f, lines, unit: u } = now.current;
    const last = lines[lines.length - 1];
    const command = spokenCommand(text);
    if (command === "stop") return stop();
    if (command === "next") return setFocus({ lineId: null, field: "material" });
    if (command) return setFocus({ lineId: command === "material" ? f.lineId : (f.lineId ?? last?.rowId ?? null), field: command });
    setNote(null);
    if (f.field === "material") {
      if (f.lineId !== null) setEditing(f.lineId);
      setHeard({ lineId: f.lineId, text, n: ++count.current });
      return;
    }
    const line = lineOf(f.lineId) ?? last;
    if (!line) return setFocus({ lineId: null, field: "material" });
    remember(line.rowId, text);
    if (f.field === "bottle") {
      const what = spokenBottle(text);
      const id = what ? bottleSaid(props.catalog, line.key, what) : undefined;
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
    listen({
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
  return (
    <div className="planner-weighed">
      <div className="planner-dictate">
        {canDictate() ? (
          <Button variant={listening ? "primary" : "secondary"} onClick={listening ? stop : start}>
            {listening ? t.stopDictating : t.dictate}
          </Button>
        ) : (
          <span className="planner-muted">{t.noDictation}</span>
        )}
        {listening && (
          <span className="planner-listening" aria-live="polite">
            <strong>{t.listeningFor(t.listening[focus.field], focusName)}</strong>
            {hearing && <span className="planner-muted"> {hearing}</span>}
          </span>
        )}
      </div>
      {listening && <p className="planner-muted">{t.commandsHelp}</p>}
      {note && <p className="planner-warn">{note}</p>}
      {props.lines.length > 0 && (
        <ul className="planner-rows weighed">
          {props.lines.map((l) => (
            <WeighedRow
              key={l.rowId}
              catalog={props.catalog}
              line={l}
              said={said.get(l.rowId) ?? null}
              active={listening ? (focus.lineId === l.rowId ? focus.field : null) : null}
              editing={editing === l.rowId}
              heard={heard && heard.lineId === l.rowId ? heard : null}
              optionsFor={props.optionsFor}
              entries={props.entries}
              onEditMaterial={(open) => setEditing(open ? l.rowId : null)}
              onMaterial={(id) => void picked(l.rowId, id)}
              onEdit={(change) => void props.onEdit(l, change)}
              onFocus={(field) => setFocus({ lineId: l.rowId, field })}
              onShape={(s) => props.onShape(l, s)}
              onRemove={() => props.onRemove(l)}
            />
          ))}
        </ul>
      )}
      <div className={listening && focus.lineId === null ? "planner-new listening" : "planner-new"}>
        <MaterialPicker
          label={t.add}
          placeholder={t.addPlaceholder}
          options={props.options}
          entries={props.entries}
          quietWhenEmpty
          heard={newHeard}
          onPick={(id) => void picked(null, id)}
        />
        {newHeard && <small className="planner-muted">{t.choose(newHeard.text)}</small>}
      </div>
    </div>
  );
}

function WeighedRow(props: {
  catalog: Catalog;
  line: ShownLine;
  said: string | null;
  active: Field | null;
  editing: boolean;
  heard: { readonly text: string; readonly n: number } | null;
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
  const bottles = bottleOptions(props.catalog, l.key);
  const known = bottles.some((b) => b.id === l.dilutionId);
  const massShownText = typed ?? (l.massUg === null ? "" : massText(l.massUg, unit));
  // The mass is written when the box is left or Enter is pressed: what it says, or nothing when it is empty.
  const commit = () => {
    if (typed === null) return;
    const ug = typed.trim() === "" ? null : massToUg(typed, unit);
    if (typed.trim() === "" || ug !== null) props.onEdit({ massUg: ug });
    setTyped(null);
  };
  const cls = (f: Field) => (props.active === f ? "listening" : undefined);
  const hours = l.hours;
  // Its family's colour, known only when drawn: a CSS variable, its rule in planner.css (R1).
  const dot = { "--dot": l.family ? (PALETTE.get(l.family)?.light ?? "var(--family-none)") : "var(--family-none)" } as CSSProperties;
  return (
    <li className="planner-row weighed">
      <span className="planner-dot coloured" style={dot} aria-hidden="true" />
      <span className={["planner-name", cls("material")].filter(Boolean).join(" ")}>
        {props.editing ? (
          <MaterialPicker
            label={t.material}
            hideLabel
            placeholder={l.name}
            options={props.optionsFor(l.key)}
            entries={props.entries}
            heard={props.heard}
            autoFocus
            onPick={props.onMaterial}
            onCancel={() => props.onEditMaterial(false)}
          />
        ) : (
          <button type="button" className="planner-material" title={t.changeMaterial(l.name)} onClick={() => props.onEditMaterial(true)}>
            {l.name}
          </button>
        )}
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
          {l.pending && <span className="planner-unknown"> · {t.pending[l.pending]}</span>}
          {props.said && <span className="planner-heard"> · {t.heard(props.said)}</span>}
        </small>
      </span>
      <span className="planner-fields">
        <select
          className={cls("bottle")}
          aria-label={t.bottleOf(l.name)}
          value={known ? (l.dilutionId ?? "") : "?"}
          onFocus={() => props.onFocus("bottle")}
          onChange={(e) => props.onEdit({ dilutionId: e.target.value === "" ? null : e.target.value })}
        >
          {!known && <option value="?">—</option>}
          {bottles.map((b) => (
            <option key={b.id ?? ""} value={b.id ?? ""}>
              {b.label}
            </option>
          ))}
        </select>
        <span className={cls("mass")} onFocus={() => props.onFocus("mass")} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()}>
          <MassInput base={unit} value={massShownText} onChange={setTyped} aria-label={t.massOf(l.name)} />
        </span>
        <span className="planner-fig">{l.pending === null && l.massUg !== null && l.fraction && !l.fraction.eq(Ratio.ONE) ? t.pureOf(`${fixedRatio(l.parts, 3)} mg`) : ""}</span>
        <button type="button" className="planner-remove" aria-label={t.remove(l.name)} title={t.remove(l.name)} onClick={props.onRemove}>
          ×
        </button>
      </span>
    </li>
  );
}
