# Assessments + Onboarding checklist (Release 2)

Source of truth: [docs/release-2-spec.md](../../docs/release-2-spec.md) (copy of the Claude Doc). Decisions #160–#163.
Logic: `shared/release2.js` (App.Assessment, App.Onboarding). Dummy data: `shared/data.js` (D.assessments, D.assessOutcomes,
D.assessForms, D.onboardItems, D.onboardRules, D.r2GoLive).

## 1. Screens
| Screen | For |
|---|---|
| CRM › **Assessments** (`index.html`) | Every assessment in my scope: 5 cards (Due · In progress · Sent for review · Overdue · Closed this month; "Sent for review" is a filter on In progress, #170), search, branch by scope, trainer filter. Row actions: Start / Continue, Reschedule. |
| Assessments › **Effort report** (`?tab=effort`) | For a month (this / last): per branch, per MXM / CM, per trainer: Due · Done on time · Done late · Overdue · Outcomes · Led to a PT sale. |
| **Assessment wizard** (profile drawer, work mode `#asMode`) | 5 steps, Next / Previous: 1 Trainer and date · 2 Forms · 3 Numbers (optional) · 4 Goal and notes (optional) · 5 Outcome (MXM / CM). Steps 1–4: Save and continue later. |
| Trainer app › **Assessments** tab | Assessments assigned to me (steps 2–4 in a modal) + Intro sessions to mark done. |
| Profile cards (left column) | "Assessment" (stage, detail line, last outcome, next due, progress weight / body fat, Start / Continue / Open assessment) · "Onboarding n/5" (five items, who did each and when). |
| Profile › Tasks | One row "Onboarding · <client> · n/5"; expand for the items. |
| Today | "Assessments" (MXM / CM / RM / CEO) · "Onboarding late" (SE: own clients). |
| Clients | Needs attention chip "Onboarding pending" · More filters › "No PT". |
| Settings › Club › **Assessment** / **Onboarding** | See features/settings/README.md (#163). |

## 2. Flow
- Nightly job (mock: page load) opens **Due** for Active / Renewal due clients: new client = join date; then close + 45 days; clients from before go-live spread over 45 days; daily cap (setting, empty = none). One open per client.
- MXM / CM: **Open assessment** on any client (also expired; never ex-client). SE: **PT interest** on a client → assessment Due today.
- Start (step 1: trainer + date) → In progress; window = date + 7. Reschedule = new date + reason (window moves; after 2: "Close with a reason?" hint).
- Close (step 5) → outcome with fixed behaviour: Agreed to PT / PT renewal → Create quote · Give a PT trial → Book PT trial (linked) · Will think → follow-up date (a Call follow-up is created) · Not interested / Did not come → reason · Needs improvement → next action · Trainer on track → nothing. Next due = close + 45.
- Onboarding: client joined since go-live → 5 items; FF ID, key fob, document upload, first client-app sign-in tick themselves; Intro session: Assign (SE / MXM / CM) → Mark done with a comment (trainer or SE / MXM / CM). Each tick = a timeline event.

## 3. Fields
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Trainer | select (branch trainers) | Yes (step 1) | — | — | MXM / CM only |
| Date | date | Yes (step 1) | — | today | Window end = date + finish window |
| Form uploads | file per active form | Required forms: yes | — | — | First time only / every time from the forms list; private (healthForms.view) |
| Doctor clearance needed? | Yes / No | No | — | Not set yet | First assessment only, + note |
| Height, Weight, Body fat %, Muscle / lean mass, Visceral fat, Waist | number | No | — | — | BMI = weight / height² (shown) |
| Goal | text (one line) | No | — | — | |
| Strengths / Weak points | text | No | — | — | |
| Outcome | chips (outcomes for PT / no PT / anyone) | Yes (close) | — | — | MXM / CM only |
| Follow-up date | date | Yes for "Will think" | — | — | Creates an open Call follow-up |
| Reason / Next action | text | Yes for reason / change outcomes | — | — | |
| Reschedule: new date + reason | date + text | Yes | — | — | |
| Intro session trainer | select | Yes | — | — | |
| Intro done comment | text | Yes | — | — | |

## 4. States
- Assessments page: loading (skeleton), empty ("No assessments yet"), no results (Clear filters), error (banner + Retry), no access (SE). `?debug` shows the test-state bar.
- Wizard: field errors in place; Overdue detail in red. Profile cards show "—" / "Not set yet" for empty values.

## Part 26 (#170)
- **Sent for review** (Q47): no new status. In progress + steps 2–4 done = violet chip "Sent for review" on the row and its own filter card. The wizard title says "In progress · Sent for review".
- **Wizard layout**: one width of 760 px for the stage boxes, info box and fields. The stage boxes are the same height; the current one is theme blue, done boxes are white with a small green tick. Upload sits next to each form name. Inputs are 140 px (numbers), 320 px (trainer, date) or full width (notes).
- **Same step everywhere**: the info box and the detail line read the step from one place. The detail line also gives the finish-by date: "Due 4 Dec · finish by 11 Dec · 1 day left".
- **Back** (docs/drawers.md): opened from this list, Back / Esc / Done close the drawer and you stay on the list (filters kept). Opened from the profile, Back returns to the profile.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Sent for review filter | card toggle | No | — | off | Count = In progress with step ≥ 4 |

States: the filter with nothing in it shows "No assessments match these filters" + Clear filters.

## 5. Status
Ready for review.


## Part 26e (#175): Split view (pilot)
| Part | What it is for |
|---|---|
| Tab "Split view (pilot)" (`?tab=split`) | Work through assessments one after another without opening a drawer. |
| List column | Cards: name, client no · branch, status chip, due / finish by. Same cards and filters as the List tab; keeps its scroll. |
| Pane | Shared header (icon + title + n of N, avatar · name · status, ‹ › / J K) + the step wizard (same fields as the work mode). Closed / not mine = summary + Open profile. |

- Flow: card click → pane switches (no drawer); ‹ › or J / K → previous / next card; after Close assessment → success card + "Next assessment".
- Below 1024: list only → pick → pane with "← Back to Assessments" → back to the list.
- States: no match → "No assessments match these filters" + Clear filters; no selection → "Pick an assessment".
- Fields: none new (the wizard's fields are listed above).

Status: Ready for review (pilot).
