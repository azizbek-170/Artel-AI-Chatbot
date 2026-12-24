"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createBrowserRecognizer, isRecognitionSupported } from "./browser-recognizer";
import { createBrowserSynthesizer, isSynthesisSupported } from "./browser-synthesizer";
import type { Synthesizer } from "./engine";
import {
  createVoiceConversation,
  IDLE_STATE,
  type VoiceConversation,
  type VoiceState,
} from "./voice-conversation";

const SILENT_SYNTHESIZER: Synthesizer = {
  // Brauzerda TTS bo‘lmasa ham savol-javob chatda ishlayveradi, faqat ovozsiz.
  speak: (_text, onEnd) => onEnd(),
  cancel: () => {},
};

const subscribeNothing = () => () => {};

/**
 * Ovozli suhbatni React’ga ulaydi.
 * `ask` savolni matnli chat bilan bir xil yo‘ldan yuboradi va o‘qiladigan javob matnini qaytaradi.
 */
export function useVoice(ask: (question: string) => Promise<string | null>) {
  const [state, setState] = useState<VoiceState>(IDLE_STATE);
  const conversation = useRef<VoiceConversation | null>(null);
  const latestAsk = useRef(ask);
  // Server’da va hydration paytida false, brauzerda haqiqiy qiymat.
  const supported = useSyncExternalStore(subscribeNothing, isRecognitionSupported, () => false);

  useEffect(() => {
    latestAsk.current = ask;
  });

  useEffect(() => {
    const created = createVoiceConversation({
      createRecognizer: createBrowserRecognizer,
      synthesizer: isSynthesisSupported() ? createBrowserSynthesizer() : SILENT_SYNTHESIZER,
      ask: (question) => latestAsk.current(question),
      onChange: setState,
    });
    conversation.current = created;
    return () => {
      // Sahifa yopilsa yoki komponent o‘chsa, mikrofon ochiq qolmasin.
      created.stop();
      conversation.current = null;
    };
  }, []);

  return {
    state,
    supported,
    startMessage: () => conversation.current?.startMessage(),
    startCall: () => conversation.current?.startCall(),
    finish: () => conversation.current?.finish(),
    stop: () => conversation.current?.stop(),
  };
}
