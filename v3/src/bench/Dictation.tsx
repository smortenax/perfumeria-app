import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { massText } from "../format/mass";
import { texts } from "../i18n/bench";
import { normalize, type CatalogEntry } from "../lib/catalog/catalog";
import { inMyLibrary } from "../lib/catalog/library";
import type { MaterialResult } from "../lib/catalog/results";
import { canDictate, listen, type Listening } from "../lib/speech";
import { isSurePick, namedChip, spokenBottleChoice, spokenCommand, spokenForm, spokenIndex, spokenMass } from "../lib/spoken";
import { bestAlternative, snapPhrase, vocabularyOf } from "../lib/vocabulary";
import { useMassUnit } from "../ui/MassInput";
import type { DictationTarget as SlotTarget } from "../ui/dictation-slot";
import { readStored, removeStored, writeStored } from "../storage";
import { type BottleChoice, spokenBottleIn } from "./bottles";
import { DictationLine } from "./DictationLine";
import "./dictation.css";

const t = texts.dictation;

/** How long the browser's dictation may take to start before the keyboard's box is offered beside it. */
const STARTING_MS = 4000;

type Field = "material" | "bottle" | "mass";

/** What the dictation does where it listens (ui/dictation-slot.ts): the add bar's or a plan step's own actions. */
export type DictationTarget = SlotTarget<BottleChoice>;

/**
 * Which result a dictated name takes without asking (lib/spoken.ts isSurePick, as in the plan): a row with chips waits
 * until the words name one of them; otherwise only one result, or the first named exactly that and the second not.
 */
export function surePick(results: readonly MaterialResult[], query: string, byKey: ReadonlyMap<string, CatalogEntry>): MaterialResult | null {
  const at = (r: MaterialResult) => (r.plant ? r.plant.options[r.plant.at] : r);
  const chips = results.length === 1 ? results[0].plant?.options : undefined;
  if (chips && chips.length > 1) {
    const named = namedChip(chips.map((o) => byKey.get(o.material.key)?.search ?? ""), normalize(query));
    return named === null ? null : chips[named];
  }
  const entries = results.map((r) => byKey.get(at(r).material.key)).filter((e): e is CatalogEntry => e !== undefined);
  return entries.length === results.length && isSurePick(entries, query) ? at(results[0]) : null;
}

/**
 * The plan's dictation, in the formula (the user, 2026-12-11: «lo que sí que quiero que se exporte de la prueba a la
 * fórmula es la parte de dictado»): above the add area, always in the same place, so it never pushes the page down, and
 * speaking to the add bar (2026-12-21): material → bottle → what the scale shows, which is added. A plan step put in the
 * bar already has its material and bottle, so it listens for the scale, adds, and the next step comes.
 *
 * It expects your words (the user, 2026-12-11: «que esté esperando que yo diga alguna de las palabras … que son
 * básicamente los materiales»): what it hears is brought back to the names of your library (lib/vocabulary.ts), and those
 * names are weighed in the recognizer where the browser allows it.
 */
export function DictationBar(props: {
  readonly target: RefObject<DictationTarget | null>;
  readonly entries: readonly CatalogEntry[];
  readonly have?: ReadonlySet<string>;
  /** Materials of this session (provisional ones, formulas kept as materials): yours too. */
  readonly extraNames: readonly string[];
}) {
  const [unit] = useMassUnit();
  const [listening, setListening] = useState<Listening | null>(null);
  const [field, setField] = useState<Field>("material");
  const [hearing, setHearing] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** The box for the keyboard's microphone: where the browser cannot dictate or did not start, or when you ask for it. */
  const [byKeyboard, setByKeyboard] = useState(() => !canDictate() || readStored("dictation") === "keyboard");
  const starting = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(starting.current), []);
  const showKeyboard = (show: boolean) => {
    setByKeyboard(show);
    if (show) writeStored("dictation", "keyboard");
    else removeStored("dictation");
  };
  /** A name said that has not been taken yet: the next word refines it, or «el primero» picks among it. */
  const doubt = useRef<string | null>(null);
  const now = useRef({ field, unit });
  now.current = { field, unit };
  useEffect(() => () => listening?.stop(), [listening]);

  // Your library: what you have, your versions and the diluents.
  const mine = useMemo(() => props.entries.filter((e) => inMyLibrary(e, props.have)), [props.entries, props.have]);
  const vocabulary = useMemo(
    () => vocabularyOf([...mine.flatMap((e) => [e.search, spokenForm(e.material.name)]), ...props.extraNames.flatMap((n) => [n, spokenForm(n)])]),
    [mine, props.extraNames],
  );
  // The names to weigh in the recognizer, yours first; the browser takes 500 at most.
  const phrases = useMemo(
    () => [...new Set([...mine, ...props.extraNames.map((name) => ({ material: { name } }))].flatMap((e) => [e.material.name, spokenForm(e.material.name)]).filter((p) => p.length > 2))],
    [mine, props.extraNames],
  );

  // A material chosen, by voice or by hand, while listening: on to its bottle, or to the scale when it has none of yours
  // or a plan step already has it. Another tab in view starts over at what it has.
  const selectedKey = props.target.current?.selected?.key ?? null;
  const afterMaterial = (): Field => (props.target.current?.skipBottle || (props.target.current?.bottles.length ?? 0) === 0 ? "mass" : "bottle");
  useEffect(() => {
    if (!listening || selectedKey === null || now.current.field !== "material") return;
    doubt.current = null;
    setField(afterMaterial());
  }, [selectedKey, listening]);
  useEffect(() => {
    doubt.current = null;
    setField(props.target.current?.selected ? afterMaterial() : "material");
  }, [props.target]);

  const phrase = (text: string, alternatives: readonly string[]) => {
    const target = props.target.current;
    if (!target) return;
    const f = now.current.field;
    const command = spokenCommand(text);
    setLast(t.heard(text));
    if (command === "stop") return stop();
    if (command === "next") {
      target.release();
      doubt.current = null;
      return setField("material");
    }
    if (command) return setField(command === "material" || target.selected ? command : "material");
    setNote(null);
    if (f === "material") {
      // A plan step in the bar (2026-12-21: «cuando estoy en el plan y estoy en el material, no hace caso»): a weight said is
      // its weight; a name said looks for another material, as always.
      const mass = target.skipBottle && target.selected ? spokenMass(text, now.current.unit) : null;
      if (mass !== null) return pour(target, mass);
      const place = doubt.current !== null ? spokenIndex(text, 10) : null;
      if (place !== null) {
        if (!target.chooseResult(place)) setNote(t.notUnderstood(t.fieldNames.material, text));
        return;
      }
      const said = bestAlternative(alternatives.length > 0 ? alternatives : [text], vocabulary);
      const snapped = snapPhrase(said, vocabulary);
      if (snapped === null) return setNote(t.notYours(said));
      if (snapped !== normalize(said)) setLast(t.understood(said, snapped));
      const before = doubt.current;
      doubt.current = before ? `${before} ${snapped}` : snapped;
      target.hear(doubt.current, before ? snapped : undefined);
      return;
    }
    if (!target.selected) return setField("material");
    if (f === "bottle") {
      const choice = spokenBottleChoice(text, target.bottles.length + 1);
      const bottle = choice ? spokenBottleIn(target.bottles, choice) : null;
      if (bottle !== null) {
        target.pickBottle(bottle);
        return setField("mass");
      }
      // A weight said while the bottle was asked: the bottle stays as it is, and the weight is taken.
      const mass = /(mg|g|gramos?|miligramos?)\s*$/i.test(text) ? spokenMass(text, now.current.unit) : null;
      if (mass === null) return setNote(t.notUnderstood(t.fieldNames.bottle, text));
      return pour(target, mass);
    }
    const mass = spokenMass(text, now.current.unit);
    if (mass === null) return setNote(t.notUnderstood(t.fieldNames.mass, text));
    pour(target, mass);
  };

  const pour = (target: DictationTarget, mass: bigint) => {
    const name = target.selected?.name ?? "";
    target.pour(mass);
    setNote(t.added(name, `${massText(mass, now.current.unit)} ${now.current.unit}`));
    doubt.current = null;
    // In the plan, the next step is already open: it waits for the scale again.
    setField(target.skipBottle ? "mass" : "material");
  };

  const start = () => {
    setNote(null);
    setLast(null);
    doubt.current = null;
    setField(props.target.current?.selected ? "mass" : "material");
    // Where it does not even start (an iPhone with the app installed), the keyboard's microphone is offered.
    const failed = (e: string) => {
      clearTimeout(starting.current);
      setNote(t.keyboardInstead(e));
      setListening(null);
      showKeyboard(true);
    };
    clearTimeout(starting.current);
    starting.current = setTimeout(() => setByKeyboard(true), STARTING_MS);
    listen({
      phrases,
      onStart: () => {
        clearTimeout(starting.current);
        showKeyboard(false);
      },
      onPhrase: (text, alternatives) => phrase(text, alternatives),
      onHearing: setHearing,
      onError: failed,
      onEnd: () => setListening(null),
    }).then(setListening, (e: unknown) => failed(e instanceof Error ? e.message : String(e)));
  };
  function stop() {
    clearTimeout(starting.current);
    listening?.stop();
    setListening(null);
    setHearing("");
  }

  const name = props.target.current?.selected?.name ?? null;
  return (
    <div className="add-dictation">
      {canDictate() && (
        <div className={listening ? "dictate-bar on" : "dictate-bar"}>
          <button type="button" className="dictate-mic" aria-pressed={listening !== null} title={listening ? t.stop : t.dictate} onClick={listening ? stop : start}>
            <span aria-hidden="true">●</span>
            <span className="sr-only">{listening ? t.stop : t.dictate}</span>
          </button>
          <div className="dictate-text" aria-live="polite">
            {listening ? (
              <>
                <strong>{t.listening[field](name)}</strong>
                <span className="dictate-heard">{hearing || last || t.commands}</span>
              </>
            ) : (
              <>
                <strong>{t.dictate}</strong>
                <span className="muted small dictate-help">{t.help}</span>
              </>
            )}
          </div>
          {listening && (
            <span className="dictate-steps" aria-hidden="true">
              {(["material", "bottle", "mass"] as const).map((f) => (
                <span key={f} className={f === field ? "dictate-step on" : "dictate-step"}>
                  {t.steps[f]}
                </span>
              ))}
            </span>
          )}
          {!byKeyboard && !listening && (
            <button type="button" className="link dictate-keyboard" onClick={() => showKeyboard(true)}>
              {t.keyboard}
            </button>
          )}
        </div>
      )}
      {byKeyboard && <DictationLine target={props.target} vocabulary={vocabulary} unit={unit} onNote={setNote} />}
      {note && <p className="dictate-note small" role="status">{note}</p>}
    </div>
  );
}
