---
name: ovozli-yordamchi
description: Sayt yoki Telegram botga ovozli AI yordamchi qo‘shadi (mikrofon, qo‘ng‘iroq, javobni ovozda o‘qish, gapni bo‘lish, 10 navbat tarix). Foydalanuvchi "ovozli yordamchi", "ovozli chat", "gapiradigan AI", "voice assistant" yoki botga ovozli xabar qo‘shishni so‘rasa ishlating.
argument-hint: "[sayt | bot | ikkalasi] [loyiha yo‘li]"
---

# Ovozli yordamchi

Artel chatbotida sinalgan ovozli yordamchini boshqa loyihaga ko‘chiradi. Javoblarni **o‘zbek tilida** yozing.
Argument: `sayt`, `bot` yoki `ikkalasi`, ixtiyoriy ravishda loyiha yo‘li. Berilmasa, loyihani o‘qib o‘zingiz aniqlang
(`next.config.*` bo‘lsa sayt, `aiogram` bo‘lsa bot) va faqat noaniq bo‘lsa so‘rang.

Tayyor kod shu papkada (`templates/`), batafsil yo‘riqnoma `reference.md`da. Fayllarni **nusxalang va moslang**,
noldan yozmang. Nima qilayotganingizni qisqa yozib boring, har qadamda ruxsat so‘ramang.

## 0. Avval loyihani o‘qing

1. Qanday stack: Next.js / React? Python backend? aiogram bot?
2. Savol-javob qayerdan keladi? Mavjud chat bormi (`use-chat`, `/api/ask`)? Bilim manbasi nima?
3. Til (`uz-UZ`, `ru-RU`, `en-US`). Sayt manzili HTTPS bo‘ladimi (mikrofon uchun shart).
4. Chatning mavjud tuzilmasini buzmang. Ovoz **qo‘shimcha qatlam**: savol matnli chat bilan bir xil yo‘ldan ketadi.

## 1. Sayt (React / Next.js)

1. `templates/web/speech/*` ni loyihadagi `features/speech/` ga nusxalang (testi bilan). `SPEECH_LANG`ni tilga moslang.
2. `templates/web/chat/voice-panel.tsx` va `voice.css` ni chat papkasiga qo‘shing (stillarni loyiha o‘zgaruvchilariga moslang).
3. Chat hook'ida (`use-chat`) bo‘lishi shart: yangi so‘rov eskisini bekor qiladi (`supersede`), tarix **faqat javoblangan** oxirgi 10 ta savol-javobdan yig‘iladi, `send()` javob matnini qaytaradi. Yo‘q bo‘lsa, `reference.md` 4-bo‘limiga qarab qo‘shing.
4. Chat oynasida `useVoice(ask)` ni ulang: mikrofon tugmasi (`finish` / `stop` / `startMessage`), telefon tugmasi (`startCall` / `stop`), `<VoicePanel>`.
5. Oyna yopilganda va "yangi suhbat"da `voice.stop()` chaqiring.
6. `package.json`ga `"test": "node --test \"src/**/*.test.ts\""`, `tsconfig.json`ga `"allowImportingTsExtensions": true`.
7. Tekshiring: typecheck, lint, `npm test`, `build`.

## 2. Telegram bot (aiogram 3)

1. `templates/bot/*` ni `app/modules/bot/` ga, `test_bot.py` ni `tests/` ga nusxalang. Bog‘liqliklar: `aiogram>=3.13`, `aiosqlite>=0.20`.
2. `handlers.py` dagi `faq.execute(question, history)` chaqiruvini loyihaning savol-javob funksiyasiga moslang
   (natija `answer` va `sources` bo‘lsin). `speech.py` va `pronunciation.py` ni tilga va mahsulot kodlariga moslang.
3. Ovozli xabar oqimi: 60 soniya / 2 MB limit, FFmpeg bilan 16 kHz, TinyASR (`recognizer.cjs`), savol matnli oqim bilan bir xil,
   **avval matnli, keyin ovozli javob**, `/reset` tarixni tozalaydi, ovoz xatosida matn baribir yuboriladi.
4. Talablar: Node.js 22+, FFmpeg PATH'da, `gapiring` paketi, `frontend/speech-assets/assets/{stt,tts}` modellari.
   Modellar og‘ir va repoga **kirmaydi**: `.gitignore`ga `frontend/speech-assets/` qo‘shing.
5. Ishga tushirish: `python -m app.modules.bot`. `TELEGRAM_BOT_TOKEN` faqat `.env`da.

## 3. Qabul sinovi (hammasi o‘tmaguncha tugatmang)

- Ikkinchi savolda birinchi savol-javob tarixga kiradi.
- Ovozli xabar: tugma bilan yakunlanadi, javob va manba chatda, javob matni o‘qiladi (botda avval matn, keyin ovoz).
- Qo‘ng‘iroq: pauzadan keyin (1,2 s) savol o‘zi ketadi.
- Javob o‘qilayotganda gapirilsa, eski ovoz to‘xtaydi va yangi savol ketadi.
- Qo‘ng‘iroq yopilsa, mikrofon indikatori o‘chadi.
- Bot: uzun ovoz rad etiladi, `/reset` ishlaydi, 10 navbatdan eskisi tushib qoladi.

Sandbox'da haqiqiy mikrofon va Telegram yo‘q: sinovni soxta (fake) recognizer/synthesizer va soxta Telegram sessiyasi bilan
o‘tkazing va **nima haqiqiy qurilmada tekshirilmaganini** foydalanuvchiga ochiq ayting.

## 4. Xavfsizlik va joylash

- Token va kalitlarni (`OPENROUTER_TOKEN`, `TELEGRAM_BOT_TOKEN`) kodga, commit'ga va chatga yozmang. Ular faqat `.env` va hosting muhit o‘zgaruvchilarida.
- Render'da ikki xizmat: backend **Python 3**, sayt **Node** (Language keyin o‘zgarmaydi). Avval backend, keyin sayt
  (`CHATBOT_API_URL`). Aniq qiymatlar `reference.md` 5-bo‘limida. Manzilni qo‘lda yozmang, Render'dan nusxalang.
- Bepul tarifda bot (STT/TTS) xotiraga sig‘maydi, uni kompyuterda yoki pullik serverda ishlating.
- Web Speech API faqat Chrome/Edge'da ishlaydi va HTTPS talab qiladi. Telegram Mini App ichida ishlamasligi mumkin.
- Commit yoki PR'ni faqat foydalanuvchi so‘rasa oching.
