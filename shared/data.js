/* ONE shared dummy data set for every screen. All names/numbers are fake.
   Dates are relative to the day the page is opened, so "overdue" stays overdue. */
// #143: collect page errors + console.error so tools/tests/console.html can fail on any of them (no UI, no effect on screens).
(function () {
  var E = window.__mockErrors = [];
  window.addEventListener("error", function (e) { E.push((e.message || "error") + (e.error && e.error.stack ? " | " + String(e.error.stack).split(String.fromCharCode(10)).slice(0, 3).join(" ") : "")); });
  window.addEventListener("unhandledrejection", function (e) { E.push("Unhandled: " + (e.reason && e.reason.message || e.reason)); });
  var ce = console.error; console.error = function () { E.push("console.error: " + Array.prototype.join.call(arguments, " ")); return ce.apply(console, arguments); };
})();
(function () {
  function day(offset, hh, mm) {
    var d = new Date(); d.setDate(d.getDate() + offset);
    d.setHours(hh == null ? 11 : hh, mm || 0, 0, 0);
    return d.toISOString();
  }
  // Calendar date "YYYY-MM-DD" (local) for follow-up dueDate (+ optional dueTime "HH:MM").
  function dd(offset) {
    var d = new Date(); d.setDate(d.getDate() + offset);
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  // Multi-tenant (decision #102): one tenant = one gym business with its branches. The mockup shows ONE tenant.
  // Every tenant-owned record (branches, users, people, packages) carries tenantId.
  var tenants = [{ id: "t1", name: "Innovana Fitness Labs", createdByUserId: "u1" }];

  // Regions (#124): set by the CEO; a grouping / filter of branches (not a permission scope, #95).
  var regions = [
    { id: "r1", name: "Gurugram Central", tenantId: "t1", active: true },
    { id: "r2", name: "Gurugram South",   tenantId: "t1", active: true }
  ];
  // Indian states + union territories with their GST state code (fixed list, #124). GSTIN starts with this code.
  var states = [
    ["01", "Jammu and Kashmir"], ["02", "Himachal Pradesh"], ["03", "Punjab"], ["04", "Chandigarh"], ["05", "Uttarakhand"], ["06", "Haryana"],
    ["07", "Delhi"], ["08", "Rajasthan"], ["09", "Uttar Pradesh"], ["10", "Bihar"], ["11", "Sikkim"], ["12", "Arunachal Pradesh"],
    ["13", "Nagaland"], ["14", "Manipur"], ["15", "Mizoram"], ["16", "Tripura"], ["17", "Meghalaya"], ["18", "Assam"],
    ["19", "West Bengal"], ["20", "Jharkhand"], ["21", "Odisha"], ["22", "Chhattisgarh"], ["23", "Madhya Pradesh"], ["24", "Gujarat"],
    ["26", "Dadra and Nagar Haveli and Daman and Diu"], ["27", "Maharashtra"], ["29", "Karnataka"], ["30", "Goa"], ["31", "Lakshadweep"],
    ["32", "Kerala"], ["33", "Tamil Nadu"], ["34", "Puducherry"], ["35", "Andaman and Nicobar Islands"], ["36", "Telangana"],
    ["37", "Andhra Pradesh"], ["38", "Ladakh"]
  ].map(function (s) { return { code: s[0], name: s[1] }; });

  var branches = [
    { id: "b1", name: "Sec 31", tenantId: "t1", regionId: "r1", city: "Gurugram", stateCode: "06", pin: "122001", gstin: "06AAAAA0000A1Z5", email: "sec31@example.com" },
    { id: "b2", name: "Sec 65", tenantId: "t1", regionId: "r2", city: "Gurugram", stateCode: "06", pin: "122102", gstin: null, email: "sec65@example.com" },
    { id: "b3", name: "Golf Course", tenantId: "t1", regionId: "r2", city: "Gurugram", stateCode: "06", pin: "122011", gstin: "06AAAAA0000A2Z4", email: null }
  ];

  // Build + What's new (#124): sidebar bottom shows "What's new" (unseen count) and a grey version line.
  // #155: version + build date in the sidebar footer; bug reports (SuperAdmin list).
  var build = { version: "0.18.0", date: "2026-12-08", commit: "abc1234" };
  var bugReports = [
    { id: "BUG-1002", text: "Collections CSV opened a blank tab on my phone.", page: "Reports › Collections", url: "features/reports/collections.html", userId: "u12", role: "Finance", at: day(-1, 17, 40), version: "0.17.2", screenshot: null, status: "Open" },
    { id: "BUG-1001", text: "Branch switcher showed the old branch after I came back to Today.", page: "Today", url: "features/today/index.html", userId: "u4", role: "Club Manager", at: day(-6, 11, 5), version: "0.16.0", screenshot: "switcher.png", status: "Done", doneAt: day(-4, 10, 0), doneBy: "u1" }
  ];
  var releaseNotes = [
    { id: "rn3", date: "2026-11-20", title: "Branches & staff", text: "Branch form with region, city, state, PIN and GSTIN. Branch switcher grouped by region." },
    { id: "rn2", date: "2026-11-19", title: "Releasing soon", text: "Today shows leads that will be released to Unassigned soon." },
    { id: "rn1", date: "2026-11-18", title: "Settings values", text: "Anyone who can change a settings value now has a General settings page." }
  ];

  // Roles are FIXED (decisions #95, #102; notes v3 §2a): seeded, locked rows. Code uses `key`, never a row id.
  // `name` is the label used everywhere on screen (and in users[].role); `short` is the grid column header.
  // 10 TENANT roles (Marketing + HR added, #114); CEO is the top role inside a tenant. SuperAdmin is a PLATFORM role (platformRoles below):
  // it creates tenants and their first CEO account, has no tenant, does no gym work, and is not in the grid or "View as".
  var platformRoles = [
    { key: "SUPER_ADMIN", name: "SuperAdmin", short: "SA", reportsTo: null, multiBranch: true, platform: true }
  ];
  var roles = [
    { key: "CEO",              name: "CEO",              short: "CEO", reportsTo: null,               multiBranch: true  },
    { key: "REGIONAL_MANAGER", name: "Regional Manager", short: "RM",  reportsTo: "CEO",              multiBranch: true  },
    { key: "CLUB_MANAGER",     name: "Club Manager",     short: "CM",  reportsTo: "REGIONAL_MANAGER", multiBranch: false },
    { key: "SALES_MANAGER",    name: "Sales Manager",    short: "SM",  reportsTo: "CLUB_MANAGER",     multiBranch: false },
    { key: "SALES_EXECUTIVE",  name: "Sales Executive",  short: "SE",  reportsTo: "SALES_MANAGER",    multiBranch: false },
    { key: "MXM",              name: "MXM",              short: "MXM", reportsTo: "CLUB_MANAGER",     multiBranch: false },
    { key: "TRAINER",          name: "Trainer",          short: "TR",  reportsTo: "MXM",              multiBranch: false },
    // Finance / HR / Marketing: branches picked when the user is created, one or many (#114). Only CEO has every branch (All).
    { key: "FINANCE",          name: "Finance",          short: "FIN", reportsTo: "CLUB_MANAGER",     multiBranch: true  },
    // Marketing / HR (#114): no lead / trial / sales / client access by default. HR has nothing in the mockup yet (staff screens are real-app only).
    { key: "MARKETING",        name: "Marketing",        short: "MKT", reportsTo: "CEO",              multiBranch: true  },
    { key: "HR",               name: "HR",               short: "HR",  reportsTo: "CEO",              multiBranch: true  }
  ];

  // Trainer types: admin master list, not a role (decision #95). Any type can take PT sessions; the type only changes the payout.
  var trainerTypes = [
    { id: "tt1", name: "General Trainer",    short: "GT",    active: true, canTakePT: false },   // #135: GT can't take PT
    { id: "tt2", name: "Personal Trainer",   short: "PT",    active: true, canTakePT: true },
    { id: "tt3", name: "General + Personal", short: "GT-PT", active: true, canTakePT: true }
  ];

  // Staff: exactly one roleKey + branchIds (exactly 1 for single-branch roles); trainers get a trainerTypeId (#95).
  // `role` (name) and `branches` stay for the screens built before #95; they always equal roleKey / branchIds.
  var users = [
    // Platform user (SuperAdmin): no tenant, no branches. Kept only as "who created the tenant / opening stock".
    { id: "u1", name: "Rohan Mehta",    role: "SuperAdmin",       roleKey: "SUPER_ADMIN",      branches: [], branchIds: [], tenantId: null, platform: true },
    { id: "u2", name: "Anita Kapoor",   role: "CEO",              roleKey: "CEO",              branches: ["b1", "b2", "b3"], branchIds: ["b1", "b2", "b3"], mobile: "+919000009001" },
    { id: "u3", name: "Vikram Rao",     role: "Regional Manager", roleKey: "REGIONAL_MANAGER", branches: ["b1", "b2"],       branchIds: ["b1", "b2"], mobile: "+919000009002" },
    { id: "u4", name: "Sunita Iyer",    role: "Club Manager",     roleKey: "CLUB_MANAGER",     branches: ["b1"],             branchIds: ["b1"], mobile: "+919000009003" },
    { id: "u5", name: "Karan Malhotra", role: "Sales Manager",    roleKey: "SALES_MANAGER",    branches: ["b1"],             branchIds: ["b1"], mobile: "+919000009004" },
    { id: "u6", name: "Priya Sharma",   role: "Sales Executive",  roleKey: "SALES_EXECUTIVE",  branches: ["b1"],             branchIds: ["b1"], mobile: "+919000009005" },
    { id: "u7", name: "Arjun Nair",     role: "Sales Executive",  roleKey: "SALES_EXECUTIVE",  branches: ["b2"],             branchIds: ["b2"], mobile: "+919000009006" },
    { id: "u8", name: "Deepak Verma",   role: "Trainer",          roleKey: "TRAINER",          branches: ["b1"],             branchIds: ["b1"], trainerTypeId: "tt2", mobile: "+919000009007" },
    { id: "u9", name: "Meera Joshi",    role: "MXM",              roleKey: "MXM",              branches: ["b3"],             branchIds: ["b3"], mobile: "+919000009008" },
    { id: "u10", name: "Rahul Gupta",   role: "Sales Executive",  roleKey: "SALES_EXECUTIVE",  branches: ["b3"],             branchIds: ["b3"], mobile: "+919000009009" },
    { id: "u11", name: "Pooja Khanna",  role: "Sales Executive",  roleKey: "SALES_EXECUTIVE",  branches: ["b3"],             branchIds: ["b3"], mobile: "+919000009010" },
    { id: "u12", name: "Nisha Bhatia",  role: "Finance",          roleKey: "FINANCE",          branches: ["b2"],             branchIds: ["b2"], mobile: "+919000009011" },
    { id: "u13", name: "Sanjay Pillai", role: "Trainer",          roleKey: "TRAINER",          branches: ["b3"],             branchIds: ["b3"], trainerTypeId: "tt3", mobile: "+919000009012" },
    // c9: every real branch has an MXM and a trainer (PT quotes, #110).
    { id: "u14", name: "Rakesh Yadav",  role: "MXM",              roleKey: "MXM",              branches: ["b2"],             branchIds: ["b2"], mobile: "+919000009013" },
    { id: "u15", name: "Imran Khan",    role: "Trainer",          roleKey: "TRAINER",          branches: ["b2"],             branchIds: ["b2"], trainerTypeId: "tt2", mobile: "+919000009014" },
    // c20 (#123): a Club Manager at Sec 65 (tests that a CM of another branch doesn't see Sec 31's releasing leads).
    { id: "u18", name: "Ritu Saxena",   role: "Club Manager",     roleKey: "CLUB_MANAGER",     branches: ["b2"],             branchIds: ["b2"], mobile: "+919000009018" },
    // c11 (#114): Marketing + HR demo staff.
    { id: "u16", name: "Kavya Menon",   role: "Marketing",        roleKey: "MARKETING",        branches: ["b1", "b2"],       branchIds: ["b1", "b2"], mobile: "+919000009015" },
    { id: "u17", name: "Farhan Ali",    role: "HR",               roleKey: "HR",               branches: ["b1", "b3"],       branchIds: ["b1", "b3"], mobile: "+919000009016" },
    // #137: a 3rd SE at Golf Course (Hand over work splits Pooja's work between Rahul and Tarun) + a DEACTIVATED SE at Sec 65
    // whose work was split between Arjun (SE) and Ritu (CM, added by hand).
    { id: "u19", name: "Tarun Bedi",    role: "Sales Executive",  roleKey: "SALES_EXECUTIVE",  branches: ["b3"],             branchIds: ["b3"], mobile: "+919000009019" },
    { id: "u20", name: "Ravi Kumar",    role: "Sales Executive",  roleKey: "SALES_EXECUTIVE",  branches: ["b2"],             branchIds: ["b2"], mobile: "+919000009020",
      active: false, deactivatedAt: day(-3), deactivatedByUserId: "u18", deactivateReason: "Left the company" }
  ];
  users.forEach(function (u) { if (u.active === undefined) u.active = true; });

  users.forEach(function (u) { if (u.tenantId === undefined) u.tenantId = "t1"; });
  // Staff mobiles are stored E.164 (#118) so the lead duplicate check can say "This number belongs to a staff member".

  // ---------- Roles & permissions grid (decisions #96, #102, notes v3 §2). Same list as docs/permissions.md. ----------
  // type: "scope" (None / Own / Branch / All), "tick" (true / false), "number" (0–100 %).
  // defaults: per role short name. CEO = everything (locked, top tenant role); TR / MXM / FIN = nothing by default (editable).
  // lock: "all" = every cell locked; minOwn: roles that can never go below Own ("owner always sees own leads").
  var permissionDefs = [
    { key: "leads.view",            module: "Leads",    label: "View leads",                                            type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" }, minOwn: ["SE", "SM", "CM", "RM", "CEO"] },
    { key: "leads.viewUnassigned",  module: "Leads",    label: "View unassigned leads (the \"pool\")",                  type: "scope",  defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "leads.take",            module: "Leads",    label: "Take an unassigned lead (\"Take this lead\")",           type: "scope",  defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "leads.viewLost",        module: "Leads",    label: "View lost leads",                                       type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    // #134: Mobile, Source group (source, campaign, referred by) and Inquiry type are LOCKED after creation; this row may change them (reason required).
    { key: "leads.editLocked",      module: "Leads",    label: "Edit locked lead fields (mobile, source, inquiry type; reason required)", type: "tick", defaults: { CM: true, RM: true, CEO: true } },
    { key: "leads.own",             module: "Leads",    label: "Can own leads (owner lists, follow-up person, release / pick lists)", type: "tick", defaults: { SE: true, SM: true, CM: true, RM: true, CEO: true } },
    { key: "leads.crossBranchFollowUp", module: "Leads", label: "Add a follow-up for myself on another branch's lead (walk-in / inquiry)", type: "tick", defaults: { SE: true, SM: true, CM: true, RM: true, CEO: true } },
    { key: "leads.export",          module: "Leads",    label: "Export leads (no export screen yet)",                   type: "tick",   defaults: {} },
    { key: "leads.create",          module: "Leads",    label: "Create lead",                                           type: "tick",   defaults: { SE: true, SM: true, CM: true, RM: true, CEO: true } },
    { key: "leads.assign",          module: "Leads",    label: "Assign / reassign / change owner (leads and clients)", type: "scope",  defaults: { SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" }, atLeastOne: true },
    { key: "leads.assignFollowUp",  module: "Leads",    label: "Assign a follow-up to another staff (any branch)",      type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "leads.markLost",        module: "Leads",    label: "Mark lost",                                             type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "leads.reopen",          module: "Leads",    label: "Re-open lost lead",                                     type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "leads.move",            module: "Leads",    label: "Move lead to another branch",                           type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "leads.movePickPerson",  module: "Leads",    label: "While moving, pick the follow-up person in the new branch directly", type: "scope", defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "trials.book",           module: "Trials",   label: "Book trial",                                            type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "trials.editLimits",     module: "Trials",   label: "Edit free-trial limit settings (per person, per branch)", type: "tick", defaults: { CM: true, RM: true, CEO: true } },
    { key: "trials.approve",        module: "Trials",   label: "Can be picked as trial approver (approve / reject)",    type: "scope",  defaults: { SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "trials.adjustAfterEnd", module: "Trials",   label: "Paid trial adjust after it ended (7-day buffer)",       type: "scope",  defaults: { CM: "Branch", CEO: "All" } },
    { key: "sales.convert",         module: "Sales",    label: "Convert to Client / Sell",                              type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    // Max discount per role = % AND a ₹ cap; the LOWER applies; cap 0 = no ₹ cap; % 0 = no discount (#77, #103 Q22).
    // Defaults keep the #77 % with no cap; demo: SM 20% · max ₹5,000. CEO set by the club in the grid (Q31 closed).
    { key: "sales.discountMax",     module: "Sales",    label: "Max discount % · max ₹",                    type: "pctcap", defaults: { SE: { pct: 10, cap: 0 }, SM: { pct: 20, cap: 5000 }, CM: { pct: 30, cap: 0 }, RM: { pct: 50, cap: 0 }, CEO: { pct: 100, cap: 0 } } },
    // PT quote flow (#110): SE sells MEMBERSHIP only; PT / Premium PT are decided by CM / MXM in a quote; the SE bills the quote.
    { key: "sales.sellMembership",  module: "Sales",    label: "Sell membership packages",                              type: "tick",   defaults: { SE: true, SM: true, CM: true, RM: true, CEO: true } },
    { key: "pt.quote",              module: "Sales",    label: "Create PT quote / book PT trial (CM / MXM decide trainer + price)", type: "scope", defaults: { CM: "Branch", MXM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "sales.sellPTDirect",    module: "Sales",    label: "Sell PT / Premium PT without a quote",                  type: "tick",   defaults: {} },
    { key: "sales.sellFromQuote",   module: "Sales",    label: "Bill a PT quote",                                       type: "tick",   defaults: { SE: true, SM: true, CM: true, CEO: true } },
    { key: "sales.rep",             module: "Sales",    label: "Can be sales rep",                                      type: "tick",   defaults: { SE: true, SM: true, CM: true, RM: true, CEO: true } },
    { key: "sales.sellCrossBranch", module: "Sales",    label: "\"Sell here\" on another branch's lead (needs the cross-branch follow-up row)", type: "tick", defaults: { SE: true, SM: true, CM: true, RM: true, CEO: true }, requires: "leads.crossBranchFollowUp" },
    { key: "sales.backDate",        module: "Sales",    label: "Back-date a sale start (current month only)",     type: "tick",   defaults: {} },
    // #142: Reports › Collections. Own = only what I collected; Branch = my branches (RM: own region); All = every branch.
    { key: "reports.collections",   module: "Reports",  label: "Collections report (money in / out)",                type: "scope",  defaults: { SE: "Own", CM: "Branch", RM: "Branch", CEO: "All", FIN: "All" } },
    // #146: Cash drawer tab (view) and Close day (count + lock). RM views own region.
    { key: "reports.cashView",      module: "Reports",  label: "View cash drawer",                                    type: "scope",  defaults: { CM: "Branch", RM: "Branch", FIN: "Branch", CEO: "All" } },   // #167: Finance view only
    { key: "reports.cashClose",     module: "Reports",  label: "Check day (cash drawer: all shifts closed, check the day)", type: "scope",  defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },   // #167: replaces "Close day"
    // #167 (docs/cash-close-spec.md, option B): the person holding the cash closes their own shift (count + difference with a reason).
    { key: "reports.shiftClose",    module: "Reports",  label: "Close my shift (count the branch drawer at the end of my shift)", type: "tick", defaults: { SE: true, SM: true, CM: true } },
    { key: "payments.refund",       module: "Payments", label: "Refund / cancel a payment (no screen yet)",       type: "tick",   defaults: {} },
    // #173 Part 26d: Tasks page scope. Own = My tasks only; Branch / All = My tasks + Team (tasks of everyone in scope).
    { key: "tasks.view",            module: "Tasks",    label: "View tasks (Own = My tasks · Branch / All = also Team)",  type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", MXM: "Branch", TR: "Own", FIN: "Own", MKT: "Own", HR: "Own", CEO: "All" } },
    { key: "clients.view",          module: "Clients",  label: "View clients",                                          type: "scope",  defaults: { SE: "Branch", SM: "Branch", CM: "Branch", RM: "Branch", MXM: "Branch", CEO: "All" } },
    { key: "ptclients.view",        module: "Clients",  label: "View PT clients (trainers see their own in the trainer app)", type: "scope", defaults: { SE: "Own", MXM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },   // #152; #162 SE Own (renews PT for own clients)
    // #161 Release 2: the only two new rows. Assessment = open / work / close (Trainer Own = assigned to me). Health forms = view (never SE).
    { key: "assessment.work",       module: "PT",       label: "Assessment (open / work / close)",                      type: "scope",  defaults: { TR: "Own", MXM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "healthForms.view",      module: "PT",       label: "Health forms (view; files private)",                    type: "scope",  defaults: { TR: "Own", MXM: "Branch", CM: "Branch", CEO: "All" } },
    // #126: edit client Details + add / log client follow-ups. FF ID is NOT here (clients.issueItems, only while empty).
    { key: "clients.edit",          module: "Clients",  label: "Edit client details + client follow-ups",              type: "scope",  defaults: { SE: "Own", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "clients.collectPayment", module: "Clients", label: "Collect payment",                                       type: "scope",  defaults: { SE: "Branch", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "clients.issueItems",    module: "Clients",  label: "Issue FF ID / key fob / item on a client",           type: "scope",  defaults: { SE: "Branch", SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "clients.waive",         module: "Clients",  label: "Waive pending item",                              type: "scope",  defaults: { SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "settings.packages",     module: "Settings", label: "Packages",                                              type: "tick",   defaults: { CEO: true } },
    // One View row per master (#114). Branch-owned masters (Packages, Items, Lead sources) = scope; company-wide masters
    // (Tax, Sales rules, Trainer types, Lost reasons) = tick (#115). Edit rule stays as before unless listed here.
    { key: "settings.viewPackages",     module: "Settings", label: "View Packages (edit: Packages row)",                  type: "scope", defaults: { SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "settings.viewItems",        module: "Settings", label: "View Items (edit: Packages row)",                     type: "scope", defaults: { SM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "settings.viewTax",          module: "Settings", label: "View Tax categories (edit: Packages row)",            type: "tick",  defaults: { SM: true, CM: true, RM: true } },
    { key: "settings.viewSalesRules",   module: "Settings", label: "View Sales rules (edit: Packages row)",               type: "tick",  defaults: { SM: true, CM: true, RM: true } },
    { key: "settings.viewTrainerTypes", module: "Settings", label: "View Trainer types (edit: Roles & permissions row)",  type: "tick",  defaults: { SM: true, CM: true, RM: true } },
    // Lead sources are branch-assignable (#115): Branch = see / create / edit sources only for my own branches. SE View = Branch (Source dropdown).
    { key: "settings.viewLeadSources",  module: "Settings", label: "View Lead sources (no screen yet)",                   type: "scope", defaults: { SE: "Branch", SM: "Branch", CM: "Branch", RM: "Branch", MKT: "Branch", CEO: "All" } },
    { key: "settings.editLeadSources",  module: "Settings", label: "Create / edit Lead sources (no screen yet)",          type: "scope", defaults: { RM: "Branch", MKT: "Branch", CEO: "All" } },
    { key: "settings.viewLostReasons",  module: "Settings", label: "View Lost reasons (no screen yet)",                   type: "tick",  defaults: { SM: true, CM: true, RM: true } },
    { key: "settings.editLostReasons",  module: "Settings", label: "Edit Lost reasons (no screen yet)",                   type: "tick",  defaults: { CEO: true } },
    { key: "settings.stock",        module: "Settings", label: "Accessory / key fob stock",                       type: "scope",  defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "settings.editInactivity", module: "Settings", label: "Edit inactivity release days",                        type: "tick",   defaults: { CM: true, RM: true, CEO: true } },
    // Admin screens (#125): Branches, Staff, Regions. CEO all; RM + CM view / edit their own branches; Regions (and a branch's region) CEO only.
    { key: "admin.viewBranches", module: "Admin", label: "View branches",                                    type: "scope", defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "admin.editBranches", module: "Admin", label: "Edit branches (All = also add a branch)",          type: "scope", defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "staff.availability", module: "Admin", label: "View trainer availability + leaves (trainers see their own in the trainer app)", type: "scope", defaults: { MXM: "Branch", CM: "Branch", RM: "Branch", CEO: "All" } },   // #157
    { key: "admin.viewStaff",    module: "Admin", label: "View staff",                                       type: "scope", defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "admin.editStaff",    module: "Admin", label: "Edit staff role + branches",                       type: "scope", defaults: { CM: "Branch", RM: "Branch", CEO: "All" } },
    { key: "admin.followUps",    module: "Admin", label: "Follow-up types and outcomes (company-wide lists)", type: "tick", defaults: { CEO: true } },
    { key: "admin.regions",      module: "Admin", label: "Regions: add / rename / switch off; set a branch's region", type: "tick", defaults: { CEO: true } },
    { key: "settings.rolesPermissions", module: "Settings", label: "Roles & permissions",                               type: "tick",   defaults: { CEO: true }, lock: "all" }
  ];
  // Settings values (decision #96, notes "Settings values"). Who can change: a grid row (permission key) or CEO.
  var settingDefs = [
    { key: "freeTrialsPerPerson",      label: "Free trials per person (each trial type)", def: 2, min: 0, max: 10, unit: "trials", by: "trials.editLimits", hint: "Counted by mobile number across all branches, separately for Membership trials and PT trials." },
    { key: "freeTrialsPerBranch",      label: "Free trials per branch (each trial type)", def: 1, min: 0, max: 10, unit: "trials", by: "trials.editLimits", hint: "Must be the same or fewer than per person." },
    { key: "paidTrialAdjustBufferDays", adv: true, label: "Paid trial adjust buffer after it ends", def: 7, min: 0, max: 30, unit: "days", by: "CEO", hint: "Within this many days after a paid trial ended, the adjust is still offered (to roles with the grid row)." },
    { key: "inactivityReleaseDays",    label: "Release inactive leads after",           def: 7, min: 1, max: 90, unit: "days", by: "settings.editInactivity", hint: "Next follow-up overdue or not set for this many days → the lead becomes Unassigned. Checked daily at 02:00 India time." },
    { key: "releaseWarnDaysBefore", adv: true,    label: "Warn the owner before release",          def: 1, min: 0, max: 89, unit: "days before", by: "settings.editInactivity", hint: "Must be less than the inactivity days." },
    { key: "exClientAfterDays",        label: "Ex-client after (days without an active package)", def: 30, min: 0, max: 365, unit: "days", by: "CEO", hint: "Expired for this many days after the last package ends (membership or PT), then Ex-client." },
    { key: "reassessAfterDays",        label: "Offer a PT trial again after",                     def: 30, min: 7, max: 365, unit: "days", by: "CEO", hint: "An active client with no PT whose last PT trial ended this many days ago shows under \"PT trial again due\" for the MXM (#130, renamed #160)." },
    { key: "premiumMemIncentive", adv: true,      label: "Premium PT · membership line incentive",  def: "None", options: ["None", "Seller"], by: "CEO", hint: "Who gets the incentive on the membership part of a Premium PT sale: None (\"No incentive\", default) or the Seller. The PT line always goes to the allotted trainer (#131)." },
    { key: "ptSlotMinutes", adv: true,            label: "PT slot length",                         def: 60, min: 30, max: 120, unit: "minutes", by: "CEO", hint: "Length of one trainer slot (availability, trials, PT sessions) (#140 D)." },
    { key: "noQuoteAfterTrialDays", adv: true,    label: "No sale when no quote after the trial",  def: 2, min: 1, max: 14, unit: "days", by: "CEO", hint: "System closes the PT trial as No sale when the PT trial ended this many days ago and no quote was made (#140 H)." },
    { key: "ptQuoteValidDays",         label: "PT quote valid for",                     def: 7, min: 1, max: 90, unit: "days", by: "CEO", hint: "A PT quote can be billed until this many days after it is made; then it shows Expired." },
    { key: "ptTrialsPerPerson", adv: true,        label: "PT trials per person",                   def: 0, min: 0, max: 20, unit: "trials (0 = no limit)", by: "CEO", hint: "PT trials are booked by CM / MXM: no approval, no limit by default; repeats show as info only." },
    { key: "crossBranchOwnerChange",   label: "When another branch's staff works on a lead, owner changes", def: "On sale", options: ["On sale", "On first follow-up", "Never"], by: "CEO", hint: "On the trigger the lead moves to that staff's branch, they become the owner and the old owner's open follow-ups close (\"Taken over by <branch>\"). Never: owner and branch stay; the seller is only the sales rep." },
    // #161 Release 2 · Settings › Club › Assessment (page: "assessment" = shown there, not on General settings). cap "" = no cap.
    { key: "assessEveryDays",          label: "Re-assessment every",                    def: 45, min: 7, max: 365, unit: "days", by: "CEO", page: "assessment", hint: "Next due = close date + this many days. New clients are due on their join date." },
    { key: "assessWindowDays",         label: "Finish window",                          def: 7, min: 1, max: 30, unit: "days", by: "CEO", page: "assessment", hint: "An assessment must be closed within this many days of its date; after that it shows Overdue in red." },
    { key: "assessDailyCap", adv: true,           label: "Max new due per day (whole company)",    def: "", min: 1, max: 999, unit: "assessments (empty = no cap)", by: "CEO", page: "assessment", hint: "Smooths the load: the nightly job opens at most this many new Due assessments per day." },
    // #167: a shift difference above this amount also notifies the RM (Notification rules › Cash difference).
    { key: "cashDiffAlert", adv: true, label: "Cash difference alert (notify the RM above)", def: 500, min: 0, max: 100000, unit: "₹", by: "CEO", hint: "When a closed shift's counted cash differs from the expected cash by more than this, the RM gets a notification." },
    { key: "newLeadAssignment",        label: "New-lead assignment",                    def: "Manual", options: ["Manual", "Round-robin", "Round-robin among on-shift staff"], by: "CEO", hint: "Round-robin and on-shift round-robin come later (need shift data, docs/lead-lifecycle.md)." }
  ];

  var lists = {
    // Source = HOW THEY HEARD OF US (marketing channel; master, branch-wise #115). Inquiry type = HOW THEY CONTACTED US (#127).
    // Contact channels (walk-in, phone, WhatsApp) are inquiry types, not sources.
    sources: ["Passing by", "Referral", "Website", "Facebook", "Instagram", "Google ads", "Hoarding", "Pamphlet", "Others"],
    campaignSources: ["Facebook", "Instagram", "Google ads"],    // "has campaigns" flag on the source master: Campaign field shows only for these
    referralSources: ["Referral"],                               // asks "Referred by" (an existing client or a typed name)
    // Lead sources are branch-assignable (#115): branches null = all branches (default); else the branches it applies to
    // (a region = pick its branches). Quick lead / edit lead show only the sources that apply to the lead's branch.
    leadSourceBranches: { "Hoarding": ["b1"], "Pamphlet": ["b1", "b2"] },
    // Follow-up types + outcomes = company-wide admin lists since #137 (Settings > Follow-ups, DUMMY.fuTypes / fuOutcomes).
    // These two stay as plain name lists for older screens: ACTIVE staff types and all outcome names.
    followUpTypes: ["Call", "WhatsApp", "Visit", "Trial visit"],
    outcomes: ["Interested", "Call later", "Will visit", "Not interested", "Will pay on date", "No answer", "Couldn't call"],
    lostReasons: ["Price high", "Joined competitor", "Not interested", "No response",
      "Location issue", "Timing issue", "Health issue", "Already a member elsewhere",
      "Shifted location", "Other"],
    temperatures: ["Hot", "Warm", "Cold"],                       // fixed
    stages: ["New", "Contacted", "Trial", "Negotiation"],        // the 5 stages with Lost (#101); Trial is automatic
    stageChoices: ["New", "Contacted", "Negotiation"],           // what staff may pick by hand (#94, L5); locked while a trial runs
    systemStages: ["Converted", "Lost"],                         // fixed
    taskStatuses: ["Open", "Done", "Cancelled", "Closed by system"],   // WorkTask ("Closed by system": owner changed / released, #99, #100)
    followUpStatuses: ["Open", "Done", "Cancelled", "Closed by system"],
    systemCloseReasons: ["Client converted", "Lead lost", "Client transferred", "Owner changed", "Released (inactive)", "Payment received"],
    followUpEndWays: ["Outcome", "Cancelled", "Closed", "Closed by system"],   // #137 C: the only 4 ways a follow-up ends
    priorities: ["Critical", "High", "Medium", "Low"],
    saleTypes: ["Trial", "Trial Paid", "Paid"],
    fobStatuses: ["In stock", "Assigned", "Lost", "Returned"],
    inquiryTypes: ["Walk-in", "Phone call", "WhatsApp", "Website form", "Social DM"],   // fixed, required (#127)
    genders: ["Female", "Male", "Other"],
    countryCodes: ["+91", "+971", "+1", "+44"],
    discountReasons: ["Festive offer", "Referral", "Corporate", "Staff family", "Other"]   // "Other" needs text (decision #73)
  };

  // Lead + client share ONE person record (kind: "Lead" | "Client").
  var people = [
    { id: "p1", kind: "Lead", name: "Aarav Patel", cc: "+91", mobile: "90000 01234", email: "aarav.patel@example.com",
      gender: "Male", birthDate: "1995-04-12", ffId: null, source: "Passing by", temperature: "Hot", stage: "Negotiation",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: "Wants morning batch",
      externalId: null, createdAt: day(-12), lastActivityAt: day(-3), note: "EDGE: overdue follow-up" },
    { id: "p2", kind: "Lead", name: "Sneha Reddy", cc: "+91", mobile: "90000 01235", email: null,
      gender: "Female", birthDate: null, ffId: null, source: "Instagram", temperature: "Warm", stage: "Contacted",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null,
      externalId: null, createdAt: day(-6), lastActivityAt: day(-5), note: "EDGE: no follow-up set" },
    { id: "p3", kind: "Lead", name: "Rajesh Kumar", cc: "+91", mobile: "90000 01236", email: "rajesh.k@example.com",
      gender: "Male", birthDate: "1988-09-30", ffId: null, source: "Referral", temperature: "Cold", stage: "Lost",
      lostReason: "Price high", inquiryType: "Phone call", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null,
      externalId: null, createdAt: day(-40), lastActivityAt: day(-20), note: "EDGE: lost lead" },
    { id: "p4", kind: "Lead", name: "Kavya Menon", cc: "+91", mobile: "90000 01237", email: "kavya.menon@example.com",
      gender: "Female", birthDate: "1999-01-22", ffId: null, source: "Others", temperature: "Warm", stage: "Contacted",
      lostReason: null, inquiryType: "Phone call", campaign: null, ownerUserId: "u6", createdByUserId: "u5", ownerHistory: [{ from: "u5", to: "u6", at: day(-58), by: "u5" }],
      branchId: "b1", remarks: "Was lost (Timing issue), re-opened",
      externalId: null, createdAt: day(-60), lastActivityAt: day(-1), reopenedAt: day(-1), note: "EDGE: re-opened lead" },
    { id: "p5", kind: "Lead", name: "Ishaan Singh", cc: "+91", mobile: "90000 01238", email: "ishaan.singh@example.com",
      gender: "Male", birthDate: "2001-07-04", ffId: null, source: "Instagram", temperature: "Hot", stage: "Trial",
      inquiryType: "Walk-in", campaign: "Diwali Fit 2026", ownerUserId: "u6", branchId: "b1", remarks: null,
      externalId: null, createdAt: day(-4), lastActivityAt: day(-1), freeItemsReceived: ["it2"],
      // 2nd membership free trial running (1st was Rejected by the approver, trial ran anyway); got a free T-shirt before.
      trials: [
        { id: "tr1", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(-40), to: day(-40), price: 0, paid: 0, branchId: "b1", bookedByUserId: "u6", bookedAt: day(-40),
          comment: "Walk-in, wants to try the floor", approverUserId: "u5", approval: "Rejected", approvalRemark: "Second visit without a plan", approvedAt: day(-39), endedFollowUpId: "f3old" },
        { id: "tr2", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(-1), to: day(2), price: 0, paid: 0, branchId: "b1", bookedByUserId: "u6", bookedAt: day(-1),
          comment: "Came back after the Diwali offer", approverUserId: "u5", approval: "Pending" }
      ],
      note: "EDGE: free trial lead (stays a Lead), 2nd free membership trial = at the limit; got a free T-shirt before -> Annual shows 'T-shirt (already received)'" },
    { id: "p6", kind: "Lead", name: "Ananya Desai", cc: "+91", mobile: "90000 01239", email: "ananya.desai@example.com",
      gender: "Female", birthDate: "1993-11-15", ffId: null, source: "Facebook", temperature: "Hot", stage: "Trial",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null, externalId: null,
      createdAt: day(-15), lastActivityAt: day(-2),
      // Paid trial = still a Lead (decision #92); paid in full at once (#93). Booked through "Book trial" (c3).
      trials: [{ id: "tr3", type: "Membership", kind: "paid", packageId: "pk2", package: "Trial Paid 7 Days", from: day(-2), to: day(4), price: 800, paid: 800, receiptNo: "S65-000041",
        branchId: "b2", bookedByUserId: "u7", bookedAt: day(-2), comment: "Wants to try before the Quarterly", approverUserId: "u3", approval: "Pending" }],
      note: "EDGE: lead on a RUNNING paid membership trial (stage Trial) -> Convert shows the adjust ticked and locked" },
    { id: "p7", kind: "Client", name: "Vivaan Joshi", cc: "+91", mobile: "90000 01240", email: "vivaan.joshi@example.com",
      gender: "Male", birthDate: "1990-02-08", ffId: "FF-19877", source: "Referral", temperature: "Hot", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-480), lastActivityAt: day(-7), clientNo: "CL-1001", homeBranchId: "b1", joinedAt: day(-465),
      keyFob: "KF-S31-0012", photo: null,
      membership: { packageId: "pk7", package: "Annual Membership", saleType: "Paid", start: day(-100), end: day(264), price: 24000, discount: 2400, discountReason: "Referral offer", finalPrice: 21600, salesRepUserId: "u6" },
      note: "EDGE: paid member with key fob" },
    { id: "p8", kind: "Lead", name: "Fatima Shaikh", cc: "+91", mobile: "90000 01241", email: null,
      gender: null, birthDate: null, ffId: null, source: "Facebook", temperature: "Warm", stage: "New",
      inquiryType: null, campaign: "Meta Lead Ad – Nov", ownerUserId: null, branchId: "b3", remarks: null,
      externalId: "meta_1203948571", synced: true, createdAt: day(0, 8, 15), lastActivityAt: day(0, 8, 15),
      note: "EDGE: synced from Meta, unassigned" },
    { id: "p9", kind: "Lead", name: "Aditya Bose", cc: "+91", mobile: "90000 01242", email: "aditya.bose@example.com",
      gender: "Male", birthDate: null, ffId: null, source: "Google ads", temperature: "Cold", stage: "New",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u10", branchId: "b3", remarks: null,
      externalId: null, createdAt: day(-1), lastActivityAt: day(-1), note: "Follow-up due today" },
    { id: "p10", kind: "Lead", name: "Nisha Agarwal", cc: "+91", mobile: "90000 01243", email: "nisha.a@example.com",
      gender: "Female", birthDate: "1997-06-19", ffId: null, source: "Others", temperature: "Warm", stage: "Contacted",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null,
      externalId: null, createdAt: day(-3), lastActivityAt: day(-1), note: "Follow-up scheduled (green)" },
    { id: "p11", kind: "Lead", name: "Simran Kaur", cc: "+91", mobile: "90000 01244", email: "simran.kaur@example.com",
      gender: "Female", birthDate: null, ffId: null, source: "Referral", temperature: "Warm", stage: "Contacted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u11", branchId: "b3", remarks: null,
      externalId: null, createdAt: day(-8), lastActivityAt: day(-2), note: "EDGE: duplicate target in another branch" }
  ];

  // ---- Today screen edge cases (decision #61) ----
  people.push(
    { id: "p12", kind: "Client", name: "Rohit Verma", cc: "+91", mobile: "90000 01245", email: "rohit.verma@example.com",
      gender: "Male", birthDate: "1992-03-18", ffId: null, source: "Passing by", temperature: "Hot", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-9), lastActivityAt: day(-3), clientNo: "CL-0998", homeBranchId: "b1", joinedAt: day(-3), keyFob: null, photo: null,
      membership: { packageId: "pk7", package: "Annual Membership", saleType: "Paid", start: day(-3), end: day(361), price: 24000,
        discount: 0, discountReason: null, finalPrice: 24000, salesRepUserId: "u6",
        freeItems: [{ itemId: "it2", name: "T-shirt", qty: 1, status: "Pending issue" }, { itemId: "it4", name: "Gym towel", qty: 1, status: "Issued" }] },
      freeItemsReceived: ["it4"], note: "EDGE (Today): FF ID pending + Key fob pending + T-shirt pending issue (Sec 31 stock 0)" },
    { id: "p13", kind: "Client", name: "Harsh Vardhan", cc: "+91", mobile: "90000 01246", email: "harsh.v@example.com",
      gender: "Male", birthDate: null, ffId: null, source: "Referral", temperature: "Warm", stage: "Converted",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null, externalId: null,
      createdAt: day(-20), lastActivityAt: day(-6), clientNo: "CL-0999", homeBranchId: "b2", joinedAt: day(-6), keyFob: "KF-S65-0103", photo: null,
      membership: { packageId: "pk5", package: "Quarterly Membership", saleType: "Paid", start: day(-6), end: day(83), price: 8000,
        discount: 0, discountReason: null, finalPrice: 8000, salesRepUserId: "u7", freeItems: [] },
      note: "EDGE (Today): only FF ID pending, Sec 65" },
    { id: "p14", kind: "Lead", name: "Neha Kulkarni", cc: "+91", mobile: "90000 01247", email: null,
      gender: "Female", birthDate: null, ffId: null, source: "Passing by", temperature: "Warm", stage: "New",
      inquiryType: "Walk-in", campaign: null, ownerUserId: null, createdByUserId: "u4", branchId: "b1", remarks: "Asked at the front desk",
      externalId: null, createdAt: day(0, 10, 30), lastActivityAt: day(0, 10, 30), note: "EDGE (Today): unassigned walk-in, Sec 31, not from Meta" },
    { id: "p15", kind: "Lead", name: "Manish Tiwari", cc: "+91", mobile: "90000 01248", email: "manish.t@example.com",
      gender: "Male", birthDate: null, ffId: null, source: "Google ads", temperature: "Warm", stage: "Contacted",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null,
      externalId: null, createdAt: day(-7), lastActivityAt: day(-3), note: "EDGE (Today): overdue, Sec 65" },
    { id: "p16", kind: "Lead", name: "Ritika Saxena", cc: "+91", mobile: "90000 01249", email: "ritika.s@example.com",
      gender: "Female", birthDate: null, ffId: null, source: "Instagram", temperature: "Hot", stage: "Negotiation",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u10", branchId: "b3", remarks: null,
      externalId: null, createdAt: day(-10), lastActivityAt: day(-5), note: "EDGE (Today): overdue 4 days, Golf Course" },
    { id: "p17", kind: "Lead", name: "Arnav Chopra", cc: "+91", mobile: "90000 01250", email: "arnav.c@example.com",
      gender: "Male", birthDate: null, ffId: null, source: "Referral", temperature: "Warm", stage: "Contacted",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null,
      externalId: null, createdAt: day(-5), lastActivityAt: day(-2), note: "EDGE (Today): overdue 1 day, Priya" },
    { id: "p18", kind: "Client", name: "Kabir Malhotra", cc: "+91", mobile: "90000 01251", email: "kabir.m@example.com",
      gender: "Male", birthDate: "1996-09-21", ffId: "FF-20610", source: "Passing by", temperature: "Hot", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-14), lastActivityAt: day(-10), clientNo: "CL-1000", homeBranchId: "b1", joinedAt: day(-10), keyFob: null, photo: null,
      membership: { packageId: "pk4", package: "Monthly Membership", saleType: "Paid", start: day(-17), end: day(12), price: 3000,
        discount: 0, discountReason: null, finalPrice: 3000, salesRepUserId: "u6", freeItems: [] },
      note: "EDGE (c6): membership renews in 12 days, PT runs longer (Membership renewal due, PT active). EDGE (payment): partial PT — 12 sessions ₹12,000, paid ₹5,500 -> 5 of 12 sessions unlocked, balance due" },
    { id: "p19", kind: "Client", name: "Divya Nair", cc: "+91", mobile: "90000 01252", email: "divya.nair@example.com",
      gender: null, birthDate: null, ffId: "FF-20701", source: "Passing by", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-29), lastActivityAt: day(-27), clientNo: "CL-0919", homeBranchId: "b1", joinedAt: day(-27), keyFob: "KF-S31-0021", photo: null,
      membership: { packageId: "pk4", package: "Monthly Membership", saleType: "Paid", start: day(-27), end: day(3), price: 3000,
        discount: 0, discountReason: null, finalPrice: 3000, salesRepUserId: "u6", freeItems: [] },
      trials: [
        { id: "tr5", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(-60), to: day(-60), price: 0, paid: 0, branchId: "b1", bookedByUserId: "u6", bookedAt: day(-60), comment: "First visit", approverUserId: "u5", approval: "Approved", approvedAt: day(-59), endedFollowUpId: "x" },
        { id: "tr6", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(-35), to: day(-35), price: 0, paid: 0, branchId: "b2", bookedByUserId: "u7", bookedAt: day(-35), comment: "Tried Sec 65 near her office", approverUserId: "u3", approval: "Approved", approvedAt: day(-34), endedFollowUpId: "x" }
      ],
      note: "EDGE (Clients): Renewal due · 3 days left; used 2 membership free trials as a lead -> can still book a free PT trial (limits per type)" },
    { id: "p20", kind: "Client", name: "Sameer Khan", cc: "+91", mobile: "90000 01253", email: "sameer.k@example.com",
      gender: null, birthDate: null, ffId: "FF-20702", source: "Passing by", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null, externalId: null,
      createdAt: day(-80), lastActivityAt: day(-78), clientNo: "CL-0920", homeBranchId: "b2", joinedAt: day(-78), keyFob: "KF-S65-0110", photo: null,
      membership: { packageId: "pk5", package: "Quarterly Membership", saleType: "Paid", start: day(-78), end: day(12), price: 8000,
        discount: 0, discountReason: null, finalPrice: 8000, salesRepUserId: "u7", freeItems: [] },
      note: "EDGE (Clients): Renewal due · 12 days left, Sec 65" },
    { id: "p21", kind: "Client", name: "Pallavi Rao", cc: "+91", mobile: "90000 01254", email: "pallavi.rao@example.com",
      gender: null, birthDate: null, ffId: "FF-20703", source: "Passing by", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u10", branchId: "b3", remarks: null, externalId: null,
      createdAt: day(-96), lastActivityAt: day(-94), clientNo: "CL-0921", homeBranchId: "b3", joinedAt: day(-94), keyFob: "KF-GC-0210", photo: null,
      membership: { packageId: "pk5", package: "Quarterly Membership", saleType: "Paid", start: day(-94), end: day(-5), price: 8000,
        discount: 0, discountReason: null, finalPrice: 8000, salesRepUserId: "u10", freeItems: [] },
      note: "EDGE (Clients): Expired 5 days ago, Golf Course" },
    { id: "p22", kind: "Client", name: "Tarun Mehra", cc: "+91", mobile: "90000 01255", email: "tarun.m@example.com",
      gender: null, birthDate: null, ffId: "FF-20704", source: "Passing by", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-91), lastActivityAt: day(-89), clientNo: "CL-0922", homeBranchId: "b1", joinedAt: day(-89), keyFob: "KF-S31-0022", photo: null,
      membership: { packageId: "pk4", package: "Monthly Membership", saleType: "Paid", start: day(-89), end: day(-60), price: 3000,
        discount: 0, discountReason: null, finalPrice: 3000, salesRepUserId: "u6", freeItems: [] },
      note: "EDGE (Clients): Expired 60 days ago" },
    { id: "p23", kind: "Lead", name: "Ira Kapoor", cc: "+91", mobile: "90000 01256", email: "ira.kapoor@example.com",
      gender: null, birthDate: null, ffId: null, source: "Passing by", temperature: "Warm", stage: "Trial",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u7", branchId: "b2", remarks: null, externalId: null,
      createdAt: day(-12), lastActivityAt: day(-4),
      trials: [{ id: "tr4", type: "Membership", kind: "paid", packageId: "pk2", package: "Trial Paid 7 Days", from: day(-10), to: day(-4), price: 800, paid: 800, receiptNo: "S65-000051",
        branchId: "b2", bookedByUserId: "u7", bookedAt: day(-10), comment: "Referred by Sameer", approverUserId: "u3", approval: "Approved", approvedAt: day(-9), endedFollowUpId: "f11c" }],
      note: "EDGE: lead whose paid trial ENDED 4 days ago (Trial ended) -> within the 7-day buffer: adjust optional for CM / CEO" },
    { id: "p24", kind: "Client", name: "Zoya Siddiqui", cc: "+91", mobile: "90000 01257", email: "zoya.s@example.com",
      gender: null, birthDate: null, ffId: "FF-20705", source: "Passing by", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u11", branchId: "b3", remarks: null, externalId: null,
      createdAt: day(-42), lastActivityAt: day(-40), clientNo: "CL-0924", homeBranchId: "b3", joinedAt: day(-40), keyFob: "KF-GC-0211", photo: null,
      membership: { packageId: "pk7", package: "Annual Membership", saleType: "Paid", start: day(-40), end: day(324), price: 24000,
        discount: 0, discountReason: null, finalPrice: 24000, salesRepUserId: "u11", freeItems: [] },
      note: "EDGE (Clients): PT 24 sessions with a balance, Golf Course" }
  ,  { id: "p25", kind: "Lead", name: "Kunal Bose", cc: "+91", mobile: "90000 01258", email: "kunal.bose@example.com",
      gender: "Male", birthDate: null, ffId: null, source: "Instagram", temperature: "Hot", stage: "Trial",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-3), lastActivityAt: day(-1),
      trials: [
        { id: "tr7", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(0), to: day(0), price: 0, paid: 0, branchId: "b1", bookedByUserId: "u6", bookedAt: day(-1), comment: "Wants the floor + a PT taste", approverUserId: "u5", approval: "Pending" },
        { id: "tr8", type: "PT", kind: "free", packageId: "pk19", package: "PT Trial Session", from: day(0), to: day(1), price: 0, paid: 0, branchId: "b1", bookedByUserId: "u6", bookedAt: day(-1), comment: "PT taste with Deepak", approverUserId: "u5", approval: "Approved", approvedAt: day(-1) }
      ],
      note: "EDGE (trials): a membership trial AND a PT trial running together (one running trial per type)" },
    { id: "p26", kind: "Lead", name: "Ritika Sen", cc: "+91", mobile: "90000 01259", email: null,
      gender: "Female", birthDate: null, ffId: null, source: "Referral", temperature: "Warm", stage: "Negotiation",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: "Asks about PT", externalId: null,
      createdAt: day(-70), lastActivityAt: day(-2),
      trials: [
        { id: "tr9", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(-65), to: day(-65), price: 0, paid: 0, branchId: "b1", bookedByUserId: "u6", bookedAt: day(-66), comment: "Referral from Vivaan", approverUserId: "u5", approval: "Approved", approvedAt: day(-65), endedFollowUpId: "x" },
        { id: "tr10", type: "Membership", kind: "free", packageId: "pk1", package: "Free Trial", from: day(-20), to: day(-20), price: 0, paid: 0, branchId: "b2", bookedByUserId: "u7", bookedAt: day(-21), comment: "Tried Sec 65 too", approverUserId: "u3", approval: "Approved", approvedAt: day(-20), endedFollowUpId: "x" }
      ],
      note: "EDGE (trials): at the membership free-trial limit (2 of 2, incl. 1 at Sec 31) -> free membership trials disabled, free PT trial still allowed" },
    { id: "p27", kind: "Lead", name: "Mohit Jain", cc: "+91", mobile: "90000 01260", email: "mohit.jain@example.com",
      gender: "Male", birthDate: null, ffId: null, source: "Passing by", temperature: "Warm", stage: "Trial",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u10", branchId: "b3", remarks: null, externalId: null,
      createdAt: day(-6), lastActivityAt: day(-3),
      trials: [{ id: "tr11", type: "Membership", kind: "paid", packageId: "pk3", package: "Trial Paid 15 Days", from: day(-3), to: day(11), price: 1500, paid: 1500, receiptNo: "GC-000030",
        branchId: "b3", bookedByUserId: "u10", bookedAt: day(-3), comment: "Paid 15 days, deciding between Quarterly and Annual", approverUserId: null, approval: "No approver available" }],
      note: "EDGE (trials): Golf Course has no SM / CM / RM -> approval 'No approver available', shows in the CEO's pending list" }
  );

  // ---- Ownership edge cases (decisions #97-#100, c4). L() = a plain open lead. ----
  function L(id, name, mob, branchId, ownerUserId, stage, extra) {
    return Object.assign({ id: id, kind: "Lead", name: name, cc: "+91", mobile: mob, email: null, gender: null, birthDate: null, ffId: null,
      source: "Passing by", temperature: "Warm", stage: stage || "Contacted", inquiryType: "Walk-in", campaign: null, ownerUserId: ownerUserId,
      branchId: branchId, remarks: null, externalId: null, createdAt: day(-20), lastActivityAt: day(-6) }, extra || {});
  }
  people.push(
    L("p28", "Varun Khanna", "90000 01261", "b3", "u10", "Contacted", { createdAt: day(-5), lastActivityAt: day(-1),
      note: "EDGE (#97): owner Rahul (Golf Course); open follow-up ASSIGNED TO Priya (Sec 31, another branch) -> Priya sees it with 'Follow-up from Rahul'" }),
    L("p29", "Tanvi Shah", "90000 01262", "b2", "u7", "Contacted", { createdAt: day(-9), lastActivityAt: day(-2),
      note: "EDGE (#97): Priya's follow-up on this lead is DONE -> the lead left Priya's list (stays in her follow-up history)" }),
    L("p30", "Gaurav Sethi", "90000 01263", "b1", "u6", "Contacted", { createdAt: day(-20), lastActivityAt: day(-6),
      note: "EDGE (#100): follow-up overdue 6 days -> 'Releases tomorrow' + one notification to Priya" }),
    L("p44", "Ishita Rao", "90000 01277", "b1", "u6", "Contacted", { createdAt: day(-6), lastActivityAt: day(-6),
      note: "EDGE (#123): created 6 days ago, no follow-up -> inside the release-warning window (Releasing soon) · Sec 31, owner Priya" }),
    L("p31", "Meghna Pillai", "90000 01264", "b1", "u6", "New", { createdAt: day(-25), lastActivityAt: day(-8),
      note: "EDGE (#100): follow-up overdue 8 days -> RELEASED on page load (Unassigned · Released), follow-up + task closed by system" }),
    L("p32", "Rohan Das", "90000 01265", "b1", "u6", "Trial", { createdAt: day(-15), lastActivityAt: day(-1),
      trials: [{ id: "tr12", type: "Membership", kind: "paid", packageId: "pk2", package: "Trial Paid 7 Days", from: day(-1), to: day(5), price: 800, paid: 800, receiptNo: "S31-000122",
        branchId: "b1", bookedByUserId: "u6", bookedAt: day(-1), comment: "Wants to try evenings", approverUserId: "u5", approval: "Approved", approvedAt: day(-1), endedFollowUpId: null }],
      note: "EDGE (#100): follow-up overdue 9 days BUT a trial is running -> never released, no warning" }),
    L("p33", "Asha Menon", "90000 01266", "b2", "u7", "Contacted", { createdAt: day(-30), lastActivityAt: day(0, 9),
      ownerHistory: [{ from: "u3", to: "u7", at: day(0, 9), by: "u3" }],
      note: "EDGE (#100 FIX): assigned to Arjun TODAY, follow-up overdue 10 days -> NOT released (clock starts when the current owner got it)" }),
    L("p34", "Kiran Joshi", "90000 01267", "b1", "u7", "Contacted", { createdAt: day(-12), lastActivityAt: day(-1),
      transferredIn: { from: "b2", by: "u7", at: day(-1) },
      note: "EDGE (#98): moved Sec 65 -> Sec 31 by Arjun (SE, cannot pick) -> 'Transferred in' waiting for Sunita (CM) to pick an SE" }),
    L("p35", "Lakshmi Iyer", "90000 01268", "b1", "u4", "New", { createdAt: day(-3), lastActivityAt: day(-2), source: "Instagram",
      ownerHistory: [{ from: null, to: "u4", at: day(-2), by: "u4", how: "Taken" }],
      note: "EDGE (#100): was Unassigned · New, TAKEN by Sunita ('Take this lead')" }),
    L("p36", "Yash Arora", "90000 01269", "b1", null, "Contacted", { createdAt: day(-30), lastActivityAt: day(-1), unassignedReason: "Released", releasedAt: day(-1),
      ownerHistory: [{ from: "u5", to: null, at: day(-1), by: null, how: "Released" }],
      note: "EDGE (#100): Unassigned · Released (inactive) yesterday, was Karan's" }),
    L("p37", "Sana Qureshi", "90000 01270", "b1", "u5", "Lost", { createdAt: day(-40), lastActivityAt: day(-10), stageBeforeLost: "Negotiation", lostReason: "Timing issue", lostAt: day(-10),
      note: "EDGE (#100/#99): Karan's LOST lead with an open task -> re-opened by someone else (e.g. Sunita) = new owner + owner-change dialog (N = 1)" }),
    L("p38", "Dev Malhotra", "90000 01271", "b1", "u6", "Negotiation", { createdAt: day(-8), lastActivityAt: day(-1),
      note: "EDGE (#99 FIX): Priya owns it; Arjun (third person) has his own open follow-up -> an owner change moves only Priya's items, Arjun's stays" })
  );

  // ---- Client status by the last package end (#103 Q25; Settings "Ex-client after" default 30 days). p21 = Expired 5 days, p22 = Ex-client (60). ----
  people.push(
    L("p42", "Tanvi Shah", "90000 01275", "b3", "u10", "Trial", { createdAt: day(-4), lastActivityAt: day(-1), source: "Instagram",
      trials: [{ id: "tr13", type: "PT", kind: "free", packageId: "pk19", package: "PT Trial Session", from: day(0), to: day(0), price: 0, paid: 0, branchId: "b3", bookedByUserId: "u9", bookedAt: day(-1),
        comment: "PT trial · weight loss", trainerUserId: "u13", approverUserId: null, approval: "Not needed", endedFollowUpId: null }],
      note: "EDGE (#111, #112): OPEN PT quote request from Rahul (SE) to Meera (MXM); Meera booked a PT trial with trainer Sanjay (no approval)" }),
    L("p43", "Manish Gupta", "90000 01276", "b1", "u6", "Negotiation", { createdAt: day(-3), lastActivityAt: day(-1), source: "Referral",
      note: "EDGE (#111, #113): OPEN Premium PT quote by Sunita (CM, trainer Deepak) + an EXPIRED quote -> Priya (SE) bills the open one, locked" }),
    L("p41", "Farhan Qureshi", "90000 01274", "b2", "u7", "Contacted", { createdAt: day(-2), lastActivityAt: day(-2), source: "Passing by",
      note: "EDGE (#105): Sec 65 lead (owner Arjun). He walks in at Sec 31: Priya searches 9000001274 -> read-only row -> Add a follow-up for myself / Sell here" }),
    { id: "p39", kind: "Client", name: "Rekha Chawla", cc: "+91", mobile: "90000 01272", email: "rekha.c@example.com",
      gender: "Female", birthDate: null, ffId: "FF-20706", source: "Passing by", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-140), lastActivityAt: day(-45), clientNo: "CL-0925", homeBranchId: "b1", joinedAt: day(-135), keyFob: "KF-S31-0023", photo: null,
      membership: { packageId: "pk5", package: "Quarterly Membership", saleType: "Paid", start: day(-135), end: day(-45), price: 8000,
        discount: 0, discountReason: null, finalPrice: 8000, salesRepUserId: "u6", freeItems: [] },
      note: "EDGE (#103): last package ended 45 days ago -> Ex-client (out of renewals)" },
    { id: "p40", kind: "Client", name: "Nikhil Arora", cc: "+91", mobile: "90000 01273", email: "nikhil.a@example.com",
      gender: "Male", birthDate: null, ffId: "FF-20707", source: "Referral", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null,
      createdAt: day(-70), lastActivityAt: day(-5), clientNo: "CL-0926", homeBranchId: "b1", joinedAt: day(-65), keyFob: "KF-S31-0024", photo: null,
      membership: { packageId: "pk4", package: "Monthly Membership", saleType: "Paid", start: day(-35), end: day(-5), price: 3000,
        discount: 0, discountReason: null, finalPrice: 3000, salesRepUserId: "u6", freeItems: [] },
      note: "EDGE (#103, c6): membership ended 5 days ago, PT runs 40 more days -> client Active (later end) but PT ON HOLD (12 unlocked, 0 usable)" }
  );

  // ---- #137 J: seed stories (one action at least by SE, MXM, CM, RM, CEO and System) ----
  people.push(
    { id: "p50", kind: "Client", name: "Nandini Kapoor", cc: "+91", mobile: "90000 01290", email: "nandini.kapoor@example.com",
      gender: "Female", birthDate: "1996-02-10", ffId: "FF-30111", source: "Instagram", temperature: "Hot", stage: "Converted",
      inquiryType: "Phone call", campaign: null, ownerUserId: "u10", branchId: "b3", remarks: null, externalId: null, createdByUserId: "u10",
      createdAt: day(-20), lastActivityAt: day(-7), clientNo: "CL-0951", homeBranchId: "b3", joinedAt: day(-7, 18, 30), keyFob: "KF-GC-0215", photo: null,
      membership: { packageId: "pk23", package: "Premium PT 3 Months · 36 Sessions · Membership (included)", saleType: "Paid", start: day(-7), end: day(83), price: 8500,
        discount: 0, discountReason: null, finalPrice: 8500, salesRepUserId: null, soldByUserId: "u10", premium: true, freeItems: [] },
      note: "STORY (#137 J): Rahul (SE) calls -> rescheduled -> couldn't call -> asks Meera (MXM) for a quote -> Meera books the PT trial with Sanjay + quote -> Rahul converts" },
    { id: "p51", kind: "Client", name: "Suresh Menon", cc: "+91", mobile: "90000 01291", email: "suresh.menon@example.com",
      gender: "Male", birthDate: "1984-06-21", ffId: "FF-20811", source: "Referral", temperature: "Warm", stage: "Converted",
      inquiryType: "Walk-in", campaign: null, ownerUserId: "u6", branchId: "b1", remarks: null, externalId: null, createdByUserId: "u6",
      createdAt: day(-130), lastActivityAt: day(-2), clientNo: "CL-0907", homeBranchId: "b1", joinedAt: day(-120), keyFob: "KF-S31-0030", photo: null,
      membership: { packageId: "pk7", package: "Annual Membership", saleType: "Paid", start: day(-120), end: day(245), price: 24000,
        discount: 0, discountReason: null, finalPrice: 24000, salesRepUserId: "u6", freeItems: [] },
      note: "STORY (#137 J): PT trial #1 = PT trial, no quote -> No sale (System) -> PT trial #2 = quote by Sunita -> Buy PT by Priya" },
    L("p52", "Yuvraj Malhotra", "90000 01292", "b1", "u6", "Contacted", { createdAt: day(-9), lastActivityAt: day(-1), source: "Google ads", temperature: "Hot", createdByUserId: "u7",
      ownerHistory: [{ from: "u7", to: "u6", at: day(-1, 15), by: "u4", how: "askOwn" }],
      note: "STORY (#137 J): Priya (Sec 31) asked to own Arjun's Sec 65 lead -> approved by Sunita (CM) -> lead MOVED to Sec 31, Arjun's call went to Priya" }),
    L("p53", "Diya Sen", "90000 01293", "b3", "u11", "Contacted", { createdAt: day(-5), lastActivityAt: day(-1), source: "Facebook",
      note: "STORY (#137 J): Arjun (Sec 65) asked to own Pooja's lead -> REJECTED by Ritu (CM) with a reason" }),
    L("p54", "Rhea Bhatt", "90000 01294", "b2", "u7", "Lost", { createdAt: day(-12), lastActivityAt: day(-3), source: "Instagram", temperature: "Cold", lostReason: "Not interested", lostAt: day(-3, 12, 20),
      note: "STORY (#137 J): Arjun logged Not interested -> Mark as Lost? Yes" }),
    L("p55", "Ankit Rao", "90000 01295", "b2", "u7", "Negotiation", { createdAt: day(-15), lastActivityAt: day(-3), temperature: "Hot", createdByUserId: "u20",
      ownerHistory: [{ from: "u20", to: "u7", at: day(-3, 10), by: null, how: "handover" }],
      note: "STORY (#137 E/J): Ravi (SE) deactivated -> his work split: this hot lead went to Arjun (SE)" }),
    L("p56", "Sanya Kaur", "90000 01296", "b2", "u18", "Contacted", { createdAt: day(-14), lastActivityAt: day(-3), temperature: "Warm", createdByUserId: "u20",
      ownerHistory: [{ from: "u20", to: "u18", at: day(-3, 10), by: null, how: "handover" }],
      note: "STORY (#137 E/J): Ravi (SE) deactivated -> his work split: this lead went to Ritu (CM, added to the split)" })
  );

  // ---------- Payments (decisions #79–#84). payment = { total, paid, dueDate, receipts: [{ no, at, by, rows: [{ method, amount, ref, slip }] }] }
  function rc(no, at, by, rows) { return { no: no, at: at, by: by, rows: rows.map(function (r) { return { method: r[0], amount: r[1], ref: r[2] || null, slip: r[3] || null }; }) }; }
  function pay(total, dueDate, receipts) {
    var paid = 0; receipts.forEach(function (x) { x.rows.forEach(function (r) { paid += r.amount; }); });
    return { total: total, paid: paid, dueDate: dueDate || null, receipts: receipts };
  }
  function P(id) { return people.filter(function (x) { return x.id === id; })[0]; }
  // EDGE: partial membership — Annual + fob deposit ₹22,800, paid ₹16,200 by card, balance ₹6,600 due in 5 days
  P("p7").membership.payment = pay(22800, dd(5), [rc("S31-000098", day(-100), "u6", [["Card", 16200, "CARD-4471"]])]);
  // EDGE: full payment, cash
  P("p12").membership.payment = pay(24000, null, [rc("S31-000121", day(-3), "u6", [["Cash", 24000]])]);
  // EDGE: split payment cash + UPI (Quarterly ₹8,000 + fob deposit ₹1,200)
  P("p13").membership.payment = pay(9200, null, [rc("S65-000056", day(-6), "u7", [["Cash", 3000], ["UPI", 6200, "UPI-77120345"]])]);
  P("p18").membership.payment = pay(3000, null, [rc("S31-000119", day(-10), "u6", [["UPI", 3000, "UPI-60012877"]])]);
  // EDGE: partial PT — per-session price (12,000 − 0) / 12 = 1,000; paid 5,500 -> 5 sessions unlocked
  P("p18").pt = { packageId: "pk9", package: "PT 12 Sessions", price: 12000, discount: 0, finalPrice: 12000, sessions: 12, start: day(-10), end: day(79),
    salesRepUserId: "u6", payment: pay(12000, dd(7), [rc("S31-000120", day(-10), "u6", [["Cash", 5500]])]) };

  // Clients list dummy (decision #91): payments for the new clients.
  P("p19").membership.payment = pay(4200, null, [rc("S31-000101", day(-27), "u6", [["UPI", 4200, "UPI-40012001"]])]);
  P("p20").membership.payment = pay(9200, null, [rc("S65-000049", day(-78), "u7", [["Card", 9200, "CARD-5521"]])]);
  P("p21").membership.payment = pay(9200, null, [rc("GC-000024", day(-94), "u10", [["Cash", 9200]])]);
  P("p22").membership.payment = pay(4200, null, [rc("S31-000077", day(-89), "u6", [["Cash", 4200]])]);
  P("p24").membership.payment = pay(25200, null, [rc("GC-000027", day(-40), "u11", [["Card", 25200, "CARD-6610"]])]);
  // EDGE: PT 24 sessions ₹22,000, paid ₹11,000 -> per session 916.67 -> 12 of 24 unlocked; balance ₹11,000 due in 10 days
  P("p39").membership.payment = pay(9200, null, [rc("S31-000060", day(-135), "u6", [["Cash", 9200]])]);
  P("p40").membership.payment = pay(4200, null, [rc("S31-000090", day(-35), "u6", [["UPI", 4200, "UPI-40012010"]])]);
  // EDGE (#116): duplicate reference — p22's UPI ref was already used on p19's payment; staff confirmed with a reason -> flagged for Finance / CEO.
  P("p22").membership.payment.receipts.push(rc("S31-000102", day(-26), "u6", [["UPI", 0.01, "UPI-40012001"]]));
  (function (r) { r.amount = 500; r.dup = { usedOn: "S31-000101", usedAt: day(-27), personId: "p19", reason: "Same UPI paid two bills (family)", by: "u6", flagged: true }; })(P("p22").membership.payment.receipts[1].rows[0]);
  P("p22").membership.payment.total += 500; P("p22").membership.payment.paid += 500;
  P("p40").pt = { packageId: "pk9", package: "PT 12 Sessions", price: 12000, discount: 0, finalPrice: 12000, sessions: 12, start: day(-50), end: day(40),
    salesRepUserId: "u6", payment: pay(12000, null, [rc("S31-000091", day(-50), "u6", [["Card", 12000, "CARD-7710"]])]) };
  // #130 assessments: Vivaan (Sec 31) had PT trial #1 95 days ago, no sale -> "PT trial again due" (setting 90 days).
  P("p7").trials = (P("p7").trials || []).concat([{ id: "tr20", type: "PT", kind: "free", packageId: "pk19", package: "PT Trial Session", from: day(-95), to: day(-95), price: 0, paid: 0,
    branchId: "b1", bookedByUserId: "u4", bookedAt: day(-96), comment: "PT trial · strength", trainerUserId: "u8", approverUserId: null, approval: "Not needed", endedFollowUpId: null }]);
  // #138 C: package history for the Packages tab (Vivaan: 1 active + 2 past memberships + 1 past PT).
  P("p7").pastMemberships = [
    { packageId: "pk6", package: "Half-Yearly Membership", saleType: "Paid", start: day(-465), end: day(-283), price: 14000, discount: 0, finalPrice: 14000, salesRepUserId: "u6",
      payment: pay(14000, null, [rc("S31-000031", day(-465), "u6", [["UPI", 14000, "UPI-31000031"]])]) },
    { packageId: "pk5", package: "Quarterly Membership", saleType: "Paid", start: day(-190), end: day(-101), price: 8000, discount: 0, finalPrice: 8000, salesRepUserId: "u6",
      payment: pay(8000, null, [rc("S31-000064", day(-190), "u6", [["Cash", 8000, null]])]) }];
  P("p7").pastPts = [
    { packageId: "pk9", package: "PT 12 Sessions", price: 12000, discount: 0, finalPrice: 12000, sessions: 12, start: day(-300), end: day(-210), trainerUserId: "u8",
      payment: pay(12000, null, [rc("S31-000047", day(-300), "u6", [["UPI", 12000, "UPI-31000047"]])]) }];
  P("p24").pt = { packageId: "pk10", package: "PT 24 Sessions", price: 22000, discount: 0, finalPrice: 22000, sessions: 24, start: day(-40), end: day(140),
    salesRepUserId: "u13", trainerUserId: "u13", soldByUserId: "u11", quoteId: "q4", payment: pay(22000, dd(10), [rc("GC-000028", day(-40), "u11", [["UPI", 11000, "UPI-40012003"]])]) };
  // #136: Zoya's PT trial #1 (PT trial with Sanjay, booked by Meera) -> quote q4 -> billed = Converted.
  P("p24").trials = [{ id: "tr30", type: "PT", kind: "free", packageId: "pk19", package: "PT Trial Session", from: day(-46), to: day(-46), price: 0, paid: 0,
    branchId: "b3", bookedByUserId: "u9", bookedAt: day(-47), comment: "PT trial · strength", trainerUserId: "u13", approverUserId: null, approval: "Not needed", endedFollowUpId: "sold" }];   // "sold": quote billed the same day, no Trial ended follow-up

  // #137 J payments + PT for the stories.
  P("p50").membership.payment = pay(8500, null, [rc("GC-000033", day(-7, 18, 30), "u10", [["UPI", 65000, "UPI-50012990"]])]);
  P("p50").membership.payment.paid = 8500;
  P("p50").pt = { packageId: "pk23", package: "Premium PT 3 Months · 36 Sessions · PT (included)", premium: true, price: 56500, discount: 0, finalPrice: 56500, sessions: 36,
    start: day(-7), end: day(83), salesRepUserId: "u13", trainerUserId: "u13", soldByUserId: "u10", quoteId: "q5",
    payment: { total: 56500, paid: 56500, dueDate: null, receipts: [] } };
  P("p50").trials = [{ id: "tr50", type: "PT", kind: "free", packageId: "pk19", package: "PT Trial Session", from: day(-10), to: day(-10), price: 0, paid: 0,
    branchId: "b3", bookedByUserId: "u9", bookedAt: day(-10, 9), comment: "Weight loss · mornings", trainerUserId: "u13", approverUserId: null, approval: "Not needed", endedFollowUpId: "sold" }];
  P("p51").membership.payment = pay(24000, null, [rc("S31-000070", day(-120), "u6", [["Card", 24000, "CARD-8120"]])]);
  P("p51").trials = [{ id: "tr51", type: "PT", kind: "free", packageId: "pk19", package: "PT Trial Session", from: day(-40), to: day(-40), price: 0, paid: 0,
    branchId: "b1", bookedByUserId: "u4", bookedAt: day(-41), comment: "Back pain · light strength", trainerUserId: "u8", approverUserId: null, approval: "Not needed", endedFollowUpId: "none" }];
  P("p51").assessClosed = { 1: day(-39, 2) };   // PT trial #1 closed No sale by the nightly job (logged below)
  P("p51").pt = { packageId: "pk9", package: "PT 12 Sessions", price: 12000, discount: 0, finalPrice: 12000, sessions: 12, start: day(-2), end: day(88),
    salesRepUserId: "u8", trainerUserId: "u8", soldByUserId: "u6", quoteId: "q6", payment: pay(12000, null, [rc("S31-000122", day(-2), "u6", [["UPI", 12000, "UPI-51012001"]])]) };


  // ---------- #140 Part 11: PT trial rounds, trials with days, forms, interests, sessions (one person per case) ----------
  function C(id, name, mob, branchId, owner, ffId, fob, joined, extra) {
    return Object.assign({ id: id, kind: "Client", name: name, cc: "+91", mobile: mob, email: name.split(" ")[0].toLowerCase() + "@example.com", gender: null, birthDate: null,
      ffId: ffId, source: "Walk-in", temperature: "Warm", stage: "Converted", inquiryType: "Walk-in", campaign: null, ownerUserId: owner, branchId: branchId, remarks: null,
      externalId: null, createdAt: day(joined - 5), lastActivityAt: day(-1), clientNo: "CL-" + (1100 + Number(id.slice(1))), homeBranchId: branchId, joinedAt: day(joined), keyFob: fob, photo: null,
      membership: { packageId: "pk7", package: "Annual Membership", saleType: "Paid", start: day(joined), end: day(joined + 364), price: 24000, discount: 0, discountReason: null, finalPrice: 24000, salesRepUserId: owner,
        payment: pay(24000, null, [rc(branchId === "b3" ? "GC-0001" + id.slice(1) : "S65-0001" + id.slice(1), day(joined), owner, [["UPI", 24000, "UPI-7" + id.slice(1) + "0001"]])]) } }, extra || {});
  }
  function TD(n0, count, slot) { var out = []; for (var i = 0; i < count; i++) out.push({ date: dd(n0 + i), slot: slot }); return out; }
  function PTT(id, n0, count, trainer, slot, pkg, extra) {
    var paid = pkg === "pk20";
    return Object.assign({ id: id, type: "PT", kind: paid ? "paid" : "free", packageId: pkg, package: paid ? "PT Trial · 3 Sessions" : "PT Trial Session", from: day(n0, 6), to: day(n0 + count - 1, 21),
      price: paid ? 1500 : 0, paid: paid ? 1500 : 0, branchId: "b3", bookedByUserId: "u9", bookedAt: day(n0 - 1), comment: "PT trial", trainerUserId: trainer, approverUserId: null,
      approval: "Not needed", endedFollowUpId: null, slot: slot, days: TD(n0, count, slot) }, extra || {});
  }
  people.push(
    C("p60", "Kiran Rao", "90000 01300", "b3", "u10", "FF-30160", "KF-GC-0260", -60, { trials: [PTT("tr60", 1, 3, "u13", "07:00", "pk20")],
      note: "STORY (#140 A): Trial booked (starts tomorrow, 3 days, same slot) after Rahul's PT interest" }),
    C("p61", "Meghna Pillai", "90000 01301", "b3", "u10", "FF-30161", "KF-GC-0261", -80, { trials: [PTT("tr61", -1, 3, "u13", "18:00", "pk20")],
      note: "STORY (#140 A, F): Trial running · Day 2 of 3 (day 1 attended, logged)" }),
    C("p62", "Rohan Desai", "90000 01302", "b3", "u11", "FF-30162", "KF-GC-0262", -40, { trials: [PTT("tr62", -1, 1, "u13", "08:00", "pk19")],
      note: "STORY (#140 A, G): Form pending (trial yesterday, attended, no fitness form yet)" }),
    C("p63", "Isha Batra", "90000 01303", "b3", "u11", "FF-30163", "KF-GC-0263", -30, { trials: [PTT("tr63", -1, 1, "u13", "19:00", "pk19")],
      note: "STORY (#140 A, C): Assessed (form done, package suggested) -> Ready to quote" }),
    C("p64", "Varun Sethi", "90000 01304", "b2", "u7", "FF-20164", "KF-S65-0264", -90, { trials: [Object.assign(PTT("tr64", -40, 1, "u15", "07:00", "pk19"), { branchId: "b2", bookedByUserId: "u14" })],
      note: "STORY (#140 H): No sale by MXM (Price too high) 35 days ago -> PT trial again due (30 days)" }),
    C("p65", "Tanvi Kulkarni", "90000 01305", "b2", "u7", "FF-20165", "KF-S65-0265", -50, { trials: [Object.assign(PTT("tr65", -5, 3, "u15", "18:00", "pk20"), { branchId: "b2", bookedByUserId: "u14" })],
      note: "STORY (#140 F): all 3 trial days 'Client didn't come' -> trial ends -> No sale · Trial not attended" }),
    C("p66", "Aman Gill", "90000 01306", "b3", "u10", "FF-30166", "KF-GC-0266", -100, { trials: [PTT("tr66", -6, 1, "u13", "06:00", "pk19")],
      note: "STORY (#140 C, H): Quote sent, expires tomorrow -> Quotes expiring" }),
    L("p67", "Neeraj Bhatt", "90000 01307", "b3", "u10", "Contacted", { createdAt: day(-6), lastActivityAt: day(0), source: "Instagram", temperature: "Hot",
      note: "STORY (#140 B): PT interest sent today by Rahul (Client asked · Morning)" }),
    C("p68", "Sameer Khan", "90000 01308", "b3", "u11", "FF-30168", "KF-GC-0268", -120, {
      note: "STORY (#140 B): PT interest yesterday (Renewal talk) + an older one DECLINED by Meera with a reason" }),
    C("p69", "Ritika Jain", "90000 01309", "b3", "u19", "FF-30169", "KF-GC-0269", -70, {
      note: "STORY (#140 B, C): PT interest pending for 4 days (age shown)" })
  );
  // CreatedBy never changes; Owner is changeable (history kept); Sales rep is per sale line (decision #36).
  people.forEach(function (p) {
    if (!("createdByUserId" in p)) p.createdByUserId = p.synced ? null : p.ownerUserId;  // Meta sync: created by the system
    if (!p.ownerHistory) p.ownerHistory = [];
    if (!p.trials) p.trials = [];
  });

  // Used by the quick lead modal to demo the live duplicate check.
  // Decision #19: same branch -> name + "Open profile"; other branch -> branch + owner first name + "Request access".
  var duplicateMobileAttempts = [
    { cc: "+91", mobile: "90000 01234", matchesPersonId: "p1",
      note: "EDGE (same branch, viewing Sec 31): 'Already exists: Aarav Patel' + Open profile" },
    { cc: "+91", mobile: "90000 01244", matchesPersonId: "p11",
      note: "EDGE (other branch): 'Already exists in Golf Course · Owner: Pooja' + Request access" }
  ];

  var followUps = [
    { id: "f1", personId: "p1", type: "Call", dueDate: dd(-2), dueTime: "17:00", ownerUserId: "u6", status: "Open", outcome: null, note: "Send price for quarterly" },
    { id: "f2", personId: "p4", type: "WhatsApp", dueDate: dd(0), dueTime: "16:00", ownerUserId: "u6", status: "Open", outcome: null, note: "Share batch timings" },
    { id: "f20", personId: "p7", type: "Payment expected", dueDate: dd(5), dueTime: null, ownerUserId: "u6", status: "Open", outcome: null, note: "Balance ₹6,600" },
    { id: "f21", personId: "p18", type: "Payment expected", dueDate: dd(7), dueTime: null, ownerUserId: "u6", status: "Open", outcome: null, note: "PT balance ₹6,500" },
    { id: "f3", personId: "p5", type: "Visit", dueDate: dd(2), dueTime: "18:00", ownerUserId: "u6", status: "Open", outcome: null, note: "End of free trial — discuss plans" },
    { id: "f4", personId: "p9", type: "Call", dueDate: dd(0), dueTime: "12:00", ownerUserId: "u10", status: "Open", outcome: null, note: null },
    { id: "f5", personId: "p10", type: "Call", dueDate: dd(3), dueTime: null, ownerUserId: "u7", status: "Open", outcome: null, note: null },
    { id: "f9", personId: "p11", type: "Visit", dueDate: dd(1), dueTime: "18:00", ownerUserId: "u11", status: "Open", outcome: null, note: null },
    { id: "f6", personId: "p1", type: "Call", dueDate: dd(-5), dueTime: "11:00", ownerUserId: "u6", status: "Done", outcome: "Interested", note: "First call after the walk-in", outcomeNote: "Asked about quarterly price", doneAt: day(-5, 11, 20), nextId: "f1" },
    { id: "f7", personId: "p3", type: "Call", dueDate: dd(-20), dueTime: "11:00", ownerUserId: "u7", status: "Done", outcome: "Not interested", note: "Too expensive", doneAt: day(-20, 11, 10) },
    { id: "f8", personId: "p2", type: "Call", dueDate: dd(-5), dueTime: "10:00", ownerUserId: "u6", status: "Cancelled", outcome: null, note: null, cancelledAt: day(-6, 9), cancelReason: "Duplicate entry" },
    { id: "f10", personId: "p4", type: "Call", dueDate: dd(-35), dueTime: "12:00", ownerUserId: "u6", status: "Done", outcome: "Call later", note: "Busy with exams", doneAt: day(-35, 12, 5) },
    { id: "f11", personId: "p6", type: "Trial visit", dueDate: dd(-4), dueTime: "10:00", ownerUserId: "u7", status: "Done", outcome: "Interested", note: "Liked the trainers", doneAt: day(-4, 10, 30) },
    { id: "f11b", personId: "p6", type: "Visit", dueDate: dd(3), dueTime: "18:00", ownerUserId: "u7", status: "Open", outcome: null, note: "Last trial day · talk about Quarterly" },
    { id: "f11c", personId: "p23", type: "Trial ended", dueDate: dd(-3), dueTime: null, ownerUserId: "u7", status: "Open", outcome: null, note: "Trial ended · ask about joining", bySystem: true },
    { id: "f25", personId: "p25", type: "Visit", dueDate: dd(1), dueTime: "19:00", ownerUserId: "u6", status: "Open", outcome: null, note: "After the PT trial · talk packages" },
    { id: "f26", personId: "p26", type: "Call", dueDate: dd(2), dueTime: null, ownerUserId: "u6", status: "Open", outcome: null, note: "Offer a PT trial session" },
    { id: "f27", personId: "p27", type: "Visit", dueDate: dd(11), dueTime: "18:00", ownerUserId: "u10", status: "Open", outcome: null, note: "Last day of the paid trial" },
    { id: "f13", personId: "p15", type: "Call", dueDate: dd(-1), dueTime: "12:00", ownerUserId: "u7", status: "Open", outcome: null, note: "Wants weekend batch" },
    { id: "f14", personId: "p16", type: "Visit", dueDate: dd(-4), dueTime: "18:00", ownerUserId: "u10", status: "Open", outcome: null, note: null },
    { id: "f15", personId: "p17", type: "WhatsApp", dueDate: dd(-1), dueTime: null, ownerUserId: "u6", status: "Open", outcome: null, note: "Send couple PT details" },
    { id: "f12", personId: "p7", type: "Call", dueDate: dd(7), dueTime: "11:00", ownerUserId: "u6", status: "Open", outcome: null, note: "Check how training is going" },
    // Ownership (#97-#100). ownerUserId = the lead owner the follow-up comes from; assignedToUserId = who does it (default = owner).
    { id: "f28", personId: "p28", type: "Call", dueDate: dd(1), dueTime: "17:00", ownerUserId: "u10", assignedToUserId: "u6", status: "Open", outcome: null, note: "Lives near Sec 31 · invite for a visit", createdAt: day(-1) },
    { id: "f29", personId: "p29", type: "Call", dueDate: dd(-2), dueTime: "12:00", ownerUserId: "u7", assignedToUserId: "u6", status: "Done", outcome: "Interested", note: "Asked about Sec 31 timings", createdAt: day(-4), doneAt: day(-2, 12, 20) },
    { id: "f29b", personId: "p29", type: "WhatsApp", dueDate: dd(2), dueTime: null, ownerUserId: "u7", status: "Open", outcome: null, note: "Send Sec 65 batch list", createdAt: day(-2) },
    { id: "f30", personId: "p30", type: "Call", dueDate: dd(-6), dueTime: "11:00", ownerUserId: "u6", status: "Open", outcome: null, note: "Price discussion", createdAt: day(-9) },
    { id: "f31", personId: "p31", type: "Call", dueDate: dd(-8), dueTime: null, ownerUserId: "u6", status: "Open", outcome: null, note: null, createdAt: day(-12) },
    { id: "f32", personId: "p32", type: "Call", dueDate: dd(-9), dueTime: null, ownerUserId: "u6", status: "Open", outcome: null, note: "Before the trial", createdAt: day(-14) },
    { id: "f33", personId: "p33", type: "Call", dueDate: dd(-10), dueTime: null, ownerUserId: "u7", status: "Open", outcome: null, note: "Moved from Vikram today", createdAt: day(-15) },
    { id: "f34", personId: "p34", type: "Call", dueDate: dd(2), dueTime: null, ownerUserId: "u7", status: "Open", outcome: null, note: "Arjun keeps in touch", createdAt: day(-1) },
    { id: "f35", personId: "p35", type: "Call", dueDate: dd(1), dueTime: "12:00", ownerUserId: "u4", status: "Open", outcome: null, note: null, createdAt: day(-2) },
    { id: "f36", personId: "p36", type: "Call", dueDate: dd(-8), dueTime: null, ownerUserId: "u5", status: "Closed by system", closeReason: "Released (inactive)", closedAt: day(-1), outcome: null, note: null, createdAt: day(-12) },
    { id: "f38", personId: "p38", type: "Visit", dueDate: dd(1), dueTime: "18:00", ownerUserId: "u6", status: "Open", outcome: null, note: "Couple membership", createdAt: day(-1) },
    { id: "f38b", personId: "p38", type: "Call", dueDate: dd(3), dueTime: null, ownerUserId: "u6", assignedToUserId: "u7", status: "Open", outcome: null, note: "Arjun: Sec 65 timings for his wife", createdAt: day(-1) },
    // ---- #137 J: stories so every role shows up in a timeline ----
    // Nandini (p50): SE calls -> reschedule -> couldn't call -> asks MXM for a quote -> MXM trial + quote -> SE converts.
    { id: "f50a", personId: "p50", type: "Call", dueDate: dd(-19), dueTime: "11:00", ownerUserId: "u10", status: "Done", outcome: "Interested", outcomeId: "fo1", note: "First call after the Instagram enquiry",
      outcomeNote: "Wants to lose 8 kg before her wedding", doneAt: day(-19, 11, 20), doneByUserId: "u10", nextId: "f50b", nextKind: "next", createdAt: day(-20), createdByUserId: "u10" },
    { id: "f50b", personId: "p50", type: "Call", dueDate: dd(-16), dueTime: "17:00", ownerUserId: "u10", status: "Done", outcome: "Call later", outcomeId: "fo2", note: "Share the trainer options",
      outcomeNote: "Travelling this week, call after Thursday", doneAt: day(-13, 12, 10), doneByUserId: "u10", nextId: "f50c", nextKind: "reschedule", createdAt: day(-19, 11, 20), createdByUserId: "u10" },
    { id: "f50c", personId: "p50", type: "Call", dueDate: dd(-12), dueTime: "11:00", ownerUserId: "u10", status: "Done", outcome: "Couldn't call", outcomeId: "fo7", note: "Share the trainer options",
      outcomeNote: "Network down at the front desk", doneAt: day(-12, 11, 5), doneByUserId: "u10", nextId: "f50d", nextKind: "reschedule", rescheduledFromId: "f50b", createdAt: day(-13, 12, 10), createdByUserId: "u10" },
    { id: "f50d", personId: "p50", type: "Call", dueDate: dd(-11), dueTime: "11:00", ownerUserId: "u10", status: "Done", outcome: "Will visit", outcomeId: "fo3", note: "Share the trainer options",
      outcomeNote: "Wants a PT trial first · asked Meera for a quote", doneAt: day(-11, 11, 15), doneByUserId: "u10", nextId: "f50e", nextKind: "next", rescheduledFromId: "f50c", createdAt: day(-12, 11, 5), createdByUserId: "u10" },
    { id: "f50e", personId: "p50", type: "Visit", dueDate: dd(-7), dueTime: "18:00", ownerUserId: "u10", status: "Closed by system", closeReason: "Client converted", closedAt: day(-7, 18, 40), outcome: null, note: "Bill the quote at the visit", createdAt: day(-11, 11, 15), createdByUserId: "u10" },
    // Rhea (p54): Not interested -> marked Lost by the owner Arjun.
    { id: "f54", personId: "p54", type: "Call", dueDate: dd(-3), dueTime: "12:00", ownerUserId: "u7", status: "Done", outcome: "Not interested", outcomeId: "fo4", note: "Follow up on the Quarterly price",
      outcomeNote: "Joined a gym near her office", doneAt: day(-3, 12, 15), doneByUserId: "u7", createdAt: day(-6), createdByUserId: "u7" },
    // Manager Close (#137 C): Sunita (CM) closed Priya's duplicate follow-up on Dev; Priya was notified.
    { id: "f44c", personId: "p38", type: "WhatsApp", dueDate: dd(1), dueTime: null, ownerUserId: "u6", status: "Closed", closedByUserId: "u4", closedAt: day(-1, 16), closeReason: "Duplicate of the call follow-up", outcome: null, note: "Send the batch list", createdAt: day(-2), createdByUserId: "u6" },
    // Ravi (u20, deactivated 3 days ago): open follow-ups moved with the leads, same date.
    { id: "f55", personId: "p55", type: "Call", dueDate: dd(1), dueTime: "11:00", ownerUserId: "u7", assignedToUserId: "u7", status: "Open", outcome: null, note: "Hot · price for Annual", createdAt: day(-6), createdByUserId: "u20" },
    { id: "f56", personId: "p56", type: "Visit", dueDate: dd(2), dueTime: "18:00", ownerUserId: "u18", assignedToUserId: "u18", status: "Open", outcome: null, note: "Gym tour with her sister", createdAt: day(-5), createdByUserId: "u20" },
    // Yuvraj (p52): moved to Sec 31 on Priya's approved Ask to own; Arjun's open call went to Priya with the same date.
    { id: "f52", personId: "p52", type: "Call", dueDate: dd(2), dueTime: "12:00", ownerUserId: "u6", assignedToUserId: "u6", status: "Open", outcome: null, note: "Lives near Sec 31 · invite for a visit", createdAt: day(-4), createdByUserId: "u7" },
    { id: "f53", personId: "p53", type: "Visit", dueDate: dd(1), dueTime: "19:00", ownerUserId: "u11", status: "Open", outcome: null, note: "Visit booked by Pooja", createdAt: day(-2), createdByUserId: "u11" }
  ];

  var workTasks = [  // WorkTask (staff work, decision #6)
    { id: "t1", title: "Collect ID proof copy", assignedUserId: "u6", dueAt: day(-1, 18), priority: "High", personId: "p7", status: "Open", note: null },
    { id: "t2", title: "Prepare Diwali offer flyer", assignedUserId: "u5", dueAt: day(0, 17), priority: "Medium", personId: null, status: "Open", note: null },
    { id: "t3", title: "Assign trainer for trial", assignedUserId: "u8", dueAt: day(1, 9), priority: "Critical", personId: "p5", status: "Open", note: "Morning slot" },
    { id: "t4", title: "Call back about locker", assignedUserId: "u7", dueAt: day(-3, 12), priority: "Low", personId: "p6", status: "Done", note: null },
    { id: "t6", title: "Print welcome kit for Rohit", assignedUserId: "u6", dueAt: day(0, 15), priority: "Medium", personId: "p12", status: "Open", note: null },
    { id: "t7", title: "Check fob stock count", assignedUserId: "u4", dueAt: day(0, 12), priority: "High", personId: null, status: "Open", note: null },
    { id: "t5", title: "Update brochure stock", assignedUserId: "u9", dueAt: day(2, 12), priority: "Low", personId: null, status: "Cancelled", note: null },
    { id: "t8", title: "Send Meghna the offer PDF", assignedUserId: "u6", dueAt: day(-7, 12), priority: "Low", personId: "p31", status: "Open", note: null },
    { id: "t9", title: "Return Sana's ID copy", assignedUserId: "u5", dueAt: day(2, 12), priority: "Medium", personId: "p37", status: "Open", note: "Lost lead, open task" },
    { id: "t10", title: "Share Dev's diet plan", assignedUserId: "u6", dueAt: day(2, 15), priority: "Low", personId: "p38", status: "Open", note: null }
  ];

  // Human-language timeline events.
  var timeline = [
    // "Lead created" and finished/cancelled follow-ups are generated from people + followUps, not stored here.
    { personId: "p1", at: day(-4), kind: "note", text: "Priya noted: wants morning batch, 6–7 am", by: "u6" },
    // ---- #137 J stories ----
    { personId: "p50", at: day(-11, 11, 30), kind: "milestone", text: "Rahul asked Meera for a PT quote · weight loss, mornings", by: "u10" },
    { personId: "p50", at: day(-10, 9), kind: "milestone", text: "PT trial #1 started · PT trial with Sanjay", by: "u9" },
    { personId: "p50", at: day(-10, 18), kind: "milestone", text: "Quote sent (PT trial #1) · Premium PT 3 Months · 36 Sessions · ₹65,000 · valid till " + dd(-2).slice(8) + " " + new Date(dd(-2) + "T12:00").toLocaleDateString("en-IN", { month: "short" }), by: "u9" },
    { personId: "p50", at: day(-8, 10), kind: "note", text: "Anita noted: good story for the Golf Course team meeting", by: "u2" },
    { personId: "p50", at: day(-7, 18, 30), kind: "milestone", text: "Converted to Client · Premium PT 3 Months · 36 Sessions · ₹65,000", by: "u10" },
    { personId: "p50", at: day(-7, 18, 31), kind: "milestone", text: "Payment ₹65,000 received · UPI ₹65,000 · receipt GC-000033 · paid in full", by: "u10" },
    { personId: "p50", at: day(-7, 18, 32), kind: "milestone", text: "PT trial #1 · Converted", by: "u10" },
    { personId: "p51", at: day(-41), kind: "milestone", text: "PT trial #1 started · PT trial with Deepak", by: "u4" },
    { personId: "p51", at: day(-39, 2), kind: "milestone", text: "PT trial #1 · No sale · trial ended without a quote", by: null },
    { personId: "p51", at: day(-5), kind: "milestone", text: "Quote sent (PT trial #2) · PT 12 Sessions · ₹12,000 · no trial", by: "u4" },
    { personId: "p51", at: day(-2), kind: "milestone", text: "Bought PT · PT 12 Sessions · ₹12,000 · paid in full", by: "u6" },
    { personId: "p51", at: day(-2, 11, 1), kind: "milestone", text: "PT trial #2 · Converted", by: "u6" },
    { personId: "p52", at: day(-2, 17), kind: "milestone", text: "Priya asked to own this lead · waiting for approval", by: "u6" },
    { personId: "p52", at: day(-1, 15), kind: "milestone", text: "Sunita approved Priya's Ask to own · moved from Sec 65 to Sec 31", by: "u4" },
    { personId: "p52", at: day(-1, 15, 1), kind: "milestone", text: "Owner changed from Arjun to Priya by Sunita", by: "u4",
      change: { from: "u7", to: "u6", reason: "askOwn", choice: "move", fuIds: ["f52"], moved: { from: "b2", to: "b1" } } },
    { personId: "p53", at: day(-2, 12), kind: "milestone", text: "Arjun asked to own this lead · waiting for approval", by: "u7" },
    { personId: "p53", at: day(-1, 10), kind: "milestone", text: "Ritu rejected Arjun's Ask to own · Pooja is already in touch, visit booked", by: "u18" },
    { personId: "p54", at: day(-3, 12, 20), kind: "milestone", text: "Marked as Lost · Not interested", by: "u7" },
    { personId: "p41", at: day(-2, 16), kind: "milestone", text: "Owner changed from Ritu to Arjun by Vikram", by: "u3",
      change: { from: "u18", to: "u7", reason: "BulkChange", choice: null, fuIds: [], bulk: 2 } },
    { personId: "p10", at: day(-2, 16), kind: "milestone", text: "Owner changed from Ritu to Arjun by Vikram", by: "u3",
      change: { from: "u18", to: "u7", reason: "BulkChange", choice: null, fuIds: [], bulk: 2 } },
    { personId: "p55", at: day(-3, 10), kind: "milestone", text: "System moved this lead from Ravi SE to Arjun SE · because Ravi was deactivated", by: null, handover: { from: "u20", to: "u7" } },
    { personId: "p56", at: day(-3, 10), kind: "milestone", text: "System moved this lead from Ravi SE to Ritu CM · because Ravi was deactivated", by: null, handover: { from: "u20", to: "u18" } },
    { personId: "p1", at: day(-3), kind: "whatsapp", text: "Priya sent WhatsApp · quarterly price list", by: "u6" },
    { personId: "p2", at: day(-5, 15), kind: "note", text: "Priya noted: saw our Instagram reel, asked about Zumba", by: "u6" },
    { personId: "p3", at: day(-20, 11, 15), kind: "milestone", text: "Marked as Lost · Price high", by: "u7" },
    { personId: "p4", at: day(-30), kind: "milestone", text: "Marked as Lost · Timing issue", by: "u6" },
    { personId: "p4", at: day(-1), kind: "milestone", text: "Re-opened by Priya Sharma", by: "u6" },
    { personId: "p4", at: day(-1, 12), kind: "note", text: "Priya noted: exams over, wants evening batch", by: "u6" },
    { personId: "p5", at: day(-40), kind: "milestone", text: "Free membership trial booked · Free Trial · approval asked from Karan", by: "u6" },
    { personId: "p5", at: day(-39), kind: "milestone", text: "Trial approval · Rejected by Karan · Second visit without a plan", by: "u5" },
    { personId: "p5", at: day(-1), kind: "milestone", text: "Free membership trial booked · Free Trial · 2nd trial · approval asked from Karan", by: "u6" },
    { personId: "p25", at: day(-1), kind: "milestone", text: "Free membership trial booked · Free Trial · approval asked from Karan", by: "u6" },
    { personId: "p25", at: day(-1), kind: "milestone", text: "Free PT trial booked · PT Trial Session · approval asked from Karan", by: "u6" },
    { personId: "p25", at: day(-1), kind: "milestone", text: "Trial approval · Approved by Karan", by: "u5" },
    { personId: "p27", at: day(-3), kind: "milestone", text: "Paid membership trial booked · Trial Paid 15 Days · ₹1,500 paid in full · no approver available at Golf Course", by: "u10" },
    { personId: "p6", at: day(-2), kind: "milestone", text: "Paid trial booked · Trial Paid 7 Days · ₹800 paid in full (UPI)", by: "u7" },
    { personId: "p23", at: day(-10), kind: "milestone", text: "Paid trial booked · Trial Paid 7 Days · ₹800 paid in full (UPI)", by: "u7" },
    { personId: "p23", at: day(-4), kind: "milestone", text: "Paid trial ended · no membership yet", by: null },
    { personId: "p7", at: day(-100), kind: "milestone", text: "Converted to Client · Annual Membership · key fob KF-S31-0012", by: "u6" },
    { personId: "p7", at: day(-7), kind: "note", text: "Priya noted: asked about PT sessions for next month", by: "u6" },
    { personId: "p8", at: day(0, 8, 15), kind: "milestone", text: "Lead received from Meta · waiting for an owner" },
    { personId: "p10", at: day(-1), kind: "whatsapp", text: "Arjun sent WhatsApp · price list", by: "u7" },
    { personId: "p28", at: day(-1), kind: "milestone", text: "Rahul set a follow-up for Priya (Sec 31) · Call", by: "u10" },
    { personId: "p33", at: day(0, 9), kind: "milestone", text: "Owner changed from Vikram to Arjun by Vikram · 1 open item moved", by: "u3",
      change: { from: "u3", to: "u7", reason: "Assigned", choice: "move", fuIds: ["f33"] } },
    { personId: "p34", at: day(-1), kind: "milestone", text: "Moved Sec 65 \u2192 Sec 31 by Arjun · lives in Sec 31 now", by: "u7" },
    { personId: "p35", at: day(-2), kind: "milestone", text: "Taken by Sunita", by: "u4" },
    { personId: "p36", at: day(-1), kind: "milestone", text: "Released to Unassigned · no follow-up for 7 days (was Karan SM)", by: null },
    { personId: "p37", at: day(-10), kind: "milestone", text: "Marked as Lost · Timing issue", by: "u5" }
  ];

  // ---------- Masters (decisions #49–#56) ----------
  // GST 2.0 (#144): fixed slabs. Every package and item has its own gstRate (one of these). No other rates in logic.
  // Defaults: services (membership, PT, paid trial, add-ons) 5%; accessories 18%; key fob deposit 18% (#145, was 0% until 1 Dec 2026);
  // 40% is in the list but used by nothing by default. Each package / item keeps a gstHistory (rate, from, who, when); gstRate = the rate valid today.
  var gstSlabs = [0, 5, 18, 40];
  var membershipSubTypes = ["Regular", "Student", "Corporate"];   // admin list ("Premium" removed, decision #92)
  var ptSubTypes = ["One-on-one", "Group"];                                     // admin list
  var addOnKinds = ["Transfer"];                                                // fixed in code

  // ONE item list: accessories, free items and the key fob (decision #53).
  // sellingPrice is incl. GST and admin-only. Key fob sellingPrice = refundable deposit.
  var items = [
    { id: "it1", name: "Key fob",        kind: "Key fob",   costPrice: 150, sellingPrice: 1200, gstRate: 18, active: true },
    { id: "it2", name: "T-shirt",        kind: "Accessory", costPrice: 220, sellingPrice: 599,  gstRate: 18, active: true },
    { id: "it3", name: "Shaker bottle",  kind: "Accessory", costPrice: 120, sellingPrice: 349,  gstRate: 18, active: true },
    { id: "it4", name: "Gym towel",      kind: "Accessory", costPrice: 90,  sellingPrice: 249,  gstRate: 18, active: true },
    { id: "it5", name: "Gym bag",        kind: "Accessory", costPrice: 450, sellingPrice: 1199, gstRate: 18, active: false },
    // #141: long list so the bill's "+ Add item" picker can be checked with many items.
    { id: "it6",  name: "Gym gloves",             kind: "Accessory", costPrice: 180,  sellingPrice: 499,  gstRate: 18, active: true },
    { id: "it7",  name: "Resistance band set",    kind: "Accessory", costPrice: 260,  sellingPrice: 749,  gstRate: 18, active: true },
    { id: "it8",  name: "Skipping rope",          kind: "Accessory", costPrice: 70,   sellingPrice: 199,  gstRate: 18, active: true },
    { id: "it9",  name: "Yoga mat",               kind: "Accessory", costPrice: 380,  sellingPrice: 999,  gstRate: 18, active: true },
    { id: "it10", name: "Lifting belt",           kind: "Accessory", costPrice: 650,  sellingPrice: 1799, gstRate: 18, active: true },
    { id: "it11", name: "Wrist wraps",            kind: "Accessory", costPrice: 120,  sellingPrice: 349,  gstRate: 18, active: true },
    { id: "it12", name: "Steel water bottle 1 L", kind: "Accessory", costPrice: 210,  sellingPrice: 549,  gstRate: 18, active: true },
    { id: "it13", name: "Whey protein 1 kg",      kind: "Accessory", costPrice: 1900, sellingPrice: 2899, gstRate: 18, active: true },
    { id: "it14", name: "Protein bar (box of 6)", kind: "Accessory", costPrice: 360,  sellingPrice: 540,  gstRate: 18, active: true },
    { id: "it15", name: "Foam roller",            kind: "Accessory", costPrice: 420,  sellingPrice: 1099, gstRate: 18, active: true },
    { id: "it16", name: "Knee sleeves (pair)",    kind: "Accessory", costPrice: 520,  sellingPrice: 1399, gstRate: 18, active: true },
    { id: "it17", name: "Padlock",                kind: "Accessory", costPrice: 90,   sellingPrice: 249,  gstRate: 18, active: true }
  ];
  // Accessory stock per branch (key fobs are tracked one by one in keyFobs).
  var itemStock = [
    { itemId: "it2", branchId: "b1", qty: 0 },   // EDGE: T-shirt out of stock at Sec 31 (free item -> "Pending issue")
    { itemId: "it2", branchId: "b2", qty: 14 },
    { itemId: "it2", branchId: "b3", qty: 6 },
    { itemId: "it3", branchId: "b1", qty: 25 },
    { itemId: "it3", branchId: "b2", qty: 0 },   // EDGE: accessory with 0 stock
    { itemId: "it4", branchId: "b1", qty: 40 },
    { itemId: "it4", branchId: "b3", qty: 12 },
    // #141 long list: stock varies by branch; some 0 to show "Out of stock" in the picker.
    { itemId: "it6", branchId: "b1", qty: 18 },  { itemId: "it6", branchId: "b2", qty: 9 },   { itemId: "it6", branchId: "b3", qty: 4 },
    { itemId: "it7", branchId: "b1", qty: 7 },   { itemId: "it7", branchId: "b2", qty: 0 },   { itemId: "it7", branchId: "b3", qty: 5 },
    { itemId: "it8", branchId: "b1", qty: 30 },  { itemId: "it8", branchId: "b2", qty: 22 },  { itemId: "it8", branchId: "b3", qty: 15 },
    { itemId: "it9", branchId: "b1", qty: 6 },   { itemId: "it9", branchId: "b2", qty: 3 },   { itemId: "it9", branchId: "b3", qty: 0 },
    { itemId: "it10", branchId: "b1", qty: 2 },  { itemId: "it10", branchId: "b2", qty: 4 },
    { itemId: "it11", branchId: "b1", qty: 24 }, { itemId: "it11", branchId: "b2", qty: 10 }, { itemId: "it11", branchId: "b3", qty: 8 },
    { itemId: "it12", branchId: "b1", qty: 15 }, { itemId: "it12", branchId: "b2", qty: 12 }, { itemId: "it12", branchId: "b3", qty: 9 },
    { itemId: "it13", branchId: "b1", qty: 5 },  { itemId: "it13", branchId: "b2", qty: 0 },  { itemId: "it13", branchId: "b3", qty: 3 },
    { itemId: "it14", branchId: "b1", qty: 40 }, { itemId: "it14", branchId: "b2", qty: 25 }, { itemId: "it14", branchId: "b3", qty: 20 },
    { itemId: "it15", branchId: "b1", qty: 0 },  { itemId: "it15", branchId: "b2", qty: 6 },  { itemId: "it15", branchId: "b3", qty: 2 },
    { itemId: "it16", branchId: "b1", qty: 3 },  { itemId: "it16", branchId: "b3", qty: 1 },
    { itemId: "it17", branchId: "b1", qty: 50 }, { itemId: "it17", branchId: "b2", qty: 35 }, { itemId: "it17", branchId: "b3", qty: 28 }
  ];
  var stockMoves = [
    { itemId: "it2", branchId: "b1", qty: 20, at: day(-30), by: "u4", note: "Opening stock" },
    { itemId: "it2", branchId: "b1", qty: -20, at: day(-3), by: "u4", note: "Given free with memberships" },
    { itemId: "it3", branchId: "b1", qty: 25, at: day(-10), by: "u4", note: "Supplier delivery" },
    { itemId: "it3", branchId: "b2", qty: 10, at: day(-25), by: "u3", note: "Opening stock" },
    { itemId: "it3", branchId: "b2", qty: -10, at: day(-2), by: "u3", note: "Sold" },
    { itemId: "it4", branchId: "b1", qty: 40, at: day(-15), by: "u4", note: "Opening stock" },
    { itemId: "it2", branchId: "b2", qty: 14, at: day(-20), by: "u3", note: "Opening stock" },
    { itemId: "it2", branchId: "b3", qty: 6, at: day(-20), by: "u1", note: "Opening stock" },
    { itemId: "it4", branchId: "b3", qty: 12, at: day(-20), by: "u1", note: "Opening stock" }
  ];

  // Packages (decisions #20, #50). category Membership | PT | Add-on; isTrial; price incl. GST.
  // priceHistory: a price applies from its date; the latest one on or before today is the current price.
  // type / saleType / price are DERIVED in app.js (App.derivePackage), never typed by hand.
  // soldCount > 0 locks category, trial, people, days, sessions.
  function pk(id, name, category, o) {
    return Object.assign({ id: id, name: name, category: category, subType: null, isTrial: false, people: 1, days: null, sessions: null,
      gstRate: 5, requiresMembership: category === "PT", branchIds: ["b1", "b2", "b3"], audience: "Both",   // Premium PT: membership included, never "requires membership"
      freeItems: [], active: true, soldCount: 0 }, o);
  }
  var packages = [
    pk("pk1",  "Free Trial",                "Membership", { isTrial: true, days: 1, priceHistory: [{ price: 0, from: dd(-365) }], soldCount: 9 }),
    pk("pk2",  "Trial Paid 7 Days",         "Membership", { isTrial: true, days: 7, priceHistory: [{ price: 800, from: dd(-365) }], soldCount: 3 }),
    pk("pk3",  "Trial Paid 15 Days",        "Membership", { isTrial: true, days: 15, priceHistory: [{ price: 1500, from: dd(-365) }] }),
    // PT trials (#94, change of 16 Nov): "Requires an active membership" OFF = leads and clients; ON = clients only.
    pk("pk19", "PT Trial Session",          "PT", { isTrial: true, subType: "One-on-one", days: 1, sessions: 1, requiresMembership: false, priceHistory: [{ price: 0, from: dd(-200) }], soldCount: 4 }),
    pk("pk20", "PT Trial · 3 Sessions",     "PT", { isTrial: true, subType: "One-on-one", days: 7, sessions: 3, requiresMembership: true, priceHistory: [{ price: 1500, from: dd(-200) }], soldCount: 1 }),   // EDGE: clients only
    pk("pk4",  "Monthly Membership",        "Membership", { subType: "Regular", days: 30, soldCount: 12,
      priceHistory: [{ price: 2800, from: dd(-400) }, { price: 3000, from: dd(-120) }, { price: 3300, from: dd(20) }] }),   // EDGE: future price change
    pk("pk5",  "Quarterly Membership",      "Membership", { subType: "Regular", days: 90, priceHistory: [{ price: 8000, from: dd(-365) }], soldCount: 5 }),
    pk("pk6",  "Half-Yearly Membership",    "Membership", { subType: "Regular", days: 180, priceHistory: [{ price: 14000, from: dd(-365) }], soldCount: 2 }),
    pk("pk7",  "Annual Membership",         "Membership", { subType: "Regular", days: 365, priceHistory: [{ price: 24000, from: dd(-365) }], soldCount: 8,
      freeItems: [{ itemId: "it2", qty: 1, rule: "Once per client" }, { itemId: "it4", qty: 1, rule: "Every sale" }] }),  // EDGE: sold (locked) + free items; T-shirt out of stock at Sec 31
    pk("pk9",  "PT 12 Sessions",            "PT", { subType: "One-on-one", days: 90, sessions: 12, priceHistory: [{ price: 12000, from: dd(-365) }], soldCount: 4 }),
    pk("pk10", "PT 24 Sessions",            "PT", { subType: "One-on-one", days: 180, sessions: 24, priceHistory: [{ price: 22000, from: dd(-365) }], soldCount: 1 }),
    // Premium PT (decision #92): one package = membership + PT; referenceMembershipPrice is part of each price entry (#50 rule).
    // #136: the four final Premium PT packages. The older Premium PT packages are switched OFF (kept: sold, quoted and edge seeds use them).
    pk("pk23", "Premium PT 3 Months · 36 Sessions",  "Premium PT", { subType: "One-on-one", days: 90,  sessions: 36,  priceHistory: [{ price: 65000,  referenceMembershipPrice: 8500,  from: dd(-1) }] }),
    pk("pk24", "Premium PT 6 Months · 72 Sessions",  "Premium PT", { subType: "One-on-one", days: 180, sessions: 72,  priceHistory: [{ price: 125000, referenceMembershipPrice: 15000, from: dd(-1) }] }),
    pk("pk25", "Premium PT 9 Months · 108 Sessions", "Premium PT", { subType: "One-on-one", days: 270, sessions: 108, priceHistory: [{ price: 180000, referenceMembershipPrice: 20000, from: dd(-1) }] }),
    pk("pk26", "Premium PT 12 Months · 144 Sessions","Premium PT", { subType: "One-on-one", days: 365, sessions: 144, priceHistory: [{ price: 230000, referenceMembershipPrice: 25000, from: dd(-1) }] }),
    pk("pk17", "Quarterly + 12 PT",          "Premium PT", { subType: "One-on-one", days: 90, sessions: 12, priceHistory: [{ price: 30000, referenceMembershipPrice: 8000, from: dd(-120) }], soldCount: 2, active: false }),
    pk("pk18", "Annual + 36 PT",             "Premium PT", { subType: "One-on-one", days: 365, sessions: 36, priceHistory: [{ price: 95000, referenceMembershipPrice: 24000, from: dd(-60) }], active: false }),
    // EDGE (#103): Premium PT with the membership FREE (reference ₹0) -> ₹0 membership line on the bill, no GST, drives status / renewal.
    // EDGE (#103 Q27): ₹20,000 membership for the paid trial adjust GST check (₹20,000 − ₹800 trial = GST on ₹19,200).
    pk("pk22", "Half-Yearly Membership", "Membership", { subType: "Regular", days: 180, priceHistory: [{ price: 20000, from: dd(-90) }] }),
    pk("pk21", "Monthly + 8 PT (membership free)", "Premium PT", { subType: "One-on-one", days: 30, sessions: 8, priceHistory: [{ price: 12000, referenceMembershipPrice: 0, from: dd(-30) }], active: false }),
    pk("pk12", "Buddy PT 12 Sessions",     "PT", { subType: "One-on-one", people: 2, days: 90, sessions: 12, priceHistory: [{ price: 20000, from: dd(-60) }] }),  // EDGE: couple PT
    pk("pk13", "Branch transfer",           "Add-on", { subType: "Transfer", priceHistory: [{ price: 0, from: dd(-90) }], requiresMembership: true }),          // EDGE: free Add-on (allowed, decision #45)
    pk("pk14", "Student Monthly",           "Membership", { subType: "Student", days: 30, audience: "New", branchIds: ["b1", "b2"],
      priceHistory: [{ price: 2200, from: dd(-5) }] }),                                                                                            // EDGE: never sold, fully editable
    pk("pk15", "Summer Monthly 2025",       "Membership", { subType: "Regular", days: 30, active: false, priceHistory: [{ price: 2500, from: dd(-500) }], soldCount: 6 }), // EDGE: inactive
    pk("pk16", "Renewal Annual Offer",      "Membership", { subType: "Regular", days: 365, audience: "Renewal", priceHistory: [{ price: 21000, from: dd(-30) }] })     // renewal only: hidden for leads
  ];

  // Key fobs per branch (decisions #13, #30, #55). Deposit = Key fob item selling price, collected as a sale line.
  var keyFobs = [
    { no: "KF-S31-0012", branchId: "b1", status: "Assigned", personId: "p7", deposit: { amount: 1200, refunded: 0 },
      history: [{ at: day(-100), text: "Assigned to Vivaan Joshi · deposit ₹1,200 collected", by: "u6" }] },
    { no: "KF-S31-0013", branchId: "b1", status: "In stock", personId: null },
    { no: "KF-S31-0014", branchId: "b1", status: "In stock", personId: null },
    { no: "KF-S31-0009", branchId: "b1", status: "Lost", personId: null, deposit: { amount: 1200, refunded: 0 },             // EDGE: lost fob, deposit kept
      history: [{ at: day(-200), text: "Assigned to a former client · deposit ₹1,200 collected", by: "u6" }, { at: day(-40), text: "Marked as Lost", by: "u4" }] },
    { no: "KF-S65-0101", branchId: "b2", status: "In stock", personId: null },
    { no: "KF-S65-0102", branchId: "b2", status: "Returned", personId: null, deposit: { amount: 1200, refunded: 600, refundReason: "Strap damaged" },  // EDGE: partial refund
      history: [{ at: day(-150), text: "Assigned · deposit ₹1,200 collected", by: "u7" }, { at: day(-12), text: "Returned", by: "u7" },
        { at: day(-12), text: "Deposit refunded ₹600 of ₹1,200 · Strap damaged", by: "u3" }] },
    { no: "KF-S65-0103", branchId: "b2", status: "Assigned", personId: "p13", deposit: { amount: 1200, refunded: 0 },
      history: [{ at: day(-6), text: "Assigned to Harsh Vardhan · deposit ₹1,200 collected", by: "u7" }] },
    { no: "KF-GC-0201",  branchId: "b3", status: "In stock", personId: null },
    { no: "KF-S31-0021", branchId: "b1", status: "Assigned", personId: "p19", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-27), text: "Assigned to Divya Nair · deposit ₹1,200 collected", by: "u6" }] },
    { no: "KF-S31-0022", branchId: "b1", status: "Assigned", personId: "p22", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-89), text: "Assigned to Tarun Mehra · deposit ₹1,200 collected", by: "u6" }] },
    { no: "KF-S65-0110", branchId: "b2", status: "Assigned", personId: "p20", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-78), text: "Assigned to Sameer Khan · deposit ₹1,200 collected", by: "u7" }] },
    { no: "KF-GC-0210",  branchId: "b3", status: "Assigned", personId: "p21", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-94), text: "Assigned to Pallavi Rao · deposit ₹1,200 collected", by: "u10" }] },
    { no: "KF-GC-0215",  branchId: "b3", status: "Assigned", personId: "p50", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-7), text: "Assigned to Nandini Kapoor · deposit ₹1,200 collected", by: "u10" }] },
    { no: "KF-S31-0030", branchId: "b1", status: "Assigned", personId: "p51", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-120), text: "Assigned to Suresh Menon · deposit ₹1,200 collected", by: "u6" }] },
    { no: "KF-GC-0211",  branchId: "b3", status: "Assigned", personId: "p24", deposit: { amount: 1200, refunded: 0 }, history: [{ at: day(-40), text: "Assigned to Zoya Siddiqui · deposit ₹1,200 collected", by: "u11" }] },
    { no: "KF-GC-0202",  branchId: "b3", status: "In stock", personId: null },
    { no: "KF-S31-0023", branchId: "b1", status: "Assigned", personId: "p39", deposit: { amount: 1200, refunded: 0 } },
    { no: "KF-S31-0024", branchId: "b1", status: "Assigned", personId: "p40", deposit: { amount: 1200, refunded: 0 } }
  ];
  keyFobs.forEach(function (k) { if (!k.history) k.history = [{ at: day(-90), text: "Added to stock", by: "u1" }]; if (!k.deposit) k.deposit = null; });

  // Demo person shown for each "View as" role (placeholder until the permission matrix).
  var roleDemoUser = { "CEO": "u2", "Regional Manager": "u3", "Club Manager": "u4",
    "Sales Manager": "u5", "Sales Executive": "u6", "Trainer": "u8", "MXM": "u9", "Finance": "u12", "Marketing": "u16", "HR": "u17" };

  var notifications = [
    { id: "n1", text: "New lead from Meta: Fatima Shaikh · Golf Course", at: day(0, 8, 15), unread: true },
    { id: "n2", text: "Aarav Patel's follow-up is overdue", at: day(-2, 17), unread: true },
    { id: "n3", text: "Task due today: Prepare Diwali offer flyer", at: day(0, 9), unread: true },
    { id: "n4", text: "Trial approval asked from you: Ishaan Singh · Free Trial (Priya)", at: day(-1, 11), unread: true, forUserId: "u5", trialId: "tr2" },
    { id: "n5", text: "Trial approval asked from you: Ananya Desai · Trial Paid 7 Days (Arjun)", at: day(-2, 12), unread: true, forUserId: "u3", trialId: "tr3" },
    // Notification rules (#108): toUserIds = only these users see it in the bell.
    { id: "n6", text: "Kiran Joshi transferred in to Sec 31 · pick the follow-up person", at: day(-1, 10), unread: true, toUserIds: ["u4"] },
    // #137 E: one notice per new owner with the count.
    { id: "n7", text: "Ravi Kumar was deactivated · 1 lead and 1 follow-up handed over to you", at: day(-3, 10), unread: true, toUserIds: ["u7"], event: "handover" },
    { id: "n8", text: "Ravi Kumar was deactivated · 1 lead and 1 follow-up handed over to you", at: day(-3, 10), unread: true, toUserIds: ["u18"], event: "handover" },
    { id: "n9", text: "Sunita closed your WhatsApp with Dev Malhotra · Duplicate of the call follow-up", at: day(-1, 16), unread: true, toUserIds: ["u6"], event: "fuClosed" }
  ];

  window.DUMMY = {
    roleDemoUser: roleDemoUser, notifications: notifications, events: [],
    // PT quotes (#110–#113). Person-agnostic (personId); leads only for now (Premium PT, #89).
    // Ask to own with approval (#136): Priya (SE, Sec 31) asked to own Asha (Sec 65, owner Arjun). Approvers = leads.assign of
    // the REQUESTER's branch (Sec 31: Sunita CM, Karan SM, Vikram RM, Anita CEO); self-approval allowed.
    ownRequests: [
      { id: "or1", personId: "p33", byUserId: "u6", branchId: "b1", at: day(-1), status: "Pending", decidedByUserId: null, decidedAt: null, reason: null },
      { id: "or2", personId: "p52", byUserId: "u6", branchId: "b1", at: day(-2, 17), status: "Approved", decidedByUserId: "u4", decidedAt: day(-1, 15), reason: null, fromBranchId: "b2" },
      { id: "or3", personId: "p53", byUserId: "u7", branchId: "b2", at: day(-2, 12), status: "Rejected", decidedByUserId: "u18", decidedAt: day(-1, 10), reason: "Pooja is already in touch, visit booked" }
    ],
    // #137 A: follow-up TYPES and OUTCOMES = company-wide admin lists (Settings > Follow-ups). Never deleted, only switched off.
    // Records keep the id AND the name used at the time (followUp.typeId + type, outcomeId + outcome).
    // channel: Call / Message / Visit / Trial / Payment / Other · madeBy: Staff / System (system = locked, rename only) · usedOn: Leads / Clients / Both.
    fuTypes: [
      { id: "ft1", name: "Call",             icon: "phone",    channel: "Call",    madeBy: "Staff",  usedOn: "Both",  active: true },
      { id: "ft2", name: "WhatsApp",         icon: "message",  channel: "Message", madeBy: "Staff",  usedOn: "Both",  active: true },
      { id: "ft3", name: "Visit",            icon: "building", channel: "Visit",   madeBy: "Staff",  usedOn: "Both",  active: true },
      { id: "ft4", name: "Trial visit",      icon: "calendar", channel: "Trial",   madeBy: "Staff",  usedOn: "Leads", active: true },
      { id: "ft5", name: "Trial ended",      icon: "flag",     channel: "Trial",   madeBy: "System", usedOn: "Both",  active: true, locked: true },
      { id: "ft6", name: "Payment expected", icon: "card",     channel: "Payment", madeBy: "System", usedOn: "Both",  active: true, locked: true },
      { id: "ft7", name: "Video call",       icon: "phone",    channel: "Call",    madeBy: "Staff",  usedOn: "Both",  active: false }
    ],
    // group: Talked / Not talked · effect: Next (any next follow-up) / Reschedule (same type, new date, linked) / AskLost ·
    // text: Note / Reason (always required) · types: [] = every type · on: Leads / Clients / Both · nextTypeId: default next type (Next only).
    fuOutcomes: [
      { id: "fo1", name: "Interested",       group: "Talked",     effect: "Next",       text: "Note",   types: [],      on: "Both",    nextTypeId: "ft1", active: true },
      { id: "fo2", name: "Call later",       group: "Talked",     effect: "Reschedule", text: "Note",   types: [],      on: "Both",    nextTypeId: null,  active: true },
      { id: "fo3", name: "Will visit",       group: "Talked",     effect: "Next",       text: "Note",   types: [],      on: "Both",    nextTypeId: "ft3", active: true },
      { id: "fo4", name: "Not interested",   group: "Talked",     effect: "AskLost",    text: "Note",   types: [],      on: "Both",    nextTypeId: "ft1", active: true },
      { id: "fo5", name: "Will pay on date", group: "Talked",     effect: "Reschedule", text: "Note",   types: ["ft6"], on: "Both",    nextTypeId: null,  active: true },
      { id: "fo6", name: "No answer",        group: "Not talked", effect: "Reschedule", text: "Note",   types: [],      on: "Both",    nextTypeId: null,  active: true },
      { id: "fo7", name: "Couldn't call",    group: "Not talked", effect: "Reschedule", text: "Reason", types: [],      on: "Both",    nextTypeId: null,  active: true }
    ],
    quoteRequests: [
      { id: "qr1", personId: "p42", askedUserId: "u9", byUserId: "u10", note: "Wants weight-loss PT, mornings", at: day(-1), status: "Open", closedAt: null, quoteId: null },
      { id: "qr2", personId: "p50", askedUserId: "u9", byUserId: "u10", note: "Weight loss, mornings", at: day(-11, 11, 30), status: "Done", closedAt: day(-10, 18), quoteId: "q5" }
    ],
    ptQuotes: [
      // #136: Zoya (client, Golf Course) PT trial #1 = PT trial with Sanjay -> quote by Meera -> billed by Pooja = Converted.
      { id: "q4", personId: "p24", packageId: "pk10", package: "PT 24 Sessions", trainerUserId: "u13", price: 22000, refPrice: 0, discount: 0, discountReason: null, discountReasonOther: null,
        validTill: dd(-39), note: "Strength, evenings", status: "Used", createdByUserId: "u9", createdAt: day(-46, 18), requestId: null, usedAt: day(-40), usedByUserId: "u11" },
      { id: "q1", personId: "p43", packageId: "pk17", package: "Quarterly + 12 PT", trainerUserId: "u8", price: 30000, refPrice: 8000, discount: 2200, discountReason: "Referral", discountReasonOther: null,
        validTill: dd(5), note: "Mornings, 3x a week", status: "Open", createdByUserId: "u4", createdAt: day(-2), requestId: null },
      { id: "q2", personId: "p43", packageId: "pk18", package: "Annual + 36 PT", trainerUserId: "u8", price: 95000, refPrice: 24000, discount: 0, discountReason: null, discountReasonOther: null,
        validTill: dd(-3), note: "Annual option", status: "Expired", createdByUserId: "u4", createdAt: day(-10), requestId: null },
      // #137 J stories: Nandini's quote by Meera (MXM, billed by Rahul at conversion) · Suresh's PT trial #2 quote by Sunita (CM, bought by Priya).
      { id: "q5", personId: "p50", packageId: "pk23", package: "Premium PT 3 Months · 36 Sessions", trainerUserId: "u13", price: 65000, refPrice: 8500, discount: 0, discountReason: null, discountReasonOther: null,
        validTill: dd(-2), note: "Weight loss, mornings", status: "Used", createdByUserId: "u9", createdAt: day(-10, 18), requestId: "qr2", usedAt: day(-7, 18, 30), usedByUserId: "u10" },
      { id: "q6", personId: "p51", packageId: "pk9", package: "PT 12 Sessions", trainerUserId: "u8", price: 12000, refPrice: 0, discount: 0, discountReason: null, discountReasonOther: null,
        validTill: dd(2), note: "Back care · evenings", status: "Used", createdByUserId: "u4", createdAt: day(-5), requestId: null, usedAt: day(-2), usedByUserId: "u6" },
      // #130: a PT quote started directly on an active client (Rohit, Sec 31) by the CM -> MXM card "Quote sent".
      { id: "q3", personId: "p12", packageId: "pk9", package: "PT 12 Sessions", trainerUserId: "u8", price: 12000, refPrice: 0, discount: 0, discountReason: null, discountReasonOther: null,
        validTill: dd(4), note: "Evenings", status: "Open", createdByUserId: "u4", createdAt: day(-1), requestId: null }
    ],
    // Notification rules (#108): event -> roles (short) that get it, for their own branch(es). Directly involved people always get it.
    // 3rd element = the roles that can be ticked for that event (default RM / CM / SM). "Duplicate payment reference" (#117): any role, default CEO.
    notifyEvents: [["transferIn", "Lead transferred in"], ["released", "Lead released (inactive)"], ["crossBranch", "Cross-branch work on a lead (follow-up / sale)"], ["quoteRequested", "PT quote requested"],
      ["dupRef", "Duplicate payment reference", ["CEO", "RM", "CM", "SM", "SE", "MXM", "TR", "FIN", "MKT", "HR"]], ["cashDiff", "Cash shift difference above the alert amount"]],
    notifyRoles: ["RM", "CM", "SM"],
    notifyDefaults: { transferIn: { CM: true }, released: { CM: true }, crossBranch: { CM: true }, dupRef: { CEO: true }, cashDiff: { RM: true } },
    tenants: tenants, branches: branches, regions: regions, states: states, build: build, bugReports: bugReports, releaseNotes: releaseNotes, roles: roles, platformRoles: platformRoles, users: users, lists: lists, people: people,
    trainerTypes: trainerTypes, permissionDefs: permissionDefs, settingDefs: settingDefs,
    followUps: followUps, workTasks: workTasks, timeline: timeline, packages: packages,
    keyFobs: keyFobs, gstSlabs: gstSlabs, items: items, itemStock: itemStock, stockMoves: stockMoves,
    membershipSubTypes: membershipSubTypes, ptSubTypes: ptSubTypes, addOnKinds: addOnKinds,
    // Max discount % by role (decision #77). Default, can change in Settings → Sales rules. Every role has a number; never "no limit".
    // Max discount % per role lives ONLY in the grid row sales.discountMax (permissionDefs, decisions #77, #96).
    // Minimum first payment on packages (decision #85). Default, can change (Settings → Sales rules).
    salesRules: { minFirstPayPct: 30, pricesIncludeGst: true }, salesRuleDefaults: { minFirstPayPct: 30, pricesIncludeGst: true },   // #144 company setting
    // Payment methods (decision #80). Default, can change. needsRef: reference / transaction no. required.
    paymentMethods: [
      // #116: Cash reference = the receipt number (auto, read-only). refLabel = what staff type; Cheque also needs the bank name.
      { id: "pm1", name: "Cash", needsRef: false, active: true, isDefault: true, refLabel: "Receipt no. (auto)" },
      { id: "pm2", name: "UPI", needsRef: true, active: true, isDefault: true, refLabel: "UTR / transaction ID" },
      { id: "pm3", name: "Bank transfer (NEFT / IMPS / Net banking)", needsRef: true, active: true, isDefault: true, refLabel: "UTR" },
      { id: "pm4", name: "Card", needsRef: true, active: true, isDefault: true, refLabel: "Approval code or last 4" },
      { id: "pm5", name: "Cheque", needsRef: true, active: false, isDefault: false, refLabel: "Cheque number", needsBank: true }   // EDGE: disabled method (hidden in Sell mode)
    ],
    // Receipt no. per branch (decision #81): <prefix>-<6 digits>, next = last + 1. Default, can change.
    receiptPrefix: { b1: "S31", b2: "S65", b3: "GC" },
    receiptSeq: { b1: 123, b2: 57, b3: 31 },
    nextClientNo: 1003, duplicateMobileAttempts: duplicateMobileAttempts,
    docs: [{ personId: "p7", type: "ID proof", name: "Aadhaar copy (placeholder).pdf", at: day(-100), by: "u6" }],
    // #171: document types are a Settings list (CEO adds / switches off; never deleted). health = private health data (healthForms.view).
    docTypes: [{ id: "dt1", name: "ID proof", active: true }, { id: "dt2", name: "Waiver/consent form", active: true }, { id: "dt3", name: "Medical form", active: true, health: true },
      { id: "dt4", name: "Photo", active: true }, { id: "dt5", name: "Other", active: true }],
    currentUserId: "u2", currentRole: "CEO", currentBranchId: "all"
  };
  // Every person and package belongs to the one dummy tenant (#102).
  people.forEach(function (p) { p.tenantId = "t1"; });
  // #137: every follow-up keeps the type id + name and the outcome id + name used at the time.
  (function (D) {
    function typeByName(n) { return D.fuTypes.filter(function (t) { return t.name === n; })[0]; }
    function outByName(n) { return D.fuOutcomes.filter(function (o) { return o.name === n; })[0]; }
    D.followUps.forEach(function (f) {
      var t = typeByName(f.type); if (t && !f.typeId) f.typeId = t.id;
      if (f.outcome && !f.outcomeId) { var o = outByName(f.outcome); if (o) f.outcomeId = o.id; }
    });
  })(window.DUMMY);

  // ---------- #140 Part 11 seed: PT interest, availability, trial day logs, fitness forms, No sale, PT sessions, policy versions ----------
  (function (D) {
    function day(o, h, m) { var d = new Date(); d.setDate(d.getDate() + o); d.setHours(h == null ? 10 : h, m || 0, 0, 0); return d.toISOString(); }
    function dd(o) { var d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function P(id) { return D.people.filter(function (p) { return p.id === id; })[0]; }
    // B. PT interest (replaces Request PT quote). One open per person. how: Client asked / I spotted interest / Renewal talk.
    D.ptInterests = [
      { id: "pi1", personId: "p67", byUserId: "u10", toUserId: "u9", how: "Client asked", time: "Morning", remark: "Wants weight loss before a wedding in March", at: day(0, 9, 40), status: "Open" },
      { id: "pi2", personId: "p68", byUserId: "u11", toUserId: "u9", how: "Renewal talk", time: "Evening", remark: "Asked about PT while renewing, budget about ₹20,000", at: day(-1, 18, 10), status: "Open" },
      { id: "pi3", personId: "p69", byUserId: "u19", toUserId: "u9", how: "I spotted interest", time: "Afternoon", remark: "Trains alone daily, asked a trainer about form", at: day(-4, 13), status: "Open" },
      { id: "pi4", personId: "p68", byUserId: "u11", toUserId: "u9", how: "I spotted interest", time: "Morning", remark: "Looked at PT price list", at: day(-30, 11), status: "Declined",
        declinedAt: day(-29, 10), declineReason: "Client said he is not interested now; asked again at renewal" },
      { id: "pi5", personId: "p60", byUserId: "u10", toUserId: "u9", how: "Client asked", time: "Morning", remark: "Wants strength training, mornings only", at: day(-2, 10), status: "Done", doneAt: day(0, 9), doneText: "Trial booked" }
    ];
    // D. Trainer availability: weekly slots (start times, slot length = Settings "PT slot length") + leave dates.
    var M = ["06:00", "07:00", "08:00"], E = ["17:00", "18:00", "19:00"];
    D.availability = {
      u13: { week: { Mon: M.concat(E), Tue: M.concat(E), Wed: M.concat(E), Thu: M.concat(E), Fri: M.concat(E), Sat: M, Sun: [] }, leave: [dd(3)] },
      u8:  { week: { Mon: ["07:00", "08:00", "09:00", "18:00", "19:00"], Tue: ["07:00", "08:00", "09:00", "18:00", "19:00"], Wed: ["07:00", "08:00", "09:00"], Thu: ["07:00", "08:00", "09:00", "18:00", "19:00"], Fri: ["07:00", "08:00", "09:00"], Sat: [], Sun: [] }, leave: [] },
      u15: { week: { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] }, leave: [] }   // EDGE: "No slots set"
    };
    // F. Trial day logs (trainer). Yes -> what was done + optional body values + remark; No -> reason + remark.
    D.trialDays = [
      { trialId: "tr61", date: dd(-1), attended: true, done: ["Cardio", "Fitness test"], body: { weight: 68 }, remark: "Good stamina, knee a little stiff", byUserId: "u13", at: day(-1, 19) },
      { trialId: "tr62", date: dd(-1), attended: true, done: ["Strength", "Mobility"], body: {}, remark: "First time with weights", byUserId: "u13", at: day(-1, 9) },
      { trialId: "tr63", date: dd(-1), attended: true, done: ["Fitness test", "Diet talk"], body: { weight: 74 }, remark: "Motivated, wants 3 days a week", byUserId: "u13", at: day(-1, 20) },
      { trialId: "tr66", date: dd(-6), attended: true, done: ["Cardio", "Strength"], body: {}, remark: "Fit, wants a sports focus", byUserId: "u13", at: day(-6, 7) },
      { trialId: "tr64", date: dd(-40), attended: true, done: ["Fitness test"], body: {}, remark: "Ok", byUserId: "u15", at: day(-40, 8) },
      { trialId: "tr65", date: dd(-5), attended: false, reason: "Client didn't come", remark: "No answer on call", byUserId: "u15", at: day(-5, 19) },
      { trialId: "tr65", date: dd(-4), attended: false, reason: "Client didn't come", remark: "Called twice", byUserId: "u15", at: day(-4, 19) },
      { trialId: "tr65", date: dd(-3), attended: false, reason: "Client didn't come", remark: "Trial ends", byUserId: "u15", at: day(-3, 19) }
    ];
    // G. Fitness form per assessment round (trial trainer fills; MXM can edit; edits logged). Health is hidden from SE.
    function F(id, pid, n, trial, by, at, v) { return Object.assign({ id: id, personId: pid, assessN: n, trialId: trial, byUserId: by, at: at, edits: [], goals: [], height: null, weight: null,
      bodyFat: null, waist: null, chest: null, hips: null, arms: null, thighs: null, health: ["None"], healthOther: "", level: "Beginner", routine: "", remark: "", suggestPackageId: null }, v); }
    D.fitnessForms = [
      F("ff1", "p63", 1, "tr63", "u13", day(-1, 20, 30), { goals: ["Weight loss", "Stamina"], height: 162, weight: 74, waist: 88, health: ["Thyroid"], level: "Beginner", routine: "Walks 30 min daily, desk job",
        remark: "Start 3 days a week, low impact first", suggestPackageId: "pk10" }),
      F("ff2", "p66", 1, "tr66", "u13", day(-6, 8), { goals: ["Sports", "Strength"], height: 178, weight: 76, level: "Intermediate", routine: "Plays cricket on weekends", remark: "Sports conditioning", suggestPackageId: "pk9" }),
      F("ff3", "p64", 1, "tr64", "u15", day(-40, 9), { goals: ["Muscle gain"], height: 175, weight: 64, level: "Beginner", routine: "Gym 2 days a week", remark: "Needs a plan and diet", suggestPackageId: "pk10" }),
      // Re-assessment (Suresh p51): #1 vs #2 shows previous vs now.
      F("ff4", "p51", 1, "tr51", "u8", day(-40, 10), { goals: ["Weight loss"], height: 172, weight: 92, bodyFat: 31, waist: 102, health: ["Back pain"], level: "Beginner", routine: "Sits all day", remark: "Back care first" }),
      F("ff5", "p51", 2, null, "u8", day(-3, 10), { goals: ["Weight loss", "Strength"], height: 172, weight: 88, bodyFat: 29, waist: 98, health: ["Back pain"], level: "Beginner", routine: "Walks in the evening now", remark: "Lost 4 kg, ready for PT",
        suggestPackageId: "pk10", edits: [{ at: day(-3, 12), byUserId: "u4", what: "Package suggestion · PT 12 Sessions → PT 24 Sessions" }] })
    ];
    // H. No sale set by MXM with a reason (system No sale reasons come from the rules).
    // #141 complimentary sales waiting for CM / RM acknowledgement: free accessory (Sec 31) and a free key fob (Sec 65).
    P("p19").membership.items = [{ itemId: "it3", name: "Shaker bottle", qty: 1, price: 0, free: true, reason: "Referral thank-you", byUserId: "u6", at: day(-27, 11) }];
    (function (f) { f.deposit = { amount: 0, refunded: 0, complimentary: true, reason: "Corporate tie-up", byUserId: "u7", at: day(-2, 17) }; f.history = [{ at: day(-2, 17), text: "Assigned to Sameer Khan \u00b7 free, no deposit (Corporate tie-up)", by: "u7" }]; })(D.keyFobs.filter(function (f) { return f.no === "KF-S65-0110"; })[0]);
    P("p64").assessNoSale = { 1: { reason: "Price too high", remark: "Will think after Diwali", byUserId: "u14", at: day(-35, 12) } };
    // Quote about to expire (Quotes expiring <= 2 days).
    D.ptQuotes.push({ id: "q60", personId: "p66", packageId: "pk9", package: "PT 12 Sessions", trainerUserId: "u13", price: 12000, refPrice: 0, discount: 0, discountReason: null, discountReasonOther: null,
      validTill: dd(1), note: "Sports conditioning", status: "Open", createdByUserId: "u9", createdAt: day(-6, 9), requestId: null, usedAt: null, usedByUserId: null });
    // L. PT session policy: ONE for all branches, VERSIONED. A booking stores only the version number.
    var base = { whoCanBook: "Client and trainer", freeCancelHours: 6, graceMinutes: 15, noShowUses: true, disputeHours: 24, pinLockAfter: 5, reminderHours: 2, pinLength: 4,
      channels: { popup: true, whatsapp: false, sms: false, email: false } };
    D.ptPolicyVersions = [
      { v: 1, at: day(-60, 11), byUserId: "u2", changes: "First version", values: base },
      { v: 2, at: day(-20, 16), byUserId: "u2", changes: "Free cancel 6 h → 4 h", values: Object.assign({}, base, { freeCancelHours: 4 }) }
    ];
    // K. PT sessions. Statuses: Requested · Booked · Done · No-show · Late cancel · Cancelled · Expired · Trainer miss.
    function S(id, pid, tr, o, hh, st, x) { return Object.assign({ id: id, personId: pid, trainerUserId: tr, date: dd(o), time: hh, status: st, requestedBy: "client", policyV: 2, pin: null,
      createdAt: day(o - 2, 9), acceptedAt: null, doneAt: null, cancelledBy: null, cancelledAt: null, dispute: null, bookedByUserId: null }, x || {}); }
    // Today's booked sessions sit 2-4 hours from now (rounded to the hour) so they are never swept to No-show while you look.
    function soon(k) { var d = new Date(); d.setHours(d.getHours() + k, 0, 0, 0); var o = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86400000); return { o: o, t: ("0" + d.getHours()).slice(-2) + ":00" }; }
    var s2 = soon(2), s3 = soon(3), s4 = soon(4);
    D.ptSessions = [
      S("ps1", "p24", "u13", -20, "07:00", "Done", { doneAt: day(-20, 7, 50), pin: "3381", policyV: 1 }),
      S("ps2", "p24", "u13", -15, "07:00", "Done", { doneAt: day(-15, 7, 52), pin: "1904" }),
      S("ps3", "p24", "u13", -10, "18:00", "Done", { doneAt: day(-10, 18, 45), pin: "5520", requestedBy: "trainer" }),
      S("ps4", "p24", "u13", -7, "07:00", "No-show", { pin: "6617" }),
      S("ps5", "p24", "u13", -4, "18:00", "Trainer miss", { pin: "2209", dispute: { kind: "trainerMiss", at: day(-4, 18, 40), status: "Open" } }),
      S("ps6", "p24", "u13", -3, "07:00", "Late cancel", { cancelledBy: "client", cancelledAt: day(-3, 5), pin: "8812" }),
      S("ps7", "p24", "u13", -2, "18:00", "Cancelled", { cancelledBy: "trainer", cancelledAt: day(-3, 12), pin: "7004" }),
      S("ps8", "p24", "u13", -1, "07:00", "Expired", { requestedBy: "trainer" }),
      S("ps9", "p24", "u13", -1, "18:00", "No-show", { pin: "4410", dispute: { kind: "wasThere", at: day(-1, 21), status: "Open" } }),
      S("ps10", "p24", "u13", s3.o, s3.t, "Booked", { pin: "4821", acceptedAt: day(-1, 12) }),
      S("ps11", "p24", "u13", 1, "07:00", "Requested", { requestedBy: "trainer", createdAt: day(0, 8) }),
      S("ps12", "p24", "u13", 2, "18:00", "Requested", { requestedBy: "client", createdAt: day(0, 9) }),
      S("ps13", "p50", "u13", s2.o, s2.t, "Booked", { pin: "9035", acceptedAt: day(-1, 10), requestedBy: "trainer" }),
      S("ps14", "p50", "u13", -2, "07:00", "Done", { doneAt: day(-2, 7, 55), pin: "1288" }),
      S("ps15", "p50", "u13", s4.o, s4.t, "Booked", { pin: "6402", acceptedAt: day(0, 8), bookedByUserId: "u9", requestedBy: "mxm" }),   // MXM backup booking
      // #145 EDGE: wrong PIN 5 times -> PIN locked, waiting for the MXM (Today › PT session issues).
      S("ps16", "p50", "u13", soon(1).o, soon(1).t, "Booked", { pin: "7731", acceptedAt: day(0, 7), pinFails: 5, pinLocked: { at: day(0, 9) } })
    ];
    // Key fobs of the Part 11 clients are in stock records as Assigned.
    ["p60", "p61", "p62", "p63", "p66", "p68", "p69", "p64", "p65"].forEach(function (id) { var p = P(id); if (p && p.keyFob) D.keyFobs.push({ no: p.keyFob, branchId: p.branchId, status: "Assigned", personId: p.id, deposit: null, history: [] }); });
    D.clientNotices = [
      { id: "cn1", personId: "p24", kind: "reminder", text: "Reminder: PT with Sanjay in 2 hours", at: day(0, 16), unread: true },
      { id: "cn2", personId: "p24", kind: "done", text: "Session 3 of 24 done", at: day(-10, 18, 46), unread: false }
    ];
  })(window.DUMMY);
  // ---------- #145 GST rate history: every package / item starts at its rate from 22 Sep 2025 (GST 2.0).
  // Key fob deposit 0% -> 18% from 1 Dec 2026 (CEO). Protein bar 18% -> 5% from 1 Jan 2027 (a FUTURE change, shown as "from 1 Jan 2027").
  (function (D) {
    function at(o, h) { var d = new Date(); d.setDate(d.getDate() + o); d.setHours(h, 0, 0, 0); return d.toISOString(); }
    var START = "2025-09-22";
    D.packages.concat(D.items).forEach(function (x) { x.gstHistory = [{ rate: x.gstRate, from: START, byUserId: "u2", at: "2025-09-20T10:00:00.000Z", prev: null }]; });
    var fob = D.items.filter(function (i) { return i.kind === "Key fob"; })[0];
    fob.gstHistory = [{ rate: 0, from: START, byUserId: "u2", at: "2025-09-20T10:00:00.000Z", prev: null },
      { rate: 18, from: "2026-12-01", byUserId: "u2", at: "2026-11-28T11:30:00.000Z", prev: 0, note: "Deposit GST 18% (CA decision, #145)" }];
    var bar = D.items.filter(function (i) { return i.id === "it14"; })[0];
    bar.gstHistory.push({ rate: 5, from: "2027-01-01", byUserId: "u2", at: at(-1, 15), prev: 18 });
  })(window.DUMMY);

  // ---------- #142 Part 13 seed: collections ledger (a week, Sec 31 + Sec 65) + cash drawer day closes ----------
  // In the real app every receipt / refund writes one ledger row. amount: + money in, − money out. noCash: deposit kept (no money moves).
  (function (D) {
    function at(o, h, m) { var d = new Date(); d.setDate(d.getDate() + o); d.setHours(h, m || 0, 0, 0); return d.toISOString(); }
    function dd(o) { var d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    // #144: GST comes from each line's own rate (package / item gstRate). Deposits and deposit refunds use the key fob item's rate.
    // #145: the rate valid ON THE ENTRY'S DATE (rate history), so old entries keep their rate.
    function rateOn(x, date) { var r = x.gstRate; (x.gstHistory || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; }).forEach(function (h) { if (h.from <= date) r = h.rate; }); return r; }
    function rateOf(kind, date) {
      if (kind === "deposit") return rateOn(D.items.filter(function (i) { return i.kind === "Key fob"; })[0], date);
      if (kind === "accessory") return rateOn(D.items.filter(function (i) { return i.kind === "Accessory"; })[0], date);
      return rateOn(D.packages.filter(function (k) { return k.category === "Membership"; })[0], date);   // service lines
    }
    var LINE = { "Sale payment": "service", "Due collection": "service", "Paid trial": "service", "Accessories": "accessory", "Key fob deposit": "deposit", "Deposit forfeited": "deposit" };
    var seq = { b1: 900, b2: 400 }, rseq = { b1: 10, b2: 4 }, pre = { b1: "S31", b2: "S65" };
    // [day, hour, min, branch, person, type, method, ref, amount, by]
    var rows = [
      [-6, 10, 5, "b1", "p7",  "Sale payment",    "UPI",           "UPI-41500101", 8000,  "u6"],
      [-6, 12, 40, "b1", "p12", "Due collection",  "Cash",          "",             3000,  "u5"],
      [-6, 18, 10, "b2", "p13", "Sale payment",    "Card",          "4821",         14000, "u7"],
      [-6, 19, 0,  "b2", "p20", "Accessories",     "Cash",          "",             749,   "u7"],
      [-5, 9, 30,  "b1", "p18", "Paid trial",      "UPI",           "UPI-41500102", 999,   "u6"],
      [-5, 11, 15, "b1", "p39", "Key fob deposit", "Cash",          "",             1200,  "u6"],
      [-5, 17, 45, "b2", "p64", "Due collection",  "Bank transfer", "UTR-88120011", 6000,  "u18"],
      [-5, 18, 20, "b2", "p65", "Refund out",      "Cash",          "",             -600,  "u18", "Key fob returned · strap damaged", "deposit"],
      [-4, 10, 0,  "b1", "p19", "Sale payment",    "Card",          "7310",         21600, "u4"],
      [-4, 16, 30, "b1", "p22", "Accessories",     "UPI",           "UPI-41500103", 1099,  "u6"],
      [-4, 19, 5,  "b2", "p13", "Paid trial",      "Cash",          "",             1499,  "u14"],
      [-3, 9, 50,  "b1", "p40", "Refund out",      "UPI",           "UPI-41500104", -1200, "u4", "Key fob returned · full deposit", "deposit"],
      [-3, 11, 10, "b1", "p51", "Deposit forfeited", "",            "",             1200,  "u4", "Key fob KF-S31-0009 lost"],
      [-3, 18, 0,  "b2", "p20", "Sale payment",    "UPI",           "UPI-52200105", 8000,  "u7"],
      [-3, 18, 40, "b2", "p64", "Key fob deposit", "Card",          "1194",         1200,  "u7"],
      [-2, 10, 20, "b1", "p7",  "Due collection",  "Cash",          "",             4500,  "u6"],
      [-2, 12, 0,  "b1", "p12", "Sale payment",    "Bank transfer", "UTR-77120021", 24000, "u5"],
      [-2, 17, 10, "b2", "p65", "Accessories",     "Card",          "3307",         549,   "u7"],
      [-2, 19, 30, "b2", "p13", "Refund out",      "Bank transfer", "UTR-88120022", -2000, "u18", "Paid trial refund · medical", "service"],
      [-1, 9, 15,  "b1", "p18", "Sale payment",    "Cash",          "",             3000,  "u6"],
      [-1, 11, 45, "b1", "p39", "Paid trial",      "Card",          "6650",         1499,  "u5"],
      [-1, 16, 0,  "b1", "p19", "Accessories",     "Cash",          "",             499,   "u6"],
      [-1, 21, 40, "b1", "p19", "Accessories",     "Cash",          "",             299,   "u4", "Taken after the day was closed (#159: counts in the next open day)"],
      [-1, 18, 25, "b2", "p20", "Due collection",  "UPI",           "UPI-52200106", 5000,  "u7"],
      [-1, 19, 10, "b2", "p64", "Deposit forfeited", "",            "",             1200,  "u18", "Key fob not returned in 30 days"],
      [0, 7, 30,   "b1", "p22", "Sale payment",    "UPI",           "UPI-41500107", 8000,  "u6"],
      [0, 8, 15,   "b1", "p51", "Due collection",  "Cash",          "",             2500,  "u6"],
      [0, 8, 40,   "b1", "p40", "Accessories",     "Cash",          "",             249,   "u5"],
      [0, 9, 0,    "b1", "p12", "Refund out",      "Cash",          "",             -500,  "u4", "Double charge on accessories", "accessory"],
      [0, 7, 45,   "b2", "p13", "Sale payment",    "Card",          "9021",         14000, "u7"],
      [0, 8, 50,   "b2", "p65", "Key fob deposit", "Cash",          "",             1200,  "u7"],
      [0, 9, 10,   "b2", "p20", "Paid trial",      "UPI",           "UPI-52200108", 999,   "u14"]
    ];
    D.collections = rows.map(function (r, i) {
      var out = r[8] < 0, b = r[3];
      var no = out ? "RF-" + pre[b] + "-" + ("000" + (++rseq[b])).slice(-4) : r[5] === "Deposit forfeited" ? "DK-" + pre[b] + "-" + ("000" + (i + 1)).slice(-4) : pre[b] + "-" + ("000000" + (++seq[b])).slice(-6);
      var g = rateOf(r[11] || LINE[r[5]], dd(r[0]));   // refunds carry the kind of line they refund
      return { id: "col" + (i + 1), no: no, at: at(r[0], r[1], r[2]), branchId: b, personId: r[4], type: r[5], method: r[6] || null, ref: r[6] === "Cash" ? no : (r[7] || null),
        amount: r[8], gstRate: g, gst: g ? Math.round(r[8] * g / (100 + g) * 100) / 100 : 0, byUserId: r[9], note: r[10] || null, noCash: r[5] === "Deposit forfeited" };
    });
    // Cash drawer: a CM closes a branch day with an optional note. Today is open; one past day (Sec 65, yesterday) left open on purpose.
    // #146: opening cash of a day = the counted cash of the branch's previous closed day (first day: the float below).
    D.cashFloat = { b1: 2000, b2: 2000, b3: 2000 };
    D.cashDays = [
      { branchId: "b1", date: dd(-6), byUserId: "u4", at: at(-6, 21, 5), note: "All counted" },
      { branchId: "b1", date: dd(-5), byUserId: "u4", at: at(-5, 21, 0), note: null },
      { branchId: "b1", date: dd(-4), byUserId: "u4", at: at(-4, 21, 10), note: null, short: -100, reason: "₹100 short · change given twice, staff will repay" },
      { branchId: "b1", date: dd(-3), byUserId: "u4", at: at(-3, 21, 0), note: null },
      { branchId: "b1", date: dd(-2), byUserId: "u4", at: at(-2, 21, 0), note: null },
      { branchId: "b1", date: dd(-1), byUserId: "u4", at: at(-1, 21, 15), note: "Handed to bank pickup" },
      { branchId: "b2", date: dd(-6), byUserId: "u18", at: at(-6, 21, 30), note: null },
      { branchId: "b2", date: dd(-5), byUserId: "u18", at: at(-5, 21, 0), note: null },
      { branchId: "b2", date: dd(-4), byUserId: "u18", at: at(-4, 21, 0), note: null },
      { branchId: "b2", date: dd(-3), byUserId: "u18", at: at(-3, 21, 0), note: null },
      { branchId: "b2", date: dd(-2), byUserId: "u18", at: at(-2, 21, 0), note: null }
    ];
    // Counted = expected (+ the seeded short) at close; worked out from the ledger so the numbers always add up.
    (function () {
      var byB = {};
      D.cashDays.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (c) {
        var open = byB[c.branchId] != null ? byB[c.branchId] : D.cashFloat[c.branchId], cin = 0, cout = 0;
        D.collections.forEach(function (x) { var d = new Date(x.at), k = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
          if (x.branchId === c.branchId && k === c.date && x.method === "Cash" && !x.noCash && new Date(x.at) <= new Date(c.at)) { if (x.amount >= 0) cin += x.amount; else cout -= x.amount; } });   // #159: after the close -> next open day
        c.opening = open; c.cashIn = cin; c.cashOut = cout; c.expected = open + cin - cout; c.counted = c.expected + (c.short || 0); c.diff = c.counted - c.expected;
        c.reason = c.reason || null; delete c.short; byB[c.branchId] = c.counted;
      });
    })();
    // #167 Cash close by shift (option B). Every seeded closed day = two shifts (morning SE 07:00–15:00, evening SE 15:00 – the old close time),
    // closed by the SE holding the cash; the old day close is now the CM's "Check day". Shift expected = opening + cash in − cash out in its time.
    // Open on purpose: Sec 31 today (Priya's shift, started 07:00), Sec 65 today (Arjun). Sec 65 yesterday: the evening SE forgot -> auto-closed
    // after 12 h as "Not counted" (red for the CM), so that day is not done and can't be checked.
    var SE = { b1: ["u6", "u5"], b2: ["u7", "u20"], b3: ["u10", "u11"] };
    function cashBetween(b, from, to) { var cin = 0, cout = 0; D.collections.forEach(function (x) { if (x.branchId === b && x.method === "Cash" && !x.noCash && new Date(x.at) >= new Date(from) && (!to || new Date(x.at) <= new Date(to))) { if (x.amount >= 0) cin += x.amount; else cout -= x.amount; } }); return { cin: cin, cout: cout }; }
    function hourOf(date, h) { var d = new Date(date + "T00:00"); d.setHours(h, 0, 0, 0); return d.toISOString(); }
    D.cashShifts = []; var sq = 0;
    function shift(b, date, h0, end, by, opening, status, extra) {
      var start = hourOf(date, h0), io = cashBetween(b, start, end), exp = opening + io.cin - io.cout;
      var s = Object.assign({ id: "sh" + (++sq), branchId: b, startAt: start, endAt: end, openedBy: by, closedBy: status === "Closed" ? by : null, status: status, opening: opening, cashIn: io.cin, cashOut: io.cout, expected: exp, counted: status === "Closed" ? exp : null, diff: status === "Closed" ? 0 : null, reason: null, auto: false }, extra || {});
      D.cashShifts.push(s); return s;
    }
    D.cashDays.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (c) {
      var mid = hourOf(c.date, 15), a = shift(c.branchId, c.date, 0, mid, SE[c.branchId][0], c.opening, "Closed");
      var e = shift(c.branchId, c.date, 15, c.at, SE[c.branchId][1], a.counted, "Closed");
      if (c.diff) { e.counted = e.expected + c.diff; e.diff = c.diff; e.reason = c.reason; }
      c.checkedBy = c.byUserId; c.checkedAt = c.at;   // the old "Close day" record = the CM's day check
    });
    // Sec 65 yesterday: the evening shift was never closed -> auto-closed 12 h after it started, "Not counted".
    var y = dd(-1), lastB2 = D.cashDays.filter(function (c) { return c.branchId === "b2"; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
    var y1 = shift("b2", y, 0, hourOf(y, 15), "u7", lastB2.counted, "Closed");
    var y2s = hourOf(y, 15), y2e = new Date(new Date(y2s).getTime() + 12 * 3600e3).toISOString();
    shift("b2", y, 15, y2e, "u20", y1.counted, "Not counted", { auto: true, closedBy: null });
    // Today: open shifts (the drawer is still in use).
    var lastB1 = D.cashShifts.filter(function (x) { return x.branchId === "b1"; }).slice(-1)[0];
    shift("b1", dd(0), 7, null, "u6", lastB1.counted, "Open");
    shift("b2", dd(0), 7, null, "u7", y1.counted, "Open", { note: "Opening = last counted cash (the Not counted shift is not trusted)" });
    // the open shifts started 3 hours ago (sign-in), so the 12-hour auto-close never hits them while the demo runs
    D.cashShifts.forEach(function (x) { if (x.status === "Open") x.startAt = new Date(Date.now() - 3 * 3600e3).toISOString(); });
  })(window.DUMMY);
  // ---------- #160–#163 Release 2 (docs/release-2-spec.md): Assessment, Onboarding checklist ----------
  (function (D) {
    function day(o, h, m) { var d = new Date(); d.setDate(d.getDate() + o); d.setHours(h == null ? 10 : h, m || 0, 0, 0); return d.toISOString(); }
    function dd(o) { var d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function P(id) { return D.people.filter(function (p) { return p.id === id; })[0]; }
    D.r2GoLive = dd(-30);   // MOCKUP: release 2 went live 30 days ago (first due dates of existing clients spread over 45 days from here)
    // Outcomes: CEO-editable list, each with a FIXED behaviour (next). for: "nopt" = client without PT, "pt" = client with PT, "any".
    D.assessOutcomes = [
      { id: "ao1", name: "Agreed to PT", for: "nopt", next: "quote", active: true },
      { id: "ao2", name: "Give a PT trial", for: "nopt", next: "trial", active: true },
      { id: "ao3", name: "Will think", for: "any", next: "followup", active: true },
      { id: "ao4", name: "Not interested", for: "any", next: "reason", active: true },
      { id: "ao5", name: "Trainer on track", for: "pt", next: "none", active: true },
      { id: "ao6", name: "Needs improvement", for: "pt", next: "change", active: true },
      { id: "ao7", name: "PT renewal recommended", for: "pt", next: "quote", active: true },
      { id: "ao8", name: "Client did not come / refused", for: "any", next: "reason", active: true }
    ];
    // Forms list (like follow-up types): name · required · first time only / every time · active. A used form is never deleted.
    D.assessForms = [
      { id: "af1", name: "Pre-assessment (client-signed)", required: true, when: "first", active: true },
      { id: "af2", name: "Fitness analysis", required: false, when: "every", active: true },
      { id: "af3", name: "Assessment chart", required: false, when: "every", active: true },
      { id: "af4", name: "Fitness consultation", required: false, when: "first", active: true },
      { id: "af5", name: "Body scan (Evolt 360)", required: false, when: "every", active: true }
    ];
    // Onboarding checklist items: name · role · days to do · ONE fixed "ticks itself when" rule (or manual).
    D.onboardItems = [
      { id: "ob1", name: "FF ID", role: "SE", days: 0, rule: "ffId", active: true },
      { id: "ob2", name: "Key fob", role: "SE", days: 0, rule: "keyFob", active: true },
      { id: "ob3", name: "Documents / ID photo", role: "SE", days: 1, rule: "docType", docTypes: ["dt1", "dt4"], active: true },   // #171: ID proof AND Photo
      { id: "ob4", name: "Client app login", role: "SE", days: 1, rule: "appLogin", active: true },
      { id: "ob5", name: "Intro session", role: "GT trainer", days: 7, rule: "manual", active: true }
    ];
    D.onboardRules = [["ffId", "FF ID is saved"], ["keyFob", "A key fob is issued"], ["document", "A document is uploaded on the profile"], ["docType", "Document of type uploaded"], ["appLogin", "The client signs in to the client app the first time"], ["manual", "Manual: marked done with a comment"]];
    // Onboarding facts on people (client app first sign-in; intro session assigned / done).
    P("p50").appLoginAt = day(-6, 19);
    P("p50").intro = { assignedUserId: "u13", assignedBy: "u9", assignedAt: day(-6, 12) };
    P("p19").appLoginAt = day(-25, 20);
    P("p19").intro = { assignedUserId: "u8", assignedBy: "u4", assignedAt: day(-26), doneAt: day(-22, 18), doneBy: "u8", comment: "Showed the floor, machines and locker; booked first class" };
    D.docs.push({ personId: "p19", type: "ID proof", name: "Aadhaar copy.pdf", at: day(-26, 11), by: "u6" }, { personId: "p19", type: "Photo", name: "Photo.jpg", at: day(-26, 11), by: "u6" });
    D.timeline.push(
      { personId: "p19", at: day(-26, 11, 5), kind: "milestone", text: "Onboarding · Documents / ID photo ticked itself (document uploaded)", by: null },
      { personId: "p19", at: day(-25, 20, 1), kind: "milestone", text: "Onboarding · Client app login ticked itself (first sign-in)", by: null },
      { personId: "p19", at: day(-22, 18), kind: "milestone", text: "Onboarding · Intro session done · Showed the floor, machines and locker; booked first class", by: "u8" },
      { personId: "p50", at: day(-6, 12), kind: "milestone", text: "Onboarding · Intro session assigned to Sanjay", by: "u9" });
    // Assessments (the new regular check). status Due / InProgress / Closed; step = last step reached (1–5); by null = System.
    function A(o) { return Object.assign({ status: "Due", by: null, note: "", createdAt: day(-1, 2), trainerUserId: null, assignedBy: null, date: null, windowEnd: null, step: 0, forms: {}, doctor: null, doctorNote: "", numbers: {}, goal: "", strengths: "", weak: "", outcome: null, outcomeNote: "", followUpDate: null, closedAt: null, closedBy: null, resched: [], ptTrialId: null }, o); }
    D.assessments = [
      A({ id: "as1", personId: "p60", branchId: "b3", dueDate: dd(-2), createdAt: day(-2, 2) }),
      A({ id: "as2", personId: "p61", branchId: "b3", dueDate: dd(-4), createdAt: day(-4, 2), status: "InProgress", trainerUserId: "u13", assignedBy: "u9", date: dd(-3), windowEnd: dd(4), step: 3,
        forms: { af1: "Pre-assessment Meghna (signed).pdf", af2: "Fitness analysis.jpg" }, doctor: "No" }),
      A({ id: "as3", personId: "p62", branchId: "b3", dueDate: dd(-14), createdAt: day(-14, 2), status: "InProgress", trainerUserId: "u13", assignedBy: "u9", date: dd(-9), windowEnd: dd(-2), step: 2,
        resched: [{ from: dd(-12), to: dd(-11), reason: "Client travelling", by: "u9", at: day(-13) }, { from: dd(-11), to: dd(-9), reason: "Client unwell", by: "u9", at: day(-11) }] }),
      A({ id: "as4", personId: "p63", branchId: "b3", dueDate: dd(-24), createdAt: day(-24, 2), status: "Closed", trainerUserId: "u13", assignedBy: "u9", date: dd(-22), windowEnd: dd(-15), step: 5,
        forms: { af1: "Pre-assessment Isha (signed).pdf", af5: "Evolt scan.pdf" }, doctor: "No", numbers: { height: 162, weight: 64, fat: 29, muscle: 42, visceral: 6, waist: 78 }, goal: "Lose 5 kg by March", strengths: "Good stamina", weak: "Lower back, posture",
        outcome: "ao3", followUpDate: dd(3), outcomeNote: "Will decide after her trip", closedAt: day(-20, 18), closedBy: "u9" }),
      A({ id: "as5", personId: "p24", branchId: "b3", dueDate: dd(-52), createdAt: day(-52, 2), status: "Closed", trainerUserId: "u13", assignedBy: "u9", date: dd(-51), windowEnd: dd(-44), step: 5,
        forms: { af1: "Pre-assessment (signed).pdf" }, doctor: "No", numbers: { height: 175, weight: 82, fat: 24 }, outcome: "ao5", closedAt: day(-50, 17), closedBy: "u9" }),
      A({ id: "as6", personId: "p50", branchId: "b3", dueDate: dd(-8), createdAt: day(-8, 2), status: "Closed", trainerUserId: "u13", assignedBy: "u9", date: dd(-8), windowEnd: dd(-1), step: 5,
        forms: { af1: "Pre-assessment Nandini (signed).pdf", af2: "Fitness analysis.pdf" }, doctor: "No", numbers: { height: 160, weight: 70, fat: 33, waist: 84 }, goal: "Get fit for the wedding", strengths: "Motivated", weak: "Knees",
        outcome: "ao1", outcomeNote: "Premium PT 3 months", closedAt: day(-8, 18), closedBy: "u9" }),
      A({ id: "as7", personId: "p66", branchId: "b3", dueDate: dd(-12), createdAt: day(-12, 2), status: "Closed", assignedBy: "u9", trainerUserId: "u13", date: dd(-11), windowEnd: dd(-4), step: 5,
        outcome: "ao8", outcomeNote: "Did not come twice, will try next cycle", closedAt: day(-3, 19), closedBy: "u9" }),
      // SE "PT interest" on a client opens an assessment now (Due today, by the SE).
      A({ id: "as8", personId: "p19", branchId: "b1", dueDate: dd(0), createdAt: day(0, 9, 15), by: "u6", note: "PT interest from Priya · Client asked · wants to build strength" }),
      // #170 (Q47): trainer finished steps 2-4 and sent it for review; still In progress, MXM / CM picks the outcome.
      A({ id: "as9", personId: "p69", branchId: "b3", dueDate: dd(-3), createdAt: day(-3, 2), status: "InProgress", trainerUserId: "u13", assignedBy: "u9", date: dd(-2), windowEnd: dd(5), step: 4,
        forms: { af1: "Pre-assessment Ritika (signed).pdf" }, doctor: "No", numbers: { height: 158, weight: 61, fat: 30 }, goal: "Better form and posture", strengths: "Trains daily", weak: "Shoulders" })
    ];
    D.timeline.push(
      { personId: "p61", at: day(-3, 11), kind: "milestone", text: "Assessment started · trainer Sanjay · finish within 7 days", by: "u9" },
      { personId: "p63", at: day(-20, 18), kind: "milestone", text: "Assessment closed · Will think · follow-up set", by: "u9" },
      { personId: "p50", at: day(-8, 18), kind: "milestone", text: "Assessment closed · Agreed to PT · quote next", by: "u9" },
      { personId: "p19", at: day(0, 9, 15), kind: "milestone", text: "Assessment due today · PT interest from Priya", by: "u6" });
  })(window.DUMMY);
  // ---------- #164 Part 22 (docs/upgrade-spec.md): one finished Upgrade + RM assigns intro sessions ----------
  (function (D) {
    function day(o, h, m) { var d = new Date(); d.setDate(d.getDate() + o); d.setHours(h == null ? 10 : h, m || 0, 0, 0); return d.toISOString(); }
    function P(id) { return D.people.filter(function (p) { return p.id === id; })[0]; }
    // Harsh (Sec 65): Quarterly ₹8,000 (paid, started 3 Dec) -> Half-Yearly ₹14,000 yesterday by Arjun. Difference ₹6,000 paid by UPI.
    // Same start date; end = start + 180 days. Old line keeps its amounts and shows "Upgraded"; one new bill for the difference.
    var p = P("p13"), m = p.membership, at = day(-1, 17, 20), s = new Date(m.start); s.setDate(s.getDate() + 179);
    m.upgrades = [{ at: at, byUserId: "u7", branchId: "b2", from: { packageId: "pk5", package: "Quarterly Membership", billed: 8000, end: m.end }, to: { packageId: "pk6", package: "Half-Yearly Membership", price: 14000 },
      diff: 6000, oldDue: 0, discount: 0, toPay: 6000, paid: 6000, receiptNo: "S65-000071", gstRate: 5 }];
    m.packageId = "pk6"; m.package = "Half-Yearly Membership"; m.price = 14000; m.finalPrice = 14000; m.end = s.toISOString();
    m.payment.total += 6000; m.payment.paid += 6000;
    m.payment.receipts.push({ no: "S65-000071", at: at, by: "u7", upgrade: true, rows: [{ method: "UPI", amount: 6000, ref: "UPI-77120901", slip: null }] });
    D.collections.push({ id: "colU1", no: "S65-000071", at: at, branchId: "b2", personId: "p13", type: "Sale payment", tag: "Upgrade", method: "UPI", ref: "UPI-77120901",
      amount: 6000, gstRate: 5, gst: Math.round(6000 * 5 / 105 * 100) / 100, byUserId: "u7", note: "Upgrade Quarterly → Half-Yearly Membership", noCash: false });
    // #165: a SYSTEM task (created by the system, not by staff) shows on the profile Tasks tab with a "System" tag.
    D.workTasks.push({ id: "t20", title: "Collect key fob · membership ended", assignedUserId: "u6", dueAt: day(1, 18), priority: "Medium", personId: "p22", status: "Open", note: "Created by the system", system: true });
    D.timeline.push({ personId: "p13", at: at, kind: "milestone", text: "Upgraded Quarterly → Half-Yearly Membership by Arjun · difference ₹6,000 · paid ₹6,000", by: "u7" });
  })(window.DUMMY);
  packages.forEach(function (p) { p.tenantId = "t1"; });
})();
