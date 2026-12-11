# Follow-ups

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Shared follow-up form | `shared/followup.js` → `App.Followup.mountForm` | The ONE add-follow-up form (decision #7). Used in the add modal, the drawer composer and the "next follow-up" step. |
| Add follow-up modal | `App.Followup.openAdd(personId)` | From list "+ Follow-up", drawer quick action, NEXT STEP "Add follow-up", after Re-open. |
| Log outcome modal | `App.Followup.openOutcome(followUpId)` | From NEXT STEP and Upcoming items in the timeline. |
| Cancel follow-up modal | `App.Followup.cancel(followUpId)` | From Upcoming items. Cancelled, never deleted. |
| Mark as Lost modal | `App.Lead.markLost(personId)` | From drawer "More", or the "Mark as Lost?" step of Log outcome. |
| Re-open modal | `App.Lead.reopen(personId)` | From the drawer on a Lost lead. |
| Assign / change owner modal | `App.Lead.assign(personId)` | From list "Assign" and drawer owner. |
| Follow-ups page | `features/followups/index.html` | #173 (replaces #137 list): ONE list for lead AND client follow-ups. Cards Overdue · Today · Upcoming · Not set. Filters Owner · Branch · Type (from Settings › Follow-up types) · Leads / Clients. Row: person · type · due · owner · last outcome. Actions: Log outcome + Reschedule (assignee) · Close (manager). |
| Reschedule modal | `App.Followup.reschedule(followUpId)` | #173: new date (required, from today) + time + reason; moves the same follow-up, no outcome logged. |
| Close follow-up modal | `App.Followup.close(followUpId)` | #137 C: CM / RM / CEO on someone else's follow-up, own branch. Reason required; assignee notified. |

## 2. Flow
- **Log outcome**: outcome chips → Save →
  - "Not interested" (open lead) → **"Mark as Lost?"** → *Yes* → reason → Lost (open follow-ups **Closed by system · Lead lost**, owners notified; decision #37) · *No, keep as lead* → next follow-up step.
  - Any other outcome → **Next follow-up** step (required; no skip). If another open follow-up already exists, it is shown with "Done".
  - Lead lost or person is a client → no next step.
- **Re-open** → confirm → stage back, reason cleared, timeline "Re-opened by …" → **Set next follow-up** modal ("Later" closes it; NEXT STEP then shows red).
- Follow-ups are assigned to the lead owner (`ownerUserId`). Changing the owner moves open follow-ups too and adds an `ownerHistory` entry.
- **Statuses** (decision #37): Open · Done (staff did it) · Cancelled (staff, optional reason) · Closed by system (Client converted / Lead lost / Client transferred). The system never marks Done. Closed-by-system items are struck through in the timeline ("Call on Mon 9 Nov closed by system · lead lost") and each owner gets a notification.

## 3. Field table

### Add follow-up (shared form)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Type (`typeId` + `type` name at the time) | chips | Yes | No | first active staff type (Call) | #137: the ACTIVE STAFF types of Settings › Follow-ups used on this person's kind. System types (Trial ended, Payment expected) never show here. |
| When (`dueDate`) | chips | Yes | No | Tomorrow | Tomorrow, In 3 days, In 1 week, Custom (date picker, not in the past). Stored as "YYYY-MM-DD". |
| Time (`dueTime`) | time | No | No | 11:00 | Clear it for "any time" (stored null). Status is by date only (decision #24). |
| Note | text area | **Yes** (#127) | No | — | "Add a note: what is this follow-up about?" |
| Assigned to (`ownerUserId`) | staff (shown, not editable) | — | — | Lead owner | |

### Log outcome
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Outcome | chips | Yes | No | none | Interested, No answer, Call later, Will visit, Not interested |
| Note | text area | **Yes** (#127) | No | — | Added to the follow-up's note. "Add a note: what did they say?" |

### Cancel follow-up
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Reason | text | No | No | — | Shown struck through in the timeline. |

### Mark as Lost
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Reason | chips | Yes | No | none ("Not interested" when coming from Log outcome) | Lost reasons list |
| Other reason | text | When reason = Other | No | — | Stored as "Other: <text>" |

## 4. States
- **Validation**: "Choose an outcome.", "Pick a date.", "The date can't be in the past.", "Choose a reason.", "Please describe the reason."
- **Success**: toasts ("Outcome saved · Interested", "Follow-up set for … · <date>", "… marked as Lost").
- **Blocked**: add follow-up on a Lost lead → toast "Re-open the lead first to add a follow-up". On an Unassigned lead (#119) → every "Add follow-up" button is disabled with the reason "Take or assign this lead first".
- **Closed by system** notice (#119): to the lead's owner AND the follow-up's assignee if different.

## Ownership flows (c4, decisions #97–#100) — all in shared/followup.js

### Screens / modals
- **Add follow-up → "Assigned to"** (#97): who does the follow-up. Shown only with grid row `leads.assignFollowUp` on a lead I OWN (SE Own; SM / CM / RM Branch; CEO All). Otherwise the hint "Assigned to <owner> (lead owner)".
- **Owner change dialog** (`App.Owner.change(ids, newOwnerId)`, #99): ONE flow for single assign / reassign (profile Owner "Change" / "Assign", More › Change owner), bulk "Change owner" on Leads, a client's owner change, and re-opening someone else's lost lead.
- **Move to another branch** (`App.Lead.move`, #98): profile More menu.
- **Pick the follow-up person** (`App.Lead.pickPerson`, #98): for a "Transferred in" lead (profile box, Today row).
- **Take this lead** (`App.Lead.take`, #100): no modal; Leads owner cell, Today Unassigned row, profile Owner row.

### Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Assigned to (`assignedToUserId`) | staff dropdown (App.enhanceSelect) | Yes (when shown) | No | Lead owner | Staff of ANY branch whose role has `leads.view` (SE, SM, CM, RM, CEO by default). Label "Name · Role · Branch". The assignee sees the full lead while the follow-up is Open; the owner never changes. Timeline "Priya set a follow-up for Arjun Nair · Call". |
| Owner dialog: Open follow-ups and tasks (N) | radio, 3 choices | Yes | — | Move to the new owner | (1) Move: same dates, now the new owner's. (2) Close them: "Closed by system · Owner changed" + ONE new follow-up (Call) for the new owner. (3) Keep with the old owner: they keep them and still see the lead while open. N counts ONLY open follow-ups / tasks assigned to the OLD owner; follow-ups other staff hold stay with them. |
| New follow-up due (choice 2) | date | Yes | — | Earliest open due of the old owner's items | Editable for one lead. Bulk: each lead gets its own earliest due (not editable). |
| Owner dialog with N = 0 | plain confirm | — | — | — | "No open follow-ups or tasks to hand over." Assigning an unassigned lead / re-open with nothing open: no dialog at all. |
| Move: New branch | dropdown | Yes | — | — | Other branches only. |
| Move: Remark | text | Yes | No | — | "Add a remark: why is the lead moving?" Timeline "Moved Sec 31 → Golf Course by Priya · <remark>". |
| Move: Follow-up person | dropdown (new branch SEs) | Yes (when shown) | No | — | Only with `leads.movePickPerson` and an owned lead. That SE gets a follow-up now (Call, "Transferred in · first call"). |
| Move: Follow-up due | date | Yes (when shown) | — | Tomorrow | Not in the past. |
| Pick person: Sales Executive | dropdown (lead's branch SEs) | Yes | — | — | Needs `leads.assign` Branch or All. Clears `transferredIn`, creates the follow-up. |
| Pick person: Follow-up due | date | Yes | — | Tomorrow | |

### Flow rules
- Move: branch changes, OWNER STAYS, owner's open follow-ups stay. Without the pick row the lead gets `transferredIn {from, by, at}` and badge "Transferred in"; the new branch's CM (RM / CEO by scope) sees it in Leads (filter) and Today. An unassigned lead moved stays unassigned (no flag).
- Take: unassigned (not lost) lead + `leads.take` scope → taker = owner, branch unchanged, timeline "Taken by Arjun".
- Re-open someone else's lost lead (`leads.reopen` scope): you become owner; dialog if the old owner has open items; then "Set next follow-up".
- Close reasons added: "Owner changed", "Released (inactive)" (tasks too).
- History, notes, timeline and trial approvals never move.

### States
- Validation errors inline (red text, field outlined). Toasts on success ("Kiran Joshi moved to Golf Course", "You own Yash Arora now").

- Q32 (#103): owner dialog choice 2 — if the earliest open due date has already passed, the new follow-up is due TODAY (bulk too).

- Transferred-in pick (#109): "Make them owner" (ticked by default) runs the owner change rules (#99), event OwnerChanged · TransferPick. Person list = branch staff with `leads.own`.

## 5. Status
Ready for review (shared components). Follow-ups list screen: Draft.

## Part 8 (#137): admin lists · two-step Log outcome · 4 ways to end · Follow-ups page

### Settings › Follow-ups (`features/settings/followups.html`, grid row `admin.followUps`, CEO; others view only)
Tabs Types / Outcomes. Add, rename, drag to reorder, switch off; never delete. Save bar: Save / Discard; Save is refused with plain words if an active type would have no active outcome in a group.

| Field (Type) | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Name | text (40) | Yes | Yes (company) | — | Rename keeps old records' names |
| Icon | icon chips | Yes | No | phone | SVG icon set |
| Channel | Call / Message / Visit / Trial / Payment / Other | Yes | No | Call | |
| Made by | Staff / System | — | — | Staff | System types come with the app: locked, rename only, never in Add follow-up |
| Used on | Leads / Clients / Both | Yes | No | Both | |
| Status | Active / Switched off | — | — | Active | Never deleted |

| Field (Outcome) | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Name | text (40) | Yes | Yes | — | |
| Group | Talked / Not talked | Yes | No | Talked | The answer to "Did you talk to them?" |
| Effect | Next / Reschedule / Ask Lost | Yes | No | Next | Ask Lost acts as Next on clients |
| Text box | Note / Reason | Yes | No | Note | Always required when logging |
| Shows for types | type chips | No | No | none = all types | e.g. Will pay on date = Payment expected only |
| Shows for | Leads / Clients / Both | Yes | No | Both | |
| Default next type | staff type | No | No | same type | Next / Ask Lost only |

### Log outcome (two steps)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Did you talk to them? | Yes / No | Yes | — | none | Picks the outcome group |
| Outcome (`outcomeId` + `outcome`) | chips | Yes | — | none | Active outcomes of that group for this type and person kind |
| Note / Reason (`outcomeNote`) | text area | Yes | — | — | Label from the outcome |
| Reschedule the <type> to | date + time | Owner: Yes (unless the owner holds another own open follow-up) · others / clients: optional | — | tomorrow 11:00 | New follow-up, same type, `rescheduledFromId`, `nextKind` = reschedule |
| Next follow-up | staff type chips + date + time | as above | — | outcome's default type · tomorrow 11:00 | `nextKind` = next |
| Mark as Lost? | Yes / No | owner or markLost manager | — | — | Non-owner assignee: outcome only, owner notified |

### Ending a follow-up (only 4 ways)
| Way | Who | Reason | Timeline |
|---|---|---|---|
| Outcome | assignee | Note / Reason | "Arjun SE talked · Call later" |
| Cancel | assignee | required | "Priya SE cancelled the Call planned 28 Nov · Reason: …" |
| Close | CM / RM / CEO on someone else's, own branch | required, assignee notified | "Sunita CM closed Priya SE's WhatsApp planned 2 Dec · Reason: …" |
| System close | system (converted, lost, released, owner changed, payment received) | the cause | ONE line: "System closed 2 follow-ups · because client converted" |

Overdue never closes anything. "Move date" does not exist: a new date only comes from an outcome (Reschedule).

### States
- Settings › Follow-ups: loading / empty / error (`?debug`), refused save (list of problems), view only banner.
- Log outcome: "Choose Yes or No.", "Choose an outcome.", "Add a note." / "Add a reason.", "Pick a date: you own this lead and have no other open follow-up.", "The date can't be in the past."
- Follow-ups page: loading, empty ("No open follow-ups" + hint to try Everyone), error + Retry (`?debug`).

**Status:** Ready for review.

## #139 · "Set a next follow-up" (Log outcome)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Set a next follow-up | checkbox | — | — | Ticked for the lead owner; unticked for a non-owner assignee and on clients | Only on Next / Reschedule outcomes. Hidden when the owner already holds their own open follow-up. Ticked = date required. |
| Why no next follow-up? | chips | Yes, when the owner unticks | — | — | Client will call back / Waiting for client / Other (+ text, required). Warning: Today "No follow-up set" + released after 7 days. Saved as `noNextReason`. |



## Part 26d (#173): Follow-ups page

### Flow
- Sidebar Follow-ups → page (cards = tabs; default card Overdue, or Today when nothing is overdue).
- Row / name → profile drawer (Back to Follow-ups); Log outcome → shared outcome modal; Reschedule → Reschedule modal; Not set row → Add follow-up.
- Link to the Tasks page in the summary line.

### Fields
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Owner filter | select (searchable when long) | — | — | Own scope: Assigned to me · Branch / All: Everyone I can see | People who hold visible follow-ups |
| Branch filter | select | — | — | All branches (or the top-bar branch) | |
| Type filter | select | — | — | All types | Active types of Settings › Follow-up types |
| Leads / Clients | select | — | — | Leads and clients | Not set shows leads only |
| Reschedule · New date | date (M) | Yes | — | tomorrow | "Pick a date from today on." |
| Reschedule · Time | time (S) | No | — | the follow-up's time | Empty = any time |
| Reschedule · Reason | text (Full) | No | — | — | Shown in the timeline |

### States
- Loading: skeleton rows. Error: "Couldn't load follow-ups" + Retry. Empty: "No open follow-ups".
- No results (filters): "No results for these filters" + Clear all. Per card: "Nothing overdue", "Nothing due today", "Every open lead has a follow-up".
- Badge: sidebar Follow-ups = Overdue + Today cards (default owner filter).

Status: Ready for review.

### #174 fixes
- Row actions: Log outcome + Reschedule on every row (disabled with the reason when you are not the assignee); Close only for a manager on someone else's follow-up (tooltip says what it does).
- Type column = the Settings staff type. System follow-ups read "Call" + the reason line ("Trial ended — discuss plans", "Payment expected — Balance ₹6,600").
