import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Button } from "../Button";
import type { MassUnit } from "../core/arith/units";
import { massText } from "../format/mass";
import { texts } from "../i18n/bench";
import { spokenBottleChoice, spokenCommand, spokenIndex, spokenMass } from "../lib/spoken";
import { spokenLine } from "../lib/spoken-line";
import { snapPhrase, type Vocabulary } from "../lib/vocabulary";
import { type BottleChoice, spokenBottleIn } from "./bottles";
import type { DictationTarget } from "./Dictation";

const t = texts.dictation;

/** How long a name said may take to be chosen before it is left to you. */
const CHOOSING_MS = 600;

/**
 * The box for the keyboard's own microphone (V3-149): on an iPhone with the app installed the browser's dictation does not
 * start, and the keyboard's writes in any field. Everything is said at once, «linalool al diez por ciento, 120 mg», and
 * goes to the add bar as the other dictation does. What is in doubt is never added: the rest of the line stays written,
 * and pressing again goes on with the material or the bottle you chose.
 */
export function DictationLine(props: { readonly target: RefObject<DictationTarget | null>; readonly vocabulary: Vocabulary; readonly unit: MassUnit; readonly onNote: (note: string | null) => void }) {
  const { target, unit, onNote } = props;
  const [line, setLine] = useState("");
  const box = useRef<HTMLInputElement>(null);
  /** The bottle and the weight of a line whose name has gone to the search. */
  const waiting = useRef<{ bottle: string | null; mass: string | null } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const rest = (parts: { bottle: string | null; mass: string | null }) => [parts.bottle, parts.mass].filter(Boolean).join(" ");

  /** The bottle, and the weight from it. */
  const goOn = (bottle: string | null, mass: string | null) => {
    const bar = target.current;
    if (!bar?.selected) return;
    let pick: BottleChoice | "neat" | null = null;
    if (bottle !== null) {
      const choice = spokenBottleChoice(bottle, bar.bottles.length + 1);
      pick = choice ? spokenBottleIn(bar.bottles, choice) : null;
      if (pick === null) {
        setLine(mass ?? "");
        return onNote(t.noBottle(bottle, bar.selected.name));
      }
    }
    const chosen = pick;
    if (mass === null) {
      if (chosen !== null) bar.pickBottle(chosen);
      return setLine("");
    }
    const ug = spokenMass(mass, unit);
    if (ug === null) {
      if (chosen !== null) bar.pickBottle(chosen);
      setLine(mass);
      return onNote(t.notUnderstood(t.fieldNames.mass, mass));
    }
    const name = bar.selected.name;
    // Out of the effect that brought us here, so that the bar is drawn with the bottle before it pours from it: poured
    // at once, it would take the strength it had before («puro» went in at 10 %).
    timer.current = setTimeout(() => {
      if (chosen !== null) flushSync(() => target.current?.pickBottle(chosen));
      target.current?.pour(ug);
      setLine("");
      onNote(t.added(name, `${massText(ug, unit)} ${unit}`));
      // The bar goes back to its search; the next weighing is said here.
      box.current?.focus();
    });
  };

  // The bar has taken the name: on to its bottle and its weight.
  useEffect(() => {
    const parts = waiting.current;
    if (!parts || !target.current?.selected) return;
    waiting.current = null;
    clearTimeout(timer.current);
    // It has bottles of yours and none was said: it is asked, as the other dictation does.
    const bar = target.current;
    if (parts.bottle === null && parts.mass !== null && bar.bottles.length > 0 && !bar.skipBottle) {
      setLine(parts.mass);
      return onNote(t.whichBottle(bar.selected?.name ?? ""));
    }
    goOn(parts.bottle, parts.mass);
  });

  const use = () => {
    const bar = target.current;
    if (!bar || line.trim() === "") return;
    onNote(null);
    waiting.current = null;
    clearTimeout(timer.current);
    if (spokenCommand(line) === "next") {
      bar.release();
      return setLine("");
    }
    const place = bar.selected ? null : spokenIndex(line, 10);
    if (place !== null && bar.chooseResult(place)) return setLine("");
    const said = spokenLine(line);
    if (said.material === null) {
      if (!bar.selected) return onNote(t.materialFirst);
      return goOn(said.bottle, said.mass);
    }
    // A figure alone, with the material chosen, is what the scale shows.
    if (bar.selected && said.bottle === null && said.mass === null && spokenMass(line, unit) !== null) return goOn(null, line);
    waiting.current = said;
    bar.hear(snapPhrase(said.material, props.vocabulary) ?? said.material);
    timer.current = setTimeout(() => {
      if (!waiting.current) return;
      waiting.current = null;
      setLine(rest(said));
      onNote(t.chooseIt(rest(said) !== ""));
    }, CHOOSING_MS);
  };

  return (
    <form
      className="dictate-line"
      onSubmit={(e) => {
        e.preventDefault();
        use();
      }}
    >
      <input ref={box} value={line} onChange={(e) => setLine(e.target.value)} lang="es" aria-label={t.lineLabel} placeholder={t.linePlaceholder} autoComplete="off" autoCapitalize="none" enterKeyHint="done" />
      <Button type="submit" disabled={line.trim() === ""}>
        {t.use}
      </Button>
    </form>
  );
}
