# Decisions

1. Scope: Leads, Follow-ups, Tasks, Lead → Client conversion only.
   Payment/billing is a later module; conversion ends at a
   "Proceed to Payment" placeholder.
2. One person = one profile shared by lead and client.
3. Rule "money taken = client": Free Trial stays a Lead (shown as a timeline
   event). Trial Paid and Paid packages convert the lead to a Client.
    Changed by #92: client = bought a Membership or Premium PT; a paid trial stays a Lead.
4. Explicit "Convert to Client" step (stepper), separate from the sale.
5. Every open lead must have a next follow-up date. "No activity" means no
   follow-up set or follow-up overdue. No auto "new lead" or "no visit" tasks.
6. Follow-up and Task are separate. Follow-up = talking to the lead (call,
   WhatsApp, visit) with an outcome. Task = staff work with a due date.
7. Follow-up outcome is its own field. Choosing "Not interested" asks
   "Mark as Lost?" (never silent). Follow-ups are assigned to the lead owner
   by default. There is ONE add-follow-up flow used everywhere. Follow-ups
   are cancelled, never deleted.
    Changed by #97: a follow-up can be assigned to staff other than the owner (any branch); owner unchanged.
8. Task statuses: Open, Done, Cancelled. Overdue is shown from the due date.
   No task categories (visibility comes from the permission matrix).
9. Lead stages are configurable; Converted and Lost are fixed system stages.
   Lost needs a reason. A lost lead can be re-opened (old reason cleared).
    Changed by #101: stages are the fixed 5 (New, Contacted, Trial, Negotiation, Lost); Converted is not a stage.
10. Short lead form: name + mobile required; owner and branch prefilled;
    temperature default Warm; everything else under "More details".
11. Mobile stored with country code (default +91). Unique company-wide.
    Search matches with or without +91 or a leading 0.
12. Email, FF ID (ID from another software, optional) and key fob are all
    unique company-wide.
13. Key fob: each branch has its own stock. A fob is assigned only on a Paid
    membership (never on any trial), picked from that branch's stock, and
    stock goes down. Statuses: In stock, Assigned, Lost, Returned.
    Profile actions: Return, Lost, Replace.
14. Package price is NOT editable at sale. Discount needs a reason.
    Sale types: Trial (free), Trial Paid, Paid. Special approval: later.
    Changed by #92, #93: 4 package categories incl. Premium PT; trials get no discount; special approval = Roles & permissions grid (#96).
15. Roles: SuperAdmin, CEO, Regional Manager, Club Manager, Sales Manager,
    Sales Executive, Trainer, MXM. One clear permission matrix, no hidden
    exceptions. Matrix will be provided later; until then use simple
    placeholders (Sales Executive = own leads; managers = their branches).
    Mockups include a "View as role" switcher.
    Changed by #95, #96: roles are fixed (9 keys incl. Finance) and permissions come from the Settings grid; placeholders end.
    Changed by #102: SuperAdmin is a platform role, not a tenant role; the 8 tenant roles are CEO, RM, CM, SM, SE, MXM, Trainer, Finance.
16. Multiple branches: a branch switcher in the top bar and a branch filter
    on lists.
17. Extensibility: every lead has a Source and an optional external ID, so
    future auto-sync (e.g. Meta/Facebook leads) adds a source, not a redesign.
    Synced leads show a badge and land in "Unassigned new leads".
    Changed by #100: Unassigned leads carry a reason (New / Released); who sees and takes them comes from the grid.
18. Desktop + tablet only. Mobile app later.
19. Duplicate mobile check. Same branch: show the person's name +
    "Open profile". Another branch: always show that it exists, with branch
    and owner name only — "Already exists in Golf Course · Owner: Pooja" —
    plus a "Request access" button (mockup: toast only, no action yet).
20. Packages: types Trial, Trial Paid, Membership, PT. Membership and PT are
    sale type "Paid". PT-only packages never get a key fob (PT needs an
    active paid membership, so the client already has one).
    Changed by #92: package categories are Membership, PT, Premium PT, Add-on; trial is a flag on a package, not a type.
21. Leads list default view = open leads only. Lost leads appear only via
    the Lost card or the Lost stage filter. "Needs attention" card is first.
22. Sidebar count badges (scoped to the "View as" role + top-bar branch):
    Today = overdue + no follow-up set (same rule and number as the
    "Needs attention" card); Follow-ups = open follow-ups due today;
    Tasks = the current user's open tasks. Hidden at 0, "99+" above 99.
23. App shell is shared by every page. "View as role" lives in the avatar
    menu and is shown as a "Demo · Viewing as" chip (demo tool only).
    Sidebar collapse is remembered per session; tablet starts collapsed and
    expanding it overlays the content.
24. Follow-up timing is by calendar date, not time. "Overdue" = due date
    before today (red). Anything due today is "Due today" (amber), even if
    its time has passed. Due after today = "Scheduled" (green). The same
    rule is used everywhere (list badge, NEXT STEP box, sidebar badges,
    "Needs attention"), so one follow-up is never counted as both.
25. Log outcome: outcome chips Interested, No answer, Call later, Will visit,
    Not interested. "Not interested" asks "Mark as Lost?". After saving an
    outcome the next follow-up is always asked (quick picks Tomorrow /
    3 days / 1 week / custom), unless the lead was marked Lost or is a
    client. If another open follow-up already exists, it is shown instead
    of asking again. There is no "skip": every open lead needs a follow-up.
    One shared component (shared/followup.js) is used by the list
    "+ Follow-up", the drawer quick action, the NEXT STEP button and the
    timeline composer.
26. Lost leads: notes allowed; follow-ups only after re-opening (buttons are
    disabled with "Re-open the lead first"). Marking a lead Lost needs a
    reason from the lost reasons list; "Other" requires text (stored as
    "Other: <text>"). Marking Lost cancels the lead's open follow-ups
    (status Cancelled, reason "Lead marked as Lost"; never deleted).
    Changed by #101: re-opening someone else's lost lead (allowed by scope) makes you the owner; owner-change dialog (#99) if anything is open.
27. Client NEXT STEP: green when more than 15 days left on the membership;
    amber "Renewal due soon" at 15 days or fewer; red when expired.
    Changed 17 Nov (c6): Renewal due / Expired is worked out PER PACKAGE (membership and PT each on their own, <= 15 days = renewal due). The Clients "Renewal due" card counts clients with ANY package renewal due; the badge says which ("Membership renewal due" / "PT renewal due"). The profile shows a badge per package; NEXT STEP shows the most urgent package ("Membership renews in 12 days").
28. Docs tab: upload placeholder with a type picker: ID proof,
    Waiver/consent form, Medical form, Photo, Other.
29. Re-open: the lead returns to the stage it had before it was lost
    (fallback Contacted), the old lost reason is cleared, "Re-opened by
    <name>" is added to the timeline, and the next follow-up is asked
    straight away.
    Changed by #101: if the stage before Lost was Trial and no trial is running, re-open returns to Negotiation.
30. Key fob actions on a client: Return (fob status Returned), Lost (fob
    status Lost), Replace (pick why: old fob Lost or Damaged/returned, then
    pick a new fob from the home branch stock; stock goes down by one).
    A Paid client without a fob can "Assign from stock". Trial Paid never
    shows a fob.
31. Client profiles hide the stage and temperature badges. They show
    "Client" plus a membership status badge: Active (> 15 days left),
    Renewal due (15 or fewer), Expired, the same rule as NEXT STEP (#27).
    Changed 17 Nov (c6, #103): the CLIENT-level status (Active / Expired / Ex-client) uses the LATER of membership end and PT end; the Expired card stays client level.
32. The timeline section for open follow-ups (including overdue ones) is
    called "Open follow-ups".
33. Linkable profiles: opening a drawer sets the URL hash to
    #lead-<firstname> or #client-<firstname> (plus -<id> if two people share
    a first name). Opening a page with that hash opens the drawer; a lead
    link still works after the person becomes a client. Closing the drawer
    clears the hash. Works on every page that loads the profile drawer.
34. Search is inline: click or Ctrl+K expands the same top-bar field in place
    (smooth width animation) with results attached directly below. Esc or
    outside click collapses it. No separate command palette. Animations
    respect the reduced-motion setting.
35. Settings → Display holds per-user preferences (session storage in the
    mockup, per-user settings in the real app), as presets only: drawer
    width 60/70/80/92% (default 70%), density Compact/Comfortable/Spacious,
    text size Small/Medium/Large, search bar width Narrow/Medium/Wide,
    sidebar default Expanded/Collapsed, plus "Reset to default". They are
    applied as data attributes on <html> that switch token values, so pages
    need no changes. On tablet the drawer is always at least 92%. Other
    Settings sections show as "Coming soon" until built.
36. Lead people. CreatedBy (`createdByUserId`) never changes. Owner
    (`ownerUserId`) is who brought / handles the lead: required at creation,
    defaults to the creator, changeable, with an owner-change history
    (`ownerHistory`). Sales rep (`salesRepUserId`) gets the credit per SALE
    LINE, exactly one rep per line. Default, can change: the sales rep
    defaults to the lead owner and can be changed at sale.
    Changed by #97, #98: when a follow-up assignee (or the new-branch SE) converts, they are the sales rep by default; the owner never changes by this.
    Changed by #107: the sales rep default = the person creating the sale (everywhere, incl. Premium PT); the dropdown lists users with `sales.rep` in any branch; every change = SalesRepChanged event.
37. Follow-up statuses: Open, Done (staff did it), Cancelled (by staff, with a
    reason), Closed by system (reason: Client converted / Lead lost / Client
    transferred). The system never marks a follow-up Done. Owners of
    follow-ups closed by the system get a notification. This replaces
    "cancelled when lost" in #26 and the plan for conversion.
    Changed by #99, #100: new system close reasons "Owner changed" and "Released (inactive)".
38. Mobile is required and unique company-wide. Email is optional and unique
    when given (no email: receipts go by WhatsApp only).
39. Free trial can be taken many times; show a warning "This is their 3rd
    free trial". Capping comes later from admin.
    Changed by #94: free-trial limits are settings (default 2 per person, 1 per branch), counted by mobile across branches; over the limit the button is disabled.
40. FF ID (permanent client ID from the corporate software) and key fob come
    only after the client is entered in the corporate software. Free trial:
    never. Paid trial: admin rule later. Paid membership: required. FF ID
    and key fob show as SEPARATE pending items ("FF ID pending", "Key fob
    pending") until filled. Both unique company-wide. A fob can be reissued.
    Changed by #93: FF ID is mandatory at Convert to Client (key fob may stay Pending); no trial ever gets an FF ID or fob.
41. Start date: today up to 30 days ahead (back dates: open question, not
    allowed for now). No overlapping membership and no overlapping PT for the
    same client on the same date. Expiry is by calendar days with the start
    day included (7 days from Mon ends Sun).
    Changed by #94: staff can never back-date; only the system sets a past start date, only for the running paid trial adjust (membership start = trial start).
    Changed by #103 (Q1): start = today by default; FUTURE start dates are NOT allowed at sale ("up to 30 days ahead" removed); back date only within the CURRENT month and only with the grid row `sales.backDate` (CEO yes, locked; others No, CEO can grant). The running paid trial adjust (system-set start, #94) is exempt. Trial booking dates unchanged.
42. PT longer than the membership: allowed with a warning; the seller must
    tick an acknowledge checkbox.
    Changed 17 Nov (c6): the warning now says "After the membership ends on <date>, PT sessions can't be used until the membership is renewed." (text in App.ptLongerWarning; shown when PT is sold on its own in the client Sell mode, built with Renewals). Premium PT: same rule if the membership part ends first.
43. Couple PT: both people must be clients with an active membership.
44. Upgrade (membership and PT): only to a higher price, validity from the
    ORIGINAL start date, full paid amount adjusted. PT upgrade payout: past
    session payouts are frozen; new rate = (new price - value used) /
    remaining sessions (remaining = new sessions - used). Trainer screens show
    a "Rate updated · upgrade" badge with this explanation. Upgrade UI later.
45. Transfer (first Add-on): permanent home branch change with history, fee
    as an Add-on sale line (free allowed), owner unchanged by default, open
    follow-ups "Closed by system" (Client transferred). Transfer UI later.
46. Free items in a package. Default, can change: rule per item "Once per
    client" (default; skipped if the client ever got this item free) or
    "Every sale". Out of stock: the sale continues, the line is "Pending
    issue", and a manager can "Waive" it with a reason.
47. Package audience: New / Renewal / Both. Default, can change: Both.
48. Conversion: the mockup converts on "Proceed to Payment". The real app
    converts only when payment succeeds (#3 "money taken = client"). PT
    packages are disabled for leads (#20). Price locked, discount needs a
    reason (#14). Discount limits by role are PLACEHOLDERS until admin
    settings exist: Sales Executive max 10%, Sales Manager max 20%, other
    roles no limit. Converting an unassigned lead makes the converting user
    the owner.
    Changed by #92, #96, #100: client = Membership / Premium PT bought; discount limits live in the grid; taking an unassigned lead is the explicit "Take this lead" button.
49. Tax categories are an admin master (Settings → Items & stock → Tax
    categories): name, GST rate, active. Prices are stored INCLUDING GST; GST
    is worked out backwards: GST = price × rate ÷ (100 + rate). No rate is
    hardcoded in logic. Dummy: Gym services 5%, Goods 18%, Goods 12%,
    Exempt 0%.
50. Packages (Settings → Packages): category Membership / PT / Add-on;
    sub-type optional from an admin list (Membership, PT); Add-on kinds are
    fixed in code (first: Transfer). Fields: name (unique), trial Yes/No,
    people Single/Couple (PT only for new packages), days, sessions (PT),
    price incl. GST, GST category, price effective from, requires active
    membership (always on for PT), branches, audience, free items, active.
    The result is derived, never typed: Free trial (trial + price 0, stays a
    Lead) / Paid trial / Paid. Price 0 without trial is an error, except an
    Add-on (a free Transfer is allowed, #45).
    Changed by #92: category list is Membership / PT / Premium PT / Add-on; Premium PT adds a required reference membership price; the "Premium" sub-type label is removed.
51. Price history: a price applies from its "effective from" date. A new
    price can't start in the past; the current price is the latest one on or
    before today; upcoming prices show on the list.
52. After the first sale a package's category, trial, people, days and
    sessions are locked ("Locked: sold"); "Copy as new" creates a new
    package with those fields open. Name, price (with a date), GST category,
    branches, audience, free items and active stay editable.
53. ONE item list for accessories, free items and the key fob: name (unique),
    cost price (required), selling price incl. GST (required, admin only),
    GST category, active. Return / refund policy fields are reserved, not
    used yet.
54. Accessory stock per branch: Stock in (quantity + note), current quantity,
    movement history. Free items given at a sale reduce stock; out of stock
    makes the line "Pending issue" (#46).
55. Key fob deposit: one amount = the Key fob item's selling price (dummy
    ₹1,200), not per branch or per fob, collected as its own line in the same
    sale. Refund full or partial with a reason (only once the fob is
    Returned). Replace: see #58. Fobs are
    added one number or a range (same prefix, up to 500 at a time); existing
    numbers are listed and skipped. Each fob keeps an assignment history.
56. Access, PLACEHOLDER until the permission matrix: packages and item
    masters (incl. tax categories) create/edit = SuperAdmin, CEO; view =
    managers (Regional, Club, Sales Manager). Selling prices are shown to
    SuperAdmin/CEO only. Accessory stock and key fobs = Club Manager and
    above, for their own branches. Others see "You don't have access".
    Changed by #96: access comes from the Roles & permissions grid (Packages = CEO; stock = CM / RM Branch, CEO All).
    Changed by #102: masters / selling prices / stock edit = CEO (grid), not "SuperAdmin / CEO".
57. Packages offered when converting a lead: active, sold at the lead's
    branch, audience New or Both, not Add-ons; PT stays disabled (#20).
    Changed by #93: Convert offers Membership and Premium PT packages only; trial packages move to Book trial.
58. Key fob deposit on Replace: if the old fob was damaged / returned, the
    deposit moves to the new fob. If the old fob was LOST, its deposit is
    forfeited and the new fob needs a NEW deposit (its own sale line).
    Refunds only once a fob is Returned; a Lost fob forfeits its deposit.
    Assigning a fob to a client without one collects a new deposit.
59. Couple packages are PT only. There is no couple membership package.
60. Confirmed: a free Add-on (price 0) is allowed (#45, #50); accessory
    stock is managed by Club Manager and above for their own branches (#56).
61. Today is the first screen staff see. Sections, each with a count, up to
    5 rows, ONE main action per row and "View all": "Overdue or not set"
    (overdue follow-ups AND open leads with no follow-up, so the page always
    matches the sidebar Today badge, #22; action Log outcome or Add
    follow-up), "Due today" (Log outcome), "My open tasks" (Mark done),
    "Unassigned new leads" incl. Meta synced (Assign), "Clients with pending
    items" (FF ID pending / Key fob pending / Pending issue; action for the
    first item: Add FF ID / Assign fob / Issue item). Empty sections say
    something positive ("All caught up", "Nothing due today"). Sections
    follow the "View as" role and the top-bar branch. Trainer and MXM see
    only My open tasks.
    Changed by #100, #98: "Unassigned new leads" follows the grid row "View unassigned leads" (CM / RM / CEO by default) and shows the reason; Today also gets "Transferred in · needs follow-up person" for the CM.
62. Add FF ID, Assign fob and Issue item: the client's sales rep, Sales
    Executives and Sales Managers of that branch (they are the front desk
    and do sales / billing), and managers above them. NOT MXM, not Trainer.
    Waiving a free item (#46) is for Sales Manager and above, with a reason.
    Changed by #96: Collect payment and Waive pending item are grid rows (Waive = SM and above, Branch).
63. Only managers assign leads. Sales Executives do not see unassigned
    leads. Auto-assign (round-robin) may come later with Meta sync (see
    docs/open-questions.md).
    Changed by #96, #100: assign / reassign is a grid row (SM / CM / RM Branch, CEO All); SEs see unassigned leads only if the grid gives them View + Take.
64. Bigger flows open IN the profile drawer as a wide work mode, never as a
    modal over the drawer. Convert to Client = "Sell mode": header
    "<Name> › Convert to client", "Back" returns to the profile, same steps.
    Width = the larger of the user's drawer width and 80% (tablet 92%).
    Esc or outside click also go back to the profile (nothing saved).
    Renewal, Upgrade and Transfer will reuse the same mode (App.DrawerMode).
65. Sell mode is laid out like a checkout: steps on the left, a sticky Bill
    summary on the right (below the steps on tablet). It shows the person,
    every sale line (package, free items, key fob deposit), price, discount +
    reason, GST included and "Total to pay", and updates live. No separate
    "Final price" box.
66. Package step: packages in accordions by category (Free trial, Paid trial,
    Membership, Personal training) with a count; the first group with
    packages is open. Search by name across groups. Each card shows its free
    items; a "Once per client" item already received shows "(already
    received)" and is Skipped.
    Changed by #93: Free trial / Paid trial accordions move to Book trial; Convert shows Membership and Premium PT groups only.
67. FF ID and key fob are ONE section "Corporate entry: FF ID & key fob": a
    conversion step (Paid membership only, both optional, each pending until
    filled), a section on the profile Membership tab, and a group in NEXT STEP
    and Today's pending items. FF ID is no longer in the Details step.
    Changed by #93: FF ID is mandatory in the Corporate entry step; only the key fob can be Pending.
68. Quick lead opens in a drawer (not a modal) from "+ Lead" and "Create lead
    with this number". Fields: name, mobile (live duplicate check #19),
    source, temperature (Warm), owner (me, changeable), branch (top-bar);
    More details: email, gender, birth date, FF ID (optional, unique),
    inquiry type, campaign, remarks. (Updated: FF ID is back, as in the app
    brief.) Mobile comes first, then name (#74). After save the
    profile opens and asks for the first follow-up (#5).
69. The Drawer width setting applies to every drawer (profile, quick lead,
    package / item forms, fob and history drawers). Sell mode is at least
    80%; tablet is always 92%.
70. Free items in the bill: each line has "Issue now / Later". Default
    Issue now when in stock; out of stock is forced Later (Pending issue).
    "Skipped (already received)" stays as is (#46).
71. "+ Add item" in the bill: any active accessory (search), qty, price
    locked from the item master, branch stock shown, out of stock disabled.
    Each added line has a "Free" switch (complimentary) that needs a short
    reason. Stock goes down on conversion. Totals update live: package after
    discount, paid accessories, key fob deposit, GST included, Total to pay.
72. Paid trial: the Corporate entry step shows with an OPTIONAL FF ID (no
    key fob for trials). Left empty, nothing is pending; only a Paid
    membership creates FF ID / Key fob pending. Admin rule may come later.
    (Was Q16.)
    Changed by #92, #93: a paid trial is booked with Book trial, never through Convert; no FF ID on any trial.
73. Discount: [% | ₹] + amount in one row, live line "Discount ₹X · Final
    ₹Y", reason is a dropdown (Festive offer, Referral, Corporate, Staff
    family, Other; Other needs text) shown when the amount is above 0. The
    limit note sits under the row (placeholder); over the limit shows an
    inline error and blocks Next.
74. Polish: stepper on one line at desktop (wraps on tablet); Package step
    opens the Membership group, others collapsed; Quick lead asks Mobile
    first (duplicate check), then Name.
75. Key fob "Free (no deposit)" switch in Corporate entry: the bill shows the
    fob as Complimentary · ₹0 and a short reason is required; the fob is
    recorded with deposit ₹0, complimentary, and the reason.
76. Lead owner: at creation the creator can pick any owner (sales staff of
    the branch). Reassigning an existing lead is managers only (#63).
    (Was Q15.)
    Changed by #96, #98: moving a lead to another branch is a grid row (SE Own); assign / reassign stays a grid row for SM and above.
77. Discount limits: every role has a max discount % set by admin in
    Settings → Sales rules (SuperAdmin / CEO edit). Default, can change:
    Sales Executive 10%, Sales Manager 20%, Club Manager 30%, Regional
    Manager 50%, CEO 50%, SuperAdmin 100% (Trainer / MXM 0%). Sell mode uses
    the current role's limit; "no limit" never shows. The discount applies
    to the PACKAGE only, never accessories or the key fob deposit.
    Changed by #96: max discount % per role is a row in the Roles & permissions grid; the #77 numbers stay (SE 10, SM 20, CM 30, RM 50, CEO 50, SuperAdmin 100).
    Changed by #102: CEO max 100% (placeholder, Q31); SuperAdmin has no discount limit (platform role, sells nothing); edited by CEO only.
    Changed by #103 (Q22): never above the limit. Limit per role = % AND a ₹ cap per package line; the LOWER of (% of the line) and the cap applies (e.g. 5%, max ₹5,000). Cap 0 = no ₹ cap; % 0 = no discount. `sales.discountMax` = { pct, capRupees } per role. CEO limit set by the club in the grid (Q31).
78. GST: calculated per line with its own tax category (prices incl. GST),
    always shown with 2 decimals, and broken down by rate in the bill
    ("GST 5% ₹1,142.86 · GST 18% ₹53.24").
79. Payment is step 6 of Sell mode, after Summary. "Money taken = client":
    the person becomes a client when the first payment is saved. Free trial
    has no payment step.
    Changed by #92: the person becomes a client on the first payment of a Membership or Premium PT; a paid trial payment does not.
80. Payment methods are an admin list (Settings → Payment methods). Default,
    can change: Cash, UPI, Bank transfer (was Net banking, #116), Card; admin can add or disable;
    online payment comes later.
81. Payment rows: method, amount, reference / transaction no. (required
    except Cash), optional slip. Several rows = split payment. Receipt no. is
    automatic per branch, e.g. S31-000124 (read-only). Default, can change.
82. Partial payment only on main packages (Paid Membership, PT). Accessories
    and the key fob deposit are settled first and in full. The bill shows
    Total, Paid now, Balance due. A balance needs a due date; it creates a
    "Payment due" pending item (profile + Today, action Collect payment) and
    a "Payment expected" follow-up on that date. Paying the balance in full
    closes those follow-ups by system ("Payment received").
83. PT sessions unlock with payment: per-session price = (PT price −
    discount) / sessions; unlocked = floor(paid towards PT / per-session
    price). Shown as "Sessions unlocked 5 of 12" in the bill and profile.
    Changed 17 Nov (c6): PT sessions need an active membership. Two numbers, never merged: UNLOCKED (by payment, unchanged) and USABLE now (unlocked AND the membership is active that day). Membership ended while PT runs: "PT on hold · membership expired · 5 of 12 unlocked"; NEXT STEP "Renew membership to continue PT"; renewing makes the same unlocked sessions usable again. The PT end date keeps running while on hold (no freeze; freeze parked). No booking / attendance screens: labels and status only.
84. Sell mode layout: steps column max ~760px aligned with the stepper,
    content in headed cards (24px between, 16px inside), inputs max ~480px,
    bill fixed ~380px with grouped lines and a highlighted Total to pay,
    footer buttons aligned with the steps column.
85. Minimum first payment at conversion = accessories in full + key fob
    deposit in full + a minimum % of the package after discount. The % is
    one setting in Settings → Sales rules, "Minimum first payment on
    packages" (Default, can change: 30%; SuperAdmin / CEO edit). Below the
    minimum "Save payment" is disabled with "Minimum ₹7,189 (accessories
    ₹349 + 30% of package)". The bill shows the real allocation (accessories
    first, then the fob deposit, then the package): "Paid in full" only when
    covered, else "Paid ₹X · Balance ₹Y". Later installments (Collect
    payment) have no minimum: any amount up to the balance.
    Changed by #102: the minimum first payment % is edited by CEO only.
86. Dates show as "12 Nov 2026" everywhere a full date is shown, including
    date fields (no mm/dd/yyyy); stored as ISO. Follow-up due dates keep the
    short human form ("today", "Tue, 10 Nov, 5:00 pm") from #24 (decided, #90).
87. Payment step: "Balance due date" shows only when Balance due > 0.
88. Real app: payments are separate tables Sale -> SaleLine (GST snapshot,
    discount, sales rep) -> Payment / receipt (+ rows, allocation to lines);
    one sale can have many payments. The mockup keeps its simple storage.
    See docs/data-model.md.
89. Membership and PT are NOT sold together in one Sell mode (was Q23).
    At conversion PT stays disabled (#20, #57). PT is sold later, in its
    own Sell mode, only to a client who already has an active paid
    membership (PT longer than the membership: #42). May be revisited later.
    Changed by #92: Premium PT is the one package that sells membership + PT together (split into 2 lines at sale).
    Changed by #110: PT / Premium PT are decided by CM / MXM in a PT quote; the SE bills the quote (locked). A lead quote can only be Premium PT. PT directly only with `sales.sellPTDirect` (CEO).
90. Follow-up due dates keep the short human form ("today", "Tomorrow",
    "Tue, 10 Nov, 5:00 pm") everywhere they appear: list badges, NEXT STEP,
    Today, timeline and modals. Every other full date stays "12 Nov 2026"
    (#86). (Was Q24.)
91. Clients list (features/clients): list-first like Leads. Cards: Needs
    attention (any pending item, same helper as Today so counts match),
    Active (> 15 days), Renewal due (<= 15), Expired, Paid trial; counts
    follow role + top-bar branch. Default view Active + Renewal due;
    Expired via its card or filter. Sort: Needs attention first, then fewest
    days left. Columns: name / mobile / client no, ENDS ON (pinned,
    "12 Nov 2026" + days left), membership + status, PT sessions unlocked,
    balance due, pending badges, sales rep, branch (All branches only).
    Row actions: Call, WhatsApp, Collect payment if there is a balance else
    + Follow-up. Today's "Clients with pending items" View all opens
    ?view=attention. Visibility is a placeholder (Q8): SE their branch,
    managers their branches, CEO / SuperAdmin top-bar branch, Trainer / MXM
    hidden. Ex-client (Q25) and paid trial ended (Q26) are open.
    Changed by #92, #96: the "Paid trial" card goes (paid trial = lead; the paid-trial dummy client becomes a lead), visibility follows the grid row "View clients". Q26 closed.
    Changed by #102: "CEO / SuperAdmin top-bar branch" becomes CEO only; visibility follows the grid row "View clients".
92. Client definition and package categories (notes v3 §1, A1–A8;
    docs/meeting/lead-client-notes-v3.md). Client = a person who bought a
    Membership or a Premium PT; free and paid trial = Lead. 4 package
    categories: Membership, PT, Premium PT, Add-on. Premium PT = one
    package (membership days, PT sessions, price, reference membership
    price required); at sale it splits into 2 lines: membership line =
    reference price, PT line = the rest; client status, renewal, session
    unlock and incentives reuse the existing rules; the incentive split is
    set in the incentive scheme, not on the package (A7); no trial for
    Premium PT (A4; changed 16 Nov: a LEAD may also book PT trials, see
    #94). The "Premium" membership sub-type label and the dummy
    "Annual + PT Premium Combo" package are removed. Membership = access to
    all branches; PT = home branch only (A8). Closes Q5 and Q26 (a paid
    trial is a lead; "Trial ended" is a lead badge, #101).
    Reference membership price follows the PRICE rule (#50): it is part of
    each price entry (priceHistory: { price, referenceMembershipPrice,
    from }); after the first sale it can't be edited in place, a new price
    entry with "effective from" carries a new reference price; past sales
    keep theirs. Built in c2 (packages, Convert, Clients list).
    Changed by #103: Premium PT is a PT product; the membership inside it is an add-on (free or charged). Reference membership price 0 <= reference < price (₹0 = membership free; the ₹0 line still shows on the bill, no GST, because it drives client status, expiry and renewal). Discount applies ONLY to the PT line; the membership line always stays at the reference price (replaces the proportional split). ONE sales rep for the whole package (default = lead owner); the membership line stores it only as a reference, "incentive by scheme".
    Changed by #113: a Premium PT sold from a quote carries the quote's trainer on the PT line (`trainerUserId`).
93. Convert to Client (notes §1): offers Membership and Premium PT packages
    only (PT disabled #89; never trial packages). FF ID is mandatory; the
    key fob can be Pending; free items follow #67 (#46). Trials give
    nothing extra: no accessories, no free items, no FF ID, no key fob, no
    discount; a paid trial is paid in full, at once. A lead has two buttons:
    Book trial and Convert to Client. Closes Q5.
    Premium PT at sale: the discount is split proportionally across the
    membership line and the PT line. Payment allocation order: accessories
    → key fob deposit → membership line → PT line (PT sessions unlock from
    what reaches the PT line, #83). Built in c2.
    Changed by #103: Premium PT discount limit = min(% of the PT part (price − reference), cap), never more than the PT line; one sales rep select; paid PT trial adjust still goes to the PT line; allocation accessories → fob → membership → PT (a ₹0 membership line takes nothing).
    Changed by #110 / #113: Convert shows Premium PT / PT packages only to users with `sales.sellPTDirect`; others see "PT quotes" for this person (Open = can be picked, Expired = disabled with the date). Membership packages need `sales.sellMembership`.
94. Trials (notes §1, L1–L7, L1b, L1c). Book trial shows trial packages
    only, in two groups "Membership trials" and "PT trials". Who gets
    which (changed 16 Nov): open lead = membership trials + PT trials
    whose package has "Requires an active membership" OFF; active client
    = PT trials only (ON and OFF); expired client = no button; lost lead =
    "Re-open the lead first" (#26). PT trial packages default to OFF
    (form hint: "ON = clients only; OFF = leads and clients"). Premium PT
    has no trial. A lead's PT trial sets stage = Trial like a membership
    trial. Permission: trials.book.
    Trial stage is automatic (stage dropdown: New, Contacted, Negotiation;
    locked while a trial runs, unlocks after it ends, L5). Trial ends: stage
    stays Trial, status "Trial ended" (L7), follow-up for the owner.
    Free-trial limits are settings (default 2 per person counted by mobile
    across all branches, L6; 1 per branch), COUNTED SEPARATELY PER TRIAL
    TYPE (membership trials 2 / 1, PT trials 2 / 1, same numbers; one type
    never blocks the other), the same for every role (L1c), no per-booking
    override; over the limit the package card is disabled with the reason
    ("2 of 2 free membership trials used" / "1 free membership trial
    already at Sec 31"). Paid trials unlimited, count shown. From the 2nd
    trial of the SAME type (free + paid together) a warning shows with the
    trial history. ONE RUNNING TRIAL PER TYPE: a membership trial and a PT
    trial may run together; a second of the same type is blocked. Trial
    approval = a pending reference, not a block (L1b): every booking needs
    a comment + "Approval asked from"; booked at once, status Pending;
    the approver marks Approved /
    Rejected + remark (remark required to reject); Rejected is only
    recorded, the trial keeps running. If the branch has no SM / CM / RM
    with trials.approve, booking is NOT blocked: status "No approver
    available", shown in the CEO's "Trial approvals pending". Approvers
    (asked person; CEO for all) see pending trials in the bell and in the
    Today section "Trial approvals pending". Trial ended: the system
    creates "Trial ended · discuss plans" for the owner on the end date
    (due any time) unless an open follow-up exists on / after that date;
    the Stage dropdown offers New / Contacted / Negotiation, is locked
    while ANY trial runs (free or paid, membership or PT) and unlocks
    after. Paid trial adjust:
    running trial → the adjust checkbox is ticked and locked, full trial
    price subtracted (L4), membership start = trial start date (set by
    the system; staff can never back-date, #41 stays for staff); trial
    ended → 7-day buffer, only for roles with the grid permission (L2),
    start = today, full price subtracted (L3); beyond the buffer or
    without the permission: no adjust, one info line why; free trials
    never. A running paid PT trial is adjusted only when the lead buys
    Premium PT (same rules, into the PT line). Data: p.trials[] with type,
    kind, dates, price / paid, approval fields, endedFollowUpId,
    adjustedAt (docs/data-model.md). Built in c3. Closes Q12.
    Approver rule vs permission: `trials.approve` = who CAN approve /
    reject a pending trial (CEO = All, locked, #102). The "Approval asked
    from" dropdown (L1b) is a separate rule, not the permission: it lists
    only the SM, CM and RM of the lead's branch who have `trials.approve`.
    The CEO never appears in that dropdown but can approve / reject any
    pending trial (e.g. from a pending approvals list). Dropdown built in
    the lead flow update.
    Added 17 Nov (c4): paid PT trial adjust also applies to a NORMAL PT
    sale, only for a client with a paid membership (client Sell mode,
    built with Renewals). A lead without membership can adjust a PT trial
    only by buying Premium PT. Same running / buffer / permission rules.
    Changed by #112: PT trials are CM / MXM assessments, booked ONLY by `pt.quote` users (SE books membership trials only), with a TRAINER (required, the person's branch, a trainer type that can take PT). NO approval (L1b is for membership trials only; status "Not needed"), NO limit by default (Settings "PT trials per person", 0 = no limit, CEO). A repeat PT trial shows INFO only ("3rd PT trial · last on <date>" + history), never blocks. Paid PT trial adjust unchanged. Membership trial limits and approval unchanged.
95. Roles (notes §2a): fixed, seeded, locked `roles` table with keys
    SUPER_ADMIN (SA, all branches), CEO (multi, reports to SuperAdmin),
    REGIONAL_MANAGER (RM, multi → CEO), CLUB_MANAGER (CM, single → RM),
    SALES_MANAGER (SM, single → CM), SALES_EXECUTIVE (SE, single → SM),
    MXM (single → CM), TRAINER (TR, single → MXM), FINANCE (FIN, single →
    CM). Code uses the key, never the row id. One staff = exactly one
    `roleKey` + `branchIds[]` (exactly 1 for single-branch roles). Region
    = a grouping / filter of branches (and how branches are given to an
    RM), not a permission scope. Trainer type is not a role: an
    admin-managed Trainer types master list (name, short code, active,
    "Can take PT sessions" default Yes; seeded General Trainer GT, Personal
    Trainer PT, General + Personal GT-PT); each trainer has one
    `trainerTypeId`; any type can take PT sessions; the type only changes
    the payout (rate per type in the incentive scheme); every PT session /
    sale line stores the trainer type at that time (snapshot).
    Changed by #102: SUPER_ADMIN is a platform role (platformRoles, flag platform: true), not in the tenant roles table; CEO reports to nobody inside the tenant; 8 tenant roles.
96. Roles & permissions grid + Settings values (notes §2). Settings →
    Roles & permissions: fixed roles × actions; each cell is a tick, a
    scope (None / Own / Branch / All; Branch = the staff's branch(es)) or a
    number (discount %). Defaults ship pre-set (default grid in the notes:
    Leads, Trials, Sales, Clients, Settings rows for SE / SM / CM / RM /
    CEO; Trainer, MXM, Finance have no lead / sales access; SuperAdmin
    everything). Only CEO and SuperAdmin edit; every change is logged
    (who, when, old → new). No per-user permissions, custom roles or
    conditions. Locked rules: SuperAdmin has every permission; only CEO /
    SuperAdmin edit the grid; at least one role keeps Assign / reassign;
    an owner can always see and log follow-ups on their own leads.
    Settings values (numbers, not per role): free trials per person 2,
    per branch 1 (grid row "Edit free-trial limit settings"); paid trial
    adjust buffer 7 days (CEO); inactivity release after 7 days + warn 1
    day before (grid row "Edit inactivity release days"); new-lead
    assignment Manual (round-robin later, CEO); max discount % per role
    = the #77 numbers (SE 10, SM 20, CM 30, RM 50, CEO 50, SuperAdmin
    100; "no limit" never shows; CEO edits). Replaces every "Placeholder"
    visibility rule (#15, #56, #62, #63, #91). Added later: rows
    `clients.issueItems` (FF ID / fob / item on a client; SE–RM Branch,
    CEO All) and `settings.viewMasters` (split per master by #114; read-only Packages / Items / Tax /
    Sales rules; SM–RM Branch, CEO All); Sales rules edit maps to
    `settings.packages`. Closes Q7 (no separate
    Front desk role: front desk work = Sales Executive and Sales
    Manager, #62), Q8, Q11.
    Changed by #102: no SuperAdmin column; CEO has every permission (locked), only CEO edits the grid and the Settings values; CEO max discount 100% (Q31).
97. Follow-up assigned to a non-owner, any branch (notes L8–L11, L9b).
    The assignee sees the lead while they have an open follow-up on it;
    when it is Done / Cancelled / Closed by system the lead leaves their
    Leads list (stays in their follow-up history). Scope "Own" = leads I
    own + leads where I have an open follow-up, so the assignee can call,
    WhatsApp, add notes, log their follow-up, Book trial and Convert as
    the grid allows, on the full profile (L9b). The owner never changes by
    this. If the assignee converts they are the sales rep of that sale by
    default (#36, changeable at sale). Leads list badge "Follow-up from
    <owner>" on leads the user does not own (L11).
    Built in c4: "Assigned to" in the shared follow-up modal (grid row
    leads.assignFollowUp: Own = leads I own, Branch, All; staff of any
    branch; default = owner); follow-up field assignedToUserId. Scope
    "Own" (and "Branch") also covers leads where I have an open follow-up.
98. Lead moved to another branch (notes L12–L15). The lead's branch
    changes; the owner stays (cross-branch owner). Remark mandatory;
    timeline "Moved Sec 31 → Golf Course by Priya". Mover without the grid
    row "pick the follow-up person directly" (SE by default): the lead
    shows for the new branch's CM as "Transferred in · needs follow-up
    person" (Leads filter + Today); the CM picks an SE of that branch, who
    gets a follow-up. Mover with that row: a dropdown of the new branch's
    SEs in the move dialog, follow-up created at once. The owner's open
    follow-ups stay as they are. The new-branch SE who converts is the
    sales rep by default (#97); any owner credit is for the incentive
    scheme.
99. Owner change dialog, single or bulk (notes L16–L17). Shows "Open
    follow-ups and tasks (N)" with 3 choices, default first: (1) Move to
    the new owner; (2) Close them ("Closed by system · Owner changed") and
    create ONE new follow-up for the new owner (due = earliest open due
    date, editable); (3) Keep with the old owner (who keeps seeing the lead
    while they stay open, #97). In bulk one choice applies to all. Applies
    to open follow-ups and open tasks only; done / closed history, notes,
    timeline and trial-approval requests are not moved. Same dialog for a
    client's owner change.
    FIX (17 Nov, c4): the dialog acts ONLY on items assigned to the OLD
    OWNER. Follow-ups assigned to other staff (#97) stay with them and are
    not counted in N. N = 0 -> a plain confirm. One shared flow
    (App.Owner.change) for single assign / reassign, bulk assign, a
    client's owner change and re-opening someone else's lost lead.
    Permission: leads.assign, label "Assign / reassign / change owner
    (leads and clients)".
    Changed by #103 (Q32): if the earliest open due date is already past, the new follow-up (choice 2) is due TODAY, bulk too.
100. Inactivity release and Unassigned (notes L18–L22), built now. A lead
    is inactive when its next follow-up is overdue or not set for N days
    (setting, default 7): owner removed → Unassigned, open follow-ups and
    tasks "Closed by system · Released (inactive)", timeline entry. Applies
    to all open leads; never while a trial runs; lost leads are never
    released. Warning 1 day before (notification + "Releases tomorrow"
    badge); any follow-up logged or scheduled resets the clock. "Pool" =
    Unassigned leads, controlled only by the grid (no new screen):
    Unassigned has a reason, New (Meta / Excel / manual) or Released
    (inactive), filterable; default only CM / RM / CEO see and take them;
    giving SE View + Take (Branch) turns the pool on for SEs. "Take this
    lead" is an explicit button (no auto-claim by activity); the taker
    becomes owner, the lead's branch does not change. Lost leads are not
    Unassigned: they keep their owner; visibility by the grid row "View
    lost leads"; re-opening someone else's lost lead makes you the owner,
    with the owner-change dialog (#99) if anything is open.
    FIX (17 Nov, c4): inactive = next follow-up overdue, or no open
    follow-up. The clock counts days since the overdue due date, or since
    the last follow-up activity (else the created date) when none is open,
    and NEVER starts before the date the CURRENT owner got the lead
    (assigned, taken, re-opened, owner changed). Any follow-up activity by
    the owner or an assignee resets it. Excluded: lost, unassigned, any
    running trial, clients. Day N-1: badge "Releases tomorrow" + one
    notification to the owner per lead per day. Day N: owner removed ->
    Unassigned (reason Released); open follow-ups / tasks "Closed by
    system · Released (inactive)"; timeline "Released to Unassigned · no
    follow-up for 7 days". Setting "Release inactive leads after" (days).
    Mockup computes it on page load (real app: a daily job).
    Changed by #103 (Q36): Today's Unassigned row shows "Assign" for users with `leads.assign` (CM / RM / CEO by default) and "Take this lead" only for users who have `leads.take` but not `leads.assign`.
101. Lead stages stay 5 (notes L23–L24): New, Contacted, Trial (automatic),
    Negotiation, Lost. Converted = becomes a Client, not a stage.
    Situations are badges, not stages: Trial ended, Unassigned, Transferred
    in, Releases tomorrow, Re-opened, Follow-up from <owner>. Junk / wrong
    number / not interested are Lost reasons, not stages. Re-open returns
    to the stage before Lost (#29); if that was Trial and no trial is
    running, it returns to Negotiation.
102. Multi-tenant. One tenant = one gym business with its branches; all
    tenant data (branches, users, people, packages, sales, settings,
    permissions) carries a `tenantId`. SuperAdmin is a PLATFORM role, not a
    tenant role: it creates tenants and the tenant's first CEO account,
    nothing else for now (Q30); it has no tenant and does no gym work. CEO
    is the top role inside a tenant: every permission, locked; only the CEO
    edits Roles & permissions and the Settings values. 8 tenant roles: CEO,
    Regional Manager, Club Manager, Sales Manager, Sales Executive, MXM,
    Trainer, Finance. The grid, the Roles tab and "View as" show tenant
    roles only (View as defaults to CEO). CEO max discount 100% is a
    placeholder (Q31). The mockup shows one tenant ("Innovana Fitness
    Labs"): no tenant switcher, no SuperAdmin screens.
103. Client answers to the open questions (17 Nov 2026, c5).
    Q1 back date: see #41 (current month only, `sales.backDate`; no future start).
    Q3 trainers may see package prices (no restriction now; a grid row can come later).
    Q9 defaults confirmed: free-item rule "Once per client", package audience "Both".
    Q14 Couple PT: both people need an existing club membership (#43).
    Q17 FF ID: no format check, only unique.
    Q19 overdue balance: access = what is paid (PT sessions, #83); overdue is shown; the system never blocks.
    Q20 refund / cancel payment: grid row `payments.refund` (CEO yes, locked; others No, CEO can grant); no refund screen now.
    Q21 GST: per line stays.
    Q22 discount: % + ₹ cap, see #77.
    Q25 Ex-client: Settings value "Ex-client after N days without an active package" (default 30, CEO only). The client is
    Expired for N days after the LAST package ends (later of membership end and PT end; add-ons ignored), counted in
    renewals; then Ex-client (own card / filter, out of renewals).
    Q27 paid trial adjust GST: GST on the net amount (package price − trial paid), e.g. ₹20,000 − ₹800 = ₹19,200 incl. GST.
    Q28 sales credit = the sales rep selected on the line (#36). Q29 not a feature. Q31 CEO limit set by the club in the grid.
    Q30 SuperAdmin brings the tenant in and adds the basic staff; the CEO adds the rest later.
    Q32 see #99. Q33 "Assigned to" = roles with `leads.view`. Q34 release closes all open follow-ups / tasks on the lead.
    Q35 "Branch" scope also covers leads where I have an open follow-up. Q36 see #100. Q37 assign lists the lead's branch staff.
    Premium PT change: see #92, #93.
    Parked (later phase): Q2 (PT upgrade trainer change: MXM and above, not SE), Q4, Q6, Q10, Q13, Q18, call + WhatsApp integration setup.
    Added 17 Nov (c6): client status by the later end, renewal per package (#27, #31) and PT on hold without an active membership (#42, #83).
104. Lead lifecycle foundation (18 Nov 2026, c8; spec: docs/lead-lifecycle.md). Two dimensions: STAGE (New, Contacted,
    Trial, Negotiation, Lost; Converted = becomes a Client) and OWNERSHIP (owner, or Unassigned + reason New / Released;
    more reasons later; clients use the same model for renewals later). Every state change is an EVENT
    { type, from, to, reason, remark, byUserId, at, branchId }; the timeline is built from events. Old dummy timelines stay
    text; only new actions write events. Logic never checks a role name (#96): new grid rows `leads.own` "Can own leads"
    and `sales.rep` "Can be sales rep" (SE, SM, CM, RM, CEO yes, CEO locked; MXM, TR, FIN no) replace the hard-coded role
    lists (owner lists, follow-up person, release / pick lists, sales rep list). Trial approver dropdown = staff of the lead's
    branch with `trials.approve` at BRANCH scope only (All-scope, e.g. CEO, never listed; CEO can approve any). Trainer =
    user with a trainer type. New roles (e.g. Finance Manager, HR) are added by us; tenants don't create roles. Demo-only
    role-name checks are listed as debt in the lifecycle doc.
105. Cross-branch follow-up. Another branch's lead is found only by the FULL mobile number (across branches, like the
    duplicate check) and opens READ-ONLY: name, full mobile, owner "Owner: Arjun Nair (Sec 65)", branch, stage, timeline;
    no actions. Grid row `leads.crossBranchFollowUp` (SE, SM, CM, RM yes; CEO locked): "Add a follow-up for myself"; via
    #97 my open follow-up makes the lead "Own" for me (full profile + my role's actions: Book trial, Convert). Other
    branches' leads never show in the normal list.
106. Sell here + owner-change setting. Grid row `sales.sellCrossBranch` (same defaults; needs `leads.crossBranchFollowUp`):
    "Sell here" = add my follow-up + open Convert, remark required. Setting "When another branch's staff works on a lead,
    owner changes" = On sale (default) / On first follow-up / Never (CEO). On the trigger: the lead moves to that staff's
    branch, owner = that staff, the old owner's open follow-ups / tasks "Closed by system · Taken over by <branch>", an
    event for each; the inactivity clock restarts (#99 / #100). "On first follow-up" fires on the cross-branch follow-up
    AND on Sell here. "Never": owner and branch stay; the seller is only the sales rep. Cancel of Sell here changes
    nothing except a SellHereCancelled event.
107. Sales rep default = the person creating the sale, everywhere incl. Premium PT (replaces the #103 "lead owner"
    default); the PT quote trainer is separate. Dropdown = users with `sales.rep` in ANY branch. Every change =
    SalesRepChanged event. No separate permission (#36 changed).
108. Notification rules (Settings › Roles & permissions › Notification rules): event x role (RM, CM, SM), a checkbox per
    cell, CEO edits (audited). Events: Lead transferred in, Lead released (inactive), Cross-branch work on a lead
    (follow-up / sale). Default CM only. Each role gets only its own branch(es). Directly involved people (owner, old
    owner, approver) are ALWAYS notified (locked). Shown in the bell. More events later (PT quote requested, Client
    assigned to you).
109. Transferred-in pick (#98): the "Pick follow-up person" modal has "Make them owner" (ticked by default) -> the owner
    change rules (#99), event OwnerChanged reason TransferPick. The person list = staff of the branch with `leads.own`.
110. PT quote flow, grid rows (18 Nov 2026, c9). RULE: Sales Executives sell MEMBERSHIP only; PT and Premium PT are decided
    by CM or MXM (trainer, price / quote, PT trial with whom); the SE then bills exactly that quote, prefilled, no changes.
    Rows: `sales.sellMembership` (SE, SM, CM, RM, CEO yes; No hides membership packages in Convert), `pt.quote` "Create
    PT quote / book PT trial" (CM, MXM, RM = Branch; CEO locked All), `sales.sellPTDirect` "Sell PT / Premium PT without
    a quote" (CEO only, locked), `sales.sellFromQuote` "Bill a PT quote" (SE, SM, CM yes; MXM No, CEO can grant; CEO
    locked). Every real branch has an MXM and a trainer (dummy: Rakesh, Imran at Sec 65). Also: "CEO sees all pending
    trial approvals" now comes from `trials.approve` = All scope, not the role name.
111. Request + create a PT quote (leads only for now; client PT quotes come with client Sell mode / Renewals; the data
    model is person-agnostic). REQUEST (SE, `sales.sellFromQuote` without `pt.quote`): "Ask" = staff of the person's
    branch with `pt.quote` at BRANCH scope (preselected if only one), note required, ONE open request per person, event
    QuoteRequested, notification rule "PT quote requested" (asked person ALWAYS; RM / CM / SM per the rules table,
    default none). While the request is open the person is visible to the asked person, and while a quote is Open to
    its creator, even with `leads.view` = None, but ONLY view + quote actions (same idea as #97). Bell + Today section
    "PT quote requests" (open requests asked from me). CREATE (`pt.quote`): package (lead: Premium PT only, #89),
    TRAINER (the person's branch, active trainer type that can take PT), price + discount within the CREATOR's own limit
    (% and ₹ cap, #103; Premium PT discount on the PT part only, reason when > 0), valid till = today + Settings "PT
    quote valid for N days" (7, CEO), note; optional "Book a PT trial with this trainer". Status Open / Used / Expired
    / Cancelled; events QuoteCreated / QuoteUsed / QuoteExpired (system job) / QuoteCancelled. The open request closes
    when a quote is created. Several Open quotes per person allowed (options). Cancel: the creator or any `pt.quote`
    user with Branch scope there.
112. PT trials (see #94 change): CM / MXM assessments with a trainer, no approval, no limit by default, repeats are info.
113. Billing a quote (Convert). Picking an Open quote fills the bill LOCKED: package, trainer, price, discount; only payment
    (and FF ID / key fob as usual) is entered. Paid PT trial adjust still applies automatically (#94). Sales rep = the
    person creating the sale (#107), separate from the trainer. TRAINER on the PT line = the quote's trainer: gets the
    PT INCENTIVE and is the SESSION trainer until a trainer change. Incentive and session payout stay two separate
    things: the session payout goes by the trainer who takes each session and that trainer's type (#95). On save the
    quote becomes Used.
114. Permissions: masters, Finance / HR, new roles (18 Nov 2026, c11). (a) `settings.viewMasters` is dropped; EVERY master has
    its own View row with the same defaults (SM / CM / RM Branch, CEO All locked, others None): `settings.viewPackages`,
    `viewItems`, `viewTax`, `viewSalesRules`, `viewTrainerTypes`, `viewLeadSources`, `viewLostReasons`. Edit rules unchanged
    (Packages / Items / Tax / Sales rules: `settings.packages`; Trainer types: `settings.rolesPermissions`); new
    `settings.editLeadSources` (CEO + Marketing). (b) Finance and HR are MULTI-branch: branches chosen when the user is
    created (one or many). Only CEO = All. (c) Two fixed roles: MARKETING (MKT) and HR, each a grid column; None / No / 0
    on every lead, trial, sales and client key. Marketing: View + edit Lead sources. HR: nothing in the mockup yet (staff
    screens are real-app only). No role-specific code paths.
115. Lead sources branch-assignable; master row types (18 Nov 2026, c12). A lead source has "Applies to" = all branches
    (default) or selected branches (a region = pick its branches). Creating / editing a lead: the Source dropdown shows
    only sources that apply to the lead's branch. `settings.viewLeadSources` and `settings.editLeadSources` are SCOPE
    (Branch = see / create / edit sources only for my own branches). Defaults: CEO All (locked); Marketing and RM View +
    Edit Branch; CM, SM View Branch, Edit None; SE View Branch (dropdown), Edit None; others None. COMPANY-wide masters
    (Lost reasons, Tax, Sales rules, Trainer types) have TICK View / Edit rows; BRANCH-owned masters (Packages, Items /
    stock, Lead sources) have SCOPE rows. New `settings.editLostReasons`: CEO only. Marketing is MULTI-branch (like
    Finance / HR). Marketing and HR report to CEO. No lead-source / lost-reason / trainer-type screen in the mockup.
116. Masters, lead source filter, export, payment reference (19 Nov 2026, c13). Closes Q32–Q34.
    (a) Q32: masters (Packages incl. which branches sell them, Items, Tax, Sales rules) are always COMPANY-level, decided
    by the CEO: `settings.packages` stays a CEO-only tick, no split. The branch part is separate: stock of items per
    branch = `settings.stock` (scope; RM / CM add and manage their branch's stock); selling = the `sales.*` rows.
    (b) Q33: edit lead keeps a saved source that no longer applies to the lead's branch (history stays true) with a small
    note "Not used at this branch"; if the user changes it, only sources for the lead's branch are offered.
    (c) Q34: Leads list Source filter = company-wide sources + the sources of the top-bar branch; "All branches" shows all
    sources, branch-specific ones tagged with their branches ("Hoarding · Sec 31"). Filtering keeps the selected branch.
    (d) `leads.export` "Export leads" (tick): CEO Yes (locked), everyone else No. Real app only; no export screen.
    (e) Payment reference (Convert payment step). Cash: reference = the receipt number, automatic, not editable. Each other
    method has "Needs reference" (Sales rules > Payment methods): UPI = UTR / transaction ID, Card = approval code or
    last 4, Cheque = cheque number + bank name, Bank transfer = UTR. Duplicate = same method + same reference anywhere in
    the company (cheque: same bank + number; spaces / case ignored). NOT a block: a warning showing where it was used
    ("Used on 12 Nov in Rahul Verma's payment"); staff must tick a confirm box and give a reason; the payment row is
    flagged for Finance / CEO (badge on the profile receipt). "Net banking" is renamed "Bank transfer" (label changed by #117).
117. Payment reference everywhere; duplicate notification + Today (19 Nov 2026, c14). Changes #116 (e).
    (a) The SAME payment-reference rules apply everywhere money is taken: Convert payment step, Collect payment (balance)
    and the paid-trial payment, through ONE shared payment part (`App.PayRef`): Cash = the receipt no. (auto, read-only);
    other methods = the method's reference label (+ bank name for Cheque); duplicate = warning + confirm + reason + flag.
    (b) Notification-rules event "Duplicate payment reference": any role can be ticked, default CEO only; the CEO can tick
    Finance and others. Each ticked role gets it for its own branch(es).
    (c) Today section "Flagged payments" for the people that rule notifies (role ticked + the payment's branch is theirs).
    Row: client, amount, method + reference, where it was used before, staff, reason. No separate list screen.
    (d) One method "Bank transfer (NEFT / IMPS / Net banking)" (reference = UTR). Cheque stays disabled by default.
    (e) The duplicate check covers the whole company with no time limit (it's only a warning). When the branch changes,
    the Leads Source filter clears a source that doesn't apply (confirmed).
118. Flagged payment review; mockup aligned with the real build (19 Nov 2026, c15). Changes #19, #76.
    (a) "Mark reviewed" on a flagged payment (Today row + profile receipt), for the people the "Duplicate payment
    reference" rule notifies (role ticked + the payment's branch is theirs; CEO all). Optional note. It leaves Today; the
    receipt keeps "Reviewed by <name> · <date>" (+ note). Event FlaggedPaymentReviewed. No bell for the dummy p22.
    (b) Events: a stage change writes StageChanged (details edit; automatic Trial on booking); Mark lost writes
    MarkedLost; Re-open writes Reopened.
    (c) Duplicate mobile check (quick lead + edit lead) also covers STAFF numbers ("This number belongs to a staff
    member") and says what it found: "Already a lead · Owner Priya · Sec 65" / "Already a client · CL-1000 · Sec 31".
    "Open profile" only if the user can see that person; otherwise only that it exists + owner + branch (replaces the
    #19 "Request access" link). Save stays blocked while it's a duplicate.
    (d) Quick lead owner: default = me if I hold `leads.own`; picking another owner or "Unassigned" needs `leads.assign`
    (replaces #76 "any creator can pick any owner"); a user without `leads.own` creates the lead Unassigned (reason New).
    (e) Creating a lead checks `leads.create` (quick lead doesn't open without it); Mark lost checks `leads.markLost`.
    (f) A creator who can't see Unassigned leads gets no profile after saving one, only a confirmation.
    (g) Phone numbers are stored as E.164 (+91XXXXXXXXXX: `person.phone`, staff `user.mobile`); the duplicate check
    normalizes the typed number (spaces, leading 0, +91 / 91) to E.164 first. The screen still shows "+91 90000 01234".
119. Convert event, staff numbers, search, follow-ups (19 Nov 2026, c16; real build stage 3). Changes #118.
    (a) Converting writes ONLY the Converted event (the stage is kept as history), no StageChanged.
    (b) Staff numbers BLOCK saving a lead (staff are never leads / clients).
    (c) Top-bar search (and the Clients search) match numbers with the same E.164 normalization as the duplicate check
    (+91 / 91 / leading 0 / spaces / dashes ignored).
    (d) Follow-up types are a FIXED code list (not a master): Call (CALL), WhatsApp (WHATSAPP), Visit planned
    (VISIT_PLANNED), Free trial planned (FREE_TRIAL_PLANNED), Payment expected (PAYMENT_EXPECTED).
    (e) "Closed by system" notices go to the lead's owner AND the follow-up's assignee if different.
    (f) Unassigned leads can't get follow-ups: take or assign first. Every "Add follow-up" button is disabled with the
    reason ("Take or assign this lead first"); a quick lead saved Unassigned doesn't ask for a first follow-up.
    (g) Inactivity release runs daily at 02:00 India time (IST).
120. Settings values page, bell, Today unassigned rows (19 Nov 2026, c17; real build). Confirms #119 for clients.
    (a) A client with no owner CAN get follow-ups; "take or assign first" is for leads only.
    (b) Today "Overdue or not set" rows for an Unassigned lead show Take / Assign (as the Unassigned section does), not a
    disabled "Add follow-up".
    (c) Settings values: besides the CEO's Roles & permissions tab, a separate page "Settings values" (Settings › General
    settings card, `features/settings/values.html`) opens for anyone who can edit at least one key; they see ALL values
    but edit only theirs (the key's grid row; values with no row = CEO). "Reset to defaults" there resets only the keys
    the user may edit. No editable key → "You don't have access to settings values".
    (d) Bell: the unread count refreshes every 60 s and when the tab gets focus; "Mark all read"; read notifications older
    than 90 days are deleted nightly at 02:00 India time (unread ones are kept).
    (e) Until the real app has the notification-rules screen, recipients are chosen by permission key; the mockup's rules
    screen stays the target (lifecycle doc).
121. Top role, General settings card, Releases tomorrow (19 Nov 2026, c18; real build).
    (a) No new grid rows for the top-role-only settings values. The real app uses a "top role" flag on the role, not a
    role name: the mockup uses ONE helper `App.isTopRole()` (the tenant role reporting to nobody = CEO here; grid column
    check `App.isTopShort(short)`) for the top-role-only values, the Notification rules editor, the locked CEO column and
    the "at least one role besides the top role keeps leads.assign" check. `by: "CEO"` in settingDefs means "top role".
    (b) The General settings card shows only when the user can edit at least one value (`App.canEditSettingsValues()`).
    (c) Today section "Releases tomorrow": my visible leads whose inactivity release is tomorrow; row action "Add
    follow-up"; View all → Leads list filter "Releasing" (`?view=releasing`: leads inside the release-warning window).
    (d) The sidebar Today badge = the count of "Overdue or not set" (unchanged; now tested).
122. Releasing soon (19 Nov 2026, c19). Changes #121 (c). ONE rule for the Today section and the Leads "Releasing"
    filter: leads inside the release-warning window (setting "Warn the owner before release"). The section is renamed
    "Releasing soon"; each row shows the release badge ("Releases tomorrow" / "Releases in N days") and "Add follow-up".
    Managers see their branch's releasing leads with the owner shown.
123. Packages + releasing test data (19 Nov 2026, c20; real build). (a) Sub-type is removed from the package form,
    list, filters and tags for now (no use yet; PT single / couple = People 1 / 2). The Add-on kind stays. (b) "Requires an
    active membership": hidden for Membership; PT checked and disabled; Premium PT not shown (membership included);
    Add-on editable. PT TRIAL packages keep the #94 rule (editable, default OFF = leads may book them). (c) Dummies: Sec 31
    lead Ishita Rao (p44) inside the release-warning window; Club Manager Ritu Saxena (u18) at Sec 65 (she now also gets
    Sec 65's CM notifications, e.g. cross-branch work).
124. Align with the real app (20 Nov 2026, c21). (a) Initials = first letter of the FIRST word + first letter of the LAST
    word ("Priya Kumar Sharma" -> PS; one word -> one letter). (b) Table headers in sentence case ("Next follow-up").
    (c) Sidebar bottom, under the user: a "What's new" button (unseen count; opens the release notes, then marks them
    seen) and a small grey version line "Build <date> · <commit>". (d) Multi-branch roles: ONLY Regional Manager,
    Finance, HR, Marketing; the CEO (top role) has all branches; every other role has exactly one branch (staff form:
    one Branch dropdown; multi roles: branch checkboxes, at least one). (e) Branch form: Name*, Region* (regions set by
    the CEO), City*, State* (fixed list of states / UTs with GST codes), PIN* (6 digits), GSTIN (optional; 15
    characters, starts with the state's GST code), Email (optional). Branches list: Region, City, Club Manager columns
    + Region filter (Settings › Branches & staff; CEO edits, others view). (f) Branch switcher: grouped by region; a
    search box appears from 6 branches.
125. Branches / Staff / Regions access + Regions screen (20 Nov 2026, c22; confirms the #124 assumptions). (a) Grid rows,
    module "Admin": `admin.viewBranches`, `admin.editBranches`, `admin.viewStaff`, `admin.editStaff` (scope; CEO All,
    RM + CM Branch = their own branches, others None) and `admin.regions` (tick, CEO only). Adding a branch needs edit
    scope All. A branch's Region field can be changed only with `admin.regions`. Editing staff with Branch scope: only
    staff whose branches are all mine, branch picks only from my branches, never the top role. (b) Required branch
    fields stay as in #124 (Name, Region, City, State, PIN; GSTIN and Email optional). (c) Regions screen (tab on
    Branches & staff, `admin.regions`): add, rename, switch off; name required + unique; switched-off regions can't be
    picked for a branch (a branch keeps its current one). (d) What's new "seen" is remembered per user in localStorage.
126. clients.edit (20 Nov 2026, c23 part 1). New grid row `clients.edit` (scope Own / Branch / All): edit client Details
    and add / log client follow-ups. Defaults CEO All; RM, CM, SM Branch; SE Own; others None. Without it: Details shows
    "View only" (no Edit) and Add follow-up is blocked with the reason. FF ID is NOT part of it: read-only in Details;
    added only through `clients.issueItems` (Add FF ID) and only while empty, never changed afterwards. Leads unchanged.
    Confirmed from #125: only the CEO adds a branch; Branch-scope staff edit = staff whose branches are all mine, picks
    only from my branches, never the top role.
127. Lead form + follow-up comments (21 Nov 2026, c23 part 2). (a) No FF ID on Quick lead / edit lead: FF ID lives only
    in Convert and on clients. (b) Every follow-up needs a comment: Add follow-up Note REQUIRED, Log outcome Note
    REQUIRED. (c) Source = how they heard of us (marketing channel; master, branch-wise #115): Passing by, Referral,
    Website, Facebook, Instagram, Google ads, Hoarding, Pamphlet, Others. Contact channels moved OUT of sources.
    Inquiry type = how they contacted us, fixed, REQUIRED: Walk-in, Phone call, WhatsApp, Website form, Social DM.
    Campaign shows only for sources with "has campaigns" (Facebook, Instagram, Google ads). Source Referral asks
    "Referred by" (required): search an existing client (name / mobile) or type a name. Dummy data mapped: source
    Walk-in -> Passing by, Phone Call / WhatsApp -> Others, Google -> Google ads; inquiry Call -> Phone call.
128. Searchable dropdowns (21 Nov 2026, c23 part 3). Every dropdown whose list can be long gets a "Type to filter" box
    (focused when it opens) and "No match": Owner, Assigned to, Sales rep, Source, Branch (filters, quick lead, staff),
    Package (quote; Convert already has package search), staff pickers (trainer, approver, move / pick person), State,
    Region, plus any list of 10+ options. Lost reason chips get a filter box + "No match". Short fixed lists (gender,
    temperature, stage, status, country code, payment method, discount reason) stay plain. One rule in
    `App.enhanceSelect` (`App.SEARCH_SELECT` / `App.isSearchSelect`); a select can opt in with `data-search`.
129. Client actions: Book trial + Renew in advance (21 Nov 2026, c23 part 4). (a) Clients don't see "Book trial"; only
    leads and Ex-clients (an Ex-client books like a lead). Changes the earlier "active client books PT trials" rule.
    (b) RENEW / BUY NEXT MEMBERSHIP IN ADVANCE on an Active or Renewal-due client: start = current end + 1 (the only
    place a future start is allowed); Expired clients renew from today. Convert-style steps in the drawer work mode:
    Package (membership, audience Renewal / Both) · Sale & start · Summary · Payment. Sales rep = the seller (locked);
    the client owner becomes the seller (owner = who renews them, lifecycle); FF ID and key fob stay the same (no
    Corporate entry, no deposit). Advance = `nextMembership` (one at a time; the client leaves Renewal due); expired =
    new membership, old kept in history. Shown on the client profile, the Clients row (Renewal due / Expired, when there
    is no balance to collect) and a Today section "Renewals due". Ex-clients don't renew here. (c) Clients table header
    "Ends on" in sentence case (#124).
130. MXM + PT, assessments (24 Nov 2026, c24 part 1; real-app decision). (a) MXM sees the branch's clients
    (`clients.view` MXM = Branch). (b) A PT quote can be started directly on an ACTIVE client (Active / Renewal due) by
    `pt.quote` users; client quotes offer PT packages (leads keep Premium PT). (c) ASSESSMENT = an MXM-led PT trial,
    numbered per person: Assessment #1, Re-assessment #2, #3 … Status (derived): TrialRunning / QuoteSent / Converted /
    NoSale; shown in the PT quote box. (d) MXM work cards on Clients (pt.quote users): Never assessed, Trial running,
    Quote sent, Re-assess due (last assessment ended >= Settings "Re-assess PT after", default 90 days, CEO), PT active;
    click = filter. (e) Active clients can book a PT trial only (pt.quote users); Ex-clients book like a lead; Expired
    clients none. Changes #129 (a). Billing a client PT quote comes with client Sell mode.
131. Incentives (24 Nov 2026, c24 part 2; real-app decision). (a) Every PT line's sales rep = the allotted trainer,
    locked (quote: the quote's trainer; direct Premium PT: a required Trainer field in Sale & start). The seller is kept
    as `soldByUserId`. (b) Premium PT membership line = "No incentive" by default; Settings "Premium PT · membership line
    incentive": None (default) / Seller (CEO). (c) SE and MXM are always their own sales rep (field locked); other roles
    may pick any `sales.rep` user (#107). Renewals: the seller (#129). Changes #103 / #107 "one rep for the whole
    Premium PT package".
132. Home branch (24 Nov 2026, c24 part 3; real-app decision). A client's home branch = the branch of the RUNNING
    membership. A later membership sold at another branch (renewal: selling branch = my top-bar branch if mine, else
    the client's branch if mine, else my first branch) moves home branch + owner on ITS START DAY (events
    HomeBranchPlanned at sale, HomeBranchChanged + OwnerChanged on the day; an expired client's renewal starts today, so
    it moves now). Same branch: owner = seller at sale (#129). PT never decides the home branch. Moving a running
    membership / PT to another branch = the future Add-on "Transfer" (hint on the Membership tab).
133. Cross-branch (24 Nov 2026, c24 part 4; real-app decision). (a) EXACT search across the company: full mobile, email,
    FF ID or client no (never partial) - in the Leads list (no visible match) and in the global search (Ctrl K).
    (b) Each hit is a card with the actions the user may do: My follow-up (leads.crossBranchFollowUp), Trial at my
    branch (membership trial at my branch, trials.book + the cross-branch row), Sell here (sales.sellCrossBranch), Ask
    to own. (c) Labels: "Cross-branch" = another branch's person; "Another owner's lead" = my branch, a lead I can't see.
    (d) Ask to own = LEADS WITH NO SALE only (open, no paid trial, not converted; needs leads.own); notifies the owner
    and the branch's Club Manager(s), event OwnRequested. Clients found this way show info only.
134. Edit locks (24 Nov 2026, c24 part 5; real-app decision). (a) After creation, Mobile, the Source group (source,
    campaign, referred by) and Inquiry type are LOCKED. New grid row `leads.editLocked` "Edit locked lead fields"
    (tick; CM, RM, CEO) may change them; a reason is required when one of them changes. (b) Email, Gender, Birth date
    are fill-once: editable only while empty. (c) Every edit is logged field by field in the timeline:
    "<name> changed <field>: <old> → <new>" (+ " · reason: …" for locked fields). Applies to leads and clients.
135. Small alignments (30 Nov 2026, c24 part 6; real-app decisions). (a) PT "Couple" is called "Buddy" (People 2;
    tag, chip, package name). (b) Staff pickers show "Name (SE)" (role short) with a branch line below; " · me" for
    me. One rule in `App.staffLabel` for every dropdown whose options are staff. (c) The General Trainer (GT) type
    can't take PT (seeded "Can take PT sessions" = No); PT trainer lists skip GT trainers. (d) Global search (Ctrl K)
    panel: Leads and Clients sections (name, mobile, client no, FF ID) plus the exact cross-branch cards (#133);
    choosing a client opens the profile from any page.
136. Part 7 (1 Dec 2026, c24 part 7; real-app decisions). (A) PT ASSESSMENT = one word for the whole MXM PT-selling
    round: Assessment #1, #2 … (no "Re-assessment" label). A round starts with Book PT trial OR with a quote made
    without a trial (no "Start assessment" button) and ends Converted (quote billed) or No sale. A quote made while
    the round is open (trial booked / running, or a quote still valid) belongs to it. Profile card "PT assessment"
    (lead and client) replaces the PT quote box: "Assessment #N" + pill (Trial running / Quote sent / Converted /
    No sale), step lines Trial (trainer, dates) / Quote (package, price, valid till) / Billed (date, by) or Closed
    (No sale + reason), earlier rounds in one line, and ONE action for the viewer: MXM / CM Create quote · owner SE
    Bill quote · after the round closed Book trial (starts #N+1) · SE Request PT quote. Book trial (PT) shows "This
    starts Assessment #N". Timeline: "Assessment #1 started · PT trial with Sanjay", "Quote sent (Assessment #1) ·
    <package> · <price> · valid till <date>", "Assessment #1 · Converted", "Assessment #1 · No sale · <reason>".
    (B) Create PT quote: no "Book a PT trial next" toggle; top line "For Assessment #N · trial with <trainer>, <date>"
    or "Starts Assessment #N · no trial"; group chips All / PT / Premium PT on the package picker, options show
    sessions · days · price; clients get PT and Premium PT; on a client with a running membership the Premium PT
    membership part becomes the Next membership (start = current end + 1, as an advance renewal). (C) An SE can
    Request PT quote on an active client too. (D) Final Premium PT packages: 3 Months · 36 Sessions ₹65,000 (ref
    ₹8,500, 90 days), 6 Months · 72 ₹1,25,000 (₹15,000, 180), 9 Months · 108 ₹1,80,000 (₹20,000, 270), 12 Months ·
    144 ₹2,30,000 (₹25,000, 365); the older Premium PT packages are switched off (kept for sold / quoted records).
    (1) Client PT quote billing: on an Active / Renewal-due client with an Open quote, the SE (owner or open
    follow-up holder; managers by their client scope) bills it LOCKED in "Buy PT" (drawer work mode: Summary ·
    Payment; package, trainer = PT sales rep, discount as quoted; partial payment like Convert, balance = Collect
    payment). The quote becomes Used and the assessment Converted. A lead's "Bill quote" opens Convert with the
    quote preselected. (2) No sale: automatic when the PT trial ends without a quote, or when its quote expires /
    is cancelled (nightly job; mockup: page load), logged once by the system. (3) Today "Quotes to bill" (SE): open
    quotes on my leads / clients with the valid-till date; opens Convert (lead) or Buy PT (client). (4) Ask to own
    (#133d) needs APPROVAL: approvers = users with `leads.assign` covering the REQUESTER's branch (self-approval
    allowed); Today "Ownership requests" + review modal Approve / Reject (reason required to reject); owner and
    requester notified; the owner changes only on approval, through the owner-change dialog (#99); the lead's branch
    stays. (5) Fill-once (#134b): after Email / Gender / Birth date are filled, `leads.editLocked` (CM, RM, CEO) may
    change them with a reason, like the locked fields; others see "Filled once · ask a manager to change".
    (E) Fixes: a client's composer names the real reason when follow-ups are blocked (client follow-ups need
    `clients.edit`; the owner is named), not "needs an owner"; NEXT STEP shows a PT trial as its assessment
    ("PT trial · ends today · Assessment #1"), never the approval value "Not needed".
137. Part 8 (1 Dec 2026; real-app decisions). (A) Follow-up TYPES and OUTCOMES become company-wide admin lists (Settings >
    Follow-ups, new grid row `admin.followUps`, CEO): one list for the whole company, no branch lists. Add, rename, drag to reorder,
    switch off; never delete. Records keep the id AND the name used at the time (followUp.typeId + type, outcomeId + outcome).
    Type = name, icon, channel (Call / Message / Visit / Trial / Payment / Other), made by (Staff / System), used on (Leads / Clients /
    Both). Seed: Call, WhatsApp, Visit, Trial visit (staff); Trial ended, Payment expected (system, locked = rename only; staff never
    pick them in Add follow-up); Video call (example, switched off). Outcome = name, group (Talked / Not talked), effect (Next = any
    next follow-up / Reschedule = same type, new date, linked / Ask Lost), text box (Note or Reason, always required), shows for
    (types; leads / clients), default next type. Seed: Talked: Interested (Next), Call later (Reschedule), Will visit (Next, Visit),
    Not interested (Ask Lost), Will pay on date (Reschedule, Payment expected only); Not talked: No answer (Reschedule), Couldn't call
    (Reschedule, Reason). Save is refused if any active type would have no active outcome in a group. Replaces the fixed code list of
    #119. (B) Log outcome = two steps: "Did you talk to them?" Yes / No -> that group's chips -> Note / Reason -> Reschedule ("Reschedule
    the <type> to" date + time) / Next ("Next follow-up" type, default from the outcome, + date + time) / Ask Lost (owner or a manager
    with markLost: "Mark as Lost?" Yes / No -> next; a non-owner assignee only saves the outcome and the owner is notified; on clients
    Ask Lost acts as Next). Next / reschedule is REQUIRED for the lead's owner unless the owner already has their own open follow-up
    (system rows and other staff don't count); optional for a non-owner assignee and on clients. (C) A follow-up ends only 4 ways, each
    one timeline line: outcome (assignee only); Cancel (assignee, reason REQUIRED); Close (CM / RM / CEO on someone else's, own branch,
    reason required, assignee notified); System close (one line "System closed N follow-ups · because ..."). Overdue never closes
    anything. Reschedule only comes from an outcome (no "Move date"). (D) Timeline (lead and client): open follow-ups pinned on top
    (assignee: Log outcome + Cancel; manager: Close); chips All / Follow-ups / Notes / WhatsApp / Milestones with counts; "Filter by
    role" (SE MXM CM RM CEO System); colour legend. A vertical line that stops at each icon; each entry = time, round icon coloured by
    kind (blue follow-up, violet PT / trial, green sale / message, amber note, grey owner / system, red lost), one box whose first words
    are always "Name ROLE", details on the 2nd line, the name never repeated. Outcome lines: "Arjun SE talked · Call later" +
    "2nd follow-up · planned 28 Nov · done 3 days late" + note + "Rescheduled the Call 28 Nov -> 5 Dec" or "Next: Visit Sun 7 Dec,
    10 am". Overdue badges only in NEXT STEP. (E) Settings > Staff > Deactivate = "Hand over work": nobody is deactivated while they
    own leads, clients or open follow-ups. Per branch: One person, or Split equally among the branch's active SEs (ticked by default;
    the CM can be added); no active SE = one person. Leads hottest first then next due, clients renewal soonest first, round-robin in
    the listed order. Open follow-ups move with their lead / client (same date); follow-ups on other people's leads go to that lead's
    owner. Preview per person (leads, hot, clients, follow-ups), reason required, "Hand over and deactivate". Timeline "System moved
    this lead from Ravi SE to Arjun SE · because Ravi was deactivated"; one notice per new owner with the count. Deactivated staff
    leave every picker. (F) No-owner lead (Released / Unassigned): ONE amber box "No owner · released <date> (was <name> SE)" with
    Take this lead / Assign and one hint line; every other button full size, disabled, reason only in its tooltip; never reason
    text inside or beside a button. (G) Part 7 corrections: (2) a cross-branch Ask to own moves the lead to the requester's branch on
    approval and old-branch staff's open follow-ups go to the new owner, same date (same branch: unchanged); (3) Buy PT while PT runs
    = "Next PT", starting when the current PT finishes (end date or last session, whichever first), never a replacement; (4)
    cancelling a quote does NOT close the assessment; No sale only when the trial is over and no quote is open (a quote-only round
    closes when its quote's valid-till has passed). (H) Short role everywhere a person is shown: "Arjun Nair (SE)" + branch line in
    pickers; "Arjun SE" in the timeline; never "Sales Executive" in full. Follow-ups page default: CM / RM / CEO = Everyone,
    others = Assigned to me. (I) Profile badges max 3 (Client + ONE status + source; Lead + stage or trial + one flag or
    temperature); money in whole rupees ("Per session ₹917"); Membership tab shows membership and PT payments apart; the red
    button keeps its colour on hover. (J) Seed stories so every role (SE, MXM, CM, RM, CEO, System) acts in a timeline.

### 138 · Client list fits the screen; Packages tab (2026-12-02)
(A) Clients list has no horizontal scroll at 1280 or 1024: "Ends on" = date + days left only (no badge; the status badge is
only in the Membership column); Pending = max 2 stacked badges then "+N" (tooltip lists the rest); Sales rep + branch in one
column (branch as 2nd line, no Branch column); actions = Call + WhatsApp icons + one main button (Collect / Renew / Follow-up),
icon-only with a tooltip below 1100px. (B) Client card shows FF ID and key fob (with status) under the mobile line.
(C) Profile tab "Membership" renamed "Packages" with sub-tabs All · Membership · PT · Premium PT · Corporate entry; each header
shows a status count ("Membership 1 active · 2 past"); All = one card per package (running, next, past) with its payment status;
PT sessions as a bar Usable now / On hold / Locked (unpaid) with "12 of 24 unlocked" and room for "Used" when attendance comes;
payments stay per package. (D) Staff list role column = short tag (SE, CM …) with the full role name as a tooltip; on a no-owner
lead the Owner row says "No owner · see the box above" instead of repeating "Unassigned · Released".

### 139 · Plans label, "Set a next follow-up" checkbox, custom dropdowns everywhere (2026-12-02)
(1) Client profile tab label "Plans" (key stays `membership`); sub-tab "Corporate". (2) Log outcome, Next / Reschedule
outcomes: checkbox "Set a next follow-up". Owner of an open lead: ticked by default; unticking needs a reason chip (Client will
call back / Waiting for client / Other + text) and shows "This lead will show in Today 'No follow-up set' and is released after
7 days with no follow-up." Non-owner assignee and clients: unticked by default, no reason asked. Owner who already holds their
own open follow-up: the step is skipped. Saved as `noNextReason`; timeline "… · no next follow-up · reason: …". (3) Every
`<select>` is enhanced to the custom dropdown automatically (shell.js observer); `data-native` opts out (unused).

### 140 · Part 11 (2026-12-02)
(M) The "no next follow-up" warning names the real Today section: "Overdue or not set". (N) Clients list: the columns before
#138 A come back (Name & mobile, Ends on, Membership, PT, Balance due, Pending, Sales rep, Branch, Actions); width shrinks only by
wrapping at whole words; Pending = all chips stacked (no +N); Actions = Call + WhatsApp icons on one row, the main button under
them. Some horizontal scroll may remain. Supersedes #138 A.
(A) Assessment round: #1 = "Assessment", #2+ = "Re-assessment"; one open at a time. Statuses: Trial booked → Trial running
(Day X of N) → Form pending → Assessed → Quote sent → Converted / No sale. A round starts with Book PT trial or a quote without a
trial. (B) SE "PT interest" replaces Request PT quote: how it came up (Client asked / I spotted interest / Renewal talk), sent to
the branch MXM (CM if none), preferred time (Morning / Afternoon / Evening), remark required; one open per person; the MXM may
Decline with a reason (SE notified); booking a trial closes it. (C) MXM Today, first: PT interest (Today / Yesterday / Pending
with age), Assessments to do (re-assess due), Trials today, Forms pending, Ready to quote, Quotes expiring (≤ 2 days), PT session
issues. (D) Trainer availability: weekly start times per day + leave dates; slot length setting (60 min); trial days and
Requested / Booked sessions block their slot; "No slots set" when empty. (E) Book PT trial (MXM) in the drawer work mode: the
trial package sets days, sessions and free / paid (paid = full payment at booking); trainer; start date + slot chips from the
trainer's free slots (preferred time first); one session per day on consecutive free days, same slot; any day can be changed.
(F) Trial day log (trainer; MXM can too): Attended Yes → what was done (Cardio, Strength, Mobility, Fitness test, Diet talk) +
optional body values + remark; No → reason (Client didn't come / Client moved it → new day + slot / Trainer away / Other) + remark
(required). All days "Client didn't come" → the trial ends → No sale · Trial not attended. (G) Fitness form per round, filled by
the trial trainer, editable by MXM / CM, every edit logged; Goal (multi), Height, Weight, BMI auto, optional Body fat / Waist /
Chest / Hips / Arms / Thighs, Health (hidden from SE / SM), Level, Routine, Remark (required), optional package suggestion (no
trainer suggestion). A re-assessment shows "was …" from the previous form. (H) Quote: "For Assessment #N" line; package default =
form suggestion; trainer default = trial trainer; discount within the creator's limit; valid 7 days; no extension. No sale by
MXM / CM with a reason: Price too high, Doesn't want PT, Timing, Joined another gym, Will take later, Not responding, Trial not
attended, Other (+ text). System No sale: trial over + no quote after 2 days (setting), quote expired / cancelled, all trial days
not attended. Re-assess due 30 days after No sale (setting changed 90 → 30), or when PT ended and was not renewed.
(I) Trainer web app (mobile-first): Today (trials + sessions, PIN entry, accept / decline client requests, cancel), My clients
(session bar, Ask a session), Availability + leave, My trials (day log, fitness form). Own items only. (J) Client web app
(mobile-first): sign in (mobile + code), popup "Sanjay asks: PT session Thu 3 Dec · 7:00 am · Accept / Decline", book from the
trainer's free slots (trainer accepts), My sessions, the PIN on the client's screen, "I was there", "Trainer didn't come".
(K) PT sessions: Requested (the other side accepts any time before the start; not accepted by the start = Expired, nothing used)
→ Booked → trainer types the client's PIN → Done (used, trainer paid). Still Requested but the client came: the PIN accepts and
marks done. No PIN within grace = No-show (used, trainer paid); the client may tap "I was there" within 24 h → MXM decides.
Client cancel before free-cancel time = free; after = Late cancel (= no-show). Trainer cancel before = free; late or "Trainer
didn't come" = Trainer miss (not used, not paid, MXM notified). MXM books only as a backup (booked directly). Notifications:
request, reminder (2 h), done ("Session 5 of 24 done"); "accepted" only in the bell. Usable now = unlocked − used.
(L) Settings › PT sessions (CEO): one policy for all branches, versioned (each save = new version with who / when / what);
a session stores only its version number. Fields as listed; channels: popup now, WhatsApp / SMS / email later (off).
Note: the trainer and client screens are mobile-first by request (CLAUDE.md "no mobile layouts" stays for staff screens).

141. Part 12 (updates #71 / #75). (1) The item master has 12 more accessories (gloves, bands, rope, mat, belt, wraps, bottle,
whey, bars, roller, knee sleeves, padlock) with different prices and stock per branch, some 0, so the bill's "+ Add item"
picker is checked with a long list (search + scroll inside its own box; out of stock disabled). (2) Complimentary: an SE may
make an added accessory Free or a key fob "Free (no deposit)" with a reason (unchanged); the sale line stores who / when, and
the sale shows in Today › "Complimentary to acknowledge" for the Club Manager / Regional Manager of the branch, like a flagged
payment. Acknowledge = optional note; the row leaves Today; timeline + event ComplimentaryAcknowledged. Worth = item selling
price × qty, or the fob deposit. (3) Plans tab keeps the compact two-column package cards (#138 / #139); the app follows them.

142. Part 13: Reports › Collections (new "Reports" menu). Grid row reports.collections (scope): CEO All, RM Branch (own
region), CM Branch, SE Own (only what they collected); others None (no menu). Filters: date range (default Today; Today /
Yesterday / This week (Mon start) / This month / Custom), branch (by scope), method (Cash / UPI / Card / Bank transfer),
collected by, type (Sale payment, Due collection, Paid trial, Key fob deposit, Accessories, Refund out, Deposit forfeited).
Cards: Money in (GST included under it), Money out (refunds), Net, one per method. Tabs: Summary (per day, per branch when
more than one), Cash drawer (per branch per day: cash in, cash refunds, net to hand over; CM "Close day" with note), All
entries. Export CSV of the current filter. A deposit kept (forfeited) moves no money: shown as "+ deposits kept (no cash)"
under Net and not in Money in. Screens only: a seeded ledger (D.collections) for a week across Sec 31 + Sec 65.

143. Part 14 fixes. (1) Clients list scrolls sideways inside its box again; Name & mobile and Ends on stay sticky on the left;
cells wrap inside fixed column widths (no overlap); Pending chips stay stacked. The status badge shows only in the Membership
column; Ends on shows the date + plain words ("324 days left", "Ended 5 days ago", renewal lines). (2) "PT work" is one label
on its own line above the PT cards (it was a child of the 6-column card grid, so it took a card slot); the active-filter chip
now reads "PT · <card>". (3) Shell: a data change before the shell is built ("mock:data" at load, or pages without the shell)
no longer calls renderSidebar (was: "reading 'classList'"). Settings › Packages no longer errors for roles without access.
New test suite "console" opens every page as 4 roles at 1280 / 900 and fails on any page error or console.error.
(4) Collections: searchable Branch / Collected by dropdowns, a search box (name, mobile, receipt / refund no., reference),
colours: money in green, money out red, net blue (red when negative), method cards neutral.

144. Part 15 — GST (India GST 2.0). Replaces the tax-category master (#49, #78 rates). Slabs: 0 / 5 / 18 / 40 %, fixed.
Every package and every item has a "GST rate" setting (dropdown of the slabs). Defaults: services (membership, PT, paid trial,
add-ons) 5%; accessories 18%; key fob deposit 0% as a default only (deposit GST still to be confirmed with the CA; it is a
normal editable setting on the Key fob item); 40% is in the list but used by nothing by default. Company setting "Prices
include GST" Yes / No (default Yes) in Settings › Sales rules: Yes = the entered price is the bill amount and GST is worked out
backwards; No = the entered price is the taxable value and GST is added on the bill. Bills show each money line as
"Taxable ₹x · GST r% ₹y" and a GST total per rate; the profile's sale line shows its GST rate (stored at sale). Reports ›
Collections: the old 18% / 12% assumption is gone; each ledger row carries the GST rate of its own line; deposits and
deposit refunds use the deposit's rate; other refunds the rate of the line they refund. Items › "Tax categories" tab is now a
read-only "GST rates" tab.

145. Part 16 — GST rate history, key fob GST, PT pay rules.
(1) Changing a package / item GST rate (CEO) opens a dialog "Effective from" (default today; future dates allowed, past not).
Each package / item keeps a GST rate history: old → new, from date, who, when ("Upcoming" for future dates). Sales use the rate
valid on the sale date; bills already made keep their rate (stored on the sale line; seeded sales use the rate valid on their start
date). (2) Key fob deposit GST = 18% (prices include GST). Q19 closed: the seed history shows 0% until 30 Nov 2026 and 18% from
1 Dec 2026, so older deposits keep 0%. (3) PT session pay rules are fixed (no longer policy toggles): Done, No-show and Late cancel
pay the trainer; Trainer miss is paid only when the MXM decides the dispute for the trainer ("For the trainer" / "For the client").
Clients never mark Done; the trainer types the client's PIN. Wrong PIN 5 times (policy "Wrong PIN tries before the session locks",
default 5) locks the session: the trainer sees "PIN locked", the MXM is told and sees it in Today › PT session issues with Unlock.
A locked session is not swept to No-show while it waits for the MXM.

146. Reports › Collections › Cash drawer: per branch per day Opening (= the previous closed day's counted cash; first day = the
branch float, ₹2,000 in the mockup), Cash in, Cash out (refunds), Expected (= opening + in − out), Counted, Difference (= counted −
expected; a reason is required when not 0). Close day = count + lock; a closed day can't be edited. Days close in order (an earlier
open day must be closed first). Grid rows: reports.cashView (CEO All, RM Branch, CM Branch) and reports.cashClose (CEO All, CM
Branch). The cash drawer ignores the method / type / staff filters (it is the whole branch's cash).

147. Client portal as built: Home · Book · My sessions (mobile-first). Sign-in with mobile + code; accept / decline trainer requests;
book from the trainer's free slots; PIN shown; "I was there" (no-show) and "Trainer didn't come" within 24 h of the start (policy
value). Today › Trials today shows "View all" only when there are more than 5; it opens the full list in place. Finance can view
Collections (All) by default; no cash drawer for Finance unless the grid row is given.

### 148 · Part 17: trainer app and client app responsive (2026-12-04)
148. The trainer app and client app are the same pages on phone, tablet and desktop. Phone (< 768 px) is unchanged: bottom tabs,
one column. 768 px and wider: the trainer app gets a left sidebar (icons with labels under them up to 1023 px, 220 px with labels
beside the icons from 1024 px) and the client app gets a top nav under the header. Trainer: Today shows PT sessions and trials side
by side from 1024 px (one list below that); sessions, My clients (with progress bars) and My trials show as a card grid (2–3
columns, by width); Availability is a week view with one column per day. Client: Home has 2 columns from 768 px (left: trainer
requests, next session with the PIN, waiting, updates; right: membership with days left, PT progress, My plans with status and end
date); Book shows the free slots as a wider grid. No horizontal scroll at 390, 768, 1024 or 1280 px. Membership and My plans cards
show only on the wide Home (phone stays as it was).

### 149 · Part 18.1: trainer app tables on tablet / desktop (2026-12-04)
149. From 768 px the trainer app uses the staff list look: page header + filter row + table (cards stay on phones only).
Today = two tables, PT sessions and Trials (Time · Client · Package · Status · Actions); PIN + Mark done + Cancel only on Booked
rows, Accept / Decline on client requests, "PIN locked" on locked rows, Log day on trials. My clients = table (client, PT package,
sessions used / left with a small bar, next session, PT ends, Ask a session) with search and one filter: Low sessions (2 or fewer
left), No session booked, PT ending in 15 days or less. My trials = table (client, trial, days logged, next day, assessment, Log day /
fitness form). Availability keeps the week view. Replaces the 768+ card grids of #148.

### 150 · Part 18.2: View as (demo) opens the trainer and client apps (2026-12-04)
150. In the avatar menu, "Trainer · trainer app" opens the trainer app signed in as the demo trainer (Sanjay Pillai, u13) instead of
switching the staff role. A new entry "Client (member app)" opens the client app as the demo client (p24). Both apps show a small
"Back to staff demo" link in the header (to Today). On phones the link shows as an arrow only.

### 151 · Part 18.3: Clients page is membership only, no duplicate filters (2026-12-04)
151. Clients follow ONLY the top-bar branch switcher (no branch filter on the page). The status cards are the status filter (click =
filter, click again = clear; the active card says "Filter on · click to clear"); the status dropdown is gone. Status is by the
MEMBERSHIP end only: Active (> 15 days), Renewal due (≤ 15 days), Expired, Ex-client (after the "Ex-client after" setting). PT renewal
lives on the PT clients page. "Needs attention" stands on its own row with reason chips as quick filters: Key fob pending · Payment due
· Pending issue (free item not yet given) · FF ID pending. Filter row: search (name, mobile, email, client no, FF ID, key fob) + Owner
(who follows up) + one Pending filter (Any · Key fob · Payment due · Pending issue · FF ID; replaces "Balance due" and "Has PT"). More
filters: Sales rep (who sold), Joined from / to. A line "Showing X of Y clients · filters: …" with Clear all. The PT column became a
small "PT" tag next to the name.

### 152 · Part 18.4: PT clients page (2026-12-04)
152. New CRM page "PT clients", visible by its own grid row `ptclients.view` (defaults MXM, CM, RM Branch; CEO All); trainers see only
their own clients in the trainer app. Active clients only (membership Active or Renewal due). Eight cards (one PT status each): Never
assessed, Trial running, Quote sent, Starting soon (bought, not started), PT active, Low sessions / PT renewal due (≤ 2 sessions left or
PT ends ≤ 15 days), On hold (membership expired), Re-assess due. Table: client, PT package, trainer, sessions used / unlocked / left with
a bar, PT end, next session, assessment status, actions (max 3: Book PT trial / Create quote / Ask a session / Change trainer). Filters:
trainer, PT status, low sessions; branch from the header. The five PT work cards left the Clients page. Change trainer needs a new trainer
and a reason; already booked sessions stay with the old trainer (assumption, to confirm).

### 153 · Part 18.5: PT trial for anyone (2026-12-04)
153. Any person can get a PT trial / assessment: lead, active client, expired client, ex-client (pt.quote users). Package audience
("New clients only") and "Requires an active membership" apply to MEMBERSHIP trials only; every active PT trial package at the branch can
be booked. A lost lead still needs re-opening first (lifecycle rule). If the branch has no PT trial package, Book PT trial says "No PT
trial package for this branch — ask the CEO to add one" and the Book button is disabled.

### 154 · Part 18.6: trial day confirmed by the client's PIN (2026-12-04)
154. Every booked PT trial day has its own client PIN, shown in the client app (Home, "PT trial · Day X of N", next 3 days). The
trainer's "Attended: Yes" in the day log needs that PIN; a wrong PIN shows "N tries left"; after the policy's wrong-PIN limit (default
5) the day locks, the MXM is told and gets Unlock in Today › PT session issues ("Trial day"). "Attended: No" needs no PIN; the reason
(and remark) stay required. Editing a day already confirmed does not ask again. People with a running or coming PT trial (leads too)
can sign in to the client app to see their PIN; Book stays closed until they buy PT.

### 155 · Part 18 add-on: Report a bug, version line, error code (2026-12-08)
155. The staff top bar has a "Report a bug" button (bug icon). The box asks "What happened?" (required) and an optional screenshot,
and shows what is added automatically: page, user, role, time, version. Reports get an id (BUG-nnnn) and status Open. The SuperAdmin
sees them in a simple list (newest first; Open / Done / All tabs; Mark done / Re-open), opened from the avatar menu "SuperAdmin · bug
reports" in the demo (platform role, not a tenant role). The sidebar footer shows "Version 0.18.0 · built 8 Dec 2026 · <commit>". Every
error screen adds "Something went wrong · ERR-xxxx" with a "Report a bug" link that carries the code.

### 156 · Part 19: profile summary strip (2026-12-08)
156. Under the name on the client profile: "Due ₹x" (open balances of all packages; green at ₹0, red above 0 and a click opens Collect
payment for that package), "Lifetime ₹y" (everything this person paid: membership and PT packages incl. past and next, paid trials, key
fob deposits and accessories, minus refunds) and "PT sessions left N" (only while PT is running; sessions minus used). No wallet. A lead
shows the strip only when it has payments (e.g. a paid trial); a lead never shows the PT chip.

### 157 · Part 20: one navigation pattern (Settings + Staff › Trainer availability) (2026-12-09)
157. Every Settings and Staff page uses the same header: breadcrumb "Section › Page › Item" (every part is a link back), page title,
then the filter row, actions on the right. Settings: one sidebar entry (Settings); inside, a left sub-nav grouped Selling (Packages,
Items & stock, Sales rules) · Club (Branches & staff, PT sessions, Follow-ups) · System (General settings, Roles & permissions) · You
(Display). The sub-nav and the Settings home cards come from one list and show ONLY pages the role can use; duplicate routes are gone
(Key fobs and GST rates are tabs of Items & stock, Payment methods a tab of Sales rules). On tablet the sub-nav is one row above the
page. New sidebar group Staff › Trainer availability (grid row staff.availability: CEO All, RM / CM / MXM Branch): trainer list
(weekly slots, next leave, booked next 7 days) → one trainer (Staff › Trainer availability › name: facts, week view, leave). View only;
trainers set slots and leave in the trainer app. Filters follow the role's scope: CEO / RM = branch picker (their branches, same state
as the top-bar switcher) + trainer; CM / MXM = their branch as text + trainer; Trainer = trainer app, own availability, no filters; SE
and others = no sidebar item (page says no access).

### 158 · Call / WhatsApp / SMS hidden (2026-12-09)
158. Call, WhatsApp and SMS buttons are hidden everywhere (lead and client rows, profile quick actions, the WhatsApp composer mode).
They come with the phone app integration (Vishal); the profile shows that note. Email stays.

### 159 · Cash after a closed day (2026-12-09)
159. Cash taken after a branch's cash day is closed counts in the next OPEN day (the closed day stays locked and unchanged). The Cash
drawer says so above the table and the receiving day shows "incl. ₹x taken after <date> was closed".

### 160 · Release 2: PT trial rename (2026-12-09, docs/release-2-spec.md)
160. The PT-selling round that was called "Assessment" is now **PT trial** everywhere a person reads it: "PT trial #1 / #2",
Today "PT trials" (was "Assessments to do"), profile card "PT trial", PT clients column, "No PT trial yet", "PT trial again due",
"Form done" (was "Assessed"), the setting "Offer a PT trial again after" (key reassessAfterDays kept). Code names stay
(App.Assess, AssessmentStarted / AssessmentClosed events). Rules: a PT trial is never offered to a person with a running PT (button
hidden); a trial booked while the client has an open assessment links to it; SE "PT interest" on a CLIENT now opens an assessment
(Due today); on a lead it stays a request to the MXM.

### 161 · Release 2: Assessment (2026-12-09)
161. Every active client gets an **Assessment** every 45 days (setting). Three stages: Due (System: new client on the join date, then
close + 45 days; existing clients spread over the first 45 days after go-live; daily cap) → In progress (MXM / CM picks trainer +
date; finish within 7 days; detail "Step N of 5 · trainer X · n days left"; Overdue in red; reschedule = new date + reason, window
moves, after 2 a "Close with a reason?" hint) → Closed (outcome by MXM / CM; fixed behaviour: quote / PT trial / follow-up date /
reason / nothing / change trainer or plan). Step wizard in the profile drawer (5 steps; 3–4 optional; 1–4 save and continue).
Trainer: steps 2–4 in the trainer app (Assessments tab). New CRM page **Assessments** (list + Effort report per branch / MXM-CM /
trainer for a month), Today section "Assessments", profile card with progress. Two new grid rows only: **assessment.work**
(CEO All, RM / CM / MXM Branch, Trainer Own) and **healthForms.view** (CEO All, CM / MXM Branch, Trainer Own; never SE). The
permission grid shows 8 collapsible groups (Leads · Clients · Sales and billing · PT · Follow-ups and tasks · Items and key fob ·
Cash and reports · Settings and admin) with search and "Reset role to default"; no row merged or removed (Q35); the 3 Reports
rows that were not listed before now show under Cash and reports.

### 162 · Release 2: Onboarding checklist, PT clients rule (2026-12-09)
162. A client's first membership creates one **Onboarding** task with five items (FF ID, Key fob, Documents / ID photo, Client app
login: SE owner, day 0–1, tick themselves; Intro session: SE / MXM / CM assign a GT trainer, done with a comment, within 7 days).
Shows as the profile card "Onboarding n/5", one Tasks row that expands, Today "Onboarding late" for the SE (trainer: trainer app),
Clients › Needs attention chip "Onboarding pending", timeline events. **PT clients** lists only PT involvement (trial running /
done, quote open, bought, active, low / renewal, ended ≤ 60 days); "No PT" clients are on Assessments and Clients › More filters ›
No PT. ptclients.view: SE Own (sell / renew actions only: Bill quote, Renew).

### 163 · Release 2: Settings regroup (2026-12-09)
163. Settings keep the Part 20 groups (Selling, Club, System, You). Added: a "Find a setting" search box on top of the sub-nav
(pages, every value, lists, page tabs), **Club › Assessment** (re-assessment every, finish window, Advanced: daily cap; outcomes
list; forms list) and **Club › Onboarding** (checklist items). General settings: common values first, rare ones under Advanced
(closed); every value has a default, a help line and "Reset to default". Nothing existing removed or renamed except the PT trial
wording of #160.

### 164 · Part 22: profile Transactions and Items tabs (2026-12-09)
164. A client profile has two more tabs: **Transactions** (every money entry, newest first: sale bill with receipt no., payment
(method), partial payment, due collected, refund, key fob deposit taken / returned / forfeited, upgrade difference + upgrade
payment, paid trial, accessories; columns date · what · package / item · amount (+ / −) · method · receipt no. · by · branch;
filter by type; Total paid on top = Lifetime, Due = Due; bills show what was charged and are not counted as money in) and
**Items** (FF ID, key fob with number, status, deposit and Return / Lost / Replace; free items; items and accessories given). The
Plans tab shows packages only: the Corporate sub-tab and the free-items list left Plans (old links to Plans › Corporate open Items).
Tasks = every task linked to the person: the Onboarding master task with its 5 sub-tasks, manual tasks and system tasks (tagged);
follow-ups stay in the Timeline.

### 165 · Part 22: Upgrade (2026-12-09, docs/upgrade-spec.md)
165. Upgrade = a button on the running package's card in Plans (Active / Renewal due; not trials, corporate, expired). Same type,
higher price only. Three steps in the drawer work mode: Choose package (price + amount to pay) · Price difference (old billed,
new, difference, old due carried over, to pay, period with the same start) · Pay (normal payment, partial → due date, discount on
the difference within the seller's limit). One save: the old line is kept as "Upgraded" (amounts unchanged), the package continues
as the new one from its original start (end = start + new length; PT sessions = new total, used carry over; trainer and booked
sessions unchanged); one new bill for the difference (+ old due). Entries: Plans card note "Upgraded from <old> on <date>",
Transactions rows, timeline "Upgraded A → B by <seller> · difference ₹x · paid ₹y", collections sale tagged "Upgrade". Who = the
Sell rows (membership: sell membership + convert scope; PT / Premium PT: MXM / CM via pt.quote or sell PT direct). No new grid row.
Membership client buying Premium PT is a normal new sale: the running membership continues, the PT part starts at once, the
included membership becomes the Next membership from the day after the old one ends (already so in Buy PT; tested).

### 166 · Intro session: RM may assign (2026-12-09)
166. Q41 decided: CEO, RM, CM, MXM and SE may assign an intro session (onboarding). Done by the GT trainer or SE / MXM / CM.

### 167 · Cash drawer closed by shift (2026-12-09, docs/cash-close-spec.md, option B with every suggested answer)
167. The person holding the cash closes their own **shift**: a shift starts at sign-in / the first cash entry and ends at **Close my
shift** (Today › My shift, or Collections › Close my shift): cash payments in the shift, opening cash handed over, cash expected,
cash counted, difference (reason required), Close shift. The shift locks; the next cash goes to the next shift. One drawer per
branch; the last SE out closes. A forgotten shift auto-closes 12 h after it started as **Not counted** (red for the CM; the CM can
count it later with a reason). The old **Close day** step is replaced: Collections › Cash drawer lists days per branch with their
shifts and a **Cash day** page (every shift: closed by, expected, counted, status OK / Difference / Not counted / Open; day total);
when all shifts are closed the CM, RM or CEO taps **Check day** (locks the day). Finance sees the drawer, view only. A shift
difference above the setting **Cash difference alert** (₹500, System › General settings › Advanced) notifies the RM (Notification
rules › Cash shift difference). Kept: cash taken after a closed shift / day goes to the next open one (#159); opening = last counted
cash. Grid: new row reports.shiftClose (SE, SM, CM); reports.cashClose now means Check day (RM added, Branch); reports.cashView adds
Finance (Branch). Seeded closed days = two closed shifts each + the CM's check; Sec 65 yesterday has a Not counted shift.

### 168 · Small round after Part 23 (2026-12-09)
168. (a) Tables never widen the page: every table box is a positioning context, so hidden screen-reader labels (the Packages
"Actions" header) stay inside its scroll box; Packages is checked at 900–1280 px for every role. (b) Q42 decided: the upgrade bill /
receipt shows "Upgrade <old> → <new>: old ₹x, new ₹y, difference ₹z" (Plans receipt list, Transactions row, done screen). (c) Q43
decided as built: trials and corporate memberships get no Upgrade; free items stay. (d) Q44 decided as built: CM / RM / CEO count a
Not counted shift (count + reason). (e) Q45 decided as built: Close my shift = SE, SM, CM (grid row, editable). (f) Trainer app
desktop: Availability gets a page title and normal-size buttons; Assessments shows tables (phone keeps cards). Client app: "Ask for
this session" stays disabled until a free time is picked, with a hint.

169. Part 25 (designs saved in docs/designs/): (a) Client profile = ProfileClean: rounded-square photo with Active / Expired /
Ex-client on its corner, mobile + email (copy), tags Client / PT / renewal due, FF ID · key fob, client no · branch · since, owner ·
source · last activity on one line, Due / Lifetime / PT left boxes. The left cards (Next step, PT trial, Onboarding, Assessment) are
one "Work for this client" list (one line per open item, status chip + chevron, click goes to the place the work is done); the full
cards live in the Tasks tab. Leads use the same header; their NEXT STEP box stays in the left column. The phone-app note is a code
comment only. (b) **Replaced by #170 (i), Q46 closed:** "Corporate entry: FF ID & key fob" shows only for a corporate membership (package sub-type Corporate);
otherwise "FF ID & key fob". (c) Assessment = AssessSteps variant A: Open / In progress / Closed boxes with NOW / DONE / LATER, one
message line per step, Open = trainer + date (same size), "Assign to trainer → In progress", Forms → Numbers → Goal and notes →
"Send for review", Outcome → "Close assessment", Closed summary with the next due date (Create quote / Book PT trial from there).
No single-screen variant B existed. (d) **Replaced by #170 (g), Q48:** Drawer width: every drawer uses Settings › Display › Drawer width; work modes (Convert,
Renew, Upgrade, Assessment, trials) were fixed at 80% minimum and now use the setting one size wider (60→70, 70→80, 80→92).
(e) Transitions: drawers slide, modals fade + scale in and out, tabs and cards fade, hover 150 ms; prefers-reduced-motion = none.

170. Part 26 (2026-12-10), design rules + fixes from the Part 25 review. (a) Design rules written into CLAUDE.md: theme tokens only
(colours, fonts, sizes, spacing, radius, shadows, input widths, breakpoints in shared/tokens.css); primary blue = current step /
main button, green only for a small done tick or success chip, never black blocks. (b) tools/check-tokens.py runs inside
tools/run-tests.sh and FAILs on a raw colour, fixed font-size / font, or a 768 / 1024 breakpoint outside tokens.css. Breakpoints
live only in tokens.css (--bp-tablet 1024, --bp-phone 768); shell.js sets .scr-tablet / .scr-phone on <html>. (c) Grid .grid-auto
(4 / 3 / 2 / 1 columns); forms max 760 px; three input sizes (.in-sm 140, .in-md 320, .in-full); help text max 80 characters.
(d) Screenshot review at 1280 and 390 after every screen (390 = review size only, no phone layouts for staff pages).
(e) Assessment: stage boxes in theme colours and the same height; info box + form share one width; Upload next to each form name;
notes inside the form width; the info box and the detail line always show the same step; detail line says the finish-by date
("Due 4 Dec · finish by 11 Dec · 1 day left"). (f) Profile left column = 30% of the drawer, 320-400 px; work-list chips in their
own column (no overlap); owner · source · last activity wraps to 2 lines. (g) Q48 decided: ALL drawers use exactly the Drawer
width setting, now a slider 50-95 % (step 1) with quick buttons 60 / 70 / 80 / 92; "one size wider" (#169 d) and "Sell mode at
least 80%" are removed. Every drawer is listed in docs/drawers.md. (h) Back rule: Back returns to where the user came from and a
drawer never changes the page underneath. A work mode opened from a page closes back to it (Assessments → Continue → Back = the
Assessments list); opened from the profile, back to the profile. (i) Replaces #169 (b) and closes Q46: "Corporate entry: FF ID &
key fob" is the FF ID + key fob section, NOT tied to a package; same section and label for every client in Convert, profile, Items
tab and Today. (j) Q47 decided: no new status. "Sent for review" (In progress, trainer finished steps 2-4) is a chip on the
Assessments list with its own filter card; the wizard title says "In progress · Sent for review".

171. Part 26b (2026-12-10), polish round from the tablet review (Galaxy Tab S7). (a) Breakpoints: phone < 700, tablet
700-1023, desktop 1024+ (--bp-phone lowered from 768 to 700 so Tab S7 portrait 712 is tablet). All breakpoints (also the old
1100 / 1279 / 600 / 420 ones, now --bp-compact / --bp-desktop / --bp-small / --bp-tiny) live only in tokens.css; shell.js
sets .scr-* and .lt-<name> classes; no number in any @media; the token check FAILs on any numeric breakpoint. (b) Q49 decided:
the back / closing button says where it goes: "Back to <page>" when the work mode was opened from a page, "Back to profile"
when opened from the profile; same rule for every work mode. (c) Professional-touch rules (CLAUDE.md): context panel next to
a narrow form (assessment: client card with plan, PT / no PT, last assessment + outcome, health flag; this assessment);
shared success card for every finished action (Convert, Renew, Buy PT, Trial, PT trial, Upgrade, Assessment closed) with a
bold headline, bold key values and 1-2 next steps (Collect payment when a balance is due; Create quote / Book PT trial);
tables never cut a column or button (.table-a3: first and actions column sticky, sub-lines wrap, .col-low hidden on tablet;
used on Assessments and PT clients); no blank white page (theme background first, sidebar / top bar placeholders).
(d) Work-mode drawers and modals: neutral body (--color-drawer-bg), content in section cards, header "← Back to …" + avatar +
name › title, footer buttons inside the content column, sticky; modals put their form in one card; labels small + muted.
(e) Assessment step 1: every trainer shows the next free slot (from now: weekly availability, not on leave, not taken by a
PT session, PT trial day or assessment; 14 days ahead); date quick chips Today / Tomorrow / Pick date. (f) Renew / Convert:
a locked Sales rep shows as a read-only box with the full name (wraps); the payment row puts Method · Amount · Reference ·
Slip on one line, same height. (g) Profile tabs never wrap; counts inline ("Docs 1"); the tab row scrolls sideways at tablet
width. (h) Onboarding items in the Tasks tab: FF ID, Key fob and Documents get their action (Add FF ID / Assign key fob /
Upload …); every modal opens over the Tasks tab and the tab never changes; a row with an action is clickable (no text
selection). (i) Settings › Club › Document types (new page, CEO): the 5 existing types seeded, add / rename / switch off,
never deleted; "Medical form" = health data: only roles with Health forms (view) see those files (others see a private
note). (j) Onboarding: new rule "Document of type uploaded" with one or more types; the default "Documents / ID photo" ticks
only when BOTH an ID proof and a Photo are uploaded; "N days" input on one line. (k) Sidebar Tasks toast: "Tasks page comes
in Release 2". The Clients list is unchanged.

172. Part 26c (2026-12-11), one profile + shared parts (Rajpal's review of 26b). (a) ONE profile layout for lead, client and
view-only: photo with the status badge, name, mobile / email (copy), tags, facts + owner line, money boxes (only when there is
money), action row Email · Follow-up · Note, "Work for this lead / client" list (first row = next step: follow-up status, no
follow-up = red "Not set", lost = grey), lead buttons Convert / Book trial / More in the same place as the client's Renew. A
lead has 4 tabs (no Plans / Transactions / Items). The PT trial card and the Next step card live in the Tasks tab for leads
too. View-only / read-only (PT quote view, other branch's lead) = the same layout + a small "View only" / "Read only" note and
only the actions the viewer may use; the PT quote card stays in the left column there (no Tasks tab). (b) The profile looks the
same from every page; the old left cards are gone; onboarding rows never break "Due 9 Dec" or the status chip. (c) Note =
a third button next to Email and Follow-up; it opens a small modal (one required text box). The composer and its Note /
Follow-up tabs under the timeline are removed; the timeline gets the full height. (d) Timeline "Filter by role" chips ->
ONE searchable "People" dropdown next to Milestones: only the people who made entries on THIS profile, "Name · ROLE", plus
Everyone / System. (e) ONE shared tooltip (App.tip): theme surface, hover + keyboard focus + tap, Esc closes; title, text,
small list, optional link (data-tip, data-tip-title, data-tip-list, data-tip-link). Every old title="" is moved to it
automatically; no browser tooltips. Disabled buttons say why ("Follow-up is not available" + the reason, naming the owner).
(f) Display: drawer width default 90 %; Text size (90-120 %) and Search bar width (200-480 px) get a slider + preset buttons
like Drawer width; Density and Sidebar stay buttons. (g) Assessment work mode: section cards (Trainer, Date, Forms, Doctor
clearance, Body numbers, Goal and notes, Outcome), smaller padding, the info box above them; panel top = form top; footer
ends at the form column. (h) ONE header for the profile and every work mode: "← Back to <where I came from>" · icon + bold
title (+ "1 of 14") · avatar + name + status chip; no ✕ (Esc = Back); previous / next = square icon buttons with the shared
tooltip "Previous client / Next client", keys J / K. (i) Context panel: sticky, scrolls inside itself, 4 lines per card +
"Show more", "View all in the profile" opens the profile on its Tasks tab; below 1280 it moves under the form. (j) Top bar at
1024: the "Viewing as" chip is capped (cut with …, full text in the tooltip); no role widens the page. (k) View as (demo) =
Role -> Branch -> Person from the dummy staff list: branches that have active people in that role, then the person; a role
with one person (CEO) switches at once. Every page then uses that person's own data and scope. Kept in sessionStorage only
(mock.person). Chip: "Viewing as: Priya · SE · Sec 31". Left out (simple version): no "View as" for platform SuperAdmin
(stays a separate demo app) and no history of recent people. (l) Inputs: three sizes only. A field without a size class
gets one from its kind (text / select / date / phone = Medium, number = Small, text area = Full); one height (--control-h);
labels above, small and muted; the old 480 px field width is now Medium. Form dropdowns (App.enhanceSelect) open as a fixed
layer under their input, at least as wide, flipped / shifted so they are never cut by a drawer, modal or screen edge.
(m) One fact in one place: a lead's stage shows on the photo badge only (no second stage tag).

173. Part 26d (2026-12-11), Follow-ups page + Tasks page. (a) Follow-ups page = ONE list for lead AND client follow-ups.
Cards (they are the tabs): Overdue · Today · Upcoming · Not set (open leads with an owner and no follow-up; clients never
need one, so they never show there). Filters: Owner (Assigned to me / Everyone I can see / one person) · Branch · Type
(read from Settings › Follow-up types, never hard-coded) · Leads / Clients. Row: person (Lead / Client chip + branch),
type + note, due, owner, last outcome. Actions (max 3): Log outcome + Reschedule (assignee), Close (manager, #137). Reschedule
= move the same follow-up to a new date (+ optional time and reason); no outcome is logged; the timeline says
"rescheduled the Call · old → new". A row opens the profile drawer; the page stays. Default owner filter by scope
(leads.view Branch / All = Everyone; Own = Assigned to me), no role names. (b) Tasks page (Release 2) = work that is not a
follow-up: Onboarding (master task, its items in the profile), Intro session, Assessment, manual tasks. New grid row
tasks.view (Follow-ups and tasks group): Own = My tasks only (SE, TR, FIN, MKT, HR); Branch / All = My tasks + Team
(SM, CM, MXM, RM; CEO All). Team is grouped by role. Status Open / Late (past due) / Done. An open assessment with no
trainer is the branch MXM's task (else the CM's); an intro session without a trainer too. "+ Task": title (required),
person (optional), assigned to (Own scope = only yourself), due (required, from today), note. A manual task is done with one
click; the task modal also has an optional comment. Opening a task opens its work in place (assessment work mode, profile
Tasks tab, task modal); Back returns to the Tasks page. Follow-ups stay on the Follow-ups page (links both ways). (c) Sidebar
counts = the pages (docs/badges.md): Today = leads needing attention + clients with an overdue follow-up (one per client);
Follow-ups = Overdue + Today cards with the default owner filter; Tasks = My tasks Open + Late. Today › "Due today" now
lists client follow-ups too, and "My open tasks" uses the same task list as the Tasks page. (d) docs/badges.md lists every
badge / chip with when it shows and hides; one fact in one place.

174. Part 26d fixes (2026-12-11, review of 26c / 26d). (a) Follow-ups page: every row shows Log outcome + Reschedule.
Only the assignee can use them (#137 C); anyone else sees them disabled with the reason in the shared tooltip ("Only
Priya (assigned) logs the outcome or moves the date."). Close shows only for a manager on someone else's follow-up and
says what it does (ends it with a reason, no outcome; the assignee is notified). (b) Follow-up TYPES are the staff types of
Settings › Follow-up types (Call / WhatsApp / Visit / Trial visit). A system-made follow-up shows a real type + its reason:
"Call · Trial ended — discuss plans", "Call · Payment expected — Balance ₹6,600" (App.fuShow). Real app: type = Call,
reason = Trial ended / Payment expected. The two system rows stay in Settings (never removed) as reasons; the Type filter
lists only the staff types, and "Call" also finds the system rows. (c) Confirmed: an open assessment with no trainer is the
branch MXM's task (CM's if no MXM); "Not set" lists leads only. (d) Test runner: a suite that does not finish now counts
as a FAIL (part9 had a syntax error since 26c and was skipped silently).

175. Part 26e (2026-12-11), split-view pilot on Assessments only. New tab "Split view (pilot)" next to List and Effort
report (the List tab stays). Left: a narrow list of cards (name, client no · branch, status chip, due / finish by,
Sent for review chip) with the same cards and filters as the List tab. Right: the selected assessment with the shared
header (icon + "Assessment · Open" + "n of N", avatar · name · status chip, ‹ › and J / K) and the same step wizard as the
work mode. Picking another card switches the pane without closing; the list keeps its filter and scroll and its card follows
every change made in the pane. Closed (or not mine) = a short read-only summary + Open profile. After closing an
assessment the success card offers "Next assessment". Below 1280 the list narrows and the stepper is compact; below 1024
the list shows alone until one is picked, then the pane shows with "← Back to Assessments". If it works well, the same
pattern can be used for Follow-ups and Tasks (not done yet).

176. Part 26f (2026-12-11), consistency pass (add-on 2 D). (a) Four text sizes only: label 13 · body 14 · section title 16
· page title 20 (tokens --text-label / --text-body / --text-section / --text-page; the old xs = label, xxl = page title).
Exceptions: the 10 px count dots on icons and the 40 px PIN digits in the trainer app. (b) An icon next to every page title
(the page's sidebar icon, 20 px, also in the top bar) and every section title (16 px, chosen from the title's words by
App.titleIcon, added automatically by App.decorateTitles). (c) One card style: 1 px border, 12 px radius; content cards
16 px padding, list cards (pipeline, split list, work sections) 12 / 16. (d) Section gaps 16 / 24 only. Checked on 10 pages
and the profile, Renew and assessment drawers by tools/tests/part26f.html.

177. Part 26g (2026-12-11), Settings home Menu / Cards. (a) Two views of the Settings HOME only, both built from the ONE
App.Settings list (the inner pages stay single and keep their left menu): Menu = the left menu with Display + Club setup (as
before); Cards = no left menu, one card per page grouped Selling / Club / System / You (+ Coming soon), only pages the role
can open, title "Settings". (b) You › Display gets "Settings view: Menu / Cards" (per user, session in the mockup). Default
Menu on desktop; below 1024 px always Cards. (c) Display page in the new design: a short description with its two actions
next to it, then section cards Drawers · Text and spacing · Top bar and sidebar · Settings view (same preference rows and
keys). In Cards view Display sits inside the "You" group.

178. Part 26h (2026-12-11), Assessment tab (design approved on the canvas board "Client profile · Assessment tab").
(a) The split-view pilot (#175) is removed completely (rule: never two pages / views for one job). (b) Client profile:
new tab "Assessment" right after Items (clients only), red dot when an assessment is due / overdue. (c) Tab list: a white
bar under the tabs "Every 45 days · this client's assessments", then white cards: the current one on top ("Assessment #N
· due …", "Finish by … · trainer … · overdue N days", status chip, Start / Continue), past ones below newest first
("Assessment #N · date", "trainer · weight a → b kg · body fat a → b%", outcome chip, ›). Numbers count per client.
(d) Start / Continue opens the same step form INSIDE the tab: sub-header bar attached under the tabs ("← Back to
assessment list" · "Assessment #N · Open" · chip · due / finish by / trainer on the right), stage boxes, step message, section
cards side by side, footer bar fixed at the bottom (Cancel + primary); only the middle scrolls; one full width. No client
card on the right (the left column shows the client); no duplicated due line in the Trainer card. Back = the tab's list.
(e) Past assessment = read-only view in the same area (sub-header + "Read only", Numbers card + Forms and notes card);
its final design follows Rajpal's review. (f) One entry everywhere: Assessments row = the profile on the Assessment tab;
Start / Continue, "Work for this client", Tasks and Today open it with the form already open. The separate assessment
work-mode drawer is gone (the trainer app keeps its own modal). The drawer header keeps "← Back to <page>". (g) Page title
only once (top bar + icon); no breadcrumb + big title on top-level pages; breadcrumb only on nested pages; page help in an
(i) tooltip next to the top-bar title. (h) Timeline polish: the People filter has the chips' size and opens below its
button; no colour legend line (chips carry the colour dot, each entry icon names its type in the tooltip); 16 px gaps.
