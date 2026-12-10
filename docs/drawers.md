# Drawers in the mockup (#170)

Every drawer below uses **exactly** the setting You › Display › Drawer width
(slider 50–95 %, step 1, quick buttons 60 / 70 / 80 / 92; default 70 %).
Tablet (screen ≤ `--bp-tablet`) always uses 92 %. There is no "one size wider" and no
"at least 80 %" rule any more (both removed in Part 26, Q48).

Small actions open **modals**, not drawers (Collect payment, Close my shift, Log outcome,
Add follow-up, Create quote, Reschedule …). The setting does not apply to modals.

## Back rule

- **Back goes to where the user came from.** A drawer never changes the page underneath.
- If a work mode is opened from a page (a list row button, Today, a card), Back, Esc and "Done" close the drawer. The user is back on the same page, with the same list, filters and scroll.
- If a work mode is opened from inside the profile, Back returns to the profile.
- The page URL changes only when a profile is opened on purpose (`#client-…` link). A work mode opened from a page leaves the URL alone.

## The drawers

| # | Drawer | Code | Opens from | Back / close returns to |
|---|--------|------|-----------|--------------------------|
| 1 | Profile (lead or client) | `App.openProfile(id)` · `#profileDrawer` | Any list row (Leads, Clients, PT clients, Assessments, Follow-ups, Today, Collections), search results, a `#lead-…` / `#client-…` link, Settings › Display "Preview" | The page underneath (unchanged) |
| 2 | Convert to client (work mode) | `App.DrawerMode` key `convert` | Profile › Convert; follow-up outcome "Joined"; trial "Convert" | Profile, or the page if opened from it |
| 3 | Renew / Renew in advance (work mode) | key `convert` (renew) | Profile › Renew; Clients and PT clients row "Renew"; Today renewal row; work list | Profile, or the page |
| 4 | Buy PT (work mode) | key `convert` (buy PT) | Profile › Buy PT; quote "Bill it" | Profile, or the page |
| 5 | Upgrade (work mode) | key `upgrade` · `#upMode` | Profile › Membership › Upgrade | Profile, or the page |
| 6 | Book trial (work mode) | key `trial` · `#trialMode` | Profile › Book trial | Profile, or the page |
| 7 | Book PT trial (work mode) | key `pttrial` · `#ptTrialMode` | Profile › Book PT trial; Today; assessment outcome "Book PT trial" | Profile, or the page |
| 8 | Assessment (work mode) | key `assessment` · `#asMode` | Assessments list "Start / Continue"; profile work list; Today | Assessments list when opened there; profile when opened from the profile |
| 9 | New lead (quick lead) | `#quickLeadDrawer` | Top bar "+ New lead", Leads "Add lead" | The page underneath |
| 10 | Package form | `#pkgDrawer` | Settings › Packages "Add / Edit" | Packages list |
| 11 | Item form | `#itemDrawer` | Settings › Items & stock "Add / Edit" | Items list |
| 12 | Follow-up type / outcome form | `#fuDrawer` | Settings › Follow-ups "Add / Edit" | Follow-ups settings list |
| 13 | Trainer type form | `#ttDrawer` | Settings › Roles & permissions › Trainer types | Trainer types list |
| 14 | Branch form | `#branchDrawer` | Settings › Branches & staff "Add / Edit branch" | Branches list |
| 15 | Staff member form | `#staffDrawer` | Settings › Branches & staff › Staff row | Staff list |
| 16 | Handover (staff leaving / moving) | `#handoverDrawer` | Staff form › "Hand over work" | Staff list |

Trainer and client web apps (mobile-first) use modals and full screens, not drawers.
