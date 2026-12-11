# Badges and chips: when they show, when they hide

Rule (#172 / #173): **one fact in one place.** A value shows once in a screen area. Status is always colour + words.
Every count in the sidebar equals the number on the page it opens (tests: `tools/tests/part26d.html`, section D3).

## Sidebar counts

| Badge | Counts | Shows | Hides | Same number as |
|---|---|---|---|---|
| **Today** (red) | Open leads needing attention (follow-up overdue or not set) + clients with an overdue follow-up (one per client). Top-bar branch filter applies. | Count > 0 and the role has `leads.view` | 0, or `leads.view` = None | Today › "Overdue or not set" card |
| **Follow-ups** (amber) | Open follow-ups (leads AND clients) that are Overdue or due Today, with the page's default owner filter (Own scope = assigned to me; Branch / All = everyone I can see). | Count > 0 | 0 | Follow-ups page: Overdue card + Today card |
| **Tasks** (grey) | My tasks that are Open or Late: Onboarding, Intro session, Assessment, manual tasks. | Count > 0 | 0 | Tasks page › My tasks: Open card + Late card; Today › "My open tasks" |
| **What's new** | Release notes not seen by this person | Count > 0 | All seen | What's new panel |
| **Bell** (top bar) | Unread notifications | Count > 0 | All read | Notification list |

## Profile header and photo

| Badge / chip | Shows | Hides | Notes |
|---|---|---|---|
| **Photo status** (client) | Active (green) · Expired (red) · Ex-client (grey) | Never on a client | The client's overall state by the last package end |
| **Photo status** (lead) | The lead's stage: New · Contacted · Trial (blue) · Negotiation · Lost (red) | Never on a lead | The stage is NOT repeated as a tag |
| **Header status chip** | Same words as the photo badge ("Active", "Lead · Contacted") | While loading / error | The header is a different area (also on work modes, where the photo is not shown) |

## Profile tags (under the name)

| Tag | Shows | Hides |
|---|---|---|
| Client | Person is a client | Lead |
| Lead | Person is a lead | Client |
| PT | Client with running PT | No running PT |
| Membership / PT · renewal due (amber) | A package has ≤ 15 days left | More days left, or Expired / Ex-client (then the photo says it) |
| PT on hold (amber) | PT paused because the membership ended | Membership renewed |
| Trial · PT / Membership (blue) | A trial is running | Trial ended |
| Trial ended (amber) | Lead's last trial ended, not adjusted | Converted, or a new trial |
| Re-opened (blue) | Lead re-opened, not lost again | Lost again |
| Releases tomorrow / Owned by … (ownership) | Lead will be released for inactivity / ownership flags | Activity logged, or owner changed |
| Meta (blue) | Lead synced from Meta and no stronger flag | Another flag shows instead (only one extra lead flag) |
| Hot / Warm / Cold | Temperature, when no other lead flag shows | Another flag shows |
| View only · PT quote / Read only · <branch> | Viewer reaches the lead only through a PT quote / exact-mobile match | Normal access |

## Work list rows ("Work for this lead / client")

| Chip | Shows | Hides |
|---|---|---|
| Overdue (red) / Due today (amber) / Scheduled (green) | Next open follow-up by its date | No open follow-up |
| Not set (red) | Open lead with an owner and no follow-up | Follow-up set, lead lost, or no owner (the amber No-owner box says it) |
| Lost (red) | Lost lead | Re-opened |
| Active / Renew / Expired / Ex-client / PT on hold | Client membership line | Never for a client with a membership |
| Pending / Due (amber) | FF ID, key fob, free item or payment pending | Done |
| Onboarding n/m · To do / Late | Onboarding checklist not complete | All items done |
| Assessment · Due / In progress / Sent for review / Overdue | Open assessment | Closed |
| PT trial status | PT quote / trial work exists or can start | No PT work |

## Lists

| Chip | Where | Shows |
|---|---|---|
| Lead / Client | Follow-ups rows | Always (one list for both) |
| Overdue · n days / Today / date | Follow-ups, Leads | By due date |
| Open (blue) / Late (red) / Done (green) | Tasks | Task status (Late = past its due date, not done) |
| Onboarding / Intro session / Assessment / Task | Tasks | Task kind |
| No follow-up (red) | Follow-ups › Not set | Lead without an open follow-up |
| Sent for review | Assessments | In progress with steps 2-4 done |

## Removed as duplicates (#172 / #173)
- Lead stage tag next to the photo badge (the photo badge already says it).
- "Filter by role" chips in the timeline (one People dropdown instead).
- Tasks toast "Tasks page comes in Release 2" (the page exists now).
