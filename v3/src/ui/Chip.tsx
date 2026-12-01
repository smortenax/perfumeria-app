import type { CSSProperties, ReactNode } from "react";

/**
 * The app's chips and pills (systems inventory, 2026-11-26, B8): one look each, with small variations,
 * instead of a `className="chip"` or `"pill"` and its CSS in every screen. Their look is in
 * theme/chips.css.
 *
 * - `Chip`: a short label that says something about a thing (its kind, a tag, «Maese», a state). With
 *   `onClick` it is a button (a filter you can take off).
 * - `Pill`: a choice you press on or off (aria-pressed), alone or in a row of `Pills`.
 */
export type ChipTone = "plain" | "quiet" | "amber";

const join = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export function Chip(props: {
  children: ReactNode;
  /** «plain», the default: bold on the chip grey; «quiet»: a muted note on a sunken fill; «amber»: to look at. */
  tone?: ChipTone;
  title?: string;
  className?: string;
  onClick?: () => void;
  "aria-label"?: string;
}) {
  const className = join("chip", props.tone && props.tone !== "plain" && props.tone, props.className);
  if (props.onClick)
    return (
      <button type="button" className={className} title={props.title} aria-label={props["aria-label"]} onClick={props.onClick}>
        {props.children}
      </button>
    );
  return (
    <span className={className} title={props.title}>
      {props.children}
    </span>
  );
}

export function Pill(props: {
  children: ReactNode;
  pressed: boolean | undefined;
  onPress: () => void;
  title?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      className={join("pill", props.className)}
      aria-pressed={!!props.pressed}
      title={props.title}
      aria-label={props["aria-label"]}
      style={props.style}
      onClick={props.onPress}
    >
      {props.children}
    </button>
  );
}
