import { describe, expect, it } from "vitest";
import { spokenForm } from "./spoken";
import { bestAlternative, closestWord, snapPhrase, soundKey, vocabularyOf } from "./vocabulary";

// A library like the user's: what they have, by name, with its origin in it.
const names = ["2-Acetylpyrazine", "Patchouli Indonesia", "Vetiver Haiti", "Iso E Super", "Hedione", "Cashmeran", "Ambroxan", "Vanilla Madagascar", "Labdanum Spain", "Labdanum Morocco", "Cyclamen aldehyde"];
const vocabulary = vocabularyOf(names.flatMap((n) => [n, spokenForm(n)]));

describe("the words the dictation expects (2026-12-11: «que esté esperando que yo diga alguna de las palabras»)", () => {
  it("two spellings of one sound meet", () => {
    expect(soundKey("vetiver")).toBe(soundKey("betiber"));
    expect(soundKey("cyclamen")).toBe(soundKey("siclamen"));
    expect(soundKey("hedione")).toBe(soundKey("edione"));
  });

  it("a word heard is brought to the closest of yours, by sound", () => {
    expect(closestWord("betiber", vocabulary)).toBe("vetiver");
    expect(closestWord("pachuli", vocabulary)).toBe("patchouli");
    expect(closestWord("casmeran", vocabulary)).toBe("cashmeran");
    expect(closestWord("madagascal", vocabulary)).toBe("madagascar");
  });

  it("a word nothing like yours is left out, never forced onto a material", () => {
    expect(closestWord("limpiador", vocabulary)).toBe(null);
    expect(closestWord("diccionario", vocabulary)).toBe(null);
    expect(snapPhrase("limpiador", vocabulary)).toBe(null);
  });

  it("a phrase keeps your words, brings the near ones and drops the rest", () => {
    expect(snapPhrase("Pachulí de Indonesia", vocabulary)).toBe("patchouli indonesia");
    expect(snapPhrase("el betiber", vocabulary)).toBe("vetiver");
    expect(snapPhrase("ládanum de España", vocabulary)).toBe("labdanum spain");
    expect(snapPhrase("labdanum Marruecos", vocabulary)).toBe("labdanum morocco");
    // A place you have nothing from is left out.
    expect(snapPhrase("vetiver de Java", vocabulary)).toBe("vetiver");
  });

  it("two words heard apart may be one of yours", () => {
    expect(snapPhrase("acetil pirazina", vocabulary)).toBe("acetilpirazina");
  });

  it("of the recognizer's guesses, the one that says most of your words", () => {
    expect(bestAlternative(["el padre", "hedione", "edición"], vocabulary)).toBe("hedione");
    expect(bestAlternative(["nada", "tampoco"], vocabulary)).toBe("nada");
  });
});
