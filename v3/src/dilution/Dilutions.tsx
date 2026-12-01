import { useEffect, useMemo, useRef, useState } from "react";
import type { Dilution } from "../db/catalog";
import { archiveBottle } from "../db/dilutions";
import type { LocalDatabase } from "../db/local/database";
import { percent, today } from "../format/numbers";
import type { GlossaryData } from "../db/useGlossary";
import { texts } from "../i18n/en";
import { FailureNote } from "../FailureNote";
import { Toast } from "../Toast";
import { coloursOf } from "../families/palette";
import { orbLookOf, orbScalesOf, seedOf } from "../ui/orb/fromCatalog";
import { MaterialOrb } from "../ui/orb/MaterialOrb";
import { DilutionPopup } from "./DilutionPopup";
import { BottleEditor } from "./BottleEditor";
import { cardsOf, countOf, nominalPercent, shortName } from "./grid";
import { isFactoryBottle } from "../db/factory";
import { AddWeigh, rowFor } from "./AddWeigh";
import type { WeighRow } from "./weigh";
import "./dilutions.css";
import { EmptyState } from "../EmptyState";
import { Button } from "../Button";
import { Labels, markPrinted, usePrinter, WeighPrinterBar } from "../labels/Labels";
import { readStoredJson, removeStored, writeStored } from "../storage";
import { massText } from "../format/mass";
import { useMassUnit } from "../ui/MassInput";

const t = texts.dilutions;

/** How a bottle reads: «10 % in DPG» (its strength as you know it; the exact figure, in its editor), a name before it when it has one, or with several diluents «… in ethanol 30 % and DPG». */
export function bottleText(data: GlossaryData, d: Dilution): string {
  const name = (id: string) => shortName(data.catalog.materials.get(id));
  const exact = nominalPercent(d.fraction, d.label);
  const diluents =
    d.diluents.length === 0
      ? d.solvent
        ? t.inWords(d.solvent)
        : ""
      : `in ${d.diluents.map((x, i) => (d.diluents.length > 1 && i < d.diluents.length - 1 ? `${name(x.diluentId)} ${percent(x.fraction, 2)}` : name(x.diluentId))).join(" and ")}`;
  // A label that is only its percentage («at 10 %») says less than the exact figure: not repeated (audit F-04).
  const label = d.label && !/^(at |al )?[\d.,]+\s*%$/i.test(d.label.trim()) ? d.label : "";
  return [label, `${exact}${diluents ? ` ${diluents}` : ""}`].filter((x) => x).join(" · ");
}

/**
 * «Diluciones» (V3-65, V3-67): every bottle of yours, and each one's sheet, where it is made with the
 * calculator and what you weighed. A bottle belongs to its material; this is where they all are.
 */
export function Dilutions({
  data,
  local,
  bottleId,
  newFor,
  onOpen,
  onBack,
}: {
  data: GlossaryData;
  local: LocalDatabase;
  /** One bottle open, from the address. */
  bottleId: string | null;
  /** A new bottle, of this material if one is given («» for none yet). */
  newFor: string | null;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const all = useMemo(
    () => [...data.catalog.dilutions.entries()].flatMap(([materialId, list]) => list.map((d) => ({ materialId, d }))),
    [data],
  );
  const found = bottleId ? all.find((x) => x.d.id === bottleId) : undefined;
  // Archiving says so, with Undo (vault pass 2026-10-24, F-03); it stays until closed or undone.
  const [archived, setArchived] = useState<{ id: string; text: string } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const onArchived = (d: Dilution) =>
    setArchived({ id: d.id, text: t.archivedToast(`${data.catalog.materials.get(all.find((x) => x.d.id === d.id)?.materialId ?? "")?.name ?? "—"} (${bottleText(data, d)})`) });
  const unarchive = () => {
    if (!archived) return;
    setArchived(null);
    void archiveBottle(local.db, local.userId, archived.id, false).catch((e: unknown) => setFailure(t.failed(String(e))));
  };
  // «Bottles | Add & weigh» (V3-96): one screen, no pop-up. The rows being weighed stay while you look at
  // the bottles, and in this browser until saved or cleared (an unsent draft).
  const [mode, setMode] = useState<"bottles" | "weigh" | "labels">(newFor !== null ? "weigh" : "bottles");
  const [rows, setRowsState] = useState<readonly WeighRow[]>(readDraft);
  const setRows = (change: (rows: readonly WeighRow[]) => readonly WeighRow[]) =>
    setRowsState((list) => {
      const next = change(list);
      writeDraft(next);
      return next;
    });
  const [madeOn, setMadeOn] = useState(() => today());
  const [saved, setSaved] = useState<string | null>(null);
  // A batch just saved with its print text: its labels can be printed straight away (the user, 2026-11-24).
  const [savedJob, setSavedJob] = useState(false);
  // One label printer for weighing and «Labels» (labels/Labels.tsx): connected once, it stays connected.
  const printer = usePrinter();
  // «New dilution» from elsewhere (the address #diluciones/nueva/<material>): a row for it, in «Add & weigh».
  useEffect(() => {
    if (newFor === null) return;
    setMode("weigh");
    if (newFor && data.catalog.materials.has(newFor)) setRows((list) => (list.some((r) => r.materialId === newFor && !r.weighed && !r.target) ? list : [...list, rowFor(data, newFor)]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newFor]);

  if (bottleId) {
    return (
      <div className="dilutions-page">
        {found ? (
          <BottleEditor key={bottleId} data={data} local={local} materialId={found.materialId} bottle={found.d} onDone={() => onBack()} onCancel={onBack} onArchived={onArchived} />
        ) : (
          <p>{texts.glossary.missing}</p>
        )}
        <Toast message={archived?.text ?? null} onUndo={unarchive} onClose={() => setArchived(null)} />
        <FailureNote message={failure} onClose={() => setFailure(null)} floating />
      </div>
    );
  }
  return (
    <div className="dilutions-page">
      <section className="dilutions">
        <div className="title-bar">
          <h2 className="page-title">{t.title}</h2>
          <span className="mode-switch" role="group" aria-label={t.modesLabel}>
            {(["bottles", "weigh", "labels"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
                {t.modes[m]}
              </button>
            ))}
          </span>
        </div>
        {mode === "bottles" ? (
          <BottleList
            data={data}
            local={local}
            all={all}
            selected={bottleId}
            onOpen={onOpen}
            onAnother={(materialId, d) => {
              setRows((list) => [...list, rowFor(data, materialId, d)]);
              setMode("weigh");
            }}
            onArchived={onArchived}
            onFailure={(message) => setFailure(message)}
          />
        ) : mode === "labels" ? (
          <Labels data={data} all={all} printer={printer} />
        ) : (
          <>
            <WeighPrinterBar p={printer} />
            <AddWeigh
              data={data}
              local={local}
              rows={rows}
              setRows={setRows}
              madeOn={madeOn}
              setMadeOn={setMadeOn}
              onSaved={(n, job) => (setSaved(t.savedToast(n)), setSavedJob(job))}
              onPrint={async (line) => (await printer.print([line])) === 1}
              onPrinted={(ids) => void markPrinted(ids)}
            />
          </>
        )}
      </section>
      <Toast
        message={archived?.text ?? saved}
        onUndo={archived ? unarchive : undefined}
        action={
          !archived && saved && savedJob
            ? {
                label: t.printBatch,
                run: () => {
                  setMode("labels");
                  setSaved(null);
                },
              }
            : undefined
        }
        onClose={() => (setArchived(null), setSaved(null))}
      />
      <FailureNote message={failure} onClose={() => setFailure(null)} floating />
    </div>
  );
}

function readDraft(): readonly WeighRow[] {
  const list = readStoredJson("dilutionDraft");
  return Array.isArray(list) ? (list as WeighRow[]).filter((r) => r && typeof r.key === "string" && typeof r.materialId === "string" && Array.isArray(r.diluents)) : [];
}
function writeDraft(rows: readonly WeighRow[]) {
  // Without storage the rows live as long as the screen.
  if (rows.length === 0) removeStored("dilutionDraft");
  else writeStored("dilutionDraft", JSON.stringify(rows));
}

function BottleList({
  data,
  local,
  all,
  selected,
  onOpen,
  onAnother,
  onArchived,
  onFailure,
}: {
  data: GlossaryData;
  local: LocalDatabase;
  all: { materialId: string; d: Dilution }[];
  selected: string | null;
  onOpen: (id: string) => void;
  /** «Make another like this»: a new bottle of the material, the same diluents and %. */
  onAnother: (materialId: string, bottle: Dilution) => void;
  onArchived: (bottle: Dilution) => void;
  onFailure: (message: string) => void;
}) {
  const scales = useMemo(() => orbScalesOf(data.catalog), [data]);
  const [query, setQuery] = useState("");
  const [archived, setArchived] = useState(false);
  const cards = cardsOf(all, { archived, query, nameOf: (id) => data.catalog.materials.get(id)?.name ?? "—", wordsOf: (d) => searchWords(data, d) });
  const count = countOf(cards);
  return (
    <>
      {/* The search as a low grey bar, like the glossary's (V3-96, BL-001): the label as its accessible name. */}
      <div className="dil-search">
        <label className="dil-search-field">
          <span className="sr-only">{t.search}</span>
          <svg className="dil-search-icon" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input type="search" value={query} placeholder={t.searchHint} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="dil-search-archived">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
          {t.showArchived}
        </label>
        <span className="dil-search-count" role="status">
          {t.count(count.bottles, count.materials)}
        </span>
      </div>
      {all.length === 0 && <EmptyState title={t.empty} text={t.emptyText} />}
      {cards.length > 0 && (
        <BottleTable data={data} local={local} cards={cards} scales={scales} selected={selected} onOpen={onOpen} onAnother={onAnother} onArchived={onArchived} onFailure={onFailure} />
      )}
      {all.length > 0 && cards.length === 0 && <p className="hint">{t.noMatch(query)}</p>}
    </>
  );
}

const madeText = (day: string | null): string => {
  if (!day) return "—";
  const d = new Date(`${day}T12:00:00`);
  if (Number.isNaN(d.getTime())) return day;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("en-GB", sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
};


/**
 * «Bottles» as a table (V3-96, BL-002): one row per bottle, grouped by material (its orb and name only
 * on the first). At 640 px of container or less, Material, Strength and Diluent; the row opens below
 * with the rest and what can be done with it (P-LAYOUT-02: less room hides detail, never removes it).
 */
function BottleTable({
  data,
  local,
  cards,
  scales,
  selected,
  onOpen,
  onAnother,
  onArchived,
  onFailure,
}: {
  data: GlossaryData;
  local: LocalDatabase;
  cards: ReturnType<typeof cardsOf>;
  scales: ReturnType<typeof orbScalesOf>;
  selected: string | null;
  onOpen: (id: string) => void;
  onAnother: (materialId: string, bottle: Dilution) => void;
  onArchived: (bottle: Dilution) => void;
  onFailure: (message: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(selected);
  // The weights in the app's unit, as «Add & weigh» writes them (ui/MassInput.tsx).
  const [unit] = useMassUnit();
  const short = (id: string) => shortName(data.catalog.materials.get(id));
  const full = (id: string) => data.catalog.materials.get(id)?.name ?? "—";
  const diluentsText = (d: Dilution) => (d.diluents.length > 0 ? d.diluents.map((x) => short(x.diluentId)).join(" + ") : (d.solvent ?? null));
  const diluentsTitle = (d: Dilution) => (d.diluents.length > 0 ? d.diluents.map((x) => full(x.diluentId)).join(" + ") : (d.solvent ?? undefined));
  const archive = (d: Dilution) =>
    void archiveBottle(local.db, local.userId, d.id, !d.archivedAt).then(
      () => {
        if (!d.archivedAt) onArchived(d);
        setOpen(null);
      },
      (e: unknown) => onFailure(t.failed(String(e))),
    );
  return (
    <div className="bottle-table-wrap">
      <table className="bottle-table">
        <thead>
          <tr>
            <th scope="col">{t.table.material}</th>
            <th scope="col">{t.table.strength}</th>
            <th scope="col">{t.table.diluent}</th>
            <th scope="col" className="num wide">
              {t.table.exact}
            </th>
            <th scope="col" className="num wide">
              {t.table.materialWeighedIn(unit)}
            </th>
            <th scope="col" className="made">
              {t.table.made}
            </th>
            <th scope="col" className="wide">
              <span className="sr-only">{t.table.tags}</span>
            </th>
            <th scope="col">
              <span className="sr-only">{t.table.archiveColumn}</span>
            </th>
            <th scope="col">
              <span className="sr-only">{t.table.details}</span>
            </th>
          </tr>
        </thead>
        {cards.map(({ materialId, name, bottles }) => {
          const material = data.catalog.materials.get(materialId);
          const colours = material ? coloursOf(data.catalog, material) : null;
          return (
            <tbody key={materialId} className="bottle-group">
              {bottles.map((d, i) => {
                const expanded = open === d.id;
                const strength = nominalPercent(d.fraction, d.label);
                const diluents = diluentsText(d);
                const tags: string[] = [isFactoryBottle(d) ? t.table.factory : d.materialMassUg === null ? t.table.noWeights : null, d.archivedAt ? t.archived : null].filter((x) => x !== null);
                const toggle = () => setOpen(expanded ? null : d.id);
                return [
                  <tr key={d.id} className={`bottle-row-t${i === 0 ? " first" : ""}${d.archivedAt ? " archived" : ""}`} aria-current={d.id === selected ? "true" : undefined} onClick={toggle}>
                    <td className="mat">
                      {i === 0 ? (
                        <span className="mat-in">
                          {material && <MaterialOrb look={orbLookOf(data.catalog, material, scales)} size={24} seed={seedOf(material.id)} expectColor={colours?.light} />}
                          <span className="bottle-name">{name}</span>
                        </span>
                      ) : (
                        <span className="sr-only">{name}</span>
                      )}
                    </td>
                    <td className="num strength" title={t.chip(percent(d.fraction, 4), diluentsTitle(d) ?? "—")}>
                      {strength}
                    </td>
                    <td title={diluentsTitle(d)}>{diluents ?? <span className="muted">—</span>}</td>
                    <td className="num wide">{percent(d.fraction, 2)}</td>
                    <td className="num wide">{d.materialMassUg !== null ? massText(d.materialMassUg, unit) : <span className="muted">—</span>}</td>
                    {/* Always shown, even narrow: two bottles of the same % are told apart by their date (bandeja del 18-nov). */}
                    <td className="made muted">{madeText(d.madeOn)}</td>
                    <td className="wide">
                      {tags.map((x) => (
                        <span key={x} className="tag">
                          {x}
                        </span>
                      ))}
                    </td>
                    {/* A finished bottle goes to the archive from its row, with Undo (bandeja del 18-nov: «poder archivar o borrar un bote»). */}
                    <td className="chev">
                      {!d.archivedAt && (
                        <button
                          type="button"
                          className="row-toggle row-archive"
                          aria-label={t.table.archiveRow(name, strength, madeText(d.madeOn))}
                          title={t.table.archiveRow(name, strength, madeText(d.madeOn))}
                          onClick={(e) => {
                            e.stopPropagation();
                            archive(d);
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
                            <rect x="2" y="3" width="12" height="3" rx="0.5" />
                            <path d="M3 6v7h10V6M6.5 8.5h3" strokeLinecap="round" />
                          </svg>
                        </button>
                      )}
                    </td>
                    <td className="chev">
                      <button
                        type="button"
                        className="row-toggle"
                        aria-expanded={expanded}
                        aria-label={t.table.toggle(name, strength, diluents ?? "—")}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle();
                        }}
                      >
                        <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
                      </button>
                    </td>
                  </tr>,
                  expanded && (
                    <tr key={`${d.id}:detail`} className="bottle-detail-row">
                      <td colSpan={9}>
                        <dl className="bottle-facts">
                          <div>
                            <dt>{t.table.exact}</dt>
                            <dd className="num">{percent(d.fraction, 4)}</dd>
                          </div>
                          <div>
                            <dt>{t.table.materialWeighed}</dt>
                            <dd className="num">{d.materialMassUg !== null ? `${massText(d.materialMassUg, unit)} ${unit}` : t.table.notRecorded}</dd>
                          </div>
                          {d.diluents.map((x) => (
                            <div key={x.id}>
                              <dt>{t.table.diluentWeighed(short(x.diluentId))}</dt>
                              <dd className="num">{x.massUg !== null ? `${massText(x.massUg, unit)} ${unit}` : t.table.notRecorded}</dd>
                            </div>
                          ))}
                          <div>
                            <dt>{t.table.made}</dt>
                            <dd>{madeText(d.madeOn)}</dd>
                          </div>
                          {tags.length > 0 && (
                            <div>
                              <dt>{t.table.tags}</dt>
                              <dd>{tags.join(" · ")}</dd>
                            </div>
                          )}
                          {d.description && (
                            <div className="wide-fact">
                              <dt>{t.note}</dt>
                              <dd>{d.description}</dd>
                            </div>
                          )}
                        </dl>
                        <div className="row-actions">
                          <Button variant="secondary" onClick={() => onOpen(d.id)}>
                            {t.table.correct}
                          </Button>
                          <Button variant="secondary" onClick={() => onAnother(materialId, d)}>
                            {t.table.another}
                          </Button>
                          <Button variant="secondary" onClick={() => archive(d)}>
                            {d.archivedAt ? t.unarchive : t.archive}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

/** What a bottle is found by besides its material (V3-96, BL-001): its diluents, short and whole, and its %. */
export function searchWords(data: GlossaryData, d: Dilution): string {
  const diluents = d.diluents.flatMap((x) => {
    const m = data.catalog.materials.get(x.diluentId);
    return [shortName(m), m?.name ?? ""];
  });
  return [...diluents, d.solvent ?? "", nominalPercent(d.fraction, d.label), percent(d.fraction, 2)].join(" ");
}

/** A chip of the grid: «10 % in DPG», «40 % in DPG + Ethanol» (no chip for pure, V3-79): its strength as you know it, the diluents by their short name. */
export function chipText(data: GlossaryData, d: Dilution): string {
  const name = (id: string) => shortName(data.catalog.materials.get(id));
  const diluents = d.diluents.length > 0 ? d.diluents.map((x) => name(x.diluentId)).join(" + ") : d.solvent;
  const pct = nominalPercent(d.fraction, d.label);
  return diluents ? t.chip(pct, diluents) : pct;
}

/** What a chip says on hover: the exact figure and the diluents' full names. */
export function chipTitle(data: GlossaryData, d: Dilution): string {
  const name = (id: string) => data.catalog.materials.get(id)?.name ?? "—";
  const diluents = d.diluents.length > 0 ? d.diluents.map((x) => name(x.diluentId)).join(" + ") : d.solvent;
  return [t.chip(percent(d.fraction, 4), diluents ?? "—"), d.label, d.madeOn].filter(Boolean).join(" · ");
}


/** A material's bottles, on its sheet: links only (V3-67, as V3-64 for the tastings); a new one in a pop-up (V3-79). */
export function MaterialDilutions({ data, local, materialId, onOpen }: { data: GlossaryData; local: LocalDatabase; materialId: string; onOpen: (id: string) => void }) {
  const [adding, setAdding] = useState(false);
  const newButton = useRef<HTMLButtonElement>(null);
  const close = () => {
    setAdding(false);
    newButton.current?.focus();
  };
  const list = [...(data.catalog.dilutions.get(materialId) ?? [])].sort((a, b) => (a.archivedAt ? 1 : 0) - (b.archivedAt ? 1 : 0) || (b.madeOn ?? "").localeCompare(a.madeOn ?? ""));
  return (
    <section className="sheet-section material-dilutions">
      <h3>{t.sheetTitle}</h3>
      {list.length === 0 && <p className="unknown">{t.sheetNone}</p>}
      {list.length > 0 && (
        <ul>
          {list.map((d) => (
            <li key={d.id}>
              <button type="button" className="link" onClick={() => onOpen(d.id)}>
                {bottleText(data, d)}
              </button>
              {d.archivedAt && <span className="hint"> · {t.archived}</span>}
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" ref={newButton} onClick={() => setAdding(true)}>
        {t.newBottle}
      </Button>
      {adding && <DilutionPopup data={data} local={local} materialId={materialId} onDone={close} onClose={close} />}
    </section>
  );
}
