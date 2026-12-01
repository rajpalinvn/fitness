# Leads list

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Leads list | `index.html` + `leads.js` | Main working list. Staff see every open lead and, above all, when the next follow-up is due. |
| Pipeline cards | (in list) | Counts per group; click = filter the list, click again = clear. Order: **Needs attention** (first), New, Contacted, Trial, Negotiation, Lost. |
| Profile drawer | `shared/profile.js` | Opens on row click. Spec: `features/profile/README.md`. |
| Assign owner modal | `shared/followup.js` | Opens from "Assign" in the Owner cell of an unassigned lead. |
| Add follow-up modal | `shared/followup.js` | Opens from "+ Follow-up" (disabled on Lost rows: "Re-open the lead first"; on Unassigned rows: "Take or assign this lead first", #119). Spec: `features/followups/README.md`. |
| Quick lead drawer | `shared/profile.js` → `App.QuickLead.open({ mobile })` | Create a lead (app brief screen 4, decision #68). Opens as a drawer, not a modal. |

App shell (sidebar, top bar, branch/role menus, Ctrl+K palette) comes from `shared/shell.js` — see decisions #22–23.

## 2. Flow
- Sidebar **Leads** → list (loads with a short skeleton).
- Pipeline card click → sets the stage filter (or the "Needs attention" filter); card is outlined and a "Filtered by" tag appears. Tag X removes that filter.
- Filter dropdowns (stage, owner, source, branch and the "More filters" ones) are styled dropdowns (`App.enhanceSelect`); a filter that is set shows as a highlighted pill.
- Row click → profile drawer; ‹ › step through the current list order. Esc / click outside / close (X) closes it; list stays behind and updates live.
- Ctrl+K palette → Enter on a recent lead → same profile drawer.
- Row actions (max 3; clicking them does NOT open the drawer):
  - Call (phone icon) → toast "Calling …" (mockup)
  - WhatsApp (message icon) → toast (mockup)
  - + Follow-up → add follow-up modal → Save → row, cards and sidebar badges update, toast
- Owner cell "Assign" (unassigned leads only) → assign modal → Assign → row updates, toast.
- No results + search looks like a phone number → "Create lead with this number" → quick lead drawer with the number prefilled.
- Top-bar branch switcher changes the list's branch filter. "View as role" changes what is visible through the Roles & permissions grid (`leads.view`, `leads.viewLost`, `leads.viewUnassigned`; see docs/permissions.md).

## 3. Field table

### List columns
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Name | text | Yes | No | — | Bold. "Meta" badge if the lead was synced (`synced` / `externalId`). Pinned left when the table scrolls. |
| Mobile | country code + number | Yes | Yes (company-wide) | +91 | Shown under name as "+91 90000 01234". |
| Next follow-up | date-time + derived status | — (system) | No | — | **Most prominent column**, pinned left. Header in sentence case like the others (#124). Earliest *Open* follow-up of the lead. Status badge (colour + words): **Overdue · N days** (red), **Due today · time** (amber), **Scheduled · Tomorrow / weekday / date** (green), **Not set yet** (red). Follow-up type shown below. Lost leads show "— (lost lead)". |
| Stage | list (configurable) + fixed Converted/Lost | Yes (system) | No | New | Badge. Converted leads are Clients and are not listed. Extra tag "Re-opened" if re-opened. Lost shows "Reason: …". Free trial shows "Free trial · ends in N days". |
| Temperature | Hot / Warm / Cold (fixed) | Yes | No | Warm | Badge with word. |
| Source | list (configurable) | Yes | No | — | |
| Owner (`ownerUserId`) | staff | Yes (except synced leads) | No | Creator (`createdByUserId`, never changes) | Unassigned → amber "Unassigned" badge + **Assign** button. |
| Branch | branch | Yes | No | Current branch | Column shown only when "All branches" is selected. |
| Last activity | date-time (system) | — | No | Created date | Relative: Today / Yesterday / N days ago. |

### Filters
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Search ("Filter: name, mobile, email") | text | No | — | empty | Filters this list only (global search = top bar). Name, email, or mobile. Mobile matches with or without +91 or leading 0 (decision #11). |
| Stage | select | No | — | "Open leads (all stages)" | Default hides Lost. Lost only via Lost card or this filter. |
| Owner | select | No | — | All owners | Includes "Unassigned". |
| Releasing (More filters) | checkbox | No | — | off | Leads inside the release-warning window (#121); set by Today "Releasing soon" View all; same rule as that section (#122) (`?view=releasing`); tag "Releasing". |
| Source | select | No | — | All sources | Company-wide sources + the top-bar branch's sources; "All branches" = every source, branch-only ones tagged ("Hoarding · Sec 31", #116). A picked source that doesn't apply to a newly picked branch is cleared. |
| Branch | select | No | — | Top-bar branch | "All branches" shows the Branch column. |
| Temperature | select (More filters) | No | — | Any | |
| Follow-up | select (More filters) | No | — | Any | Overdue / Due today / Scheduled / No follow-up set. |
| Created from / to | date (More filters) | No | — | empty | |
| Synced leads only | checkbox (More filters) | No | — | off | |

"Needs attention" = open lead whose follow-up is overdue or not set (decision #5).
Pipeline card counts use role + branch only (they ignore search and other filters), so "Needs attention" always equals the sidebar Today badge when the list branch matches the top-bar branch (decision #22). Sort: overdue (oldest first) → not set → due today → scheduled (soonest first); Lost by last activity.

### Assign owner modal
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Staff member | select | Yes | No | none | Staff of the lead's branch with role Sales Executive, Sales Manager or Club Manager (assumption). Open follow-ups move to the new owner. |

### Add follow-up modal (placeholder)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Type | chips | Yes | No | none | Follow-up types list. |
| Date | date | Yes | No | tomorrow | |
| Time | time | No | No | 11:00 | `dueTime`, optional. See docs/data-model.md. |
| Note | text | No | No | empty | |
| Assigned to | staff (hidden) | — | — | Lead owner | Decision #7. |

### Quick lead drawer (decision #68)
Opens from the top-bar **+ Lead** (any page; pages without the form go to Leads `?new=1`),
the list's "Create lead with this number" and the top-bar search "Create lead with this number"
(country code and number prefilled). After **Save lead**: toast "Lead created · <name>", the
drawer closes, the new lead opens in the profile drawer and the shared follow-up modal asks
"Set first follow-up" (Later allowed; then the lead shows "No follow-up set", decision #5).
List, sidebar badges and Today update.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Country code + Mobile (first field, #74) | select + tel | Yes | Yes, company-wide | +91 | 10 digits; stored E.164 `+919000001234` (#118). Live check while typing (input normalized to E.164): "Already a lead · Owner Priya · Sec 65" / "Already a client · CL-1000 · Sec 31" / "This number belongs to a staff member" (blocks saving: staff are never leads, #119). "Open profile" only if you can see that person. Save blocked while duplicate. |
| Name (second field) | text | Yes | No | — | "Name is required." |
| Source | select (lead sources) | Yes | No | — (Choose…) | **How they heard of us** (marketing channel, #127). "Choose a source." Only sources that apply to the chosen branch (#115); changing the branch clears a source that no longer applies. |
| Inquiry type | select, fixed: Walk-in / Phone call / WhatsApp / Website form / Social DM | Yes | No | — (Choose…) | **How they contacted us** (#127). "Choose how they contacted us." |
| Campaign | text | No | No | — | Shown only for sources marked "has campaigns" (Facebook, Instagram, Google ads). Cleared if the source changes. |
| Referred by | search + text | Yes, when Source = Referral | No | — | Type 2+ letters: matching clients (name / mobile) to pick (`referredById`), or keep a typed name (`referredBy`). "No client matches · the typed name is kept". |
| Temperature | chips Hot / Warm / Cold | Yes | No | Warm | |
| Owner | select | Yes | No | me (if I hold `leads.own`) | #118: other owners (`leads.own` in the chosen branch) and "Unassigned" only with `leads.assign`. Without `leads.own` (and no `leads.assign`): Unassigned only, hint "saved Unassigned (New)". Saved Unassigned → reason New; if I can't see Unassigned leads: confirmation toast only, no profile. "+ Lead" needs `leads.create`. |
| Branch | select | Yes | No | top-bar branch (or my first branch when "All") | Only my branches. Changing it refreshes the owner list. |
| More details (collapsed) | link | — | — | closed | Email (unique if given), Gender, Birth date (not future), Remarks. **No FF ID** on leads (#127): it is entered in Convert and on clients. |
| Stage / Created by / Created | system | — | — | New / me / now | |

## 4. States
- **Loading:** skeleton rows for ~400 ms on open, and on Retry.
- **Empty (no leads at all):** "No leads yet" + "+ Lead".
- **Nothing visible for role:** Trainer / MXM → "No leads assigned to you".
- **No results:** "No leads match these filters" + "Clear filters"; plus "Create lead with this number" when the search looks like a phone number.
- **Error:** red banner "Couldn't load leads" + Retry.
- **Success:** toasts after Assign and Save follow-up.
- Test toggle for Loading / Empty / Error appears only with `?debug` in the URL (`index.html?debug`).

### Role view (from the grid, decision #96)
Visibility = grid row `leads.view` (lost leads: `leads.viewLost`; unassigned: `leads.viewUnassigned`), scopes None / Own / Branch / All.
With the default grid: Sales Executive = own leads; Sales Manager / Club Manager / Regional Manager = their branches; CEO = all;
Trainer / MXM / Finance = none; unassigned leads = CM / RM / CEO only. Change a cell in Settings → Roles & permissions and reload: the list follows.
Full defaults: docs/permissions.md.

### Dummy edge cases (set "View as" CEO + "All branches" to see all)
| Lead | Shows |
|---|---|
| Aarav Patel | Overdue follow-up (red) |
| Sneha Reddy | No follow-up set (red "Not set yet") |
| Kavya Menon | Re-opened tag |
| Ishaan Singh | Free trial, stays a Lead |
| Aditya Bose | Due today (amber) |
| Nisha Agarwal, Simran Kaur | Scheduled (green) |
| Rajesh Kumar | Lost · Price high (Lost card / filter only) |
| Fatima Shaikh | Meta badge + Unassigned + Assign button |

### Trials on the list (#94)
Stage cell shows one line per running trial ("Free PT trial · ends in 1 day · Pending") or the badge "Trial ended". Stage is set to Trial by Book trial; the Details form dropdown offers New / Contacted / Negotiation and is locked while a trial runs.

### Ownership on the list (c4, #97–#100)
| Item | Type | Notes |
|---|---|---|
| Badge "Follow-up from <owner>" | badge (info) | On leads I see only because I have an open follow-up (L11). Leaves my list when that follow-up is Done / Cancelled / Closed by system. |
| Badge "Releases tomorrow" | badge (warning) | Day N-1 of the inactivity clock (#100). |
| Badge "Transferred in" | badge (warning) | Moved without a follow-up person (#98). |
| Owner cell "Unassigned · New / Released" | badge + buttons | "Take this lead" (`leads.take`) and / or "Assign" (`leads.assign`). Lost leads keep their owner. |
| Bulk select | checkbox in the name cell | Only with `leads.assign` and for leads in that scope. Bar "N selected · Change owner · Clear selection" → staff → the owner-change dialog (one choice for all). |
| Filter "Unassigned reason" | select (More filters) | Any / Unassigned · New / Unassigned · Released. Hidden without `leads.viewUnassigned`. URL `?owner=none&reason=Released`. |
| Filter "Transferred in · needs follow-up person" | checkbox (More filters) | URL `?view=transferred` (Today "View all"). |

Visibility: `leads.view` Own = leads I own + leads where I have an open follow-up (Branch also includes those, so an assignee from another branch always sees them). Unassigned = `leads.viewUnassigned`.
Inactivity release is computed on page load in the mockup (real app: daily job) — see #100.

Dummy (c4): p28 Varun (Rahul's, follow-up assigned to Priya), p29 Tanvi (Priya's follow-up Done → hidden from her), p30 Gaurav (Releases tomorrow), p31 Meghna (released on load), p32 Rohan (overdue 9 + trial running → never released), p33 Asha (assigned today, follow-up overdue 10 → not released), p34 Kiran (Transferred in, waiting for Sunita), p35 Lakshmi (taken by Sunita), p36 Yash (Unassigned · Released), p37 Sana (Karan's lost lead with an open task), p38 Dev (Priya's, + Arjun's own follow-up that must not move), p8 Fatima (Unassigned · New, Meta), p14 Neha (Unassigned · New).

### Lifecycle and cross-branch work (c8, #104–#106; spec docs/lead-lifecycle.md)
- Owner lists (Assign, Quick lead, bulk change, move / pick person) = users with `leads.own` (no role names).
- **Search by the FULL mobile number** finds another branch's lead as a read-only row "Found in another branch · read only" (name, mobile, branch, stage, owner) + **Open (read only)**. Other branches' leads never show in the normal list.
- Read-only profile: everything visible, no actions; with `leads.crossBranchFollowUp`: **Add a follow-up for myself**; with `sales.sellCrossBranch` too: **Sell here** (remark required, then Convert). Owner change on the trigger follows the setting On sale / On first follow-up / Never.
- Dummy: p41 Farhan Qureshi (Sec 65, owner Arjun), search 9000001274 as Sales Executive (Priya, Sec 31).

## 5. Status
Ready for review

## Searchable dropdowns (#128)
Owner, Source, Branch (filters + quick lead), Assigned to, Sales rep, Package, staff pickers, State, Region and any list of 10+ options open with a "Type to filter" box and show "No match" when nothing fits. Lost reason chips have the same filter. Short fixed lists stay plain. Rule: `App.isSearchSelect` in `shared/shell.js`.

## Exact search across the company (#133)
When the list has no visible match, an EXACT mobile, email, FF ID or client no shows cards "Found across the company · exact match" (same cards in the Ctrl K search). Card: name, label **Cross-branch** (another branch) or **Another owner's lead** (my branch, a lead I can't see), Lead · stage or Client · client no, mobile, branch, owner. Actions (only those allowed): Open (read only), My follow-up, Trial at my branch, Sell here, Ask to own (leads with no sale only; notifies the owner + Club Manager).

## Global search (Ctrl K) panel (#135)
Sections **Leads** (recent when empty) and **Clients** (name, mobile, client no, FF ID; my visible clients), then "Found across the company" exact cards (#133). Arrow keys + Enter; choosing a client opens the profile.

## Part 7 (#136)
- Exact-search card "Ask to own" creates a request that needs approval; while it is pending the card shows "Asked · waiting for approval" and the lead does not move. Approvers: `leads.assign` of the requester's branch (self-approval allowed), via Today "Ownership requests".
- Create PT quote modal: top line "For Assessment #N · trial with <trainer>, <date>" / "Starts Assessment #N · no trial"; package chips All / PT / Premium PT (PT disabled for leads); options "name · sessions · days · price"; no "Book a PT trial next" toggle.
