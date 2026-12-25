/**
 * The voice, as text (the user, 2026-12-10: «utilice el dictado como únicamente leer la terminología»): the browser's
 * Web Speech API, in Spanish. It only hears; what a phrase means is read by lib/spoken.ts and the material is found by
 * the app's own search. Chrome, where the user works, has it; by default it sends the audio to its servers. Where the
 * browser can recognize on the device (`processLocally`, es-ES), that is asked for first.
 */

interface Alternative {
  readonly transcript: string;
}
interface Result {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: Alternative;
}
interface ResultEvent {
  readonly resultIndex: number;
  readonly results: { readonly length: number; readonly [index: number]: Result };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  phrases?: unknown[];
  onstart: (() => void) | null;
  onresult: ((e: ResultEvent) => void) | null;
  onerror: ((e: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
interface RecognitionClass {
  new (): Recognition;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
  install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean>;
}
type PhraseClass = new (phrase: string, boost: number) => unknown;

const recognitionClass = (): RecognitionClass | undefined => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Whether this browser can dictate at all. */
export const canDictate = (): boolean => recognitionClass() !== undefined;

export interface Listening {
  stop(): void;
}

/**
 * Listens until stopped: every finished phrase goes to `onPhrase`, what is being heard to `onHearing`. The browser
 * stops listening after a silence: it is started again until `stop()` is called.
 */
export async function listen(handlers: {
  /** A finished phrase: the recognizer's best guess, and every guess it offers, best first (lib/vocabulary.ts picks among them). */
  readonly onPhrase: (text: string, alternatives: readonly string[]) => void;
  readonly onHearing?: (text: string) => void;
  /** It is listening for real: an iPhone's installed app may offer the recognizer and never start it (2026-12-25). */
  readonly onStart?: () => void;
  readonly onError?: (error: string) => void;
  readonly onEnd?: () => void;
  readonly lang?: string;
  /**
   * Words to weigh (the user, 2026-12-10: «que los materiales estén muy ponderados»): Chrome's contextual biasing. It
   * works with the recognizer on the device; where the browser refuses it, it listens without them.
   */
  readonly phrases?: readonly string[];
  /** Where it listens: on this device (with the phrases), or through the browser's servers; and whether the device model is being installed. */
  readonly onMode?: (mode: "local" | "server" | "installing") => void;
}): Promise<Listening> {
  const Class = recognitionClass();
  if (!Class) throw new Error("this browser cannot dictate");
  const lang = handlers.lang ?? "es-ES";
  let local = false;
  let installing = false;
  try {
    const state = await Class.available?.({ langs: [lang], processLocally: true });
    local = state === "available";
    // The device's model can be downloaded once: asked for now, used from the next time.
    if (state === "downloadable" && Class.install) {
      installing = true;
      void Class.install({ langs: [lang], processLocally: true }).catch(() => undefined);
    }
  } catch {
    local = false;
  }
  handlers.onMode?.(local ? "local" : installing ? "installing" : "server");
  const Phrase = (window as unknown as { SpeechRecognitionPhrase?: PhraseClass }).SpeechRecognitionPhrase;
  let weigh = local && Phrase !== undefined && (handlers.phrases?.length ?? 0) > 0;
  let stopped = false;
  const start = () => {
    const r = new Class();
    let begun = false;
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    // Its other guesses too: the one that says your words may not be its first (2026-12-11).
    r.maxAlternatives = 5;
    if (local) r.processLocally = true;
    if (weigh && Phrase) {
      try {
        r.phrases = (handlers.phrases ?? []).slice(0, 500).map((p) => new Phrase(p, 3));
      } catch {
        weigh = false;
      }
    }
    r.onstart = () => {
      begun = true;
      handlers.onStart?.();
    };
    r.onresult = (e) => {
      let hearing = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0]?.transcript.trim() ?? "";
        if (result.isFinal) {
          const alternatives = Array.from({ length: result.length }, (_, k) => result[k]?.transcript.trim() ?? "").filter((a) => a !== "");
          if (text) handlers.onPhrase(text, alternatives);
        } else hearing += `${text} `;
      }
      handlers.onHearing?.(hearing.trim());
    };
    r.onerror = (e) => {
      // A silence is not an error: it starts again.
      if (e.error === "no-speech" || e.error === "aborted") return;
      // The browser cannot weigh words here: it goes on without them.
      if (e.error === "phrases-not-supported" && weigh) {
        weigh = false;
        begun = true;
        return;
      }
      stopped = true;
      handlers.onError?.(e.error);
    };
    r.onend = () => {
      if (stopped) return handlers.onEnd?.();
      if (begun) return start();
      // It ended without ever starting: starting it again would only go round.
      stopped = true;
      handlers.onError?.("not-started");
      handlers.onEnd?.();
    };
    current = r;
    r.start();
  };
  let current: Recognition | null = null;
  start();
  return {
    stop() {
      stopped = true;
      current?.stop();
    },
  };
}
