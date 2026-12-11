# Mockup agent rules

## Role
- You ONLY build clickable HTML/CSS mockups with dummy data. No backend, no API,
  no frameworks, no build tools, no npm.
- Another team builds the real app (.NET Core API + React/TypeScript) from
  these mockups. Your README field tables are their spec.
- Stay inside this folder. Never read, copy or reference any other codebase.
- docs/ is the source of truth. If a request conflicts with docs/, ask first.

## Read first
- docs/lead-lifecycle.md: stages, ownership, events, cross-branch work, notification rules, "Later" table.

## Tech
- Plain HTML + CSS + small vanilla JS only (drawers, modals, tabs, filters,
  switchers, rendering dummy data). No external libraries or CDNs.
- Every page links shared/tokens.css, shared/styles.css, shared/data.js,
  shared/app.js, shared/shell.js (in that order). No inline colors or fonts;
  tokens only, so the theme can later be changed live from settings.
- The app shell (sidebar + top bar) comes ONLY from shared/shell.js: a page
  wraps its content in <div class="app" data-shell="<key>" data-root="../../">
  <main class="main">…</main></div>. Never hand-build a sidebar or top bar.
- Icons: inline SVG via App.icon("name") or <span data-icon="name">. No emoji.
- Pages that open a profile or follow-ups also load shared/followup.js and
  shared/profile.js (after shell.js). Use App.openProfile(id), App.Followup.*
  and App.Lead.* — never build a second drawer or follow-up form.
- Dropdowns: use App.enhanceSelect(select) for styled dropdowns, not raw
  browser selects.
- Bigger flows on a person (Convert, Renewal, Upgrade, Transfer) open in the
  profile drawer with App.DrawerMode (wide work mode), never as a modal over
  the drawer.
- Open questions go to docs/open-questions.md; when decided, move them to
  docs/decisions.md. Plan screens against docs/roadmap.md.
- Every page opens by double-click in a browser (relative paths only).

## Screen sizes
- Desktop (1024px+) and tablet (700–1023px) only. No mobile layouts. Phone
  (< 700px) is not designed for staff pages. Galaxy Tab S7 (1138×712 landscape
  = desktop, 712×1138 portrait = tablet) is a review device.
- Tablet: sidebar collapses to icons; wide tables scroll inside their own box.
- Breakpoints live ONLY in shared/tokens.css (`--bp-phone` 700, `--bp-tablet`
  1024, plus `--bp-desktop`, `--bp-compact`, `--bp-small`, `--bp-tiny`).
  shell.js sets `.scr-tablet` / `.scr-phone` / `.scr-wide` and `.lt-<name>` on
  `<html>`; CSS uses those classes and JS uses `App.screen()` / `App.bp()` /
  `App.mappWide("phone")`. No number in any @media width query anywhere:
  changing one token changes the whole mockup (the token check FAILs otherwise).
- 390px is a review screenshot size only (no phone layouts for staff pages).

## Design rules (#170, every part follows them)
1. Theme tokens only. Colours, fonts, text sizes, spacing, radius, shadows,
   input widths and breakpoints come from shared/tokens.css (CSS variables).
   Nothing hard-coded in pages, components or JS strings. Primary = theme
   blue for the current step and the main button. Green only for a small
   "done" tick or a success chip. Never black blocks.
2. Automatic check: `bash tools/run-tests.sh` runs tools/check-tokens.py and
   FAILs on a raw colour (#hex, rgb()/hsl(), named colours like black/green),
   a fixed font-size or font, or a 768/1024 breakpoint outside tokens.css.
3. Grid: card and box groups use `.grid-auto` (4 / 3 / 2 / 1 columns by
   screen width, `--grid-cols`) for settings cards, dashboard boxes, etc.
4. Forms: content max width `--form-max` (~760px, class `.form-w`). Only three
   input sizes: Small `.in-sm` (~140px: numbers, PIN, units), Medium `.in-md`
   (~320px: name, phone, select), Full `.in-full` (= form width: notes).
   Buttons sit next to their field / row, not at the far screen edge. Help
   text lines max ~80 characters (`--help-max`, class `.help`).
5. After every screen: look at screenshots at 1280 and 390 and fill a short
   checklist in the reply: colours from theme, alignment, widths, nothing cut
   off, no overlap. Tests passing is not enough.
6. Drawers: every drawer and work mode uses exactly the Drawer width setting
   (50–95 %, tablet 92 %). List of drawers: docs/drawers.md.
7. Back rule: Back returns to where the user came from; a drawer never
   changes the page underneath (a work mode opened from a list closes back to
   that list; opened from the profile, back to the profile).
   The back / closing button says where it goes: "Back to Assessments"
   (the page name) or "Back to profile" (#171, Q49).

## Professional touch (#171, every part follows them)
1. No empty half-screen: a drawer / page wider than its form uses 2 columns,
   main (max 760) + a context panel on the right (`App.workLayout`,
   `App.clientCard`: photo, plan, status, previous record, helpful info).
   Below 1024px the panel moves under the form.
2. Every finished action ends on the shared success card
   (`DrawerMode.success` / `App.successCard`): large tick in theme colour,
   bold headline with the key result ("Renewed till 21 Jan 2027"), key values
   bold (amount, dates, receipt no.), 1–2 next-step buttons. Never tiny
   centred text on an empty screen.
3. Tables never cut a column or a button. Vertical scroll of long tables is
   normal. On tablet hide low-priority columns (`.col-low`) or scroll sideways
   inside the table box with the first column sticky (`.table-a3` also keeps
   the actions column visible). Nothing half-hidden with no way to reach it.
4. Loading never shows a blank white page: sidebar + header stay (placeholders
   until the shell is built), content shows skeleton rows / cards.

## Work-mode drawers and modals (#171)
a. Body: light neutral background (`--color-drawer-bg`); content in section
   cards (light border, rounded corners, inner padding, equal gaps). Nothing
   directly on the blank drawer. Modals: the form sits in one card.
b. Header: "← Back to …" + small client avatar + client name + task title on
   one line; a stepper sits right under it.
c. Footer buttons inside the content column (not the far corners). Primary =
   theme blue, secondary = light. Sticky on long forms.
d. End screen = the shared success card (rule 2 above).
e. Colour meaning from theme only: error / overdue red, success green,
   warning amber, info blue.
f. Typography: one font, 3–4 sizes. Headings larger + bold, labels small +
   muted grey, numbers (₹, dates, counts) bold. Bold key words, not whole
   sentences.

## Shared parts (#172, every part follows them)
1. Header: the profile and every work mode use ONE header: "← Back to <where I came from>" · icon + bold
   title (+ "1 of 14") · avatar + name + status chip · square previous / next icon buttons (tooltip
   "Previous client" / "Next client", keys J / K). No ✕; Esc = Back.
2. Tooltip: only the shared tooltip (`data-tip`, `data-tip-title`, `data-tip-list`, `data-tip-link`;
   `App.tipAttrs({...})`). Never a browser `title=""` (old ones are moved automatically).
3. Dropdowns: only `App.enhanceSelect`; the open list is at least as wide as its input, aligned to it,
   never cut off at a drawer / modal / screen edge (fixed layer placed by shell.js).
4. Inputs: three sizes only (S `.in-sm`, M `.in-md`, Full `.in-full`); no class = size by kind (text /
   select / date = M, number = S, text area = Full). One height `--control-h`; label above, small, muted.
5. Context panel: sticky, scrolls inside itself; each card shows 3-4 lines, the rest behind "Show more";
   long items = short summary + "View all" (opens the profile on the right tab). Under the form below 1280.
6. One fact in one place: a value shows once per screen area (e.g. a lead's stage on the photo badge,
   not also as a tag). Badge / chip rules: docs/badges.md.
7. Consistency: 4 text sizes only (page title, section title, label, body); one icon set at 16 / 20 px
   with an icon next to every page / section title; one card style (border, radius, padding); section
   gaps 16 / 24 px only (`--space-4` / `--space-6`).
8. View as (demo): Role -> Branch -> Person from data.js; every page uses that person's data and scope;
   sessionStorage only.
9. Never two pages / views for one job (#178). One entry: e.g. an assessment is always worked in the client
   profile's Assessment tab, from every page.
10. Page title only once (#178): in the top bar with its icon. No breadcrumb + big title on top-level list
    pages; a breadcrumb only on nested pages (Settings › Display, a trainer's availability). Page help lines
    go into the (i) next to the top-bar title (`App.setPageHelp`).

## Design principles
- List-first: the user stays on the list. Opening a record opens a side
  DRAWER; small actions open MODALS. Avoid full page changes.
- One profile for one person and ONE layout for lead, client and view-only (#172). Lead shows 4 tabs
  (Timeline, Tasks, Details, Docs); a Client adds Plans, Transactions, Items.
- Every profile shows a NEXT STEP box at the top: green = follow-up scheduled,
  amber = due today, red = overdue or no follow-up set. Client: days left on
  membership.
- Timeline is human language ("Priya called · Interested · next call Fri"),
  never technical logs.
- Status always = color + plain words, never color alone.
- Empty values show "—" or "Not set yet". Never "Jan 0001", "null",
  "[object Object]".
- Row actions: max 3 visible; the rest live inside the profile.
- Simple, calm, easy to train. If in doubt, fewer fields and fewer clicks.

## Dummy data
- Use ONLY shared/data.js so names and numbers match on every screen.
- Indian names, fake mobiles in +91 format (e.g. +91 90000 01234), fake
  emails at example.com. 3 branches, one tenant, 8 tenant roles + platform SuperAdmin
  (see docs/app-brief.md).
- Include edge cases: overdue lead, lead with no follow-up, lost lead,
  re-opened lead, free trial lead, paid trial client, paid member, duplicate
  mobile attempt, lead synced from Meta.

## Each feature README.md must contain
1. Screens in this feature and what each is for
2. Flow: which screen/drawer/modal opens from where
3. Field table: Field | Type | Required | Unique | Default | Notes
4. States: empty, loading, error, success
5. Status: Draft / Ready for review / Final

## Workflow
- One screen at a time. Before building, reply with a short plan
  (what, which fields, which states) and wait for "yes".
- After building: update the feature README and index.html, then report
  what you made and what you assumed.
- Never invent business rules. If docs/ does not answer it, ask.

## Self-check (after every screen)
- Open the page with and without ?debug; nothing debug-only shows
  without it.
- No inline colors/fonts and no emoji as icons; tokens + SVG icons only.
- No "null", "undefined", "Jan 0001", "[object Object]" anywhere.
- All states work: normal, empty, no results, loading, error.
- Checked at 1280px and 900px wide.
- Max 3 row actions; drawer/modals close with Esc and outside click.
- README and index.html updated.
- Report this checklist with pass/fail in your reply.
- Run tests only via tools/run-tests.sh (single command: `bash tools/run-tests.sh`).
  Test pages live in tools/tests/; results and screenshots go to tools/out/.
