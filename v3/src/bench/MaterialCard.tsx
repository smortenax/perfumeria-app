import { Ratio } from "../core/arith/ratio";
import type { Composition } from "../core/compose";
import { formatMilligrams, formatPercent } from "../core/display";
import type { IfraData } from "../core/ifra";
import type { Material } from "../core/model/material";
import type { CatalogEntry } from "../lib/catalog/catalog";
import { texts } from "../i18n/bench";
import { useExplain } from "./Explain";
import { familyLook } from "../ui/family";
import { roomText } from "./composition-ifra";
import { amountText, initials, shareText } from "./format";
import { FamilyIcon } from "../ui/FamilyIcon";
import { ProvenanceButton } from "./Provenance";
import { carriedOf, usagePosition } from "./material-card";
import type { MaterialIfra, NearCeiling, Preview, UsageBand, Zone, ZoneBounds } from "./usage-bar";
import { boundsOf, NEAR_CEILING, zoneOf } from "./usage-bar";
import { limitUsed, rulerOf, type Drop, type Ruler } from "./ruler";
import { UsageRuler } from "./UsageRuler";
import { drawn, percent } from "../format/numbers";
import { Chip } from "../ui/Chip";

const t = texts.materialCard;
const rulerT = texts.ruler;
const search = texts.addBar;

/**
 * The material with its abbreviation in the colour of its family, as the search shows it (P48),
 * and its names, CAS and state against IFRA, with the search's own pills and texts (§4, P56).
 */
function Identity(props: { material: Material; entry: CatalogEntry | undefined; onOpenSheet?: (() => void) | undefined }) {
  const { material, entry } = props;
  // A material outside the glossary has no abbreviation: its initials, as in the history dock.
  const icon = entry ? { text: entry.icon, mark: entry.iconMark, type: entry.iconType } : { text: initials(material.name), mark: undefined, type: undefined };
  const look = familyLook(entry?.family);
  const chipTitle = entry && entry.code !== entry.icon ? `${entry.code} · ${look.title}` : look.title;
  // Under the user's name, the glossary's when it is another (P56); after it, the chemical name
  // that stays beside a trade name (P38), which is the first to be cut when the line is short.
  const glossaryName = entry && entry.material.name !== material.name ? entry.material.name : undefined;
  const names = [glossaryName ? search.inGlossary(glossaryName) : undefined, entry?.tradeName ? entry.chemicalName : undefined]
    .filter((name): name is string => name !== undefined)
    .join(" · ");
  const cas = entry?.cas ?? material.cas;
  const explain = useExplain(texts.explain.labels, [
    entry?.pureByConvention && `${t.pureByConvention}: ${t.pureByConventionHelp}`,
    entry?.state && `${search.state[entry.state]}: ${entry.ifraNote ?? search.stateHelp[entry.state]}`,
    entry?.unreviewed && `${search.unreviewed}: ${search.unreviewedHelp}`,
  ]);
  const tag = material.kind === "formula" ? t.kind.formula : material.kind === "provisional" ? t.kind.provisional : entry?.group === "diluent" ? t.kind.diluent : null;
  return (
    <div className="mc-identity">
      <FamilyIcon icon={icon} family={entry?.family} title={chipTitle} />
      <span className="mc-names">
        <span className="mc-name" title={material.name}>
          {material.name}
        </span>
        {names && (
          <span className="mc-sub" title={names}>
            {names}
          </span>
        )}
        <span className="mc-ids">
          {cas && <span className="num cas">{cas}</span>}
          {tag && <Chip tone="quiet">{tag}</Chip>}
          {entry?.pureByConvention && (
            <Chip tone="quiet" title={t.pureByConventionHelp}>
              {t.pureByConvention}
            </Chip>
          )}
          {entry?.state && (
            <span className={`state state-${entry.state}`} title={entry.ifraNote ?? search.stateHelp[entry.state]}>
              {search.state[entry.state]}
            </span>
          )}
          {entry?.unreviewed && (
            <Chip tone="amber" title={search.unreviewedHelp}>
              {search.unreviewed}
            </Chip>
          )}
          <ProvenanceButton provenance={entry?.provenance} />
          {explain.button}
        </span>
        {explain.panel}
        {/* Under the names, its own line: beside them it took the room the name needs (audit F-04). */}
        {props.onOpenSheet && (
          <button type="button" className="mc-sheet link" onClick={props.onOpenSheet}>
            {t.openSheet}
          </button>
        )}
      </span>
    </div>
  );
}

const ifraT = texts.composition;

type Tone = "neutral" | "amber" | "red";

/**
 * «Margen IFRA» (P57): what still fits of the material poured pure, in mg, counting what the other
 * materials already add to the same substances, in the base of the report (P58). Never a figure
 * when it cannot be checked (§1.2); amber when it could be optimistic; red with nothing left.
 */
function MarginBox(props: { ifra: MaterialIfra | null }) {
  const { ifra } = props;
  const ok = ifra?.status === "ok" ? ifra : null;
  const explain = useExplain(texts.explain.margin, [
    ifra?.status === "unknown" && t.uncheckedHelp,
    ok && t.marginHelp(ifraT.ifraBases[ok.base]),
    ok?.partial && t.partialCap,
  ]);
  if (!ifra) {
    return (
      <div className="mc-box" title={t.noData}>
        <span className="mc-box-label">{t.margin}</span>
        <span className="num mc-box-value">{t.noValue}</span>
        <span className="mc-box-note">{t.noData}</span>
      </div>
    );
  }
  if (ifra.status === "unknown") {
    return (
      <div className="mc-box filled tone-amber" title={t.uncheckedHelp}>
        <span className="mc-box-label">
          {t.margin} {explain.button}
        </span>
        <span className="mc-box-value small">{t.unchecked}</span>
        {explain.panel}
      </div>
    );
  }
  const none = ifra.marginUg !== null && ifra.marginUg.isZero();
  const tone: Tone = none ? "red" : ifra.partial ? "amber" : "neutral";
  const base = ifraT.ifraBases[ifra.base];
  const value =
    ifra.marginUg === null ? t.marginNoCeiling : none ? t.marginNone : t.marginRoom(`${ifra.partial ? "≤ " : ""}${roomText(ifra.marginUg)}`);
  return (
    <div className={`mc-box filled tone-${tone}`} title={[t.marginHelp(base), ifra.partial ? t.partialCap : null].filter(Boolean).join(". ")}>
      <span className="mc-box-label">
        {t.margin} {explain.button}
      </span>
      <span className="num mc-box-value small">{value}</span>
      <span className="mc-box-note">{base}</span>
      {explain.panel}
    </div>
  );
}

/** A place on the strip, 0 to 1: a share of zero is the left edge, since a log scale has no zero. */
const placeOf = (share: Ratio | null): number | null => (share === null ? null : share.isZero() ? 0 : usagePosition(share));

/** One stretch of the strip: where it starts and ends (0 to 1), and what it is. */
interface Segment {
  readonly zone: Zone | "nodata";
  readonly from: number;
  readonly to: number;
}

/**
 * The stretches of the strip (V3-133), from the left: a trace up to the usual minimum, the usual
 * use up to its maximum, a heavy accent up to the limit, and past the limit to the end. Without a
 * usual use, one hatched stretch up to the limit: «no data», never a zone made up (§1.2).
 */
export function segmentsOf(bounds: ZoneBounds): Segment[] {
  const limitAt = bounds.limit === null ? 1 : (placeOf(bounds.limit) ?? 0);
  const out: Segment[] = [];
  const push = (zone: Segment["zone"], from: number, to: number) => {
    const end = Math.min(to, limitAt);
    if (end > from) out.push({ zone, from, to: end });
  };
  if (bounds.max === null) {
    push("nodata", 0, 1);
  } else {
    const minAt = bounds.min === null ? 0 : (placeOf(bounds.min) ?? 0);
    const maxAt = placeOf(bounds.max) ?? 0;
    push("trace", 0, minAt);
    push("usual", minAt, maxAt);
    push("accent", maxAt, 1);
  }
  if (bounds.limit !== null && limitAt < 1) {
    out.push({ zone: "over", from: limitAt, to: 1 });
  }
  return out;
}

/**
 * «Uso habitual», by zones (V3-133), as one bar read from both sides (V3-142): over it, the mg of
 * the bottle in hand; under it, the share of the aromatic matter; and one upright line, what is being
 * typed. Above, in large, where that leaves the material and the zone. A heavy accent is not an error;
 * reaching the limit is. The limit is IFRA's with the rest of the formula, the manufacturers' caps
 * included; the use ceiling is said in the explanation, never as a limit (the user, 2026-12-18).
 */
function UsageBox(props: {
  band: UsageBand | undefined;
  bounds: ZoneBounds;
  ifra: MaterialIfra | null;
  /** Where the formula stands now, as a share of the aromatic matter; null when nothing aromatic. */
  holds: Ratio | null;
  /** The same, only when it carries something: a zero has no place on the strip. */
  holdsMark: Ratio | null;
  draft: Preview | null;
  /** The bar of the bottle in hand (V3-142); null for a solvent. */
  ruler: Ruler | null;
  /** How much of its limit the material takes, 1 at the limit; null without one. */
  used: Ratio | null;
  withPlan: boolean;
  substanceName: (key: string) => string;
}) {
  const { band, bounds, ifra, holds, draft, ruler } = props;
  const typing = draft !== null && draft.massUg > 0n;
  const shown = typing ? draft.share : holds;
  const zone = shown === null ? null : zoneOf(shown, bounds);
  const pct = (x: Ratio) => formatPercent(x, 3);
  const bandTitle = band?.max
    ? t.bandTitle(band.min ? pct(band.min) : null, pct(band.max), band.fuente, band.recommendation === true)
    : null;
  const basisNote = t.basisNote[bounds.basis];
  const limitText =
    !bounds.limitKnown
      ? t.limitUnknown
      : bounds.limit === null
        ? t.noLimit
        : t.limitAt(pct(bounds.limit), props.substanceName((draft?.limit.kind === "at" ? draft.limit.limitedBy : ifra?.status === "ok" ? ifra.aggregate?.limitedBy : "") ?? ""));
  // With a constituent near its ceiling, its own bar below says how near: one figure, not two.
  const used = typing && draft.near.length > 0 ? null : props.used;
  const facts = [
    props.withPlan && rulerT.withPlan,
    used && t.limitUsed(formatPercent(used, 0)),
    !bounds.limitKnown && t.limitUnknownShort,
    bounds.max === null && rulerT.noUsageHint,
    (band?.estimated && bounds.max !== null) && rulerT.estimated,
    draft && !ruler?.ticks.length && ruler && rulerT.nothingYet,
    ruler?.dilute && ruler.drop && rulerT.dilute(formatMilligrams(ruler.drop.ug), rulerT.points[ruler.dilute.point], percent(ruler.dilute.to, 4)),
  ].filter(Boolean);
  const headline = shown === null ? t.noValue : formatPercent(shown, shown.lt(Ratio.of(1, 100)) ? 3 : 2);
  const label = [t.usage, headline, zone ? t.zones[zone] : t.zoneNoData, bandTitle ?? t.noData, limitText].join(". ");
  const explain = useExplain(texts.explain.usage, [
    t.usageHelp,
    bandTitle ?? t.noData,
    basisNote,
    band?.ceiling && t.ceilingTitle(pct(band.ceiling.value), band.ceiling.fuente),
    limitText,
    ifra?.status === "ok" && ifra.partial && t.partialCap,
    ifra?.status === "unknown" && t.uncheckedHelp,
  ]);
  return (
    <div className="mc-box usage zoned" title={t.usageHelp}>
      <span className="mc-box-head">
        <span className="mc-box-label">
          {t.usage} {explain.button}
        </span>
        <span className="usage-now">
          <span className="num usage-share">{headline}</span>
          <span className={`usage-zone zone-${zone ?? "nodata"}`}>{zone ? t.zones[zone] : t.zoneNoData}</span>
          <span className="mc-box-note">{typing ? t.withPour : t.now}</span>
        </span>
      </span>
      {ruler && <UsageRuler ruler={ruler} bounds={bounds} holds={props.holdsMark} share={typing ? draft.share : props.holdsMark} typing={typing} label={label} />}
      <span className="usage-facts">
        {facts.map((fact) => (
          <span key={String(fact)} className={used && fact === t.limitUsed(formatPercent(used, 0)) && !used.lt(NEAR_CEILING) ? (used.lt(Ratio.ONE) ? "usage-near-limit" : "usage-past-limit") : undefined}>
            {fact}
          </span>
        ))}
        {basisNote && <span className="usage-basis">{basisNote}</span>}
      </span>
      {typing && draft.near.length > 0 && <NearList near={draft.near} />}
      {explain.panel}
    </div>
  );
}

/**
 * The constituents the pour moves to 95 % of their ceiling or past it (V3-133): one small bar
 * each, from 0 to its ceiling. It informs, it does not stop anything: a formula half made is often
 * out of balance until the rest is poured.
 */
function NearList(props: { near: readonly NearCeiling[] }) {
  return (
    <ul className="usage-near" aria-label={t.nearTitle}>
      {props.near.map((n) => {
        const over = n.used === null || !n.used.lt(Ratio.ONE);
        const width = n.used === null ? 100 : Math.min(100, drawn(n.used, 4) * 100);
        const figure = n.used === null ? t.prohibited : t.nearUsed(formatPercent(n.used, 1));
        const of = n.kind === "supplier" ? t.ofSupplier : n.kind === "group" ? t.ofGroup : t.ofIfra;
        return (
          <li key={n.key} className={over ? "over" : "near"} title={[n.before !== null && n.used !== null ? t.nearFrom(formatPercent(n.before, 0)) : null, n.worstCase ? t.atWorst : null].filter(Boolean).join(". ")}>
            <span className="near-name">{n.name}</span>
            <span className="near-bar">
              <span style={{ width: `${width}%` }} />
            </span>
            <span className="num near-figure">
              {figure} {n.used !== null && of}
              {n.worstCase ? ` · ${t.atWorstShort}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** What the pour being typed would break, worded (P57): empty when nothing. */
export function draftWarnings(draft: Preview): string[] {
  const names = (list: Preview["breaks"]) => list.map((b) => b.name).join(", ");
  return [
    ...(draft.breaks.length > 0 ? [t.draftBreaks(names(draft.breaks))] : []),
    ...(draft.worsens.length > 0 ? [t.draftWorsens(names(draft.worsens))] : []),
  ];
}

/**
 * The card of the material chosen in the add bar (P57), under it and as wide: who it is, what the
 * formula carries of it, and, as marked holes until their data comes, its IFRA margin and its
 * usual use (E5, E6). It keeps the material after it is added, to see what it changed.
 */
export function MaterialCard(props: {
  material: Material | null;
  entry?: CatalogEntry | undefined;
  composition: Composition | null;
  /** The IFRA of the material in the formula as it stands (P57); null while it could not be worked out. */
  ifra?: MaterialIfra | null;
  /** The band of the recommended use, when the data brings it (E6, P59). */
  band?: UsageBand | undefined;
  /** What adding the pour being typed would do (P57); null when nothing is being typed. */
  draft?: Preview | null;
  /** What a share of the finished product is of the aromatic matter (`productPerAromatic`, V3-133). */
  productFactor?: Ratio | null;
  /** The drop of the bottle in hand (`dropOf`, V3-142): no less than that is proposed. */
  drop?: Drop | null;
  /** IFRA data, for the names of the substances. */
  data: IfraData;
  /** Opens its sheet in Materials (the launcher, 2026-10-15); without it, no link. */
  onOpenSheet?: (() => void) | undefined;
  /**
   * Under the material field of the add bar (V3-73), where the field already says who it is: no
   * identity, only what the formula carries, the margin and the usual use, live while typing.
   */
  inline?: boolean;
  /** `composition`, `ifra` and `draft` count the rest of the plan as poured (V3-144); `bottle` is what is there now. */
  withPlan?: boolean;
  bottle?: { readonly composition: Composition | null; readonly ifra: MaterialIfra | null };
}) {
  const { material } = props;
  const frame = props.inline ? "material-card insight" : "card material-card";
  if (!material) {
    return (
      <div className={`${frame} idle`}>
        <span className="muted small">{t.choose}</span>
      </div>
    );
  }
  const now = props.bottle ?? { composition: props.composition, ifra: props.ifra ?? null };
  const carried = carriedOf(now.composition, material);
  // Nothing carried is a known zero, said plainly: «0 mg», «0 %», not «0 ppm» of the trace format.
  const mass = carried.pureUg.isZero() ? formatMilligrams(Ratio.ZERO) : amountText(carried.pureUg);
  const share = carried.countedUg.isZero()
    ? { text: formatPercent(Ratio.ZERO, 0), exact: formatPercent(Ratio.ZERO, 0) }
    : shareText(carried.countedUg, carried.baseUg);
  // Where the formula stands on the strip: of the aromatic matter only, which is the strip's base.
  const onBar = carriedOf(props.composition, material);
  const holds = onBar.base === "aromatic" && !onBar.baseUg.isZero() ? onBar.countedUg.div(onBar.baseUg) : null;
  const holdsMark = holds?.sign() ? holds : null; // nothing carried has no place on a log strip
  const { draft } = props;
  // The frontiers of the zones (V3-133), and the bar that measures them in mg of the bottle in hand (V3-142).
  const bounds = boundsOf(props.band, props.ifra ?? null, props.productFactor ?? null, draft?.limit);
  const ruler = rulerOf({ material, composition: props.composition, band: props.band, bounds, draft: draft ?? null, drop: props.drop ?? null });
  const used = limitUsed(props.composition, material, props.ifra ?? null, draft ?? null);
  const substanceName = (key: string) => props.data.substances.get(key)?.name ?? key;
  return (
    <div className={frame} aria-live="polite">
      {props.inline ? (
        <span className="insight-who">
          <span className="insight-name">{material.name}</span>
          {props.onOpenSheet && (
            <button type="button" className="mc-sheet link" onClick={props.onOpenSheet}>
              {t.openSheet}
            </button>
          )}
        </span>
      ) : (
        <Identity material={material} entry={props.entry} onOpenSheet={props.onOpenSheet} />
      )}
      <div className="mc-carried">
        <span className="label">{t.inFormula}</span>
        <span className="num mc-mass" title={texts.composition.amountHelp}>
          {mass}
        </span>
        <span className="mc-share" title={share.exact}>
          {carried.base === "aromatic" ? t.ofAromatic(share.text) : t.ofBottle(share.text)}
        </span>
      </div>
      <MarginBox ifra={now.ifra} />
      <UsageBox band={props.band} bounds={bounds} ifra={props.ifra ?? null} holds={holds} holdsMark={holdsMark} draft={draft ?? null} ruler={ruler} used={used} withPlan={props.withPlan === true} substanceName={substanceName} />
    </div>
  );
}
