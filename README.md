# AL-AZIZ Academy Mock IELTS

## Windows local — eng oson usul

ZIP faylni to‘liq oching va loyiha papkasidagi `START_LOCAL.bat` faylini ikki marta bosing. U dependencylarni, SQLite database va Mock 1–4 ni avtomatik tayyorlaydi, backend/frontendni ishga tushiradi va `http://localhost:5173` manzilini brauzerda ochadi.

Local admin: `admin` / `admin123`.

React + Vite frontend va Node.js + Express backend asosidagi IELTS Mock platforma. Loyiha lokalda SQLite bilan, Railway productionda esa `DATABASE_URL` mavjud bo'lsa PostgreSQL bilan ishlaydi.

## Asosiy funksiyalar

- Cambridge 17 Mock 1–4
- Random active Mock tanlash va admin toggle
- Listening 35 min, Reading 60 min, Writing 60 min
- Listening audio avtomatik boshlanishi va audio pozitsiyasini tiklash
- 6 xonali Recovery Code + xavfsiz student access token
- Autosave: javoblar, timer, Writing matni, current section/part
- Reading: Highlight / Notes / Clear
- Fullscreen exam rejimi
- Listening/Reading avtomatik scoring
- Mock 1–4 uchun alohida Writing prompt bilan OpenAI grading
- Writing overall serverda Task 1 + 2×Task 2 weighting bilan hisoblanadi
- Overall band faqat Listening + Reading + Writing + Speaking to'liq bo'lganda chiqadi
- Admin: Speaking, Candidate ID, Sex, Writing re-grade, statistics
- Certificate PDF + secure QR; QR tasdiqlangach aynan shu PDF ochiladi

## Talablar

- Node.js **20.19+**
- npm
- OpenAI Writing grading uchun `OPENAI_API_KEY`
- Production uchun PostgreSQL tavsiya qilinadi

## Lokal ishga tushirish

PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

Yangi terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Frontend odatda `http://localhost:5173`, backend `http://localhost:4000` da ochiladi. Lokal `.env`da `DATABASE_URL` bo'sh qolsa `backend/db/ielts.db` SQLite bazasi avtomatik yaratiladi.

Lokal development uchun admin default: `admin / admin123`. Bu faqat lokal rejim uchun. Productionda default credential ishlatilmaydi.

## Railway backend + PostgreSQL

Railway service root directory: `backend`

PostgreSQL database qo'shing. `DATABASE_URL` Railway tomonidan avtomatik beriladi. Quyidagi variable'larni ham qo'ying:

```env
NODE_ENV=production
ADMIN_USERNAME=your_admin_login
ADMIN_PASSWORD=minimum_10_character_password
JWT_SECRET=minimum_32_character_random_secret
OPENAI_API_KEY=sk-...
FRONTEND_URL=https://YOUR-SITE.netlify.app
PUBLIC_APP_URL=https://YOUR-SITE.netlify.app
```

`PUBLIC_APP_URL` QR ichiga yoziladi. Noto'g'ri bo'lsa QR localhost yoki eski domenni ochadi.

Railway start command:

```text
npm start
```

`prestart` Mock 1–4 seedlarini tekshiradi/to'ldiradi. Server ishga tushishda har bir built-in testda Listening va Reading 1–40 savollar hamda answer key mavjudligini tekshiradi.

### PostgreSQL SSL muammosi bo'lsa

Faqat sizning PostgreSQL serveringiz SSL ishlatmasligi aniq bo'lsa:

```env
PGSSLMODE=disable
```

Railway uchun odatda bu kerak emas.

## Netlify frontend

Repo rootdan deploy qilsangiz `netlify.toml` build konfiguratsiyasidan foydalanadi. Netlify environment variable:

```env
VITE_API_URL=https://YOUR-BACKEND.up.railway.app
```

Trailing slash qo'ymang.

## Security o'zgarishlari

Student `attempt_id` endi o'zi yetarli emas. Start yoki Recovery'dan keyin server uzun random access token beradi; progress, autosave, Listening/Reading submit va Writing submit `X-Attempt-Token` bilan himoyalanadi. Recovery code orqali qayta kirilganda token yangilanadi.

Productionda `ADMIN_USERNAME`, kuchli `ADMIN_PASSWORD` va kamida 32 belgili `JWT_SECRET` majburiy. Admin login va recovery code endpointlarida brute-force rate limit mavjud.

## Writing scoring

Backend Mock raqamiga qarab tegishli Task 1 va Task 2 promptni AI'ga yuboradi. AI faqat Task 1/Task 2 bandlarini qaytaradi. Yakuniy Writing band server tomonidan hisoblanadi:

```text
(Task 1 + Task 2 × 2) / 3
```

Natija 0.5 bandga round qilinadi.

## Certificate oqimi

1. Student Writingni tugatadi.
2. Admin Speaking band, Candidate ID va Sex kiritadi.
3. Listening, Reading, Writing, Speaking va Overall tayyor bo'lgandagina certificate release qilinadi.
4. PDF ichidagi QR `/verify/<secure-token>` manzilini ochadi.
5. Token serverda tekshiriladi va verified PDF avtomatik ochiladi.

## Muhim fayllar

```text
backend/db/database.js          SQLite/PostgreSQL adapter + schema/migrations
backend/db/writingGrader.js     Mock 1–4 Writing prompts + AI grading
backend/db/bandScore.js         band calculations
backend/routes/attempts.js      attempt security, autosave, scoring, certificate
backend/db/integrityCheck.js    40+40 question/answer validation
frontend/src/api/client.js      admin + student auth headers
frontend/src/pages/*Test.jsx    exam flow/timers
frontend/src/components/TextAnnotationToolbar.jsx
```

## Tekshiruv

Deploydan keyin:

```text
GET /api/health
```

`status: ok` qaytishi kerak. Keyin bitta testni Start → Listening → Reading → Writing → Admin Speaking/Candidate → Release Certificate → QR orqali tekshirib chiqing.

## Exam fullscreen / chiqishni cheklash

Test sahifalari browser Fullscreen API orqali ishlaydi. Start va recovery'dan keyingi Continue tugmasi fullscreen'ni ishga tushiradi. Test davomida:

- browser yuqori/pastki paneli fullscreen rejimida yashiriladi;
- browser Back, refresh, Ctrl+W/Ctrl+L kabi oddiy chiqish hotkeylari best-effort bloklanadi;
- tab/window'dan chiqib qaytilsa fullscreen overlay chiqadi va testni davom ettirish uchun qayta fullscreen talab qilinadi;
- sahifani yopish/reload qilishda browser warning ko'rsatadi;
- autosave sabab javoblar va vaqt saqlanadi.

Brauzer xavfsizlik qoidalari sabab sayt `Esc`, `Alt+Tab`, Windows tugmasi yoki operatsion tizim orqali browserni yopishni 100% bloklay olmaydi. To'liq kiosk blokirovka kerak bo'lsa kompyuterning browser/OS kiosk rejimi ham yoqilishi kerak.

## Studentga javob kaliti ko'rsatilmaydi

Listening + Reading + Writing tugagach student sahifasiga `correct_answer` yoki answer-key yuborilmaydi. Student public questions API ham `correct_answer` maydonini bermaydi. To'g'ri javoblar faqat backend scoring va admin detail uchun saqlanadi.
