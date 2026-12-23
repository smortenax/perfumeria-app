import "./take-out.css";
import { useEffect, useState } from "react";
import { Ratio } from "../core/arith/ratio";
import { compose } from "../core/compose";
import { formatGrams } from "../core/display";
import type { Change } from "../core/model/formula";
import { loadFormula } from "../db/formulas";
import type { LocalDatabase } from "../db/local/database";
import { leftAfter, takenOf } from "../db/take-out";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/bench";
import { Switch } from "./add-mix";
import type { Pour } from "./usage-bar";

const t = texts.takeOut;

/** The formula a pour comes from, and what is in its bottle now (null while it is read). */
interface Mother {
  readonly id: string;
  readonly name: string;
  readonly locked: boolean;
  readonly totalUg: Ratio | null;
}

/**
 * The add bar's switch for a formula poured as a material (V3-147): what goes in here comes out of its
 * bottle. It starts off for every pour, because it changes another formula.
 */
export function useTakeOut(data: GlossaryData, local: LocalDatabase, draft: Pour | null) {
  const [key, setKey] = useState<string | null>(null);
  const [on, setOn] = useState(false);
  const [totalUg, setTotal] = useState<Ratio | null>(null);
  // The last material written in the bar: while its amount is half typed there is no draft to read.
  const written = draft?.material.key;
  useEffect(() => {
    // Back to the same one, after a figure that could not be read: the switch stays as it was.
    if (!written || written === key) return;
    setKey(written);
    setOn(false);
  }, [written]); // eslint-disable-line react-hooks/exhaustive-deps

  const source = key ? data.catalog.materials.get(key)?.source?.formulaId : undefined;
  const record = source ? data.formulas.find((f) => f.id === source) : undefined;
  const motherId = record?.id;
  useEffect(() => {
    setTotal(null);
    if (!motherId) return;
    let live = true;
    // What cannot be read here is said when it is poured: the write checks it again.
    loadFormula(local.db, data.catalog, local.userId, motherId).then((f) => live && setTotal(compose(f).totalUg), () => undefined);
    return () => {
      live = false;
    };
  }, [motherId, key, local, data]);

  const mother: Mother | null = record ? { id: record.id, name: record.name, locked: record.markers.includes("locked"), totalUg } : null;
  const takenUg = draft && draft.material.key === key ? takenOf(draft.massUg, draft.fraction) : 0n;
  const left = totalUg ? leftAfter(totalUg, takenUg) : null;
  const short = totalUg !== null && left === null;
  return {
    view: mother && <TakeOut mother={mother} on={on} left={takenUg > 0n ? left : null} short={short} onChange={setOn} />,
    /** The formula this pour comes out of, or null; and the bar is clean for the next one. */
    from(change: Change): string | null {
      const id = on && mother && !mother.locked && change.kind === "add" && change.material.key === key && !(totalUg && leftAfter(totalUg, takenOf(change.massUg, change.fraction)) === null) ? mother.id : null;
      setKey(null);
      setOn(false);
      return id;
    },
  };
}

function TakeOut(props: { mother: Mother; on: boolean; left: bigint | null; short: boolean; onChange: (on: boolean) => void }) {
  const { mother, on, left, short } = props;
  const inIt = mother.totalUg && formatGrams(mother.totalUg, 3);
  const says = mother.locked ? t.locked : !inIt ? null : on && short ? t.short(inIt) : on && left !== null ? t.after(inIt, formatGrams(Ratio.of(left), 3)) : t.holds(inIt);
  return (
    // The focus stays in the amount: Enter still adds.
    <div className="take-out" onMouseDown={(e) => e.preventDefault()}>
      <Switch checked={on && !mother.locked} label={t.label(mother.name)} title={t.help} onChange={(next) => props.onChange(next && !mother.locked)} />
      {says && (
        <span className={on && short ? "take-out-says short" : "take-out-says"} role="status">
          {says}
        </span>
      )}
    </div>
  );
}
