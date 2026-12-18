import { useEffect, useId, useMemo, useRef, useState } from "react";
import { comboFieldProps, comboKey, optionId } from "../combobox";
import type { PickOption } from "../db/material-search";
import { normalize, type CatalogEntry } from "../lib/catalog/catalog";
import { indexesOf, materialResults, type MaterialResult } from "../lib/catalog/results";
import { MaterialResultRow } from "./MaterialResultRow";
import { isSurePick, namedChip } from "../lib/spoken";
import "./MaterialPicker.css";

/**
 * A material chosen by typing (F-01, F-03, picked 2026-11-02): one field and its results, a combobox as ARIA asks. The arrows
 * move the highlight, Enter or Tab picks it (the first, until the arrows move it), a click picks the row. Used wherever a
 * material is picked from a list: «Add & weigh», «New dilution», «Add strip», the planner.
 *
 * It is the bench's add bar's search (2026-12-03; the user: «usa el mismo buscador que usa el de formulacion, sin necesariamente
 * lo de ifra pero con los comentarios de fabricante y demas… la misma lista y el mismo formato»): the same entries
 * (db/v3-repository.ts), the same rows (lib/catalog/results.ts) drawn the same way (MaterialResultRow), with the naturals of
 * a plant and a material's makers each in one row with its chips. `options` says which materials it offers, and their order
 * with nothing typed. IFRA's state is the formula's, and is left out here.
 */
export function MaterialPicker(props: {
  label: string;
  placeholder: string;
  options: readonly PickOption[];
  /** The bench's entries (searchEntriesOf). */
  entries: readonly CatalogEntry[];
  onPick: (id: string) => void;
  /** At most this many results (10 while typing, as the add bar; 30 with nothing typed). */
  limit?: number;
  /** The list only once something is typed (the last row of «Add & weigh», V3-96). */
  quietWhenEmpty?: boolean;
  /** The label as the field's accessible name only. */
  hideLabel?: boolean;
  /**
   * A name dictated (2026-12-10: «se ponga acetilpiracina en el buscador y te coja la guess más acertada»): it is written in
   * the field as if typed, and taken only when it is sure (lib/spoken.ts isSurePick); otherwise the list waits for a click.
   * `n` tells two dictations of the same word apart.
   */
  heard?: { readonly text: string; readonly n: number; readonly alone?: string } | null;
  /** What it starts with written (a line's material, to change it). */
  initialQuery?: string;
  autoFocus?: boolean;
  /** Escape with nothing written, or leaving the field: the caller closes it. */
  onCancel?: () => void;
  /** The result said by its place, from 1 («el primero», «el dos»: the plan, 2026-12-10); `n` tells two sayings apart. */
  choose?: { readonly index: number; readonly n: number } | null;
}) {
  const [query, setQuery] = useState(props.initialQuery ?? "");
  const checkHeard = useRef<string | null>(null);
  const [at, setAt] = useState(0);
  /** The chip each plant's or maker's row is on, when moved from where it starts. */
  const [chips, setChips] = useState<Record<string, number>>({});
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const offered = useMemo(() => new Set(props.options.map((o) => o.id)), [props.options]);
  const byKey = useMemo(() => new Map(props.entries.map((e) => [e.material.key, e])), [props.entries]);
  const pool = useMemo(() => props.entries.filter((e) => offered.has(e.material.key)), [props.entries, offered]);
  const indexes = useMemo(() => indexesOf(pool), [pool]);
  const browse = useMemo(() => props.options.map((o) => byKey.get(o.id)).filter((e): e is CatalogEntry => e !== undefined), [props.options, byKey]);
  const shown: MaterialResult[] =
    query.trim() || !props.quietWhenEmpty
      ? materialResults(pool, query, { library: "all", limit: props.limit ?? (query.trim() ? 10 : 30), ...(query.trim() ? {} : { browse }) }, indexes)
      : [];
  const onChip = (r: MaterialResult): MaterialResult => (r.plant ? r.plant.options[chips[r.plant.key] ?? r.plant.at] : r);
  const active = Math.min(at, Math.max(shown.length - 1, 0));
  const pick = (r: MaterialResult) => props.onPick(r.material.key);
  // A dictated name: written, then taken once its results are drawn, if it is sure.
  // A second word refines the first (2026-12-11: «que el contexto de la siguiente palabra que diga sea para una de las 3
  // opciones y no resete el buscador desde cero»): «pachulí» then «Olfatorium». If together they find nothing, the second
  // word was a new name, and it is searched alone.
  useEffect(() => {
    if (!props.heard) return;
    const { text, alone } = props.heard;
    const heard = alone === undefined || materialResults(pool, text, { library: "all", limit: 1 }, indexes).length > 0 ? text : alone;
    setQuery(heard);
    setAt(0);
    setChips({});
    checkHeard.current = heard;
  }, [props.heard]);
  useEffect(() => {
    if (checkHeard.current === null || checkHeard.current !== query) return;
    checkHeard.current = null;
    // A row with chips (your versions of one material, a plant's forms) waits until the words name one of them: «láudano»
    // waits; «láudano Marruecos» or «láudano Maese» takes it (2026-12-11).
    const chips = shown.length === 1 ? shown[0].plant?.options : undefined;
    if (chips && chips.length > 1) {
      const named = namedChip(chips.map((o) => byKey.get(o.material.key)?.search ?? ""), normalize(query));
      if (named !== null) pick(chips[named]);
      return;
    }
    const entries = shown.map((r) => byKey.get(onChip(r).material.key)).filter((e): e is CatalogEntry => e !== undefined);
    if (isSurePick(entries, query)) pick(onChip(shown[0]));
  });
  // A result said by its number.
  useEffect(() => {
    const r = props.choose ? shown[props.choose.index - 1] : undefined;
    if (r) pick(onChip(r));
    // Only when a number is said, not when the results change.
  }, [props.choose]);
  useEffect(() => {
    list.current?.querySelector(`[id="${optionId(listId, active)}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, listId]);
  return (
    <div className="material-picker">
      <label className="field">
        {props.hideLabel ? <span className="sr-only">{props.label}</span> : props.label}
        <input
          type="search"
          value={query}
          placeholder={props.placeholder}
          autoComplete="off"
          autoFocus={props.autoFocus}
          onBlur={props.onCancel}
          {...comboFieldProps(listId, true, shown.length, active)}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
            setChips({});
          }}
          onKeyDown={(e) => {
            const action = comboKey(e.key, active, shown.length, e.shiftKey);
            if (!action) return;
            if (action.kind === "move") {
              e.preventDefault();
              setAt(action.to);
            } else if (action.kind === "choose") {
              e.preventDefault();
              pick(onChip(shown[action.at]));
            } else if (query !== "") {
              // Escape empties the search first, as a search field does.
              e.preventDefault();
              setQuery("");
              setAt(0);
            } else props.onCancel?.();
          }}
        />
      </label>
      {/* The bench's look (bench/bench.css, under .bench-root as ui/Dialog.tsx), laid in the page instead of floating. */}
      <div className="bench-root dialog-host">
        <div className="results picker-results">
          <ul ref={list} className="results-list" role="listbox" id={listId} aria-label={props.label}>
            {shown.map((row, i) => {
              const r = onChip(row);
              return (
                <li
                  key={row.plant?.key ?? row.material.key}
                  id={optionId(listId, i)}
                  role="option"
                  aria-selected={i === active}
                  className={[i === active ? "active" : "", row.plant ? "plant-row" : ""].join(" ").trim() || undefined}
                  onMouseEnter={() => setAt(i)}
                  // The focus stays in the field.
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(r);
                  }}
                >
                  <MaterialResultRow
                    result={r}
                    plant={row.plant}
                    active={i === active}
                    onMark={(to) => row.plant && setChips({ ...chips, [row.plant.key]: to })}
                    onChoose={pick}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
