"use client";

import { ArrowUp, Mic, Phone, PhoneOff, Plus, Sparkles, Square, X } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { ASK_EVENT } from "./ask-event";
import { ChatLog } from "./chat-log";
import { QUESTION_MAX_LENGTH } from "./contract";
import { useVoice } from "../speech/use-voice";
import { useChat } from "./use-chat";
import { VoicePanel } from "./voice-panel";

const VOICE_UNSUPPORTED = "Brauzeringiz ovozli kiritishni qo‘llamaydi. Chrome yoki Edge’dan foydalaning.";

function RobotFace() {
  return (
    <span className="robot-face" aria-hidden="true">
      <span className="robot-antenna" />
      <span className="robot-visor"><i /><i /></span>
    </span>
  );
}

export function ChatWorkspace() {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const { turns, isPending, send, reset } = useChat();
  const voice = useVoice(async (question) => {
    // Ovozli savol ham matnli chat bilan bir xil `send` yo‘lidan o‘tadi: history, javob va manba shu yerda.
    const reply = await send(question, { supersede: true });
    return reply?.kind === "answer" ? reply.answer.answer : null;
  });
  const voiceMode = voice.state.mode;
  const voicePhase = voice.state.phase;
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = transcript.current;
    if (open && log && turns.length) log.scrollTop = log.scrollHeight;
  }, [open, turns]);

  // Katalogdagi “Shu haqda so‘rash” tugmasi chatni tayyor savol bilan ochadi.
  useEffect(() => {
    function onAsk(event: Event) {
      if (!dialog.current?.open) dialog.current?.showModal();
      setOpen(true);
      setDraft((event as CustomEvent<string>).detail);
      input.current?.focus();
    }
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (isPending || !question || question.length > QUESTION_MAX_LENGTH) return;
    setDraft("");
    void send(question);
  }

  function onQuestionKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function toggleMessage() {
    if (voiceMode === "message" && voicePhase === "listening") voice.finish();
    else if (voiceMode === "message") voice.stop();
    else voice.startMessage();
  }

  function selectQuestion(question: string) {
    setDraft(question);
    input.current?.focus();
  }

  return (
    <>
      <button type="button" className="chat-launcher" aria-haspopup="dialog" aria-controls="artel-chat"
        aria-expanded={open} aria-label="Artel AI chatini ochish" ref={launcher}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}>
        <RobotFace />
        <span className="launcher-label">AI yordamchi</span>
      </button>
      <dialog className="chat-dialog" id="artel-chat" ref={dialog} aria-labelledby="chat-title"
        onClose={() => {
          voice.stop();
          setOpen(false);
          launcher.current?.focus({ preventScroll: true });
        }}>
        <header className="chat-header">
          <span className="chat-avatar"><RobotFace /></span>
          <div className="chat-identity">
            <h2 id="chat-title">Artel yordamchisi</h2>
            <p><Sparkles size={13} aria-hidden="true" /> Mahsulot va servis savollari</p>
          </div>
          <button type="button" className={`icon-control call-control${voiceMode === "call" ? " is-active" : ""}`}
            aria-label={voiceMode === "call" ? "Qo‘ng‘iroqni tugatish" : "Ovozli qo‘ng‘iroq"}
            title={voice.supported ? (voiceMode === "call" ? "Qo‘ng‘iroqni tugatish" : "Ovozli qo‘ng‘iroq") : VOICE_UNSUPPORTED}
            aria-pressed={voiceMode === "call"}
            disabled={!voice.supported || voiceMode === "message"}
            onClick={() => (voiceMode === "call" ? voice.stop() : voice.startCall())}>
            {voiceMode === "call" ? <PhoneOff size={20} aria-hidden="true" /> : <Phone size={20} aria-hidden="true" />}
          </button>
          <button type="button" className="icon-control" aria-label="Yangi suhbat" title="Yangi suhbat"
            disabled={!turns.length && !draft} onClick={() => {
              voice.stop();
              reset();
              selectQuestion("");
            }}><Plus size={21} aria-hidden="true" /></button>
          <button type="button" className="icon-control" aria-label="Chatni yopish" autoFocus
            onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </header>
        <div className="chat-transcript" ref={transcript}>
          <ChatLog turns={turns} isPending={isPending}
            onRetry={(turn) => void send(turn.question, { retryId: turn.id })} onSelectQuestion={selectQuestion} />
        </div>
        <form className="composer" onSubmit={submit} aria-label="Savol yuborish">
          <VoicePanel state={voice.state} />
          <label className="sr-only" htmlFor="question">Savolingiz</label>
          <div className="composer-input">
            <textarea ref={input} id="question" name="question" value={draft} maxLength={QUESTION_MAX_LENGTH} rows={2}
              onChange={(event) => setDraft(event.target.value)} onKeyDown={onQuestionKey} placeholder="Savolingizni yozing…" />
            <button className={`mic-button${voiceMode === "message" && voicePhase === "listening" ? " is-recording" : ""}`}
              type="button" disabled={!voice.supported || voiceMode === "call"}
              aria-pressed={voiceMode === "message" && voicePhase === "listening"}
              aria-label={voiceMode === "message" ? "Ovozli xabarni tugatish" : "Ovozli xabar yozish"}
              title={voice.supported ? undefined : VOICE_UNSUPPORTED} onClick={toggleMessage}>
              {voiceMode === "message" ? <Square size={17} fill="currentColor" aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
            </button>
            <button className="send-button" type="submit" disabled={isPending || !draft.trim()} aria-label="Savolni yuborish">
              <ArrowUp size={20} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
          <div className="composer-hint">
            <span>Aniqroq javob uchun model kodini yozing.</span>
            <span>{draft.length}/{QUESTION_MAX_LENGTH}</span>
          </div>
        </form>
      </dialog>
    </>
  );
}
