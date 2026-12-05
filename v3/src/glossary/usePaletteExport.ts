import { useState } from "react";
import type { Catalog } from "../db/catalog";
import { today } from "../format/numbers";
import { texts } from "../i18n/en";
import { downloadText } from "../lib/download";
import { paletteMarkdown, paletteMaterials } from "./palette-export";
import { paletteHtml, paletteRows } from "./palette-page";

/**
 * What the «Own» tab hands you (out of Glossary.tsx, R7): the palette copied, as Markdown or as a page
 * to share (the user, 2026-12-05), and the note that says what was done (also for «Export data», which stays in Glossary).
 */
export function usePaletteExport(catalog: Catalog) {
  const t = texts.glossary;
  const [note, setNote] = useState<string | null>(null);
  const markdown = () => {
    const selection = paletteMaterials(catalog);
    return { text: paletteMarkdown(selection, new Date()), n: selection.kept.length };
  };
  const copy = async () => {
    const { text, n } = markdown();
    const copied = await navigator.clipboard
      ?.writeText(text)
      .then(() => true)
      .catch(() => false);
    // Where the clipboard API is not allowed (some embedded browsers), the old way: a selected text.
    const done = copied || copyBySelection(text);
    setNote(done ? t.paletteCopied(n) : t.paletteNoClipboard);
  };
  const download = () => {
    const { text, n } = markdown();
    downloadText(`my-palette-${today()}.md`, text, "markdown");
    setNote(t.paletteDownloaded(n));
  };
  const share = () => {
    const rows = paletteRows(catalog, paletteMaterials(catalog));
    downloadText(`my-palette-${today()}.html`, paletteHtml(rows, new Date()), "html");
    setNote(t.paletteShared(rows.length));
  };
  return { note, setNote, copy, download, share };
}

/** Copies a text by selecting it: the way before the clipboard API, still allowed where that one is not. */
function copyBySelection(text: string): boolean {
  const area = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
