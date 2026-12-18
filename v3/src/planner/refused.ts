import { useEffect, useState } from "react";
import type { LocalDatabase } from "../db/local/database";
import { dateTime } from "../format/numbers";
import { texts } from "../i18n/en";

const t = texts.planner;

/**
 * The last line of a plan the server refused (db/connector.ts keeps it in upload_rejections), in words: the line leaves
 * the copy at the next sync, and without this it would only vanish (2026-12-10: «cuando selecciono un material se me quita»).
 */
export function useRefusedLine(local: LocalDatabase): string | null {
  const [refused, setRefused] = useState<string | null>(null);
  useEffect(() => {
    // Only one refused while this plan is open: an older one was already seen (the user, 2026-12-10: «esto sigue apareciendo
    // aun aunque funcione»).
    const opened = Date.now();
    const abort = new AbortController();
    local.powerSync.watch(
      "SELECT error, rejected_at FROM upload_rejections WHERE table_name = 'formula_plan_lines' ORDER BY rejected_at DESC LIMIT 1",
      [],
      {
        onResult: (r) => {
          const row = r.rows?._array[0] as { error: string | null; rejected_at: string | null } | undefined;
          if (!row) return setRefused(null);
          if (!row.rejected_at || Date.parse(row.rejected_at) < opened) return setRefused(null);
          let why = row.error ?? "";
          try {
            const e = JSON.parse(why) as { message?: string; details?: string; code?: string };
            why = [e.code, e.message, e.details].filter(Boolean).join(" · ");
          } catch {
            // kept as it came
          }
          setRefused(t.refused(dateTime(new Date(row.rejected_at), { hour: "2-digit", minute: "2-digit" }), why));
        },
      },
      { signal: abort.signal },
    );
    return () => abort.abort();
  }, [local]);
  return refused;
}
