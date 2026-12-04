# Permission keys (decisions #95, #96, #102)

One list, used by the Roles & permissions screen (`shared/data.js` → `DUMMY.permissionDefs`) and expected by the API.
Keys are stable dotted strings; the grid stores role × key → value.

- **Scope** cells: `None` / `Own` / `Branch` / `All`. Own = leads I own + leads where I have an open follow-up (#97).
  Branch = the staff's branch (all their branches for a multi-branch role). All = every branch of the tenant.
- **Tick** cells: Yes / No. **Number** cells: whole number 0–100 (%). **Pct + cap** cell (`sales.discountMax`): { pct 0–100, capRupees >= 0 }; the LOWER of (pct % of the package line) and the cap applies; cap 0 = no cap; pct 0 = no discount. Premium PT: on the PT part only.
- **Roles** (10 tenant roles, #102, #114): CEO, RM (Regional Manager), CM (Club Manager), SM (Sales Manager), SE (Sales Executive),
  MXM, TR (Trainer), FIN (Finance), MKT (Marketing), HR. Multi-branch roles (branches picked when the user is created, one or
  many): RM, Finance, HR, Marketing. Only CEO has All. Every other role has exactly one branch (#124). SuperAdmin is a platform role (creates tenants + the first CEO account) and has no column.
- **Locked**: CEO has every permission (whole column locked, top tenant role). `settings.rolesPermissions` is locked for every
  role (CEO only). `leads.view` can't go below Own for CEO / RM / CM / SM / SE ("an owner can always see and log follow-ups on
  their own leads"). Validation, not a lock: at least one role besides CEO keeps `leads.assign`.
- Trainer, MXM and Finance have no lead / sales access by default (PT and payment rows come later); their cells are editable.
- Marketing and HR (#114): None / No / 0 on every lead, trial, sales and client key. Marketing views + edits Lead sources.
  HR has nothing in the mockup yet (staff screens are in the real app only). No role-specific code paths: only grid rows.
- Masters (#114): every master has its OWN View row (old single `settings.viewMasters` dropped, same defaults: SM / CM / RM
  Branch, CEO All locked, others None) plus its existing edit rule. Read-only for SM works as before (banner "View only").
  #115: BRANCH-owned masters (Packages, Items / stock, Lead sources) = scope; COMPANY-wide masters (Lost reasons, Tax,
  Sales rules, Trainer types) = tick. Lead sources are branch-assignable ("Applies to" = all branches, default, or
  selected branches; a region = pick its branches); the lead Source dropdown shows only sources for the lead's branch.
  #116: all masters (Packages incl. which branches sell them, Items, Tax, Sales rules) are COMPANY-level, decided by the
  CEO: `settings.packages` stays a CEO-only tick. The branch part is separate: item stock per branch = `settings.stock`
  (scope; RM / CM manage their branch's stock); selling = the `sales.*` rows.

| Key | Label | Module | Values | CEO | RM | CM | SM | SE | MXM | TR | FIN | MKT | HR | Locked |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `leads.view` | View leads | Leads | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO; floor Own for CEO–SE |
| `leads.viewUnassigned` | View unassigned leads (the "pool") | Leads | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `leads.take` | Take an unassigned lead ("Take this lead") | Leads | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `leads.viewLost` | View lost leads | Leads | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `leads.editLocked` | Edit locked lead fields: Mobile, Source group (source, campaign, referred by), Inquiry type; reason required (#134) | Leads | tick | Yes | Yes | Yes | No | No | No | No | No | No | No | CEO |
| `leads.own` | Can own leads (owner lists, follow-up person, release / pick lists, #104) | Leads | tick | Yes | Yes | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `leads.crossBranchFollowUp` | Add a follow-up for myself on another branch's lead (walk-in / inquiry, #105) | Leads | tick | Yes | Yes | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `leads.export` | Export leads (real app only; no export screen in the mockup, #116) | Leads | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `leads.create` | Create lead | Leads | tick | Yes | Yes | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `leads.assign` | Assign / reassign / change owner (leads and clients) | Leads | scope | All | Branch | Branch | Branch | None | None | None | None | None | None | CEO; at least one other role keeps it |
| `leads.assignFollowUp` | Assign a follow-up to another staff (any branch) | Leads | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `leads.markLost` | Mark lost | Leads | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `leads.reopen` | Re-open lost lead | Leads | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `leads.move` | Move lead to another branch | Leads | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `leads.movePickPerson` | While moving, pick the follow-up person in the new branch directly | Leads | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `trials.book` | Book trial | Trials | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `trials.editLimits` | Edit free-trial limit settings (per person, per branch) | Trials | tick | Yes | Yes | Yes | No | No | No | No | No | No | No | CEO |
| `trials.approve` | Can be picked as trial approver (approve / reject) | Trials | scope | All | Branch | Branch | Branch | None | None | None | None | None | None | CEO |
| `trials.adjustAfterEnd` | Paid trial adjust after it ended (7-day buffer) | Trials | scope | All | None | Branch | None | None | None | None | None | None | None | CEO |
| `sales.sellMembership` | Sell membership packages (#110) | Sales | tick | Yes | Yes | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `pt.quote` | Create PT quote / book PT trial (#110–#112) | Sales | scope | All | Branch | Branch | None | None | Branch | None | None | None | None | CEO |
| `sales.sellPTDirect` | Sell PT / Premium PT without a quote (#110) | Sales | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `sales.sellFromQuote` | Bill a PT quote (#113) | Sales | tick | Yes | No | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `sales.rep` | Can be sales rep (#104, #107) | Sales | tick | Yes | Yes | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `sales.sellCrossBranch` | "Sell here" on another branch's lead (needs `leads.crossBranchFollowUp`, #106) | Sales | tick | Yes | Yes | Yes | Yes | Yes | No | No | No | No | No | CEO |
| `sales.convert` | Convert to Client / Sell | Sales | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `sales.discountMax` | Max discount % · max ₹ (#77, #103) | Sales | pct + cap | 100% · no cap | 50% · no cap | 30% · no cap | 20% · max ₹5,000 | 10% · no cap | 0 | 0 | 0 | 0 | 0 | CEO (set by the club, Q31 closed) |
| `sales.backDate` | Back-date a sale start (current month only, #103) | Sales | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `payments.refund` | Refund / cancel a payment (no screen yet, #103) | Payments | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `clients.view` | View clients (MXM Branch, #130) | Clients | scope | All | Branch | Branch | Branch | Branch | Branch | None | None | None | None | CEO |
| `clients.edit` | Edit client Details + add / log client follow-ups (#126). FF ID is not part of it: `clients.issueItems`, only while empty | Clients | scope | All | Branch | Branch | Branch | Own | None | None | None | None | None | CEO |
| `clients.collectPayment` | Collect payment | Clients | scope | All | Branch | Branch | Branch | Branch | None | None | None | None | None | CEO |
| `clients.issueItems` | Issue FF ID / key fob / item on a client (pending items: add FF ID, assign fob, issue item) | Clients | scope | All | Branch | Branch | Branch | Branch | None | None | None | None | None | CEO |
| `clients.waive` | Waive pending item (#67) | Clients | scope | All | Branch | Branch | Branch | None | None | None | None | None | None | CEO |
| `settings.packages` | Packages | Settings | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `settings.viewPackages` | View Packages (edit: `settings.packages`) | Settings | scope | All | Branch | Branch | Branch | None | None | None | None | None | None | CEO |
| `settings.viewItems` | View Items (edit: `settings.packages`) | Settings | scope | All | Branch | Branch | Branch | None | None | None | None | None | None | CEO |
| `settings.viewTax` | View GST rates (read-only slabs, #144) (company-wide; edit: `settings.packages`) | Settings | tick | Yes | Yes | Yes | Yes | No | No | No | No | No | No | CEO |
| `reports.collections` | Reports › Collections (money in / out) | Reports | scope | see grid | SE Own · CM / RM Branch · CEO / FIN All (#142, #147) |
| `reports.cashView` | View the cash drawer | Reports | scope | see grid | CM / RM Branch · CEO All (#146) |
| `reports.cashClose` | Close day (count cash, lock the day) | Reports | scope | see grid | CM Branch · CEO All (#146) |
| `settings.viewSalesRules` | View Sales rules (company-wide; edit: `settings.packages`) | Settings | tick | Yes | Yes | Yes | Yes | No | No | No | No | No | No | CEO |
| `settings.viewTrainerTypes` | View Trainer types (company-wide; edit: `settings.rolesPermissions`) | Settings | tick | Yes | Yes | Yes | Yes | No | No | No | No | No | No | CEO |
| `settings.viewLeadSources` | View Lead sources (branch-assignable, #115; SE Branch for the Source dropdown; no screen yet) | Settings | scope | All | Branch | Branch | Branch | Branch | None | None | None | Branch | None | CEO |
| `settings.editLeadSources` | Create / edit Lead sources (Branch = only sources for my branches; no screen yet) | Settings | scope | All | Branch | None | None | None | None | None | None | Branch | None | CEO |
| `settings.viewLostReasons` | View Lost reasons (company-wide; no screen yet) | Settings | tick | Yes | Yes | Yes | Yes | No | No | No | No | No | No | CEO |
| `settings.editLostReasons` | Edit Lost reasons (company-wide; no screen yet) | Settings | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `settings.stock` | Accessory / key fob stock (#56) | Settings | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `settings.editInactivity` | Edit inactivity release days | Settings | tick | Yes | Yes | Yes | No | No | No | No | No | No | No | CEO |
| `admin.viewBranches` | View branches (Admin screens, #125) | Admin | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `admin.editBranches` | Edit branches (All = also add a branch; the Region field needs `admin.regions`) | Admin | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `admin.viewStaff` | View staff | Admin | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `admin.editStaff` | Edit staff role + branches (Branch = staff whose branches are all mine; picks only my branches; never the top role) | Admin | scope | All | Branch | Branch | None | None | None | None | None | None | None | CEO |
| `admin.regions` | Regions: add / rename / switch off; set a branch's region | Admin | tick | Yes | No | No | No | No | No | No | No | No | No | CEO |
| `settings.rolesPermissions` | Roles & permissions | Settings | tick | Yes | No | No | No | No | No | No | No | No | No | every cell (CEO only) |

Note on `trials.approve`: this is who CAN approve / reject a pending trial (CEO = All, locked). The "Approval asked from"
dropdown at booking (L1b, #94) is a separate rule: it lists only the SM, CM and RM of the lead's branch who have `trials.approve`.
The CEO never appears in that dropdown but can approve / reject any pending trial (e.g. from a pending approvals list).

## Settings values (numbers, not per role)
| Key | Label | Default | Range | Changed by |
|---|---|---|---|---|
| `freeTrialsPerPerson` | Free trials per person (all branches) | 2 | 0–10, whole | grid row `trials.editLimits` |
| `freeTrialsPerBranch` | Free trials per branch | 1 | 0–10, ≤ per person | grid row `trials.editLimits` |
| `paidTrialAdjustBufferDays` | Paid trial adjust buffer after it ends | 7 | 0–30 days | CEO |
| `inactivityReleaseDays` | Release inactive leads after | 7 | 1–90 days | grid row `settings.editInactivity` |
| `releaseWarnDaysBefore` | Warn the owner before release | 1 | 0–89, < inactivity days | grid row `settings.editInactivity` |
| `exClientAfterDays` | Ex-client after (days without an active package) | 30 | 0–365 days | CEO |
| `ptQuoteValidDays` | PT quote valid for (#111) | 7 days | 1–90 days | CEO |
| `ptTrialsPerPerson` | PT trials per person (#112) | 0 = no limit | 0–20 | CEO |
| `crossBranchOwnerChange` | When another branch's staff works on a lead, owner changes (#106) | On sale | On sale / On first follow-up / Never | CEO |
| `newLeadAssignment` | New-lead assignment | Manual | Manual (Round-robin and on-shift round-robin later) | CEO |

Every saved change (permissions, settings values, trainer types) goes to the audit log: who, when, tab, what, old → new.

## How the ownership rows are used (c4, #97–#100)
- `leads.assign`: Change / Assign owner in the profile, bulk "Change owner" on Leads, a client's owner, and picking the
  follow-up person for a "Transferred in" lead (needs Branch or All). One dialog: `App.Owner.change` (#99).
- `leads.assignFollowUp`: the "Assigned to" field in the follow-up form. Here "Own" = leads I OWN only (not leads where I am
  just the assignee).
- `leads.move` / `leads.movePickPerson`: "Move to another branch" in the profile More menu; with the pick row the dialog also
  asks for the new branch's Sales Executive + due date.
- `leads.viewUnassigned` / `leads.take`: Unassigned leads (reason New / Released) in Leads and Today; "Take this lead".
- `leads.reopen`: re-opening someone else's lost lead makes you the owner (owner dialog if anything is open).

## Lifecycle rows and notification rules (c8, #104–#109)
- Logic never checks a role name. Owner / follow-up person / release / pick lists = `leads.own`; sales rep list = `sales.rep` (any branch); trial approvers = `trials.approve` at **Branch** scope in the lead's branch (All-scope never listed).
- Cross-branch: `leads.crossBranchFollowUp`, `sales.sellCrossBranch` (needs the first). Without them, another branch's lead (found by the full mobile) is read-only.
- Notification rules (Roles & permissions › Notification rules, CEO): event × RM / CM / SM, default CM only, own branch(es) only; directly involved people always notified. Spec: docs/lead-lifecycle.md.
- PT quotes (c9, #110–#113): Convert shows PT / Premium PT only with `sales.sellPTDirect`; others pick a "PT quote" (needs `sales.sellFromQuote`). Membership packages need `sales.sellMembership`. PT trials only with `pt.quote`. Quote ask list = `pt.quote` at Branch scope in the person's branch. Notification rule "PT quote requested" (default no extra roles; the asked person always). CEO's "all pending approvals" = `trials.approve` All.
