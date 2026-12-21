import { describe, expect, it } from "vitest";
import type { Change } from "../core/model/formula";
import { withSent } from "./sent";

const note = (id: string): Change => ({ kind: "note", id, text: id });

describe("what you add is on the bench at once (2026-12-21)", () => {
  it("a sent change shows after what is written, until the copy reads it back", () => {
    const written = [note("a"), note("b")];
    expect(withSent(written, []).map((c) => c.id)).toEqual(["a", "b"]);
    expect(withSent(written, [note("c")]).map((c) => c.id)).toEqual(["a", "b", "c"]);
    expect(withSent([...written, note("c")], [note("c")]).map((c) => c.id)).toEqual(["a", "b", "c"]);
  });
});
