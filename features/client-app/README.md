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
| My sessions | Every session with its status; "I was there" on a fresh no-show (within the dispute hours). |

## 2. Flow
Popup Accept → Booked + PIN shown (trainer gets "accepted" in the bell only). Book → Requested → trainer accepts → Booked.
Next session → Cancel (free before the free-cancel hours; later asks again: "Cancel anyway (counts as used)") · "Trainer didn't come" after the start → MXM.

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
