# Open questions

Every question we have not decided yet. When one is decided, move it to
`docs/decisions.md` (with its number) and delete it here.

| # | Question | Context | Who decides | Mockup does now |
|---|---|---|---|---|
| Q35 | **Permission rows to merge** (release 2) | Spec: "rows always given together become one row" — the list comes from BUILD's PERMISSIONS.md review. | BUILD + CEO | Grouped into the 8 groups; no row merged or removed. |
| Q36 | **"First membership" for the onboarding checklist** | Spec: created when a person gets their first membership. A client who joined before release 2 has no checklist. | Product owner | Checklist for clients who joined on or after the go-live date (mock: 30 days ago). |
| Q37 | **Who sees Settings › Club › Onboarding / Assessment** | Spec says "CEO Settings". | CEO | Onboarding: CEO only. Assessment: CEO edits; MXM / CM / RM see it read-only. |
| Q38 | **Which General settings are "rare" (Advanced)** | Spec: rare settings go under Advanced (closed). | CEO | Advanced: paid trial adjust buffer, warn before release, Premium PT incentive, PT slot length, No sale after trial, PT trials per person; on Assessment: daily cap. |
| Q39 | **"Led to a PT sale" in the effort report** | How long after the assessment does a PT purchase still count? | CEO + PT head | Outcome Agreed to PT / PT renewal / PT trial, and the client's PT started no earlier than 30 days before the close. |
| Q40 | **Today for the trainer** | Spec: a late Intro session shows in the trainer's Today. Trainers work in the trainer app. | Product owner | Trainer app › Assessments tab lists intro sessions (late = red) and assigned assessments. |
| Q42 | **Upgrade: credit line on the client's bill / receipt** (upgrade spec) | Show "Old: <package> (billed) ₹x · New ₹y · Difference ₹z" on the client's receipt too, or only on the staff screen? Draft: both. | CEO + Accounts | Staff screen (step 2) and the Transactions row show old, new and difference; no printed receipt in the mockup. |
| Q43 | **Upgrade when the old package has a pending free item / is a trial** | Spec covers Active / Renewal due only. | Operations head | Trials and corporate memberships can't be upgraded (button hidden); free items stay as they are. |
| Q44 | **Not counted shift: who counts it later** (cash close) | Spec: an auto-closed shift shows red for the CM. | CEO | The CM / RM / CEO (Check day row) can enter a count + reason; then the day can be checked. |
| Q45 | **Shift close by roles other than SE** | Spec says the SE. Who else may close a shift when no SE is at the desk? | Operations head | Grid row "Close my shift": SE, SM, CM (editable). |

## Parked (later phase)

| # | Question | Context | Who decides | Mockup does now |
|---|---|---|---|---|
| Q2 | **Trainer change on PT upgrade** (#103: not by SE; MXM and above) | Upgrade keeps the original start and freezes past payouts (#44). If the client also switches trainer, who gets the remaining sessions and payout? | Operations head + PT head | Upgrade built (#165): the trainer stays the same; a change is done separately (PT clients › Change trainer). Payout rule: docs/upgrade-spec.md. |
| Q4 | **Key fob on transfer** | Transfer changes the home branch (#45). Fobs belong to a branch's stock (#13). Keep the old fob, swap it for a new-branch fob, and what happens to the deposit? | Operations head | Not built (Transfer later). |
| Q6 | **Fob on membership expiry / returning client** | When a membership ends, must the fob be returned (deposit refunded)? If the client renews or comes back later, do they keep the same fob and deposit? | Operations head | Fob stays Assigned after expiry. |
| Q10 | **Round-robin assignment (setting exists, Manual for now)** | Parked (notes v3 §5): the "New-lead assignment" setting is Manual (#96); round-robin comes later. Which branches, and skip people on leave? | Sales head | Manual assign by the roles the grid allows. |
| Q13 | **Online payment failure** | Offline payments convert on save (#79). When online payment (gateway) comes, what does staff see if it fails mid-way? | Payment module owner | Offline methods only. |
| Q18 | **Receipt numbering reset** | Does the per-branch receipt number restart each financial year (e.g. S31/26-27/000001)? | Accounts | Continuous per branch (S31-000124). |
| P1 | **Call + WhatsApp integration setup** | Click-to-call and WhatsApp sending from the app (today: mockup toasts + timeline entries). | Product owner | Not built. |
| P2 | **PT freeze while on hold** | PT end date keeps running while the membership is expired (c6, #83). A freeze (pause the PT end date) is a later-phase feature. | Product owner + PT head | No freeze. |
