# PT clients (#152)

Status: **Ready for review**

## 1. Screens
- **PT clients** (CRM menu): active clients with their PT state, for MXM / CM / RM / CEO (grid row `ptclients.view`,
  defaults MXM / CM / RM Branch, CEO All). Trainers see only their own clients in the trainer app.

## 2. Flow
- Card click = filter (click again = clear). Row click → profile drawer (Membership tab).
- Actions (max 3): **Book PT trial** (No PT trial yet / PT trial again due → PT trial work mode), **Create quote** (shared quote form),
  **Ask a session** (MXM backup booking modal), **Change trainer** (modal).
- Branch comes only from the top-bar switcher.

## 3. Fields
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| PT status (card) | one of 8 | — | — | none (all) | No PT trial yet · Trial running · Quote sent · Starting soon (bought, not started) · PT active · Low sessions / renewal due (≤ 2 sessions left or PT ends ≤ 15 days) · On hold (membership expired) · PT trial again due |
| Trainer filter | staff picker | no | — | All trainers | trainers who have PT clients |
| Low sessions | checkbox | no | — | off | 2 or fewer sessions left |
| Search | text | no | — | — | name, mobile, client no |
| Sessions used / unlocked / left | derived | — | — | — | bar = used ÷ total |
| Change trainer · New trainer | staff picker | yes | — | — | PT trainers of the client's branch, not the current one |
| Change trainer · Reason | text | yes | — | — | goes to the timeline |

Rule (assumption): after a trainer change, already booked sessions stay with the old trainer; new sessions go to the new trainer.

## 4. States
Normal, empty ("No PT work here"), no results (Clear filters), loading (skeleton rows), error (banner + Retry), no access (role row).

## Part 21 (#162): PT clients rule
Only people with PT involvement: Trial running · Trial done · Quote sent · Starting soon · PT active · Low sessions / renewal due · On hold · PT ended (last 60 days). "Never had PT" clients are on Assessments and Clients › More filters › No PT. SE (grid row ptclients.view = Own) sees own clients with Bill quote / Renew only; Book PT trial, Create quote, Change trainer, Ask a session stay MXM / CM. No PT trial for a person with a running PT (#160).
