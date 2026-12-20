# Pi Local Quest — Pi Next Hackathon MVP (v1.2)

> **Tiny π bounties. Local goods & skills. KYC-verified Pioneers only. Two-way Pi escrow.**

**Pi Local Quest** is a neighbourhood quest and marketplace app built for **Pi Network's "Pi Next" hackathon**. KYC-verified Pioneers post small real-world or digital tasks — a local check, a translation, a photo, a quick favour — and lock a tiny Pi reward (`0.2 – 20 π`) in escrow; another Pioneer completes it, submits proof, and gets paid in Pi the moment the requester presses **Approve & Release**. Neighbours can also **list used goods and skills for sale** through **buyer-funded Pi escrow**: the buyer pays into escrow when reserving, and the seller is paid (minus the 5% platform fee) when the buyer confirms delivery. Both sides can then leave a **Verified Escrow Review** that updates the other Pioneer's rating and trust score.

- **Global English UI**, mobile-first (optimised for the Pi Browser at 390 × 844), clean centred layout on desktop.
- **Pi SDK integrated** (`Pi.init`, `Pi.authenticate`, `Pi.createPayment` + server approval/completion).
- **Demo Pioneer Mode** — outside Pi Browser every feature (post, pay, submit proof, approve, wallet) works end-to-end against a demo wallet, so judges and reviewers can try the whole product in any browser.

---

## Screenshots (390 × 844, 2× DPR)

| Quest Feed | Quest Detail · Approve & Release |
| --- | --- |
| ![Quest Feed](screenshots/preview.png) | ![Quest Detail](screenshots/detail.png) |

| Post Quest | Pi Payment sheet (Demo) |
| --- | --- |
| ![Post Quest](screenshots/post.png) | ![Payment sheet](screenshots/payment_sheet.png) |

| My Wallet | Privacy Policy |
| --- | --- |
| ![Wallet](screenshots/wallet.png) | ![Privacy](screenshots/privacy.png) |

More: [`screenshots/feed_full.png`](screenshots/feed_full.png) (full feed), [`screenshots/approve_sheet.png`](screenshots/approve_sheet.png) (approval confirmation), [`screenshots/quest_form.png`](screenshots/quest_form.png) (open quest + Submit Proof form).

The original logo is at [`public/logo.svg`](public/logo.svg) / [`public/logo.png`](public/logo.png) (1024 px master: `downloads/pi_local_quest_logo.png`).

---

## Features

### Quest Feed (`/`)
- Hero summary: open quests & listings, π locked in escrow, countries.
- **Type tabs**: `All`, `Quests & Help`, `Used Goods`, `Skills`.
- **Category filter**: `Local Check`, `Translation`, `Photo`, `Quick Task`, `Used Goods`, `Skill & Talent`.
- **Status filter**: `Open`, `In Review`, `Escrow Locked`, `Completed` with live counts.
- Full-text **search** across titles, descriptions, places, languages and usernames.
- Quest/listing cards show category, status, urgency, reward or price in π, region, language, estimated time, **KYC Verified** badge, **Trust Score** and poster.
- 13 realistic seed items (8 quests + 5 used-goods/skill listings: Sony WH-1000XM5, 30-minute Korean conversation practice, bicycle tune-up, Switch Lite in escrow, completed camping stove with reviews) from Pioneers around the world.

### Post Quest or List Item / Skill (`/post`)
- Top toggle: **Post a Quest (Bounty)** vs **List Item / Skill (Escrow Sale)**.
- Quests: reward `0.2 – 20 π` locked in escrow at posting (Demo or `Pi.createPayment`).
- Listings: free to publish — no payment is taken at posting; the listing goes straight to the feed and the buyer pays into escrow later.
- Title, detailed description, category tiles, region/city, language, price/reward `0.2 – 20 π` (number input + slider + quick chips), estimated effort / meetup time (`5 min – 1 hr`).
- Live **escrow summary** showing the 5% platform fee, what the other side receives, and what you pay today.

### Quest Detail, Two-Way Escrow & Reviews (`/quest/:id`)
- Full description, facts grid (location, language, effort, deadline/availability), seller/requester card with KYC badge, trust-score bar and rating, and (for listings) the buyer card once bought.
- **Quest · Open (not your quest)** → *Submit Proof* form: result text + photo (file upload up to 3.5 MB or a public image URL) with live preview.
- **Quest · Open (your quest)** → escrow status + (Demo mode) **“Demo: simulate a Pioneer submission”**.
- **Quest · In Review** → proof card + **Approve & Release π** with a confirmation sheet showing the 5% platform-fee breakdown.
- **Listing · Open (not the seller)** → **Buy with Pi Escrow**: breakdown, then a Pi escrow sheet (Demo simulation or `Pi.createPayment` → `POST /api/quests/:id/reserve`) locking the buyer's π and moving the listing to **Escrow Locked**.
- **Listing · Open (the seller)** → (Demo mode) **Simulate Escrow Purchase** so one person can try the whole listing loop.
- **Listing · Escrow Locked** → **Confirm & Release Pi** for the buyer (`POST /api/quests/:id/confirm-delivery`), releasing the price minus the 5% platform fee to the seller; Demo sellers get **Demo: simulate buyer confirmation**.
- **Completed** → receipt with release breakdown, fee, timestamps and transaction IDs, plus **Verified Escrow Reviews** (existing reviews with reviewer → reviewee, stars and “Verified Escrow Review” badge) and a star + comment review form for the two parties. Posting a review (`POST /api/quests/:id/review`) recalculates the other Pioneer's average rating, review count and trust score.

### My Wallet / Profile (`/wallet`)
- Pi username, KYC Verified badge, trust score, country, join date and rating.
- Available balance, total earned, total spent, amount currently in escrow.
- Tabs: **Posted** quests · **Performed** quests · **History** (wallet ledger with escrow, earnings, fees and tx IDs).

### Privacy Policy (`/privacy`)
- Full hackathon-ready policy: data collected, Pi SDK & third-party processing, what other Pioneers see, storage/retention, rights, contact and a trademark notice.

### Terms of Service (`/terms`)
- Full hackathon-ready terms in the same style as `/privacy`: eligibility & KYC, quests/listings, two-way Pi escrow and the 5% platform fee, **U2A escrow / A2U payout settlement architecture**, user content & prohibited conduct, disputes between Pioneers, disclaimers & limitation of liability, indemnity, termination, changes, governing law and contact (`tg762762@gmail.com`). Linked from the Explore footer, Wallet and Privacy Policy pages.

### About & How It Works (`/about`)
- Plain-language Info/About page linked from the Explore footer, Wallet and Terms: what the app does and a transparent explanation of the payment architecture — payments are collected via Pi SDK `createPayment` (User-to-App escrow deposit) and payouts back to a Pioneer's Pi wallet are App-to-User (A2U) payments made under Pi Network's A2U policy through a manual, operator-reviewed settlement procedure (not an automatic transfer).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | **React 19 + Vite 6** SPA (`react-router-dom`), hand-written CSS design system, inline SVG icon set, bundled **Pretendard** webfont (SIL OFL 1.1) |
| Backend | **Node.js + Express 5** (`server.js`, ESM) |
| Storage | Lightweight **JSON database** (`data/db.json`, atomic writes) + uploaded proof images in `data/uploads/` |
| Pi integration | Pi Browser SDK (`https://sdk.minepi.com/pi-sdk.js`) + Pi Server API proxy (`/api/pi/*`) driven by `PI_API_KEY` |
| Build | `vite build` → `dist/` served by Express with SPA fallback |

```
projects/pi-local-quest/
├── server.js              Express API + Pi Server API proxy + static SPA host
├── seed.js                13 seed items (8 quests + 5 listings), users, ledger, reviews, proof SVGs
├── tests/e2e.mjs          76-check API end-to-end test (node tests/e2e.mjs)
├── index.html             Vite entry
├── vite.config.js         Dev proxy (/api, /uploads → :3000)
├── public/
│   ├── logo.svg / logo.png / logo-192.png / apple-touch-icon.png / favicon.svg
│   └── fonts/Pretendard-*.woff2 (+ LICENSE)
├── src/
│   ├── main.jsx, App.jsx  Router, bootstrap, Pi auth, toast, splash
│   ├── api.js             Fetch wrapper
│   ├── pi.js              Pi SDK loader, Pi.init / authenticate / createPayment
│   ├── format.js          Categories, statuses, π/time formatting
│   ├── styles.css         Mobile-first design system (Pi purple #5B2C83 · gold #F4B400)
│   ├── components/        Icon, Avatar, Badges, Header, BottomNav, Sheet, QuestCard
│   └── pages/             FeedPage, PostQuestPage, QuestDetailPage, WalletPage, PrivacyPage, TermsPage, AboutPage
├── screenshots/           README screenshots (390 × 844 @2x)
├── data/                  Runtime DB + uploads (re-seeded automatically if missing)
├── .env.example
└── README.md
```

---

## Quick start

Requirements: **Node.js ≥ 20.12** (uses the built-in `process.loadEnvFile`) and npm.

```bash
cd projects/pi-local-quest
npm install
npm run build      # builds the React SPA into dist/
npm start          # Express serves the API + dist on http://localhost:3000
```

Open **http://localhost:3000** — you are signed in as the demo Pioneer `@iil8.pioneer` in **Demo Pioneer Mode** (no Pi Browser needed).

### Development (hot reload)

```bash
npm run dev        # Express API on :3000 + Vite dev server on http://localhost:5173
```

Vite proxies `/api` and `/uploads` to the Express server.

### Environment variables

Copy `.env.example` → `.env` and adjust:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PI_API_KEY` | *(empty)* | Pi Server API key from the Pi Developer Portal. **Empty → Demo Pioneer Mode** (Payments simulated, all `/api/pi/*` calls return demo responses). Set → real Testnet/Mainnet calls to `https://api.minepi.com/v2`. |
| `PI_SANDBOX` | `true` | `true` = Testnet, `false` = Mainnet (sent in `Pi.init({ sandbox })` through `VITE_PI_SANDBOX` on the client, and used for logging on the server). |
| `VITE_PI_SANDBOX` | `true` | Client-side twin of `PI_SANDBOX` (Vite exposes `VITE_*` to the browser). Keep both in sync. |
| `PORT` | `3000` | Express port. |
| `DATA_DIR` | `./data` | Where `db.json` and uploaded proof images live. |

The server loads `.env` automatically if present (Node ≥ 20.12 `process.loadEnvFile`), so no `dotenv` dependency is needed.

---

## Pi Network integration

### 1. Detection & SDK loading (`src/pi.js`)
- `isPiBrowser()` checks `navigator.userAgent` for `PiBrowser`.
- Inside Pi Browser the app lazy-loads **`https://sdk.minepi.com/pi-sdk.js`**, then calls `Pi.init({ version: '2.0', sandbox: PI_SANDBOX })`.
- Outside Pi Browser the SDK is never requested (no failed third-party script, zero console errors) and the app automatically runs in **Demo Pioneer Mode** with the demo Pioneer `@iil8.pioneer` (auto-fallback).

### 2. Authentication
```js
const auth = await Pi.authenticate(['username', 'payments'], onIncompletePaymentFound);
// → auth.accessToken, auth.user { uid, username }
await api.piAuth(auth.accessToken, auth.user); // POST /api/auth/pi
```
- With `PI_API_KEY` set, the server verifies the token against `GET https://api.minepi.com/v2/me` (`Authorization: Bearer <accessToken>`) before creating/updating the local Pioneer profile.
- `onIncompletePaymentFound` forwards the payment to `POST /api/pi/incomplete`, which looks it up on Pi and approves or completes it so no Pi is left hanging.

### 3. Escrow payment flow (Post Quest)
```
PostQuestPage ──▶ Pi.createPayment({ amount, memo, metadata }, callbacks)
   │
   ├─ onReadyForServerApproval(paymentId) ──▶ POST /api/pi/approve  ──▶ Pi API POST /payments/:id/approve   (Key: PI_API_KEY)
   │
   ├─ Pioneer confirms in Pi Browser wallet
   │
   ├─ onReadyForServerCompletion(paymentId, txid) ─▶ POST /api/pi/complete ─▶ Pi API POST /payments/:id/complete { txid }
   │                                                └▶ POST /api/quests (payment.mode = "pi", paymentId, txid) → quest opens
   └─ onCancel / onError → sheet shows the reason, nothing is booked
```
In **Demo Pioneer Mode** the same sheet calls `POST /api/quests` with `payment.mode = "demo"` after a simulated confirmation; the demo balance is debited and an escrow ledger entry is written.

### 4. Server endpoints for Pi (`server.js`)

| Endpoint | Proxies to Pi Server API | Notes |
| --- | --- | --- |
| `POST /api/auth/pi` | `GET /v2/me` | Verifies access token when `PI_API_KEY` exists |
| `POST /api/pi/approve` | `POST /v2/payments/:paymentId/approve` | Called from `onReadyForServerApproval` |
| `POST /api/pi/complete` | `POST /v2/payments/:paymentId/complete` | Called from `onReadyForServerCompletion` (`{ txid }`) |
| `GET /api/pi/payment/:paymentId` | `GET /v2/payments/:paymentId` | Lookup/debug |
| `POST /api/pi/incomplete` | lookup + approve/complete | Resolves `onIncompletePaymentFound` |

All use `Authorization: Key ${PI_API_KEY}`. Without a key, each returns a clearly-marked `{ demo: true, … }` response.

### 5. Going live checklist
1. Create / open your app in the **Pi Developer Portal** and copy its **API Key** → `PI_API_KEY`.
2. Host the app on HTTPS (Pi Browser only loads apps from a public HTTPS URL) — see Deployment below.
3. Set `PI_SANDBOX=true` + `VITE_PI_SANDBOX=true` and test on **Pi Testnet** inside Pi Browser first.
4. Register the hosted URL / app in the Developer Portal, open it in Pi Browser, verify: `Pi.authenticate` sign-in → post a quest with a small testnet amount → approve the payment in the Pi wallet → quest appears → submit proof → requester approves.
5. Only then switch `PI_SANDBOX=false` / `VITE_PI_SANDBOX=false` and rebuild for **Mainnet**.

> Note: the App operates on the Pi SDK `createPayment` flow — User-to-App (U2A) escrow deposits collected from the requester at posting time (or from the buyer when reserving a listing) and approved/completed via the Pi Server API. Escrow release between Pioneers is tracked in the app ledger; the platform keeps 5% on release, and reviews are stored on the transaction and update the counterpart's rating and trust score. Paying an in-app balance out to a Pioneer's Pi wallet is an App-to-User (A2U) payment: the App does not make automatic A2U payouts — settlement follows Pi Network's App-to-User payment policy and any approval required for the App, through a manual, operator-reviewed settlement procedure (see `/about` and `/terms`).

---

## REST API reference

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, `piConfigured`, `sandbox` |
| `GET` | `/api/bootstrap?username=` | Current user, quests, public users, ledger, stats, config |
| `GET` | `/api/quests?category=&status=&q=` | Filtered quest list |
| `GET` | `/api/quests/:id` | Single quest + users |
| `POST` | `/api/quests` | Create quest (validates fields, debits demo escrow, writes ledger) |
| `POST` | `/api/quests/:id/submit` | Submit proof `{ performer, proofText, imageDataUrl \| imageUrl }` → status `in_review` |
| `POST` | `/api/quests/:id/approve` | Requester approves → 5% fee, performer balance + completed count, ledger, status `completed` |
| `POST` | `/api/quests/:id/simulate-submission` | Demo helper: a sample KYC Pioneer submits proof on your open quest |
| `GET` | `/api/users/:username` | Profile with `posted`, `performed`, `ledger` |
| `POST` | `/api/auth/pi`, `/api/pi/approve`, `/api/pi/complete`, `/api/pi/incomplete`, `GET /api/pi/payment/:id` | Pi Network integration (above) |

**Validation rules**: title 6–90 chars, description 20–1200 chars, category in `local-check | translation | photo | quick-task`, region required, reward `0.2 – 20 π`, effort `5 – 240 min`; only KYC-verified users may submit; requester cannot submit on their own quest; only the requester can approve; proof text ≥ 15 chars; uploads must be PNG/JPG/WEBP/GIF ≤ 4 MB (client limits to 3.5 MB).

**Persistence**: `data/db.json` is seeded automatically on first start (and re-seeded with fresh relative timestamps if missing or if `meta.version` changes). Uploaded photos go to `data/uploads/`. Delete `data/db.json` to reset the demo.

---

## Deployment

### Render / Railway / Fly.io (recommended — one persistent web service)
1. Push this folder to a Git repository.
2. Create a **Web Service** with:
   - **Build command**: `npm install && npm run build`
   - **Start command**: `npm start`
   - **Environment**: `PI_API_KEY=…`, `PI_SANDBOX=true`, `VITE_PI_SANDBOX=true`, `NODE_VERSION=20` (or 22+).
3. Render sets `PORT` automatically; `server.js` listens on `process.env.PORT`.
4. Attach a **persistent disk** mounted at `/opt/render/project/src/data` (or set `DATA_DIR` to the mount path) so the JSON database and uploaded proof images survive deploys and restarts.
5. Point your Pi Developer Portal app URL at the Render HTTPS URL.

### Vercel (frontend preview)
- `vercel.json` can serve the static `dist/` build and rewrite SPA routes to `/index.html`; the Express API must run as serverless functions (or on Render) and `data/db.json` needs external storage (Vercel's filesystem is read-only / ephemeral).
- Simplest hackathon setup: host the full app on Render/Railway/Fly as above (one URL, API + SPA together). If you only need a static preview, `npm run build` and deploy `dist/`.

### Docker (optional sketch)
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Pi Next hackathon submission checklist

- [x] **Working app** — full-stack MVP in `projects/pi-local-quest/` (builds with `npm run build`, runs with `npm start`).
- [x] **Pi Browser compatible** — `Pi.init` / `Pi.authenticate` / `Pi.createPayment` via `https://sdk.minepi.com/pi-sdk.js`, server-side approval & completion endpoints wired with `PI_API_KEY`.
- [x] **Judge/demo friendly** — automatic **Demo Pioneer Mode** outside Pi Browser; same UI, simulated wallet, instant full-loop testing.
- [x] **Quest Feed** — category + status filters, search, KYC badge, trust score, π rewards, 8 global seed quests.
- [x] **Post Quest** — all fields + `0.2 – 20 π` reward + escrow payment flow + 5% fee display.
- [x] **Quest Detail & Submit Proof** — text + image upload/URL, **Approve & Release Pi** with fee breakdown, receipt with tx IDs.
- [x] **My Wallet / Profile** — username, KYC badge, earned/spent totals, posted & performed quest tabs, ledger.
- [x] **Privacy Policy** — hosted at `/privacy` (linked from Explore footer, Wallet and every page header/footer).
- [x] **Terms of Service** — hosted at `/terms` (linked from Explore footer, Wallet and the Privacy Policy page).
- [x] **Original logo** — `public/logo.svg`, `public/logo.png` (512), `public/logo-192.png`, `public/apple-touch-icon.png`, master `downloads/pi_local_quest_logo.png` (1024). No official Pi marks or logo are used.
- [x] **Docs & env** — this README, `.env.example`, `.gitignore`.
- [x] **Screenshots** — 390 × 844 mobile renders in `screenshots/` and `downloads/pi_local_quest_*.png`.
- [ ] **Before submitting**: add your real hosted HTTPS URL to the Pi Developer Portal + hackathon form, replace the placeholder contact email in the Privacy Policy (`privacy@pilocalquest.app`), and record a demo video (suggested flow: feed → post quest → demo Pi payment → simulate proof → approve & release → wallet).

---

## Logos, fonts & licenses

- **Logo**: original artwork designed for this project — a gold quest map-pin with a compass star and a verified check badge on a purple gradient tile (`public/logo.svg`, rendered to PNG with headless Chromium). It does **not** reproduce the Pi Network logo or wordmark.
- **Font**: [Pretendard](https://github.com/orioncactus/pretendard) (SIL Open Font License 1.1, see `public/fonts/LICENSE-Pretendard.txt`), subset weights Medium/SemiBold/Bold/ExtraBold converted to WOFF2.
- **Icons**: hand-drawn inline SVG paths in `src/components/Icon.jsx`.

## Known limitations / roadmap

- Single shared JSON file + local uploads — move to SQLite/Postgres + object storage for production.
- Identity is keyed by Pi username; production should bind actions to server-verified Pi access tokens / session cookies.
- Escrow release is recorded in the app ledger; payouts to Pioneer wallets are App-to-User (A2U) payments that follow Pi Network's A2U policy through a manual, operator-reviewed settlement procedure. A production version would automate A2U settlement once approved and add dispute handling / chat.
- Real-time updates (currently refresh-on-action), push notifications, quest editing/cancellation and an admin review queue are out of scope for the MVP.

---

> **Disclaimer**: Pi Local Quest is an independent hackathon project and is not affiliated with or endorsed by Pi Network or SocialChain. "Pi" is used only to describe compatibility.
