# Roadmap

Screens in the mockup. Status per screen lives in `index.html` and each
feature README. Rules: `docs/decisions.md`. Questions: `docs/open-questions.md`.

## Done (Ready for review)
- App shell: sidebar with badges, top bar, inline search box, "View as" role, branch switcher, Display preferences.
- Today: overdue or not set, due today, my tasks, unassigned leads, clients with pending items.
- Leads list: pipeline cards, filters, Needs attention.
- Clients list: cards (Needs attention, Active, Renewal due, Expired), ends-on, PT, balance, pending, Collect payment.
- Profile drawer: Timeline, Tasks, Details, Docs, Membership, NEXT STEP, pending items, linkable URLs.
- Follow-ups: add, log outcome, cancel, Closed by system, lost, re-open, assign.
- Convert to Client: Sell mode in the drawer (details, package, sale & start, key fob, summary).
- Settings: Display, Packages, Items & stock (items, accessory stock, key fobs, GST rates), Sales rules (incl. Prices include GST).
- Settings › Roles & permissions: grid (8 tenant roles × 24 actions), settings values, roles, trainer types, audit log (#95, #96, #102).
- **Lead flow update** (#92–#101), done in c2–c4: Premium PT, Convert = Membership / Premium PT, Book trial (limits, approval, Trial ended, paid trial adjust); c4 ownership: follow-up assigned to other staff ("Follow-up from <owner>", "Own" scope incl. assignee), owner-change dialog (single, bulk, client, re-open), move to another branch ("Transferred in" + pick person), inactivity release ("Releases tomorrow", Unassigned · Released) and "Take this lead".
- Client answers (#103, c5): start date (no future, back date this month with permission), discount % + ₹ cap, refund permission, Ex-client card / filter, trial adjust GST on net, Premium PT discount on the PT line only (reference ₹0 allowed, one sales rep), Q32, Q36.
- Lead lifecycle (c8, #104–#109): events, `leads.own` / `sales.rep`, cross-branch follow-up + Sell here with the owner-change setting, notification rules, Make them owner on the transfer pick. Spec: docs/lead-lifecycle.md (its "Later" table: round-robin + shifts, old owner sees released leads, lost → pool, SMS / WhatsApp channels, CEO pending-work counts).
- PT quote flow (c9, #110–#113): request (SE) → quote (CM / MXM, trainer, price, valid N days, optional PT trial) → SE bills it locked; Today "PT quote requests". Part 8 (#137): Settings › Follow-ups (types + outcomes lists), two-step Log outcome, 4 ways to end a follow-up, timeline rebuilt (Name ROLE, colours, role filter, legend), Deactivate = Hand over work, No-owner box, Follow-ups page, short role everywhere, badges max 3, seed stories. Part 7 (#136): PT trial card (one round word), Create quote groups + top line, client quotes billed in Buy PT, No sale job, Today "Quotes to bill" + "Ownership requests", Ask to own with approval, fill-once edit for leads.editLocked, final Premium PT packages.
- **Part 16 (#145–#147)**: GST rate history with effective-from, key fob GST 18%, fixed PT pay rules + PIN lock, cash drawer count + lock, client portal as built, Trials today View all, Finance on Collections.
- **GST 2.0 (#144, Part 15)**: slabs 0 / 5 / 18 / 40 %, GST rate on every package and item, Prices include GST (Yes / No), per-line GST on the bill and in Collections. Open: deposit GST with the CA.
- **Collections report (#142, Part 13)**: Reports › Collections with scope by grid row, filters, cards, Summary / Cash drawer (close day) / All entries, CSV. Later: Convert / Renew / refunds write ledger rows live.
- **Complimentary review (#141, Part 12)**: free accessory / free key fob in a sale → CM / RM acknowledge in Today; 12 more accessories seeded for the "+ Add item" picker.
- **PT work (#140, Part 11)**: assessment rounds with statuses, PT interest, MXM Today, trainer availability, Book PT trial with slots, trial day log, fitness form, No sale reasons, PT sessions with PIN, versioned PT session policy, trainer web app + client web app (mobile-first).
- Test runner: `bash tools/run-tests.sh`.

## Next
1. **Tasks**: my / team tasks, task modal (title, assigned to, due, priority, person), Open / Done / Cancelled.
2. **Follow-ups list**: all open follow-ups by date, owner, type; "View all" target for Due today.
3. **Renewals**: "Renew" action on Clients and the profile (drawer work mode), automatic renewal follow-ups, and a Today section "Expiring this week". Expired clients count in renewals for N days (Settings "Ex-client after", #103); Ex-clients are out. Requirement (#94, c4): the client Sell mode also offers the paid PT trial adjust on a NORMAL PT sale, only for a client with a paid membership (same running / buffer / permission rules); a lead without membership adjusts a PT trial only by buying Premium PT.
4. **Global search (real)**: search leads, clients, FF ID, key fob, mobile from the top bar with results grouped by type.

## Later
- **Trainer / client native apps** (#140): the web screens are mobile-first so the apps can follow; WhatsApp / SMS / email channels for PT notifications (policy switches exist, off).
- **Trainer pay report** from PT sessions (Done / No-show / Trainer miss × policy version).
- **Upgrade** (membership and PT, #44), opens in the drawer work mode (#64).
- **Transfer** (first Add-on, #45), drawer work mode.
- **Payment** module: converts on payment success, deposits, refunds, receipts.
- **Data migration** from the old system (people, memberships, FF IDs, fobs).
- **Meta sync**: live lead sync and round-robin assignment (Q10, parked).

## App polish round (trainer app + client portal, found in the Part 24 check, #168)
Not mockup-only; for the real apps:
- Sign-in is a mock name picker in both apps; the real one is mobile + one-time code.
- The bell in both apps shows a count but opens nothing: a notifications list is missing.
- Client portal has no profile / plans detail page and no payments; renew / upgrade say "at the front desk".
- Client portal does not show assessment results yet (later release, release-2 spec).
- Client Book: no "next day with a free slot" jump; the client changes the date by hand.
- Trainer Availability on a phone is a long list of 7 days; a compact week grid would be easier.
- Trainer app has no trainer payout / earnings view (estimate per Done session, upgrade spec).
- Push / WhatsApp reminders for sessions are not built (phone app integration).

