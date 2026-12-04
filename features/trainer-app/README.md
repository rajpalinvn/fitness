# Trainer web app (#140 I)

Status: **Ready for review**

Mobile-first web screens for trainers (the native app comes later). Own mobile shell (`App.mobileShell`), not the staff sidebar.
Open `features/trainer-app/index.html` (add `?as=u13` to skip sign-in, `&tab=clients|avail|trials`, `?debug` for states).

## 1. Screens
| Screen | For |
|---|---|
| Sign in | Mockup: pick your name. Real app: mobile + one-time code. |
| Today | Trial days and PT sessions of the day (day switcher), client requests waiting for you, PIN entry, accept / decline, cancel. |
| My clients | PT clients whose PT trainer is you: session bar (Used · Usable now · Locked), next session, **Ask a session** from your free slots. |
| Availability | Weekly start times per day (tap to switch on / off), leave days; "No slots set" warning when empty. |
| My trials | Your PT trials: each day with its log status, Log / Edit, **Fitness form**. |

## 2. Flow
Today → Log this day (modal `App.PTUI.dayLog`) · Mark done (PIN) · Accept / Decline · Cancel session.
My clients → Ask a session (modal) → client gets a popup. My trials → Log (modal) · Fitness form (modal `App.PTUI.form`).

## 3. Fields
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Client PIN | digits | Yes to mark done | — | — | Length from the PT session policy (4). Wrong PIN: "PIN does not match · N tries left". 5 wrong tries (policy) lock the session: "PIN locked … The MXM checks and unlocks it." (#145). Requested + right PIN = accept + done. |
| Ask a session · Day | date | Yes | — | today | No past days. |
| Ask a session · Slot | chip | Yes | — | — | Only your free slots (weekly slots − leave − trial days − Requested / Booked sessions). |
| Weekly slots | chips per day | — | — | — | Start times 6:00–20:00; slot length = Settings "PT slot length" (60 min). Turning off a slot keeps booked sessions. |
| Leave day | date | — | — | — | No slots that day; booked sessions on it are flagged "tell the MXM". |
| Trial day log | see #140 F | | | | Attended Yes: what was done (multi) + optional body values + remark. No: reason + remark (required); "Client moved it" needs a new day + free slot. |
| Fitness form | see #140 G | | | | Trial trainer fills; MXM / CM edit; edits logged; health hidden from Sales. |

## 4. States
Empty (no items / no clients / no trials, `?debug` → Empty), loading (skeleton cards), error (Retry), success (toasts).
Only your own items show (trainerUserId = you).

## 6. Screen sizes (#148)
- Phone < 768 px: bottom tabs, one column (as before).
- 768 px+ (#149): left sidebar; staff-style page header + filter row + tables. Today = PT sessions table + Trials table;
  My clients = table with search + filter (low sessions / no session booked / PT ending ≤ 15 days); My trials = table.
  Availability = week view (7 columns). 1024 px+: 220 px sidebar with labels beside the icons.
- No horizontal scroll at 390 / 768 / 1024 / 1280 (tools/tests/part17.html).
