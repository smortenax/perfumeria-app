import { useMemo, useState } from "react";
import type { Formula } from "../core/model/formula";
import type { GlossaryData } from "../db/useGlossary";
import { allergenLabel, toAllergens } from "../db/to-allergens";
import { percent } from "../format/numbers";
import { texts } from "../i18n/en";
import { downloadText } from "../lib/download";
import { Button } from "../Button";
import { Modal } from "../ui/Dialog";
import { qrMatrix } from "./qr";
import "./labels.css";

const t = texts.labels.allergens;

/** The QR of a text as an SVG: dark modules on white, with its quiet zone of four modules. */
export function qrSvg(text: string): string {
  const m = qrMatrix(text);
  const side = m.length + 8;
  const path = m.flatMap((row, r) => row.map((dark, c) => (dark ? `M${c + 4} ${r + 4}h1v1h-1z` : ""))).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><rect width="${side}" height="${side}" fill="white"/><path d="${path}" fill="black"/></svg>`;
}

/**
 * «Allergen label» of a finished perfume (the user, 2026-12-04: «cuando lo dé como perfume, le puedo
 * dar un botón que sea crear la etiqueta de alérgenos, y si se puede crear en etiqueta o si no se hace
 * en QR, o que como mínimo haya la información de texto»): the EU's fragrance allergens it declares
 * (src/db/to-allergens.ts), largest first, as text to copy and as a QR of that text.
 */
export function AllergenLabel({ formula, name, data, onClose }: { formula: Formula; name: string; data: GlossaryData; onClose: () => void }) {
  const label = useMemo(() => allergenLabel(formula, toAllergens(data.catalog, data.layer, data.allergens), data.allergens), [formula, data]);
  const [copied, setCopied] = useState<string | null>(null);
  const svg = useMemo(() => (label.text ? qrSvg(label.text) : null), [label.text]);
  const copy = () =>
    void navigator.clipboard.writeText(label.text).then(
      () => setCopied(t.copied),
      () => setCopied(t.notCopied),
    );
  const file = (name.trim() || "perfume").replace(/[^\p{L}\p{N}]+/gu, "-");

  return (
    <Modal title={t.title} error={null} onCancel={onClose} onAccept={onClose} acceptLabel={t.close}>
      <p className="help">{t.help}</p>
      {data.allergens.length === 0 ? (
        <p className="allergen-warn">{t.noList}</p>
      ) : (
        <>
          {label.finalAssumed && <p className="allergen-warn">{t.noFinal}</p>}
          {label.lines.length === 0 ? (
            <p>{t.none}</p>
          ) : (
            <>
              <textarea className="allergen-text" readOnly rows={3} value={label.text} aria-label={t.textLabel} />
              <div className="labels-bar">
                <Button onClick={copy}>{t.copy}</Button>
                {svg && <Button onClick={() => downloadText(`${file}-allergens-qr.svg`, svg, "svg")}>{t.downloadQr}</Button>}
                {copied && <span className="allergen-note">{copied}</span>}
              </div>
              {svg && <img className="allergen-qr" alt={t.qrAlt} src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} />}
              <table className="allergen-table">
                <thead>
                  <tr>
                    <th>{t.head.name}</th>
                    <th>{t.head.share}</th>
                    <th>{t.head.from}</th>
                  </tr>
                </thead>
                <tbody>
                  {label.lines.map((l) => (
                    <tr key={l.ref}>
                      <td>{l.name}</td>
                      <td>{l.sure ? percent(l.knownShare, 4) : t.upTo(percent(l.worstShare, 4))}</td>
                      <td>{l.from.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {label.lines.some((l) => !l.sure) && <p className="allergen-note">{t.estimated}</p>}
            </>
          )}
          {label.unknown.length > 0 && <p className="allergen-warn">{t.unknown(label.unknown)}</p>}
        </>
      )}
    </Modal>
  );
}

/** The bench's door to it: a button in the head of a formula marked as a finished perfume, and only there. */
export function AllergenLabelDoor({ formula, name, data }: { formula: Formula; name: string; data: GlossaryData }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="tool" aria-label={t.door} title={t.door} onClick={() => setOpen(true)}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 2.5l6 2.5v4c0 3.5-2.6 5.8-6 6.5-3.4-.7-6-3-6-6.5V5z" />
          <path d="M9 6v3.5M9 12h.01" />
        </svg>
      </button>
      {open && <AllergenLabel formula={formula} name={name} data={data} onClose={() => setOpen(false)} />}
    </>
  );
}
