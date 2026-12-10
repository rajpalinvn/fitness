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
- Desktop (1280px+) and tablet (768–1024px) only. No mobile layouts.
- Tablet: sidebar collapses to icons; wide tables scroll inside their own box.
- Breakpoints (768, 1024) live ONLY in shared/tokens.css (`--bp-phone`,
  `--bp-tablet`). shell.js sets `.scr-tablet` / `.scr-phone` on `<html>`;
  CSS uses those classes and JS uses `App.screen()` / `App.mappWide("phone")`.
  Never write 768 / 1024 in a page, a component or a media query.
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

## Design principles
- List-first: the user stays on the list. Opening a record opens a side
  DRAWER; small actions open MODALS. Avoid full page changes.
- One profile for one person. Badge shows Lead or Client. Lead shows 4 tabs
  (Timeline, Tasks, Details, Docs); a Client adds Membership.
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
