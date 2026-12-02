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
