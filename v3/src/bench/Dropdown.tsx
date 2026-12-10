import { useEffect, useRef, useState, type ReactNode } from "react";

/** One row of a bench menu: an action, a line between groups, or a quiet note. */
export type MenuItem =
  | { readonly label: string; readonly run: () => void; readonly disabled?: boolean; readonly danger?: boolean; readonly key?: string }
  | { readonly sep: true }
  | { readonly note: string };

/**
 * A button that opens a short menu under it (2026-12-10, V3-125: «tú le das a exportar y te salgan las 3 opciones»):
 * Export ▾, Mark ▾ and the ☰ of what is used seldom. Escape or a click outside closes it, and the focus goes back to its
 * button, so a dialog opened from it returns there (audit F-13).
 */
export function Dropdown(props: { label: ReactNode; title?: string; items: readonly MenuItem[]; className?: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), button.current?.focus());
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <span ref={box} className="options-wrap">
      <button ref={button} type="button" className={props.className ?? "tool word"} title={props.title} aria-label={props.title} aria-expanded={open} onClick={() => setOpen(!open)}>
        {props.label}
      </button>
      {open && (
        <div className={props.align === "left" ? "menu-pop options left" : "menu-pop options"}>
          {props.items.map((item, i) =>
            "sep" in item ? (
              <div key={i} className="menu-sep" />
            ) : "note" in item ? (
              <span key={i} className="menu-note">
                {item.note}
              </span>
            ) : (
              <button
                key={i}
                type="button"
                className={`menuitem${item.danger ? " danger" : ""}`}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  button.current?.focus();
                  item.run();
                }}
              >
                <span>{item.label}</span>
                {item.key && <span className="num key">{item.key}</span>}
              </button>
            ),
          )}
        </div>
      )}
    </span>
  );
}
