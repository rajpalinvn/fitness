# Tasks (Release 2, Part 26d #173)

## 1. Screens
| Screen / part | File | Purpose |
|---|---|---|
| Tasks page | `features/tasks/index.html` + `tasks.js` | Staff work that is NOT a follow-up: Onboarding (master task), Intro session, Assessment, manual tasks. Views My tasks · Team (Team only with `tasks.view` Branch / All, grouped by role). Status cards Open · Late · Done. |
| Task model | `shared/release2.js` → `App.Tasks` | One list for the page, the sidebar badge, Today › My open tasks and the profile "+ Task". |
| New task modal | `App.Tasks.openNew({ personId })` | "+ Task" on the page and on the profile Tasks tab. |
| Task modal | `App.Tasks.view(workTaskId)` | Manual task details; Mark done with an optional comment. |

## 2. Flow
- Sidebar Tasks → page (My tasks, Open). Link to the Follow-ups page in the summary line.
- Row / Open: Assessment → assessment work mode over the Tasks page (Back to Tasks); Onboarding / Intro session → profile drawer on the Tasks tab; manual → task modal.
- Done (manual, assignee) → one click; the task modal also offers an optional comment.
- "+ Task" → New task modal → Save → toast "Task added · <title> · due <date>"; timeline line when a person is linked.

## 3. Field table
### New task
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Title | text (Full) | Yes | No | — | "Write a title." |
| Person | searchable select | No | — | Not linked (or the open profile) | Leads / clients you can see |
| Assigned to | select | Yes | — | me | Own scope: only yourself ("Your role adds tasks for yourself."); Branch: staff of my branches; All: everyone |
| Due | date (M) | Yes | — | tomorrow | From today on |
| Note | text area (Full) | No | — | — | |

### Task row
| Field | Type | Notes |
|---|---|---|
| Kind | chip | Onboarding / Intro session / Assessment / Task |
| Title + sub-line | text | Onboarding "n/m" + items left; Assessment step / due line; manual note |
| Person | link | Opens the profile; "—" when none |
| Assigned to | staff "Name (ROLE)" | Open assessment without trainer = branch MXM (else CM); onboarding = lead owner (SE); intro = its trainer (else MXM) |
| Due | date | Onboarding = earliest open item; Assessment = finish-by date |
| Status | chip | Open (blue) · Late (red, past due) · Done (green) |

### Comment when done (manual)
| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| Comment | text (Full) | No | No | — | Saved with the task and in the timeline |

## 4. States
- Loading: skeleton rows. Error: "Couldn't load tasks" + Retry.
- Empty: "No open tasks" / "Nothing late" / "Nothing done yet". No results: "No results for these filters" + Clear all.
- Success: toasts "Task added · …", "Task done · …".
- Sidebar Tasks badge = My tasks Open + Late (docs/badges.md).

## 5. Status
Ready for review.
