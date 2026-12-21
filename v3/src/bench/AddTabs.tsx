import { type ReactNode, type Ref, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { Material } from "../core/model/material";
import { texts } from "../i18n/en";
import type { CatalogEntry } from "../lib/catalog/catalog";
import { DictationSlot } from "../ui/dictation-slot";
import { DictationBar, type DictationTarget } from "./Dictation";
import "./add-tabs.css";

const t = texts.planQueue;

/**
 * The bench's add area with its plan beside it (V3-125). The plan is a list that folds, on the left of the add bar (the
 * user, 2026-12-21: «lo que podría ser el plan es un desplegable a la izquierda de la parte de add … que lo único que
 * sobreponga sea … la parte de seleccionar el material y la dilución»): its step puts the material and the bottle in the add
 * bar, and the add bar weighs, as always. Without a plan there is only the add bar.
 *
 * The dictation sits above, out of the box (the user, 2026-12-21: «desmarcarlo de la parte de añadir … que esté justo
 * encima»), and speaks to the add bar: with a plan step in it, it waits for the scale.
 */
export function AddTabs(props: {
  /** Kept for the pad that asks to see the add bar: both are always in view now. */
  readonly ref?: Ref<() => void>;
  readonly plan: ReactNode;
  readonly done: number;
  readonly all: number;
  readonly children: ReactNode;
  /** What the dictation expects to hear: your library, and the materials of this session. */
  readonly dictation?: { readonly entries: readonly CatalogEntry[]; readonly have?: ReadonlySet<string>; readonly known: readonly Material[] };
}) {
  const [folded, setFolded] = useState(false);
  useImperativeHandle(props.ref, () => () => undefined, []);
  const add = useRef<DictationTarget | null>(null);
  const slot = useMemo(() => ({ add }), []);
  const known = props.dictation?.known;
  const extraNames = useMemo(() => (known ?? []).map((m) => m.name), [known]);
  return (
    <DictationSlot.Provider value={slot}>
      <div className="add-area">
        {props.dictation && <DictationBar target={add} entries={props.dictation.entries} have={props.dictation.have} extraNames={extraNames} />}
        {props.all === 0 ? (
          props.children
        ) : (
          <div className={folded ? "add-tabs folded" : "add-tabs"}>
            <div className="add-tabs-side">
              <button type="button" className="add-tabs-fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
                <strong>{t.tab}</strong> <small>{t.weighedOf(props.done, props.all)}</small> <span aria-hidden="true">{folded ? "▸" : "◂"}</span>
              </button>
              {!folded && props.plan}
            </div>
            <div className="add-tabs-panel">{props.children}</div>
          </div>
        )}
      </div>
    </DictationSlot.Provider>
  );
}

export { MaterialPad } from "./MaterialPad";
