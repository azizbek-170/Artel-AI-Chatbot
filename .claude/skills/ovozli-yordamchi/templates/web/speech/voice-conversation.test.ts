import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import type { Recognizer, RecognizerHandlers, Synthesizer } from "./engine.ts";
import { createVoiceConversation, type VoiceState } from "./voice-conversation.ts";

class FakeRecognizer implements Recognizer {
  started = 0;
  aborted = 0;
  resets = 0;
  handlers: RecognizerHandlers;
  constructor(handlers: RecognizerHandlers) { this.handlers = handlers; }
  start() { this.started += 1; }
  stop() { this.handlers.onEnd(); }
  abort() { this.aborted += 1; }
  reset() { this.resets += 1; }
  say(text: string, final = false) { this.handlers.onResult({ text, final }); }
}

class FakeSynth implements Synthesizer {
  spoken: string[] = [];
  cancels = 0;
  private ends: Array<() => void> = [];
  speak(text: string, onEnd: () => void) { this.spoken.push(text); this.ends.push(onEnd); }
  cancel() { this.cancels += 1; }
  /** Eski ijroning kech kelgan "tugadi" hodisasini ham taqlid qiladi. */
  endLatest() { this.ends.at(-1)?.(); }
  endFirst() { this.ends[0]?.(); }
}

type Pending = { question: string; resolve: (answer: string | null) => void };

function setup() {
  const synth = new FakeSynth();
  const asked: Pending[] = [];
  const states: VoiceState[] = [];
  let recognizer!: FakeRecognizer;
  const voice = createVoiceConversation({
    createRecognizer: (handlers) => (recognizer = new FakeRecognizer(handlers)),
    synthesizer: synth,
    ask: (question) => new Promise((resolve) => asked.push({ question, resolve })),
    onChange: (state) => states.push(state),
    pauseMs: 1000,
    finishGraceMs: 500,
  });
  return { voice, synth, asked, states, recognizer: () => recognizer };
}

/** Promise zanjirlari tugashi uchun mikrotasklarni bo‘shatadi. */
const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

describe("voice conversation", () => {
  beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
  afterEach(() => mock.timers.reset());

  it("qo‘ng‘iroqda pauzadan keyin savolni yuboradi va javobni o‘qiydi", async () => {
    const { voice, synth, asked, recognizer } = setup();
    voice.startCall();
    recognizer().say("HD-316FN necha");
    mock.timers.tick(900);
    recognizer().say("HD-316FN necha litr");
    mock.timers.tick(900);
    assert.equal(asked.length, 0, "gap davom etayotganda savol yakunlanmasligi kerak");

    mock.timers.tick(200);
    assert.deepEqual(asked.map((item) => item.question), ["HD-316FN necha litr"]);
    assert.equal(voice.getState().phase, "thinking");

    asked[0].resolve("243 litr");
    await flush();
    assert.deepEqual(synth.spoken, ["243 litr"]);
    assert.equal(voice.getState().phase, "speaking");

    synth.endLatest();
    assert.equal(voice.getState().phase, "listening");
    assert.equal(voice.getState().transcript, "");
  });

  it("ijro paytida yangi gap eski audioni to‘xtatib, yangi savolni yuboradi", async () => {
    const { voice, synth, asked, recognizer } = setup();
    voice.startCall();
    recognizer().say("Birinchi savol");
    mock.timers.tick(1000);
    asked[0].resolve("Birinchi javob");
    await flush();
    assert.equal(voice.getState().phase, "speaking");
    const cancelsBefore = synth.cancels;

    recognizer().say("Narxi qancha");
    assert.equal(synth.cancels, cancelsBefore + 1, "eski ijro to‘xtashi kerak");
    assert.equal(voice.getState().phase, "listening");

    synth.endFirst(); // eski ijroning kech kelgan hodisasi holatni buzmasligi kerak
    assert.equal(voice.getState().phase, "listening");

    mock.timers.tick(1000);
    assert.equal(asked.length, 2);
    assert.equal(asked[1].question, "Narxi qancha");
    assert.equal(recognizer().resets, 2, "har savoldan keyin tinglash tozalanadi");
  });

  it("javob kutilayotganda ham gap bo‘linsa eski javob o‘qilmaydi", async () => {
    const { voice, synth, asked, recognizer } = setup();
    voice.startCall();
    recognizer().say("Eski savol");
    mock.timers.tick(1000);
    recognizer().say("Yangi savol");
    asked[0].resolve("Eski javob");
    await flush();
    assert.deepEqual(synth.spoken, []);
    mock.timers.tick(1000);
    assert.equal(asked[1].question, "Yangi savol");
  });

  it("bir belgilik shovqin ijroni to‘xtatmaydi", async () => {
    const { voice, synth, asked, recognizer } = setup();
    voice.startCall();
    recognizer().say("Savol");
    mock.timers.tick(1000);
    asked[0].resolve("Javob");
    await flush();
    const cancels = synth.cancels;
    recognizer().say("a");
    assert.equal(synth.cancels, cancels);
    assert.equal(voice.getState().phase, "speaking");
  });

  it("qo‘ng‘iroqni yopsa mikrofon va ijro o‘chadi, kech kelgan javob o‘qilmaydi", async () => {
    const { voice, synth, asked, recognizer, states } = setup();
    voice.startCall();
    recognizer().say("Savol");
    mock.timers.tick(1000);
    voice.stop();

    assert.equal(recognizer().aborted, 1, "mikrofon yopilishi kerak");
    assert.ok(synth.cancels >= 1);
    assert.deepEqual(states.at(-1), { mode: null, phase: "idle", transcript: "", error: null });

    asked[0].resolve("Kech kelgan javob");
    await flush();
    assert.deepEqual(synth.spoken, []);
    recognizer().say("yopilgandan keyingi shovqin");
    assert.equal(voice.getState().phase, "idle");
  });

  it("ovozli xabar tugma bilan yakunlanadi va bir martalik bo‘ladi", async () => {
    const { voice, synth, asked, recognizer } = setup();
    voice.startMessage();
    recognizer().say("Kafolat necha yil");
    mock.timers.tick(5000);
    assert.equal(asked.length, 0, "xabarda pauza savolni yakunlamaydi");

    voice.finish();
    assert.deepEqual(asked.map((item) => item.question), ["Kafolat necha yil"]);
    assert.equal(recognizer().aborted, 1, "yuborilgach mikrofon yopiladi");

    asked[0].resolve("3 yil");
    await flush();
    synth.endLatest();
    assert.equal(voice.getState().mode, null);
    assert.equal(voice.getState().phase, "idle");
  });

  it("bo‘sh ovozli xabarni yubormaydi", () => {
    const { voice, asked, recognizer } = setup();
    voice.startMessage();
    voice.finish();
    mock.timers.tick(500);
    assert.equal(asked.length, 0);
    assert.equal(voice.getState().mode, null);
    assert.equal(recognizer().aborted, 1);
  });

  it("mikrofon ruxsati bo‘lmasa xabar ko‘rsatib, to‘xtaydi", () => {
    const { voice, recognizer } = setup();
    voice.startCall();
    recognizer().handlers.onError({ code: "not-allowed", fatal: true });
    assert.equal(voice.getState().mode, null);
    assert.match(voice.getState().error ?? "", /ruxsat/);
  });
});
