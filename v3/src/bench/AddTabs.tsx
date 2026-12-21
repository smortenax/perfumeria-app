import { type ReactNode, type Ref, useImperativeHandle, useEffect, useMemo, useRef, useState } from "react";
import type { Material } from "../core/model/material";
import { texts } from "../i18n/en";
import type { CatalogEntry } from "../lib/catalog/catalog";
import { DictationSlot } from "../ui/dictation-slot";
import { DictationBar, type DictationTarget } from "./Dictation";
import "./add-tabs.css";

const t = texts.planQueue;

/**
 * The bench's add area with its plan beside it (V3-125, sketch «banco-plan»): two tabs down the side, «Add» (search any
 * material) and «Plan» (its steps, «3 of 5 weighed»). Without a plan there is only the add bar. Both stay mounted, so
 * what you were writing in one is there when you come back. It opens on the plan while something in it is left to weigh.
 *
 * The dictation sits above both, out of the box (the user, 2026-12-21: «desmarcarlo de la parte de añadir … que esté justo
 * encima … para que el dictado pueda tener contexto»; «para la parte de planear, que también pueda … dictar el peso»): it
 * speaks to the tab in view, the add bar or the plan's open step.
 */
export function AddTabs(props: {
  readonly ref?: Ref<() => void>;
  readonly plan: ReactNode;
  readonly done: number;
  readonly all: number;
  readonly children: ReactNode;
  /** What the dictation expects to hear: your library, and the materials of this session. */
  readonly dictation?: { readonly entries: readonly CatalogEntry[]; readonly have?: ReadonlySet<string>; readonly known: readonly Material[] };
}) {
  const pending = props.all > props.done;
  const [tab, setTab] = useState<"add" | "plan" | null>(null);
  useEffect(() => {
    if (tab === null && props.all > 0) setTab(pending ? "plan" : "add");
    if (tab === "plan" && !pending) setTab("add");
  }, [tab, pending, props.all]);
  useImperativeHandle(props.ref, () => () => setTab("add"), []);
  const add = useRef<DictationTarget | null>(null);
  const plan = useRef<DictationTarget | null>(null);
  const slot = useMemo(() => ({ add, plan }), []);
  const known = props.dictation?.known;
  const extraNames = useMemo(() => (known ?? []).map((m) => m.name), [known]);
  const shown = props.all === 0 ? "add" : (tab ?? (pending ? "plan" : "add"));
  const bar = props.dictation && <DictationBar target={shown === "plan" ? plan : add} entries={props.dictation.entries} have={props.dictation.have} extraNames={extraNames} />;
  if (props.all === 0)
    return (
      <DictationSlot.Provider value={slot}>
        <div className="add-area">
          {bar}
          {props.children}
        </div>
      </DictationSlot.Provider>
    );
  return (
    <DictationSlot.Provider value={slot}>
      <div className="add-area">
        {bar}
        <div className="add-tabs">
          <div className="add-tabs-side" role="tablist" aria-orientation="vertical">
            <button type="button" role="tab" aria-selected={shown === "add"} onClick={() => setTab("add")}>
              <strong>{t.addTab}</strong>
              <small>{t.addHelp}</small>
            </button>
            <button type="button" role="tab" aria-selected={shown === "plan"} onClick={() => setTab("plan")}>
              <strong>{t.tab}</strong>
              <small>{t.weighedOf(props.done, props.all)}</small>
            </button>
          </div>
          <div className="add-tabs-panel" role="tabpanel" hidden={shown !== "add"}>
            {props.children}
          </div>
          <div className="add-tabs-panel" role="tabpanel" hidden={shown !== "plan"}>
            {props.plan}
          </div>
        </div>
      </div>
    </DictationSlot.Provider>
  );
}

export { MaterialPad } from "./MaterialPad";
