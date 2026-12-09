Copy of the Claude Doc https://claude.ai/artifact/DLX9voG5ut3J8DCwTLumCW, as of 2026-12-09 (doc rev 26)

# Release 2 spec — Onboarding, Assessment, PT trial

2026-12-09 · rajpal

## Summary and easy-mode rules

Release 2 adds a regular client Assessment, an Onboarding checklist for new clients, and renames today's PT-selling round to PT trial. It also cleans the PT clients page and the permission grid.

**Easy-mode rules (apply to every change):**

1. A new concept, page or setting comes in only when an old one goes or merges.
2. Staff work has only three kinds: **Follow-up** = talk to someone (closes with an outcome) · **Task** = do something (closes Done or Cancelled with a reason) · **Assessment** = check a client (closes with an outcome). PT interest, Payment expected, pending issue and onboarding items all map to one of these.
3. All three show in **Today** in one place, by role.
4. The system creates work itself where it can (due dates, onboarding items, auto ticks); staff only do and close it.
5. Inputs start optional. Uploads first, typed fields later when the team is used to the system.
6. Every link to a person opens their current profile (lead or client), never a dead page.
7. Rare settings go into an "Advanced" section.

## Onboarding checklist

When a person gets their first membership, the system creates one **Onboarding** master task with five sub-tasks. Items already done tick themselves.

| Item | Created for | Done by | Ticks itself when |
| --- | --- | --- | --- |
| FF ID | SE (owner) | SE | FF ID is saved (often at Convert) |
| Key fob | SE (owner) | SE | A key fob is issued (often at Convert) |
| Documents / ID photo | SE (owner) | SE | A document is uploaded on the profile |
| Client app login | SE (owner) | SE | The client signs in to the client app the first time |
| Intro session | SE, MXM or CM can assign | GT trainer | Marked done with a comment (GT trainer, SE, MXM or CM) |

**Where it shows**

- Profile: an "Onboarding 3/5" card; open it to see the five items, who did each and when.
- Tasks: one row "Onboarding · <client> · 3/5"; expand it to see the sub-tasks together.
- Today: an item that is late shows for its role (SE items to the SE, Intro session to the trainer).
- Clients › Needs attention: "Onboarding pending" chip.
- Timeline: each tick is an event.

**Extendable (no new code for a new item)**

- A checklist = a list of items in CEO Settings (like follow-up types). Each item = name + role + days to do + one fixed "ticks itself when" rule chosen from a list (or Manual).
- A new item = one new row in Settings. A new checklist later (e.g. PT start) uses the same pattern.
- Default days: SE items day 0–1, Intro session within 7 days (settings).

## Assessment

Every active client (with or without PT) gets an assessment every 45 days. It pushes the client towards PT, shows the client their strengths and weak points, and shows management whether MXM / CM and trainers did the work.

### Who does what

| Role | Does |
| --- | --- |
| System | Creates "Due" by itself (new client, then every 45 days) |
| MXM / CM | Opens one by hand (any client, any time, also expired), picks the trainer, closes with the outcome |
| Trainer | Uploads forms, fills optional numbers and notes |
| MXM / CM | Can also fill forms and numbers |
| Client | Signs the paper pre-assessment form (first time); sees the result in the client app (later release) |

### Stages (only three)

1. **Due** — created by the system or by MXM / CM.
2. **In progress** — trainer chosen; forms being filled; must finish inside the window (7 days).
3. **Closed** — outcome chosen by MXM / CM; next due = close date + 45 days.

**In progress shows its detail without new stages:** "Step 3 of 5 · trainer Rahul · 4 days left" on the list, the profile card and Today. Overdue shows in red.

[Diagram in the doc: assessment flow · 3 stages, reschedule loop]

**Reschedule:** new date + reason; the 7-day window moves with it. After 2 reschedules the screen suggests "Close with a reason?" (a hint, not a block).

### Screen: step wizard (Next / Previous, like membership sell)

| Step | What | Required |
| --- | --- | --- |
| 1 Trainer and date | MXM / CM picks the trainer and the date | Yes |
| 2 Forms | Upload: Pre-assessment (first time only, client-signed) + "Doctor clearance needed? Yes / No" + note; then the forms from the CEO's Assessment forms list | Upload of the forms the gym uses: yes |
| 3 Numbers | Weight, Body fat %, Muscle / lean mass, Visceral fat, Waist; BMI worked out from height + weight | No (optional) |
| 4 Goal and notes | Goal (one line), Strengths, Weak points | No |
| 5 Outcome | One outcome + reason / next action (below) | Yes, MXM / CM only |

Steps 1–4 can be saved and continued later. The numbers build a progress graph on the profile (client app later).

### Outcomes (CEO-editable list, each with a fixed behaviour)

| Outcome | For | Opens next |
| --- | --- | --- |
| Agreed to PT | Client without PT | Create quote (pre-filled) |
| Give a PT trial | Client without PT | Book PT trial (linked to this assessment) |
| Will think | Anyone | Follow-up date |
| Not interested | Anyone | Reason |
| Trainer on track | Client with PT | Nothing |
| Needs improvement | Client with PT | Change trainer or plan |
| PT renewal recommended | Client with PT | Create quote |
| Client did not come / refused | Anyone | Reason (counts as done: effort was made) |

### Settings (CEO)

| Setting | Default |
| --- | --- |
| Re-assessment every | 45 days |
| Finish window | 7 days |
| Max new due per day (whole company) | Empty (no cap) |
| Assessment outcomes | List above |

**Assessment forms list (CEO Settings, like follow-up types)**

Each form = name + Required or Optional + First time only or Every time + Active on / off. Names can be changed, forms added or switched off; a form already used is never deleted. Step 2 shows only the active forms.

| Form (default only, CEO can rename / change / add) | Required | When |
| --- | --- | --- |
| Pre-assessment (client-signed) | Yes | First time only |
| Fitness analysis | No | Every time |
| Assessment chart | No | Every time |
| Fitness consultation | No | First time only |
| Body scan (Evolt 360) | No | Every time |

### Rules

- System opens Due only for **Active / Renewal due** clients. Expired: only by hand (MXM / CM). Ex-client: no.
- One open assessment per client at a time.
- Go-live: existing clients get their first due date spread over the first 45 days (by join date), and the daily cap smooths the load.
- No trainer payout for assessments.

### Effort report

Per branch, per MXM / CM and per trainer, for a month: Due · Done on time · Done late · Overdue · Outcomes · Assessments that led to a PT sale.

## PT trial

Today's app "Assessment" (the PT-selling round that starts with a PT trial and ends Converted / No sale) is renamed **PT trial** everywhere. Its code stays; only names and links change.

**Rename everywhere:** menus, Today sections ("Assessments to do" → "PT trials"), profile card ("PT assessment" → "PT trial"), filters, timeline texts, reports, permission labels, API names where visible, tests, mockup docs.

**Rules**

- A direct PT trial is its own milestone: any lead, client or ex-client can get one (MXM / CM decides).
- Never for a person with a running PT: the button does not show.
- If the client has an open assessment, a trial booked for them links to it automatically (no second entry).
- A trial ends as today: Quote (bought) or Not interested (reason). The trial-day log and fitness form stay.
- SE "PT interest" no longer stands alone: for a client it opens an assessment now (Due today); for a lead it stays a request to MXM for a PT trial.
- A lead with a trial: when converted, their first assessment becomes due.

## PT clients page

The page lists only people with PT involvement, so it no longer copies the Clients page (today it shows all 277 active clients).

| Shows | Does not show |
| --- | --- |
| PT trial running or done | Clients who never had a PT trial, quote or PT |
| Quote sent (open) | Leads (they stay on Leads) |
| PT bought, not started | |
| PT active | |
| Low sessions / PT renewal due | |
| PT ended in the last 60 days (renewal chance) | |

- "Never had PT" clients are found through the assessment list and a Clients filter "No PT", not here.
- Who sees it: CEO All, RM / CM / MXM Branch, SE Own (SE renews PT for own clients). SE sees only sell / renew actions; MXM actions (trial, quote, change trainer) stay MXM / CM.

## Permissions regroup

The permission grid gets grouped sections and fewer rows; the full row list comes from BUILD's review (PERMISSIONS.md) and fills this draft.

**Groups (collapsible, in this order)**

1. Leads
2. Clients (incl. onboarding)
3. Sales and billing
4. PT — PT clients, PT trial, quotes, sessions, assessment, health forms
5. Follow-ups and tasks
6. Items and key fob
7. Cash and reports
8. Settings and admin

**Rules**

- Rows that are always given together become one row; each row keeps its scope (None / Own / Branch / All).
- A search box on top; "Reset to default" per role.
- New rows in release 2, and only these: **Assessment** (open / work / close) and **Health forms** (view). Defaults: Assessment — CEO All, RM / CM / MXM Branch, Trainer Own (assigned); Health forms — CEO, CM, MXM, assigned trainer; never SE.
- Menu and action Ids are never hard-coded in a branch; the next free Id is taken at merge time (lesson from Id 34 / 35).

**Settings regroup (same pattern as permissions)**

- Settings page = groups in a left list, using the groups the mockup already has (Part 20): Selling, Club, System, You. Permissions keep their own 8 groups.
- A search box on top finds any setting by name.
- Each group shows the common settings first; rare ones sit under "Advanced" (closed by default).
- Every setting has a default and a one-line help text; "Reset to default" per setting.
- New release-2 settings go into Club: a new "Assessment" page (re-assessment days, finish window, daily cap, outcomes, forms) and an "Onboarding" page (checklist items). Nothing existing is removed or renamed; settings that exist in the app but not in the mockup keep their place in a group.

## Notes for agents

Build in this order, mockup first; each step merges and is tested before the next.

1. **PT trial rename** — names only, no behaviour change (smallest, unblocks the rest).
2. **Assessment module** — new tables, nightly job (existing 02:00 job) for Due, wizard, outcomes list, settings, file uploads to the private folder.
3. **Checklist / tasks** — task model with parent + sub-tasks, onboarding checklist in Settings, auto-tick hooks (FF ID, key fob, document, client login, trainer done).
4. **PT clients rule** — query change + SE Own default.
5. **Permissions regroup** — grouping, merged rows, search, reset; the two new rows.
6. **Effort report**.

**Data and safety**

- Migrations only through TEAMMATE on the shared DB, with a backup. Agents use their own LocalDB.
- Health forms are health data: files private, not in logs or audit text, visible by permission only.
- Every Today / notification / search link uses the person route (release-1 fix) — new items too.
- Existing test data: old "assessment" rows become PT trials; no real data yet.

**Risks**

- Rename touches many files — one agent, one branch, merged fast to avoid conflicts.
- Load at go-live — handled by spreading first due dates + daily cap.
- Too many fields too early — keep steps 3–4 optional; add inputs only when the gym asks.

## Open questions

- Intro session: decided. SE / MXM / CM assign it; the GT trainer, or SE / MXM / CM themselves, can close it as done with a comment.
- Which of the five forms does every assessment need, and which only the first time? (Draft: pre-assessment first time only; the rest each time.) Decided: the forms are a CEO-editable list, not hard-coded (see Assessment forms list).
- Client app result: decided later. Release 2 builds the staff-side assessment first; the client view comes in a later release.
- Should a PT trial booked inside an assessment count towards the effort report as a separate win? Decided: no. A trial is one outcome of the assessment; the report counts the outcome once and the final PT sale once.
- Permission rows to merge — after BUILD's list.
