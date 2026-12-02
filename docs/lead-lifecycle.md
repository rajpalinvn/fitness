# Lead lifecycle

Spec for the mockup team and the build team (.NET Core API + React). It covers how a lead moves through stages, who owns it, how changes are recorded, and who gets told. Decisions #104–#109; grid rows in docs/permissions.md.

## 1. Two dimensions
A lead has two independent states:

| Dimension | Values | Changed by |
|---|---|---|
| **Stage** | New, Contacted, Trial (automatic while a trial runs), Negotiation, Lost. **Converted** = the person becomes a Client (same record, badge Client). | Staff (New / Contacted / Negotiation), Book trial (Trial), Mark lost / Re-open, Convert. |
| **Ownership** | An owner (a user with `leads.own`), or **Unassigned** + a reason: `New`, `Released`. More reasons may be added later (e.g. "Released by owner"). | Assign / change owner (#99), Take (#100), Release (#100), Re-open (L22), transfer pick (#109), cross-branch takeover (#106). |

- Stage and ownership change independently: a Lost lead keeps its owner, and an Unassigned lead can be in any open stage.
- Clients will use the same ownership model for renewals later (owner = who renews them, the same reasons).
- The ownership clock starts when the current owner got the lead (assigned / taken / changed / re-opened / cross-branch takeover). This clock drives inactivity release (#100), which runs daily at 02:00 India time (#119).
- Unassigned leads can't get follow-ups: take or assign first (#119). "Closed by system" notices go to the owner and the follow-up's assignee if different (#119).

## 2. Events (rule)
**Every state change is an EVENT**, and the timeline is built from events in human language ("Priya (Sec 31) added a follow-up for themselves · walked in").

```
Event { id, personId, type, from, to, reason, remark, byUserId, at, branchId }
```
- `byUserId` = null for the system (release job, auto-close).
- `branchId` = the lead's branch at the time of the event (after the change for moves).
- Events are never edited or deleted.

| Type | from → to | reason (examples) | Timeline example |
|---|---|---|---|
| Created | — → New | source | "Lead created by Priya · Walk-in" |
| StageChanged | stage → stage | TrialBooked (automatic) | "Stage changed · New → Contacted (Priya)" — every stage change except Lost / Re-open / Converted, which have their own events (#118) |
| OwnerChanged | user / null → user / null | Assigned, Taken, Released, Reopened, TransferPick, CrossBranch, BulkChange | "Owner changed from Arjun to Priya by Sunita" |
| BranchMoved | branch → branch | Moved (remark), CrossBranch | "Moved Sec 65 → Sec 31 by Arjun · lives near Sec 31" |
| FollowUpAssigned | — → user | CrossBranch, TransferPick, Owner | "Follow-up person: Priya (Sec 31) · picked by Sunita" |
| FollowUpClosed | user → — | Done, Cancelled, System + remark "<why>" | "Call on Mon closed by system · taken over by Sec 31" |
| TrialBooked | — → trial | free / paid | "Free membership trial booked · 3 days" |
| TrialApproval | Pending → Approved / Rejected | — | "Trial approved by Karan" |
| Converted | stage → Client | package | "Converted to Client · Monthly Membership" — the only event on conversion, no StageChanged (#119) |
| MarkedLost | stage → Lost | lost reason | "Marked lost · Price high" |
| Reopened | Lost → stage | — | "Re-opened by Priya" |
| SalesRepChanged | default rep → rep | — | "Sales rep changed from Karan to Priya by Karan" |
| QuoteRequested | — → asked user | note | "PT quote requested from Meera by Rahul · wants weight-loss PT" |
| QuoteCreated / QuoteUsed / QuoteExpired / QuoteCancelled | Open → Used / Expired / Cancelled | — | "PT quote by Sunita · Quarterly + 12 PT · trainer Deepak · ₹27,800 · valid till 25 Nov" |
| AssessmentStarted / AssessmentClosed (#136) | — → TrialRunning / QuoteSent; Open → Converted / NoSale | PtTrial, QuoteNoTrial; reason of No sale | "Assessment #1 started · PT trial with Sanjay" · "Quote sent (Assessment #1) · Premium PT 3 Months · ₹65,000 · valid till 8 Dec" · "Assessment #1 · Converted" · "Assessment #1 · No sale · quote expired" |
| OwnRequested / OwnApproved / OwnRejected (#133, #136, #137) | — → requester | reason (required to reject) | "Priya SE asked to own this lead · waiting for approval" · "Sunita CM approved Priya's Ask to own · moved from Sec 65 to Sec 31" · "Ritu CM rejected Arjun's Ask to own · <reason>" |
| FollowUpDone / FollowUpRescheduled (#137) | Open → Done | outcome id + name, Talked / Not talked, Note / Reason, next or reschedule id | "Arjun SE talked · Call later" · "2nd follow-up · planned 28 Nov · done 3 days late" · "Rescheduled the Call 28 Nov → 5 Dec" |
| FollowUpCancelled / FollowUpClosed / FollowUpsClosedBySystem (#137) | Open → Cancelled / Closed / Closed by system | reason (required); system: the cause | "Priya SE cancelled the Call planned 28 Nov · Reason: …" · "Sunita CM closed Priya SE's WhatsApp planned 2 Dec · Reason: …" · "System closed 2 follow-ups · because client converted" |
| OwnerChanged reason Handover · UserDeactivated (#137) | old owner → new owner | deactivation reason | "System moved this lead from Ravi SE to Arjun SE · because Ravi was deactivated" |
| SellHereStarted / SellHereCancelled | — | remark | "Sell here started by Priya (Sec 31) · joins today" / "Sell here cancelled · nothing changed" |

**Mockup:** `App.Event.log(personId, {...})` writes the event into `DUMMY.events` and the human line into the timeline.
- New actions write events: owner change, take, release, branch move, transfer pick, cross-branch follow-up / takeover, Sell here, sales rep change, convert.
- The old dummy timelines stay as text (they were written before this rule).
- The build team writes events for every type in the table.

- Other events: FlaggedPaymentReviewed (#118, a flagged duplicate payment reference was reviewed).

## 3. Assignment strategy (setting `newLeadAssignment`)
| Option | Status |
|---|---|
| Manual | **Now.** The creator picks the owner (default: themselves). |
| Round-robin | **Later.** Among users with `leads.own` in the branch. |
| Round-robin among on-shift staff | **Later.** Needs shift data (who is in today). |

## 4. Cross-branch work (#105, #106)
- **Finding the lead:** search by the FULL mobile number across all branches (like the duplicate check). This gives a read-only row. Other branches' leads never show in the normal list.
- **Read-only profile:** shows name, full mobile, owner ("Owner: Arjun Nair (Sec 65)"), branch, stage, source and timeline. No actions.
- **`leads.crossBranchFollowUp`:** "Add a follow-up for myself". It uses #97: an open follow-up assigned to me makes the lead "Own" for me (full profile and my role's actions: Book trial, Convert).
- **`sales.sellCrossBranch`:** "Sell here" = add my follow-up (remark required) and open Convert. It needs `leads.crossBranchFollowUp`.
- **Setting `crossBranchOwnerChange`** = On sale (default) / On first follow-up / Never.
  - On the trigger, four things happen, each with an event:
    - the lead moves to the staff member's branch;
    - the owner becomes that staff member;
    - the old owner's open follow-ups and tasks close as "Closed by system · Taken over by <branch>";
    - the inactivity clock restarts.
  - "On first follow-up" fires on the cross-branch follow-up AND on Sell here (it starts with a follow-up).
  - "Never": owner and branch stay; the seller is only the sales rep.
- **Cancelling Sell here** changes nothing; the only record is a SellHereCancelled event. The follow-up that was added stays.

## 5. Sales rep (#107)
- The default is the person creating the sale, everywhere (including Premium PT). The trainer picked in a PT quote is separate and is not the rep.
- The dropdown lists users with `sales.rep` in ANY branch.
- Every change from the default writes a SalesRepChanged event. There is no separate permission for changing the rep.

## 6. Notification rules (#108)
- **Build note (#120):** until the notification-rules screen exists in the real app, recipients are chosen by permission key. The mockup keeps its rules screen as the TARGET behaviour.
- Settings › Roles & permissions › **Notification rules**: a table of events × roles (RM, CM, SM; "Duplicate payment reference" may be ticked for any role, #117) with a checkbox per cell ("—" where a role can't be ticked). Only the CEO edits it, and each change is audited.

| Event | Default |
|---|---|
| Lead transferred in | CM |
| Lead released (inactive) | CM |
| Cross-branch work on a lead (follow-up / sale) | CM |
| Duplicate payment reference (#117; also drives the Today section "Flagged payments") | CEO |

- A ticked role is notified only for its own branch(es), i.e. the lead's branch.
- **Directly involved people are ALWAYS notified (locked):** the owner, the old owner and the approver.
- Notifications go to the bell (`toUserIds`). More events will come later (PT quote requested, Client assigned to you).

## 7. Who can do what (#104)
- Logic never checks a role name; it checks grid rows only:
  - Owner lists, follow-up person, release and pick lists → `leads.own`.
  - Sales rep list → `sales.rep`.
  - Quick lead owner (#118): default me if I hold `leads.own`; another owner or "Unassigned" needs `leads.assign`; without `leads.own` the lead is saved Unassigned (New). Creating needs `leads.create`; Mark lost needs `leads.markLost`.
  - Trial approver list → `trials.approve` at **Branch** scope in the lead's branch. All-scope users (e.g. CEO) are never listed, but they can approve any trial.
- A trainer is a user with a trainer type, not a role name.
- We add new roles as needed (Marketing and HR added, #114); tenants don't create roles.

- Top-role-only things (settings values marked CEO, the Notification rules editor, the locked CEO grid column) use ONE helper `App.isTopRole()` = the "top role" flag of the real app (#121). No role-name checks remain (the View-as demo user map is mockup-only).

## 7b. PT quotes (#110–#113)
- SE sells membership only. PT / Premium PT: SE "Request PT quote" → CM / MXM "Create PT quote" (trainer, price, discount within the creator's limit, valid N days) → SE bills it locked.
- **Request = Own rule (like #97):** an open request makes the person visible to the asked person, an Open quote to its creator, even with `leads.view` = None, but only view + quote actions. Access ends when the request closes (quote created) and when the quote is Used / Expired / Cancelled.
- Leads and active clients (#130, #136): a client's open quote is billed LOCKED in "Buy PT" (Summary · Payment); a lead's in Convert.
- **PT assessment (#136)** = one round: starts with a PT trial or a quote without a trial, ends Converted or No sale (trial ended without a quote / quote expired or cancelled; nightly job). Card "PT assessment" with ONE action for the viewer.
- **Ask to own (#136, #137 G):** a request with approval. Approvers = `leads.assign` of the requester's branch (self-approval allowed); the owner changes only on approval; owner + requester notified. Cross-branch: the lead MOVES to the requester's branch and old-branch staff's open follow-ups go to the new owner, same date (no owner dialog). Same branch: owner-change dialog, branch stays.
- **No sale (#137 G4):** cancelling a quote does not close the round; No sale only when the trial is over and no quote is open (a quote-only round closes when its quote's valid-till has passed).
- **Buy PT while PT runs (#137 G3):** "Next PT", starting when the current PT finishes (end date or last session, whichever first).

## 7c. Follow-ups (#137)
- Types and outcomes are company-wide admin lists (Settings > Follow-ups); records keep id + name used at the time.
- Log outcome: Did you talk? -> group chips -> Note / Reason -> Reschedule / Next / Ask Lost. Next is required for the OWNER unless they already hold their own open follow-up.
- A follow-up ends only by: outcome (assignee) · Cancel (assignee, reason) · Close (CM / RM / CEO, someone else's, own branch, reason, assignee notified) · System close (one line). Overdue never closes anything.
- Deactivate staff = Hand over work first (Settings > Staff): split equally among the branch's active SEs or one person; follow-ups move with their lead / client.

## 8. Later
Each later item fits on an existing mechanism, so nothing needs a rewrite.

| Later | Fits on |
|---|---|
| Round-robin, and round-robin among on-shift staff (shift data) | setting `newLeadAssignment` + grid row `leads.own` + event OwnerChanged (reason Assigned) |
| The old owner keeps seeing released leads | setting (e.g. "Old owner sees released leads: N days") + scope check |
| Lost leads go to the pool (Unassigned) | setting + event OwnerChanged (reason e.g. LostToPool) + Unassigned reason |
| SMS / WhatsApp channels for notifications | notification rule (a channel column per event) |
| CEO pending-work counts (per staff / branch) | events (counts by type / user) + grid row |
| PT session WhatsApp / SMS / email (#140) | PT session policy `channels` (versioned; switches exist, off) |
| Trainer pay report per month (#140) | ptSessions status × policy version (`PT.paysTrainer`) |
| Native trainer / client apps (#140) | the mobile-first web screens + App.PT rules |
| Unassigned reason "Released by owner" | Unassigned reason list + event OwnerChanged (reason ReleasedByOwner) |
| Branch-wise follow-up types / outcomes | the company lists of #137 + a "branches" column (like lead sources #115) |
| Re-activate a deactivated staff member | user.active + audit (work does not come back automatically) |
| Clients' ownership for renewals | the same ownership model + events on the client |
| Client PT sale without a quote + the paid PT trial adjust on a normal PT sale (#94 c4) | client Sell mode (Renewals) + the Buy PT mode (#136) |
