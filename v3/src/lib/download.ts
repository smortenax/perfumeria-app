/**
 * The app's one way to hand you a file (systems inventory, 2026-11-26, B7): a text the browser saves
 * with this name. The link is let go a moment later, not at once, because some browsers (Safari) still
 * read it after the click.
 */
const TYPES = {
  csv: "text/csv;charset=utf-8",
  json: "application/json;charset=utf-8",
  html: "text/html;charset=utf-8",
  markdown: "text/markdown;charset=utf-8",
  svg: "image/svg+xml;charset=utf-8",
} as const;

export type DownloadKind = keyof typeof TYPES;

export function downloadText(fileName: string, text: string, kind: DownloadKind): void {
  const url = URL.createObjectURL(new Blob([text], { type: TYPES[kind] }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
