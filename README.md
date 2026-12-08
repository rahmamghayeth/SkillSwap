# SkillSwap

SkillSwap is a student skill-exchange platform. Students publish offered and wanted listings, discover peers, match, exchange skills, and chat. Administrators manage accounts and platform activity.

## Features

- Students: cookie or Bearer authentication, profiles, listings, discovery, matching, exchanges, conversations, messages, and real-time chat.
- Administrators: protected dashboard and account suspension/reactivation.
- React web and Flutter mobile clients share one Express API and MongoDB database.

## Architecture

```text
React web ─┐                         ┌─ MongoDB
Flutter ───┼─ HTTPS / Socket.IO ──── Express API
           └────────────────────────┘
```

Socket.IO enhances chat delivery; REST remains authoritative.

## Tech stack

Node.js 22, Express 5, Mongoose/MongoDB, Socket.IO, React 19/Vite/Tailwind, Flutter/Dart, Provider, GoRouter.

## Prerequisites

- Node.js 22
- MongoDB Community running as the Windows MongoDB service
- Flutter SDK

## Setup (Windows PowerShell)

### Backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

Set a 32+ character `JWT_SECRET`, the MongoDB URI, and every allowed browser origin in `CLIENT_ORIGINS`.

| Variable | Purpose |
|---|---|
| `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` | API and authentication |
| `CLIENT_ORIGINS`, `COOKIE_SAMESITE`, `TRUST_PROXY` | browser/cookie deployment |
| `GENERAL_RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `MESSAGE_RATE_LIMIT_MAX` | rate limits |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME` | admin seed |
| `DEMO_PASSWORD` | demo seed; at least 12 characters |

### React web

```powershell
cd frontend-react
npm install
npm run dev
```

Set `VITE_API_URL=http://localhost:5000/api` in `.env`. This value is baked into a production build.

### Flutter

```powershell
cd frontend-flutter
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api
```

`API_BASE_URL` is the Flutter environment variable. Android emulators use `10.0.2.2`; a physical phone needs the PC LAN IP and a firewall rule for port 5000.

## Scripts and tests

```powershell
cd backend; npm run dev; npm test; npm run seed:admin; npm run seed:demo
cd ../frontend-react; npm run lint; npm run build
cd ../frontend-flutter; flutter analyze; flutter test
```

`seed:demo` creates idempotent `demo-*@skillswap.test` students and prints their e-mails; its password is always `DEMO_PASSWORD`. It refuses production unless called with `--force`.

## Deployment and security

Use HTTPS everywhere. Host web and API on the same site so `SameSite=Lax` cookies work; configure `COOKIE_SAMESITE=none` only with HTTPS when cross-site cookies are unavoidable. Set `TRUST_PROXY` behind a reverse proxy, use Atlas or managed MongoDB, and list every web origin in `CLIENT_ORIGINS`. Supply `VITE_API_URL` at web build time and `API_BASE_URL` with `--dart-define` for release APKs. Never commit `.env`.

The web client uses HttpOnly cookies; mobile uses Bearer tokens in secure storage. Origin checks protect cookie writes, rate limits reduce abuse, and suspension is enforced on protected REST and Socket.IO authentication.

A skill-exchange platform for students: teach what you know, learn what you love. Built as a school project with plain HTML, CSS and JavaScript (no framework, no build step). The interface is in French.

## Features

- Browse ads with filters by type (offer / request), domain, and keyword search
- 5-step form to publish an ad, with validation and a live preview
- Published ads are saved in the browser (`localStorage`) and appear in the list and in your dashboard
- Dashboard with tabs: your ads (with delete), messages, editable profile, help
- Responsive layout with a mobile menu, keyboard-friendly focus styles, and reduced-motion support
- User input is escaped before rendering (no HTML injection)

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
```

## Project structure

```
index.html        Home page
annonces.html     Ad listing and filters
publier.html      Multi-step publishing form
dashboard.html    User dashboard
css/style.css     Shared styles
js/app.js         Shared nav/footer, data, and page logic
```

## Deploy on GitHub Pages

Repository **Settings → Pages → Deploy from a branch → `main` / root**. The site is fully static.

## Notes

- Demo data only: the sample ads, messages and testimonials are fictional.
- There is no backend: data lives in the visitor's browser and is not shared between users.

## Ideas for next steps

- Real backend and authentication (Firebase, Supabase, or Node + a database)
- Messaging between users, ratings after an exchange
- Edit an existing ad
