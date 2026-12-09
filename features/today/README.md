# Today

The first screen staff see every day (decisions #22, #24, #61–#63).

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Today page | `index.html` + `today.js` | Greeting, a count strip and five sections of work. |
| Count strip | (in page) | One card per visible section: count + words; click scrolls to the section. 0 = green "All clear". |
| Sections | (in page) | Count, up to 5 rows, ONE main action per row, "View all (N)". |
| Shared modals used | `shared/followup.js`, `shared/profile.js` | Log outcome, Add follow-up, Assign owner, Add FF ID, Assign fob, Issue item / Waive. No new forms. |

## 2. Flow
| Section | Rows (order) | Row shows | Main action | View all |
|---|---|---|---|---|
| **Overdue or not set** | Overdue (oldest first), then no follow-up (oldest lead first) | Name (+ Meta) · type · due date · owner (managers) · red "Overdue · N days" / "No follow-up set" | **Log outcome** / **Add follow-up** | Leads `?view=attention` |
| **Due today** | By time, "Any time" last | Name · type · note · owner (managers) · amber time | **Log outcome** | Leads `?follow=Due today` |
| **My open tasks** | Overdue first, then priority, then due | Title · person · due · Overdue + priority badges | **Mark done** | Toast: Tasks screen comes next |
| **Unassigned new leads** (managers only) | Newest first | Name (+ Meta) · source · branch · received | **Assign** | Leads `?owner=none` |
| **Trial approvals pending** (users with `trials.approve`; CEO all) | Newest booking first | Name · package · type · paid / free · start · branch · booked by · comment · status badge · asked from | **Review** (modal Approve / Reject + remark) | — |
| **Clients with pending items** | Oldest sale first | Name · client no · package · branch · joined · "Corporate entry: FF ID & key fob" + its badges, then free-item badges (decision #67), then "Payment due · ₹X by <date>" (#82) | First item: **Add FF ID** / **Assign fob** / **Issue item** / **Collect payment** | Clients `?view=attention` |

- Row click (not the button) opens the profile drawer (tasks → Tasks tab, pending → Membership tab), with ‹ › through that section.
- After any action the row leaves its section; counts, sidebar badges and the Leads list update together.
- Numbers use the same helpers as the sidebar: "Overdue or not set" = Today badge, "Due today" = Follow-ups badge, "My open tasks" = Tasks badge.
- **Issue item**: in stock → Issue (stock −1, line Issued, timeline). Out of stock → Issue disabled ("Out of stock at Sec 31"); Sales Manager and above can **Waive** with a required reason.
- **Assign fob**: opens the profile on Membership with the shared fob modal; the ₹1,200 deposit is its own sale line.

### Who sees what (placeholder, decisions #15, #56, #62, #63)
| Role | Overdue / Due today | My tasks | Unassigned | Pending items |
|---|---|---|---|---|
| Sales Executive | Own leads | Own | Hidden | Clients of their branch (or where they are the sales rep) |
| Sales Manager, Club Manager | Their branches, owner shown | Own | Their branches | Their branches (Waive allowed) |
| Regional Manager | Their branches | Own | Their branches | Their branches |
| CEO, SuperAdmin | Top-bar branch (All = every branch) | Own | Top-bar branch | Top-bar branch |
| Trainer, MXM | Hidden | Own | Hidden | Hidden |

Everything also follows the top-bar branch and the Roles & permissions grid (docs/permissions.md): leads sections need `leads.view`,
"Unassigned new leads" needs `leads.assign` + `leads.viewUnassigned`, "Clients with pending items" needs `clients.view` (actions: `clients.collectPayment`, waive: `clients.waive`).
Roles with no `leads.view` (Trainer / MXM / Finance by default) see the note "Leads and follow-ups aren't part of your role."

## 3. Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Greeting | derived | — | — | — | "Good morning / afternoon / evening, <first name> · <weekday, date>". |
| Summary | derived | — | — | — | "N things need you today." or "All caught up. Nothing needs you right now." |
| Section count | derived | — | — | — | Total rows in the section (not just the 5 shown). |
| Add FF ID | text (modal) | Yes | Yes, company-wide | — | Duplicate: same branch "Already used by <name>"; other branch "Already exists in <branch> · Owner: <first name>". |
| Waive reason | text (Issue item modal) | Yes when waiving | — | — | Line becomes "Waived"; timeline "Free T-shirt waived · <reason>". |

## 4. States
- **Normal**: strip + sections (desktop two columns: Overdue / Unassigned, Due today / Pending, My tasks full width; tablet one column in the order Overdue, Due today, My tasks, Unassigned, Pending; strip wraps 3 + 2).
- **Section empty**: green check + "All caught up · every lead has a follow-up on time", "Nothing due today", "No open tasks", "Every new lead has an owner", "No pending items".
- **Everything empty**: one large "All caught up" card (`?debug` → All caught up).
- **Loading**: skeleton cards. **Error**: "Couldn't load Today" + Retry (`?debug`).
- **Long lists**: 5 rows + "+N more" + "View all (N)".

### Dummy edge cases
| Data | Shows |
|---|---|
| Aarav, Arnav (Priya), Manish (Sec 65), Ritika (Golf Course, 4 days) | Overdue rows; CEO sees 7 rows → 5 + "+2 more". |
| Sneha, Neha, Fatima | No follow-up set → "Add follow-up". |
| Kavya (4:00 pm), Aditya (Golf Course) | Due today. |
| Priya's tasks: Collect ID proof (overdue, High), Print welcome kit (today) | My open tasks. |
| Fatima (Meta, Golf Course), Neha (walk-in, Sec 31) | Unassigned new leads. |
| Rohit Verma (Sec 31) | FF ID pending + Key fob pending + Pending issue · T-shirt (Sec 31 stock 0). |
| Harsh Vardhan (Sec 65) | Only FF ID pending (has a fob). |
| Ishaan, Kunal (asked from Karan), Ananya (Vikram), Mohit (no approver) | Trial approvals pending (CEO sees all; Karan only his). |

### Ownership sections (c4, #98, #100)
| Section | Who sees it | Rows | Action |
|---|---|---|---|
| Unassigned leads (was "Unassigned new leads") | `leads.viewUnassigned` (CM / RM / CEO by default) | Unassigned open leads in scope, newest (released / received) first; badge "Unassigned · New / Released" | "Take this lead" (`leads.take`), else "Assign" (`leads.assign`), else none |
| Transferred in · needs follow-up person | `leads.assign` Branch or All (CM / RM / CEO by default; SM too, as the grid allows) | Leads with `transferredIn` in scope (new branch) | "Pick person" → pick modal. View all → Leads `?view=transferred` |
- Overdue or not set rows also show "Releases tomorrow" / "Follow-up from <owner>" / "Transferred in" badges.
- Empty: "Every lead has an owner" / "No transferred leads waiting".

- Q36 (#103): Unassigned row action = "Assign" for users with `leads.assign` (CM / RM / CEO by default); "Take this lead" only for users with `leads.take` but not `leads.assign`.

- Releasing soon (#121, #122): my visible leads inside the release-warning window — the SAME rule as the Leads "Releasing" filter; badge "Releases tomorrow" / "Releases in N days"; managers see their branch's leads with the owner; row action "Add follow-up" (resets the clock); View all → Leads `?view=releasing`. Sidebar Today badge = the "Overdue or not set" count.
- Overdue or not set: a row for an **Unassigned** lead shows **Assign** (`leads.assign`) or **Take this lead** (`leads.take`), as the Unassigned section does — never a disabled "Add follow-up" (#120).
- Complimentary to acknowledge (#141): sales where an SE gave an added accessory Free or a key fob "Free (no deposit)". For Club Manager / Regional Manager of the branch. Row: client · branch, item × qty (or "Key fob <no> · no deposit") · worth ₹ (item price / deposit), staff · when · reason; badge "Complimentary" (amber); action "Acknowledge" (modal: what, worth, by, reason, optional note). Acknowledged rows leave Today; the timeline says "Complimentary <item> acknowledged by <name>". Shown even when leads aren't part of the role.
- Flagged payments (c14, #117): payments saved with a duplicate reference, for the people the notification rule "Duplicate payment reference" notifies (default CEO; role ticked + the payment's branch is theirs). Row: client · amount, method + reference · receipt, "Used before: <date> in <name>'s payment (<receipt>)", staff · reason; badge "Duplicate reference" (red); row action "Mark reviewed" (optional note; the row leaves Today, #118). Opens the profile (Membership). No separate list screen. Shown even when leads aren't part of the role (e.g. Finance: "Your work here: Flagged payments …").
- PT quote requests (c9, #111): for `pt.quote` users, the open requests asked from me; row action "Create quote". Shown even when leads aren't part of the role (MXM).

## 5. Status
Ready for review
- Renewals due (#129): clients whose membership is Renewal due or Expired (still in renewals) and that I can renew; row action **Renew in advance** / **Renew**; View all → Clients `?view=renewal`. Same visibility as Clients with pending items (`clients.view`).

## Part 7 (#136): Quotes to bill · Ownership requests

| Section | Who sees it | Row | Action |
|---|---|---|---|
| Quotes to bill | `sales.sellFromQuote` (SE, SM, CM, CEO); rows = open quotes on MY leads / clients (owner or open follow-up holder), soonest valid-till first | Name · Lead / Client · package · price · trainer · PT trial #N · branch · badge "Valid till <date>" (red when 1 day or less) | Convert (lead, quote preselected) / Buy PT (client) |
| Ownership requests | `leads.assign` Branch / All; rows = pending Ask to own requests whose REQUESTER's branch I cover | Name · branch · "<requester> (<branch>) asks to own · now <owner>" · "Waiting for approval" | Review (modal: Approve / Reject + reason; reason required to reject) |

States: empty "No quotes to bill" / "No ownership requests"; loading skeleton and error as the other sections.

## MXM sections (#140 C) · users with "PT quote" (first on the page)
| Section | Rows | Main action |
|---|---|---|
| PT interest | Open interests to me / my branch, grouped Today · Yesterday · Pending ("Waiting N days") | Book PT trial |
| PT trials | Active clients with PT trial again due (30 days after No sale, or PT ended and not renewed) | Book PT trial |
| Trials today | PT trial days today: slot · Day X of N · trainer · logged or not | (open profile) |
| Forms pending | Rounds in Form pending | Fill form |
| Ready to quote | Rounds in Assessed (form done, no quote) + package suggestion | Create quote |
| Quotes expiring | Open quotes valid 2 days or less (no extension) | (open profile) |
| PT session issues | "I was there" / "Trainer didn't come" waiting for a decision | Decide |


## Part 21 (#160–#162)
- "Assessments to do" is now **PT trials** (#160 rename).
- **Assessments** (assessment.work Branch / All): Due and In progress in scope, overdue first; detail "Step N of 5 · trainer X · n days left"; action Start / Continue (wizard in the profile).
- **Onboarding late** (Sales Executive): late checklist items of own clients; action Open checklist (profile Tasks).
