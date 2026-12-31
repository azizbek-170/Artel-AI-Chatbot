---
name: ai-chatbot
description: Istalgan saytga AI chatbot (FAQ yordamchi) qo‘shadi va Render'ga joylaydi. Excel/jadvaldagi ma‘lumotdan javob beradi, manbani ko‘rsatadi, suhbat tarixini saqlaydi. Foydalanuvchi "saytga AI chat qo‘sh", "chatbot yarat", "FAQ bot", "yordamchi chat" yoki chatbotni deploy qilishni so‘rasa ishlating.
argument-hint: "[sayt yo‘li yoki mavzusi]"
---

# AI chatbot qo‘shish

Artel saytida sinalgan chatbotni boshqa saytga ko‘chiradi: **Next.js chat oynasi** + **FastAPI backend** + **OpenRouter** modeli +
**Excel (FAQ) bilim manbasi**. Javob faqat jadvaldagi ma‘lumotdan beriladi va manba (katak manzili, havola) ko‘rsatiladi.
Javoblarni **o‘zbek tilida** yozing. Nima qilayotganingizni qisqa yozib boring, har qadamda ruxsat so‘ramang.
Ovoz (mikrofon, qo‘ng‘iroq) kerak bo‘lsa, chatbot tayyor bo‘lgach `/ovozli-yordamchi` skill'ini ishlating.

Tayyor kod `templates/` ichida: `backend/` (FastAPI, Excel o‘qish, OpenRouter, testlar, `start.py`) va `frontend/`
(`api-ask`, `api-health` marshrutlari, `chat/` komponentlari, `package.json`). Fayllarni **nusxalang va moslang**.

## 0. Avval saytni o‘qing

1. Sayt stacki: Next.js / React / oddiy HTML / boshqa? Frontend papkasi qayerda?
2. Chatbot nima haqida javob berishi kerak (mahsulotlar, narxlar, xizmat, kafolat)? Ma‘lumot qayerda (Excel, sayt, hujjat)?
3. Til va ohang. Sayt dizayn ranglari (`chat.css` ni moslash uchun).
4. Mavjud sayt tuzilmasini buzmang: chat alohida komponent, bitta tugma bilan ochiladi.

## 1. Bilim manbasi

Namuna: `templates/backend/data/example-faq.xlsx`. `FAQ` varag‘i, sarlavhalar **B5:J5**:
`ID, Tur, Model, Kalit so‘zlar, Savol, Operator javobi, Rasmiy manba, Bo‘lim, Tekshirilgan sana`, ma‘lumot 6-qatordan (500 gacha).
Javob `G` ustunida, havola `H` ustunida. Foydalanuvchining ma‘lumotini shu shaklga keltiring. ID'lar yagona bo‘lsin.
Manba Excel bo‘lmasa, `excel.py` dagi `read_faq()` ni almashtiring, qaytariladigan `FaqRow` shakli o‘zgarmasin.

## 2. Backend (Python 3.11–3.14, uv)

1. `templates/backend/` dan nusxalang: `app/`, `tests/test_api.py`, `start.py`, `pyproject.toml`, `env.example`, `profiles/`, `data/`.
2. Moslang: `openrouter.py` dagi tizim ko‘rsatmasi ("Artel mahsulotlari bo‘yicha...") yangi sayt mavzusiga; `main.py` dagi sarlavha;
   `settings.py` dagi fayl yo‘llari.
3. Shartnoma (o‘zgartirmang, frontend shunga tayanadi):
   `POST /api/ask {question (<=500), history[<=10 {question, answer}]}` → `{status: found|not_found, answer, sources[], usage}`,
   `GET /health` (Excel o‘qilsa 200, bo‘lmasa 503), `GET /health/live` (har doim 200).
4. `.env`: `OPENROUTER_TOKEN`, `OPENROUTER_MODEL`. Kalit **hech qachon** kodga va git'ga tushmasin (`.gitignore`da `.env`).
5. Tekshiring: `uv run --locked pytest -q`, `uv run --locked ruff check`. Testlarda OpenRouter soxta, kalit kerak emas.

## 3. Frontend (Next.js 16, React 19)

1. `templates/frontend/` dan nusxalang: `api-ask/route.ts` → `src/app/api/ask/route.ts`, `api-health/route.ts` → `src/app/api/health/route.ts`,
   `chat/*` → `src/features/chat/`. Bog‘liqliklar: `zod`, `server-only`, `lucide-react` (qolgan skriptlar `package.json`da).
2. `chat-workspace.tsx` ni sahifaga qo‘shing (`<ChatWorkspace />`). Unda ovozli rejim (`useVoice`, `VoicePanel`) ulangan bo‘lishi mumkin.
   Ovoz kerak bo‘lmasa, shu import va tugmalarni olib tashlang yoki `/ovozli-yordamchi` shablonini to‘liq ishlating.
3. Moslang: matnlar ("Artel yordamchisi", `aria-label`), `quick-questions.tsx` dagi tez savollar, `chat.css` ranglari.
4. Server marshruti backendni `CHATBOT_API_URL` orqali chaqiradi (standart `http://127.0.0.1:8013`). Brauzer faqat saytga murojaat qiladi,
   shuning uchun CORS sozlash shart emas.
5. Tekshiring: `npm run typecheck`, `npm run lint`, `npm run build`.

## 4. Mahalliy ishga tushirish

`uv run --no-project start.py` ikki servisni birga ko‘taradi (API 8013, sayt 3000). Birinchi sovuq ishga tushish sekin bo‘lishi mumkin
(60 soniyalik kutish tugasa, qayta urinib ko‘ring). Savol: "HD-316FN necha litr?" kabi Excel'dagi savol bilan sinang,
ikkinchi savolda ("Narxi qancha?") oldingi model eslab qolinishi kerak.

## 5. Render'ga joylash (bepul)

**Ikkita alohida xizmat** kerak. **Language yaratilgandan keyin o‘zgarmaydi**, shuning uchun avval to‘g‘ri tanlang:

| Xizmat | Language | Root | Build | Start |
| --- | --- | --- | --- | --- |
| Backend | **Python 3** | bo‘sh | `uv sync --frozen && uv cache prune --ci` | `uv run --no-sync uvicorn app.main:create_app --factory --host 0.0.0.0 --port $PORT` |
| Sayt | **Node** | `frontend` | `npm ci && npm run build` | `npm run start` |

1. **Avval backend.** Muhit o‘zgaruvchilari: `OPENROUTER_TOKEN`, `OPENROUTER_MODEL`, `PYTHON_VERSION=3.14`. Health Check Path: `/health/live`.
   Qiymatlarni **xizmatning o‘z Environment** bo‘limiga yozing. Alohida "Environment Group" yaratsangiz, uni xizmatga **ulamasangiz**
   qiymatlar ko‘rinmaydi (xato: `openrouter_token Field required`).
2. Backend `/health` da `{"status":"ok"}` bergach, **sayt**: `CHATBOT_API_URL` = backend manzili (oxirida `/` yo‘q), `NODE_VERSION=22`.
3. Branch odatda `main`. Manzilni qo‘lda yozmang, Render'dan **nusxalang** (`l` va `1` shriftda bir xil ko‘rinadi).
   `.onrender.com` manzili xizmat yaratilganda qotadi, nomni o‘zgartirsangiz ham manzil o‘zgarmaydi.
4. **Uxlash.** Bepul xizmat 15 daqiqada uxlaydi (~50 soniya kechikish). cron-job.org'dan har 10 daqiqada kichik manzilni ping qiling:
   backend `/health/live`, sayt `/api/health`. Bosh sahifani ping qilmang: javob katta bo‘lib `output too large` xatosi chiqadi.
5. **Soat limiti.** Bepul soatlar hisob bo‘yicha umumiy (~750, Billing → Usage'da tekshiring). Bir nechta doim uyg‘oq xizmat uni tez tugatadi.
   Faqat backendni ping qilish ham yetadi.

## 6. Qabul sinovi (hammasi o‘tmaguncha tugatmang)

- Excel'dagi savolga to‘g‘ri javob va manba (katak, havola) chatda ko‘rinadi.
- Ikkinchi savol oldingi savol-javobni eslab javob beradi, "Yangi suhbat" tarixni tozalaydi.
- Jadvalda yo‘q savolga `not_found` va o‘ylab topilmagan, tushunarli javob.
- Backend o‘chiq bo‘lsa chat "Hozir javob olib bo‘lmadi" deydi, sahifa qulamaydi.
- Render'dagi ikkala xizmat **Deployed**, sayt chat javob beradi.

## 7. Xavfsizlik

- `OPENROUTER_TOKEN` va boshqa kalitlarni kodga, commit'ga, chatga yozmang. Foydalanuvchi skrinshotda ochiq qoldirsa, kalitni almashtirishni tavsiya qiling.
- Repoga `.env`, `.venv`, `node_modules` kirmasin. Repo ommaviy bo‘lsa, ichki ma‘lumotli Excel'ni qo‘shmang.
- Commit yoki PR'ni faqat foydalanuvchi so‘rasa oching.
- Sandbox'da haqiqiy OpenRouter va Render yo‘q: sinovni soxta model bilan o‘tkazing va nima haqiqiy muhitda tekshirilmaganini ochiq ayting.
