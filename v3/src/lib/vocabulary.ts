import { spokenWords } from "./spoken";

/**
 * The words the dictation expects (the user, 2026-12-11: «que el dictado de voz esté esperando que yo diga alguna de las
 * palabras que hay en el glosario de las cosas que sí que voy a decir, que son básicamente los materiales … no voy a decir
 * limpiador»). The browser's recognizer cannot be closed to a list of words: it hears Spanish at large. So what it heard is
 * brought back to this vocabulary afterwards, here, the same every time: of the phrases it offers, the one that says most
 * of your words; and each word it heard that is not one of yours, to the closest of yours by how it sounds, or left out.
 */
export interface Vocabulary {
  /** Every word, lower case and without accents. */
  readonly words: ReadonlySet<string>;
  /** The words by their sound key (soundKey), to find the closest one. */
  readonly bySound: ReadonlyMap<string, string>;
}

/**
 * How a word sounds in Spanish, roughly, so that two spellings of one sound meet: «vetiver» and «betiber», «cyclamen» and
 * «siclamen», «hedione» and «edione». Only for comparing; never shown.
 */
export function soundKey(word: string): string {
  return word
    .replace(/ph/g, "f")
    .replace(/ou/g, "u")
    .replace(/th/g, "t")
    .replace(/sh/g, "s")
    .replace(/ch/g, "x")
    .replace(/qu/g, "k")
    .replace(/c([eiy])/g, "s$1")
    .replace(/c/g, "k")
    .replace(/z/g, "s")
    .replace(/v/g, "b")
    .replace(/w/g, "u")
    .replace(/y/g, "i")
    .replace(/ll/g, "i")
    .replace(/g([ei])/g, "j$1")
    .replace(/h/g, "")
    .replace(/x/g, "ks")
    .replace(/(.)\1+/g, "$1");
}

/** Lower case, without accents; the words of a name. */
const wordsOf = (text: string): string[] =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9ñ]+/)
    .filter((w) => w.length >= 3 && !/\d/.test(w));

/** The vocabulary of some texts: your materials' names, codes and synonyms, and the words that move the dictation. */
export function vocabularyOf(texts: Iterable<string>): Vocabulary {
  const words = new Set<string>();
  for (const text of texts) for (const w of wordsOf(text)) words.add(w);
  const bySound = new Map<string, string>();
  for (const w of words) if (!bySound.has(soundKey(w))) bySound.set(soundKey(w), w);
  return { words, bySound };
}

/** The edit distance between two words, stopping once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      least = Math.min(least, row[j]);
    }
    if (least > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

/** How far a heard word may be from one of yours and still be it: one sound in three, at most three. */
const reach = (key: string) => Math.min(3, Math.floor(key.length / 3));

/** The closest word of the vocabulary to one heard, or null when none is near enough. */
export function closestWord(heard: string, vocabulary: Vocabulary): string | null {
  if (vocabulary.words.has(heard)) return heard;
  const key = soundKey(heard);
  const same = vocabulary.bySound.get(key);
  if (same) return same;
  const max = reach(key);
  if (max === 0) return null;
  let best: string | null = null;
  let bestDistance = max + 1;
  for (const [k, w] of vocabulary.bySound) {
    const d = distance(key, k, max);
    if (d < bestDistance) {
      best = w;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * A phrase heard while the material is being said, brought back to the vocabulary: each word is kept if it is one of
 * yours; else two heard words together may be one of yours («acetil pirazina»); else the closest of yours by sound; else
 * it is left out. Numbers stay, as said (a bottle may carry one). null when nothing of yours is left.
 */
export function snapPhrase(text: string, vocabulary: Vocabulary): string | null {
  const heard = spokenWords(text);
  const out: string[] = [];
  for (let i = 0; i < heard.length; i++) {
    const w = heard[i];
    if (/\d/.test(w)) {
      out.push(w);
      continue;
    }
    if (vocabulary.words.has(w)) {
      out.push(w);
      continue;
    }
    const place = PLACES[w];
    if (place && vocabulary.words.has(place)) {
      out.push(place);
      continue;
    }
    const joined = i + 1 < heard.length ? closestWord(w + heard[i + 1], vocabulary) : null;
    if (joined && !vocabulary.words.has(heard[i + 1])) {
      out.push(joined);
      i++;
      continue;
    }
    // Short words («el», «de», «al») are not names: they are left out unless they are one of yours.
    if (w.length < 3) continue;
    const near = closestWord(w, vocabulary);
    if (near) out.push(near);
  }
  return out.some((w) => !/\d/.test(w)) ? out.join(" ") : null;
}

/**
 * Places said in Spanish, as your library writes them, in English (V3-71): «láudano de España» is your Labdanum Spain.
 * Only where the English word is one of yours.
 */
const PLACES: Record<string, string> = {
  espana: "spain", espanol: "spain", espanola: "spain", marruecos: "morocco", marroqui: "morocco", francia: "france", frances: "france",
  francesa: "france", italia: "italy", italiano: "italy", italiana: "italy", egipto: "egypt", turquia: "turkey", brasil: "brazil",
  mejico: "mexico", inglaterra: "england", alemania: "germany", japon: "japan", tailandia: "thailand", vietnam: "vietnam",
  comoras: "comoros", reunion: "reunion", "nueva": "new", caledonia: "caledonia", haiti: "haiti", java: "java", siam: "siam",
  calabria: "calabria", sicilia: "sicily", grecia: "greece", chipre: "cyprus", portugal: "portugal", india: "india", china: "china",
  peru: "peru", paraguay: "paraguay", guatemala: "guatemala", etiopia: "ethiopia", somalia: "somalia", oman: "oman", australia: "australia",
};

/** How many of a phrase's words are words of yours, as heard. */
const ownWords = (text: string, vocabulary: Vocabulary) => spokenWords(text).filter((w) => vocabulary.words.has(w)).length;

/**
 * Of the phrases the recognizer offers for one saying (the first is its best guess), the one that says most of your
 * words; on a tie, the recognizer's order.
 */
export function bestAlternative(alternatives: readonly string[], vocabulary: Vocabulary): string {
  let best = alternatives[0] ?? "";
  let score = ownWords(best, vocabulary);
  for (const a of alternatives.slice(1)) {
    const s = ownWords(a, vocabulary);
    if (s > score) {
      best = a;
      score = s;
    }
  }
  return best;
}
