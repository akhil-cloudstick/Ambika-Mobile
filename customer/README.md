# CloudHouse Finance — Customer App

Android-only Expo (React Native + expo-router) app for customer self-service. See [PLAN.md](PLAN.md) for what is still to come.

## Running it

```bash
cd customer-mobile
npm install
npx expo start
```

Press `a` to launch on a connected Android emulator/device, or scan the QR code with Expo Go.

Unlike the web admin (`frontend/`), there's no single-port dev proxy here — the app always talks to the Go backend directly over HTTP. Set `EXPO_PUBLIC_API_BASE_URL` in `.env.local` (see `.env.example`):

```
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.23:8090/api/v1/customer
```

- **Android emulator**: the default (`http://10.0.2.2:8080/api/v1/customer`) works out of the box.
- **Physical device**: use your machine's LAN IP instead.

Make sure the backend is running (`cd backend && go run .`) and migrated, and that a WhatsApp/OpenWA sender is configured under the staff web app's Settings > WhatsApp page — password-reset codes go out over that integration.

## What's implemented

- **Sign-in:** phone + password, forgot/reset password via WhatsApp code, fingerprint quick sign-in.
- **Home:** total outstanding, next payment with Pay now, 24K gold rate (history sheet), gold pledged, e-sign card, notifications bell, reminders shortcut.
- **Loans:** filtered list, loan detail (overview / pledged gold / payments), extension and release requests with status tracking.
- **Payments:** Razorpay online payment, history, PDF receipts.
- **Documents:** loan statements (PDF) and the KYC files on record.
- **Profile:** member card, PAN (Setu) and Aadhaar (DigiLocker) verification, details and nominee, fingerprint toggle, log out.
- **Reminders:** month calendar of loan due dates, with overdue and upcoming lists (opened from Home; no tab slot).
- **Notifications:** in-app, over a websocket with REST backfill.

## Conventions

Module layout (`src/modules/<name>/{pages,components,hooks,services,types}`), one service file per entity, and a single HTTP client (`common/services/httpClient.ts`) that translates app paths to backend routes through `apiContract.ts`. Routes in `src/app` are one-line re-exports of module pages.
