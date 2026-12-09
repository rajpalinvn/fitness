Copy of the Claude Doc https://claude.ai/artifact/2wUJ9KQCzq9aRRmiQfqFJ7, as of 2026-12-09 (doc rev 39)

# Upgrade spec — membership, PT, Premium PT

2026-12-09 · rajpal

## The one rule

An upgrade turns the running package into the bigger one as if the client had bought the bigger one on day one. The client pays only the price difference; days and sessions already used stay counted.

```
To pay = New price − Old price
```

- Old price = what the old package was billed at (after its discount).
- Start date stays the same; end date = start date + the new package's length.
- Sessions: new total, used sessions carry over (left = new total − used).
- Any unpaid due on the old package is added to the new bill — no due is lost.
- A free (₹0) package gives nothing off: the client pays the full new price.
- Upgrade only to a package with a higher price; no downgrade.
- Allowed any time while the old package is running.

## The three cases

Upgrade works only within the same type; all three cases use the same rule. Prices below are examples.

| Case | Old (billed) | New | Client pays | After upgrade |
| --- | --- | --- | --- | --- |
| Membership → bigger membership | Monthly ₹2,999 | Quarterly ₹7,999 | ₹5,000 | Same start date, ends start + 3 months |
| PT → bigger PT | 12 sessions ₹12,000 (4 used) | 24 sessions ₹22,000 | ₹10,000 | 24 total, 4 used, 20 left |
| Premium PT → bigger Premium PT | 6 months ₹1,25,000 | 12 months ₹2,30,000 | ₹1,05,000 | Same start, ends start + 12 months; used sessions carry over |

**Partly paid example:** Monthly billed ₹2,999, paid ₹1,500 (due ₹1,499) → Quarterly ₹7,999: client pays ₹5,000 + ₹1,499 = ₹6,499.

- The old sale line gets status "Upgraded"; the package itself continues as the new one (no gap, no restart).
- PT: the trainer stays the same unless changed in the same step; booked sessions stay booked.

## Membership → Premium PT is not an upgrade

A membership client who wants Premium PT buys it as a normal new sale. Their running membership continues until it ends. The PT part of the Premium PT starts at once, and the membership included in the Premium PT becomes the "Next membership", starting the day after the old one ends. No money is adjusted and the SE's membership incentive stays as it is.

## Screen flow

Upgrade is a button on the running package's card in Profile › Plans, and opens a three-step screen like membership sell.

[Diagram in the doc: upgrade flow · 3 steps]

**Step 1 — Choose package:** only packages of the same type with a higher price. Each shows its price and the amount to pay.

**Step 2 — Price difference (read only):**

```
Old: Monthly membership (billed)   ₹2,999
New: Quarterly membership          ₹7,999
Difference                         ₹5,000
Old due carried over               ₹    0
To pay                             ₹5,000
Period: 1 Dec → 28 Feb (same start date)
```

**Step 3 — Pay:** the normal payment step (methods, split, partial → due, discount within limit). Save marks the old line Upgraded; the package continues as the new one from its original start date.

**Screens (sketch for reference — the real look comes from the mockup)**

[Sketch in the doc: upgrade screen · 3 steps]
[Sketch in the doc: related screens · Plans, timeline, trainer app]

## Expected entries

One upgrade writes one new bill for the difference and marks the old line Upgraded; nothing old is edited or deleted. Example: Monthly ₹2,999 (paid, started 1 Dec) → Quarterly ₹7,999 on 9 Dec.

| Where | Entry |
| --- | --- |
| Old sale line | Status "Upgraded" on 9 Dec; amounts unchanged |
| New bill | "Upgrade Monthly → Quarterly membership" ₹5,000 (GST 5% inside) + any old due as its own line · period 1 Dec → 28 Feb |
| GST | Worked on the ₹5,000 difference at the new package's rate (prices GST-inclusive) |
| Payment | ₹5,000 by the usual methods; partial payment allowed → Due on the new bill |
| Profile › Plans | One card: Quarterly membership, 1 Dec → 28 Feb, note "Upgraded from Monthly on 9 Dec" |
| Profile summary | Due = new bill's due; Lifetime grows by money actually received only |
| Timeline | "Upgraded Monthly → Quarterly by <seller> · difference ₹5,000 · paid ₹5,000" |
| Incentive | Only on money received (₹5,000), as for any sale |
| Collections / reports | One sale of ₹5,000, tagged "Upgrade" |
| Key fob / FF ID | Unchanged |
| PT sessions (PT upgrades) | Used sessions count in the new total; booked future sessions stay booked |

**Trainer session payout after a PT upgrade (for the payout spec)**

- Session value = value left ÷ sessions left, where value = package price without GST. Values become fixed only at the month-end payout run; sessions of the still-open month are re-valued when the package changes, so every session in it has the same value.
- Example: 12 sessions ₹12,000 (net ₹11,429) → ₹952 per session; 4 Done = ₹3,810. Upgrade in the same month to 24 sessions ₹22,000 (net ₹20,952) → all 24 sessions = ₹873 each, the 4 already Done included. If those 4 were in an earlier month that is already paid, they stay at ₹952 and the rest = (20,952 − 3,810) ÷ 20 = ₹857.
- The trainer sees an **estimate** on each Done session at the current slab (e.g. ₹952 × 50% = ₹476). The **final** amount is set at the month-end payout run, when the slab for that month is known (e.g. target met → 60%).

## Rules and limits

Upgrade uses the existing sell rights and screens; it adds one button and one calculation, no new permission row.

- **Who:** anyone who may sell that package type (same grid rows as Sell). PT and Premium PT quotes follow the existing MXM quote flow.
- **When:** any time while the old package is Active or Renewal due. Not on expired, frozen or cancelled packages.
- **What to:** same type with a higher price only. No downgrade, no sideways move.
- **Discount:** only on the amount to pay, within the seller's normal discount limit.
- **Difference: shown with old and new price** on screen and on the bill.
- **One step:** the old line is marked Upgraded and the package continues as the new one in the same save; if payment fails, nothing changes.
- **Branch:** done at the branch selling the new package; cross-branch rules as for any sale.
- **Undo:** no undo; a wrong upgrade is fixed with the normal cancel / refund flow (later).

## Open questions

- Old package sold at a discount: the difference uses its billed price (draft), so the discount is not given twice. Decided: yes.
- Corporate (company-paid) membership: no upgrade. Corporate (special) memberships can be sold at any price with no discount limit; who may sell them and whether they become a new package type is a separate discussion later.
- Key fob deposit and free items of the old package: stay with the client as they are, nothing refunded or charged again. Decided: yes.
- Should the credit line show on the client's bill / receipt, or only on the staff screen? (Draft: on both.)
