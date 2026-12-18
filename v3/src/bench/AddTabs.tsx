import { type ReactNode, type Ref, useImperativeHandle, useEffect, useState } from "react";
import { texts } from "../i18n/en";
import "./add-tabs.css";

const t = texts.planQueue;

/**
 * The bench's add area with its plan beside it (V3-125, sketch «banco-plan»): two tabs down the side, «Add» (search any
 * material) and «Plan» (its steps, «3 of 5 weighed»). Without a plan there is only the add bar. Both stay mounted, so
 * what you were writing in one is there when you come back. It opens on the plan while something in it is left to weigh.
 */
export function AddTabs(props: { readonly ref?: Ref<() => void>; readonly plan: ReactNode; readonly done: number; readonly all: number; readonly children: ReactNode }) {
  const pending = props.all > props.done;
  const [tab, setTab] = useState<"add" | "plan" | null>(null);
  useEffect(() => {
    if (tab === null && props.all > 0) setTab(pending ? "plan" : "add");
    if (tab === "plan" && !pending) setTab("add");
  }, [tab, pending, props.all]);
  useImperativeHandle(props.ref, () => () => setTab("add"), []);
  if (props.all === 0) return <>{props.children}</>;
  const shown = tab ?? (pending ? "plan" : "add");
  return (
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
  );
}

export { MaterialPad } from "./MaterialPad";
