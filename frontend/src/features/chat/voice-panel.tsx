import { lacksUzbekVoice } from "../speech/browser-synthesizer";
import type { VoiceState } from "../speech/voice-conversation";

function statusText(state: VoiceState): string {
  const call = state.mode === "call";
  switch (state.phase) {
    case "listening":
      return call ? "Tinglayapman. Gapirib bo‘lgach, jim turing." : "Tinglayapman. Tugagach to‘xtatish tugmasini bosing.";
    case "thinking":
      return "Javob tayyorlanyapti…";
    case "speaking":
      return call ? "Javob o‘qilmoqda. Gapirsangiz to‘xtataman." : "Javob o‘qilmoqda.";
    default:
      return "";
  }
}

export function VoicePanel({ state }: { state: VoiceState }) {
  if (state.error) {
    return <p className="voice-panel voice-error" role="alert">{state.error}</p>;
  }
  if (!state.mode) return null;

  return (
    <div className="voice-panel" data-phase={state.phase} role="status" aria-live="polite">
      <span className="voice-indicator" aria-hidden="true" />
      <div className="voice-text">
        <p className="voice-status">
          <strong>{state.mode === "call" ? "Qo‘ng‘iroq" : "Ovozli xabar"}</strong> · {statusText(state)}
        </p>
        {state.phase === "speaking" && lacksUzbekVoice() ? (
          <p className="voice-transcript">Qurilmada o‘zbekcha ovoz topilmadi, talaffuz buzilishi mumkin.</p>
        ) : null}
        {state.transcript ? <p className="voice-transcript">“{state.transcript}”</p> : null}
      </div>
    </div>
  );
}
