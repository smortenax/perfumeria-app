import { createContext, useContext, useRef, type RefObject } from "react";
import type { Material } from "../core/model/material";

/**
 * Where the dictation acts (the user, 2026-12-21: «desmarcarlo de la parte de añadir … que esté justo encima … para que el
 * dictado pueda tener contexto»): one bar above the add area, and the add bar fills the target it speaks to. A plan step
 * put in the add bar says so (`skipBottle`): its bottle is chosen, and the bar waits for the scale.
 */
export interface DictationTarget<B> {
  readonly selected: Material | null;
  readonly bottles: readonly B[];
  /** The bottle is already chosen (a plan step in the add bar): after the material comes the scale. */
  readonly skipBottle?: boolean;
  /**
   * Writes a name in the search as if typed; the bar takes it when it is sure. `alone`: the last word, if together they find
   * nothing.
   */
  hear(text: string, alone?: string): void;
  /** The result said by its place, from 1; false when there is none there. */
  chooseResult(index: number): boolean;
  pickBottle(bottle: B | "neat"): void;
  /** The mass on the scale: written and added. */
  pour(massUg: bigint): void;
  release(): void;
}

export type DictationPlace = "add";

export const DictationSlot = createContext<Readonly<Record<DictationPlace, RefObject<unknown>>> | null>(null);

/** The target a place fills: the slot's, under a dictation bar, or its own (nobody listens to it). */
export function useDictationTarget<T>(place: DictationPlace): RefObject<T | null> {
  const slot = useContext(DictationSlot);
  const own = useRef<T | null>(null);
  return (slot ? slot[place] : own) as RefObject<T | null>;
}
