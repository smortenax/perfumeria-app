import type { ReactNode } from "react";
import { texts as appTexts } from "../i18n/en";
import { texts } from "../i18n/bench";
import { Dropdown, type MenuItem } from "./Dropdown";

/**
 * What is done to the formula, beside its path (V3-125): what is used often as buttons, the rest under ☰. On a phone only
 * undo, redo and ☰ stay, and the menu takes the others (audit F-06 L2): as buttons they took three rows, and the weight
 * fell below the first screen (2026-12-25).
 */
export function HeadActions(props: {
  readonly narrow: boolean;
  readonly empty: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly onPlan?: () => void;
  readonly onRemoveWeight: () => void;
  readonly onContinue: () => void;
  /** The labels to print: their buttons, and the same in the phone's menu. */
  readonly labelDoors: ReactNode;
  readonly labels: readonly MenuItem[];
  readonly exports: readonly MenuItem[];
  readonly marks: readonly MenuItem[];
  readonly more: readonly MenuItem[];
}) {
  const { narrow, empty } = props;
  const folded: readonly MenuItem[] = !narrow
    ? []
    : [
        ...(props.onPlan ? [{ label: appTexts.planner.door, run: props.onPlan }] : []),
        { label: texts.removeWeight.button, run: props.onRemoveWeight, disabled: empty },
        { label: texts.continueNew.button, run: props.onContinue, disabled: empty },
        ...props.labels,
        { sep: true },
        ...props.marks,
        { sep: true },
        ...props.exports,
        { sep: true },
      ];
  return (
    <div className="head-actions">
      {!narrow && props.onPlan && (
        <button type="button" className="tool plan-door" title={appTexts.planner.open} onClick={props.onPlan}>
          {appTexts.planner.door}
        </button>
      )}
      <button type="button" className="tool" aria-label={texts.menu.undo} title={`${texts.menu.undo} (Ctrl+Z)`} disabled={!props.canUndo} onClick={props.undo}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 4L3 8l4 4M3 8h8a4 4 0 0 1 0 8H9" />
        </svg>
      </button>
      <button type="button" className="tool" aria-label={texts.menu.redo} title={`${texts.menu.redo} (Ctrl+Y)`} disabled={!props.canRedo} onClick={props.redo}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 4l4 4-4 4M15 8H7a4 4 0 0 0 0 8h2" />
        </svg>
      </button>
      {!narrow && (
        <>
          {props.labelDoors}
          <button type="button" className="tool word" title={texts.removeWeight.help} disabled={empty} onClick={props.onRemoveWeight}>
            {texts.removeWeight.button}
          </button>
          <button type="button" className="tool word" title={texts.continueNew.help} disabled={empty} onClick={props.onContinue}>
            {texts.continueNew.button}
          </button>
          <Dropdown label={texts.menu.export} items={props.exports} />
          <Dropdown label={texts.menu.mark} items={props.marks} />
        </>
      )}
      <Dropdown
        align="end"
        className="tool menu-btn"
        title={texts.menu.options}
        label={
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M3 5h12M3 9h12M3 13h12" />
          </svg>
        }
        items={[...folded, ...props.more]}
      />
    </div>
  );
}
