import { Ratio } from "../core/arith/ratio";
import type { Catalog, CatalogMaterial, Dilution, Family, Tier } from "../db/catalog";
import { isFactoryBottle } from "../db/factory";
import { PALETTE } from "../families/palette";
import { decimal, dayOf } from "../format/numbers";
import { texts } from "../i18n/en";
import tokens from "../theme/tokens.css?raw";
import pageCss from "./palette-page.css?raw";
import pageScript from "./palette-page.script.js?raw";
import { liveBottles, namesOf, type PaletteSelection } from "./palette-export";
import { familyStems, inherited, traitsOf } from "./traits";

/**
 * «Share palette» (the user, 2026-12-05: «un file en HTML que tenga un buscador y que te deje como
 * filtrar … para un compañero que quiere ver los materiales que tengo … una pequeña descripción y el
 * buscador»): the palette as one HTML file that opens anywhere, without the app or a network. Two
 * lines a material: its family's colour, its name, CAS, where it sits (top, heart, base), its hours on
 * a blotter, its impact and, if it came diluted, how; under it, what it smells of, in a few words. No IFRA, no
 * physical data. A search, the families to pick and an order, written in plain JavaScript in the page.
 */

export interface PaletteRow {
  readonly name: string;
  readonly cas: string | null;
  readonly family: Family | null;
  readonly tier: Tier | null;
  /** Hours on a blotter, pure (V3-42): a guide. */
  readonly hours: number | null;
  /** 1 to 10 (V3-97). */
  readonly impact: number | null;
  /** The facets, or else the first descriptor without its source; cut at a word. */
  readonly description: string;
  /**
   * How it came, only when it came diluted (the user, 2026-12-05: «para las botellas solo guarda las
   * diluciones de los materiales que tienen dilución de fábrica»): «1 % DPG». Your own dilutions, not.
   */
  readonly asItCame: string | null;
}

const MAX_DESCRIPTION = 140;

/** A text cut at a word, with «…», when it is longer than the line allows. */
export function shortText(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).replace(/\s+\S*$/, "").replace(/[,;:.\s]+$/, "")}…`;
}

/** «Perfumiarz: fresh, cooling» → «fresh, cooling»: a descriptor without the source it opens with. */
const withoutSource = (text: string) => text.replace(/^[^:]{1,60}:\s*/, "");

/** A bottle's strength: whole from 10 % up, two figures below (as the labels print it). */
function percentText(fraction: Ratio): string {
  const value = Number(decimal(fraction.mul(Ratio.of(100)), 6));
  return value >= 10 ? `${Math.round(value)} %` : `${Number(value.toPrecision(2))} %`;
}

/** A diluent by its short name: «DPG (dipropylene glycol)» → «DPG». */
const diluentName = (m: CatalogMaterial | undefined) => (m ? m.abbreviation?.trim() || m.name.replace(/\s*\(.*$/, "").trim() : "");

export function bottleText(catalog: Catalog, d: Dilution): string {
  const diluents = d.diluents.length > 0 ? d.diluents.map((x) => diluentName(catalog.materials.get(x.diluentId))).filter((x) => x).join(" + ") : (d.solvent?.trim() ?? "");
  return [percentText(d.fraction), diluents].filter((x) => x).join(" ");
}

export function paletteRows(catalog: Catalog, selection: PaletteSelection): PaletteRow[] {
  const names = namesOf(selection.kept);
  const stems = familyStems(PALETTE);
  return selection.kept.map((m) => {
    const traits = traitsOf(catalog, m, stems);
    const facets = inherited(catalog, m, "facets");
    const base = m.basedOnId ? catalog.materials.get(m.basedOnId) : undefined;
    const descriptor = (m.descriptors.length > 0 ? m.descriptors : (base?.descriptors ?? []))[0]?.text;
    const description = facets?.trim() ? facets : descriptor ? withoutSource(descriptor) : "";
    const factory = liveBottles(catalog, m.id)
      .filter((d) => !d.sourceDilutionId && isFactoryBottle(d) && d.fraction.lt(Ratio.ONE))
      .sort((a, b) => (b.madeOn ?? "").localeCompare(a.madeOn ?? ""))[0];
    return {
      name: names.get(m.id) ?? m.name,
      cas: inherited(catalog, m, "cas"),
      family: traits.family,
      tier: inherited(catalog, m, "tier"),
      hours: traits.hours,
      impact: traits.strength === null ? null : traits.strength + 1,
      description: shortText(description),
      asItCame: factory ? bottleText(catalog, factory) : null,
    };
  });
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const fill = (text: string, n: string | number) => text.replace("{n}", String(n));

/** Hours on a blotter as a person reads them: «8 h», «12 days», «> 2 weeks». */
export function hoursText(h: number | null): string {
  const t = texts.glossary.palettePage;
  if (h === null) return "";
  if (h < 1) return t.underAnHour;
  if (h < 48) return `${Math.round(h)} h`;
  if (h < 24 * 14) return fill(t.days, Math.round(h / 24));
  return t.overTwoWeeks;
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

interface FamilyEntry {
  readonly key: Family | null;
  readonly name: string;
  readonly colour: string | null;
}

const dot = (f: FamilyEntry) => `<span class="pp-dot"${f.colour ? ` style="--dot:${f.colour}"` : ""}></span>`;

function rowHtml(r: PaletteRow, f: FamilyEntry, order: number): string {
  const t = texts.glossary.palettePage;
  const tiers = texts.sheet.tiers as Record<string, string>;
  const on = r.impact === null ? 0 : Math.round(r.impact / 2);
  const impact = r.impact === null ? "" : `<span class="pp-impact" title="${escapeHtml(fill(t.impact, r.impact))}">${"●".repeat(on)}<i>${"●".repeat(5 - on)}</i></span>`;
  const text = fold([r.name, r.cas ?? "", r.description, r.asItCame ?? ""].join(" "));
  return `<div class="pp-row" data-family="${r.family ?? ""}" data-order="${order}" data-tier="${r.tier ?? ""}" data-hours="${r.hours ?? ""}" data-impact="${r.impact ?? ""}" data-name="${escapeHtml(r.name)}" data-text="${escapeHtml(text)}">${dot(f)}<div><span class="pp-name">${escapeHtml(r.name)}</span>${r.cas ? `<span class="pp-cas">${escapeHtml(r.cas)}</span>` : ""}</div><div class="pp-meta">${r.tier ? `<span class="pp-tier">${escapeHtml(tiers[r.tier] ?? r.tier)}</span> ` : ""}${hoursText(r.hours)} ${impact}${r.asItCame ? `<div class="pp-bottles">${escapeHtml(fill(t.asItCame, r.asItCame))}</div>` : ""}</div><div class="pp-desc">${r.description ? escapeHtml(r.description) : `<span class="pp-none">${escapeHtml(t.noDescription)}</span>`}</div></div>`;
}

/**
 * The whole page, one file: the app's tokens and the page's style, and the list already written in the
 * HTML, grouped by family. It reads without JavaScript (the user, 2026-12-05: «no me va el HTML en
 * iPhone»: the iPhone's Files and its preview do not run scripts, and the list used to be drawn by
 * one). Where scripts run, the search, the families and the order appear and only show, hide and
 * reorder those rows.
 */
export function paletteHtml(rows: readonly PaletteRow[], date: Date): string {
  const t = texts.glossary.palettePage;
  const tiers = texts.sheet.tiers as Record<string, string>;
  const day = dayOf(date);
  const known: FamilyEntry[] = [...PALETTE.values()].sort((a, b) => a.order - b.order).map((f) => ({ key: f.family, name: f.name, colour: f.light }));
  const families = [...known, { key: null, name: t.noFamily, colour: null }].filter((f) => rows.some((r) => r.family === f.key));
  const byName = (a: PaletteRow, b: PaletteRow) => a.name.localeCompare(b.name, "en");
  const body = families
    .map((f) => {
      const list = rows.filter((r) => r.family === f.key).sort(byName);
      return `<section class="pp-section" data-family="${f.key ?? ""}"><h2 class="pp-group">${dot(f)}${escapeHtml(f.name)} <small>${list.length}</small></h2>\n${list.map((r) => rowHtml(r, f, rows.indexOf(r))).join("\n")}</section>`;
    })
    .join("\n");
  const option = (value: string, label: string) => `<option value="${value}">${escapeHtml(label)}</option>`;
  const chips = families
    .map((f) => `<button type="button" class="pp-chip" aria-pressed="false" data-family="${f.key ?? ""}">${dot(f)}${escapeHtml(f.name)} <small>${rows.filter((r) => r.family === f.key).length}</small></button>`)
    .join("");
  const said = { showingAll: t.showingAll, showing: t.showing, nothing: t.nothing };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(t.title)} · ${day}</title>
<style>
${tokens}
${pageCss}
</style>
</head>
<body class="pp">
<header class="pp-head">
<h1>${escapeHtml(t.title)}</h1>
<p class="pp-sub">${escapeHtml(t.count(rows.length))} · ${day}<span id="pp-shown"></span></p>
<div class="pp-tools" id="pp-tools" hidden>
<div class="pp-bar">
<input type="search" id="pp-q" placeholder="${escapeHtml(t.search)}" aria-label="${escapeHtml(t.search)}">
<select id="pp-tier" aria-label="${escapeHtml(t.anyTier)}">${option("", t.anyTier)}${Object.entries(tiers).map(([k, v]) => option(k, v)).join("")}</select>
<select id="pp-sort" aria-label="${escapeHtml(t.byFamily)}">${option("family", t.byFamily)}${option("name", t.byName)}${option("hours", t.byHours)}${option("impact", t.byImpact)}</select>
</div>
<div class="pp-chips" id="pp-chips">${chips}</div>
</div>
</header>
<main class="pp-list" id="pp-list">
${body}
<div class="pp-flat" id="pp-flat" hidden></div>
<p class="pp-empty" id="pp-empty" hidden></p>
</main>
<script id="pp-said" type="application/json">${JSON.stringify(said).replace(/</g, "\\u003c")}</script>
<script>
${pageScript}
</script>
</body>
</html>
`;
}
