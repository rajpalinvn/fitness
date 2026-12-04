# Client web app (#140 J)

Status: **Ready for review**

Mobile-first web screens for PT clients (the native app comes later). Open `features/client-app/index.html`
(`?as=p24` skips sign-in; `&tab=book|sessions`; `?debug` for states). Demo: Zoya (p24), Nandini (p50).

## 1. Screens
| Screen | For |
|---|---|
| Sign in | Mobile number + code (mockup code 1234). Only PT clients with a running PT. |
| Home | Popup per trainer request ("Sanjay asks: PT session Thu 3 Dec · 7:00 am" · Accept / Decline), PT package bar, next session with the **PIN**, requests waiting for the trainer, updates. |
| Book | Day + the trainer's free slots → "Ask for this session" (the trainer accepts). Hidden when the policy says "Trainer only". |
| My sessions | Every session with its status; within 24 h of the start (policy): "I was there" on a no-show and "Trainer didn't come" (#147). Clients never mark Done: the trainer types their PIN. |

## 2. Flow
Popup Accept → Booked + PIN shown (trainer gets "accepted" in the bell only). Book → Requested → trainer accepts → Booked.
Next session → Cancel (free before the free-cancel hours; later asks again: "Cancel anyway (counts as used)") · "Trainer didn't come" after the start, within 24 h → MXM decides (for the client: not used, not paid; for the trainer: trainer paid, #145).

## 3. Fields
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Mobile | tel | Yes | Yes | — | +91, 10 digits. "No PT client with this mobile." |
| Code | 4 digits | Yes | — | — | Mockup 1234. "Wrong code." |
| Day | date | Yes | — | today | Today … PT end date. |
| Slot | chip | Yes | — | — | Trainer's free slots; leave day / no slots / none free say so. |
| PIN | shown | — | per session | — | Made when the session is created; length from the policy. |

## 4. States
Empty (no session booked / no sessions), loading, error (Retry), success toasts. No sessions left → booking disabled with a reason.

## 6. Screen sizes (#148)
- Phone < 768 px: bottom tabs, one column (as before).
- 768 px+: top nav under the header. Home in 2 columns: left = trainer requests, next session + PIN, waiting, updates;
  right = Membership (status, dates, days left), PT progress, My plans (status · ends). Book: free slots as a wider grid.
  My sessions: card grid.
- No horizontal scroll at 390 / 768 / 1024 / 1280 (tools/tests/part17.html).
