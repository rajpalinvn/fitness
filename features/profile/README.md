# Profile drawer

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Profile drawer | `shared/profile.js` | One profile per person (Lead or Client). Opens from any page with `App.openProfile(id, { list })`. |
| Preview page | `index.html` + `preview.js` | One card per dummy person to review every edge case. `?debug` adds loading / error states. |
| Follow-up, outcome, cancel, lost, re-open, assign modals | `shared/followup.js` | Shared flows. See `features/followups/README.md`. |
| Key fob modal | `shared/profile.js` | Return / Lost / Replace / Assign from stock. |

## 2. Flow
- Leads list row click, search result, preview card, or a link with #lead-<name> / #client-<name> (decision #33) → drawer. The URL hash follows the open profile and clears on close. ‹ › step through the list it was opened from ("2 of 8").
- **Left column** (fixed, 300px; 260px on tablet):
  - Identity: initials avatar, name, mobile + copy, branch · created (or "Client since").
  - Badges: Lead = Lead, stage, temperature, source (or "Meta"), Re-opened, "Membership trial" / "PT trial" + approval status while a trial runs, or "Trial ended" (#94). Client = Client + membership status (Active / Renewal due / Expired) + source; no stage or temperature (decision #31).
  - Quick actions: Call (toast + timeline "called (no outcome logged)"), WhatsApp (opens composer in WhatsApp mode), Email (disabled "No email yet"), Follow-up (disabled on Lost: "Re-open the lead first").
  - NEXT STEP box → "Log outcome" / "Add follow-up".
  - Owner (Change / Assign), source, campaign, external ID, last activity.
  - Follow-up buttons (quick action, NEXT STEP, composer) are disabled with the reason on Lost leads ("Re-open the lead first") and Unassigned leads ("Take or assign this lead first", #119).
  - Bottom: open lead → **Convert to Client** (the drawer switches to wide **Sell mode**, see `features/conversion/README.md`) + **Book trial** (work mode, #94; also on an active client; disabled "Re-open the lead first" on a lost lead; hidden on an expired client) + **More** (Mark as lost, Change owner). Lost → **Re-open lead**. Client → none.
- **Tabs**: Lead = Timeline · Tasks · Details · Docs. Client adds **Membership**. Counts show on Tasks (open) and Docs.
- **Timeline**: "Open follow-ups" (incl. overdue) pinned on top (Log outcome / Cancel), then history grouped by day, newest first. Filter chips: All, Follow-ups, Notes, WhatsApp, Milestones. Cancelled and "Closed by system" follow-ups are struck through (decision #37).
  - **History entry layout**: time on the left, a coloured icon on a line joining the entries, then the text. The first part is bold and the rest muted ("**Owner changed from Vikram to Arjun by Vikram** · 2 open items moved"); a note or WhatsApp keeps only "**Priya noted:**" bold. The person who did it shows once, below.
  - **Icon colour by kind**: follow-up outcome / call blue, note amber, WhatsApp green, owner change / move / take a swap icon, other milestones grey.
  - **Owner change** (quiet, with details): "Owner changed", then Owner "Vikram Rao (Regional Manager) › Arjun Nair (Sales Executive)", Why (Assigned / Took the lead / Re-opened / Picked after a branch move / Cross-branch / Bulk change), and Open items (moved / closed / kept) with each follow-up it touched and its live status. Other housekeeping entries (move, release, set a follow-up for) are plain text, not bold.
  - **Follow-up counting**: each filter chip shows its count (Follow-ups includes the open ones). A line under the chips: "2 follow-ups · 1 done · 1 open" (+ "· N cancelled or closed" when any). Each follow-up carries its number, "1st", "2nd", "3rd", in due-date order over done and open ones; cancelled and closed-by-system ones are not counted as attempts. Ordinals, not "#2", so they never look like decision numbers.
  - **Follow-up outcome card reads top to bottom**: PLANNED row = type tag, planned date and time, and the plan note ("what is this follow-up about?"); OUTCOME row = the sentence below, then the remark. So the user sees what was planned first, then what happened.
  - **Follow-up outcome** stands out as a bordered card led by the follow-up type tag [Call] and a bold outcome badge: "[Call] Priya called · [Interested] · [› next call Fri (Fri, 28 Nov, 5:00 pm) Scheduled]". The outcome is a badge (Interested / Will visit green, Call later / No answer amber, Not interested red). The next follow-up is a chip with its date and its live status (Scheduled / Due today / Overdue, or Done / Cancelled). A next follow-up still in the future shows "Rescheduled" (Due today / Overdue / Done / Cancelled show as they are). The outcome remark (what happened) shows under it as a highlighted quote, tinted in the outcome's colour, and the follow-up's own note shows below as "Planned: …". The remark is saved in its own field (`outcomeNote`); it is no longer added to the follow-up's note, which stays the plan.
  - **Key events tinted**: Converted, Payment, Renewed green; Marked as Lost red; trial and Re-opened blue.
  - Day headings stay on top while the timeline scrolls.
- **Composer** (Timeline tab only): Note | Follow-up | WhatsApp. Follow-up mode is the shared form; disabled on Lost leads.
- Membership tab: one section **"Corporate entry: FF ID & key fob"** with FF ID (or "FF ID pending" + Add FF ID) and Key fob (or "Key fob pending" + Assign from stock), plus fob stock. NEXT STEP groups the two pending items under the same label (decision #67).
- Membership tab: **Payments** section (Total, Paid, Balance due + due date or "Paid in full", receipts with method rows
  and references) and, when the client has PT, **Personal training** (valid, per-session price, "Sessions unlocked 5 of 12").
  Balance due → NEXT STEP "Payment due · ₹6,600 by Mon 17 Nov" + **Collect payment** (shared modal `App.collectPayment`:
  method, amount ≤ balance, auto receipt no.; a flagged receipt shows "Mark reviewed" for the people the rule notifies → modal with optional note → "Reviewed by <name> · <date>" (#118); reference = the shared payment part (#117): Cash = receipt no. auto, per-method label, duplicate warning + confirm + reason → flagged + "Duplicate payment reference" notification). Fully paid → Payment expected follow-ups close by system
  ("Payment received"). Decisions #82, #83.
- Esc / outside click / X close. Esc closes the top layer first (menu → modal → drawer).
- **Work modes** (decision #64): `App.DrawerMode.open(personId, { key, title, onExit })` turns the drawer into a wide mode (the larger of the drawer width setting and 80%; tablet 92%) with header "<Name> › <title>" and **Back**. The profile is hidden, not closed; Back, Esc or outside click return to it. Used by Convert to Client; Renewal, Upgrade and Transfer will reuse it.
- **Pending items** (decision #62): NEXT STEP lists "FF ID pending", "Key fob pending" and "Pending issue · <item>" with Add FF ID / Assign fob / Issue item (same modals as Today: `App.addFfId`, `App.assignFob`, `App.issueItem`). The links only show for staff allowed to do them.
- **Client edit (#126):** Details Edit and client follow-ups need grid row `clients.edit` (CEO All; RM, CM, SM Branch; SE Own). Without it: "View only" hint and Add follow-up blocked with the reason.

## 3. Field table

### NEXT STEP box
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Lead status | derived | — | — | — | Green "Next: <date, time>"; amber "Due today · <time>"; red "Overdue since <date>" or "No follow-up set" (decision #24). |
| Client status | derived | — | — | — | Green "Membership active · N days left" (> 15); amber "Renewal due soon" (≤ 15); red "Membership expired on <date>" (decision #27). Shows the next follow-up too, if any. |
| Pending items | derived | — | — | — | Paid membership: "FF ID pending" (→ Add FF ID modal) and "Key fob pending" (→ shared fob modal), separate badges until filled (decision #40). Any membership: "Pending issue · <item>" for free items not given yet (→ Issue item; Waive for Sales Manager and above). |
| Lost | derived | — | — | — | Grey "Lost · <reason>" + "Re-open the lead to follow up again." |

### Details tab (edit mode)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Name | text | Yes | No | — | |
| Country code + Mobile | select + tel | Yes | Yes, company-wide | +91 | 10 digits; stored E.164 (#118). Duplicate (normalized to E.164): "Already a lead · Owner Priya · Sec 65" / "Already a client · CL-1000 · Sec 31" / "This number belongs to a staff member"; "Open profile" only if you can see that person. A stage change writes a StageChanged event. |
| Email | email | No | Yes, company-wide | — | Format checked. |
| Gender | select | No | No | Not set yet | Female / Male / Other |
| Birth date | date | No | No | — | |
| FF ID | read-only (client only) | No | Yes, company-wide | — | Not on leads (#127). Client: read-only in Details; added only via Add FF ID (`clients.issueItems`) while empty (#126). |
| Source | select | Yes | No | — | Lead sources that apply to the lead's branch (#115). A saved source that no longer applies stays selected with the note "Not used at this branch" (#116); changing it offers only the branch's sources. |
| Temperature | select | Yes | No | Warm | Hot / Warm / Cold (fixed). |
| Stage | select | Yes | No | New | Configurable stages only; hidden for Lost and Clients (Converted/Lost set by actions). |
| Inquiry type | select | Yes (#127) | No | Not set yet | How they contacted us: Walk-in / Phone call / WhatsApp / Website form / Social DM. Synced Meta leads may arrive without it ("Not set yet"); required on the next edit. |
| Campaign | text | No | No | — | Only for sources with "has campaigns" (#127). |
| Referred by | search + text | Yes, for Referral | No | — | Existing client (picked) or a typed name (#127). |
| Remarks | text area | No | No | — | |
| Owner, Branch, External ID, Created, Last activity | read-only | — | — | — | Owner changes via Change owner. |
| Client no, Home branch, Joined, Key fob, Photo | read-only (clients) | — | Client no / fob unique | — | |

Saving adds "<name> updated <fields>" to the timeline.

### Docs tab
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Document type | select | Yes | No | ID proof | ID proof, Waiver/consent form, Medical form, Photo, Other (decision #28). |
| File | file (placeholder) | Yes | No | — | Mockup adds "<type> (placeholder).pdf". |

### Plans tab (clients; label "Plans" #139, was "Packages" #138 / "Membership"; sub-tab "Corporate")
Sub-tabs with counts: **All · Membership · PT · Premium PT · Corporate entry (FF ID & key fob)**. Under the sub-tabs a header shows the status count, e.g. "Membership 1 active · 2 past", "PT 1 active", "Corporate entry … 1 pending".
- **All**: the "Payments · Membership … · PT …" line, then one card per package: running first, then next, then past. Each card: type, status badge (Active / Renewal due / Expired / Next / Ended), package, dates, payment status ("Paid in full" or "₹X due by …").
- **Membership**: NEXT-STEP style status box, the details below, Membership payment, Next membership, Past cards, Renew button.
- **PT**: session bar (Usable now green · On hold amber · Locked (unpaid) grey; "Used" segment reserved for when attendance comes) with "12 of 24 unlocked", then the PT payment section, Next PT, Past cards. "No PT package yet." when none.
- **Premium PT**: one package = membership line + PT line, each with its own payment section. "No Premium PT package." when none.
- **Corporate entry**: FF ID + key fob (Return / Lost / Replace / Assign from stock) + fob stock.
- Payments stay per package: membership and PT are never merged.
- Client card (left, #138 B): "FF ID FF-19877 · Key fob KF-S31-0012 Assigned" under the mobile line ("Pending" badge when missing on a Paid membership; trial: "No key fob on trial").

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Sub-tab | enum | — | — | All | all / membership / pt / premium / corp. Resets to All when another person opens. |
| Package card `when` | derived | — | — | — | running (today between start and end) / next (starts later) / past (ended). |
| Past packages | list | — | — | — | `pastMemberships`, `pastPts` (seed: Vivaan p7 has 2 past memberships + 1 past PT). |
| Sessions bar | derived | — | — | — | Unlocked = paid share of sessions; Usable now = unlocked unless on hold; Locked = sessions − unlocked; Used = 0 until attendance (Later). |

### Membership details (inside Packages › Membership)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Package, Sale type, Start, End, Price, Discount + reason, Final price, Sales rep (`salesRepUserId`), Client no | read-only | — | — | — | Dates show the year. Price never editable (decision #14). End = start + days − 1 (start day included, #41). |
| FF ID | read-only | Paid only | Yes | — | "FF ID pending" + Add when missing on a Paid membership. |
| Days left | derived | — | — | — | Same thresholds as NEXT STEP. |
| Key fob | from branch stock | Paid only | Yes | — | Trial Paid: "No key fob · trial memberships don't get one". Actions Return / Lost / Replace; "Key fob pending" + Assign from stock when missing (decision #30, #40). |

## 4. States
- **Loading**: skeleton in both columns (~300 ms on open).
- **Error**: "Couldn't load this profile" + Retry (preview page `?debug`).
- **Empty**: "No history yet. Add a note below.", "No tasks yet.", "No documents yet.", "Nothing here yet." for an empty timeline filter.
- **Success**: toasts after every save; NEXT STEP, list row, pipeline cards and sidebar badges update together.

### Dummy edge cases (preview page)
| Person | Shows |
|---|---|
| Aarav Patel | Red "Overdue since …"; history: Interested call linked to next call, note, WhatsApp |
| Sneha Reddy | Red "No follow-up set"; cancelled follow-up struck through; Email disabled |
| Rajesh Kumar | Lost · Price high; Re-open; follow-up disabled; notes allowed |
| Kavya Menon | Re-opened badge; Lost → Re-opened history; amber Due today |
| Ishaan Singh | Trial stage, free trial milestone, stays a Lead; green next visit |
| Ananya Desai | Client, Trial Paid 7 Days, amber "Renewal due soon", no key fob, no pending items |
| Vivaan Joshi | Client, Annual Membership, green, key fob with Return / Lost / Replace, 1 doc |
| Fatima Shaikh | Meta badge, external ID, Unassigned + Assign, red no follow-up |
| Aditya Bose | Amber "Due today" |
| Nisha Agarwal, Simran Kaur | Green "Scheduled" |

### Ownership in the drawer (c4, #97–#100)
- Badges (top): "Follow-up from <owner>", "Releases tomorrow" / "Releases in N days", "Transferred in" (one helper, `App.ownershipBadges`, also used by Leads and Today).
- Owner row: name + "Change" (only with `leads.assign` on this person). Unassigned: "Unassigned · New / Released" + "Take this lead" (`leads.take`) + "Assign" (`leads.assign`).
- More menu (open lead): Mark as lost · Change owner / Assign owner (`leads.assign`) · Move to another branch (`leads.move`).
- "Transferred in · needs follow-up person" box under NEXT STEP: from branch, by, when + "Pick follow-up person" (`leads.assign` Branch / All).
- Lost lead: "Re-open lead" only with `leads.reopen`; someone else's lost lead → you become owner (owner dialog if anything is open).
- Client: Owner "Change" opens the same owner dialog (#99).
- NEXT STEP / open follow-ups show the ASSIGNEE's name; a follow-up held by someone else adds "· follow-up from <owner>".
- Tasks tab: a task can be "Closed by system · Owner changed / Released (inactive)".
- Convert: default sales rep = me when I am a follow-up assignee (incl. the new-branch SE), else the owner (#97, L10, L15).

### Client status (#103)
- Badge and NEXT STEP use the last package end: "Active · N days left", "Renewal due soon", "Expired · last package ended <date>", "Ex-client · last package ended <date>" (grey).

- c6: badges = client level (Active / Expired / Ex-client) + one per package ("Membership · renewal due", "PT · active", "PT on hold"). NEXT STEP = the most urgent package ("Membership renews in 12 days") or "Renew membership to continue PT". Membership tab PT: "Sessions unlocked" (payment) and "Usable now" (0 while on hold).

### Read-only profile + cross-branch (c8, #105, #106)
| Field / part | Type | Notes |
|---|---|---|
| Read-only box | callout | "Owner: Arjun Nair (Sec 65)" + why it is visible (full mobile matched). Shown when the lead is not in the user's scope. Only the Timeline tab, no composer, no quick actions. |
| Add a follow-up for myself | modal: due date (required, today+), remark (optional) | Needs `leads.crossBranchFollowUp`. Creates my follow-up (lead becomes "Own" for me, #97), event FollowUpAssigned · CrossBranch, notifies the owner (+ rule roles). |
| Sell here | modal: remark (required) → Convert work mode | Needs `sales.sellCrossBranch`. Event SellHereStarted; Back without saving = SellHereCancelled, nothing else changes. |
| Takeover (setting) | system | Lead moves to my branch, I become owner, old owner's open follow-ups "Closed by system · Taken over by <branch>"; timeline "Taken over by Priya (Sec 31) from Arjun (Sec 65)". |

### PT quote box (c9, #111) — leads only
| Field / part | Type | Required | Notes |
|---|---|---|---|
| PT quote box | callout | — | Open request ("Requested from Meera by Rahul · note"), Open / Expired quotes with status badges and Cancel (creator or `pt.quote` Branch user). |
| Request PT quote (SE) | modal: Ask (select, preselected if only one), Note (text) | Ask, Note | Ask = the person's branch staff with `pt.quote` at Branch scope. One open request per person. Event QuoteRequested + bell. |
| Create PT quote (CM / MXM) | modal: Package (Premium PT), Trainer, Discount [% / ₹] + reason, Valid till (read-only, Settings), Note, "Book a PT trial with this trainer" | Package, Trainer; reason if discount | Discount limit = the creator's own % + ₹ cap on the PT part. Closes the open request. |
| View only · PT quote | profile mode | — | Asked person / quote creator without `leads.view`: view + quote actions only. |
| Book trial (PT) | step "Trainer" | Trainer, Comment | Only `pt.quote` users; no approval; info "Nth PT trial · last on <date>". |

## 5. Status
Ready for review

## Client actions (#129)
- **Book trial** shows only for leads and Ex-clients (an Ex-client books like a lead). Active, Renewal due and Expired clients don't see it.
- **Renew in advance / Renew** (bottom + Membership tab) opens the Renew work mode; the Membership tab shows "Next membership" after an advance renewal.
- **PT quote on a client (#130):** `pt.quote` users can Create PT quote on an Active / Renewal-due client (PT packages). The PT quote box lists assessments: "PT trial #1", "PT trial #2"… with status Trial running / Quote sent / Converted / No sale. Book trial on an active client = PT trial only (pt.quote users).

## Edit locks (#134)
| Field | Rule |
|---|---|
| Mobile, Source, Campaign, Referred by, Inquiry type | Locked after creation. Grid row `leads.editLocked` (CM, RM, CEO) may change them; "Reason for changing locked fields" required when one changes. Others see "Locked after creation. Ask a Club Manager." |
| Email, Gender, Birth date | Fill-once: editable only while empty ("Filled once · can't be changed"). |
| Every change | Logged field by field in the timeline: "Anita changed Mobile: +91 … → +91 … · reason: …". |

## Part 7 (#136): PT trial card · fill-once · fixes

**PT trial card** (lead and client; replaces the PT quote box). Shows when the person has a round, an open request, or the viewer has an action.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Title | text | — | — | "PT trial #N" | One word for the round; N per person |
| Status pill | enum | — | — | derived | Trial running / Quote sent / Converted / No sale (color + words) |
| Trial line | text | — | — | "No trial · quote made directly" | Trainer · dates · ends today / ended / booked |
| Quote line | text | — | — | "Not made yet" / "None" | Package · final price (discount) · valid till · trainer · Cancel quote (creator / CM) |
| Billed / Closed line | text | — | — | "Not yet" | Converted: date · by; No sale: reason |
| Earlier rounds | text | — | — | hidden | "Earlier: PT trial #1 · No sale · <date>" |
| Action | button | — | — | one at most | MXM / CM: Create quote · owner SE: Bill quote · after close: Book trial ("starts PT trial #N+1") · SE: Request PT quote |

**Buy PT** (drawer work mode, client with an Open quote): Summary (locked callout, quote, package, trainer = PT rep, PT dates, Next membership for Premium PT, discount as quoted, FF ID / fob unchanged) → Payment (shared payment part; partial allowed with a due date → Collect payment). Done: quote Used, "PT trial #N · Converted".

**Fill-once (Email / Gender / Birth date):** editable while empty; once filled, only `leads.editLocked` (CM, RM, CEO) may change them, with the locked-field reason; others: "Filled once · ask a manager to change".

**Fixes:** client composer hint names the real reason (client follow-ups need "Edit client details + client follow-ups"; the owner is named) · NEXT STEP PT trial line = "PT trial · ends today · PT trial #N" (no "Not needed").

States: card hidden when nothing applies; Buy PT errors as Convert payment (minimum, due date); success toast "<name> · PT bought".

## Part 8 (#137): timeline · No-owner box · badges · payments

**Timeline** (lead and client): open follow-ups pinned on top (assignee: Log outcome + Cancel; CM / RM / CEO on someone else's: Close; no overdue badge here). Chips All / Follow-ups / Notes / WhatsApp / Milestones with counts; "Filter by role" (All SE MXM CM RM CEO System; roles with no entries are disabled); colour legend at the bottom. Each entry: time · round icon on a vertical line that stops at the icon · one box. First words always "Name ROLE" (or "System"), the action, details on the 2nd line; the name is never repeated.

| Kind | Colour | Example |
|---|---|---|
| Follow-up (done / cancelled / closed) | blue | "Rahul SE talked · Call later" / "2nd follow-up · planned 16 Nov · done 3 days late" / "Rescheduled the Call 16 Nov → 19 Nov" |
| PT / trial / quote | violet | "Meera MXM · PT trial #1 started" |
| Sale / payment | green | "Rahul SE converted to Client" · "received ₹65,000" |
| Note | amber | "Anita CEO noted" + the note |
| Owner / system | grey | "Vikram RM changed the owner of 2 leads" / "System moved this lead from Ravi SE to Arjun SE · because Ravi was deactivated" |
| Lost | red | "Arjun SE marked as Lost · Not interested" |

**No owner** (Released / Unassigned lead): ONE amber box "No owner · released <date> (was Karan SM)" with Take this lead / Assign and one hint line below; Follow-up / Book trial etc. stay full size, disabled, the reason only in the tooltip.

**Badges** max 3: Client + ONE status (Active / Membership · renewal due / PT on hold / Expired / Ex-client) + source. Lead + stage (or "Trial · Membership" while a trial runs) + one flag (Transferred in / Releases soon / Re-opened / Trial ended / Meta) or the temperature. Source and temperature are also in the facts list.

**Membership tab:** a "Payments · Membership … · PT …" line, then "Membership payment" and "PT payment" sections apart (never "Paid in full" for the whole client while PT is due). Per session in whole rupees. "Next PT" section when PT was bought while PT runs (#137 G3).

**Status:** Ready for review.

## PT trial card (#140 A, B, E, G, H)
- Title "PT trial #1" / "PT trial #N" + status pill: Trial booked · Trial running · Day X of N · Form pending · Assessed · Quote sent · Converted · No sale.
- Lines: Trial (trainer, dates) · Form (filled by, goals, suggestion) · Quote · Billed / Closed (No sale · reason · by MXM or the system). PT interest line while one is open.
- Actions by role: MXM / CM: Create quote, Book PT trial, Fill fitness form / Fitness form, No sale, Decline interest. SE: PT interest, Bill quote, Fitness form (view, health hidden).
- **Book PT trial** opens in the drawer work mode (`#ptTrialMode`): Trial package (sets days / sessions / free or paid) · Trainer · Start date · Slot (same each day, preferred time first) · Days table (change any day) · Payment (paid trial, full amount).
- **PT interest** (modal): How it came up* · Send to* · Preferred time* · Remark*. **No sale** (modal): Reason* (8) · Remark (required for Other).
- **Fitness form** (large modal): Goal* (multi) · Height* · Weight* · BMI (auto) · Body fat / Waist / Chest / Hips / Arms / Thighs · Health* (hidden from Sales) · Level* · Routine · Remark* · Package suggestion. Re-assessment shows "was …".
- Plans › PT: session bar with **Used**, sessions table (Day · Time · Status · Trainer paid · Policy version, "Decide" on open issues), **Book session (backup)** for MXM.


## Part 21 (#160–#162)
- PT card wording: "PT trial #N" (was Assessment #N), "Form done" (was Assessed), "No PT trial yet".
- Left column adds two cards under NEXT STEP: **Onboarding n/5** (items, who / when, Assign + Mark done for the Intro session) and **Assessment** (stage + detail, last outcome, next due, progress, Start / Continue / Open assessment). Tasks tab: one Onboarding row that expands.
- The Assessment wizard opens in the drawer work mode (see features/assessments/README.md).

## Part 22 (#164–#166)
**Tabs (client):** Timeline · Tasks · Details · Docs · Plans · **Transactions** · **Items**.

| Screen | For |
|---|---|
| Transactions | Every money entry, newest first; filter chips All · Bills · Payments · Upgrades · Key fob · Items · Refunds; Total paid (= Lifetime) · Due · Billed on top. |
| Items | FF ID + key fob (number, status, deposit, Return / Lost / Replace) · free items · items and accessories given. |
| Plans | Packages only (no Corporate sub-tab, no free items). Running card: **Upgrade** button (disabled with the reason when not allowed); upgraded card: "Upgraded from <old> on <date>". |
| Upgrade (drawer work mode `#upMode`) | 1 Choose package · 2 Price difference (read only) · 3 Pay. See docs/upgrade-spec.md. |
| Tasks | Onboarding master task (5 sub-tasks) + manual and system tasks (tag Manual / System). Follow-ups stay in the Timeline. |

| Field (Upgrade) | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| New package | card choice | Yes | — | — | Same type, higher price, active at the branch |
| Discount on the difference | number ₹ | No | — | 0 | Within the seller's discount limit |
| Amount now | number ₹ | Yes | — | To pay | 0 … To pay; less = Due |
| Due by | date | If partial | — | — | |
| Method + reference | select + text | Yes (amount > 0) | — | first active method | Shared payment part (duplicate reference warning) |

States: transactions empty ("No money entries yet"), no entries of a type, Upgrade done state, field errors; button disabled with reason (PT for SE, no bigger package).

## Part 25 (#169): ProfileClean + AssessSteps
Screens: client profile left column (docs/designs/ProfileClean.dc.html); Assessment work mode (docs/designs/AssessSteps.dc.html).
Flow: Work line → Tasks tab (Next step, Onboarding, PT trial cards) · Assessment line → Assessment work mode · Payment due → Collect payment · Renew → Renew · PT trial → Create quote / Book PT trial · FF ID / key fob → Add FF ID / Assign fob.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Photo status | derived | — | — | — | Active / Expired / Ex-client (lead: stage) on the photo corner, colour + words |
| Email | text + copy | No | — | "No email yet" | Copy button beside it |
| Work line | derived row | — | — | — | Title, one sub-line, status chip, chevron; count "N open" |
| Assessment trainer | select | Yes | — | — | 320 px, same size as the date; "The trainer gets notified" |
| Assessment date | date | Yes | — | today | "Trainer must complete it within 7 days" |

States: empty work list "Nothing open for this client"; loading skeleton; error Retry; Closed summary after Close assessment.
Status: Ready for review.

## Part 26 (#170): left column, drawer width, Back, Corporate entry
- **Left column**: 30% of the drawer, at least 320 px and at most 400 px (`--profile-left`). The status chip in "Work for this client" has its own column, so it never covers the text. Owner · source · last activity wraps to 2 lines instead of being cut off.
- **Drawer width**: the profile and every work mode (Convert, Renew, Buy PT, Upgrade, Book trial, Book PT trial, Assessment) use exactly the Drawer width setting. "One size wider" and the 80% minimum are gone. On tablet it is 92%. All drawers are listed in docs/drawers.md.
- **Back**: a work mode opened from a page (a list row, Today) closes back to that page and leaves the URL alone. Opened from the profile, it returns to the profile.
- **Corporate entry**: "Corporate entry: FF ID & key fob" is the same section with the same label for every client, in Convert, the profile work list, the Items tab and Today. This undoes the #169 corporate-only label.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Drawer width (You › Display) | slider 50–95 % step 1 + quick 60 / 70 / 80 / 90 | — | — | 90 % (#172) | Per user; tablet always 92 % |
| Text size (You › Display) | slider 90–120 % + Small 92 / Medium 100 / Large 112 | — | — | 100 % | #172; every text token scales |
| Search bar width (You › Display) | slider 200–480 px + Narrow 300 / Medium 400 / Wide 480 | — | — | 400 px | #172 |

Status: Ready for review.

## Part 26b (#171): work modes, success cards, tabs, onboarding actions
- **Work modes** (Convert, Renew, Buy PT, Upgrade, Book trial, Book PT trial, Assessment):
  - The body is light neutral and the content sits in section cards.
  - The header reads "← Back to <page or profile>" · avatar · name › title.
  - The footer buttons sit inside the content column and stay at the bottom.
  - Every finished action ends on the shared **success card**: a large tick, a bold result ("Renewed till …"), bold values (package, dates, receipt, paid, balance), and the back button plus Collect payment when something is still due.
- **Assessment**: a client card on the right (plan, PT / no PT, last assessment + outcome, health flag) and "This assessment" (due, finish by, trainer). Step 1 shows each trainer's next free slot and the date chips Today / Tomorrow / Pick date.
- **Locked Sales rep**: a read-only box with the full name. **Payment row**: Method · Amount · Reference · Slip on one line.
- **Tabs**: counts inline ("Docs 1"); no wrap; the row scrolls sideways on tablet.
- **Onboarding in the Tasks tab**: FF ID → Add FF ID, Key fob → Assign key fob, Documents → Upload ID proof + Photo, Intro session → Assign / Mark done. Each opens a modal over the Tasks tab and you stay on Tasks. The whole row is clickable.
- **Docs tab**: Medical form files are hidden from roles without Health forms (view), with a one-line private note.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Upload document · type | select (active types; Medical form only with health access) | Yes | — | first missing type | From the onboarding item: only the types it still needs |

Status: Ready for review.



## Part 26c (#172): one profile

### Screens
| Part | What it is for |
|---|---|
| Header (profile + every work mode) | "← Back to <page>" · icon + **Client profile / Lead profile / Assessment · Open** + "1 of 14" · avatar, name, status chip · ‹ › (J / K). No ✕, Esc = Back. |
| Left column (lead, client, view only) | Photo + status badge, name, mobile / email (copy), tags, facts, owner line, money boxes (only with money), **Email · Follow-up · Note**, "Work for this lead / client", bottom actions (Convert · Book trial · More / Renew). View only: small "View only" note + PT quote card, no action row. |
| Note modal (`App.addNote`) | One text box; saves a note to the timeline. Replaces the composer under the timeline. |
| Timeline filter | Kind chips (All · Follow-ups · Notes · WhatsApp · Milestones) + one searchable **People** dropdown (name · role, only people with entries here). |
| View as (demo) modal | Role → Branch → Person (top-bar avatar menu). |

### Flow
- Any list / Today / search → `App.openProfile(id)` → the same drawer. Back = closes to that page.
- Note button → Note modal → Save → timeline entry + toast "Note saved".
- Work list row → its action (Log outcome, Add follow-up, Re-open, Renew, Collect, PT quote …) or the Tasks tab.

### Fields
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Note | text area (Full) | Yes | No | — | "Write the note first." |
| People (timeline) | searchable select | No | — | Everyone | Users who made entries on this profile + System |
| View as · Branch | chips | Yes | — | the person's branch | Only branches with active people in the role |
| View as · Person | chips | Yes | — | the only person, else none | "Choose the person." Kept in sessionStorage (`mock.person`) |

### States
- Loading: skeleton rows in both columns; the header shows name without the status chip.
- Error: "Couldn't load this profile" + Retry.
- Empty timeline (filter): "Nothing here yet. Use Note above to add one."
- Disabled actions: the reason in the shared tooltip (title + text).

Status: Ready for review.


## Part 26h (#178): Assessment tab (clients)
| View | What it shows |
|---|---|
| List | Bar "Every 45 days · this client's assessments"; current assessment card (title, finish-by / trainer / overdue line, chip, Start / Continue); past cards newest first (date, trainer + weight / body fat change, outcome chip, ›). One card when there is no history. |
| Form | Sub-header bar (Back to assessment list · Assessment #N · status · chip · due / finish by / trainer), stage boxes, step message, section cards side by side, footer bar Cancel + primary. Same fields as the assessment steps (see features/assessments/README.md). |
| Past (read only) | Sub-header (Back · Assessment #N · date · outcome · Read only), Numbers card, Forms and notes card. |

Flow: Assessments row → this tab (list); Start / Continue / Work list / Tasks / Today → this tab with the form open; Back in the sub-header → the list; the drawer header Back → the page.
States: no assessments → "No assessments yet"; not mine → "View" (read only). Red dot on the tab when one is due / overdue.
