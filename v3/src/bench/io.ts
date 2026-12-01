/**
 * The workbench's few touches of the browser (ported from the v2, V3-52). In the v3 a formula is
 * not a file: it lives in the copy and every action is an event (plan 8.2). What stays: asking
 * before something that cannot be undone (now the app's own dialogs, F-02), and the name of a formula exported as JSON (the download itself, lib/download.ts).
 * The v2's desktop app (Tauri) is gone: the v3 is a web app (V3-8).
 */
export const fileNameFor = (name: string): string => `${name.trim().replace(/[\\/:*?"<>|]+/g, "-") || "formula"}.json`;
