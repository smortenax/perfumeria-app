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
  processLocally?: boolean;
  onresult: ((e: ResultEvent) => void) | null;
  onerror: ((e: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
interface RecognitionClass {
  new (): Recognition;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
}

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
  readonly onPhrase: (text: string) => void;
  readonly onHearing?: (text: string) => void;
  readonly onError?: (error: string) => void;
  readonly onEnd?: () => void;
  readonly lang?: string;
}): Promise<Listening> {
  const Class = recognitionClass();
  if (!Class) throw new Error("this browser cannot dictate");
  const lang = handlers.lang ?? "es-ES";
  let local = false;
  try {
    local = (await Class.available?.({ langs: [lang], processLocally: true })) === "available";
  } catch {
    local = false;
  }
  let stopped = false;
  const start = () => {
    const r = new Class();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    if (local) r.processLocally = true;
    r.onresult = (e) => {
      let hearing = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0]?.transcript.trim() ?? "";
        if (result.isFinal) {
          if (text) handlers.onPhrase(text);
        } else hearing += `${text} `;
      }
      handlers.onHearing?.(hearing.trim());
    };
    r.onerror = (e) => {
      // A silence is not an error: it starts again.
      if (e.error === "no-speech" || e.error === "aborted") return;
      stopped = true;
      handlers.onError?.(e.error);
    };
    r.onend = () => {
      if (stopped) handlers.onEnd?.();
      else start();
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
