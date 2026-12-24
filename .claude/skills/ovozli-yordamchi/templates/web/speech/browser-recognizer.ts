import type { Recognizer, RecognizerFactory, RecognizerHandlers } from "./engine";
import { SPEECH_LANG } from "./engine";

// Web Speech API’ning TypeScript lib’da bo‘lmagan qismi.
type SpeechAlternativeLike = { transcript: string };
type SpeechResultLike = { isFinal: boolean; 0: SpeechAlternativeLike };
type SpeechEventLike = { results: { length: number; [index: number]: SpeechResultLike } };
type SpeechErrorEventLike = { error: string };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const FATAL_ERRORS = new Set(["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"]);
const RESTART_DELAY_MS = 250;

function recognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

/**
 * Brauzerning o‘z STT’i. Chrome uzluksiz tinglashni vaqti-vaqti bilan o‘zi tugatadi,
 * shuning uchun `stop()/abort()` chaqirilmaguncha sessiyani jimgina qayta ochadi.
 */
export const createBrowserRecognizer: RecognizerFactory = (handlers: RecognizerHandlers): Recognizer => {
  const Ctor = recognitionCtor();
  let session: SpeechRecognitionLike | null = null;
  let wanted = false;
  let restartTimer: ReturnType<typeof setTimeout> | undefined;
  // `results` ro‘yxati sessiya davomida o‘sadi. `offset` — oxirgi reset’gacha bo‘lgan qism.
  let offset = 0;
  let seen = 0;

  function open() {
    if (!Ctor || !wanted) return;
    const next = new Ctor();
    next.lang = SPEECH_LANG;
    next.continuous = true;
    next.interimResults = true;
    offset = 0;
    seen = 0;
    next.onresult = (event) => {
      if (session !== next) return;
      seen = event.results.length;
      let text = "";
      let final = true;
      for (let i = offset; i < seen; i += 1) {
        const part = event.results[i];
        text += `${part[0].transcript} `;
        final = final && part.isFinal;
      }
      text = text.trim();
      if (text) handlers.onResult({ text, final });
    };
    next.onerror = (event) => {
      if (session !== next) return;
      const fatal = FATAL_ERRORS.has(event.error);
      // "no-speech" va "aborted" — oddiy holat, `onend` qayta ochadi.
      if (fatal || (event.error !== "no-speech" && event.error !== "aborted")) {
        handlers.onError({ code: event.error, fatal });
      }
      if (fatal) wanted = false;
    };
    next.onend = () => {
      if (session !== next) return;
      session = null;
      if (wanted) {
        restartTimer = setTimeout(open, RESTART_DELAY_MS);
      } else {
        handlers.onEnd();
      }
    };
    session = next;
    try {
      next.start();
    } catch {
      session = null;
      wanted = false;
      handlers.onError({ code: "start-failed", fatal: true });
    }
  }

  return {
    start() {
      if (wanted) return;
      wanted = true;
      open();
    },
    stop() {
      wanted = false;
      clearTimeout(restartTimer);
      if (session) session.stop();
      else handlers.onEnd();
    },
    abort() {
      wanted = false;
      clearTimeout(restartTimer);
      const current = session;
      session = null;
      current?.abort();
    },
    reset() {
      offset = seen;
    },
  };
};
