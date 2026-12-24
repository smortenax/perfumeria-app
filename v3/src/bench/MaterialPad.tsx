import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { CatalogEntry } from "../lib/catalog/catalog";
import type { Material } from "../core/model/material";
import type { LocalDatabase } from "../db/local/database";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { readStoredJson, writeStored } from "../storage";
import type { PlannedPour } from "../lib/planned-pour";
import type { AddBarHandle } from "./AddBar";
import { bottlesFor, percentCell } from "./bottles";
import { initials } from "./format";
import { chooseFromPad, defaultPour, formulaBottles, padGroups, PAD_SQL, padUsage, startingBottle, type Pour } from "./padCriteria";
import "./material-pad.css";

const t = texts.shortcuts;

function pinsByOwner(): Record<string, string[]> {
  const value = readStoredJson("benchPins");
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, string[]> : {};
}

function Group({ title, items, render }: {
  title: string; items: readonly Material[]; render: (m: Material) => ReactNode;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(12);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = grid.current!;
    const observer = new ResizeObserver(() => {
      const tracks = getComputedStyle(el).gridTemplateColumns.split(" ");
      setLimit(tracks.length * 2);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return <section>
    <div className="pad-heading">
      <strong>{title}</strong>
      {items.length > limit && <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t.less : t.more}
      </button>}
    </div>
    <div ref={grid} className="pad-grid">{(open ? items : items.slice(0, limit)).map(render)}</div>
  </section>;
}

export function MaterialPad(props: {
  local: LocalDatabase; data: GlossaryData; adds: readonly Pour[];
  entries: ReadonlyMap<string, CatalogEntry>; known: readonly Material[];
  orbOf: (key: string) => ReactNode;
  selected: Material | null; last: ReadonlyMap<string, string>; planned: ReadonlyMap<string, PlannedPour>;
  bar: RefObject<AddBarHandle | null>; showAdd: RefObject<(() => void) | null>;
}) {
  const { local, data, selected, adds } = props;
  const [pinned, setPinned] = useState<string[]>(() => {
    const keys = pinsByOwner()[local.userId];
    return Array.isArray(keys) ? keys.filter(k => typeof k === "string") : [];
  });
  const [usage, setUsage] = useState(() => padUsage([]));
  useEffect(() => {
    const abort = new AbortController();
    local.powerSync.watch(PAD_SQL, [local.userId], {
      onResult: r => setUsage(padUsage(r.rows?._array ?? [])),
    }, { signal: abort.signal });
    return () => abort.abort();
  }, [local]);

  const recent = useMemo(() => [...data.catalog.dilutions.keys()].flatMap(key =>
    bottlesFor(data, key).flatMap(b => b.madeOn ? [{ key, date: b.madeOn }] : [])
  ), [data.catalog]);
  const extra = new Map([...props.known, ...adds.map(a => a.material)].map(m => [m.key, m]));
  const here = formulaBottles(adds, usage.bottles);
  const groups = padGroups({ pinned, adds, frequent: usage.frequent, recent });
  const isPinned = selected && pinned.includes(selected.key);
  function toggle(material: Material) {
    const next = isPinned ? pinned.filter(k => k !== material.key) : [material.key, ...pinned];
    setPinned(next);
    writeStored("benchPins", JSON.stringify({ ...pinsByOwner(), [local.userId]: next }));
  }
  function render(m: Material) {
    const { bottle, neat } = startingBottle(bottlesFor(data, m.key), props.planned.get(m.key)?.bottle, here.get(m.key), props.last.get(m.key));
    const entry = props.entries.get(m.key);
    const strength = (bottle ? percentCell(bottle.fraction) : neat ? "100" : defaultPour(m, entry).percent) + "%";
    const title = m.name + " · " + strength;
    const pick = () => chooseFromPad(m, bottle ?? undefined, () => flushSync(() => props.showAdd.current?.()), props.bar.current);
    return <button key={m.key} type="button" className="pad-key" title={title} aria-label={title} onClick={pick}>
      <span className="pad-orb" aria-hidden="true">{props.orbOf(m.key)}</span>
      <strong>{entry?.icon || initials(m.name)}</strong>
      <span className="pad-caption"><span>{m.name}</span><span>{strength}</span></span>
    </button>;
  }
  return <aside className="card material-pad">
    {selected ? <button className="link" type="button" onClick={() => toggle(selected)}>
      {isPinned ? t.unpin : t.pin} · {selected.name}
    </button> : <small>{t.hint}</small>}
    {groups.map(group => {
      const items = group.keys.flatMap(key => props.entries.get(key)?.material ?? extra.get(key) ?? []);
      return items.length ? <Group key={group.id} title={t[group.id]} items={items} render={render} /> : null;
    })}
  </aside>;
}
