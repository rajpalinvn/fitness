/* Shared mockup behaviour: drawer, modal, tabs, toasts, role + branch state,
   and data helpers used by every page AND the shell (so numbers always match).
   The shell itself (sidebar, top bar, dropdowns, palette) lives in shell.js. */
(function () {
  var App = {};

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  App.$ = $; App.$all = $all;

  function overlay() {
    var o = $(".overlay");
    if (!o) { o = document.createElement("div"); o.className = "overlay"; document.body.appendChild(o); o.addEventListener("click", App.closeAll); }
    return o;
  }
  function syncOverlay() { overlay().classList.toggle("open", !!$(".drawer.open, .modal.open")); }

  // ---------- Drawer / modal ----------
  var returnFocus = [];
  // #171 rule a: a modal's form sits in one section card on a light neutral body. Re-wraps when the modal redraws its body.
  function cardBody(el) {
    var b = el.classList.contains("modal") && el.querySelector(":scope > .modal-body, :scope .modal-body"); if (!b) return;
    var wrap = function () {
      var kids = Array.prototype.slice.call(b.childNodes).filter(function (n) { return n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()); });
      if (!kids.length || (kids.length === 1 && kids[0].classList && kids[0].classList.contains("modal-card"))) return;
      var c = kids.filter(function (k) { return k.classList && k.classList.contains("modal-card"); })[0];
      if (!c) { c = document.createElement("div"); c.className = "modal-card"; b.appendChild(c); }
      kids.forEach(function (k) { if (k !== c) c.appendChild(k); });   // anything added later joins the same card
    };
    wrap();
    if (!b._cardObs && window.MutationObserver) { b._cardObs = new MutationObserver(wrap); b._cardObs.observe(b, { childList: true }); }
  }
  function open(id) {
    var el = document.getElementById(id); if (!el) return;
    cardBody(el);
    returnFocus.push(document.activeElement);
    el.classList.remove("closing"); el.classList.add("open"); syncOverlay();
    var f = el.querySelector("input, select, textarea, button:not([data-close])"); if (f) setTimeout(function () { f.focus(); }, 50);
  }
  App.openDrawer = open;
  App.openModal = open;
  App.close = function (el) {
    if (!el || !el.classList.contains("open")) return;
    // A drawer in a work mode (e.g. Sell mode) goes back to its normal view first (Esc / outside click).
    if (el.beforeClose && el.beforeClose() === false) return;
    el.classList.remove("open"); syncOverlay();
    // #169: a modal fades + scales out (the drawer slides out by its CSS transition)
    if (el.classList.contains("modal")) { el.classList.add("closing"); setTimeout(function () { if (!el.classList.contains("open")) el.classList.remove("closing"); }, 160); }
    if (el.onCloseHook) el.onCloseHook();
    var r = returnFocus.pop(); if (r && r.focus && document.contains(r)) r.focus();
  };
  App.closeAll = function () {
    // close the top-most layer first: modal before drawer
    var m = $all(".modal.open"); if (m.length) { App.close(m[m.length - 1]); return; }
    $all(".drawer.open").forEach(function (d) { App.close(d); });
  };

  // ---------- Tabs: <div data-tabs> .tab[data-tab=x] + .tab-panel[data-panel=x] ----------
  App.initTabs = function (root) {
    $all("[data-tabs]", root).forEach(function (group) {
      $all(".tab", group).forEach(function (tab) {
        tab.addEventListener("click", function () {
          $all(".tab", group).forEach(function (t) { t.classList.toggle("active", t === tab); });
          $all(".tab-panel", group).forEach(function (p) { p.classList.toggle("active", p.dataset.panel === tab.dataset.tab); if (p.dataset.panel === tab.dataset.tab) { p.classList.remove("fx-fade"); void p.offsetWidth; p.classList.add("fx-fade"); } });
        });
      });
    });
  };

  // ---------- Toasts ----------
  App.toast = function (msg, kind) {
    var box = $(".toasts"); if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("role", "status"); document.body.appendChild(box); }
    var t = document.createElement("div"); t.className = "toast " + (kind || ""); t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3000);
  };

  // ---------- Role + branch state (remembered for the browser session) ----------
  function sessionGet(k) { try { return sessionStorage.getItem("mock." + k); } catch (e) { return null; } }
  function sessionSet(k, v) { try { sessionStorage.setItem("mock." + k, v); } catch (e) {} }
  App.sessionGet = sessionGet; App.sessionSet = sessionSet;
  App.state = {
    role: sessionGet("role") || (window.DUMMY && DUMMY.currentRole) || "Sales Executive",
    branchId: sessionGet("branch") || (window.DUMMY && DUMMY.currentBranchId) || "all"
  };
  function emit() { document.dispatchEvent(new CustomEvent("mock:context", { detail: App.state })); }
  App.setRole = function (role) { App.state.role = role; sessionSet("role", role); sessionSet("person", ""); emit(); App.toast("Viewing as " + role, ""); };
  // #172 add-on 3: View as Role -> Branch -> Person. The person is kept in sessionStorage only ("mock.person"; resets with the tab).
  // Every page then uses THAT person (App.me / App.demoUser): own leads and clients, branch scope, cross-branch search, sales.
  App.viewAsPeople = function (role, branchId) {
    return DUMMY.users.filter(function (u) { return u.role === role && !u.platform && u.active !== false && (!branchId || u.branchIds.indexOf(branchId) > -1); });
  };
  App.viewAsBranches = function (role) {
    var ids = {}; App.viewAsPeople(role).forEach(function (u) { u.branchIds.forEach(function (b) { ids[b] = 1; }); });
    return DUMMY.branches.filter(function (b) { return ids[b.id]; });
  };
  App.setViewAs = function (role, personId, opts) {
    var u = App.byId(DUMMY.users, personId);
    App.state.role = role; sessionSet("role", role); sessionSet("person", u ? u.id : "");
    if (u && u.branchIds.length === 1) { App.state.branchId = u.branchIds[0]; sessionSet("branch", u.branchIds[0]); }
    else if (u && App.state.branchId !== "all" && u.branchIds.indexOf(App.state.branchId) < 0) { App.state.branchId = "all"; sessionSet("branch", "all"); }
    emit(); if (!(opts && opts.silent)) App.toast("Viewing as " + App.viewAsLabel(), "");
  };
  // "Priya · SE · Sec 31" (top-bar chip; the full text is in its tooltip)
  App.viewAsLabel = function () {
    var u = App.demoUser(); if (!u) return App.state.role;
    var multi = u.branchIds.length > 1, all = u.branchIds.length >= DUMMY.branches.length;
    return App.firstName(u) + " · " + App.roleShort(u) + (all ? " · All branches" : multi ? " · " + u.branchIds.map(App.branchName).join(", ") : u.branchIds.length ? " · " + App.branchName(u.branchIds[0]) : "");
  };
  App.setBranch = function (id) {
    App.state.branchId = id; sessionSet("branch", id); emit();
    App.toast("Branch: " + App.branchName(id), "");
  };
  // Pages call this after changing dummy data so the shell badges update.
  App.dataChanged = function () { document.dispatchEvent(new CustomEvent("mock:data")); };

  // ---------- Small helpers for rendering dummy data ----------
  App.empty = function (v, fallback) { return (v === null || v === undefined || v === "") ? (fallback || "—") : v; };
  App.byId = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  App.branchName = function (id) {
    if (!id || id === "all") return "All branches";
    var b = App.byId(DUMMY.branches, id); return b ? b.name : "—";
  };
  // Initials (#124): first letter of the FIRST word + first letter of the LAST word ("Priya Kumar Sharma" -> PS).
  App.initials = function (name) {
    var w = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!w.length) return "";
    return (w[0].charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : "")).toUpperCase();
  };
  // Branches (#124): region, state, multi-branch roles.
  App.regionName = function (id) { var r = App.byId(DUMMY.regions, id); return r ? r.name : "—"; };
  App.stateName = function (code) { var s = DUMMY.states.filter(function (x) { return x.code === code; })[0]; return s ? s.name : "—"; };
  App.MULTI_BRANCH_ROLES = ["REGIONAL_MANAGER", "FINANCE", "HR", "MARKETING"];   // CEO = all branches; every other role exactly one
  App.roleBranchMode = function (roleKey) {
    var r = DUMMY.roles.filter(function (x) { return x.key === roleKey; })[0];
    if (!r) return "single";
    return App.isTopShort(r.short) ? "all" : App.MULTI_BRANCH_ROLES.indexOf(roleKey) > -1 ? "multi" : "single";
  };
  App.branchCM = function (branchId) { return DUMMY.users.filter(function (u) { return u.roleKey === "CLUB_MANAGER" && u.branchIds.indexOf(branchId) > -1; }); };
  App.formatDate = function (iso) {
    if (!iso) return "Not set yet";
    var d = new Date(iso); if (isNaN(d)) return "Not set yet";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + ", " +
      d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  };
  // Follow-up status (decision #24) — THE ONLY place this rule lives; list badge,
  // NEXT STEP box, sidebar badges and "Needs attention" all call it.
  // Compared by calendar DATE, never by time:
  //   due date before today -> red "Overdue"
  //   due today (even if the time has passed) -> amber "Due today"
  //   due after today -> green "Scheduled";  no follow-up -> red "No follow-up set"
  App.followUpStatus = function (iso) {
    if (!iso) return { cls: "red", badge: "badge-danger", text: "No follow-up set" };
    var due = new Date(iso); due.setHours(0, 0, 0, 0);
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (due < today) return { cls: "red", badge: "badge-danger", text: "Overdue" };
    if (due.getTime() === today.getTime()) return { cls: "amber", badge: "badge-warning", text: "Due today" };
    return { cls: "green", badge: "badge-success", text: "Scheduled" };
  };
  App.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  App.isDebug = function () { return /[?&]debug\b/.test(location.search); };

  // ---------- Date + text helpers (human language) ----------
  App.startOfDay = function (d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  App.daysFromToday = function (iso) { return Math.round((App.startOfDay(iso) - App.startOfDay(new Date())) / 86400000); };
  App.fmtDay = function (iso) { return new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }); };
  App.fmtTime = function (iso) { return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }); };
  App.fmtDate = function (iso) { return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  App.fmtWhen = function (iso) { return App.fmtDay(iso) + ", " + App.fmtTime(iso); };
  // Follow-ups store dueDate ("YYYY-MM-DD") + optional dueTime ("HH:MM"). Work tasks still use dueAt.
  App.dueIso = function (x) {
    if (!x) return null;
    if (x.dueDate) return new Date(x.dueDate + "T" + (x.dueTime || "00:00")).toISOString();
    return x.dueAt || null;
  };
  App.fmtDue = function (x) {
    if (x && x.dueDate) return App.fmtDay(App.dueIso(x)) + (x.dueTime ? ", " + App.fmtTime(App.dueIso(x)) : "");
    return App.fmtWhen(App.dueIso(x));
  };
  App.dueTimeText = function (x) { return x && x.dueDate && !x.dueTime ? "any time" : App.fmtTime(App.dueIso(x)); };
  // "today", "tomorrow", "Fri", "12 Nov"
  App.fmtShortWhen = function (iso) {
    var d = App.daysFromToday(iso);
    if (d === 0) return "today"; if (d === 1) return "tomorrow"; if (d === -1) return "yesterday";
    if (d > 1 && d < 7) return new Date(iso).toLocaleDateString("en-IN", { weekday: "short" });
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };
  App.fmtMoney = function (n) { return n == null ? "—" : "₹" + Number(n).toLocaleString("en-IN"); };
  // Money with exactly 2 decimals, used for GST (decision #78): ₹1,196.10
  App.fmtMoney2 = function (n) { return n == null || isNaN(n) ? "—" : "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  App.firstName = function (u) { return u ? u.name.split(" ")[0] : "Someone"; };
  // #137 H: a staff name on screen always carries the short role: "Arjun Nair (SE)".
  App.userName = function (id) { var u = App.byId(DUMMY.users, id); return u ? App.userLabel(u) : "Not set yet"; };
  // #137 H: short role everywhere a person is shown ("Arjun Mehta (SE)"), never the full role name.
  App.roleShort = function (u) {
    if (!u) return "";
    var r = DUMMY.roles.filter(function (x) { return x.key === u.roleKey || x.name === u.role; })[0] || (DUMMY.platformRoles || []).filter(function (x) { return x.key === u.roleKey; })[0];
    return r ? r.short : u.role;
  };
  App.userLabel = function (id) { var u = typeof id === "object" ? id : App.byId(DUMMY.users, id); return u ? u.name + " (" + App.roleShort(u) + ")" : "Not set yet"; };
  App.userTag = function (id) { var u = typeof id === "object" ? id : App.byId(DUMMY.users, id); return u ? App.firstName(u) + " " + App.roleShort(u) : "System"; };
  App.userBranches = function (u) { return u ? u.branchIds.map(App.branchName).join(", ") : ""; };
  App.isActiveUser = function (u) { return !!u && u.active !== false; };

  // ---------- Follow-up types + outcomes (#137 A): company-wide admin lists, never deleted ----------
  var FU = {};
  FU.types = function () { return DUMMY.fuTypes; };
  FU.outcomes = function () { return DUMMY.fuOutcomes; };
  FU.type = function (idOrName) { return DUMMY.fuTypes.filter(function (t) { return t.id === idOrName || t.name === idOrName; })[0] || null; };
  FU.typeOf = function (f) { return (f && (FU.type(f.typeId) || FU.type(f.type))) || null; };
  FU.outcome = function (idOrName) { return DUMMY.fuOutcomes.filter(function (o) { return o.id === idOrName || o.name === idOrName; })[0] || null; };
  FU.outcomeOf = function (f) { return (f && (FU.outcome(f.outcomeId) || FU.outcome(f.outcome))) || null; };
  function onKind(on, p) { return on === "Both" || (p && p.kind === "Client" ? on === "Clients" : on === "Leads"); }
  // Types staff may pick in Add follow-up: active, made by Staff, used on this person's kind. System types never show.
  FU.staffTypes = function (p) { return DUMMY.fuTypes.filter(function (t) { return t.active && t.madeBy === "Staff" && onKind(t.usedOn, p); }); };
  // Outcomes for a follow-up in one group: active, shows for its type (none ticked = all) and the person's kind.
  FU.outcomesFor = function (f, p, group, list) {
    var t = FU.typeOf(f);
    return (list || DUMMY.fuOutcomes).filter(function (o) { return o.active && o.group === group && onKind(o.on, p) && (!o.types.length || (t && o.types.indexOf(t.id) > -1)); });
  };
  // Save is refused if any active type would have no active outcome in a group (#137 A). Returns the problems in plain words.
  FU.problems = function (types, outcomes) {
    var out = [];
    types.filter(function (t) { return t.active; }).forEach(function (t) {
      ["Talked", "Not talked"].forEach(function (g) {
        ["Leads", "Clients"].forEach(function (k) {
          if (t.usedOn !== "Both" && t.usedOn !== k) return;
          var ok = outcomes.some(function (o) { return o.active && o.group === g && (o.on === "Both" || o.on === k) && (!o.types.length || o.types.indexOf(t.id) > -1); });
          if (!ok) out.push(t.name + " has no active \u201c" + g + "\u201d outcome for " + k.toLowerCase());
        });
      });
    });
    return out.filter(function (x, i, a) { return a.indexOf(x) === i; });
  };
  FU.verb = function (channel) { return { Call: "call", Message: "message", Visit: "visit", Trial: "trial visit", Payment: "payment follow-up" }[channel] || "follow-up"; };
  // Saved lists live in the session (mockup) so every page sees the same types and outcomes.
  (function () { var c = jget("fuConfig", null); if (c && c.types && c.outcomes) { DUMMY.fuTypes = c.types; DUMMY.fuOutcomes = c.outcomes; } })();
  FU.save = function (types, outcomes, log) {
    DUMMY.fuTypes = types; DUMMY.fuOutcomes = outcomes; jset("fuConfig", { types: types, outcomes: outcomes });
    DUMMY.lists.followUpTypes = types.filter(function (t) { return t.active && t.madeBy === "Staff"; }).map(function (t) { return t.name; });
    if (log && log.length && App.Perm && App.Perm.audit) App.Perm.audit(log.map(function (x) { return Object.assign({ tab: "Follow-ups" }, x); }));
  };
  App.FU = FU;
  // Top role (#121): the real app has a "top role" flag on the role, not a role name. The top role = the tenant role that
  // reports to nobody (CEO in this tenant). isTopRole() = the current View-as user; isTopShort(short) = a grid column.
  App.topRole = function () { return DUMMY.roles.filter(function (r) { return !r.reportsTo; })[0] || null; };
  App.isTopShort = function (short) { var t = App.topRole(); return !!t && t.short === short; };
  App.isTopRole = function (roleName) { var t = App.topRole(); return !!t && t.name === (roleName || App.state.role); };
  App.me = function () { return App.demoUser() || DUMMY.users[0]; };
  App.addTimeline = function (personId, kind, text, extra) {
    DUMMY.timeline.push(Object.assign({ personId: personId, at: new Date().toISOString(), kind: kind, text: text, by: App.me().id }, extra || {}));
    var p = App.byId(DUMMY.people, personId); if (p) p.lastActivityAt = new Date().toISOString();
  };
  // Mobile digits without country code / leading 0 (decision #11).
  App.mobileDigits = function (s) {
    var d = String(s || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  };
  // Phone numbers are STORED as E.164 (#118): "+91" + 10 digits (person.phone; staff user.mobile). The display keeps
  // "+91 90000 01234". Every duplicate check normalizes the typed number to E.164 first.
  App.toE164 = function (cc, input) {
    var raw = String(input || "").trim(), c = cc || "+91";
    var m = /^\+(\d{1,3})[\s-]*(.*)$/.exec(raw); if (m && c === "+91" && m[1] !== "91" && raw.replace(/\D/g, "").length > 10) { c = "+" + m[1]; raw = m[2]; }
    var d = c === "+91" ? App.mobileDigits(raw) : raw.replace(/\D/g, "");
    return d ? c + d : "";
  };
  // Search by (part of) a number (#119): normalize like E.164 (drop +91 / 91 / leading 0, spaces) and match the stored E.164.
  App.phoneQuery = function (q) {
    var s = String(q || "").trim(), d = s.replace(/\D/g, "");
    if (/^\+\s*91/.test(s) || (d.length === 12 && d.indexOf("91") === 0)) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  };
  App.phoneMatches = function (p, q) { var d = App.phoneQuery(q); return d.length >= 3 && App.phoneOf(p).indexOf(d) > -1; };
  App.phoneOf = function (p) { return p.phone || App.toE164(p.cc, p.mobile); };
  // What a number already belongs to (#118): { kind: "staff", user } or { kind: "person", p }. exceptId = the person being edited.
  App.findByPhone = function (e164, exceptId) {
    if (!e164 || e164.length < 13) return null;
    var u = DUMMY.users.filter(function (x) { return x.mobile && x.mobile === e164; })[0]; if (u) return { kind: "staff", user: u };
    var p = DUMMY.people.filter(function (x) { return x.id !== exceptId && App.phoneOf(x) === e164; })[0];
    return p ? { kind: "person", p: p } : null;
  };
  // The message (#118). Staff: "This number belongs to a staff member". Lead: "Already a lead · Owner Priya · Sec 65".
  // Client: "Already a client · CL-1000 · Sec 31". "Open profile" only when the user can see that person.
  App.dupPhoneHtml = function (hit, openAttr) {
    if (!hit) return "";
    if (hit.kind === "staff") return "This number belongs to a staff member.";
    var o = hit.p, see = o.kind === "Client" ? App.scopeAllows("clients.view", o) : App.canSee(o);
    var txt = o.kind === "Client" ? "Already a client · " + App.esc(o.clientNo || "—") + " · " + App.esc(App.branchName(o.branchId))
      : "Already a lead · Owner " + App.esc(o.ownerUserId ? App.firstName(App.byId(DUMMY.users, o.ownerUserId)) : "Unassigned") + " · " + App.esc(App.branchName(o.branchId));
    return txt + (see ? ' <button type="button" class="link-btn" ' + openAttr + ' data-id="' + o.id + '">Open profile</button>' : "");
  };
  // Client membership status: green > 15 days left, amber <= 15 ("Renewal due soon"), red expired (decision #27).
  App.membershipStatus = function (m) {
    if (!m) return null;
    var left = App.daysFromToday(m.end);
    if (left < 0) return { cls: "red", badge: "badge-danger", text: "Expired", left: left };
    if (left <= 15) return { cls: "amber", badge: "badge-warning", text: "Renewal due soon", left: left };
    return { cls: "green", badge: "badge-success", text: "Active", left: left };
  };

  // ---------- Shared business helpers (single source for list + shell badges) ----------
  App.demoUser = function () {   // #172: the picked person (View as Role -> Branch -> Person) when it matches the role, else the role's demo user
    var pid = sessionGet("person"), u = pid && App.byId(DUMMY.users, pid);
    if (u && u.role === App.state.role) return u;
    return App.byId(DUMMY.users, DUMMY.roleDemoUser[App.state.role]);
  };

  // ---------- Masters: packages, tax, items (decisions #49–#56) ----------
  App.todayIso = function () { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  // Current price = latest priceHistory entry on or before today. Next = first future entry (if any).
  // Each price entry: { price, from, referenceMembershipPrice? }. Premium PT carries the reference price per entry (#92, #50 rule).
  // ---------- GST 2.0 (#144) ----------
  // Slabs 0 / 5 / 18 / 40 %. Each package / item has gstRate. Company setting salesRules.pricesIncludeGst (default Yes):
  //   Yes -> the price entered IS the bill amount; GST is worked out backwards.  No -> the price entered is the taxable value; GST is added on top.
  // Everything on a bill works on the bill amount (incl. GST); gstSplit always splits a bill amount by its line's rate.
  App.gstSlabs = function () { return DUMMY.gstSlabs.slice(); };
  App.pricesIncludeGst = function () { return !DUMMY.salesRules || DUMMY.salesRules.pricesIncludeGst !== false; };
  App.rateOf = function (x) { return typeof x === "number" ? x : x && typeof x.gstRate === "number" ? x.gstRate : 0; };
  // #145 rate history: the rate valid on a date (sales use the sale date; old bills keep the rate stored on them).
  App.rateOn = function (x, date) {
    if (typeof x === "number") return x;
    var r = x && typeof x.gstRate === "number" ? x.gstRate : 0, d = date || App.todayIso();
    ((x && x.gstHistory) || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; }).forEach(function (h) { if (h.from <= d) r = h.rate; });
    return r;
  };
  App.syncGst = function () { DUMMY.packages.concat(DUMMY.items).forEach(function (x) { if (x.gstHistory) x.gstRate = App.rateOn(x, App.todayIso()); }); };
  App.gstUpcoming = function (x) { var t = App.todayIso(); return ((x && x.gstHistory) || []).filter(function (h) { return h.from > t; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; })[0] || null; };
  App.billPrice = function (price, rate) { var r = App.rateOf(rate); return App.pricesIncludeGst() || !price ? price : Math.round(price * (100 + r)) / 100; };
  App.itemPrice = function (it) { return it ? App.billPrice(it.sellingPrice, it.gstRate) : 0; };
  App.gstLabel = function (rate) { return "GST " + App.rateOf(rate) + "%"; };
  App.priceInfo = function (pk) {
    var t = App.todayIso(), h = (pk.priceHistory || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    var cur = null, next = null;
    h.forEach(function (x) { if (x.from <= t) cur = x; else if (!next) next = x; });
    var e = cur || h[0] || null;
    return { price: e ? e.price : 0, refPrice: e && e.referenceMembershipPrice != null ? e.referenceMembershipPrice : null, next: next };
  };
  // Result of a package (decisions #92, #93): Free trial / Paid trial stay a Lead; Membership, PT, Premium PT = Paid, becomes a Client.
  App.saleResult = function (pk) {
    var price = pk.priceHistory ? App.priceInfo(pk).price : pk.price;
    if (pk.category === "Add-on") return { saleType: "Paid", type: "Add-on", text: price ? "Add-on" : "Add-on · free" };
    if (pk.isTrial && pk.category !== "Premium PT") return price ? { saleType: "Trial Paid", type: "Trial Paid", text: "Paid trial · stays a Lead · paid in full" } : { saleType: "Trial", type: "Trial", text: "Free trial · stays a Lead" };
    if (!price) return { error: "A price of 0 is only allowed for a trial." };
    if (pk.category === "Premium PT") return { saleType: "Paid", type: "Premium PT", text: "Paid · becomes a Client (membership + PT, 2 lines at sale)" };
    return { saleType: "Paid", type: pk.category, text: "Paid · becomes a Client" };
  };
  App.derivePackage = function (pk) {
    var r = App.saleResult(pk), info = App.priceInfo(pk);
    // #144: the selling price on a bill includes GST (added on top when "Prices include GST" = No).
    pk.price = App.billPrice(info.price, pk.gstRate); pk.referenceMembershipPrice = pk.category === "Premium PT" ? (info.refPrice == null ? null : App.billPrice(info.refPrice, pk.gstRate)) : null;
    pk.saleType = r.saleType || "Paid"; pk.type = r.type || pk.category;
    return pk;
  };
  // ---------- Trials (decision #94): p.trials[] = { id, type: Membership | PT, kind: free | paid, packageId, package, from, to, price, paid,
  // receiptNo, branchId, bookedByUserId, bookedAt, comment, approverUserId, approval: Pending | Approved | Rejected | "No approver available",
  // approvalRemark, approvedAt, endedFollowUpId, adjustedAt }. Limits are counted SEPARATELY per type, by mobile across all branches. ----------
  var Trial = {};
  Trial.label = function (type) { return type === "PT" ? "PT" : "membership"; };
  Trial.typeOf = function (pk) { return pk.category === "PT" ? "PT" : "Membership"; };
  Trial.list = function (p) { return (p && p.trials) || []; };
  Trial.isRunning = function (t) { return App.daysFromToday(t.from) <= 0 && App.daysFromToday(t.to) >= 0 && !t.adjustedAt && !t.endedEarlyAt; };
  Trial.isEnded = function (t) { return !!t.adjustedAt || !!t.endedEarlyAt || App.daysFromToday(t.to) < 0; };   // #140 F: all days "didn't come" = ended early
  Trial.running = function (p, type) { return Trial.list(p).filter(function (t) { return Trial.isRunning(t) && (!type || t.type === type); }); };
  Trial.anyRunning = function (p) { return Trial.running(p).length > 0; };
  Trial.lastEnded = function (p, type) {
    var l = Trial.list(p).filter(function (t) { return Trial.isEnded(t) && (!type || t.type === type); });
    l.sort(function (a, b) { return new Date(b.to) - new Date(a.to); }); return l[0] || null;
  };
  // Same person = same mobile (#11), across every record and branch.
  Trial.samePerson = function (p) { var e = App.phoneOf(p); return DUMMY.people.filter(function (o) { return App.phoneOf(o) === e; }); };
  Trial.freeUsed = function (p, type, branchId) {
    var n = 0; Trial.samePerson(p).forEach(function (o) { Trial.list(o).forEach(function (t) { if (t.kind === "free" && t.type === type && (!branchId || t.branchId === branchId)) n++; }); });
    return n;
  };
  Trial.countOfType = function (p, type) { var n = 0; Trial.samePerson(p).forEach(function (o) { Trial.list(o).forEach(function (t) { if (t.type === type) n++; }); }); return n; };
  // One running trial per type; free limits per type (settings); paid unlimited.
  Trial.cardState = function (p, pk) {
    var type = Trial.typeOf(pk), price = pk.price, perPerson = App.setting("freeTrialsPerPerson"), perBranch = App.setting("freeTrialsPerBranch");
    if (Trial.running(p, type).length) return { disabled: true, why: "A " + App.Trial.label(type) + " trial is already running" };
    // PT trials (#94 changed by #112): CM / MXM assessments. No limit by default (Settings "PT trials per person", 0 = no limit), no approval.
    if (type === "PT") {
      var lim = Number(App.setting("ptTrialsPerPerson")) || 0, cnt = Trial.countOfType(p, "PT");
      if (lim && cnt >= lim) return { disabled: true, why: cnt + " of " + lim + " PT trials used" };
      return { disabled: false, count: cnt, pt: true, limit: lim };
    }
    if (price > 0) return { disabled: false, count: Trial.countOfType(p, type) };
    var used = Trial.freeUsed(p, type), atBranch = Trial.freeUsed(p, type, p.branchId);
    if (used >= perPerson) return { disabled: true, why: used + " of " + perPerson + " free " + App.Trial.label(type) + " trials used" };
    if (atBranch >= perBranch) return { disabled: true, why: atBranch + " free " + App.Trial.label(type) + " trial" + (atBranch === 1 ? "" : "s") + " already at " + App.branchName(p.branchId) };
    return { disabled: false, used: used, perPerson: perPerson, count: Trial.countOfType(p, type) };
  };
  // Who may book: trials.book scope + the person's state (#94). Returns { show, disabled, why }.
  // PT trials only by pt.quote users (#112); membership trials by trials.book.
  // #160: never for a person with a running PT (the button does not show).
  Trial.canBookPT = function (p) { return !!p && App.scopeAllows("pt.quote", p, { strictOwn: true }) && !(App.hasRunningPt && App.hasRunningPt(p)); };
  Trial.canBook = function (p) {
    if (!p || !(App.scopeAllows("trials.book", p) || Trial.canBookPT(p))) return { show: false };
    // #129: clients don't book trials; only leads and Ex-clients (who book like a lead).
    // #130: active clients (Active / Renewal due) book a PT trial only (pt.quote users); Ex-clients book like a lead; Expired: none.
    if (p.kind === "Client") {
      var cst = App.clientStatus(p); if (!cst) return { show: false };
      if (cst.key === "ex") return { show: true, disabled: false };
      // #153: ANY person can get a PT trial / assessment (lead, client, expired, ex-client); membership trials stay for leads / ex-clients.
      return Trial.canBookPT(p) ? { show: true, disabled: false, ptOnly: true } : { show: false };
    }
    if (p.stage === "Lost") return { show: true, disabled: true, why: "Re-open the lead first" };
    if (p.stage === "Converted") return { show: false };
    return { show: true, disabled: false };
  };
  // Trial packages for this person: lead = Membership trials + PT trials with "Requires an active membership" OFF; active client = PT trials (ON or OFF).
  // #153: PT trial packages for anyone at the branch. "New clients only" (audience) and "Requires membership" apply to membership trials only.
  Trial.ptPackagesFor = function (p, atBranch) {
    var bid = atBranch || p.branchId;
    return DUMMY.packages.filter(function (x) { return x.active && x.isTrial && x.category === "PT" && x.branchIds.indexOf(bid) > -1; });
  };
  Trial.packagesFor = function (p, atBranch) {
    var bid = atBranch || p.branchId;   // #133: trial at MY branch on a cross-branch lead
    return DUMMY.packages.filter(function (x) {
      if (!x.active || !x.isTrial || x.category === "Add-on" || x.category === "Premium PT" || x.branchIds.indexOf(bid) < 0) return false;
      if (p.kind === "Client" && !(App.clientStatus(p) && App.clientStatus(p).key === "ex")) return x.category === "PT";
      return x.audience !== "Renewal" && (x.category === "Membership" || (x.category === "PT" && !x.requiresMembership));
    });
  };
  // Approvers (L1b): SM / CM / RM of the person's branch whose role has trials.approve; never the CEO.
  // #104: staff of the person's branch whose role has trials.approve at BRANCH scope. All-scope (e.g. CEO) is never listed (can approve any).
  Trial.approvers = function (p) {
    return DUMMY.users.filter(function (u) {
      var r = App.Perm.roleByName(u.role);
      return r && !u.platform && u.branchIds.indexOf(p.branchId) > -1 && App.Perm.get(r.short, "trials.approve") === "Branch";
    });
  };
  Trial.byId = function (id) { for (var i = 0; i < DUMMY.people.length; i++) { var t = App.byId(Trial.list(DUMMY.people[i]), id); if (t) return { p: DUMMY.people[i], t: t }; } return null; };
  // Pending approvals for the View-as user: asked from me, or every pending one for the CEO (incl. "No approver available").
  Trial.pendingApprovals = function () {
    var me = App.demoUser(), ceo = App.can("trials.approve") === "All", out = [];   // c9: All scope sees every pending one (no role name)
    if (!me || App.can("trials.approve") === "None") return out;
    DUMMY.people.forEach(function (p) { Trial.list(p).forEach(function (t) {
      if (t.approval !== "Pending" && t.approval !== "No approver available") return;
      if (ceo || t.approverUserId === me.id) out.push({ p: p, t: t });
    }); });
    out.sort(function (a, b) { return new Date(b.t.bookedAt) - new Date(a.t.bookedAt); });
    return out;
  };
  // Human lines for badges / NEXT STEP: one per running trial, else the last ended one.
  Trial.lines = function (p) {
    var run = Trial.running(p);
    if (run.length) return run.map(function (t) {
      var left = App.daysFromToday(t.to);
      return { t: t, running: true, text: (t.kind === "free" ? "Free " : "Paid ") + App.Trial.label(t.type) + " trial · " + (left === 0 ? "ends today" : "ends in " + left + (left === 1 ? " day" : " days")) };
    });
    var last = Trial.lastEnded(p);
    return last ? [{ t: last, running: false, text: "Trial ended " + (-App.daysFromToday(last.to)) + (App.daysFromToday(last.to) === -1 ? " day" : " days") + " ago · " + last.package }] : [];
  };
  Trial.approvalBadge = function (t) {
    var a = t.approval;
    if (a === "Not needed") return "";   // PT trial: the CM / MXM booker decides (#112)
    return a === "Approved" ? '<span class="badge badge-success">Approved</span>' : a === "Rejected" ? '<span class="badge badge-danger">Rejected</span>'
      : a === "No approver available" ? '<span class="badge badge-warning">No approver available</span>' : '<span class="badge badge-warning">Approval pending</span>';
  };
  // Trial ended (#94): the system creates "Trial ended · discuss plans" for the owner on the end date, once per trial,
  // unless an open follow-up already exists on / after that date. MOCKUP: done on page load (no server).
  Trial.ensureEndedFollowUps = function () {
    var made = 0;
    DUMMY.people.forEach(function (p) { Trial.list(p).forEach(function (t) {
      if (!Trial.isEnded(t) || t.endedFollowUpId || t.adjustedAt) return;
      var endDate = String(t.to).slice(0, 10), open = DUMMY.followUps.filter(function (f) { return f.personId === p.id && f.status === "Open" && f.dueDate >= endDate; })[0];
      if (open) { t.endedFollowUpId = open.id; return; }
      var f = { id: "f" + Date.now() + made, personId: p.id, type: "Trial ended", typeId: "ft5", dueDate: endDate, dueTime: null, ownerUserId: p.ownerUserId, status: "Open", outcome: null, note: "Trial ended · discuss plans", bySystem: true };
      DUMMY.followUps.push(f); t.endedFollowUpId = f.id; made++;
      DUMMY.timeline.push({ personId: p.id, at: t.to, kind: "milestone", text: (t.kind === "free" ? "Free " : "Paid ") + App.Trial.label(t.type) + " trial ended · " + t.package + " · follow-up set for " + App.firstName(App.byId(DUMMY.users, p.ownerUserId)), by: null });
    }); });
    return made;
  };
  App.Trial = Trial;
  // Paid MEMBERSHIP trial for the Convert adjust (#94): running, or ended within the buffer.
  App.paidTrialStatus = function (p, type) {
    var run = Trial.running(p, type || "Membership").filter(function (t) { return t.kind === "paid"; })[0];
    if (run) return { t: run, ended: false, left: App.daysFromToday(run.to), text: "Paid " + App.Trial.label(run.type) + " trial · " + (App.daysFromToday(run.to) === 0 ? "ends today" : "ends in " + App.daysFromToday(run.to) + " days") };
    var last = Trial.lastEnded(p, type || "Membership"); if (!last || last.kind !== "paid" || last.adjustedAt) return null;
    return { t: last, ended: true, left: App.daysFromToday(last.to), text: "Trial ended" };
  };
  document.addEventListener("DOMContentLoaded", function () { if (Trial.ensureEndedFollowUps()) document.dispatchEvent(new CustomEvent("mock:data")); });
  (DUMMY.packages || []).forEach(App.derivePackage);
  // Price is incl. GST: GST = price × rate / (100 + rate).
  // Split a BILL amount (incl. GST) by a rate (number, or a package / item with gstRate): taxable value + GST.
  App.gstSplit = function (amount, rateOrThing) {
    var rate = App.rateOf(rateOrThing), gst = Math.round(amount * rate / (100 + rate) * 100) / 100;
    return { rate: rate, gst: gst, base: Math.round((amount - gst) * 100) / 100 };
  };
  // Split an ENTERED price (settings): Yes -> backwards; No -> GST on top.
  App.gstOfEntered = function (price, rateOrThing) { return App.gstSplit(App.billPrice(price, rateOrThing), rateOrThing); };
  // ---------- Sales rules + payments (decisions #77–#84) ----------
  // ONE discount source: the grid row sales.discountMax (decisions #77, #96). Every role has a number; never "no limit".
  // Value = { pct, cap } (#103, Q22): the LOWER of (pct % of the line) and the ₹ cap applies; cap 0 = no ₹ cap; pct 0 = no discount.
  App.discountRule = function (role) {
    var r = App.Perm.roleByName(role || App.state.role), l = r ? App.Perm.get(r.short, "sales.discountMax") : null;
    return l && typeof l === "object" ? l : { pct: typeof l === "number" ? l : 0, cap: 0 };
  };
  App.discountLimit = function (role) { return App.discountRule(role).pct; };   // the % part (kept for older callers)
  // Highest ₹ discount on a line of this amount for the role.
  App.discountMaxAmount = function (base, role) {
    var r = App.discountRule(role), byPct = Math.floor(base * r.pct / 100);
    return r.cap > 0 ? Math.min(byPct, r.cap) : byPct;
  };
  App.discountRuleText = function (role) { var r = App.discountRule(role); return "Max " + r.pct + "%" + (r.cap ? " · " + App.fmtMoney(r.cap) : "") + " for your role"; };
  App.minFirstPayPct = function () { var v = DUMMY.salesRules && DUMMY.salesRules.minFirstPayPct; return typeof v === "number" ? v : 0; };
  // #156 money summary for the profile strip. Due = open balances; Lifetime = everything paid (packages incl. past / next, paid
  // trials, plus ledger extras: key fob deposits, accessories) minus refunds. No wallet.
  App.moneyOf = function (p) {
    var lines = [p.membership, p.pt, p.nextMembership, p.nextPt].concat(p.pastMemberships || [], p.pastPts || []).filter(Boolean);
    var due = lines.reduce(function (s, l) { return s + App.payBalance(l.payment); }, 0), paid = lines.reduce(function (s, l) { return s + (l.payment ? l.payment.paid || 0 : 0); }, 0);
    (p.trials || []).forEach(function (t) { if (t.kind === "paid") paid += t.paid || 0; });
    (DUMMY.collections || []).forEach(function (x) { if (x.personId !== p.id || x.noCash) return; if (x.amount < 0) paid += x.amount; else if (x.type === "Key fob deposit" || x.type === "Accessories") paid += x.amount; });
    var duePay = lines.filter(function (l) { return App.payBalance(l.payment); })[0];
    return { due: Math.round(due * 100) / 100, lifetime: Math.round(paid * 100) / 100, dueWhat: duePay ? (duePay === p.pt ? "pt" : "membership") : null, hasPayments: paid !== 0 || due > 0 };
  };
  // #158: Call / WhatsApp / SMS buttons are hidden everywhere until the phone app integration (Vishal). Email stays.
  App.PHONE_ACTIONS = false;
  // #169: no user-visible note any more (the reason stays in this comment only).
  App.payBalance = function (pay) { return pay ? Math.max(0, Math.round((pay.total - pay.paid) * 100) / 100) : 0; };
  App.activePayMethods = function () { return DUMMY.paymentMethods.filter(function (m) { return m.active; }); };
  // Duplicate payment reference (#116): same method + same reference anywhere in the company (cheque: same bank + number).
  // Not a block: a warning with where it was used; staff confirm with a reason; the row is flagged for Finance / CEO.
  App.payRefKey = function (ref) { return String(ref || "").replace(/\s+/g, "").toUpperCase(); };
  // Every saved payment row in the company: membership / PT receipts + paid trial payments.
  App.payRowsAll = function () {
    var out = [], seen = [];   // a Premium PT receipt is shared by the membership and PT lines: count it once
    DUMMY.people.forEach(function (p) {
      [p.membership, p.pt].forEach(function (line) { var pay = line && line.payment; if (pay) pay.receipts.forEach(function (rc) { if (seen.indexOf(rc) > -1) return; seen.push(rc); rc.rows.forEach(function (r) { out.push({ p: p, no: rc.no, at: rc.at, by: rc.by, r: r, what: line.package }); }); }); });
      (p.trials || []).forEach(function (t) { if (t.payment) out.push({ p: p, no: t.receiptNo, at: t.bookedAt, by: t.bookedByUserId, r: Object.assign({ amount: t.paid }, t.payment), what: t.package }); });
    });
    return out;
  };
  App.payRefDup = function (method, ref, bank) {
    var k = App.payRefKey(ref), bk = App.payRefKey(bank); if (!k || method === "Cash") return null;
    var x = App.payRowsAll().filter(function (x) { var r = x.r; return r.method === method && App.payRefKey(r.ref) === k && (method !== "Cheque" || App.payRefKey(r.bank) === bk); })[0];
    return x ? { no: x.no, at: x.at, personId: x.p.id, personName: x.p.name } : null;
  };
  App.payDupText = function (h) { return "Used on " + App.fmtDay(h.at) + " in " + h.personName + "'s payment (" + h.no + ")"; };
  App.payMethod = function (name) { return DUMMY.paymentMethods.filter(function (m) { return m.name === name; })[0] || null; };

  // ---------- ONE shared payment-reference part (#116, #117): Convert, Collect payment, paid trial ----------
  // Row state: { method, ref, bank, dupOk, dupWhy }. o = { attr, id, i, receipt, e: { ref, bank, dup } }.
  var PayRef = {};
  PayRef.fields = function (r, o) {
    var pm = App.payMethod(r.method), i = o.i || 0, e = o.e || {}, a = ' data-' + o.attr + '="', di = '" data-i="' + i + '"';
    var er = function (m) { return m ? '<span class="error">' + m + "</span>" : ""; };
    if (r.method === "Cash") return '<div class="field"><label for="' + o.id + "R" + i + '">Reference</label><input class="input" id="' + o.id + "R" + i + '" value="' + App.esc(o.receipt) + '" readonly data-pay-cashref><span class="hint">Receipt no., filled automatically.</span></div>';
    var needs = !pm || pm.needsRef, h = App.payRefDup(r.method, r.ref, r.bank);
    return '<div class="field"><label for="' + o.id + "R" + i + '">' + App.esc((pm && pm.refLabel) || "Reference no.") + (needs ? ' <span class="req">*</span>' : "") + '</label><input class="input' + (e.ref ? " invalid" : "") + '" id="' + o.id + "R" + i + '"' + a + 'ref' + di + ' value="' + App.esc(r.ref || "") + '">' + er(e.ref) + "</div>" +
      (pm && pm.needsBank ? '<div class="field"><label for="' + o.id + "B" + i + '">Bank name <span class="req">*</span></label><input class="input' + (e.bank ? " invalid" : "") + '" id="' + o.id + "B" + i + '"' + a + 'bank' + di + ' value="' + App.esc(r.bank || "") + '">' + er(e.bank) + "</div>" : "") +
      (h ? '<div class="callout callout-warn pay-dup" data-pay-dup="' + i + '">' + App.icon("alert") + "<span><strong>This reference was used before.</strong> " + App.esc(App.payDupText(h)) +
        ". You can still save: confirm with a reason. The payment is flagged for Finance / CEO." +
        '<label class="check mt-2"><input type="checkbox"' + a + 'dupOk' + di + (r.dupOk ? " checked" : "") + "> I checked: this is a different payment</label>" +
        '<input class="input mt-2' + (e.dup ? " invalid" : "") + '"' + a + 'dupWhy' + di + ' aria-label="Reason" placeholder="Reason (required)" value="' + App.esc(r.dupWhy || "") + '">' + er(e.dup) + "</span></div>" : "");
  };
  PayRef.check = function (r) {
    var e = {}, pm = App.payMethod(r.method); if (!pm || r.method === "Cash") return e;
    if (pm.needsRef && !String(r.ref || "").trim()) e.ref = App.esc(pm.refLabel || "Reference no.") + " is needed for " + App.esc(r.method) + ".";
    if (pm.needsBank && !String(r.bank || "").trim()) e.bank = "Enter the bank name.";
    if (App.payRefDup(r.method, r.ref, r.bank)) { if (!r.dupOk) e.dup = "Tick the box to confirm this is a different payment."; else if (!String(r.dupWhy || "").trim()) e.dup = "Enter a reason."; }
    return e;
  };
  // Input handler: returns true when the host should re-render (method / ref / bank left, confirm ticked).
  PayRef.input = function (r, key, el, type) {
    if (key === "dupOk") { r.dupOk = el.checked; return type === "change"; }
    r[key] = el.value; return type === "change" && (key === "method" || key === "ref" || key === "bank");
  };
  // Saved row: Cash ref = receipt no.; a duplicate is flagged + "Duplicate payment reference" notification (rule, #117).
  PayRef.save = function (r, receiptNo, p, amount) {
    var cash = r.method === "Cash", h = cash ? null : App.payRefDup(r.method, r.ref, r.bank);
    var row = { method: r.method, ref: cash ? receiptNo : (String(r.ref || "").trim() || null) };
    if (r.bank) row.bank = String(r.bank).trim();
    if (h) {
      row.dup = { usedOn: h.no, usedAt: h.at, personId: h.personId, reason: String(r.dupWhy).trim(), by: App.me().id, flagged: true };
      App.Notify.send("dupRef", p.branchId, "Duplicate payment reference: " + p.name + " · " + App.fmtMoney(amount) + " · " + row.method + " " + row.ref + " · " +
        App.payDupText(h) + " · " + App.firstName(App.me()) + ": " + row.dup.reason);
    }
    return row;
  };
  // Flagged payments for the Today section: only for people the "Duplicate payment reference" rule notifies (role ticked + branch).
  PayRef.flaggedForMe = function () {
    var u = App.demoUser(), role = u && App.Perm.roleByName(u.role), on = role && (App.Notify.rules().dupRef || {})[role.short];
    if (!on) return [];
    return App.payRowsAll().filter(function (x) { return x.r.dup && x.r.dup.flagged && !x.r.dup.reviewed && u.branchIds.indexOf(x.p.branchId) > -1; });
  };
  // Mark reviewed (#118): the people the rule notifies for that branch; optional note. Leaves Today; the receipt keeps
  // "Reviewed by <name> · <date>". Event FlaggedPaymentReviewed.
  PayRef.canReview = function (p) {
    var u = App.demoUser(), role = u && App.Perm.roleByName(u.role);
    return !!(role && (App.Notify.rules().dupRef || {})[role.short] && u.branchIds.indexOf(p.branchId) > -1);
  };
  PayRef.find = function (pid, no) { return App.payRowsAll().filter(function (x) { return x.p.id === pid && x.no === no && x.r.dup; })[0] || null; };
  PayRef.review = function (pid, no) {
    var x = PayRef.find(pid, no); if (!x || x.r.dup.reviewed || !PayRef.canReview(x.p)) return;
    var m = App.makeModal("payReviewModal");
    m.title.textContent = "Mark flagged payment reviewed";
    m.body.innerHTML = '<dl class="kv kv-wide"><dt>Client</dt><dd>' + App.esc(x.p.name) + "</dd><dt>Payment</dt><dd>" + App.fmtMoney(x.r.amount) + " · " + App.esc(x.r.method + " " + x.r.ref) + " · receipt " + App.esc(x.no) + "</dd>" +
      "<dt>Reason given</dt><dd>" + App.esc(x.r.dup.reason) + '</dd></dl><div class="field mt-3"><label for="prNote">Note</label><textarea class="input" id="prNote" rows="2" placeholder="Optional"></textarea></div>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Mark reviewed</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var me = App.me(), note = m.body.querySelector("#prNote").value.trim();
      x.r.dup.reviewed = { by: me.id, at: new Date().toISOString(), note: note || null };
      App.Event.log(x.p.id, { type: "FlaggedPaymentReviewed", to: x.no, remark: note || null,
        text: "Flagged payment reviewed by " + App.firstName(me) + " · " + x.r.method + " " + x.r.ref + " · receipt " + x.no + (note ? " · “" + note + "”" : "") });
      App.close(m.el); App.toast("Marked reviewed · receipt " + x.no, "success"); App.dataChanged();
    };
    App.openModal("payReviewModal");
  };
  App.PayRef = PayRef;
  // Complimentary sales (#141, updates #71 / #75): a free accessory or a free key fob goes to the manager review queue.
  // CM / RM of the branch acknowledge it (like a flagged payment). Ack is stored on the line: ack = { by, at, note }.
  var Comp = {};
  Comp.roleOk = function () { var u = App.demoUser(); return !!u && (u.roleKey === "CLUB_MANAGER" || u.roleKey === "REGIONAL_MANAGER"); };
  Comp.all = function () {
    var out = [];
    DUMMY.people.forEach(function (p) {
      ((p.membership && p.membership.items) || []).forEach(function (x, i) {
        if (!x.free) return;
        var it = App.byId(DUMMY.items, x.itemId);
        out.push({ id: p.id + ":i" + i, p: p, line: x, what: x.name + " \u00d7 " + x.qty, kind: "Accessory", value: it ? App.itemPrice(it) * x.qty : 0,
          reason: x.reason, by: x.byUserId || p.membership.soldByUserId || p.membership.salesRepUserId, at: x.at || p.joinedAt || p.membership.start });
      });
    });
    DUMMY.keyFobs.forEach(function (f) {
      var p = f.personId && App.byId(DUMMY.people, f.personId), h = f.history && f.history.length ? f.history[f.history.length - 1] : null;
      if (p && f.deposit && f.deposit.complimentary) out.push({ id: p.id + ":f" + f.no, p: p, line: f.deposit, what: "Key fob " + f.no + " \u00b7 no deposit", kind: "Key fob", value: App.fobDeposit(),
        reason: f.deposit.reason, by: f.deposit.byUserId || (h && h.by), at: f.deposit.at || (h && h.at) });
    });
    return out;
  };
  Comp.forMe = function () {
    var u = App.demoUser(); if (!Comp.roleOk()) return [];
    return Comp.all().filter(function (x) { return !x.line.ack && u.branchIds.indexOf(x.p.branchId) > -1; });
  };
  Comp.ack = function (id) {
    var x = Comp.all().filter(function (y) { return y.id === id; })[0]; if (!x || x.line.ack || !Comp.roleOk()) return;
    var m = App.makeModal("compAckModal");
    m.title.textContent = "Acknowledge complimentary";
    m.body.innerHTML = '<dl class="kv kv-wide"><dt>Client</dt><dd>' + App.esc(x.p.name) + "</dd><dt>Given free</dt><dd>" + App.esc(x.what) + " \u00b7 worth " + App.fmtMoney(x.value) + "</dd>" +
      "<dt>By</dt><dd>" + App.esc(App.userName(x.by)) + "</dd><dt>Reason given</dt><dd>" + App.esc(App.empty(x.reason, "Not set yet")) + '</dd></dl><div class="field mt-3"><label for="caNote">Note</label><textarea class="input" id="caNote" rows="2" placeholder="Optional"></textarea></div>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Acknowledge</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var me = App.me(), note = m.body.querySelector("#caNote").value.trim();
      x.line.ack = { by: me.id, at: new Date().toISOString(), note: note || null };
      App.Event.log(x.p.id, { type: "ComplimentaryAcknowledged", to: x.kind, remark: note || null,
        text: "Complimentary " + x.what + " acknowledged by " + App.firstName(me) + (note ? " \u00b7 \u201c" + note + "\u201d" : "") });
      App.close(m.el); App.toast("Acknowledged \u00b7 " + x.what, "success"); App.dataChanged();
    };
    App.openModal("compAckModal");
  };
  App.Comp = Comp;
  // Receipt no. per branch, e.g. S31-000124. take=true uses the number.
  App.nextReceiptNo = function (branchId, take) {
    var n = (DUMMY.receiptSeq[branchId] || 0) + 1; if (take) DUMMY.receiptSeq[branchId] = n;
    return (DUMMY.receiptPrefix[branchId] || "RC") + "-" + ("00000" + n).slice(-6);
  };
  // PT: per-session price = (price − discount) / sessions; unlocked = floor(paid towards PT / per-session price) (decision #83).
  App.ptUnlocked = function (price, discount, sessions, paid) {
    var per = (price - (discount || 0)) / sessions;
    return per > 0 ? Math.min(sessions, Math.floor(paid / per + 1e-9)) : sessions;
  };
  App.fobItem = function () { return DUMMY.items.filter(function (i) { return i.kind === "Key fob"; })[0] || null; };
  App.fobDeposit = function () { return App.itemPrice(App.fobItem()); };
  // #144: re-work every package's bill price when the GST setting changes (and once at load).
  App.applyGst = function () { App.syncGst(); DUMMY.packages.forEach(function (k) { if (k.priceHistory) App.derivePackage(k); }); };
  App.applyGst();
  // #145 GST rate change: the CEO picks "Effective from" (default today, future allowed). History keeps old -> new, from, who, when.
  App.GstRate = {
    canEdit: function () { var u = App.demoUser(); return !!u && (u.roleKey === "CEO" || u.roleKey === "SUPER_ADMIN"); },
    set: function (x, rate, from, byId) {
      x.gstHistory = x.gstHistory || [];
      var prev = App.rateOn(x, from);
      x.gstHistory = x.gstHistory.filter(function (h) { return h.from !== from; });
      x.gstHistory.push({ rate: rate, from: from, byUserId: byId, at: new Date().toISOString(), prev: prev });
      App.applyGst();
    },
    ask: function (x, rate, what, cb) {
      var m = App.makeModal("gstFromModal"), t = App.todayIso(), cur = App.rateOn(x, t);
      m.title.textContent = "Change GST rate · " + what;
      m.body.innerHTML = '<dl class="kv kv-wide"><dt>Now</dt><dd>' + cur + "%</dd><dt>New</dt><dd><strong>" + rate + "%</strong></dd></dl>" +
        '<div class="field mt-3"><label for="gstFrom">Effective from <span class="req">*</span></label><input class="input" type="date" id="gstFrom" min="' + t + '" value="' + t + '">' +
        '<span class="hint">Today or a future date. Sales use the rate valid on the sale date; bills already made keep their rate.</span><span class="error" data-gst-from-err hidden></span></div>';
      App.enhanceDate(m.body.querySelector("#gstFrom"));
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save rate</button>';
      m.foot.querySelector("[data-save]").onclick = function () {
        var v = m.body.querySelector("#gstFrom").value, er = m.body.querySelector("[data-gst-from-err]");
        if (!v || v < t) { er.textContent = !v ? "Pick a date." : "The date can't be in the past."; er.hidden = false; return; }
        App.close(m.el); cb(v);
      };
      App.openModal("gstFromModal");
    },
    historyHtml: function (x) {
      var h = (x.gstHistory || []).slice().sort(function (a, b) { return a.from < b.from ? 1 : -1; }), t = App.todayIso();
      if (!h.length) return "";
      return '<div class="field" data-gst-history><label>GST rate history</label><div class="table-wrap"><table class="table table-compact"><thead><tr><th>Change</th><th>From</th><th>Who</th><th>When</th></tr></thead><tbody>' +
        h.map(function (e) { return "<tr><td>" + (e.prev == null ? "Start · " + e.rate + "%" : e.prev + "% → <strong>" + e.rate + "%</strong>") + (e.from > t ? ' <span class="badge badge-info">Upcoming</span>' : "") +
          "</td><td>" + App.esc(App.fmtIsoDate(e.from)) + "</td><td>" + App.esc(App.userLabel(e.byUserId)) + "</td><td>" + App.esc(App.fmtShortWhen(e.at)) + "</td></tr>"; }).join("") + "</tbody></table></div></div>";
    }
  };
  // The company setting survives reloads in this browser session (like Display prefs); the real app stores it per tenant.
  App.setPricesIncludeGst = function (on) { DUMMY.salesRules.pricesIncludeGst = !!on; App.sessionSet("gstIncl", on ? "yes" : "no"); App.applyGst(); App.dataChanged(); };
  (function () { var v = App.sessionGet("gstIncl"); if (v === "no" || v === "yes") { DUMMY.salesRules.pricesIncludeGst = v === "yes"; App.applyGst(); } })();
  // ---------- Roles & permissions (decisions #95, #96) ----------
  // Defaults come from DUMMY.permissionDefs / settingDefs; changes made on Settings → Roles & permissions are
  // kept in session storage (same pattern as Display prefs) so they survive reloads in this browser session.
  // App.can(key) -> the stored value for the "View as" role: "None" | "Own" | "Branch" | "All", true / false, or a number.
  // App.setting(key) -> the current settings value. Existing screens are NOT rewired yet (still App.access / role names).
  var Perm = {};
  function pdef(key) { return DUMMY.permissionDefs.filter(function (d) { return d.key === key; })[0] || null; }
  function sdef(key) { return DUMMY.settingDefs.filter(function (d) { return d.key === key; })[0] || null; }
  function jget(k, fb) { try { return JSON.parse(sessionGet(k) || "null") || fb; } catch (e) { return fb; } }
  function jset(k, v) { sessionSet(k, JSON.stringify(v)); }
  Perm.roleByName = function (name) { return DUMMY.roles.filter(function (r) { return r.name === name; })[0] || null; };
  Perm.roleByShort = function (s) { return DUMMY.roles.filter(function (r) { return r.short === s; })[0] || null; };
  Perm.roleByKey = function (k) { return DUMMY.roles.filter(function (r) { return r.key === k; })[0] || null; };
  // Default for a role (short) × permission def: CEO = everything (top tenant role, #102); others from defs; else None / false / 0.
  Perm.defaultOf = function (short, d) {
    if (App.isTopShort(short)) return d.type === "scope" ? "All" : d.type === "tick" ? true : d.type === "pctcap" ? pc(d.defaults.CEO || { pct: 100, cap: 0 }) : (d.defaults.CEO != null ? d.defaults.CEO : 100);
    var v = d.defaults[short];
    if (v !== undefined) return d.type === "pctcap" ? pc(v) : v;
    return d.type === "scope" ? "None" : d.type === "tick" ? false : d.type === "pctcap" ? { pct: 0, cap: 0 } : 0;
  };
  // "% · max ₹" value (#103): { pct, cap }; an old plain number = that % with no cap.
  function pc(v) { return typeof v === "number" ? { pct: v, cap: 0 } : { pct: Number(v && v.pct) || 0, cap: Number(v && v.cap) || 0 }; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  Perm.same = same;
  Perm.overrides = function () { return jget("perms", {}); };
  Perm.get = function (short, key) {
    var d = pdef(key); if (!d) return null;
    var o = Perm.overrides(); if (o[short] && o[short][key] !== undefined) return d.type === "pctcap" ? pc(o[short][key]) : o[short][key];
    return Perm.defaultOf(short, d);
  };
  Perm.isDefault = function (short, key) { return same(Perm.get(short, key), Perm.defaultOf(short, pdef(key))); };
  // Locked cells (#96 "locked" rules). Returns the reason text or "".
  Perm.lockReason = function (short, key) {
    var d = pdef(key); if (!d) return "";
    if (App.isTopShort(short)) return App.topRole().name + " has every permission (top role in the tenant).";
    if (d.lock === "all") return "Only CEO can edit Roles & permissions.";
    return "";
  };
  // "Own" is the floor for roles that own leads: an owner can always see and log follow-ups on their own leads.
  Perm.minOwn = function (short, key) { var d = pdef(key); return !!(d && d.minOwn && d.minOwn.indexOf(short) > -1); };
  // changes: [{ short, key, value }]. Writes overrides + audit entries. Returns the entries written.
  Perm.save = function (changes, tab) {
    var o = Perm.overrides(), log = [];
    changes.forEach(function (c) {
      var d = pdef(c.key), old = Perm.get(c.short, c.key);
      if (!d || same(old, c.value)) return;
      o[c.short] = o[c.short] || {}; o[c.short][c.key] = c.value;
      log.push({ tab: tab || "Permissions", what: Perm.roleByShort(c.short).name + " · " + d.label, from: Perm.text(old, d), to: Perm.text(c.value, d) });
    });
    jset("perms", o); Perm.audit(log); return log;
  };
  Perm.resetAll = function () {
    var o = Perm.overrides(), log = [];
    Object.keys(o).forEach(function (s) { Object.keys(o[s]).forEach(function (k) {
      var d = pdef(k); if (d && !same(o[s][k], Perm.defaultOf(s, d))) log.push({ tab: "Permissions", what: Perm.roleByShort(s).name + " · " + d.label, from: Perm.text(o[s][k], d), to: Perm.text(Perm.defaultOf(s, d), d) + " (default)" });
    }); });
    jset("perms", {}); Perm.audit(log); return log;
  };
  Perm.text = function (v, d) {
    if (d.type === "pctcap") { v = pc(v); return v.pct + "% · " + (v.cap ? "max " + App.fmtMoney(v.cap) : "no cap"); }
    return d.type === "tick" ? (v ? "Yes" : "No") : d.type === "number" ? v + "%" : String(v);
  };
  // Settings values
  Perm.settings = function () { var s = {}; DUMMY.settingDefs.forEach(function (d) { s[d.key] = d.def; }); return Object.assign(s, jget("settings", {})); };
  Perm.saveSettings = function (values) {
    var cur = Perm.settings(), o = jget("settings", {}), log = [];
    Object.keys(values).forEach(function (k) {
      var d = sdef(k); if (!d || cur[k] === values[k]) return;
      o[k] = values[k]; log.push({ tab: "Settings values", what: d.label, from: String(cur[k]), to: String(values[k]) });
    });
    jset("settings", o); Perm.audit(log); return log;
  };
  // keys (optional, #120): reset only these keys (the ones the user may edit); no keys = all.
  Perm.resetSettings = function (keys) {
    var cur = Perm.settings(), o = jget("settings", {}), log = [];
    DUMMY.settingDefs.forEach(function (d) {
      if (keys && keys.indexOf(d.key) < 0) return;
      if (cur[d.key] !== d.def) log.push({ tab: "Settings values", what: d.label, from: String(cur[d.key]), to: String(d.def) + " (default)" });
      delete o[d.key];
    });
    jset("settings", o); Perm.audit(log); return log;
  };
  // Can the current user edit this settings value (#120)? Its grid row, or the CEO for values with no row.
  Perm.canEditSetting = function (d) {
    if (d.by === "CEO") return App.isTopRole();   // "CEO" in settingDefs = the top role (#121)
    var v = App.can(d.by); return v === true || (typeof v === "string" && v !== "None");
  };
  Perm.editableSettings = function () { return DUMMY.settingDefs.filter(Perm.canEditSetting); };
  App.canEditSettingsValues = function () { return Perm.editableSettings().length > 0; };   // #121: General settings card
  // Roles (names) that may change a setting: the roles with its grid row, or "CEO" when the notes say so.
  Perm.settingEditors = function (d) {
    if (d.by === "CEO") return [App.topRole().name];
    return DUMMY.roles.filter(function (r) { var v = Perm.get(r.short, d.by); return v === true || (typeof v === "string" && v !== "None"); }).map(function (r) { return r.name; });
  };
  // Trainer types (session copy so edits survive reloads)
  Perm.trainerTypes = function () { return jget("trainerTypes", null) || DUMMY.trainerTypes.map(function (t) { return Object.assign({}, t); }); };
  Perm.saveTrainerTypes = function (list, entry) { jset("trainerTypes", list); if (entry) Perm.audit([Object.assign({ tab: "Trainer types" }, entry)]); };
  // Audit log: who (View-as demo user), when, tab, what, old -> new. Newest first. Session only (mockup).
  Perm.auditLog = function () { return jget("audit", []); };
  Perm.audit = function (entries) {
    if (!entries || !entries.length) return;
    var log = Perm.auditLog(), me = App.me();
    entries.forEach(function (e) { log.unshift(Object.assign({ at: new Date().toISOString(), byUserId: me.id, by: me.name }, e)); });
    jset("audit", log);
  };
  App.Perm = Perm;
  App.can = function (key) { var r = Perm.roleByName(App.state.role); return r ? Perm.get(r.short, key) : null; };
  App.setting = function (key) { return Perm.settings()[key]; };

  // ---------- Access = the Roles & permissions grid (decisions #96, #102; keys in docs/permissions.md) ----------
  // Scope meaning: None = nothing · Own = I own the person OR I have an OPEN follow-up on it (#97, L9)
  // · Branch = the person's branch is one of my branchIds (+ the Own cases: a follow-up assignee from another branch)
  // · All = everyone in the tenant. opts.strictOwn: "Own" = only leads I own (used by leads.assignFollowUp, #97).
  App.fuAssignee = function (f) { return f ? (f.assignedToUserId || f.ownerUserId || null) : null; };
  App.openFollowUpFor = function (p, uid) {
    if (!p || !uid) return null;
    return DUMMY.followUps.filter(function (f) { return f.personId === p.id && f.status === "Open" && App.fuAssignee(f) === uid; })[0] || null;
  };
  // "Follow-up from <owner>" (#97, L11): I see this lead only because I have an open follow-up on it.
  App.isAssigneeOnly = function (p, uid) { uid = uid || (App.demoUser() || {}).id; return !!p && !!uid && p.ownerUserId !== uid && !!App.openFollowUpFor(p, uid); };
  App.scopeAllows = function (key, p, opts) {
    var s = App.can(key), u = App.demoUser();
    if (s === true) return true;
    if (!s || s === false || s === "None" || !u) return false;
    if (s === "All") return true;
    var own = !!p && !!p.ownerUserId && p.ownerUserId === u.id, assignee = !(opts && opts.strictOwn) && !!p && !!App.openFollowUpFor(p, u.id);
    if (s === "Branch") return !p || u.branchIds.indexOf(p.branchId) > -1 || assignee;
    if (s === "Own") return own || assignee;
    return false;
  };
  // Branch ids a scope covers: All = every branch, Branch / Own = my branches, None = [].
  App.scopeBranches = function (key) {
    var s = App.can(key), u = App.demoUser();
    if (s === "All") return DUMMY.branches.map(function (b) { return b.id; });
    if ((s === "Branch" || s === "Own") && u) return u.branchIds.slice();
    return [];
  };
  // Lead sources that apply to a branch (#115): all-branch sources + the ones assigned to this branch.
  App.sourcesFor = function (branchId) {
    var L = DUMMY.lists, m = L.leadSourceBranches || {};
    return L.sources.filter(function (s) { return !m[s] || !branchId || m[s].indexOf(branchId) > -1; });
  };
  App.access = {
    // Sales rules edit has no row of its own → settings.packages (accepted mapping). View-only = one View row per master (#114).
    salesRules: function () { return App.can("settings.packages") === true; },
    editMasters: function () { return App.can("settings.packages") === true; },
    // One View row per master (#114): view(key) where key = packages | items | tax | salesRules.
    viewMaster: function (k) { var r = { packages: "settings.viewPackages", items: "settings.viewItems", tax: "settings.viewTax", salesRules: "settings.viewSalesRules" }[k];
      var v = App.can(r); return App.can("settings.packages") === true || v === true || (typeof v === "string" && v !== "None"); },
    stock: function () { return App.can("settings.stock") !== "None"; },
    stockBranches: function () { return App.scopeBranches("settings.stock"); },
    // Pending items on a client (#62): Add FF ID / Assign fob / Issue item → clients.issueItems; Collect payment → clients.collectPayment.
    // kind: "pay" or an issue kind ("addFf" / "goFob" / "issue"); no kind = either.
    pendingActions: function (p, kind) {
      var issue = App.scopeAllows("clients.issueItems", p), pay = App.scopeAllows("clients.collectPayment", p);
      return kind === "pay" ? pay : kind ? issue : (issue || pay);
    },
    assignLeads: function () { return App.can("leads.assign") !== "None"; }
  };
  // Clients (decision #91): grid row clients.view. Today's "Clients with pending items" uses the same helper so numbers match.
  App.visibleClients = function (branchId) {
    return DUMMY.people.filter(function (p) {
      return p.kind === "Client" && App.scopeAllows("clients.view", p) && (!branchId || branchId === "all" || p.branchId === branchId);
    });
  };
  // Client status by the LAST package end (later of membership end and PT end; add-ons ignored, #103 Q25):
  // Active > 15 days left, Renewal due <= 15, Expired (counts in renewals) for N days, then Ex-client (Settings "Ex-client after").
  App.lastPackageEnd = function (p) {
    var e = null; [p && p.membership, p && p.nextMembership, p && p.pt].forEach(function (x) { if (x && x.end && (!e || new Date(x.end) > new Date(e))) e = x.end; });
    return e;
  };
  App.clientStatus = function (p) {
    var end = App.lastPackageEnd(p); if (!end) return null;
    var left = App.daysFromToday(end), n = App.setting("exClientAfterDays");
    if (left < 0 && -left >= n) return { key: "ex", cls: "grey", badge: "", text: "Ex-client", left: left, end: end };
    if (left < 0) return { key: "expired", cls: "red", badge: "badge-danger", text: "Expired", left: left, end: end };
    if (left <= 15) return { key: "renewal", cls: "amber", badge: "badge-warning", text: "Renewal due soon", left: left, end: end };
    return { key: "active", cls: "green", badge: "badge-success", text: "Active", left: left, end: end };
  };
  // Package level (#27 per package, c6): each package on its own. Renewal due <= 15 days left, Expired after its end.
  App.packageStatus = function (line) {
    if (!line || !line.end) return null;
    var left = App.daysFromToday(line.end);
    if (left < 0) return { key: "expired", cls: "red", badge: "badge-danger", text: "Expired", left: left };
    if (left <= 15) return { key: "renewal", cls: "amber", badge: "badge-warning", text: "Renewal due", left: left };
    return { key: "active", cls: "green", badge: "badge-success", text: "Active", left: left };
  };
  // Packages of a client with their own status: [{ what: "Membership" | "PT", line, st }].
  App.packageStatuses = function (p) {
    var out = [];
    if (p && p.membership) out.push({ what: "Membership", line: p.membership, st: App.packageStatus(p.membership) });
    if (p && p.pt) out.push({ what: "PT", line: p.pt, st: App.packageStatus(p.pt) });
    return out.filter(function (x) { return x.st; });
  };
  // ---------- PT trial (#130, changed by #136): ONE word for the whole MXM PT-selling round ----------
  // An Assessment (#1, #2 …) starts with a PT trial OR with a quote made without a trial; it ends Converted (quote billed) or
  // No sale (trial ended without a quote, or the quote expired / was cancelled). No "Start assessment" button.
  // Rounds are derived from PT trials + quotes in time order: a PT trial or a quote starts a new round when there is no
  // open round; a quote made during an open round (trial running) belongs to it.
  App.Assess = {
    // #140 A: Trial booked -> Trial running (Day X of N) -> Form pending -> Assessed -> Quote sent -> Converted / No sale.
    STATUS: { TrialBooked: ["badge-info", "Trial booked"], TrialRunning: ["badge-info", "Trial running"], FormPending: ["badge-warning", "Form pending"], Assessed: ["badge-info", "Form done"], QuoteSent: ["badge-warning", "Quote sent"], QuoteCancelled: ["badge-warning", "Quote cancelled"], Converted: ["badge-success", "Converted"], NoSale: ["", "No sale"] },
    list: function (p) {
      var items = App.Trial.list(p).filter(function (t) { return t.type === "PT"; }).map(function (t) { return { k: "t", at: new Date(t.from).getTime(), x: t }; })
        .concat(App.Quote.list(p.id).map(function (q) { return { k: "q", at: new Date(q.createdAt).getTime(), x: q }; }))
        .sort(function (a, b) { return a.at - b.at || (a.k === "t" ? -1 : 1); });
      var out = [], cur = null;
      // #137 G4: cancelling a quote does NOT close the round. No sale only when the trial is over and no quote is open
      // (a quote-only round closes when its last quote's valid-till has passed).
      function status(r) {
        if (r.quotes.some(function (q) { return q.status === "Used"; })) return "Converted";
        if (r.quotes.some(function (q) { return q.status === "Open"; })) return "QuoteSent";
        if ((p.assessNoSale || {})[r.n]) return "NoSale";   // #140 H: MXM closed it with a reason
        if (r.trial && !App.Trial.isEnded(r.trial)) return App.daysFromToday(r.trial.from) > 0 ? "TrialBooked" : "TrialRunning";
        // #140 A/H: trial over, no quote yet: Form pending / Assessed until "No sale when no quote after the trial" days (setting, 2).
        if (r.trial && !r.quotes.length && !r.trial.endedEarlyAt && App.PT && App.PT.trialAttended(r.trial) && -App.daysFromToday(r.trial.to) < Number(App.setting("noQuoteAfterTrialDays") || 2))
          return App.PT.formOf(p, r.n) ? "Assessed" : "FormPending";
        if (!r.trial && r.quotes.some(function (q) { return q.status === "Cancelled" && q.validTill >= App.todayIso(); })) return "QuoteCancelled";
        return "NoSale";
      }
      // Was the round still open at time T? (trial booked / running that day, or a quote valid and not used / cancelled yet)
      function day(x) { var d = new Date(x); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
      function openAt(r, T) {
        var d = day(T);
        if (r.quotes.some(function (q) { return q.usedAt && new Date(q.usedAt) <= T; })) return false;
        if (r.quotes.some(function (q) { return new Date(q.createdAt) <= T && q.validTill >= d; })) return true;   // a cancelled quote keeps the round open (#137 G4)
        return !!(r.trial && day(r.trial.to) >= d);
      }
      items.forEach(function (it) {
        var open = cur && openAt(cur, new Date(it.at));
        if (it.k === "q" && open) { cur.quotes.push(it.x); return; }                 // a quote made while the round is open belongs to it
        if (it.k === "t" && open && !cur.trial) { cur.trial = it.x; return; }   // trial booked while a quote-only round is open
        cur = { n: out.length + 1, trial: it.k === "t" ? it.x : null, quotes: it.k === "q" ? [it.x] : [] };
        out.push(cur);
      });
      return out.map(function (r) {
        var st = status(r), q = r.quotes[r.quotes.length - 1] || null, used = r.quotes.filter(function (x) { return x.status === "Used"; })[0];
        var expired = r.quotes.filter(function (x) { return x.status === "Expired"; })[0];
        var man = (p.assessNoSale || {})[r.n];
        var reason = st !== "NoSale" ? "" : man ? man.reason : r.trial && App.PT && !App.PT.trialAttended(r.trial) && App.Trial.isEnded(r.trial) && !q ? "Trial not attended"
          : !q ? "trial over, no quote after " + Number(App.setting("noQuoteAfterTrialDays") || 2) + " days" : expired ? "quote expired" : "quote cancelled";
        var qEnd = q ? (q.expiredAt || (q.validTill + "T23:59:00")) : null, tEnd = r.trial ? r.trial.to : null;
        var endAt = st === "Converted" ? used.usedAt || used.createdAt : st === "NoSale" ? (man ? man.at : qEnd && tEnd ? (new Date(qEnd) > new Date(tEnd) && expired ? qEnd : tEnd) : qEnd || tEnd) : null;
        return { n: r.n, label: (r.n === 1 ? "PT trial #1" : "PT trial #" + r.n), kind: "PT trial", noSale: man || null, trial: r.trial, quote: used || q, quotes: r.quotes, status: st, reason: reason, endAt: endAt,
          startAt: r.trial ? r.trial.from : r.quotes[0].createdAt };
      });
    },
    // The number the NEXT round gets (Book PT trial / quote with no open round), or the open round's number.
    labelOf: function (n) { return n === 1 ? "PT trial #1" : "PT trial #" + n; },   // #140 A
    nextNo: function (p) { var l = App.Assess.list(p), last = l[l.length - 1]; return !last ? 1 : App.Assess.isOpen(last) ? last.n : last.n + 1; },
    isOpen: function (a) { return !!a && ["TrialBooked", "TrialRunning", "FormPending", "Assessed", "QuoteSent", "QuoteCancelled"].indexOf(a.status) > -1; },
    open: function (p) { var l = App.Assess.list(p), last = l[l.length - 1]; return App.Assess.isOpen(last) ? last : null; },
    last: function (p) { var l = App.Assess.list(p); return l[l.length - 1] || null; },
    badge: function (st, a) { var s = App.Assess.STATUS[st]; return '<span class="badge ' + s[0] + '">' + s[1] + (st === "TrialRunning" && a && a.trial && App.PT ? " · " + App.PT.dayText(a.trial) : "") + "</span>"; },
    // MXM work card of an active client (one each, in this order): pt / running / quote / reassess / never; "" = nothing to do.
    work: function (p) {
      var cs = App.clientStatus(p); if (!cs || (cs.key !== "active" && cs.key !== "renewal")) return "";
      if (p.pt && App.packageStatus(p.pt) && App.packageStatus(p.pt).key !== "expired") return "pt";
      var l = App.Assess.list(p), last = l[l.length - 1];
      if (last && ["TrialBooked", "TrialRunning", "FormPending", "Assessed"].indexOf(last.status) > -1) return "running";
      if (App.Quote.list(p.id).some(function (q) { return q.status === "Open"; })) return "quote";
      // #140 H: re-assess due after PT ends only if the client did NOT renew PT (no current / next PT).
      var lastPt = (p.pastPts || []).concat(p.pt ? [p.pt] : []).map(function (x) { return x.end; }).sort().pop();
      if (lastPt && !p.nextPt && (!last || !last.endAt || last.endAt < lastPt)) return "reassess";
      if (!last) return "never";
      return last.status === "NoSale" && last.endAt && -App.daysFromToday(last.endAt) >= App.setting("reassessAfterDays") ? "reassess" : "";
    },
    CARDS: [["never", "No PT trial yet", "no PT trial yet"], ["running", "Trial running", "PT trial today / on"], ["quote", "Quote sent", "waiting for the sale"],
      ["reassess", "PT trial again due", "last PT trial long ago"], ["pt", "PT active", "running PT"]]
  };
  App.renewalsDue = function (p) { return App.packageStatuses(p).filter(function (x) { return x.st.key === "renewal" && !(x.what === "Membership" && p.nextMembership); }); };
  // ---------- Renew / buy next membership in advance (#129) ----------
  // Active or Renewal due: start = current end + 1 (the ONLY place a future start is allowed). Expired: start today.
  // Steps as Convert (Package · Sale & start · Summary · Payment); sales rep = the seller; the client owner becomes the seller;
  // FF ID and key fob stay the same. One next membership at a time.
  App.Renew = {
    status: function (p) { var s = p && p.kind === "Client" && p.membership ? App.packageStatus(p.membership) : null; return s; },
    can: function (p) {
      var s = App.Renew.status(p), cs = App.clientStatus(p);
      if (!s || !cs || cs.key === "ex" || p.nextMembership) return false;
      return App.can("sales.sellMembership") === true && App.scopeAllows("sales.convert", p);
    },
    // ISO day the new membership starts.
    startIso: function (p) {
      var s = App.Renew.status(p), d = new Date();
      if (s && s.key !== "expired") { d = new Date(p.membership.end); d.setDate(d.getDate() + 1); }
      return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    },
    label: function (p) { var s = App.Renew.status(p); return s && s.key === "expired" ? "Renew" : "Renew in advance"; },
    // Selling branch (#132): the top-bar branch if it is mine; else the client's branch if it is mine; else my first branch.
    sellBranch: function (p) {
      var me = App.me(), mine = (me && me.branchIds) || [], top = App.state.branchId;
      if (top && top !== "all" && mine.indexOf(top) > -1) return top;
      return mine.indexOf(p.homeBranchId || p.branchId) > -1 ? (p.homeBranchId || p.branchId) : mine[0] || p.branchId;
    }
  };
  // Move a client's home branch (+ owner) to the branch of the running membership (#132). PT never decides it.
  App.moveHome = function (p, branchId, ownerId, why) {
    var from = p.homeBranchId || p.branchId, now = new Date().toISOString();
    p.homeBranchId = branchId; p.branchId = branchId;
    App.Event.log(p.id, { type: "HomeBranchChanged", from: from, to: branchId, text: "Home branch " + App.branchName(from) + " → " + App.branchName(branchId) + " · " + why });
    if (ownerId && p.ownerUserId !== ownerId) {
      var old = p.ownerUserId; p.ownerHistory = (p.ownerHistory || []).concat([{ from: old, to: ownerId, at: now, by: ownerId, reason: "Home branch moved" }]); p.ownerUserId = ownerId;
      App.Event.log(p.id, { type: "OwnerChanged", from: old, to: ownerId, reason: "Home branch moved", text: "Owner changed to " + App.firstName(App.byId(DUMMY.users, ownerId)) + " · home branch moved" });
    }
  };
  // A next membership whose start has come becomes the current one (the real app does this in the nightly job).
  App.rollMemberships = function () {
    (DUMMY.people || []).forEach(function (p) {
      var n = p.nextMembership; if (!n || App.daysFromToday(n.start) > 0) return;
      p.pastMemberships = (p.pastMemberships || []).concat(p.membership ? [p.membership] : []); p.membership = n; p.nextMembership = null;
      if (n.branchId && n.branchId !== (p.homeBranchId || p.branchId) && App.Event) App.moveHome(p, n.branchId, n.moveOwnerTo, "new membership started");   // #132
    });
  };
  // Packages needing renewal (Clients "Renewal due"): a client that is not Expired / Ex-client at client level, with ANY package
  // <= 15 days left OR already expired (e.g. membership expired while PT runs). x.label = badge text.
  App.packagesNeedingRenewal = function (p) {
    var cs = App.clientStatus(p); if (!cs || cs.key === "ex" || cs.key === "expired") return [];
    return App.packageStatuses(p).filter(function (x) { return (x.st.key === "renewal" || x.st.key === "expired") && !(x.what === "Membership" && p.nextMembership); }).map(function (x) {
      var l = x.st.left;
      x.label = x.st.key === "expired" ? (x.what === "Membership" && App.ptOnHold(p) ? "Membership expired · PT on hold" : x.what + " expired")
        : x.what + " renewal due · " + (l === 0 ? "today" : l + (l === 1 ? " day" : " days"));
      return x;
    });
  };
  // PT needs an active membership (#83 + c6): UNLOCKED = by payment (unchanged); USABLE now = unlocked AND the membership is
  // active today. Membership ended while PT still runs -> "PT on hold" (the PT end date keeps running; freeze is parked).
  App.ptUnlockedOf = function (p) { var t = p && p.pt; return t ? App.ptUnlocked(t.price, t.discount, t.sessions, t.payment ? t.payment.paid : 0) : 0; };
  App.ptOnHold = function (p) {
    if (!p || !p.pt) return false;
    var pt = App.packageStatus(p.pt), ms = App.packageStatus(p.membership);
    return pt && pt.key !== "expired" && (!ms || ms.key === "expired");
  };
  // #140 K: usable now = unlocked − used (Done, and No-show / Late cancel when the policy says they use a session).
  App.ptUsable = function (p) { return App.ptOnHold(p) || (p && p.pt && App.packageStatus(p.pt).key === "expired") ? 0 : Math.max(0, App.ptUnlockedOf(p) - (App.PT && DUMMY.ptSessions ? App.PT.used(p) : 0)); };
  App.ptHoldText = function (p) { return "PT on hold · membership expired · " + App.ptUnlockedOf(p) + " of " + p.pt.sessions + " unlocked"; };
  // #42 warning text (PT longer than the membership), used wherever PT is sold.
  App.ptLongerWarning = function (memEndIso) { return "After the membership ends on " + App.fmtDate(memEndIso) + ", PT sessions can't be used until the membership is renewed."; };
  // Sale start date (#41 changed by #103, Q1): today by default; never in the future; back date only within the CURRENT month and
  // only with the grid row sales.backDate. Returns { min, max, canBack, hint }. The running paid trial adjust start is system-set (exempt).
  App.saleStartRange = function () {
    var t = App.todayIso(), first = t.slice(0, 8) + "01", can = App.can("sales.backDate") === true;
    var hint = !can ? "Today. Back dates need the permission \"Back-date a sale start\"." : first === t ? "Back date only within this month (none today)." : "Today, or back to " + App.fmtIsoDate(first) + " (this month only). No future dates.";
    return { min: can ? first : t, max: t, canBack: can, first: first, hint: hint };
  };
  App.saleStartError = function (iso) {
    var r = App.saleStartRange();
    if (!iso) return "Pick a start date.";
    if (iso > r.max) return "Start can't be in the future.";
    if (iso < r.first) return "Back date only within this month.";
    if (iso < r.max && !r.canBack) return "You can't back-date a sale (needs \"Back-date a sale start\").";
    return "";
  };
  App.clientNeedsAttention = function (p) { return !!(App.profilePending && App.profilePending(p).length); };
  App.nextFollowUp = function (personId) {
    var open = DUMMY.followUps.filter(function (f) { return f.personId === personId && f.status === "Open"; });
    open.sort(function (a, b) { return new Date(App.dueIso(a)) - new Date(App.dueIso(b)); });
    return open[0] || null;
  };
  // Lead visibility from the grid: leads.view; a lost lead needs leads.viewLost; an unassigned lead needs leads.viewUnassigned.
  // Quote access (#110): an open request (asked person) or an Open quote (creator) opens the person even with leads.view = None,
  // but ONLY view + quote actions (App.Quote.viewOnly). canSeeGrid = the grid alone.
  App.canSee = function (p) {
    if (App.canSeeGrid(p)) return true;
    var me = App.demoUser(); return !!(App.Quote && me && p && p.kind === "Lead" && App.Quote.access(p, me.id));
  };
  App.canSeeGrid = function (p) {
    if (p.stage === "Lost") return App.scopeAllows("leads.viewLost", p);
    if (App.isAssigneeOnly(p)) return App.can("leads.view") !== "None";
    if (!p.ownerUserId) return App.scopeAllows("leads.viewUnassigned", p);
    return App.scopeAllows("leads.view", p);
  };
  App.visibleLeads = function (branchId) {
    return DUMMY.people.filter(function (p) {
      return p.kind === "Lead" && App.canSee(p) && (!branchId || branchId === "all" || p.branchId === branchId);
    });
  };
  // "Needs attention" = open lead with follow-up overdue or not set (decision #5).
  App.needsAttention = function (p) {
    if (p.stage === "Lost") return false;
    var f = App.nextFollowUp(p.id);
    return App.followUpStatus(f && App.dueIso(f)).cls === "red";
  };
  // ---------- #173 Part 26d: ONE follow-up list for leads AND clients (Follow-ups page, Today, sidebar badge) ----------
  // A follow-up is visible when it is mine (assignee), on a person I own, or on a lead / client my scope covers
  // (leads.view for leads, clients.view for clients). The top-bar branch filter applies.
  App.fuCanSee = function (p, f) {
    var me = App.me(); if (!me || !p) return false;
    if (App.fuAssignee(f) === me.id || p.ownerUserId === me.id) return true;
    return App.scopeAllows(p.kind === "Client" ? "clients.view" : "leads.view", p);
  };
  App.fuVisible = function (branchId) {
    var b = branchId == null ? App.state.branchId : branchId;
    return DUMMY.followUps.filter(function (f) {
      if (f.status !== "Open") return false;
      var p = App.byId(DUMMY.people, f.personId);
      return !!p && (!b || b === "all" || p.branchId === b) && App.fuCanSee(p, f);
    });
  };
  // "Whose" default by scope (no role names): Branch / All on leads.view = Everyone; Own = Assigned to me.
  App.fuDefaultWho = function () { var v = App.can("leads.view"); return v === "Branch" || v === "All" ? "everyone" : "mine"; };
  // #174: follow-up TYPES are the staff types of Settings (Call / WhatsApp / Visit / Trial visit). A system-made follow-up
  // (Trial ended, Payment expected) shows a real type (Call) + its reason: "Call · Trial ended — discuss plans".
  // Real app: type = Call, reason = the system reason; here the old rows keep their stored name and are shown this way.
  App.fuShow = function (f) {
    var t = (DUMMY.fuTypes || []).filter(function (x) { return x.name === f.type || x.id === f.typeId; })[0];
    if (t && t.madeBy === "System") {
      var why = String(f.note || "").replace(new RegExp("^" + t.name + "\\s*·\\s*"), "");
      return { type: "Call", reason: t.name, label: "Call · " + t.name + (why ? " — " + why : ""), sub: t.name + (why ? " — " + why : ""), system: true };
    }
    return { type: f.type, reason: null, label: f.type + (f.note ? " · " + f.note : ""), sub: f.note || "", system: false };
  };
  App.fuStaffTypes = function () { return (DUMMY.fuTypes || []).filter(function (t) { return t.active && t.madeBy !== "System"; }); };
  App.fuWhen = function (f) { var c = App.followUpStatus(App.dueIso(f)).cls; return c === "red" ? "overdue" : c === "amber" ? "today" : "upcoming"; };
  // Sidebar Follow-ups badge = the page's Overdue + Today cards with the default "Whose" (#173: must match the page)
  App.fuBadge = function () {
    var me = App.me(), who = App.fuDefaultWho();
    return App.fuVisible().filter(function (f) { var w = App.fuWhen(f); return (w === "overdue" || w === "today") && (who === "everyone" || App.fuAssignee(f) === (me || {}).id); }).length;
  };
  App.counts = function () {
    var leads = App.visibleLeads(App.state.branchId), ids = leads.map(function (p) { return p.id; });
    var today = new Date().toDateString(), me = App.demoUser();
    var clientOverdue = App.fuVisible().filter(function (f) { var p = App.byId(DUMMY.people, f.personId); return p.kind === "Client" && App.fuWhen(f) === "overdue"; });
    var seen = {}; clientOverdue = clientOverdue.filter(function (f) { if (seen[f.personId]) return false; seen[f.personId] = 1; return true; });
    return {
      attention: App.can("leads.view") === "None" ? 0 : leads.filter(App.needsAttention).length + clientOverdue.length,   // = Today "Overdue or not set" (hidden without leads.view)   // #173: client follow-ups overdue count too (one per client)
      dueToday: App.fuBadge(),
      openTasks: App.Tasks && App.Tasks.badge ? App.Tasks.badge() : DUMMY.workTasks.filter(function (t) { return t.status === "Open" && me && t.assignedUserId === me.id; }).length,
      unread: (App.Notify ? App.Notify.mine() : DUMMY.notifications).filter(function (n) { return n.unread; }).length
    };
  };

  // ---------- Ownership clock + inactivity release (decision #100, notes L18–L19) ----------
  // The date the CURRENT owner got the lead: assigned / taken / owner changed (ownerHistory) or re-opened; else created.
  App.ownedSince = function (p) {
    var at = p.createdAt;
    (p.ownerHistory || []).forEach(function (h) { if (h.to === p.ownerUserId && h.at && new Date(h.at) > new Date(at)) at = h.at; });
    if (p.reopenedAt && new Date(p.reopenedAt) > new Date(at)) at = p.reopenedAt;
    return at;
  };
  // Last follow-up activity on the person (created, logged, cancelled) by anyone working it: owner or assignee.
  App.lastFollowUpActivity = function (p) {
    var at = null;
    DUMMY.followUps.forEach(function (f) {
      if (f.personId !== p.id) return;
      [f.createdAt, f.doneAt, f.cancelledAt].forEach(function (x) { if (x && (!at || new Date(x) > new Date(at))) at = x; });
    });
    return at;
  };
  var Release = {};
  // Excluded: clients, lost leads, unassigned leads, any running trial.
  Release.applies = function (p) { return !!p && p.kind === "Lead" && p.stage !== "Lost" && p.stage !== "Converted" && !!p.ownerUserId && !Trial.anyRunning(p); };
  // { inactive, since, days, left, warn, release }. Clock = days since the overdue due date, or (no open follow-up) since the
  // last follow-up activity, else created. It never starts before the current owner got the lead; any follow-up activity resets it.
  Release.info = function (p) {
    if (!Release.applies(p)) return null;
    var f = App.nextFollowUp(p.id), base;
    if (f) { if (App.followUpStatus(App.dueIso(f)).text !== "Overdue") return { inactive: false }; base = f.dueDate ? f.dueDate + "T00:00" : App.dueIso(f); }
    else base = App.lastFollowUpActivity(p) || p.createdAt;
    var since = base;
    [App.ownedSince(p), App.lastFollowUpActivity(p)].forEach(function (x) { if (x && new Date(x) > new Date(since)) since = x; });
    var n = App.setting("inactivityReleaseDays"), warnBefore = App.setting("releaseWarnDaysBefore"), days = Math.max(0, -App.daysFromToday(since)), left = n - days;
    return { inactive: true, since: since, days: days, left: left, n: n, release: days >= n, warn: left > 0 && left <= warnBefore };
  };
  Release.badgeText = function (i) { return i && i.warn ? (i.left === 1 ? "Releases tomorrow" : "Releases in " + i.left + " days") : ""; };
  // MOCKUP: runs on page load (the real app runs it as a daily job). Warn = one notification per lead per day to the owner.
  Release.run = function () {
    var today = App.todayIso(), out = { warned: [], released: [] };
    DUMMY.people.forEach(function (p) {
      var i = Release.info(p); if (!i || !i.inactive) return;
      if (i.release) {
        var old = p.ownerUserId, now = new Date().toISOString(), reason = "Released (inactive)";
        DUMMY.followUps.forEach(function (f) { if (f.personId === p.id && f.status === "Open") { f.status = "Closed by system"; f.closedAt = now; f.closeReason = reason; } });
        DUMMY.workTasks.forEach(function (t) { if (t.personId === p.id && t.status === "Open") { t.status = "Closed by system"; t.closedAt = now; t.closeReason = reason; } });
        p.ownerHistory = p.ownerHistory || []; p.ownerHistory.push({ from: old, to: null, at: now, by: null, how: "Released" });
        p.ownerUserId = null; p.unassignedReason = "Released"; p.releasedAt = now; p.releaseWarnedAt = null;
        DUMMY.timeline.push({ personId: p.id, at: now, kind: "milestone", text: "Released to Unassigned · no follow-up for " + i.n + " days (was " + App.userTag(old) + ")", by: null });
        DUMMY.notifications.unshift({ id: "nrel" + p.id, text: p.name + " was released to Unassigned · no follow-up for " + i.n + " days", at: now, unread: true, forUserId: old });
        if (App.Event) {
          App.Event.log(p.id, { type: "OwnerChanged", from: old, to: null, reason: "Released", byUserId: null });
          // Notification rules (#108): roles ticked for "Lead released" in the lead's branch (the old owner already got the line above).
          var rcp = App.Notify.recipients("released", p.branchId, []).filter(function (id) { return id !== old; });
          if (rcp.length) DUMMY.notifications.unshift({ id: "nrelr" + p.id, event: "released", text: p.name + " was released to Unassigned · " + App.branchName(p.branchId) + " (was " + App.userName(old) + ")", at: now, unread: true, toUserIds: rcp });
        }
        out.released.push(p.id);
      } else if (i.warn) {
        if (p.releaseWarnedAt !== today) {
          p.releaseWarnedAt = today;
          DUMMY.notifications.unshift({ id: "nwarn" + p.id + today, text: p.name + " " + Release.badgeText(i).toLowerCase() + " to Unassigned · add a follow-up to keep it", at: new Date().toISOString(), unread: true, forUserId: p.ownerUserId });
        }
        out.warned.push(p.id);
      }
    });
    return out;
  };
  App.Release = Release;

  // ---------- Users by grid row (#104: logic never checks a role name) ----------
  // Users whose role has `key` = Yes (tick) or any scope but None. Optional branchId: only staff of that branch.
  App.usersWith = function (key, branchId) {
    return DUMMY.users.filter(function (u) {
      if (u.platform || u.active === false) return false;   // #137 E: deactivated staff never show in pickers
      var r = App.Perm.roleByName(u.role); if (!r) return false;
      var v = App.Perm.get(r.short, key);
      return (v === true || (typeof v === "string" && v !== "None")) && (!branchId || u.branchIds.indexOf(branchId) > -1);
    });
  };
  App.isTrainer = function (u) { return !!(u && u.trainerTypeId); };   // trainer = has a trainer type (#104)

  // ---------- Events (#104, docs/lead-lifecycle.md) ----------
  // Every state change = { type, from, to, reason, remark, byUserId, at, branchId }; the timeline line is built from it.
  // Old dummy timelines stay as text; only new actions write events.
  var Event = {};
  Event.log = function (personId, e) {
    var p = App.byId(DUMMY.people, personId), me = App.demoUser();
    var ev = { id: "ev" + Date.now() + Math.floor(Math.random() * 100000), personId: personId, type: e.type, from: e.from == null ? null : e.from, to: e.to == null ? null : e.to,
      reason: e.reason || null, remark: e.remark || null, byUserId: e.byUserId !== undefined ? e.byUserId : (me ? me.id : null), at: new Date().toISOString(), branchId: e.branchId || (p ? p.branchId : null) };
    DUMMY.events.push(ev);
    if (e.text) App.addTimeline(personId, "milestone", e.text, { eventId: ev.id, by: ev.byUserId });
    return ev;
  };
  Event.of = function (personId, type) { return DUMMY.events.filter(function (x) { return x.personId === personId && (!type || x.type === type); }); };
  App.Event = Event;

  // ---------- Notification rules (#108) ----------
  var Notify = {};
  Notify.rules = function () {
    var o = jget("notifyRules", null), d = DUMMY.notifyDefaults, out = {};
    DUMMY.notifyEvents.forEach(function (e) { out[e[0]] = Object.assign({}, d[e[0]] || {}, (o && o[e[0]]) || {}); });
    return out;
  };
  Notify.save = function (eventKey, short, on) {
    var cur = Notify.rules(), o = jget("notifyRules", {}) || {}, label = DUMMY.notifyEvents.filter(function (e) { return e[0] === eventKey; })[0][1];
    if (!!cur[eventKey][short] === !!on) return;
    o[eventKey] = Object.assign({}, o[eventKey] || {}); o[eventKey][short] = !!on; jset("notifyRules", o);
    Perm.audit([{ tab: "Notification rules", what: label + " · " + Perm.roleByShort(short).name, from: cur[eventKey][short] ? "On" : "Off", to: on ? "On" : "Off" }]);
  };
  // Recipients: roles ticked for the event whose branches include the lead's branch + the directly involved people (always).
  Notify.recipients = function (eventKey, branchId, involved) {
    var r = Notify.rules()[eventKey] || {}, ids = {};
    DUMMY.users.forEach(function (u) {
      var role = Perm.roleByName(u.role);
      if (role && r[role.short] && u.branchIds.indexOf(branchId) > -1) ids[u.id] = true;
    });
    (involved || []).forEach(function (id) { if (id) ids[id] = true; });
    return Object.keys(ids);
  };
  Notify.send = function (eventKey, branchId, text, involved) {
    var to = Notify.recipients(eventKey, branchId, involved);
    if (!to.length) return null;
    var n = { id: "nt" + Date.now() + Math.floor(Math.random() * 100000), event: eventKey, text: text, at: new Date().toISOString(), unread: true, toUserIds: to };
    DUMMY.notifications.unshift(n);
    return n;
  };
  // What the View-as user sees in the bell: everything without toUserIds (older demo items) + items addressed to them.
  Notify.mine = function () {
    var me = App.demoUser();
    return DUMMY.notifications.filter(function (n) { return !n.toUserIds || (me && n.toUserIds.indexOf(me.id) > -1); });
  };
  App.Notify = Notify;

  // ---------- Cross-branch work (#105, #106) ----------
  // Find by the FULL mobile number across all branches (like the duplicate check). Normal lists never show other branches' leads.
  App.findByFullMobile = function (q) {
    var d = App.phoneQuery(q); if (d.length !== 10) return [];
    return DUMMY.people.filter(function (p) { return App.phoneOf(p) === "+91" + d; });   // E.164 (#119)
  };
  // #133: EXACT search across the company: full mobile, email, FF ID or client no (never partial).
  App.findExact = function (q) {
    q = String(q || "").trim(); if (!q) return [];
    var byPhone = App.findByFullMobile(q); if (byPhone.length) return byPhone;
    var lq = q.toLowerCase();
    return DUMMY.people.filter(function (p) {
      return (p.email && p.email.toLowerCase() === lq) || (p.ffId && p.ffId.toLowerCase() === lq) || (p.clientNo && p.clientNo.toLowerCase() === lq);
    });
  };
  var Cross = {};
  // Read-only = a lead the user can't see by the grid (another branch's lead found by full mobile). Shows everything, no actions.
  Cross.readOnly = function (p) { return !!p && p.kind === "Lead" && !App.canSee(p); };
  Cross.isOpenLead = function (p) { return !!p && p.kind === "Lead" && p.stage !== "Lost" && p.stage !== "Converted"; };
  Cross.canFollowUp = function (p) { return Cross.readOnly(p) && Cross.isOpenLead(p) && App.can("leads.crossBranchFollowUp") === true; };
  Cross.canSellHere = function (p) { return Cross.canFollowUp(p) && App.can("sales.sellCrossBranch") === true; };
  // Working on a lead of a branch I'm not in (I got it through my own follow-up).
  Cross.isCrossWorker = function (p, uid) {
    var u = App.byId(DUMMY.users, uid || (App.demoUser() || {}).id);
    return !!u && !!p && u.branchIds.indexOf(p.branchId) < 0 && p.ownerUserId !== u.id;
  };
  // Labels (#133): "Cross-branch" = another branch's person; "Another owner's lead" = my branch, someone else's lead I can't see.
  Cross.label = function (p) { var u = App.demoUser(); return u && u.branchIds.indexOf(p.branchId) > -1 ? "Another owner's lead" : "Cross-branch"; };
  // Hidden from my lists (any kind): what the exact search shows as a card.
  Cross.hidden = function (p) { return !!p && (p.kind === "Lead" ? !App.canSee(p) : !App.scopeAllows("clients.view", p)); };
  // Trial at MY branch on another branch's open lead (membership trial, trials.book + the cross-branch follow-up row).
  Cross.canTrialHere = function (p) { return Cross.readOnly(p) && Cross.isOpenLead(p) && App.can("trials.book") !== "None" && App.can("leads.crossBranchFollowUp") === true; };
  // Ask to own (#133): leads with NO SALE only (no paid trial, not converted), not mine.
  Cross.canAskOwn = function (p) {
    var u = App.demoUser();
    return !!u && Cross.isOpenLead(p) && p.ownerUserId !== u.id && !App.Trial.list(p).some(function (t) { return t.kind === "paid"; }) && App.can("leads.own") === true && !Cross.myOwnPending(p);
  };
  // Ask to own = a request that needs APPROVAL (#136 4). Approvers = users with leads.assign covering the REQUESTER's branch
  // (Branch scope on that branch, or All); the requester may approve their own request. The lead's owner changes only on approval.
  Cross.ownApprovers = function (branchId) {
    return DUMMY.users.filter(function (u) {
      var r = Perm.roleByName(u.role); if (!r || u.platform) return false;
      var sc = Perm.get(r.short, "leads.assign"); return sc === "All" || (sc === "Branch" && u.branchIds.indexOf(branchId) > -1);
    });
  };
  Cross.ownPending = function (p) { return (DUMMY.ownRequests || []).filter(function (r) { return r.personId === p.id && r.status === "Pending"; }); };
  Cross.myOwnPending = function (p) { var u = App.demoUser(); return Cross.ownPending(p).filter(function (r) { return u && r.byUserId === u.id; })[0] || null; };
  Cross.askOwn = function (p) {
    if (!Cross.canAskOwn(p)) return false;
    var me = App.demoUser(), br = Cross.myBranch(), now = new Date().toISOString();
    var r = { id: "or" + Date.now(), personId: p.id, byUserId: me.id, branchId: br, at: now, status: "Pending", decidedByUserId: null, decidedAt: null, reason: null };
    DUMMY.ownRequests.push(r);
    var to = [p.ownerUserId].concat(Cross.ownApprovers(br).map(function (u) { return u.id; })).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    DUMMY.notifications.unshift({ id: "nown" + Date.now(), event: "askOwn", ownReqId: r.id, text: App.firstName(me) + " asks to own " + p.name + " · " + App.branchName(p.branchId) + " · waiting for approval", at: now, unread: true, toUserIds: to });
    Event.log(p.id, { type: "OwnRequested", to: me.id, text: App.firstName(me) + " asked to own this lead · waiting for approval" });
    return true;
  };
  // Requests I can decide (Today "Ownership requests"): pending, and I am an approver of the requester's branch.
  Cross.ownForMe = function () {
    var u = App.demoUser(); if (!u) return [];
    return (DUMMY.ownRequests || []).filter(function (r) { return r.status === "Pending" && Cross.ownApprovers(r.branchId).some(function (a) { return a.id === u.id; }); })
      .map(function (r) { return { r: r, p: App.byId(DUMMY.people, r.personId) }; }).filter(function (x) { return x.p && Cross.isOpenLead(x.p); });
  };
  // Record the decision (the owner change itself runs through App.Owner.change on approval). Owner + requester are notified.
  Cross.decideOwn = function (rid, decision, reason) {
    var r = App.byId(DUMMY.ownRequests, rid), p = r && App.byId(DUMMY.people, r.personId), me = App.demoUser(), now = new Date().toISOString(); if (!r || !p) return null;
    r.status = decision; r.decidedByUserId = me.id; r.decidedAt = now; r.reason = reason || null;
    var who = App.firstName(App.byId(DUMMY.users, r.byUserId));
    Event.log(p.id, { type: decision === "Approved" ? "OwnApproved" : "OwnRejected", to: r.byUserId, remark: reason || null,
      text: App.firstName(me) + " " + decision.toLowerCase() + " " + who + "'s Ask to own" + (reason ? " · " + reason : "") });
    // #137 G2: a CROSS-branch request moves the lead to the requester's branch on approval; open follow-ups held by the
    // old branch's staff go to the new owner with the same date. Same branch: the branch stays.
    if (decision === "Approved" && r.branchId && r.branchId !== p.branchId) {
      var fromB = p.branchId; r.fromBranchId = fromB; p.branchId = r.branchId;
      DUMMY.followUps.forEach(function (f) {
        if (f.personId !== p.id || f.status !== "Open") return;
        var a = App.byId(DUMMY.users, App.fuAssignee(f));
        if (!a || a.branchIds.indexOf(r.branchId) < 0) { f.assignedToUserId = r.byUserId; f.ownerUserId = r.byUserId; }
      });
      App.addTimeline(p.id, "milestone", "Moved from " + App.branchName(fromB) + " to " + App.branchName(r.branchId) + " · approved Ask to own", { by: me.id });
    }
    DUMMY.notifications.forEach(function (n) { if (n.ownReqId === r.id) n.unread = false; });
    DUMMY.notifications.unshift({ id: "nown" + Date.now(), event: "askOwnDecided", ownReqId: r.id, text: "Ask to own " + p.name + " (" + who + ") " + decision.toLowerCase() + " by " + App.firstName(me) + (reason ? " · " + reason : ""),
      at: now, unread: true, toUserIds: [p.ownerUserId, r.byUserId].filter(Boolean) });
    return r;
  };
  Cross.myBranch = function () {
    var u = App.demoUser(); if (!u) return null;
    return u.branchIds.indexOf(App.state.branchId) > -1 ? App.state.branchId : u.branchIds[0];
  };
  App.Cross = Cross;

  // ---------- PT quotes (#110–#113) ----------
  // Request (SE) -> quote (CM / MXM: package, trainer, price, discount within the CREATOR's limit, valid till) -> the SE bills it LOCKED.
  var Quote = {};
  Quote.list = function (pid) { return DUMMY.ptQuotes.filter(function (q) { return q.personId === pid; }); };
  Quote.byId = function (id) { return App.byId(DUMMY.ptQuotes, id); };
  Quote.openRequest = function (pid) { return DUMMY.quoteRequests.filter(function (r) { return r.personId === pid && r.status === "Open"; })[0] || null; };
  Quote.isOpenLead = function (p) { return !!p && p.kind === "Lead" && p.stage !== "Lost" && p.stage !== "Converted"; };
  // Ask list: staff of the person's branch with pt.quote at BRANCH scope (CM / MXM / RM); All-scope (CEO) never listed.
  Quote.askable = function (p) {
    return DUMMY.users.filter(function (u) { var r = Perm.roleByName(u.role); return r && !u.platform && u.branchIds.indexOf(p.branchId) > -1 && Perm.get(r.short, "pt.quote") === "Branch"; });
  };
  // Trainers: users with an ACTIVE trainer type that can take PT, of the person's branch (PT at the home branch, A8).
  Quote.trainers = function (p) {
    var tts = Perm.trainerTypes();
    return DUMMY.users.filter(function (u) {
      var tt = u.trainerTypeId && tts.filter(function (t) { return t.id === u.trainerTypeId; })[0];
      return tt && tt.active && tt.canTakePT && u.branchIds.indexOf(p.branchId) > -1;
    });
  };
  Quote.access = function (p, uid) {
    if (!p || !uid) return false;
    var r = Quote.openRequest(p.id);
    var pi = (DUMMY.ptInterests || []).filter(function (x) { return x.personId === p.id && x.status === "Open"; })[0];   // #140 B: an open PT interest opens the person for its MXM
    if (pi && pi.toUserId === uid) return true;
    return !!(r && r.askedUserId === uid) || Quote.list(p.id).some(function (q) { return q.status === "Open" && q.createdByUserId === uid; });
  };
  Quote.viewOnly = function (p) { var me = App.demoUser(); return !!p && p.kind === "Lead" && !App.canSeeGrid(p) && !!me && Quote.access(p, me.id); };
  // #130: a PT quote can be started on an open lead OR directly on an active client (Active / Renewal due).
  Quote.canQuoteOn = function (p) { var cs = p && p.kind === "Client" ? App.clientStatus(p) : null; return Quote.isOpenLead(p) || (!!cs && (cs.key === "active" || cs.key === "renewal")); };
  Quote.canCreate = function (p) { return Quote.canQuoteOn(p) && App.scopeAllows("pt.quote", p, { strictOwn: true }); };
  // Sees the person by the grid: leads by the lead rows, clients by clients.view.
  Quote.sees = function (p) { return !!p && (p.kind === "Lead" ? App.canSeeGrid(p) : App.scopeAllows("clients.view", p)); };
  // "Mine" for billing (#136 b): I own the person OR I hold an open follow-up on them.
  Quote.mine = function (p) {
    var me = App.demoUser(); if (!me || !p) return false;
    return p.ownerUserId === me.id || DUMMY.followUps.some(function (f) { return f.personId === p.id && f.status === "Open" && (f.assignedToUserId || f.ownerUserId) === me.id; });
  };
  Quote.openOf = function (pid) { return Quote.list(pid).filter(function (q) { return q.status === "Open"; })[0] || null; };
  // #136 C: an SE can request a PT quote on an open lead OR an active client (Active / Renewal due), not only on a lead.
  Quote.canRequest = function (p) {
    return Quote.canQuoteOn(p) && App.can("sales.sellFromQuote") === true && !Quote.canCreate(p) && !Quote.openRequest(p.id) && !Quote.openOf(p.id) && Quote.sees(p);
  };
  // Bill the open quote (#113, #136 1): leads in Convert, active clients in Buy PT. Owner / follow-up holder; managers by their scope.
  Quote.canBill = function (p) {
    if (!p || !Quote.openOf(p.id) || App.can("sales.sellFromQuote") !== true || !Quote.sees(p)) return false;
    if (p.kind === "Client") { var cs = App.clientStatus(p); if (!cs || (cs.key !== "active" && cs.key !== "renewal")) return false; }
    else if (!Quote.isOpenLead(p)) return false;
    var sc = App.can(p.kind === "Lead" ? "leads.view" : "clients.edit");
    return Quote.mine(p) || sc === "Branch" || sc === "All";
  };
  // Today "Quotes to bill" (#136 3): open quotes on MY leads / clients (owner or open follow-up), soonest expiry first.
  Quote.toBill = function () {
    if (App.can("sales.sellFromQuote") !== true) return [];
    return DUMMY.ptQuotes.filter(function (q) { var p = App.byId(DUMMY.people, q.personId); return q.status === "Open" && Quote.mine(p) && Quote.canBill(p); })
      .sort(function (a, b) { return a.validTill < b.validTill ? -1 : a.validTill > b.validTill ? 1 : 0; })
      .map(function (q) { return { q: q, p: App.byId(DUMMY.people, q.personId) }; });
  };
  Quote.canCancel = function (q) {
    var me = App.demoUser(), p = App.byId(DUMMY.people, q.personId), s = App.can("pt.quote");
    return q.status === "Open" && !!me && (q.createdByUserId === me.id || ((s === "Branch" || s === "All") && App.scopeAllows("pt.quote", p, { strictOwn: true })));
  };
  // Money of a quote: price + reference (Premium PT) + discount on the PT part only (#103).
  Quote.money = function (q) {
    var base = q.price - (q.refPrice || 0), disc = q.discount || 0;
    return { price: q.price, ref: q.refPrice || 0, base: base, disc: disc, final: q.price - disc };
  };
  Quote.validTillDefault = function () { var d = new Date(); d.setDate(d.getDate() + Number(App.setting("ptQuoteValidDays") || 7)); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  Quote.statusBadge = function (q) {
    var c = { Open: "badge-success", Used: "badge-info", Expired: "badge-danger", Cancelled: "" }[q.status];
    return '<span class="badge ' + c + '" data-quote-status="' + q.status + '">' + q.status + (q.status === "Open" ? " · valid till " + App.esc(App.fmtIsoDate(q.validTill)) : q.status === "Expired" ? " · " + App.esc(App.fmtIsoDate(q.validTill)) : "") + "</span>";
  };
  // MOCKUP: page-load job (the real app: daily). Open quotes past their valid-till date -> Expired + event (system).
  Quote.expireRun = function () {
    var t = App.todayIso(), n = 0;
    DUMMY.ptQuotes.forEach(function (q) {
      if (q.status === "Open" && q.validTill < t) { q.status = "Expired"; q.expiredAt = new Date().toISOString(); n++; App.Event.log(q.personId, { type: "QuoteExpired", from: "Open", to: "Expired", byUserId: null, text: "PT quote expired · " + q.package }); }
    });
    return n;
  };
  App.Quote = Quote;
  Quote.expireRun();
  // MOCKUP: page-load job (the real app: nightly, after the quote expiry). An assessment closes as No sale when its PT trial
  // ended without a quote, or its quote expired / was cancelled (#136). Logged once per round (p.assessClosed), at the time it closed,
  // by the system: event AssessmentClosed + timeline "PT trial #1 · No sale · <reason>".
  App.Assess.noSaleRun = function () {
    var n = 0;
    DUMMY.people.forEach(function (p) {
      App.Assess.list(p).forEach(function (a) {
        if (a.status !== "NoSale") return;
        p.assessClosed = p.assessClosed || {};
        if (p.assessClosed[a.n]) return;
        p.assessClosed[a.n] = a.endAt || new Date().toISOString(); n++;
        var at = a.endAt && new Date(a.endAt) < new Date() ? new Date(a.endAt).toISOString() : new Date().toISOString();
        var ev = { id: "ev" + Date.now() + Math.floor(Math.random() * 100000), personId: p.id, type: "AssessmentClosed", from: "Open", to: "NoSale", reason: a.reason, remark: null, byUserId: null, at: at, branchId: p.branchId };
        DUMMY.events.push(ev);
        DUMMY.timeline.push({ personId: p.id, at: at, kind: "milestone", text: a.label + " · No sale · " + a.reason, by: null, eventId: ev.id });
      });
    });
    return n;
  };
  // (#140: App.Assess.noSaleRun() runs after the PT engine below, so Form pending / Assessed are known.)
  // =====================================================================================================================
  // #140 Part 11 · PT engine: interest, availability + free slots, trial days, fitness forms, No sale, sessions, policy.
  // =====================================================================================================================
  var PT = {};
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function isoOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function addDays(iso, n) { var d = new Date(iso + "T00:00"); d.setDate(d.getDate() + n); return isoOf(d); }
  PT.addDays = addDays; PT.DAYS = DAYS;
  PT.at = function (date, time) { return new Date(date + "T" + (time || "00:00") + ":00"); };
  PT.timeText = function (t) { var h = Number(t.slice(0, 2)), m = t.slice(3); return (h % 12 || 12) + ":" + m + " " + (h < 12 ? "am" : "pm"); };
  PT.partOf = function (t) { var h = Number(t.slice(0, 2)); return h < 12 ? "Morning" : h < 16 ? "Afternoon" : "Evening"; };
  // ---------- L. policy (versioned) ----------
  PT.policy = function (v) { var l = DUMMY.ptPolicyVersions; return (v ? l.filter(function (x) { return x.v === v; })[0] : l[l.length - 1]) || l[l.length - 1]; };
  PT.rules = function (v) { return PT.policy(v).values; };
  PT.FIELDS = [["whoCanBook", "Who can book", ["Client and trainer", "Trainer only", "Client only"]], ["freeCancelHours", "Free cancel before", "hours"], ["graceMinutes", "Grace after start", "minutes"],
    ["noShowUses", "No-show uses a session", "yesno"],
    ["disputeHours", "Client can say \"I was there\" / \"Trainer didn't come\" within", "hours"], ["reminderHours", "Reminder before start", "hours"], ["pinLength", "Session PIN length", "digits"], ["pinLockAfter", "Wrong PIN tries before the session locks", "tries"]];
  // #145 pay rules (fixed, not a setting): Done, No-show and Late cancel pay the trainer; Trainer miss pays only when the MXM
  // decides the dispute in the trainer's favour. Only the trainer marks Done, by typing the client's PIN.
  PT.PAY_RULES = [["Done", "Paid"], ["No-show", "Paid"], ["Late cancel (by client)", "Paid"], ["Trainer miss", "Not paid · paid only if the MXM decides the dispute for the trainer"]];
  PT.savePolicy = function (values, me) {
    var cur = PT.rules(), ch = [];
    PT.FIELDS.forEach(function (f) { if (String(cur[f[0]]) !== String(values[f[0]])) ch.push(f[1] + " " + PT.fmtVal(f, cur[f[0]]) + " → " + PT.fmtVal(f, values[f[0]])); });
    ["whatsapp", "sms", "email"].forEach(function (c) { if (!!cur.channels[c] !== !!values.channels[c]) ch.push(c + " " + (values.channels[c] ? "on" : "off")); });
    if (!ch.length) return null;
    var v = { v: PT.policy().v + 1, at: new Date().toISOString(), byUserId: me, changes: ch.join(" · "), values: values };
    DUMMY.ptPolicyVersions.push(v); return v;
  };
  PT.fmtVal = function (f, v) { return f[2] === "yesno" ? (v ? "Yes" : "No") : Array.isArray(f[2]) ? v : v + " " + f[2]; };
  // ---------- B. PT interest ----------
  PT.HOW = ["Client asked", "I spotted interest", "Renewal talk"]; PT.TIMES = ["Morning", "Afternoon", "Evening"];
  PT.openInterest = function (pid) { return (DUMMY.ptInterests || []).filter(function (x) { return x.personId === pid && x.status === "Open"; })[0] || null; };
  PT.interests = function (pid) { return (DUMMY.ptInterests || []).filter(function (x) { return x.personId === pid; }); };
  PT.mxmFor = function (branchId) {   // who gets the interest: MXM of the branch, else users with pt.quote there (CM)
    var m = DUMMY.users.filter(function (u) { return u.active !== false && u.roleKey === "MXM" && u.branchIds.indexOf(branchId) > -1; });
    return m.length ? m : DUMMY.users.filter(function (u) { return u.active !== false && u.roleKey === "CLUB_MANAGER" && u.branchIds.indexOf(branchId) > -1; });
  };
  PT.canInterest = function (p) { return !!p && App.Quote.canRequest(p) && !PT.openInterest(p.id) && !App.Assess.open(p) && !(App.Assessment && p.kind === "Client" && App.Assessment.open(p)); };
  PT.closeInterest = function (pid, text) { var i = PT.openInterest(pid); if (i) { i.status = "Done"; i.doneAt = new Date().toISOString(); i.doneText = text; } };
  // ---------- D. availability ----------
  PT.avail = function (uid) { var a = DUMMY.availability[uid]; if (!a) a = DUMMY.availability[uid] = { week: { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] }, leave: [] }; return a; };
  PT.hasSlots = function (uid) { var w = PT.avail(uid).week; return Object.keys(w).some(function (k) { return w[k].length; }); };
  PT.onLeave = function (uid, date) { return PT.avail(uid).leave.indexOf(date) > -1; };
  // Booked = trial days + sessions that hold the slot (Requested / Booked), for this trainer and date.
  PT.bookedAt = function (uid, date, except) {
    var out = [];
    DUMMY.people.forEach(function (p) { (p.trials || []).forEach(function (t) {
      if (t.type !== "PT" || t.trainerUserId !== uid || t === except || App.Trial.isEnded(t)) return;
      PT.trialDays(t).forEach(function (d) { if (d.date === date) out.push({ time: d.slot, what: "Trial · " + p.name, pid: p.id }); });
    }); });
    DUMMY.ptSessions.forEach(function (s) { if (s.trainerUserId === uid && s.date === date && (s.status === "Requested" || s.status === "Booked") && s !== except) out.push({ time: s.time, what: "PT · " + App.byId(DUMMY.people, s.personId).name, pid: s.personId }); });
    return out;
  };
  PT.freeSlots = function (uid, date, except) {
    if (PT.onLeave(uid, date)) return [];
    var w = PT.avail(uid).week[DAYS[new Date(date + "T00:00").getDay()]] || [], taken = PT.bookedAt(uid, date, except).map(function (b) { return b.time; });
    var now = new Date();
    return w.filter(function (t) { return taken.indexOf(t) < 0 && PT.at(date, t) > now; });
  };
  // ---------- E/F. trial days ----------
  PT.trialDays = function (t) {
    if (t.days && t.days.length) return t.days;
    var out = [], d = t.from.slice(0, 10), end = t.to.slice(0, 10), n = 0;   // older trials: one day per date, no slot
    while (d <= end && n < 60) { out.push({ date: d, slot: t.slot || null }); d = addDays(d, 1); n++; }
    return out;
  };
  // #154: each trial day has its own client PIN (shown in the client app). "Attended: Yes" needs it; wrong PIN N times (policy
  // pinLockAfter) locks that day until the MXM unlocks it. Stored per trial per date in t.dayPins.
  PT.dayPin = function (t, date) {
    t.dayPins = t.dayPins || {};
    if (!t.dayPins[date]) {
      var h = 0, k = t.id + "|" + date, n = PT.rules().pinLength || 4, pin = "";
      for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 1000003;
      for (var j = 0; j < n; j++) { pin += String(h % 10); h = Math.floor(h / 10) + 7 * (j + 3); }
      t.dayPins[date] = { pin: pin, fails: 0, locked: null };
    }
    return t.dayPins[date];
  };
  PT.dayTriesLeft = function (t, date) { return Math.max(0, (PT.rules().pinLockAfter || 5) - PT.dayPin(t, date).fails); };
  PT.enterDayPin = function (t, date, pin) {
    var d = PT.dayPin(t, date); if (d.locked) return false;
    if (String(pin) !== String(d.pin)) {
      d.fails++;
      if (!PT.dayTriesLeft(t, date)) {
        d.locked = { at: new Date().toISOString() };
        var p = DUMMY.people.filter(function (x) { return (x.trials || []).indexOf(t) > -1; })[0];
        if (p) PT.mxmNotice(p, "Trial day PIN locked · " + p.name + " · " + App.fmtIsoDate(date) + " · wrong PIN " + d.fails + " times");
      }
      return false;
    }
    d.fails = 0; d.confirmedAt = new Date().toISOString(); return true;
  };
  PT.unlockDayPin = function (t, date, by) { var d = PT.dayPin(t, date); d.locked = null; d.fails = 0; d.unlockedBy = by; d.unlockedAt = new Date().toISOString(); };
  PT.dayPinLocks = function () {
    var out = []; DUMMY.people.forEach(function (p) { (p.trials || []).forEach(function (t) { Object.keys(t.dayPins || {}).forEach(function (d) { if (t.dayPins[d].locked && !PT.logOf(t, d)) out.push({ p: p, t: t, date: d }); }); }); });
    return out;
  };
  PT.logsOf = function (t) { return (DUMMY.trialDays || []).filter(function (x) { return x.trialId === t.id; }); };
  PT.logOf = function (t, date) { return PT.logsOf(t).filter(function (x) { return x.date === date; })[0] || null; };
  PT.dayNo = function (t) { var ds = PT.trialDays(t), today = App.todayIso(), i = ds.map(function (d) { return d.date; }).indexOf(today); return i < 0 ? null : i + 1; };
  PT.dayText = function (t) { var n = PT.dayNo(t); return n ? "Day " + n + " of " + PT.trialDays(t).length : ""; };
  PT.trialAttended = function (t) { var l = PT.logsOf(t); return !l.length ? true : l.some(function (x) { return x.attended; }); };   // no logs yet = not known, treat as attended
  PT.DONE = ["Cardio", "Strength", "Mobility", "Fitness test", "Diet talk"];
  PT.NO_REASONS = ["Client didn't come", "Client moved it", "Trainer away", "Other"];
  PT.logDay = function (t, date, v, by) {
    var ex = PT.logOf(t, date); if (ex) DUMMY.trialDays.splice(DUMMY.trialDays.indexOf(ex), 1);
    var log = Object.assign({ trialId: t.id, date: date, byUserId: by, at: new Date().toISOString() }, v);
    DUMMY.trialDays.push(log);
    var p = DUMMY.people.filter(function (x) { return (x.trials || []).indexOf(t) > -1; })[0];
    if (!v.attended && v.reason === "Client moved it" && v.newDate) {   // moved: the day gets a new date / slot
      var d = PT.trialDays(t).filter(function (x) { return x.date === date; })[0]; if (d) { d.movedFrom = date; d.date = v.newDate; d.slot = v.newSlot || d.slot; }
      DUMMY.trialDays.splice(DUMMY.trialDays.indexOf(log), 1);
      t.to = PT.trialDays(t).map(function (x) { return x.date; }).sort().pop() + "T23:00:00";
    }
    var days = PT.trialDays(t), logs = PT.logsOf(t);
    if (days.every(function (d) { var l = PT.logOf(t, d.date); return l && !l.attended && l.reason === "Client didn't come"; })) t.endedEarlyAt = new Date().toISOString();   // all days "didn't come" -> trial ends
    var txt = v.attended ? "Trial day " + (days.map(function (d) { return d.date; }).indexOf(date) + 1) + " · attended · " + (v.done || []).join(", ") + (v.remark ? " · " + v.remark : "")
      : "Trial day · not attended · " + v.reason + (v.newDate ? " → " + App.fmtIsoDate(v.newDate) + (v.newSlot ? " " + PT.timeText(v.newSlot) : "") : "") + (v.remark ? " · " + v.remark : "");
    if (p) { App.addTimeline(p.id, "milestone", txt, { by: by }); if (t.endedEarlyAt) App.addTimeline(p.id, "milestone", "PT trial ended · client didn't come on any day", { by: null }); }
    return log;
  };
  // ---------- G. fitness form ----------
  PT.GOALS = ["Weight loss", "Muscle gain", "Strength", "Stamina", "Flexibility", "Injury rehab", "Sports", "Other"];
  PT.HEALTH = ["None", "Back pain", "Knee / joint", "BP", "Diabetes", "Thyroid", "Heart", "Other"];
  PT.LEVELS = ["Beginner", "Intermediate", "Advanced"];
  PT.BODY = [["bodyFat", "Body fat", "%"], ["waist", "Waist", "cm"], ["chest", "Chest", "cm"], ["hips", "Hips", "cm"], ["arms", "Arms", "cm"], ["thighs", "Thighs", "cm"]];
  PT.formOf = function (p, n) { return (DUMMY.fitnessForms || []).filter(function (f) { return f.personId === p.id && f.assessN === n; })[0] || null; };
  PT.prevForm = function (p, n) { return (DUMMY.fitnessForms || []).filter(function (f) { return f.personId === p.id && f.assessN < n; }).sort(function (a, b) { return b.assessN - a.assessN; })[0] || null; };
  PT.bmi = function (h, w) { return h && w ? Math.round(w / Math.pow(h / 100, 2) * 10) / 10 : null; };
  PT.canSeeHealth = function () { var me = App.demoUser(); return !!me && me.roleKey !== "SALES_EXECUTIVE" && me.roleKey !== "SALES_MANAGER"; };
  // ---------- H. No sale by MXM ----------
  PT.NOSALE = ["Price too high", "Doesn't want PT", "Timing", "Joined another gym", "Will take later", "Not responding", "Trial not attended", "Other"];
  PT.noSale = function (p, n, reason, remark, by) {
    p.assessNoSale = p.assessNoSale || {}; p.assessNoSale[n] = { reason: reason, remark: remark, byUserId: by, at: new Date().toISOString() };
    p.assessClosed = p.assessClosed || {}; p.assessClosed[n] = p.assessNoSale[n].at;
    App.Event.log(p.id, { type: "AssessmentClosed", from: "Open", to: "NoSale", reason: reason, remark: remark, text: (n === 1 ? "PT trial #1" : "PT trial #" + n) + " · No sale · " + reason + (remark ? " · " + remark : "") });
  };
  // ---------- K. sessions ----------
  PT.STATUS = { Requested: ["badge-info", "Requested"], Booked: ["badge-success", "Booked"], Done: ["badge-success", "Done"], "No-show": ["badge-danger", "No-show"], "Late cancel": ["badge-danger", "Late cancel"],
    Cancelled: ["", "Cancelled"], Expired: ["", "Expired"], "Trainer miss": ["badge-warning", "Trainer miss"] };
  PT.badge = function (s) { var x = PT.STATUS[s.status]; return '<span class="badge ' + x[0] + '">' + x[1] + "</span>"; };
  PT.sessionsOf = function (pid) { return DUMMY.ptSessions.filter(function (s) { return s.personId === pid; }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; }); };
  PT.usesSession = function (s) { var r = PT.rules(s.policyV); return s.status === "Done" || ((s.status === "No-show" || s.status === "Late cancel") && r.noShowUses); };
  PT.paysTrainer = function (s) { return s.status === "Done" || s.status === "No-show" || s.status === "Late cancel" || (s.status === "Trainer miss" && !!s.dispute && s.dispute.status === "Trainer"); };
  PT.used = function (p) { if (!p || !p.pt) return 0; var st = p.pt.start.slice(0, 10); return PT.sessionsOf(p.id).filter(function (s) { return s.date >= st && PT.usesSession(s); }).length; };
  PT.doneNo = function (s) { var p = App.byId(DUMMY.people, s.personId); return PT.sessionsOf(s.personId).filter(function (x) { return PT.usesSession(x) && (x.date + x.time) <= (s.date + s.time); }).length + " of " + (p.pt ? p.pt.sessions : "—"); };
  PT.newPin = function () { var n = PT.rules().pinLength, s = ""; for (var i = 0; i < n; i++) s += Math.floor(Math.random() * 10); return s; };
  PT.clientNotice = function (pid, kind, text) { DUMMY.clientNotices.unshift({ id: "cn" + Date.now() + Math.floor(Math.random() * 1000), personId: pid, kind: kind, text: text, at: new Date().toISOString(), unread: true }); };
  PT.trainerNotice = function (uid, text, p) { DUMMY.notifications.unshift({ id: "nt" + Date.now() + Math.floor(Math.random() * 1000), event: "ptSession", text: text, at: new Date().toISOString(), unread: true, toUserIds: [uid], personId: p && p.id }); };
  PT.mxmNotice = function (p, text) { var to = PT.mxmFor(p.branchId).map(function (u) { return u.id; }); DUMMY.notifications.unshift({ id: "nt" + Date.now() + Math.floor(Math.random() * 1000), event: "ptSession", text: text, at: new Date().toISOString(), unread: true, toUserIds: to }); };
  PT.request = function (pid, trainer, date, time, by) {   // by: "client" | "trainer" | "mxm" (backup: booked directly)
    var p = App.byId(DUMMY.people, pid), s = { id: "ps" + Date.now() + Math.floor(Math.random() * 1000), personId: pid, trainerUserId: trainer, date: date, time: time, status: by === "mxm" ? "Booked" : "Requested",
      requestedBy: by, policyV: PT.policy().v, pin: PT.newPin(), createdAt: new Date().toISOString(), acceptedAt: by === "mxm" ? new Date().toISOString() : null, doneAt: null, cancelledBy: null, cancelledAt: null, dispute: null,
      bookedByUserId: by === "mxm" ? (App.demoUser() || {}).id : null };
    DUMMY.ptSessions.push(s);
    var tn = App.firstName(App.byId(DUMMY.users, trainer)), when = App.fmtIsoDate(date) + " " + PT.timeText(time);
    if (by === "trainer") PT.clientNotice(pid, "request", tn + " asks: PT session " + when);
    else if (by === "client") PT.trainerNotice(trainer, p.name + " asks: PT session " + when, p);
    else { PT.clientNotice(pid, "booked", "PT session booked for you: " + when + " with " + tn); PT.trainerNotice(trainer, "PT session booked by MXM: " + p.name + " · " + when, p); }
    return s;
  };
  PT.accept = function (s, who) {
    s.status = "Booked"; s.acceptedAt = new Date().toISOString();
    var p = App.byId(DUMMY.people, s.personId), when = App.fmtIsoDate(s.date) + " " + PT.timeText(s.time);
    if (who === "client") PT.trainerNotice(s.trainerUserId, p.name + " accepted · " + when, p);   // "accepted" only in the bell
    else PT.clientNotice(s.personId, "accepted", App.firstName(App.byId(DUMMY.users, s.trainerUserId)) + " accepted · " + when);
  };
  PT.decline = function (s, who) { s.status = "Cancelled"; s.cancelledBy = who; s.cancelledAt = new Date().toISOString(); s.declined = true; };
  PT.isLate = function (s) { return (PT.at(s.date, s.time) - new Date()) / 3600000 < PT.rules(s.policyV).freeCancelHours; };
  PT.cancel = function (s, who) {
    var late = PT.isLate(s) && s.status === "Booked";
    s.cancelledBy = who; s.cancelledAt = new Date().toISOString();
    if (who === "client") s.status = late ? "Late cancel" : "Cancelled";
    else { s.status = late ? "Trainer miss" : "Cancelled"; if (late) PT.mxmNotice(App.byId(DUMMY.people, s.personId), "Trainer miss · late cancel by " + App.firstName(App.byId(DUMMY.users, s.trainerUserId)) + " · " + App.byId(DUMMY.people, s.personId).name); }
    return s.status;
  };
  // PIN at the session: Booked -> Done; still Requested but the client came -> accept + done.
  // #145: wrong PIN 5 times (policy pinLockAfter) -> the session is locked for PIN and goes to MXM Today ("PIN locked").
  PT.pinTriesLeft = function (s) { return Math.max(0, (PT.rules(s.policyV).pinLockAfter || 5) - (s.pinFails || 0)); };
  PT.enterPin = function (s, pin) {
    if (s.pinLocked) return false;
    if (String(pin) !== String(s.pin)) {
      s.pinFails = (s.pinFails || 0) + 1;
      if (!PT.pinTriesLeft(s)) {
        s.pinLocked = { at: new Date().toISOString() };
        var lp = App.byId(DUMMY.people, s.personId);
        PT.mxmNotice(lp, "PIN locked · " + lp.name + " · " + App.fmtIsoDate(s.date) + " " + PT.timeText(s.time) + " · wrong PIN " + s.pinFails + " times");
      }
      return false;
    }
    s.pinFails = 0;
    s.status = "Done"; s.doneAt = new Date().toISOString(); if (!s.acceptedAt) s.acceptedAt = s.doneAt;
    var p = App.byId(DUMMY.people, s.personId);
    PT.clientNotice(s.personId, "done", "Session " + PT.doneNo(s) + " done");
    App.addTimeline(p.id, "milestone", "PT session " + PT.doneNo(s) + " done · " + App.fmtIsoDate(s.date) + " " + PT.timeText(s.time), { by: s.trainerUserId });
    return true;
  };
  PT.wasThere = function (s) { s.dispute = { kind: "wasThere", at: new Date().toISOString(), status: "Open" }; PT.mxmNotice(App.byId(DUMMY.people, s.personId), "Client says \"I was there\" · " + App.byId(DUMMY.people, s.personId).name + " · " + App.fmtIsoDate(s.date) + " " + PT.timeText(s.time)); };
  PT.trainerDidntCome = function (s) { s.status = "Trainer miss"; s.dispute = { kind: "trainerMiss", at: new Date().toISOString(), status: "Open" }; PT.mxmNotice(App.byId(DUMMY.people, s.personId), "Trainer didn't come · " + App.byId(DUMMY.people, s.personId).name + " · " + App.fmtIsoDate(s.date) + " " + PT.timeText(s.time)); };
  // Client claims within the dispute window (24 h): "I was there" on a No-show; "Trainer didn't come" once the start has passed.
  PT.inClaimWindow = function (s) { var h = (new Date() - PT.at(s.date, s.time)) / 3600000; return h >= 0 && h <= PT.rules(s.policyV).disputeHours; };
  PT.canNoCome = function (s) { return (s.status === "Booked" || s.status === "No-show") && !s.dispute && PT.inClaimWindow(s); };
  PT.unlockPin = function (s, by) { s.pinLocked = null; s.pinFails = 0; s.pinUnlockedBy = by; s.pinUnlockedAt = new Date().toISOString(); };
  PT.pinLocks = function () { return DUMMY.ptSessions.filter(function (s) { return s.pinLocked && s.status === "Booked"; }); };
  PT.canDispute = function (s) { return s.status === "No-show" && !s.dispute && (new Date() - PT.at(s.date, s.time)) / 3600000 <= PT.rules(s.policyV).disputeHours; };
  // MXM decides. "I was there": ok = Done (attended), else stays No-show.
  // "Trainer didn't come" (#145): ok = for the CLIENT (trainer miss, not used, not paid); not ok = for the TRAINER (status stays Trainer miss, trainer paid).
  PT.decide = function (s, ok, by) {
    var miss = s.dispute.kind === "trainerMiss";
    s.dispute.status = miss ? (ok ? "Client" : "Trainer") : ok ? "Accepted" : "Rejected"; s.dispute.byUserId = by; s.dispute.decidedAt = new Date().toISOString();
    if (s.dispute.kind === "wasThere" && ok) s.status = "Done";
    PT.clientNotice(s.personId, "decided", "Your session " + App.fmtIsoDate(s.date) + ": " + (miss ? (ok ? "trainer miss confirmed · not used" : "the MXM decided for the trainer") : ok ? "marked as attended" : "stays a no-show"));
  };
  PT.disputes = function () { return DUMMY.ptSessions.filter(function (s) { return s.dispute && s.dispute.status === "Open"; }); };
  // Time rules (the real app: a job). Requested not accepted by start = Expired; Booked with no PIN after grace = No-show.
  PT.sweep = function () {
    var now = new Date();
    DUMMY.ptSessions.forEach(function (s) {
      var st = PT.at(s.date, s.time);
      if (s.status === "Requested" && st <= now) s.status = "Expired";
      else if (s.status === "Booked" && !s.pinLocked && now - st > PT.rules(s.policyV).graceMinutes * 60000) s.status = "No-show";   // a PIN-locked session waits for the MXM
    });
  };
  // Trainer's own items for a day: trial days + sessions.
  PT.trainerDay = function (uid, date) {
    var out = [];
    DUMMY.people.forEach(function (p) { (p.trials || []).forEach(function (t) {
      if (t.type !== "PT" || t.trainerUserId !== uid) return;
      PT.trialDays(t).forEach(function (d, i) { if (d.date === date && !(t.endedEarlyAt && !PT.logOf(t, date))) out.push({ k: "trial", time: d.slot || "—", p: p, t: t, dayNo: i + 1, of: PT.trialDays(t).length, log: PT.logOf(t, date) }); });
    }); });
    DUMMY.ptSessions.forEach(function (s) { if (s.trainerUserId === uid && s.date === date) out.push({ k: "session", time: s.time, p: App.byId(DUMMY.people, s.personId), s: s }); });
    return out.sort(function (a, b) { return a.time < b.time ? -1 : 1; });
  };
  App.PT = PT;
  if (DUMMY.ptSessions) PT.sweep();
  App.Assess.noSaleRun();


  // ---------- Hand over work (#137 E): Deactivate = hand over first. Nobody is deactivated while they own leads, clients or open follow-ups. ----------
  var Handover = {};
  var TEMP = { Hot: 0, Warm: 1, Cold: 2 };
  function earliestOpenDue(pid) { var d = null; DUMMY.followUps.forEach(function (f) { if (f.personId === pid && f.status === "Open" && (!d || f.dueDate < d)) d = f.dueDate; }); return d || "9999"; }
  function renewKey(p) { var e = [p.membership && p.membership.end, p.pt && p.pt.end].filter(Boolean).sort()[0]; return e || "9999"; }
  // What this person holds, per branch: leads (hottest first, then next due), clients (renewal soonest first), open follow-ups.
  Handover.work = function (uid) {
    var out = {}, mine = DUMMY.people.filter(function (p) { return p.ownerUserId === uid && p.stage !== "Converted" || (p.kind === "Client" && p.ownerUserId === uid); });
    function br(b) { return out[b] || (out[b] = { branchId: b, leads: [], clients: [], fus: [], otherFus: [] }); }
    mine.forEach(function (p) { br(p.branchId)[p.kind === "Client" ? "clients" : "leads"].push(p); });
    DUMMY.followUps.forEach(function (f) {
      if (f.status !== "Open" || App.fuAssignee(f) !== uid) return;
      var p = App.byId(DUMMY.people, f.personId); if (!p) return;
      if (p.ownerUserId === uid) br(p.branchId).fus.push(f); else br(p.branchId).otherFus.push(f);   // others' leads -> back to that lead's owner
    });
    Object.keys(out).forEach(function (b) {
      var w = out[b];
      w.leads.sort(function (a, c) { return (a.stage === "Lost") - (c.stage === "Lost") || (TEMP[a.temperature] || 9) - (TEMP[c.temperature] || 9) || (earliestOpenDue(a.id) < earliestOpenDue(c.id) ? -1 : 1); });
      w.clients.sort(function (a, c) { return renewKey(a) < renewKey(c) ? -1 : 1; });
    });
    return out;
  };
  Handover.has = function (uid) { var w = Handover.work(uid); return Object.keys(w).some(function (b) { var x = w[b]; return x.leads.length + x.clients.length + x.fus.length + x.otherFus.length > 0; }); };
  // Who can receive in a branch: active SEs (ticked by default) + the branch CM (can be added). "One person" = anyone who can own leads there.
  Handover.candidates = function (uid, branchId) {
    var ok = function (u) { return u.id !== uid && u.active !== false && u.branchIds.indexOf(branchId) > -1; };
    var se = DUMMY.users.filter(function (u) { return ok(u) && u.roleKey === "SALES_EXECUTIVE"; });
    var cm = DUMMY.users.filter(function (u) { return ok(u) && u.roleKey === "CLUB_MANAGER"; });
    return { ses: se, cms: cm, anyone: App.usersWith("leads.own", branchId).filter(ok) };
  };
  // choice per branch: { mode: "one" | "split", to: [userIds in the listed order] }. Round-robin in that order.
  Handover.plan = function (uid, choices) {
    var w = Handover.work(uid), moves = [], fus = [], per = {};
    function row(id) { return per[id] || (per[id] = { userId: id, leads: 0, hot: 0, clients: 0, fus: 0 }); }
    Object.keys(w).forEach(function (b) {
      var c = choices[b] || {}, to = (c.mode === "one" ? (c.to || []).slice(0, 1) : c.to || []).filter(Boolean), x = w[b];
      if (to.length) {
        x.leads.forEach(function (p, i) { var t = to[i % to.length]; moves.push({ p: p, to: t }); row(t).leads++; if (p.temperature === "Hot" && p.stage !== "Lost") row(t).hot++; });
        x.clients.forEach(function (p, i) { var t = to[i % to.length]; moves.push({ p: p, to: t }); row(t).clients++; });
        x.fus.forEach(function (f) { var m = moves.filter(function (y) { return y.p.id === f.personId; })[0]; if (m) { fus.push({ f: f, to: m.to }); row(m.to).fus++; } });
      }
      x.otherFus.forEach(function (f) { var p = App.byId(DUMMY.people, f.personId); fus.push({ f: f, to: p.ownerUserId, back: true }); row(p.ownerUserId).fus++; });
    });
    var missing = Object.keys(w).filter(function (b) { var c = choices[b] || {}; return (w[b].leads.length + w[b].clients.length) && !(c.to || []).filter(Boolean).length; });
    return { moves: moves, fus: fus, per: Object.keys(per).map(function (k) { return per[k]; }), missing: missing };
  };
  Handover.apply = function (uid, plan, reason) {
    var u = App.byId(DUMMY.users, uid), me = App.me(), now = new Date().toISOString(), got = {};
    function bump(id, k) { got[id] = got[id] || { leads: 0, clients: 0, fus: 0 }; got[id][k]++; }
    plan.moves.forEach(function (m) {
      var p = m.p; p.ownerHistory = p.ownerHistory || [];
      p.ownerHistory.push({ from: uid, to: m.to, at: now, by: null, how: "handover" });
      p.ownerUserId = m.to; bump(m.to, p.kind === "Client" ? "clients" : "leads");
      App.addTimeline(p.id, "milestone", "System moved this " + (p.kind === "Client" ? "client" : "lead") + " from " + App.userTag(uid) + " to " + App.userTag(m.to) + " · because " + App.firstName(u) + " was deactivated",
        { by: null, handover: { from: uid, to: m.to, reason: reason } });
      Event.log(p.id, { type: "OwnerChanged", from: uid, to: m.to, reason: "Handover", byUserId: null });
    });
    plan.fus.forEach(function (x) { x.f.assignedToUserId = x.to; if (!x.back) x.f.ownerUserId = x.to; bump(x.to, "fus"); });   // same date
    Object.keys(got).forEach(function (id) {
      var g = got[id], parts = [];
      if (g.leads) parts.push(g.leads + (g.leads === 1 ? " lead" : " leads")); if (g.clients) parts.push(g.clients + (g.clients === 1 ? " client" : " clients")); if (g.fus) parts.push(g.fus + (g.fus === 1 ? " follow-up" : " follow-ups"));
      DUMMY.notifications.unshift({ id: "nh" + Date.now() + id, event: "handover", text: u.name + " was deactivated · " + parts.join(", ").replace(/, ([^,]*)$/, " and $1") + " handed over to you", at: now, unread: true, toUserIds: [id] });
    });
    u.active = false; u.deactivatedAt = now; u.deactivatedByUserId = me ? me.id : null; u.deactivateReason = reason;
    if (App.Perm && App.Perm.audit) App.Perm.audit([{ tab: "Staff", what: "Deactivated " + u.name + " · " + plan.moves.length + " handed over · " + reason, from: "Active", to: "Deactivated" }]);
    App.dataChanged();
    return got;
  };
  App.Handover = Handover;
  // Ownership badges, ONE place for the Leads list, Today and the profile (#97, #98, #100, L23):
  // "Follow-up from <owner>", "Releases tomorrow", "Transferred in", "Unassigned · New / Released".
  App.ownershipBadges = function (p, o) {
    if (!p || p.kind !== "Lead") return "";
    var h = "", me = App.demoUser(), ri = Release.info(p);
    if (me && App.isAssigneeOnly(p, me.id)) h += '<span class="badge badge-info" data-badge="fu-from">Follow-up from ' + App.esc(App.firstName(App.byId(DUMMY.users, p.ownerUserId))) + "</span>";
    if (ri && ri.warn) h += '<span class="badge badge-warning" data-badge="release">' + App.esc(Release.badgeText(ri)) + "</span>";
    if (p.transferredIn) h += '<span class="badge badge-warning" data-badge="transfer">Transferred in</span>';
    if (!p.ownerUserId && p.stage !== "Lost" && !(o && o.noUnassigned)) h += '<span class="badge badge-warning" data-badge="unassigned">Unassigned · ' + App.esc(p.unassignedReason || "New") + "</span>";
    return h;
  };

  // ---------- Date fields: always show "12 Nov 2026", never mm/dd/yyyy (decision #86) ----------
  // Every <input type="date"> is wrapped: the visible text is formatted; the real input (ISO value) sits on top,
  // transparent, so clicking / typing / the native picker still work. Applied automatically to new inputs.
  App.fmtIsoDate = function (v) { return v ? new Date(v + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""; };
  App.enhanceDate = function (inp) {
    if (inp._df || !inp.parentNode) return; inp._df = true;
    var w = document.createElement("span"); w.className = "date-field"; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    var t = document.createElement("span"); t.className = "date-text"; t.setAttribute("aria-hidden", "true"); w.insertBefore(t, inp);
    if (App.icon) { var ic = document.createElement("span"); ic.className = "date-ico"; ic.setAttribute("aria-hidden", "true"); ic.innerHTML = App.icon("calendar", "ico-sm"); w.insertBefore(ic, inp); }
    function sync() { t.textContent = inp.value ? App.fmtIsoDate(inp.value) : (inp.getAttribute("placeholder") || "Pick a date"); t.classList.toggle("is-empty", !inp.value); }
    inp.addEventListener("input", sync); inp.addEventListener("change", sync);
    inp.addEventListener("click", function () { try { if (inp.showPicker) inp.showPicker(); } catch (e) {} });
    inp._syncDate = sync; sync();
  };
  function enhanceDates(root) { if (root.querySelectorAll) $all('input[type="date"]', root).forEach(App.enhanceDate); if (root.matches && root.matches('input[type="date"]')) App.enhanceDate(root); }
  document.addEventListener("DOMContentLoaded", function () {
    enhanceDates(document);
    new MutationObserver(function (list) { list.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) enhanceDates(n); }); }); })
      .observe(document.body, { childList: true, subtree: true });
  });

  // ---------- Global wiring ----------
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-open-drawer],[data-open-modal],[data-close],[data-toast]");
    if (!t) return;
    if (t.dataset.openDrawer) App.openDrawer(t.dataset.openDrawer);
    if (t.dataset.openModal) App.openModal(t.dataset.openModal);
    if (t.hasAttribute("data-close")) App.close(t.closest(".modal, .drawer"));
    if (t.dataset.toast) { e.preventDefault(); App.toast(t.dataset.toast, t.dataset.toastKind == null ? "success" : t.dataset.toastKind); }
  });
  // Esc closes the top layer: shell layers (palette, dropdown, overlay sidebar) first, then modal, then drawer.
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (App.closeShellLayer && App.closeShellLayer()) return;
    App.closeAll();
  });
  document.addEventListener("DOMContentLoaded", function () { App.initTabs(); });

  window.App = App;
  // Data normalisation + the inactivity job (mockup: on page load, before any page renders).
  (DUMMY.followUps || []).forEach(function (f) { if (!f.assignedToUserId) f.assignedToUserId = f.ownerUserId || null; });
  (DUMMY.people || []).forEach(function (p) { if (p.kind === "Lead" && !p.ownerUserId && p.stage !== "Lost" && !p.unassignedReason) p.unassignedReason = "New"; });
  App.releaseResult = Release.run();
  App.rollMemberships();   // #129: a next membership whose start has come becomes current
})();

// ---------- #172 C5: ONE shared tooltip (App.tip) ----------
// Every hint uses it; no browser title tooltips. Any element with data-tip="text" (+ optional data-tip-title, data-tip-list="a|b|c",
// data-tip-link="url" + data-tip-link-text) shows a theme-styled tip on hover, keyboard focus and tap (touch). Esc closes it.
// A plain title="" written anywhere is moved to data-tip as soon as it is drawn, so old code gets the shared tip too.
(function () {
  var A = window.App, tip = null, cur = null, esc = function (v) { return A.esc ? A.esc(v) : String(v); };
  A.tipAttrs = function (o) {   // markup helper: App.tipAttrs({ title, text, list: [], link, linkText })
    o = typeof o === "string" ? { text: o } : (o || {});
    return (o.text ? ' data-tip="' + esc(o.text) + '"' : "") + (o.title ? ' data-tip-title="' + esc(o.title) + '"' : "") +
      (o.list && o.list.length ? ' data-tip-list="' + esc(o.list.join("|")) + '"' : "") + (o.link ? ' data-tip-link="' + esc(o.link) + '" data-tip-link-text="' + esc(o.linkText || "More") + '"' : "");
  };
  function upgrade(root) {
    var list = root.querySelectorAll ? root.querySelectorAll("[title]") : [];
    if (root.hasAttribute && root.hasAttribute("title")) list = [root].concat(Array.prototype.slice.call(list));
    Array.prototype.forEach.call(list, function (el) {
      if (el.ownerSVGElement || el.tagName === "IFRAME" || el.tagName === "svg" || el.hasAttribute("data-keep-title")) return;
      var t = el.getAttribute("title"); el.removeAttribute("title");
      if (t && !el.hasAttribute("data-tip")) el.setAttribute("data-tip", t);
    });
  }
  A.upgradeTips = upgrade;
  function box() {
    if (tip) return tip;
    tip = document.createElement("div"); tip.className = "tip"; tip.id = "appTip"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
    document.body.appendChild(tip); return tip;
  }
  function target(el) {
    var t = el && el.closest && el.closest("[data-tip]"); if (!t) return null;
    if (t.closest(".sidebar") && !t.closest(".sb-collapsed")) return null;   // the expanded sidebar already shows the label
    return t;
  }
  A.tip = {
    show: function (el) {
      var b = box(), d = el.dataset, list = d.tipList ? d.tipList.split("|").filter(Boolean) : [];
      b.innerHTML = (d.tipTitle ? '<div class="tip-title">' + esc(d.tipTitle) + "</div>" : "") + (d.tip ? '<div class="tip-text">' + esc(d.tip) + "</div>" : "") +
        (list.length ? '<ul class="tip-list">' + list.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
        (d.tipLink ? '<a class="tip-link" href="' + esc(d.tipLink) + '">' + esc(d.tipLinkText || "More") + "</a>" : "");
      b.classList.toggle("tip-live", !!d.tipLink); b.hidden = false; cur = el; el.setAttribute("aria-describedby", "appTip");
      var r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, gap = 8, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var x = Math.max(gap, Math.min(vw - w - gap, r.left + r.width / 2 - w / 2)), y = r.top - h - gap;
      var below = y < gap; if (below) y = Math.min(vh - h - gap, r.bottom + gap);
      b.style.left = x + "px"; b.style.top = y + "px"; b.classList.toggle("tip-below", below);
    },
    hide: function () { if (tip) tip.hidden = true; if (cur) cur.removeAttribute("aria-describedby"); cur = null; },
    current: function () { return cur; }
  };
  var touch = false;
  document.addEventListener("pointerdown", function (e) {
    touch = e.pointerType === "touch" || e.pointerType === "pen";
    if (tip && tip.contains(e.target)) return;
    var t = target(e.target);
    if (touch && t) { if (cur === t) A.tip.hide(); else A.tip.show(t); return; }   // tap toggles the tip
    if (!t) A.tip.hide();
  }, true);
  document.addEventListener("mouseover", function (e) {
    if (touch) return; if (tip && tip.contains(e.target)) return;
    var t = target(e.target); if (t && t !== cur) A.tip.show(t); else if (!t && cur && !(tip && tip.classList.contains("tip-live"))) A.tip.hide();
  });
  document.addEventListener("mouseleave", function () { A.tip.hide(); });
  document.addEventListener("focusin", function (e) { var t = target(e.target); if (t) A.tip.show(t); else if (!(tip && tip.contains(e.target))) A.tip.hide(); });
  document.addEventListener("focusout", function (e) { if (cur && e.target === cur && !(tip && tip.contains(e.relatedTarget))) A.tip.hide(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cur) A.tip.hide(); }, true);
  window.addEventListener("scroll", function () { A.tip.hide(); }, true);
  function start() {
    upgrade(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "attributes") { if (m.target.hasAttribute("title")) upgrade(m.target); return; }
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1) upgrade(n); });
        if (cur && !document.body.contains(cur)) A.tip.hide();
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["title"] });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
