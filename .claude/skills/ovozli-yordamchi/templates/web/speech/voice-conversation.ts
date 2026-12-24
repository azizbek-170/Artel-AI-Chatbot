import type { Recognizer, RecognizerFactory, Synthesizer } from "./engine";

export type VoiceMode = "message" | "call";
export type VoicePhase = "idle" | "listening" | "thinking" | "speaking";

export type VoiceState = {
  /** `message` — bitta ovozli xabar (tugma bilan yakunlanadi), `call` — qo‘ng‘iroq (pauza bilan). */
  mode: VoiceMode | null;
  phase: VoicePhase;
  /** Tinglanayotgan yoki hozir javob berilayotgan savol matni. */
  transcript: string;
  error: string | null;
};

export type VoiceDeps = {
  createRecognizer: RecognizerFactory;
  synthesizer: Synthesizer;
  /**
   * Savolni matnli chat bilan bir xil yo‘ldan yuboradi va TTS uchun javob matnini qaytaradi.
   * Javob o‘qilmasligi kerak bo‘lsa (xato, almashtirilgan so‘rov) `null`.
   */
  ask: (question: string) => Promise<string | null>;
  onChange: (state: VoiceState) => void;
  /** Qo‘ng‘iroqda savol shu jimlikdan keyin yakunlanadi. */
  pauseMs?: number;
  /** Ijro paytida gapni "yangi savol" deb hisoblash uchun eng kam belgi (shovqinni kesadi). */
  bargeInMinChars?: number;
  /** `finish()` dvigatelning oxirgi natijasini shuncha kutadi. */
  finishGraceMs?: number;
};

export const IDLE_STATE: VoiceState = { mode: null, phase: "idle", transcript: "", error: null };

const DEFAULT_PAUSE_MS = 1200;
const DEFAULT_BARGE_IN_CHARS = 2;
const DEFAULT_FINISH_GRACE_MS = 700;

export function describeRecognitionError(code: string): string {
  if (code === "not-allowed" || code === "service-not-allowed") {
    return "Mikrofonga ruxsat berilmagan. Brauzer sozlamasidan ruxsat bering.";
  }
  if (code === "audio-capture") return "Mikrofon topilmadi.";
  if (code === "language-not-supported") return "Brauzer o‘zbek tilidagi nutqni tanimaydi.";
  return "Ovozni aniqlab bo‘lmadi. Qayta urinib ko‘ring.";
}

export function createVoiceConversation(deps: VoiceDeps) {
  const pauseMs = deps.pauseMs ?? DEFAULT_PAUSE_MS;
  const bargeInMinChars = deps.bargeInMinChars ?? DEFAULT_BARGE_IN_CHARS;
  const finishGraceMs = deps.finishGraceMs ?? DEFAULT_FINISH_GRACE_MS;

  let state: VoiceState = IDLE_STATE;
  let recognizer: Recognizer | null = null;
  // Har bir savol/to‘xtatish yangi "avlod" ochadi. Kech kelgan javob yoki ijro tugashi eskisiga tegishli bo‘lsa, tashlanadi.
  let generation = 0;
  let pauseTimer: ReturnType<typeof setTimeout> | undefined;
  let finishTimer: ReturnType<typeof setTimeout> | undefined;
  let finishing = false;

  function set(patch: Partial<VoiceState>) {
    state = { ...state, ...patch };
    deps.onChange(state);
  }

  function clearTimers() {
    clearTimeout(pauseTimer);
    clearTimeout(finishTimer);
    pauseTimer = undefined;
    finishTimer = undefined;
  }

  function closeMicrophone() {
    const current = recognizer;
    recognizer = null;
    current?.abort();
  }

  /** Hamma narsani to‘xtatadi: mikrofon o‘chadi, ijro to‘xtaydi, kutilayotgan javob tashlanadi. */
  function shutdown(error: string | null = null) {
    generation += 1;
    finishing = false;
    clearTimers();
    closeMicrophone();
    deps.synthesizer.cancel();
    state = { ...IDLE_STATE, error };
    deps.onChange(state);
  }

  function afterAnswer() {
    if (state.mode === "call") {
      set({ phase: "listening", transcript: "" });
    } else {
      shutdown();
    }
  }

  async function finalize() {
    clearTimers();
    finishing = false;
    const question = state.transcript.trim();
    if (!question) {
      if (state.mode === "message") shutdown();
      return;
    }

    generation += 1;
    const mine = generation;
    if (state.mode === "call") {
      // Mikrofon ochiq qoladi: javob paytida yangi gap shu tinglashdan olinadi.
      recognizer?.reset();
    } else {
      closeMicrophone();
    }
    set({ phase: "thinking", transcript: question });

    let spoken: string | null = null;
    try {
      spoken = await deps.ask(question);
    } catch {
      spoken = null;
    }
    if (mine !== generation) return;

    if (spoken) {
      set({ phase: "speaking" });
      deps.synthesizer.speak(spoken, () => {
        if (mine === generation) afterAnswer();
      });
    } else {
      afterAnswer();
    }
  }

  function schedulePause() {
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => void finalize(), pauseMs);
  }

  function onResult(text: string) {
    const heard = text.trim();
    if (!heard) return;

    if (state.phase === "thinking" || state.phase === "speaking") {
      // Ijro paytida yangi gap: faqat qo‘ng‘iroqda, va shovqin emas, haqiqiy gap bo‘lsa.
      if (state.mode !== "call" || heard.length < bargeInMinChars) return;
      deps.synthesizer.cancel();
      generation += 1;
      set({ phase: "listening" });
    }
    if (state.phase !== "listening") return;

    set({ transcript: heard });
    if (state.mode === "call") schedulePause();
  }

  function complete() {
    if (!finishing) return;
    clearTimeout(finishTimer);
    finishing = false;
    if (state.transcript.trim()) void finalize();
    else shutdown();
  }

  function begin(mode: VoiceMode) {
    if (state.mode) return;
    generation += 1;
    state = { mode, phase: "listening", transcript: "", error: null };
    deps.onChange(state);

    const instance: Recognizer = deps.createRecognizer({
      onResult: (result) => {
        if (recognizer === instance) onResult(result.text);
      },
      onError: (error) => {
        if (recognizer === instance && error.fatal) shutdown(describeRecognitionError(error.code));
      },
      onEnd: () => {
        if (recognizer === instance) complete();
      },
    });
    recognizer = instance;
    instance.start();
  }

  return {
    /** Mikrofonni ochib, bitta ovozli xabar boshlaydi. `finish()` bilan yakunlanadi. */
    startMessage: () => begin("message"),
    /** Qo‘ng‘iroqni boshlaydi: savol pauzadan keyin avtomatik yakunlanadi. */
    startCall: () => begin("call"),
    /** Ovozli xabarni tugma bilan yakunlaydi: oxirgi so‘zlar kutiladi, so‘ng savol yuboriladi. */
    finish() {
      if (state.mode !== "message" || state.phase !== "listening" || finishing || !recognizer) return;
      finishing = true;
      finishTimer = setTimeout(complete, finishGraceMs);
      recognizer.stop();
    },
    /** Qo‘ng‘iroqni yoki xabarni butunlay yopadi: mikrofon indikatori o‘chadi. */
    stop: () => shutdown(),
    getState: () => state,
  };
}

export type VoiceConversation = ReturnType<typeof createVoiceConversation>;
