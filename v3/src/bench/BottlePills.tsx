import { useState, type ReactNode } from "react";
import { dateTime } from "../format/numbers";
import { texts } from "../i18n/bench";
import { type BottleChoice, percentCell } from "./bottles";

const t = texts.addBar;
/** Boxes in a line before the rest go under «+N». */
const AT_HAND = 5;

export type BottleMode = "bottle" | "neat" | "other";

const day = (iso: string | null | undefined): string | null => {
  const d = iso ? new Date(`${iso}T12:00:00`) : null;
  return d && !Number.isNaN(d.getTime()) ? dateTime(d, { day: "numeric", month: "short", year: "2-digit" }) : null;
};

/**
 * Where the add bar pours from (2026-12-10, the sketch the user approved: «arriba pones la fracción y abajo pones el
 * diluyente»): a small box for each bottle with its strength, «neat», and «other %», which turns into the % box. Below, one
 * line: what goes with the chosen bottle (its diluents, the day it was made), or, with «other %», the diluents to choose.
 * The order stays fixed so each box keeps its place: as you have it, your bottles from strongest to weakest, then 100 %.
 */
export function BottlePills(props: {
  /** Null until a material is chosen. */
  bottles: readonly BottleChoice[] | null;
  mode: BottleMode;
  chosen: BottleChoice | null;
  /** The bottle you weighed last of this material (db/last-bottles.ts). */
  lastId?: string;
  /** A bottle of yours that is what «other %» says now. */
  twin?: BottleChoice;
  nameOf: (diluentId: string) => string;
  onBottle: (b: BottleChoice) => void;
  onNeat: () => void;
  onOther: () => void;
  /** The % box, in place of «other %» while it is chosen. */
  percent: ReactNode;
  /** The diluents to choose, below, with «other %». */
  diluents: ReactNode;
  newBottle: ReactNode;
}) {
  const [more, setMore] = useState(false);
  if (props.bottles === null) return <div className="bottle-pick"><span className="muted small bottle-none">{t.bottlesHere}</span></div>;
  const factory = props.bottles.find((b) => b.factory);
  const mine = props.bottles.filter((b) => b !== factory).sort((a, b) => b.fraction.cmp(a.fraction));
  const ordered = factory ? [factory, ...mine] : mine;
  const atHand = ordered.slice(0, AT_HAND);
  const rest = ordered.slice(AT_HAND);
  const strength = (b: BottleChoice) => `${percentCell(b.fraction)} %`;
  const pill = (b: BottleChoice) => (
    <button
      key={b.id}
      type="button"
      className={b === props.twin ? "bottle-pill twin" : "bottle-pill"}
      aria-pressed={props.mode === "bottle" && props.chosen?.id === b.id}
      title={[t.inDiluents(b.diluents.map((d) => props.nameOf(d.id)).join(" + ")), b.factory ? t.asItCame : day(b.madeOn) && t.madeOn(day(b.madeOn)!)].filter(Boolean).join(" · ")}
      onClick={() => {
        setMore(false);
        props.onBottle(b);
      }}
    >
      {strength(b)}
      {b.factory && <small>{t.factoryTag}</small>}
      {b.id === props.lastId && <small aria-label={t.lastTag}>★</small>}
    </button>
  );
  const neat = (
    <button key="neat" type="button" className="bottle-pill" aria-pressed={props.mode === "neat"} onClick={props.onNeat}>
      {factory ? t.pure100Pill : t.neatPill}
    </button>
  );
  const b = props.chosen;
  const detail =
    props.mode === "neat"
      ? factory
        ? t.pure100Detail
        : t.neatDetail
      : props.mode === "bottle" && b
        ? [t.inDiluents(b.diluents.map((d) => props.nameOf(d.id)).join(" + ")), b.factory ? t.asItCame : day(b.madeOn) && t.madeOn(day(b.madeOn)!), b.id === props.lastId ? t.lastTag : null]
            .filter(Boolean)
            .join(" · ")
        : null;
  return (
    <div className="bottle-pick">
      <div className="bottle-pills" role="group" aria-label={t.bottles}>
        {!factory && neat}
        {atHand.map(pill)}
        {rest.length > 0 && (
          <span className="more-bottles">
            <button type="button" className={rest.some((x) => x.id === b?.id) ? "bottle-pill more on" : "bottle-pill more"} aria-expanded={more} onClick={() => setMore(!more)}>
              +{rest.length}
            </button>
            {more && (
              <div className="menu-pop bottle-menu" role="group" aria-label={t.bottles} onKeyDown={(e) => e.key === "Escape" && setMore(false)}>
                {rest.map(pill)}
              </div>
            )}
          </span>
        )}
        {/* A material that came diluted has no neat pill (2026-12-11: «no lo tengo neat, lo tengo al 10% en DPG»). */}
        {props.mode === "other" ? (
          props.percent
        ) : (
          <button type="button" className="bottle-pill more" onClick={props.onOther}>
            {t.otherPercent}
          </button>
        )}
        {props.newBottle}
      </div>
      {props.mode === "other" ? (
        <div className="bottle-under">
          {props.diluents}
          {props.twin && <span className="muted tiny">{t.sameAsBottle(strength(props.twin))}</span>}
        </div>
      ) : (
        detail && <div className="bottle-line">{detail}</div>
      )}
    </div>
  );
}
