import type { Synthesizer } from "./engine";
import { SPEECH_LANG } from "./engine";

const CHUNK_LIMIT = 180;

export function isSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Chrome uzun gapni ~15 soniyadan keyin uzib qo‘yadi, shuning uchun gaplarga bo‘lib o‘qiymiz. */
export function splitForSpeech(text: string): string[] {
  const sentences = text.replace(/\s+/g, " ").trim().match(/[^.!?…]+[.!?…]*/g) ?? [];
  const chunks: string[] = [];
  for (const raw of sentences) {
    let rest = raw.trim();
    while (rest.length > CHUNK_LIMIT) {
      const cut = rest.lastIndexOf(" ", CHUNK_LIMIT);
      const at = cut > 40 ? cut : CHUNK_LIMIT;
      chunks.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang.toLowerCase().startsWith("uz")) ?? null;
}

/** Ovozlar ro‘yxati hali yuklanmagan bo‘lsa, ogohlantirmaymiz. */
export function lacksUzbekVoice(): boolean {
  return isSynthesisSupported() && window.speechSynthesis.getVoices().length > 0 && !pickVoice();
}

export function createBrowserSynthesizer(): Synthesizer {
  // Har bir `speak/cancel` yangi “avlod” ochadi, eski ijroning kech kelgan hodisalari e’tiborga olinmaydi.
  let generation = 0;

  return {
    speak(text, onEnd) {
      const synth = window.speechSynthesis;
      const chunks = splitForSpeech(text);
      generation += 1;
      const mine = generation;
      synth.cancel();
      if (chunks.length === 0) {
        onEnd();
        return;
      }
      const voice = pickVoice();
      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = voice?.lang ?? SPEECH_LANG;
        if (voice) utterance.voice = voice;
        const finished = () => {
          if (mine === generation && index === chunks.length - 1) onEnd();
        };
        utterance.onend = finished;
        // Xato bo‘lsa ham suhbat qotib qolmasin.
        utterance.onerror = finished;
        synth.speak(utterance);
      });
    },
    cancel() {
      generation += 1;
      window.speechSynthesis.cancel();
    },
  };
}
