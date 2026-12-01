import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The common pieces of the interface (systems inventory, 2026-11-26, B6-B9), each the only way of
 * doing its job: a screen that writes its own copy again fails here. Proposal of the session, as the
 * inventory's «done when» for each piece.
 */

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const code = walk(SRC)
  .map((p) => relative(SRC, p).split("\\").join("/"))
  .filter((p) => !p.startsWith("designboard/") && /\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p));
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

/** The files, outside `allowed`, where the pattern shows up. */
function where(pattern: RegExp, allowed: readonly string[]): string[] {
  return code.filter((p) => !allowed.includes(p) && pattern.test(read(p)));
}

describe("common pieces of the interface", () => {
  it("B6 · a failure is said only with FailureNote", () => {
    // ScreenState's load error is a whole screen that could not load, with its retry: a state, not a note.
    expect(where(/role="alert"/, ["FailureNote.tsx", "ScreenState.tsx"])).toEqual([]);
    expect(where(/className="error"/, [])).toEqual([]);
  });

  it("B8 · a chip or a pill is drawn only by ui/Chip (and ui/Pills)", () => {
    // A row of them (`className="chips"`, `"pills"`) is only a layout, and stays in the screens.
    expect(where(/className=(\{`|")(chip|pill)\b/, ["ui/Chip.tsx"])).toEqual([]);
  });

  it("B7 · a file is handed over only with lib/download.ts", () => {
    expect(where(/createObjectURL|\.download\s*=|\{ href: url, download/, ["lib/download.ts"])).toEqual([]);
  });
});
