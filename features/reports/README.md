# Reports › Collections (#142)

Status: **Ready for review**

## 1. Screens
| Screen | What it is for |
|---|---|
| Reports › Collections (`collections.html`) | Money in / out for a date range: top cards, Summary, Cash drawer, All entries, Export CSV. |
| Close day modal | CM marks a branch day's cash as closed (optional note). |
| Profile drawer (shared) | Opened from a person's name in All entries. |

## 2. Flow
Sidebar **Reports › Collections** (shown only when the grid row "Collections report" is not None) → page.
Filters + cards on top → tabs Summary / Cash drawer / All entries. Cash drawer → **Close day** (CM of that branch) → modal → row shows "Day closed by <name> · time · note".
All entries → person name → profile drawer. **Export CSV** downloads the current filter.

Scope (grid row `reports.collections`, module Reports): CEO **All**, RM **Branch** (own region = their branches), CM **Branch**, SE **Own** (only what they collected). Other roles: None → no menu, "You can't see collections".

## 3. Fields
### Filters
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Date range | chips Today / Yesterday / This week / This month / Custom | Yes | — | Today | Week starts Monday. Custom shows From / To (no future); first open = last 7 days. |
| Branch | dropdown | No | — | All branches | Only the branches in scope; hidden when the scope has one branch. |
| Method | dropdown | No | — | All methods | Cash / UPI / Card / Bank transfer. |
| Collected by | dropdown | No | — | Anyone | Staff who appear in the scoped entries; hidden for Own scope. |
| Type | dropdown | No | — | All types | Sale payment, Due collection, Paid trial, Key fob deposit, Accessories, Refund out, Deposit forfeited. |
| Search | text | No | — | empty | Name, mobile, receipt / refund no. or reference (#143). Branch and Collected by dropdowns are searchable. |

### Top cards
| Card | Value | Notes |
|---|---|---|
| Money in | sum of + entries (excl. deposit kept) | "GST included ₹x.xx" under it: the sum of each line's own GST (#144: rate from the line's package / item; deposits and deposit refunds use the key fob deposit rate). |
| Money out (refunds) | sum of Refund out | Shown with "−". |
| Net | Money in − Money out | "+ ₹x deposits kept (no cash)" under it when any. |
| Cash / UPI / Card / Bank transfer | money in by method | Refunds are not subtracted here. |

### Ledger entry (`D.collections`, one row per receipt / refund)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| no | text | Yes | Yes | auto | Receipt `S31-000901`, refund `RF-S31-0011`, deposit kept `DK-S31-0013`. |
| at | date-time | Yes | — | now | |
| branchId | ref | Yes | — | — | |
| personId | ref | Yes | — | — | Name links to the profile. |
| type | enum | Yes | — | — | 7 types above. |
| method | enum | Yes (not for deposit kept) | — | — | Deposit kept = "No cash · kept from deposit". |
| ref | text | for non-cash | — | Cash = receipt no. | |
| amount | money | Yes | — | — | + in, − out. |
| gstRate | 0 / 5 / 18 / 40 | Yes | — | from the line | The line's own rate (#144). A refund carries the rate of the line it refunds. |
| gst | money | — | — | computed | amount × rate ÷ (100 + rate). Shown in All entries (amount + rate) and the CSV (GST rate, GST included). |
| byUserId | ref | Yes | — | me | Shown "Name ROLE". |
| note | text | No | — | — | Refund / kept reason. |

### Cash drawer day (`D.cashDays`)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| opening | money | Yes | — | previous closed day's counted, else branch float (₹2,000) | |
| cashIn / cashOut / expected | money | Yes | — | from the ledger | expected = opening + in − out |
| counted | money | Yes | — | — | Typed at Close day. |
| diff | money | — | — | counted − expected | |
| reason | text | when diff ≠ 0 | — | — | "A reason is needed when the count doesn't match." |
| branchId + date | key | Yes | Yes (per branch per day) | — | |
| byUserId, at | ref, date-time | Yes | — | me, now | CM of the branch only. |
| note | text | No | — | — | |

Colours (#143): Money in green, Money out red, Net blue (red when below 0); method cards neutral. Summary: Out in red, Net coloured.

Cash drawer (#146): per branch per day Opening · Cash in · Cash out · Expected · Counted · Difference · Day ("Open" + Close day, or "Closed · locked" by Name ROLE · time · reason · note). Grid rows reports.cashView (CEO All, RM / CM Branch) and reports.cashClose (CEO All, CM Branch). Days close in order. Finance: Collections All, no cash drawer by default.

### CSV columns
Date, Time, Receipt / refund no., Person, Type, Method, Reference, Amount (− for refunds), GST rate, GST included, Collected by, Role, Branch, Note.

## 4. States
- Empty: "No collections yet" (Export disabled). Period with nothing: "No collections in this period". Filters with nothing: "No entries match these filters" + Clear filters. Cash tab with no cash: "No cash in this period".
- Loading: skeleton cards + table. Error: red banner "Couldn't load collections." + Retry. No access: lock + "You can't see collections".
- Success: Close day toast; Export toast "Exported N entries · file.csv".
- `?debug` bar: Normal / Empty / Loading / Error.

## 5. Status
Ready for review. Screens only: new payments made in Convert / Renew in the mockup do not write ledger rows yet (the real app writes one per receipt / refund).

## Part 23 (#167): cash drawer closed by shift

| Screen | For |
|---|---|
| Close my shift (modal; Today › My shift or Collections header) | Cash payments in the shift, opening handed over, cash in / out, expected, counted, difference + reason. Grid row reports.shiftClose (SE, SM, CM). |
| Collections › Cash drawer | One row per branch per day: opening, in, out, expected, counted, difference, Day status (Checked · Shift open · n not counted (red) · All shifts closed + **Check day**), Shifts button. |
| Cash day page (`?tab=cash&day=b1|YYYY-MM-DD`) | Breadcrumb Collections › Cash drawer › Branch · date; every shift (time, opened / closed by, opening, in, out, expected, counted, difference + reason, status OK / Difference / Not counted / Open); day total; Check day; count a Not counted shift. |

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Cash counted | number ₹ | Yes | — | — | Difference = counted − expected |
| Reason | text | When difference ≠ 0 | — | — | Above the alert amount the RM is notified |
| Check day note | text | No | — | — | Day locks |

Removed: the old Close day button / modal (replaced by shifts + Check day). Kept: rollover of late cash, opening = last counted, Finance / RM / CM / CEO scopes. States: loading, empty, error, no access, view only (Finance), Not counted (red).
