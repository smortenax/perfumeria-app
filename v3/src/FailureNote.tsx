import type { ReactNode } from "react";
import { texts } from "./i18n/en";

/**
 * The app's one way to say that something failed (audit F-09; systems inventory B6), instead of the
 * browser's alert or a red line written by hand: in the page, where you were working, and a screen
 * reader hears it once (role «alert»). With `onClose` it stays until you close it; without it, it lasts
 * as long as the failure does (a form that cannot be saved yet). `floating` sets it above the bottom of
 * the window; `compact`, inside a row of fields or buttons.
 */
export function FailureNote({
  message,
  onClose,
  floating = false,
  compact = false,
}: {
  message: ReactNode;
  onClose?: () => void;
  floating?: boolean;
  compact?: boolean;
}) {
  if (message === null || message === undefined || message === false || message === "") return null;
  const className = ["failure", floating && "floating", compact && "compact"].filter(Boolean).join(" ");
  return (
    <p className={className} role="alert">
      <span>{message}</span>
      {onClose && (
        <button type="button" className="link" onClick={onClose}>
          {texts.app.dismiss}
        </button>
      )}
    </p>
  );
}
