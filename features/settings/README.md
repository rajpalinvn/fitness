# Settings

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Settings page | `index.html` + `settings.js` | Sidebar → Settings. Display preferences (live) and Club setup. |
| Display | (in page) | Per-user preferences. Applied by `shared/shell.js` on every page (decision #35). |
| Club setup cards | (in page) | **Live:** Packages, Items & stock, Key fobs, GST rates, Sales rules, Payment methods, Roles & permissions (links). **Coming soon:** Lead sources, Follow-up types, Lost reasons, Lead stages. |
| Packages | `packages.html` + `packages.js` | See "Packages" below. |
| Items & stock | `items.html` + `items.js` (`?tab=items`, `stock`, `fobs`, `tax`) | See "Items & stock" below. |
| Shared admin helpers | `admin.js` | Form drawer, access banner, debug states. |

## 2. Flow
- Click a preset → applies immediately (all pages, this session) → toast. "Reset to default" restores all presets.
- "Preview a profile" opens Aarav's profile drawer to check the drawer width.
- How it works: `App.setPref(key, value)` stores the choice and sets `data-drawer`, `data-density`, `data-text`, `data-search` on `<html>`; `tokens.css` switches token values for each preset. Pages need no changes.
- Sidebar default: used when the page loads, unless the sidebar was toggled this session. Changing it applies right away on desktop.

## 3. Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Drawer width | slider 50–95 % (step 1) + quick buttons | Yes | — | 70% | #170: slider plus quick 60 / 70 / 80 / 92. EVERY drawer and work mode uses exactly this (docs/drawers.md). Tablet always 92%. |
| Density | preset | Yes | — | Comfortable | Compact / Comfortable / Spacious (switches the spacing tokens). |
| Text size | preset | Yes | — | Medium | Small / Medium / Large (switches the font-size tokens). |
| Search bar width | preset | Yes | — | Medium | Narrow 300px / Medium 440px / Wide 580px; expands +220px when open. |
| Sidebar default | preset | Yes | — | Expanded | Expanded / Collapsed (desktop). Tablet always starts collapsed. |

Storage: session storage key `mock.prefs` in the mockup; per-user settings in the real app.

## 4. States
- **Normal**: current preset highlighted (colour + "(default)" label on the default option).
- **Success**: toast after each change and after reset.
- **Empty / loading / error**: not applicable (local presets). Club setup sections show "Coming soon".

## 5. Status
Display: Ready for review. Packages, Items & stock: Ready for review. Other club setup: Draft (coming soon).

---

# Settings values (`values.html`, #120)

## 1. Screens
| Screen | File | Purpose |
|---|---|---|
| Settings values | `features/settings/values.html` + `values.js` | Opened from Settings › **General settings** card (shown only when the user can edit at least one value, #121; top-role values = `App.isTopRole()`). For anyone who can edit at least one value. Shows ALL values; edits only the user's own (badge "You can edit"); the rest read-only with "Changed by: …". |

## 2. Flow
Settings › General settings → page. Change a number / option → save bar "N unsaved changes" → Save (only my keys, audited "Settings values") or Discard. "Reset my values to defaults" → confirm modal listing only my values → reset (others untouched). Same store as the CEO's Roles & permissions › Settings values tab.

## 3. Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Each settings value | number / option chips | Yes | — | see docs/permissions.md | Editable only if `App.Perm.canEditSetting(d)`: the value's grid row (e.g. `trials.editLimits`, `settings.editInactivity`), or CEO for values with no row. Whole number in range; cross-field rules: per-branch trials ≤ per-person; warn days < release days. |
| Reset my values to defaults | button + confirm | — | — | — | Resets only the keys the user may edit. |

## 4. States
- Normal; no editable key: "You don't have access to settings values"; loading / error with `?debug`. Unsaved / Changed badges.

## 5. Status
Ready for review

# Branches & staff (`branches.html`, #124, #125)

## 1. Screens
| Screen | File | Purpose |
|---|---|---|
| Branches tab | `features/settings/branches.html` + `branches.js` | Branch list: Branch (state · PIN), Region, City, Club Manager, GSTIN. Region filter. CEO: + Branch / Edit; others: View (read-only). |
| Branch form (drawer) | same | Add / edit a branch. |
| Staff tab + Staff form (drawer) | same | Each staff member's role and branches. |
| Regions tab | same | `admin.regions` (CEO): add / rename / switch off regions. Others don't see the tab. |

**Access (grid, module Admin, #125):** `admin.viewBranches` / `admin.editBranches` / `admin.viewStaff` / `admin.editStaff` (scope: CEO All, RM + CM Branch, others None) and `admin.regions` (tick, CEO). Tabs show only with a View row; no row at all → "You don't have access to branches and staff" and the Settings card is hidden. "+ Branch" needs edit scope All. Region field on a branch: `admin.regions` only. Staff edit with Branch scope: only staff whose branches are all mine; branch picks limited to my branches; the top role is never offered.

## 2. Flow
Settings › Branches & staff card → page. "+ Branch" or row Edit → branch drawer → Save (toast, list updates). Staff tab → row Edit → staff drawer (Role; Branch dropdown OR branch checkboxes by role) → Save. Esc / outside click closes.

## 3. Field table: Branch
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Branch name | text | Yes | Yes (in the tenant, case-insensitive) | — | |
| Region | dropdown (`regions`) | Yes | — | — | Editable only with `admin.regions`. Switched-off regions are not offered (current one kept). Grouping / filter only, not a permission scope (#95). |
| City | text | Yes | — | — | |
| State | dropdown, fixed list | Yes | — | — | 36 states + UTs with their GST state code (`DUMMY.states`). |
| PIN code | text, 6 digits | Yes | — | — | `^[1-9][0-9]{5}$`. |
| GSTIN | text, 15 chars | No | — | — | Upper-cased. Format `99AAAAA9999A9Z9`; first 2 digits = the state's GST code (error names the code). Empty → "Not set yet". |
| Email | email | No | — | — | |
| Club Manager (list column) | derived | — | — | — | Users with role Club Manager at this branch; none → "Not set yet". |

## 3b. Field table: Staff branches
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Role | dropdown (fixed roles) | Yes | — | current | |
| Branch | ONE dropdown | Yes | — | — | Every role except the four below and the CEO: exactly one branch. |
| Branches | checkboxes | Yes (≥ 1) | — | — | Regional Manager, Finance, HR, Marketing only (`App.MULTI_BRANCH_ROLES`). |
| (CEO) | text "All branches" | — | — | all | Top role has every branch; no picker. |

## 3c. Field table: Region
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Region name | text | Yes | Yes (case-insensitive) | — | Add / Rename inline card. |
| Status | switch | — | — | Active | Switched off = not offered on the branch form. |
| Branches (list column) | derived | — | — | — | Count of branches in the region. |

## 4. States
Normal; no Admin row → no access; region filter with no match → "No branches in this region" + Clear filter; loading / empty / error with `?debug`; validation errors inline; non-CEO → "View only" banner.

## 5. Status
Ready for review

# Packages (decisions #20, #45–#47, #49–#52, #56)

## 1. Screens
| Screen / part | Purpose |
|---|---|
| Packages list | Tabs All / Membership / PT / Add-on with counts; filter by name, branch, status. |
| Package form drawer | Create, edit, view (managers) or "Copy as new". |

## 2. Flow
- Settings → **Packages** card. Breadcrumb "Settings / Packages" goes back.
- **+ Package** (grid row `settings.packages`: CEO) → empty form, category = current tab.
- Row click or **Edit** → form. Managers see **View** and a read-only form.
- **Copy as new** (row icon, or the link inside a sold package) → form prefilled, name "… (copy)", sold count 0; nothing is saved until Save.
- Save → drawer closes, toast (a future price says "new price ₹8,500 from <date>"), list updates.
- Esc, X, Cancel or outside click close the drawer without saving.

## 3. Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Category | Membership / PT / Premium PT / Add-on | Yes | No | current tab (Membership) | Locked after the first sale. Premium PT (#92) = membership + PT in one package, 2 lines at sale. |
| Add-on kind | select | Add-on only | No | Transfer | Add-on kinds fixed in code. **Sub-type removed for now (#123)** from the form, list, filters and tags (no use yet); PT single / couple = People 1 / 2. Saved data keeps any old value untouched. |
| Name | text | Yes | Yes | — | "A package with this name already exists." |
| Trial | Yes / No | Yes (Membership, PT) | No | No | Locked after the first sale. Not shown for Premium PT (no trial, #92) or Add-on. PT trial: "Requires an active membership" becomes editable, default OFF ("ON = clients only; OFF = leads and clients", #94). Trial = Yes hides Free items ("Trials give nothing extra", #93) and the result reads "Free trial · stays a Lead" / "Paid trial · stays a Lead · paid in full". |
| People | Single / Couple | PT | No | Single | Couple PT: both must be clients with an active membership (#43). Locked after the first sale. |
| Days | number ≥ 1 | Yes (not Add-on) | No | — | Locked after the first sale. |
| Sessions (Premium PT: "PT sessions"; Days = "Membership days") | number ≥ 1 | PT, Premium PT | No | — | Locked after the first sale. |
| Reference membership price | money, whole ₹ | Premium PT | No | — | > 0 and < price ("Must be less than the package price (₹30,000)."). Part of each price entry (#92, price rule #50): after the first sale it is not edited in place; changing it creates a new price entry from "effective from"; past sales keep theirs. Result box shows "At sale: Membership (included) ₹8,000 + PT ₹22,000". List shows "incl. membership ₹X · PT ₹Y". |
| Price incl. GST | money ≥ 0 | Yes | No | — | Hint "Includes GST ₹50 (5%) · base ₹1,000". 0 only for a trial or an Add-on. |
| GST rate | select 0 / 5 / 18 / 40 % | Yes | No | 5% | GST 2.0 slabs (#144). Services (membership, PT, paid trial, add-ons) default 5%. |
| Price effective from | date | Yes | No | today | A new price can't start in the past. Price history table (Current / Upcoming / Past; Premium PT also shows the reference price per entry). |
| Audience | New / Renewal / Both | Yes | No | Both (default, can change) | Renewal-only packages are not offered when converting a lead. |
| Branches | multi-select chips | Yes (≥ 1) | No | all branches | |
| Requires an active membership | checkbox | — | — | PT: on | #123: **Membership** hidden (saved off); **PT** checked + disabled (PT trial: editable, default OFF, #94); **Premium PT** not shown (membership included); **Add-on** editable. Tag "Needs membership" in the list. |
| Free items | rows: accessory + qty + rule | No | item once per package | — | Rule "Once per client" (default) / "Every sale" (default, can change). Not for Add-ons. |
| Active | checkbox | — | — | on | Inactive packages can't be sold. |
| Result | derived box | — | — | — | Free trial · stays a Lead (amber) / Paid trial · becomes a Client / Paid · becomes a Client (green) / "Not allowed · A price of 0 is only allowed for a trial." (red). |

## 4. States
- **Loading**: skeleton rows (`?debug` → Loading). **Error**: "Couldn't load this list" + Retry. **Empty**: "No packages yet" + Package button. **No results**: "No packages match these filters" + Clear filters.
- **View only** (grid row `settings.viewPackages`: SM / CM / RM by default): banner "View only"; no + Package, no Copy, read-only form.
- **No access** (other roles): "You don't have access to packages".
- **Locked** (sold): amber callout "Sold N times. … are locked" + Copy as new; locked fields disabled with "Locked: sold".
- **Validation**: "Enter a name.", "Enter the number of days (1 or more).", "Enter the number of sessions.", "Enter a price (0 or more).", "A price of 0 is only allowed for a trial.", "A new price can't start in the past.", "Choose at least one branch.", "Each free item can be added once."

### Dummy edge cases
| Package | Shows |
|---|---|
| Annual Membership | Sold 8 times (locked); free items T-shirt (once per client; out of stock at Sec 31 → Pending issue) + Gym towel (every sale). |
| Monthly Membership | Upcoming price ₹3,300 from 20 days ahead; 3-entry price history. |
| Student Monthly | Never sold → fully editable; New clients only; Sec 31 + Sec 65. |
| Summer Monthly 2025 | Inactive. |
| Couple PT 12 Sessions | PT · Couple · Needs membership. |
| Branch transfer | Add-on · Transfer · free. |
| Renewal Annual Offer | Renewals only (hidden in Convert). |

## 5. Status
Ready for review

---

# Items & stock (decisions #49, #53–#56)

## 1. Screens
| Tab | Purpose |
|---|---|
| Items | ONE list: accessories, free items and the key fob. Form drawer. |
| Accessory stock | Quantity per accessory per branch; Stock in; History. |
| Key fobs | Fob numbers per branch, status, client, deposit; Add fobs, History, Refund deposit. |
| GST rates | The 4 fixed GST 2.0 slabs, how many packages / items use each, and what each is the default for. Read-only (#144). |

## 2. Flow
- Settings cards open a tab directly (`items.html?tab=fobs`); tabs keep the URL in sync.
- Branch scope for stock and fobs = top-bar branch, limited to the branches the role manages; with several branches a Branch column shows.
- Items: **+ Item** / Edit (admin) or View → drawer. Stock: **Stock in** (header or row) → modal; **History** → modal. Key fobs: **Add fobs** → modal (one number / range, live preview); **History** → modal; **Refund deposit** (Returned fobs with deposit left) → modal; client name → profile drawer. Tax: **+ Tax category** / Edit → modal.

## 3. Field table

### Item
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Name | text | Yes | Yes | — | |
| Kind | read-only | — | — | Accessory | One Key fob item exists; new items are accessories. |
| Cost price | money ≥ 0 | Yes | No | — | |
| Selling price incl. GST (Key fob: Refundable deposit) | money > 0 | Yes | No | — | Admin only (others see "Admin only"). Warning "Selling below cost." |
| GST rate | select 0 / 5 / 18 / 40 % | Yes | No | Accessory 18% · Key fob 0% | #144. Key fob deposit 0% is a default only (to confirm with the CA); deposits and deposit refunds use it. |
| Active | checkbox | — | — | on | |
| Return / refund policy | reserved | — | — | Not set yet | Disabled, "Reserved · not used yet". |

### Stock in
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Item | select (active accessories) | Yes | — | row item | |
| Branch | select (your branches) | Yes | — | row branch | |
| Quantity received | whole number ≥ 1 | Yes | — | — | |
| Note | text | No | — | "Stock in" | Shown in History. |

### Add key fobs
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Branch | select (your branches) | Yes | — | first in scope | |
| Add | One number / A range | Yes | — | A range | |
| From / Fob number, To | text | Yes | Yes, company-wide | — | Same prefix, digits at the end, up to 500. Preview "9 fobs will be added · 2 already exist and will be skipped: …". |

### Refund deposit
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Refund | Full / Partial | Yes | — | Full | Full = what is left. |
| Amount | money | Partial | — | — | At most what is left. |
| Reason | text | Yes | — | — | Goes to the fob history. |

### GST rates (#144) — read-only
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Slab | fixed list | — | Yes | 0 / 5 / 18 / 40 % | Set by law; not editable. 40% is in the list but used by nothing by default. |
| Packages / Items | count | — | — | — | Which lines use the slab. |

### Prices include GST (Settings › Sales rules, company setting, #144)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Prices include GST | Yes / No | Yes | — | Yes | Yes: entered price = bill amount, GST = price × rate ÷ (100 + rate). No: entered price = taxable value, GST = price × rate ÷ 100 added on the bill. |

## 4. States
- **Loading / Error / Empty** via `?debug` on every tab. Empty: "No items yet", "No accessories yet", "No fobs at this branch", "No tax categories yet". No results (fobs filter): "No fobs match" + Clear filters.
- **No access**: Items for roles without `settings.viewItems`, Tax for roles without `settings.viewTax`; stock / fobs for roles without `settings.stock` (see docs/permissions.md). "None of your branches is selected" when the top-bar branch isn't one of yours.
- **Stock**: 0 → red "Out of stock" (colour + words).
- **Success**: toasts ("T-shirt: +10 at Sec 31 · now 10", "9 fobs added to Golf Course · 2 skipped", "Refunded ₹600 · KF-S65-0102").

### Dummy edge cases
| Data | Shows |
|---|---|
| T-shirt at Sec 31, Shaker bottle at Sec 65 | Out of stock. |
| Gym bag | Inactive item. |
| KF-S31-0009 | Lost, deposit forfeited (no refund). |
| KF-S65-0102 | Returned, ₹600 of ₹1,200 refunded ("Strap damaged"), ₹600 left to refund. |
| KF-S31-0012 | Assigned to Vivaan, deposit held. |
| Range KF-GC-0195 → KF-GC-0205 | 2 overlap existing (0201, 0202) → skipped. |

## 5. Status
Ready for review

---

# Settings → Sales rules (`sales.html`)
Decisions #77, #80, #96 (Default, can change). Access from the grid (docs/permissions.md): edit = `settings.packages` (CEO);
view = `settings.viewSalesRules` (SM / CM / RM); others "You don't have access to sales rules".

## 1. Screens
| Screen | File | Purpose |
|---|---|---|
| Discount limits tab | `sales.html?tab=limits` + `sales.js` | READ-ONLY view of the grid row `sales.discountMax` (one source) + link "Edit in Roles & permissions" for the CEO. Minimum first payment stays editable here. |
| Payment methods tab | `sales.html?tab=methods` | Methods offered in the Payment step. |

## 2. Flow
Settings → card "Sales rules · Discount limits" or "Payment methods" → tab. Limits save on change (toast).
Methods: **+ Payment method** opens an inline form (name, reference required); the switch enables / disables a method.

## 3. Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Minimum first payment on packages | number % | Yes | — | 30 | 0–100. At conversion: accessories + fob deposit in full + this % of the package after discount (#85). Not used for later installments. |
| Max discount (per role) | read-only (grid row `sales.discountMax`) | — | — | SE 10, SM 20, CM 30, RM 50, CEO 100 (Q31), Trainer / MXM / Finance / Marketing / HR 0 | Edited only in Roles & permissions (0–100, whole number). "Changed" badge when it differs from the default. Package only. |
| Payment method name | text | Yes | Yes (case-insensitive) | Cash, UPI, Bank transfer (NEFT / IMPS / Net banking), Card | "Enter a name." / "This method already exists." |
| Reference no. required | switch | — | — | On (Cash: off) | Payment step asks for a reference when on. |
| Active | switch | — | — | On (Cheque: off, dummy) | At least one method stays active. Online payment (gateway) later. |

## 4. States
Normal; view only; no access; `?debug` loading / empty / error (same bar as other Settings pages).

## 5. Status
Ready for review

---

# Settings → Roles & permissions (`roles.html`)
Decisions #95, #96, #102. Source of every row, default and rule: `docs/meeting/lead-client-notes-v3.md` §2a / §2; key list: `docs/permissions.md`.
Access: **CEO only** (grid row `settings.rolesPermissions`, locked). Everyone else sees "You don't have access".

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Permissions tab | `roles.html?tab=permissions` + `roles.js` | The grid: 45 actions grouped by module (Leads, Trials, Sales, Payments, Clients, Settings) × 10 tenant roles (CEO, RM, CM, SM, SE, MXM, TR, FIN, MKT, HR). |
| Settings values tab | `?tab=values` | 6 numbers / choices (free-trial limits, adjust buffer, inactivity days, warning days, new-lead assignment). |
| Roles tab | `?tab=roles` | Read-only: the 10 fixed tenant roles, short, key, reports to, single / multi branch (multi: CEO, RM, Finance, HR, Marketing), staff count. HR: nothing in the mockup yet (staff screens are real-app only). |
| Trainer types tab | `?tab=trainers` | Admin master list (GT, PT, GT-PT); add / edit in the shared form drawer. |
| Audit log tab | `?tab=audit` | Every saved change: who, when, tab, what, old → new; newest first; filter by tab. |
| Shared helpers | `shared/app.js` → `App.Perm`, `App.can(key)`, `App.setting(key)` | Defaults from `DUMMY.permissionDefs` / `settingDefs` + session-storage overrides (`mock.perms`, `mock.settings`, `mock.trainerTypes`, `mock.audit`), same pattern as Display prefs. |

## 2. Flow
- Settings → card **Roles & permissions** → Permissions tab.
- **Cell** = compact chip with the current value ("Branch", "✓ Yes", "20%", "—" for None / No). Click, Enter or Space opens a small popover
  (scope list, Yes / No, or a number input + OK); Esc or outside click closes it. Changed cells are highlighted; a sticky bar shows
  "N changes · Discard · Save". **Save** opens a confirm listing role · action · old → new, then a short "Saving…" state, toast, audit entries.
- **Locked cells** (lock icon + tooltip, cannot change): the whole CEO column ("CEO has every permission"); the row "Roles & permissions"
  for every role ("Only CEO can edit"); in `leads.view` the option None is disabled for CEO / RM / CM / SM / SE ("an owner can always
  see and log follow-ups on their own leads"). CEO max discount 100% is locked with the column (placeholder, Q31).
- **Validation**: at least one role besides CEO keeps `leads.assign` (inline error in the bar, Save disabled); discount = whole number 0–100.
- **Reset all to defaults** (confirm) clears the session overrides and logs each reverted cell.
- **Settings values**: each field shows "Default N · Changed by: <roles that have the grid row>" (values with no grid row: "CEO").
  Validation on input: whole numbers; per person 0–10; per branch 0–10 and ≤ per person; adjust buffer 0–30 days; inactivity 1–90 days;
  warning 0–89 and < inactivity days. Round-robin is shown disabled "Later" (Q10). Same save bar / confirm / audit as the grid.
- **Trainer types**: + Trainer type / Edit open the shared form drawer (name*, short code*, can take PT sessions, active). Name and short
  are unique. A type in use (a trainer has it) has no Delete, only Deactivate / Activate; an unused type can be deleted (confirm).
- **Audit log** records Permissions, Settings values and Trainer types changes. "Who" = the View-as demo user; session only.
- Every screen reads the grid through `App.can(key)` / `App.scopeAllows(key, person)` / `App.scopeBranches(key)` (no hard-coded role lists):
  | Screen / action | Grid row |
  |---|---|
  | Leads list, Today leads sections, sidebar badges | `leads.view`; a lost lead `leads.viewLost`; an unassigned lead `leads.viewUnassigned`. "Own" = owner (follow-up assignee part of #97 comes with the lead flow update). |
  | Today "Unassigned new leads" | `leads.assign` ≠ None AND `leads.viewUnassigned` ≠ None |
  | Clients list, Today "Clients with pending items" | `clients.view` |
  | Add FF ID / Assign fob / Issue item (profile + Today) | `clients.issueItems` |
  | Collect payment (profile, Today, Clients list) | `clients.collectPayment` |
  | Waive a pending free item | `clients.waive` |
  | Packages / Items / Tax / Sales rules: edit | `settings.packages` (Sales rules edit has no row of its own: mapping) |
  | Packages / Items / Tax / Sales rules / Trainer types / Lead sources / Lost reasons: view only | one row each: `settings.viewPackages`, `viewItems`, `viewTax`, `viewSalesRules`, `viewTrainerTypes`, `viewLeadSources`, `viewLostReasons` (#114) |
  | Accessory stock, key fobs (and their branches) | `settings.stock` (Branch = my branches, All = every branch) |
  | Max discount in Sell mode | `sales.discountMax` (one source; `App.discountLimit`) |
  | This page | `settings.rolesPermissions` |
  Not in the grid (lists of who can BE an owner / sales rep, not access): `OWNER_ROLES` (profile), `ASSIGNABLE_ROLES` (follow-ups), `REP_ROLES` (Sell mode).

## 3. Field table
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Permission cell (scope) | chip → popover: None / Own / Branch / All | Yes | — | docs/permissions.md | CEO locked All; `leads.view` floor Own for lead-owning roles. |
| Permission cell (tick) | chip → Yes / No | Yes | — | docs/permissions.md | CEO locked Yes; `settings.rolesPermissions` locked for all. |
| Max discount % | chip → number 0–100 | Yes | — | CEO 100, RM 50, CM 30, SM 20, SE 10, others 0 | "Enter a whole number between 0 and 100." |
| Search actions | text | No | — | empty | Filters rows by label or key. |
| Free trials per person | number 0–10 | Yes | — | 2 | Whole number. |
| Free trials per branch | number 0–10 | Yes | — | 1 | ≤ per person: "Per branch can't be more than per person (N)." |
| Paid trial adjust buffer | number 0–30 days | Yes | — | 7 | Changed by CEO. |
| Ex-client after | number 0–365 days | Yes | — | 30 | CEO only (#103). Days a client stays "Expired" after the last package ends (membership or PT), then "Ex-client". |
| Release inactive leads after | number 1–90 days | Yes | — | 7 | Changed by roles with `settings.editInactivity`. Used by the inactivity release (#100, c4): next follow-up overdue (or none open) for N days → Unassigned · Released; warning N − "Warn the owner before release" days before. |
| Warn the owner before release | number 0–89 days | Yes | — | 1 | < inactivity days: "Must be less than the inactivity days (N)." |
| New-lead assignment | Manual / Round-robin | Yes | — | Manual | Round-robin disabled "Later" (Q10). |
| Trainer type name | text | Yes | Yes (case-insensitive) | — | "Enter a name." / "This name already exists." |
| Trainer type short code | text ≤ 8 | Yes | Yes | — | Stored upper-case. |
| Can take PT sessions | switch | — | — | On | Type only changes the payout (#95). |
| Active | switch | — | — | On | In-use types can only be deactivated. |

## 4. States
- Normal; **no access** (every role but CEO); `?debug` → loading skeleton, error + Retry.
- Saving ("Saving…" in the bar) → saved toast "Saved · N changes"; validation errors inline (bar + field); no results for the action search;
  empty audit log "No changes yet"; empty trainer types.
- Tablet (900px): the grid scrolls inside its own box (sticky first column + header); the page has no sideways scroll.

### Dummy edge cases
| Case | Shows |
|---|---|
| CEO column | Every cell locked, All / Yes / 100%. |
| Finance (Nisha Bhatia, Sec 65) | Column of "—" (None), editable; appears in View as. |
| Marketing (Kavya Menon, Sec 31 + Sec 65) / HR (Farhan Ali, Sec 31 + Golf Course) | All None except Marketing: Lead sources view + edit (Branch); both multi-branch; both appear in View as. |
| Trainer types in use | PT (Deepak), GT-PT (Sanjay): no Delete. GT unused: Delete allowed. |
| Audit "who" | Anita Kapoor (CEO) when viewing as CEO. |

## 5. Status
Ready for review

### Grid changes (#103)
- `sales.discountMax` cell = "% · max ₹" (e.g. "20% · max ₹5,000", "10% · no cap"); the popup has two whole-number inputs (% 0–100, ₹ ≥ 0, 0 = no cap). Audit "10% · no cap → 15% · max ₹3,000". Sales rules › Discount limits shows the same text.
- New rows: `sales.backDate` "Back-date a sale start (current month only)" (Sales) and `payments.refund` "Refund / cancel a payment (no screen yet)" (new Payments group). CEO yes (locked), others No.
- Packages: Premium PT reference membership price 0 ≤ ref < price (₹0 = membership free).

### Notification rules + lifecycle settings (c8, #104–#108)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Notification rules (tab) | checkbox per event × role (RM, CM, SM; any role for "Duplicate payment reference") | No | — | CM only; Duplicate payment reference: CEO only | Events: Lead transferred in, Lead released (inactive), Cross-branch work on a lead, PT quote requested, Duplicate payment reference (#117; "—" where a role can't be ticked). CEO edits; saves at once, audited ("Notification rules"). Each role only for its own branch(es). Locked note: owner, old owner, approver are always notified. |
| When another branch's staff works on a lead, owner changes | On sale / On first follow-up / Never | Yes | — | On sale | CEO (Settings values). |
| New-lead assignment | Manual / Round-robin / Round-robin among on-shift staff | Yes | — | Manual | Round-robin options disabled ("Later"). |
- New grid rows: `leads.own`, `leads.crossBranchFollowUp` (Leads), `sales.rep`, `sales.sellCrossBranch` (Sales). See docs/permissions.md.

### PT quote settings + rows (c9, #110–#112)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| PT quote valid for | number 1–90 days | Yes | — | 7 | CEO. Quote valid till = created + N days; then Expired (daily job). |
| PT trials per person | number 0–20 | Yes | — | 0 (no limit) | CEO. PT trials only; membership trial limits unchanged. |
| Notification rule "PT quote requested" | checkbox per role | No | — | none | The asked person always gets it. |
- New grid rows: `sales.sellMembership`, `pt.quote` (scope), `sales.sellPTDirect`, `sales.sellFromQuote` (Sales group).

## Small alignments (#135)
- PT People 2 = **Buddy** (was "Couple"): chip "Single / Buddy", tag "Buddy".
- Trainer types: General Trainer (GT) has "Can take PT sessions" = **No**; PT trainer pickers skip GT trainers.
- Staff pickers everywhere: "Name (SE)" + branch line.

## Packages (#136)
Four final Premium PT packages: 3 Months · 36 Sessions (₹65,000, reference ₹8,500, 90 days), 6 Months · 72 (₹1,25,000, ₹15,000, 180), 9 Months · 108 (₹1,80,000, ₹20,000, 270), 12 Months · 144 (₹2,30,000, ₹25,000, 365). The older Premium PT packages are switched off (Inactive), not deleted.

## Part 8 (#137)
- **Follow-ups** card → `followups.html` (see features/followups/README.md): company-wide types and outcomes. Grid row `admin.followUps` (CEO).
- **Staff › Deactivate = Hand over work.** Status column (Active / Deactivated + date + reason). Deactivate opens a drawer: per branch One person / Split equally (active SEs ticked; the CM can be added), preview table (person · leads · hot · clients · follow-ups), reason (required), red "Hand over and deactivate". No work: plain Deactivate with a reason. Deactivated staff leave all pickers.
- **Staff list Role column (#138)**: short tag (SE, CM, RM …) with the full role name as a tooltip; the Name column shows the plain name.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Mode (per branch) | One person / Split equally | Yes | — | Split (One person when the branch has no active SE) | |
| Recipients | checkboxes (split) / staff picker (one) | Yes | — | active SEs of the branch | Round-robin in the listed order |
| Reason | text area | Yes | — | — | Saved on the user + audit log |

## PT sessions (#140 L) · `pt-sessions.html`
One policy for all branches, **versioned**: every save is a new version (who · when · what changed). A PT session stores only `policyV`.
CEO edits; other roles see "View only". Save bar: "Save as version N" / Discard. History table: Version · When · Who · What changed · Sessions booked.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Who can book | dropdown | Yes | — | Client and trainer | Client and trainer / Trainer only / Client only. The other side accepts. |
| Free cancel before | number (hours) | Yes | — | 4 | 0–72. Later = Late cancel (client) / Trainer miss (trainer). Seed v1 had 6. |
| Grace after start | number (minutes) | Yes | — | 15 | 0–120. No PIN by then = No-show. |
| No-show uses a session | Yes / No | Yes | — | Yes | |
| No-show pays the trainer | Yes / No | Yes | — | Yes | |
| Trainer miss pays the trainer | Yes / No | Yes | — | No | |
| "I was there" within | number (hours) | Yes | — | 24 | 1–168. MXM decides. |
| Reminder before start | number (hours) | Yes | — | 2 | 0–48. |
| Session PIN length | number (digits) | Yes | — | 4 | 4–6. |
| Channels | checkboxes | — | — | Popup on | WhatsApp / SMS / email: "Later", off and disabled. |

States: loading, error (Retry), view only, unsaved changes, saved toast. New settings values (#140): **PT slot length** (60 min), **No sale when no quote after the trial** (2 days); **Re-assess PT after** default 90 → 30 days.


## Part 21 (#163, Release 2): Settings regroup

Groups stay Selling · Club · System · You. **Find a setting** (top of the sub-nav) searches page names, every value, lists and page tabs (only pages the role can open); "No setting matches" when nothing.

| Page / option | Before | After |
|---|---|---|
| Selling › Packages, Items & stock (tabs Key fobs, GST rates), Sales rules (tab Payment methods) | yes | unchanged |
| Club › Branches & staff, PT sessions, Follow-ups | yes | unchanged |
| Club › **Assessment** (new) | — | Re-assessment every (45 days) · Finish window (7 days) · Advanced: Max new due per day (empty = no cap) · Outcomes list (8, fixed behaviour, rename / add / switch off) · Forms list (5: name, required, first time / every time, active; used = switch off only). CEO edits; MXM / CM / RM view only. |
| Club › **Onboarding** (new) | — | Checklist items: name · done by · days to do · ticks itself when (fixed list or Manual) · active; add item. CEO only. |
| System › General settings | 14 values in one list | same 14 values (none removed); common first, 6 rare under **Advanced** (closed); every value: default + help + **Reset to default**. "Re-assess PT after" reads "Offer a PT trial again after" (#160, key kept). |
| System › Roles & permissions | grid in 7 modules (3 Reports rows not listed), search, Reset all | grid in **8 groups** (all 60 rows), search, **Reset role to default** + Reset all; tabs unchanged |
| You › Display | yes | unchanged |

Fields (Assessment page): Re-assessment every | number 7–365 | yes | — | 45 | days · Finish window | number 1–30 | yes | — | 7 | days · Max new due per day | number 1–999 or empty | no | — | empty | Advanced. States: loading, error, view only, no access, saved toast, field error.

## Part 26b (#171): Document types + Onboarding rule
- **Settings › Club › Document types** (`doc-types.html`, CEO): the list staff pick from when uploading a document on a profile. It works like follow-up types: add, rename and switch off, but a type in use is never deleted. It is seeded with the existing five: ID proof, Waiver/consent form, Medical form, Photo, Other.
- **Medical form** is health data: only roles with Health forms (view) see those files. Everyone else sees "1 medical form is private health data".
- **Settings › Onboarding**: "Ticks itself when" has a new rule, "Document of type uploaded", with one or more document types (checkboxes). The default item "Documents / ID photo" ticks only when **both** an ID proof and a Photo are uploaded. The "N days" input and the word "days" sit on one line.

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Document type name | text | Yes | Yes (case-insensitive) | — | Rename in place; Audit log |
| Health data | checkbox | No | — | No | Private: Health forms (view) only |
| Active | toggle | — | — | Active | Off = not offered on upload; old files keep their type |
| Onboarding · document types | checkboxes | Yes for "Document of type uploaded" | — | ID proof + Photo | All chosen types must be uploaded |

States: no access ("only the CEO"), view-only callout for others, loading skeleton, error card.
Status: Ready for review.



## Part 26g (#177): Settings home Menu / Cards
| Part | What it is for |
|---|---|
| Menu view (default on desktop) | Left menu (Selling · Club · System · You) + Display + Club setup cards, as before. |
| Cards view | No left menu; one card per page grouped Selling / Club / System / You (+ Coming soon); Display inside "You". Always used below 1024 px. |
| Display (new design) | Description + Preview a profile / Reset next to it; section cards Drawers · Text and spacing · Top bar and sidebar · Settings view. |

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Settings view (You › Display) | buttons Menu / Cards | — | — | Menu | Per user (session in the mockup). Below 1024 px always Cards. Inner settings pages always keep the left menu. |

States: Cards show only pages the role can open; Coming soon cards are not links. Status: Ready for review.
