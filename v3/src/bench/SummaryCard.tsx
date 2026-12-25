import { Ratio } from "../core/arith/ratio";
import { texts as appTexts } from "../i18n/en";
import type { FormulaSummary } from "./summary";
import { wholeShareText } from "./format";
import { texts } from "../i18n/bench";

const t = texts.summary;
const pct = wholeShareText;
/** The materials named in each line; the rest, counted. */
const NAMED = 4;

/**
 * The formula summed up (F6, V3-89), under the IFRA verdict: its families, which note leads, what a
 * day on a blotter does, and what that rests on, with the materials that lack the data named. Computed, never written by a model.
 */
export function SummaryCard({ summary }: { summary: FormulaSummary | null }) {
  if (!summary) {
    return (
      <section className="card summary-card" aria-label={t.title}>
        <span className="chart-title">{t.title}</span>
        <p className="muted small">{t.empty}</p>
      </section>
    );
  }
  const s = summary;
  const noFamily = Ratio.ONE.sub(s.coverage.family);
  const noNote = Ratio.ONE.sub(s.coverage.note);
  const families = [
    ...s.families.map((f) => `${appTexts.sheet.families[f.family]} ${pct(f.share)}`),
    ...(s.familyCount > s.families.length ? [t.moreFamilies(s.familyCount - s.families.length)] : []),
    ...(noFamily.isZero() ? [] : [t.noFamily(pct(noFamily))]),
  ];
  // Only the notes that are there: a «top 0 %» beside «no note 88 %» would read as no top, when the
  // matter without a note may well be top.
  const notes = [
    ...(["top", "heart", "base"] as const).filter((n) => !s.notes[n].isZero()).map((n) => `${t.note[n]} ${pct(s.notes[n])}`),
    ...(noNote.isZero() ? [] : [t.noNote(pct(noNote))]),
  ];
  const lacks = (l: readonly string[]) => l.map((x) => t.lacks[x]).join(", ");
  const named = (names: readonly string[]) => names.slice(0, NAMED).join(", ") + (names.length > NAMED ? ` ${t.andMore(names.length - NAMED)}` : "");
  const { gone, fading } = s.afterADay;
  const day = [...(gone.length > 0 ? [t.dayGone(named(gone))] : []), ...(fading.length > 0 ? [t.dayFading(named(fading))] : [])];
  return (
    <section className="card summary-card" aria-label={t.title}>
      <span className="chart-title">{t.title}</span>
      <p className="summary-line">{families.join(" · ")}</p>
      <p className="summary-line">
        <strong>{s.lead ? t.lead[s.lead] : t.noLead}</strong>: {notes.join(" · ")}
      </p>
      {!s.coverage.hours.isZero() && (
        <p className="summary-line">
          <strong>{t.afterADay}</strong>: {day.length > 0 ? day.join(" · ") : t.dayNothing}
        </p>
      )}
      <p className="muted small">{t.base}</p>
      <div className="summary-confidence">
        <strong>{t.restsOn}</strong>
        <ul>
          <li>{t.familyKnown(pct(s.coverage.family))}</li>
          <li>{t.noteKnown(pct(s.coverage.note))}</li>
          <li>{s.coverage.hoursDisputed.isZero() ? t.hoursKnown(pct(s.coverage.hours)) : t.hoursDisputed(pct(s.coverage.hours), pct(s.coverage.hoursDisputed))}</li>
          {s.missing.length > 0 && (
            <li>
              {t.missing(s.missing.length)}{" "}
              {s.missing
                .slice(0, NAMED)
                .map((m) => `${m.name} (${pct(m.share)}, ${lacks(m.lacks)})`)
                .join("; ")}
              {s.missing.length > NAMED && ` ${t.andMore(s.missing.length - NAMED)}`}
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
