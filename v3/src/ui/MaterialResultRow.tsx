import { texts } from "../i18n/bench";
import { formLabel } from "../lib/catalog/plants";
import type { MaterialResult } from "../lib/catalog/results";
import { Chip } from "./Chip";
import { familyLook } from "./family";
import { FamilyIcon } from "./FamilyIcon";
import { IconText } from "./Icon";

const t = texts.addBar;

/**
 * One row of a search of a material, as the bench's add bar draws it (2026-12-03): every search of a
 * material shows its rows so (the user: «la misma lista y el mismo formato»). Its icon in its family's
 * colour, its name with the maker's tick and trade code, the chemical, shop and glossary names it was
 * found by, Maese Lab's mark, its CAS, and the chips of its forms or makers. IFRA's state and standard,
 * only where `ifra` (the formula's bar); the dilutions leave them out. Drawn inside an option of a
 * listbox under `.bench-root` (ui/Dialog.tsx), whose styles it reads (bench/bench.css).
 */
export function MaterialResultRow(props: {
  result: MaterialResult;
  /** The row's plant or maker, with the option it is on (P54, P62). */
  plant?: MaterialResult["plant"] | undefined;
  active: boolean;
  onMark: (at: number) => void;
  onChoose: (r: MaterialResult) => void;
  ifra?: boolean;
}) {
  const { result: r, plant } = props;
  return (
    <>
          {r.icon &&
            (() => {
              // The icon carries the family's colour, and says it on hover (P48).
              const look = familyLook(r.family);
              const title = r.code && r.code !== r.icon ? `${r.code} · ${look.title}` : look.title;
              return <FamilyIcon icon={{ text: r.icon, mark: r.iconMark, type: r.iconType }} family={r.family} title={title} />;
            })()}
          <span className="result-name">
            <span className="primary">
              {plant ? plant.name : r.material.name}
              {r.kind === "material" && r.documented !== undefined && (
                <span className="documented" title={t.documented(r.documented)}>
                  ✓
                </span>
              )}
              {r.tradeCode && (
                <span className="trade-code">
                  <IconText text={r.tradeCode} mark={r.iconMark} />
                </span>
              )}
            </span>
            {r.chemicalName && <span className="chemical">{r.chemicalName}</span>}
            {r.glossaryName && <span className="chemical">{t.inGlossary(r.glossaryName)}</span>}
            {r.shopName && <span className="chemical">{t.inShop(r.shopName)}</span>}
            {props.ifra && r.standardName && (
              <span className="standard">
                {r.standardName} · {t.standard}
              </span>
            )}
          </span>
          {r.tag && <Chip tone="quiet">{r.tag}</Chip>}
          {r.kind === "material" && r.maese && (
            <Chip tone="quiet" className="maese-pill" title={t.maeseHelp}>
              {t.maese}
            </Chip>
          )}
          {props.ifra && r.state && (
            <span className={`state state-${r.state}`} title={t.stateHelp[r.state]}>
              {t.state[r.state]}
            </span>
          )}
          {r.cas && <span className="num cas">{r.cas}</span>}
          {plant && <PlantChips plant={plant} on={r} active={props.active} onMark={props.onMark} onChoose={props.onChoose} />}
    </>
  );
}

/**
 * The chips of a plant's row (P54): one per form, in order, and under the row, while it is the active
 * one, the variants of the form it is on. A form with one option is chosen with a click; one with
 * variants is marked first, and its variant (or the form again) is chosen. A form with no IFRA data
 * has a dashed border (§1.2).
 */
function PlantChips(props: {
  plant: NonNullable<MaterialResult["plant"]>;
  on: MaterialResult;
  active: boolean;
  onMark: (at: number) => void;
  onChoose: (r: MaterialResult) => void;
}) {
  const { plant, on } = props;
  const form = on.form;
  const forms = [...new Set(plant.options.map((o) => o.form ?? ""))];
  const variants = plant.options.map((o, at) => ({ o, at })).filter(({ o }) => o.form === form);
  const press = (e: { preventDefault(): void; stopPropagation(): void }, act: () => void) => {
    e.preventDefault();
    e.stopPropagation();
    act();
  };
  return (
    <>
      {forms.length > 1 && (
      <span className="plant-forms">
        {forms.map((f) => {
          const at = plant.options.findIndex((o) => (o.form ?? "") === f);
          const first = plant.options[at];
          const several = plant.options.filter((o) => (o.form ?? "") === f).length > 1;
          return (
            <button
              key={f}
              type="button"
              tabIndex={-1}
              className={["form-chip", f === form ? "on" : "", first.state === "sin-dato" ? "nodata" : ""].join(" ").trim()}
              title={`${first.code ?? ""} · ${first.material.name}`}
              onMouseDown={(e) => press(e, () => (several && f !== form ? props.onMark(at) : props.onChoose(f === form ? on : first)))}
            >
              {formLabel(f)}
            </button>
          );
        })}
      </span>
      )}
      {props.active && variants.length > 1 && (
        <span className="plant-variants">
          {variants.map(({ o, at }) => (
            <button
              key={o.material.key}
              type="button"
              tabIndex={-1}
              className={["form-chip", o.material.key === on.material.key ? "on" : "", o.state === "sin-dato" ? "nodata" : ""].join(" ").trim()}
              title={`${o.code ?? ""} · ${o.material.name}`}
              onMouseEnter={() => props.onMark(at)}
              onMouseDown={(e) => press(e, () => props.onChoose(o))}
            >
              {o.variant || t.plainVariant}
            </button>
          ))}
        </span>
      )}
    </>
  );
}

