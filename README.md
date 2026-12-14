# KrishiBondhu AI

A smart farming assistant for farmers in Bangladesh, in Bangla and English.

Getting good farming advice is not always easy. Experts can be hard to reach, and much of what is online is written in English or technical language. KrishiBondhu AI ("Farmer's Friend") puts simple, AI-assisted help in one web app that works on both phones and computers.

## Live demo

| | URL |
|---|---|
| **Frontend** | https://cse-4104-7-g-t03-krishibondhu-ai.vercel.app |
| **Backend API** | https://cse4104-7g-t03-krishibondhu-ai.onrender.com |

> ⚠️ The backend runs on Render's free tier. The first request after 15 minutes of inactivity may take up to ~50 seconds to wake up; subsequent requests are fast.

## Features

- **Disease scan:** upload up to **3 crop photos** (camera or gallery), get a likely diagnosis with numbered treatment steps, and chat inline about that specific diagnosis — no page navigation needed. Photos are compressed client-side, uploaded to Cloudinary, and passed to Gemini with chat history for context.
- **AI assistant:** a conversational agricultural advisor that asks clarifying questions like a human expert, remembers chat history, supports Bangla and English, accepts text, voice (Web Speech API), and images, and lets you mark replies as **Helpful / Not Helpful / Flag / Save**.
- **Fertilizer advice:** AI-generated recommendation based on crop, soil, growth stage, and area.
- **Crop recommendation:** AI-generated suggestions based on district, season, and soil.
- **Weather:** current conditions plus a 5-day forecast. Two location methods:
  - **Live GPS** — reverse-geocodes coordinates to a village/thana/district name (e.g. "Nehalpur, Monirampur, Jashore").
  - **Search** — type any village, thana, or district; results come from a geocoding API.
  - Includes C°/F° toggle and an AI-generated farming alert for that day's weather.
  - **Multi-provider fallback:** Open-Meteo (primary, 11 km resolution, no API key) → OpenWeatherMap (if `WEATHER_API_KEY` is set) → wttr.in (key-free last resort). In-memory caching (10 min weather, 1 hour geocode) keeps the free-tier quotas safe.
- **My crops:** add, edit, mark complete, and delete farm records.
- **Reminders:** date-based reminders saved to the database.
- **Saved advice:** save any AI reply; search and delete later.
- **Farming guide:** practical articles with a modal for full text.
- **Accounts:** register, log in, edit profile, upload a profile picture, and secure password reset via Google Authenticator (TOTP).
- **Chat history sidebar:** grouped by Today / Yesterday / Recent.
- **Admin & advisor panel:** user management (suspend / reactivate), flagged AI response review with advisor notes, and a live activity log.
- **Two languages:** full UI toggle between Bangla and English; AI replies are forced into the chosen language regardless of what the user types.
- **Mobile-first UI** with responsive layouts and separate mobile bottom-nav vs desktop top-nav.
- **Robustness:** 404 page, React Error Boundary (no more white-screen crashes), rate limiting, helmet security headers, database indexes, image compression before upload.

## Project status

| Area | Status |
|---|---|
| Backend setup and project structure | ✅ Completed |
| Database (10 MongoDB collections) | ✅ Completed |
| Authentication and authorization (JWT, bcrypt, roles, TOTP reset) | ✅ Completed |
| Core APIs, validation and error handling | ✅ Completed |
| Frontend development and integration | ✅ Completed |
| AI integration (chat, vision, language control) | ✅ Completed |
| Weather (Open-Meteo + OWM + wttr.in fallback, caching, GPS reverse-geocode) | ✅ Completed |
| Profile pictures, reminders, saved advice | ✅ Completed |
| Admin & advisor panel with activity logging | ✅ Completed |
| Deployment (Vercel + Render + MongoDB Atlas) | ✅ Completed |
| Documentation | ✅ Completed |

## Built with

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, react-markdown, lucide-react, browser-image-compression
- **Backend:** Node.js, Express, JWT authentication, bcrypt, helmet, express-rate-limit, multer, otplib, qrcode
- **Database:** MongoDB with Mongoose
- **AI:** Google Gemini API (text + vision), prompt-hardened for Bangla/English, follow-up-question behaviour, conditional pesticide disclaimer
- **Weather:** Open-Meteo (weather + geocoding, no API key) with OpenWeatherMap and wttr.in as fallbacks; Nominatim for reverse geocoding GPS → village/thana name
- **Media:** Cloudinary (disease scan images + profile pictures)
- **Hosting:** Vercel (frontend), Render (backend), MongoDB Atlas (database)

## Project structure

```
.
├── frontend/        React web app
│   ├── src/
│   │   ├── pages/         HomePage, DiseasePage, ChatPage, WeatherPage, MyCropsPage,
│   │   │                  FarmingGuidePage, ProfilePage, AdminPage, SavedAdvicePage,
│   │   │                  FertilizerPage, CropRecPage, RemindersPage, ForgotPasswordPage,
│   │   │                  LoginPage, RegisterPage, NotFoundPage
│   │   ├── components/    ProtectedRoute, ErrorBoundary
│   │   ├── context/       AuthContext, LanguageContext
│   │   └── api/           axios instance with JWT interceptor
│   └── vercel.json        SPA rewrite so deep links don't 404 on refresh
├── backend/         Express API
│   ├── config/        database and Cloudinary configuration
│   ├── models/        Mongoose schemas
│   ├── controllers/   application logic
│   ├── routes/        API routes
│   ├── middleware/    auth, role, rate limit, error handling
│   └── utils/         activity logger and email helper
├── database/        Database design document and ER diagram
├── documentation/   Proposal, SRS, system design, diagrams and backend progress report
├── postman/         Exported API collection
├── design/          UI designs and user flows
└── README.md
```

## Database

Ten collections are in active use:

| Collection | Purpose |
|---|---|
| `users` | Accounts, roles, TOTP secret, profile picture |
| `chatsessions` | One per chat, grouped by date in the sidebar |
| `chatmessages` | Individual messages (text + optional image URL) |
| `farmrecords` | Crop records (add / edit / mark complete / delete) |
| `reminders` | Date-based reminders |
| `savedrecommendations` | Saved advice from the chat |
| `feedbacks` | Helpful / not helpful / flagged responses |
| `diseasescans` | Scan history (image URL, AI analysis) |
| `activitylogs` | Login, suspension, review, flagged events |
| `recommendations` | Optional AI recommendation history |

Foreign keys are ObjectId references. The schema uses required fields, enumerated values, a unique lowercase email, and compound indexes for performance (`user_id + updated_at`, `session_id + created_at`, `user_id + due_datetime`, `is_flagged + review_status`).

## Authentication

- Passwords are hashed with bcrypt before storage.
- Login returns a JWT (valid for 7 days), sent as `Authorization: Bearer <token>`.
- Roles: `FARMER`, `ADVISOR`, `ADMIN`. Admin routes accept `ADMIN` and `ADVISOR` only.
- **Password reset uses Google Authenticator (TOTP)** — the user scans a QR code once from their Profile page, then resets their password by entering the 6-digit code. No email OTP, no SMTP dependency, works on any device.
- Login attempts are rate limited per IP + email.
- Suspended accounts are blocked at login.
- The frontend axios interceptor automatically logs the user out on any `401`.

## API overview

All routes start with `/api`.

| Area | Endpoints |
|---|---|
| **Auth** | `POST /auth/register`, `POST /auth/login`, `PUT /auth/profile`, `POST /auth/profile-picture`, `POST /auth/generate-totp`, `POST /auth/reset-password-totp` |
| **Farm records** | `POST /records`, `GET /records`, `PUT /records/:id`, `DELETE /records/:id` |
| **Reminders** | `POST /reminders`, `GET /reminders`, `PUT /reminders/:id`, `DELETE /reminders/:id` |
| **Chat** | `POST /chat/session`, `GET /chat/sessions`, `POST /chat/message`, `GET /chat/session/:sessionId` |
| **AI** | `POST /ai/chat` (accepts `message`, `history`, `lang`) |
| **Disease** | `POST /disease/scan` (accepts `images` (1–3) or `image` (1), plus `lang` and optional `history`) |
| **Weather** | `GET /weather?city=` or `GET /weather?lat=&lon=` (with `lang`), `GET /weather/search?query=` |
| **Saved advice** | `POST /saved`, `GET /saved`, `DELETE /saved/:id` |
| **Feedback** | `POST /feedback` |
| **Admin** | `GET /admin/users`, `PUT /admin/users/:id/status`, `GET /admin/feedback`, `PUT /admin/feedback/:id`, `GET /admin/logs` |

Errors return JSON with a clear message: `400` invalid input, `401` not authenticated, `403` not allowed, `404` not found, `409` duplicate, `500` server error.

## Weather providers & limits

The weather endpoint tries three providers in order and caches aggressively, so the free-tier quotas stay safe:

1. **Open-Meteo** — primary. 11 km resolution, 5-day forecast, **no API key**. Its free tier is shared per public IP, so heavy usage on Render's shared IPs can occasionally trigger `429 Daily API request limit exceeded`.
2. **OpenWeatherMap** — used automatically if `WEATHER_API_KEY` is set in the environment. 5-day forecast.
3. **wttr.in** — key-free last resort. Returns 2 days of forecast (the free JSON format).

Caching: 10 minutes per rounded coordinate pair for weather, 1 hour for geocoding and reverse geocoding. A single cache entry is reused by every user in the same area.

## Testing the API

Import `postman/CSE4104-7G-T03_APICollection.json` into Postman or Thunder Client. Run **Register** and **Login** first — the collection saves the token automatically for the protected requests.

## Getting started

### What you need

- Node.js 18 or later
- A MongoDB database (local or Atlas)
- A Google Gemini API key (from Google AI Studio — the key format now starts with `AQ.`)
- A Cloudinary account (for disease scan images and profile pictures)
- *(Optional)* An OpenWeatherMap key if you want the OWM weather fallback. Without it, the weather system still works via Open-Meteo + wttr.in.

### 1. Clone the project

```bash
git clone https://github.com/shakib-shahriar-1588/CSE4104-7G-T03-krishibondhu-ai.git
cd CSE4104-7G-T03-krishibondhu-ai
```

### 2. Start the backend

Create `backend/.env`:

```
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=
JWT_SECRET=
GEMINI_API_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
# Optional — used only as a weather fallback if set
WEATHER_API_KEY=
```

Use a long random value for `JWT_SECRET`. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then run:

```bash
cd backend
npm install
npm run dev
```

The API runs at http://localhost:5000.

### 3. Start the frontend

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

Open a second terminal in the project root and run:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

### Admin access

New accounts are farmers by default. To open the admin panel at `/admin`:

1. Register a normal account through the app.
2. In MongoDB Atlas, open the `users` collection, find your document, and change `role` from `FARMER` to `ADMIN` (or `ADVISOR`).
3. Log out and log back in.

**Never commit your `.env` files or API keys.** All secrets live in the Render/Vercel environment variable dashboards.

## Deployment

- **Frontend** → Vercel. `VITE_API_URL` is set to the live Render URL. `frontend/vercel.json` includes a rewrite so that refreshing any route serves `index.html` instead of a 404.
- **Backend** → Render. Environment variables are set in the Render dashboard. `CLIENT_URL` must match the exact Vercel URL for CORS.
- **Database** → MongoDB Atlas. Network Access allows `0.0.0.0/0` so Render's dynamic IPs can connect.

## Team

**CSE4104-7G-T03**

- **Shakib Shahriar** (11230321588), Team Leader — backend, database and AI integration
- **Samia Rahman** (11230321590) — frontend, UI/UX design and deployment
- **Tanusree Mistry** (11230321465) — testing and AI quality check

Documentation is shared by all three members.

## Documentation

- Project reports, diagrams and the backend progress report: `documentation/`
- Database design and ER diagram: `database/`
- API collection: `postman/`
- UI designs and user flows: `design/`

## Course

CSE 4104 – Software Development III, Section 7G
Department of Computer Science and Engineering
Northern University of Business and Technology, Khulna

Course teacher: Md. Riaz Mahmud, Assistant Professor

## A note on AI advice

KrishiBondhu AI gives preliminary, AI-generated guidance. It can be wrong. Please check with an agricultural expert or your local agriculture office before making important decisions, especially about chemicals. The AI only adds a pesticide disclaimer when its advice actually involves chemicals; general advice (watering, soil, planting) is not accompanied by a disclaimer.