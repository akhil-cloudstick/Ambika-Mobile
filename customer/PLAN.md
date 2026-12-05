# Customer app — remaining work (proposal §16)

Status audit: 15 of 17 functions are built. This plan covers the rest.

| Phase | Item | Needs | Status |
|---|---|---|---|
| 1 | Reminder calendar (fn 15) | Client only — built from already-loaded loan due dates | Built |
| 1 | Refresh the stale README | — | Built |
| 1 | `LoanDetailScreen.tsx` (staged, unused; differs from `LoanDetailPage.tsx`) | Owner decides: adopt or delete | Left untouched |
| 2 | Push notifications when the app is closed (fn 16) | `expo-notifications`, Firebase project + `google-services.json`, backend token table + sender | Not started |
| 3 | KYC document upload (fn 4) | Backend upload endpoint + `expo-image-picker`, staff review flow | Not started |
| 4 | OTP login (fn 1) | Backend OTP endpoints (WhatsApp sender already exists); only if the proposal wording must be met | Not started |

## Phase 1 design
- Route `(tabs)/reminders`, hidden from the tab bar (`href: null`), opened from the Home header.
- Events are derived from open loans: one event per loan on its due date. Overdue loans are listed first.
- Month grid with a dot on each due day; tapping a day lists that day's loans; tapping a loan opens its detail.
- No new backend endpoint: `GET /loans` already returns everything needed.

## Phase 2–4 blockers
Each needs a decision or credential from the project owner (Firebase project, upload storage rules, OTP vs password).
