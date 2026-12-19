/**
 * Nutq dvigatellari uchun umumiy shartnoma.
 * `VoiceConversation` faqat shu interfeyslarni biladi. Shuning uchun brauzer dvigatelini
 * (hozirgi) TinyASR/Gapiring workerlari bilan almashtirish suhbat mantig‘iga tegmaydi.
 */

export type RecognizerResult = {
  /** Oxirgi `reset()` dan beri aytilgan gap (oraliq natija ham kiradi). */
  text: string;
  final: boolean;
};

export type RecognizerHandlers = {
  onResult: (result: RecognizerResult) => void;
  /** `fatal` bo‘lsa tinglash davom eta olmaydi (masalan, mikrofon ruxsati yo‘q). */
  onError: (error: { code: string; fatal: boolean }) => void;
  /** Dvigatel to‘xtadi. Qayta ishga tushirish dvigatelning o‘z ishi. */
  onEnd: () => void;
};

export interface Recognizer {
  /** Mikrofonni ochadi va tinglashni boshlaydi. */
  start(): void;
  /** Tinglashni tugatadi, kutilayotgan yakuniy natijani yetkazib, `onEnd` chaqiradi. */
  stop(): void;
  /** Mikrofonni darhol o‘chiradi, natija yetkazilmaydi. */
  abort(): void;
  /** Tinglashni to‘xtatmasdan, shu paytgacha aytilganni unutadi (keyingi savol uchun). */
  reset(): void;
}

export type RecognizerFactory = (handlers: RecognizerHandlers) => Recognizer;

export interface Synthesizer {
  /** Matnni o‘qiydi. Ijro oxiriga yetsa `onEnd` chaqiriladi, `cancel()` bo‘lsa chaqirilmaydi. */
  speak(text: string, onEnd: () => void): void;
  /** Hozirgi ijroni darhol to‘xtatadi. */
  cancel(): void;
}

export const SPEECH_LANG = "uz-UZ";
