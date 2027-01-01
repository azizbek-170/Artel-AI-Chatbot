# Codify · Artel katalogi va FAQ chati

Vitrina Next.js’da ishlaydi. Pastki o‘ngdagi robotcha chatni ochadi. FastAPI Excel’dagi ma’lumotni modelga yuboradi va javob bilan birga manbalarni qaytaradi.

## Ishga tushirish

Python 3.11–3.14, `uv` va Node.js 22+ kerak. `env.example` faylidan `.env` nusxasini yarating va `OPENROUTER_TOKEN` qiymatini kiriting. So‘ng loyiha ildizida ishga tushiring.

```powershell
uv run --no-project start.py
```

[Saytni oching](http://127.0.0.1:3000) va **HD-316FN necha litr?** deb so‘rang. Javobda **243 litr** va `FAQ!G6:H6` chiqadi. **Ctrl+C** ikki servisni to‘xtatadi.

## Kodni qayerdan o‘qish kerak?

| Fayl | Nima qiladi? |
| --- | --- |
| [api.py](app/modules/faq/api.py) | Chatdan savolni oladi va javobni JSON qilib qaytaradi. |
| [service.py](app/modules/faq/service.py) | Jadvalni o‘qiydi, modeldan javob oladi va unga Excel manbalarini biriktiradi. |
| [excel.py](app/modules/faq/excel.py) | Excelni ochadi, satrlarni tekshiradi va har bir javobning katak manzilini yozadi. |
| [schemas.py](app/modules/faq/schemas.py) | Savol, Excel satri va javobda qaysi maydonlar borligini belgilaydi. |
| [openrouter.py](app/modules/faq/openrouter.py) | Modelga yuboriladigan xabarlarni yig‘adi, javob IDlarini tekshiradi va token hisobini oladi. |
| [main.py](app/main.py) | FastAPI, OpenRouter klienti va FAQ xizmatini ulaydi. |

Excelni o‘qishdan boshlash uchun `excel.py`dagi `read_faq()`ni oching. Keyin `service.py`dagi `execute()` va `openrouter.py`dagi `build_messages()`ni o‘qing. So‘nggi funksiya jadval va suhbat xabarlaridan modelga yuboriladigan kontekstni tayyorlaydi.

## Excel bilan mashq

1. Fayl [data/artel-faq.xlsx](data/artel-faq.xlsx). `FAQ` varag‘ida javob `G` ustunida, havola `H` ustunida turadi.
2. Nusxa oling va `FAQ_EXCEL_PATH`da nusxa yo‘lini ko‘rsating. `G6` katagini tahrirlab saqlang.
3. Savolni qayta yuboring. Backend Excelni har safar o‘qiydi, shuning uchun yangi matn darhol keladi. Satrni ko‘chirsangiz, katak manzili ham yangilanadi.
4. **Narxi qancha?** deb davom eting. Model ikkinchi savolni oldingi model kodi bilan bog‘lash uchun suhbat tarixini oladi.

`GET /health` Excelni o‘qib bo‘lsa `200`, muammo bo‘lsa `503` qaytaradi. `GET /health/live` server HTTP so‘roviga javob bera olishini bildiradi.

## OpenRouter va suhbat konteksti

Modelni `.env` dagi `OPENROUTER_MODEL` bilan almashtiring. Model javob va unga asos bo‘lgan satr IDlarini qaytaradi. Manba havolalari Excel’dan olinadi. Suhbat brauzerda (`localStorage`) saqlanadi va yangi suhbat boshlanganida tozalanadi.

Har bir so‘rovda kontekst qayta yig‘iladi. Avval yo‘riqnoma va Excel’dagi `FAQ!B6:J500` oralig‘idan o‘qilgan satrlarning ID, tur, model, savol va javob maydonlari beriladi. Keyin oldingi savollar `user`, javoblar `assistant` xabari sifatida qo‘shiladi. Oxirida yangi savol yuboriladi. Jadval fayli o‘zi yuborilmaydi, Python uni matnga aylantiradi. IDlar Excel’dagi manbani ko‘rsatish uchun ishlatiladi.

Modelga savolga mos ko‘pi bilan 40 ta satr yuboriladi (`FAQ_MAX_ROWS`, `0` — butun jadval). Tanlash [search.py](app/modules/faq/search.py)da so‘zlar va model kodiga qarab bajariladi; hech narsa mos kelmasa, butun jadval ketadi. “Nechta model bor?” kabi savollarda model faqat tanlangan satrlarni ko‘radi. Nazorat savollari [eval_questions.json](tests/eval_questions.json)da. Tarix 10 ta savol-javob bilan cheklangan, undan oldingi xabarlar modelga uzatilmaydi. Bu qisqartirish xulosa yaratmaydi. Sayt javobni `POST /api/ask/stream` orqali oqim bilan oladi, bot esa `POST /api/ask`dagi kabi to‘liq javob kutadi.

`frontend/.env.local`ga `NEXT_PUBLIC_SHOW_TOKEN_USAGE=1` yozsangiz, har bir AI javobi ostida **Token sarfi** chiqadi. Kirish — so‘rovga kirgan tokenlar, model javobi — hosil qilingan tokenlar, jami esa umumiy hisob. Kontekstga yo‘riqnoma, jadval, tarix, joriy savol va Instructor qo‘shgan format ko‘rsatmalari kiradi. Modelga qarab javob tokenlariga ichki fikrlash tokenlari ham kirishi mumkin. Instructor qayta urinsa, urinishlarning tokenlari yig‘iladi. Token hisobini provayder qaytaradi.

## Tekshiruv

```powershell
uv run --locked pytest -q
uv run --locked ruff check app tests lab_sdk.py start.py
```

[test_api.py](tests/test_api.py) chat javobi, Excel o‘zgarishi, health, suhbat tarixi va token hisobini tekshiradi. Testlarda OpenRouter javobi taqlid qilinadi, shuning uchun API kaliti kerak emas.

## So‘rov limiti

Model xarajatini himoya qilish uchun uchta chegara bor: saytda bitta IP’ga daqiqada 15 ta (`RATE_LIMIT_PER_IP`, `frontend/.env.local`), backend’da hammaga jami 60 ta (`RATE_LIMIT_PER_MINUTE`), botda bitta chatga 10 ta. Limitdan oshsa sayt va API `429` qaytaradi. Hisob xotirada turadi va server qayta yoqilganda tozalanadi.

IP `X-Forwarded-For` sarlavhasidan olinadi, shuning uchun sayt ishonchli reverse proxy ortida turishi, FastAPI porti esa tashqariga ochilmasligi kerak. Kunlik xarajatni cheklash uchun OpenRouter’da kalitga kredit limiti qo‘ying.

## Ovozli rejim

Chatda ikki ovozli rejim bor. Ikkalasi ham brauzerda ishlaydi, backend o‘zgarmagan.

- **Ovozli xabar** (mikrofon tugmasi): gapiring va to‘xtatish tugmasini bosing. Savol matnli chat bilan bir xil yo‘ldan ketadi, javob va Excel manbasi chatda ko‘rinadi, javob matni o‘qib beriladi.
- **Qo‘ng‘iroq** (sarlavhadagi telefon tugmasi): savol 1,2 soniya jimlikdan keyin avtomatik yuboriladi. Javob o‘qilayotganda gapirsangiz, eski ovoz to‘xtaydi va yangi savol olinadi.

| Fayl | Nima qiladi? |
| --- | --- |
| [voice-conversation.ts](frontend/src/features/speech/voice-conversation.ts) | Tinglash, yuborish, o‘qish va gapni bo‘lish holatlari. Dvigatelga bog‘liq emas. |
| [engine.ts](frontend/src/features/speech/engine.ts) | `Recognizer` va `Synthesizer` shartnomasi. Mahalliy TinyASR/Gapiring workerlari shu interfeyslarni bajarsa, boshqa kod o‘zgarmaydi. |
| [browser-recognizer.ts](frontend/src/features/speech/browser-recognizer.ts), [browser-synthesizer.ts](frontend/src/features/speech/browser-synthesizer.ts) | Hozirgi dvigatel: brauzerning Web Speech API’si (Chrome/Edge, `uz-UZ`). |
| [use-voice.ts](frontend/src/features/speech/use-voice.ts) | Holat mashinasini React’ga ulaydi. |

Testlar: `cd frontend && npm test`.

## Deploy (Docker)

`.env`ga `OPENROUTER_TOKEN` va `DOMAIN` yozing, domen DNS’ini serverga yo‘naltiring, so‘ng:

```bash
docker compose up -d --build
```

Tashqariga faqat Caddy (80/443, HTTPS) ochiladi. Har push’da [CI](.github/workflows/ci.yml) test, lint va build’ni tekshiradi.

### Bepul hosting: Render + Vercel

1. OpenRouter’da alohida kalit yarating va unga kredit limiti qo‘ying.
2. [Render](https://render.com): **New → Blueprint**, shu repo. So‘ralganda `OPENROUTER_TOKEN`ni kiriting. Tayyor bo‘lgach `https://<backend>/health` `ok` qaytarishi kerak.
3. [Vercel](https://vercel.com): **Add New → Project**, shu repo, **Root Directory** — `frontend`. Environment Variables: `CHATBOT_API_URL=https://<backend>` va `SITE_URL=https://<front>`.
4. Saytni ochib savol bering.

Bepul tarifda backend uxlab qoladi, birinchi javob sekin keladi yoki xato beradi (qayta urinish yordam beradi). Vercel’da IP bo‘yicha limit har bir server nusxasida alohida sanaladi, backend manzili esa ochiq turadi, shuning uchun asosiy himoya — umumiy limit va kalitdagi kredit limiti.

## Telegram bot

Bot shu FAQ xizmatidan foydalanadi: matnli xabarga matn, ovozli xabarga avval matn, keyin ovozli javob qaytaradi. Suhbat tarixi oxirgi 10 ta savol-javob bilan SQLite’da saqlanadi, `/reset` uni tozalaydi.

1. `.env`ga `TELEGRAM_BOT_TOKEN` qiymatini yozing. Mini App tugmasi kerak bo‘lsa, `TELEGRAM_MINI_APP_URL` (faqat HTTPS) ham qo‘shing.
2. PATH’da Node.js va FFmpeg bo‘lishi kerak. Ovoz modellari `frontend/speech-assets/assets/stt` va `.../tts` papkalarida turadi (repoda yo‘q, o‘lchami katta).
3. Gapiring TTS paketi: `uv sync --group voice`.
4. Ishga tushirish: `uv run --group voice python -m app.modules.bot`

Ovoz modellari yoki FFmpeg topilmasa, bot faqat matn bilan ishlayveradi.

| Fayl | Nima qiladi? |
| --- | --- |
| [handlers.py](app/modules/bot/handlers.py) | Xabar qabul qiladi: 60 soniya va 2 MB limit, FAQ chaqiruvi, matn va ovozli javob. |
| [speech.py](app/modules/bot/speech.py) | FFmpeg bilan 16 kHz PCM, Node.js’dagi TinyASR (`recognizer.cjs`), Gapiring TTS, OGG/Opus. |
| [pronunciation.py](app/modules/bot/pronunciation.py) | Model kodlarini (HD-316FN) ovozda to‘g‘ri o‘qilishi uchun harf va raqamlarga ochadi. |
| [history.py](app/modules/bot/history.py) | Chat bo‘yicha oxirgi 10 ta savol-javob. |

Testlar Telegram’ga chiqmaydi: [test_bot.py](tests/test_bot.py).
