import { useCallback, useEffect, useMemo, useState } from "react";
import type { Change, Formula } from "../core/model/formula";
import { inPlace } from "./undo";

/**
 * What you add is on the bench at once (the user, 2026-12-21: «cuando le doy a añadir, tiene que añadirse en el mismo
 * momento y luego pasar al siguiente rápido»): a change sent to the copy is shown, under the id it is written with,
 * until the copy reads it back; if writing it fails, it goes.
 */
export function withSent(written: readonly Change[], sent: readonly Change[]): readonly Change[] {
  if (sent.length === 0) return written;
  const ids = new Set(written.map((c) => c.id));
  const waiting = sent.filter((c) => !ids.has(c.id));
  return waiting.length === 0 ? written : [...written, ...waiting];
}

/** The formula as the bench shows it (each step in place, undo.ts), and `send`: shows a change and gives back its writing. */
export function useSent(asWritten: Formula) {
  const [sent, setSent] = useState<readonly Change[]>([]);
  // Once read back, a sent change is the copy's.
  useEffect(() => {
    const ids = new Set(asWritten.history.map((c) => c.id));
    setSent((s) => (s.some((c) => ids.has(c.id)) ? s.filter((c) => !ids.has(c.id)) : s));
  }, [asWritten]);
  const formula = useMemo(() => ({ ...asWritten, history: inPlace([...withSent(asWritten.history, sent)]) }), [asWritten, sent]);
  const send = useCallback((c: Change, write: (id: string) => Promise<unknown>) => {
    setSent((s) => [...s, c]);
    return () =>
      write(c.id).catch((e: unknown) => {
        setSent((s) => s.filter((x) => x !== c));
        throw e;
      });
  }, []);
  return { formula, send };
}
