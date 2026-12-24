# Ovozli AI yordamchi shabloni

Artel chatbotida ishlab chiqilgan ovozli yordamchini boshqa saytga ko‘chirish uchun yo‘riqnoma.
Natija: saytda chat oynasi, mikrofon tugmasi (ovozli xabar), telefon tugmasi (qo‘ng‘iroq), javob
ovozda o‘qiladi, gap bo‘linsa eski ovoz to‘xtaydi.

## 1. Arxitektura

```
Brauzer ── Next.js (frontend) ── /api/ask ── Python FastAPI (/api/ask) ── LLM (OpenRouter) + bilim manbasi
   │
   └─ Web Speech API: mikrofon (STT) va ovoz chiqarish (TTS) faqat brauzerda ishlaydi
```

- **Nutq brauzerda.** Serverda og‘ir model kerak emas, bepul hostingga sig‘adi.
- **Ovozli savol matnli savol bilan bir xil yo‘ldan ketadi.** Backend ovozdan xabardor emas.
- **Telegram bot ixtiyoriy** va alohida ishlaydi (FFmpeg + TinyASR + Gapiring), 6-bo‘limga qarang.

## 2. Nimani ko‘chirish kerak

Ovozli modul **sayt mazmuniga bog‘liq emas**, uni o‘zgartirmasdan nusxalang:

| Fayl | Vazifasi |
| --- | --- |
| `frontend/src/features/speech/engine.ts` | `Recognizer` / `Synthesizer` shartnomasi, `SPEECH_LANG` |
| `.../speech/browser-recognizer.ts` | Web Speech tanish, avto-qayta ishga tushirish, `reset()` |
| `.../speech/browser-synthesizer.ts` | Javobni gaplarga bo‘lib o‘qish |
| `.../speech/voice-conversation.ts` | Holat mashinasi: tinglash, yuborish, o‘qish, gapni bo‘lish |
| `.../speech/use-voice.ts` | React hook |
| `.../speech/voice-conversation.test.ts` | 8 ta test (`npm test`) |
| `.../chat/voice-panel.tsx` + `chat.css` dagi `.mic-button`, `.voice-panel` qismlari | Holat paneli va tugmalar |

`package.json`ga: `"test": "node --test \"src/**/*.test.ts\""`, `tsconfig.json`ga:
`"allowImportingTsExtensions": true`.

## 3. Nimani moslash kerak

| Nima | Qayerda | Eslatma |
| --- | --- | --- |
| Til | `engine.ts` → `SPEECH_LANG` | `uz-UZ`, `ru-RU`, `en-US` |
| Savol-javob shakli | `chat/contract.ts` | `Answer`, `AnswerSource` sayt mazmuniga qarab |
| Backend manzili | `CHATBOT_API_URL` | Node servisida muhit o‘zgaruvchisi |
| Bilim manbasi | backendda | Excel, hujjatlar, katalog (har saytda boshqa) |
| Tizim ko‘rsatmasi (prompt) | backend `openrouter.py` | Sayt mavzusi, ohang, "topilmadi" qoidasi |
| Bog‘lash nuqtasi | `chat-workspace.tsx` | `useVoice(ask)` ga javob matnini qaytaradigan funksiya bering |

### Backend shartnomasi (o‘zgarmasa, frontend ham o‘zgarmaydi)

```
POST /api/ask
{ "question": "...", "history": [ { "question": "...", "answer": "..." } ] }   # history <= 10

200 { "status": "found" | "not_found", "answer": "...", "sources": [...], "usage": {...} }
GET /health/live    # 200, hostingdagi ping va health check uchun
```

Boshqa saytda shu shartnomani saqlasangiz, `use-chat.ts` va ovozli modul o‘zgarishsiz ishlaydi.

## 4. Integratsiya qadamlari

1. `features/speech/` papkasini va `voice-panel.tsx` ni nusxalang. Stillarni `chat.css`ga qo‘shing.
2. `use-chat.ts`da `send(question, { supersede: true })` va tarixni `turnsRef`dan yig‘ish mantig‘i bo‘lsin
   (oxirgi 10 ta javoblangan savol-javob). Yangi so‘rov eski so‘rovni bekor qilishi shart.
3. `chat-workspace.tsx`da:
   ```ts
   const voice = useVoice(async (q) => (await send(q, { supersede: true }))?.answer ?? null);
   ```
   Mikrofon tugmasi: tinglayotgan bo‘lsa `voice.finish()`, javob kutayotgan/o‘qiyotgan bo‘lsa
   `voice.stop()`, aks holda `voice.startMessage()`. Telefon tugmasi: `startCall()` / `stop()`.
4. Chat oynasi yopilganda va "yangi suhbat"da `voice.stop()` chaqiring, shunda mikrofon indikatori o‘chadi.
5. `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` tozaligini tekshiring.
6. Brauzerda sinang (7-bo‘lim).

## 5. Render'ga joylash (bepul)

Ikkita alohida xizmat kerak, **Language'ni keyin o‘zgartirib bo‘lmaydi**:

| Xizmat | Language | Root | Build | Start |
| --- | --- | --- | --- | --- |
| Backend | **Python 3** | bo‘sh | `uv sync --frozen && uv cache prune --ci` | `uv run --no-sync uvicorn app.main:create_app --factory --host 0.0.0.0 --port $PORT` |
| Sayt | **Node** | `frontend` | `npm ci && npm run build` | `npm run start` |

- Backend muhit o‘zgaruvchilari: `OPENROUTER_TOKEN`, `OPENROUTER_MODEL`, `PYTHON_VERSION`. Health check: `/health/live`.
- Sayt: `CHATBOT_API_URL` = backend manzili (oxirida `/` yo‘q), `NODE_VERSION=22`.
- **Avval backendni yarating**, keyin saytni. Manzilni qo‘lda yozmang, Render'dan nusxalang
  (`l` va `1` harflari shriftda bir xil ko‘rinadi).
- O‘zgaruvchilar xizmatning o‘z **Environment** bo‘limiga yoziladi. Alohida "Environment Group" yaratsangiz,
  uni xizmatga **ulash** (Link) kerak, aks holda xizmat qiymatlarni ko‘rmaydi.
- Bepul xizmat 15 daqiqada uxlaydi (~50 soniya kechikish). cron-job.org'dan har 10 daqiqada
  `/health/live` ni ping qiling. Bepul soatlar hisob bo‘yicha umumiy, **Billing → Usage**da kuzating.

## 6. Telegram bot (ixtiyoriy)

`app/modules/bot/` va `tests/test_bot.py` ni nusxalang. Talab: Node.js, FFmpeg, `gapiring` paketi,
`frontend/speech-assets` (repoda yo‘q, og‘ir). Ishga tushirish: `python -m app.modules.bot`.
Bot bepul Render tarifiga sig‘maydi (xotira), uni o‘z kompyuteringizda yoki pullik serverda ishlating.

## 7. Qabul sinovi

- [ ] Ikkinchi savolda birinchi savol-javob tarixga kiradi ("Narxi qancha?" oldingi modelni eslaydi).
- [ ] Ovozli xabar: tugma bilan yakunlanadi, javob va manba chatda ko‘rinadi, javob o‘qiladi.
- [ ] Qo‘ng‘iroq: pauzadan keyin (1,2 s) savol o‘zi ketadi.
- [ ] Javob o‘qilayotganda gapirsangiz, eski ovoz to‘xtaydi va yangi savol ketadi.
- [ ] Qo‘ng‘iroqni yopsangiz, brauzer tabidagi mikrofon indikatori o‘chadi.
- [ ] Mikrofon ruxsati rad etilsa, panelda tushunarli xato chiqadi.

## 8. Cheklovlar va o‘rganilgan saboqlar

- **Web Speech API** faqat Chrome/Edge'da ishlaydi, mikrofon uchun HTTPS kerak. Firefox qo‘llamaydi.
  Telegram ichidagi brauzerda (Mini App) ba‘zan ishlamaydi, haqiqiy telefonda sinang.
- Brauzerda o‘zbekcha TTS ovozi ko‘pincha yo‘q: standart ovoz chiqadi. Sifatli ovoz kerak bo‘lsa,
  `Synthesizer` interfeysini server TTS bilan almashtiring (qolgan kod o‘zgarmaydi).
- **Sirlar.** `.env` va tokenlarni repoga, chatga va skrinshotga tushirmang. Ochiq ko‘rinsa, kalitni almashtiring.
- Windows'da `.env` va fayllar CRLF bo‘lishi mumkin: git farqi faqat qator oxiri bo‘lsa, kodga tegmang.
- Repo ichiga boshqa klonni (masalan `chatbot-voice/`) joylamang: IDE uni modul deb oladi va git'ga tushadi.
- Og‘ir model fayllari (`frontend/speech-assets/`) `.gitignore`da bo‘lsin.

## 9. Claude uchun tayyor ko‘rsatma

Yangi saytda shuni yozing (qavslarni to‘ldiring):

> Bu saytga (SAYT NOMI, MAVZUSI) ovozli AI yordamchi qo‘sh. Namuna:
> github.com/azizbek-170/Artel-AI-Chatbot, `docs/ovozli-yordamchi-shabloni.md`.
> Bilim manbasi: (EXCEL / HUJJATLAR / API). Til: (uz-UZ). Backend shartnomasi: `POST /api/ask`.
> `features/speech/` ni o‘zgartirmasdan ko‘chir, `use-chat.ts` va `chat-workspace.tsx` ni shu saytga moslab ulab ber,
> 7-bo‘limdagi qabul sinovlarini o‘tkaz va nima qilayotganingni yozib bor.
