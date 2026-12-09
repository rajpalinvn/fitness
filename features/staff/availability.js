/* Staff › Trainer availability (#157). List of trainers (weekly slots, leave, booked this week) → one trainer: week view,
   leave days, profile facts. View only here: the trainer sets slots and leave in the trainer app.
   Filters follow the role's scope: CEO / RM = branch picker (their branches) + trainer; CM / MXM = their branch as text + trainer.
   Trainer = trainer app only (no filters). SE and others = no access (sidebar item hidden). */
(function () {
  var D = window.DUMMY, esc = App.esc, PT = App.PT, DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var ALL_SLOTS = ["06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
  var S = { trainer: "", open: null, mode: "normal" };
  var $ = function (id) { return document.getElementById(id); };
  function scope() { return App.can("staff.availability"); }
  function branches() { return App.scopeBranches("staff.availability"); }
  function picker() { return scope() === "All" || branches().length > 1; }   // CEO / RM (several branches) get a picker; CM / MXM see their branch as text
  function branchNow() { var b = App.state.branchId, l = branches(); return b !== "all" && l.indexOf(b) > -1 ? b : (l.length === 1 ? l[0] : "all"); }
  function trainers() {
    var bs = branches(), b = branchNow();
    return D.users.filter(function (u) { return u.roleKey === "TRAINER" && u.active !== false && u.branchIds.some(function (x) { return bs.indexOf(x) > -1 && (b === "all" || x === b); }); });
  }
  function weekBooked(uid) { var t = App.todayIso(), e = PT.addDays(t, 6); return D.ptSessions.filter(function (s) { return s.trainerUserId === uid && s.date >= t && s.date <= e && (s.status === "Booked" || s.status === "Requested"); }).length; }
  function leaveNext(uid) { return PT.avail(uid).leave.filter(function (d) { return d >= App.todayIso(); }).sort(); }
  function slots(uid) { var w = PT.avail(uid).week; return DAYS.reduce(function (n, d) { return n + (w[d] || []).length; }, 0); }
  function head() {
    var root = "../../", u = S.open && App.byId(D.users, S.open), parts = [["Staff", root + "features/staff/availability.html"], ["Trainer availability", root + "features/staff/availability.html"]];
    if (u) parts.push([u.name, "#" + u.id]);
    $("head").innerHTML = '<div class="ph-left">' + App.crumbsHtml(parts) + '<h1 class="page-title" data-page-title>' + esc(u ? u.name : "Trainer availability") + "</h1></div>" +
      '<div class="stack"><span class="muted cell-sub">View only · trainers set slots and leave in the trainer app</span></div>';
  }
  function filters() {
    if (S.open) { $("filters").innerHTML = ""; return; }
    var bs = branches(), tl = trainers();
    $("filters").innerHTML = (picker()
      ? '<select class="input" id="avBranch" aria-label="Branch"><option value="all">' + (scope() === "All" ? "All branches" : "All my branches") + "</option>" + bs.map(function (b) { return '<option value="' + b + '"' + (branchNow() === b ? " selected" : "") + ">" + esc(App.branchName(b)) + "</option>"; }).join("") + "</select>"
      : '<span class="filter-fixed" data-branch-fixed>' + App.icon("building", "ico-sm") + "Branch: <strong>" + esc(App.branchName(bs[0])) + "</strong></span>") +
      '<select class="input" id="avTrainer" aria-label="Trainer"><option value="">All trainers</option>' + tl.map(function (u) { return '<option value="' + u.id + '"' + (S.trainer === u.id ? " selected" : "") + ">" + esc(u.name) + "</option>"; }).join("") + "</select>";
  }
  function list() {
    var l = trainers().filter(function (u) { return !S.trainer || u.id === S.trainer; });
    if (S.mode === "empty") l = [];
    return '<div class="table-wrap"><table class="table" data-av-list><thead><tr><th>Trainer</th><th>Branch</th><th>Weekly slots</th><th>Next leave</th><th>Booked next 7 days</th><th>Action</th></tr></thead><tbody>' +
      (l.length ? l.map(function (u) { var lv = leaveNext(u.id), n = slots(u.id);
        return '<tr data-trainer="' + u.id + '"><td><strong>' + esc(u.name) + '</strong><div class="cell-sub">' + esc((App.byId(D.trainerTypes, u.trainerTypeId) || {}).name || "Trainer") + "</div></td><td>" + esc(App.userBranches ? App.userBranches(u) : App.branchName(u.branchIds[0])) + "</td>" +
          "<td>" + (n ? n + " a week" : '<span class="badge badge-warning">No slots set</span>') + "</td><td>" + (lv.length ? esc(App.fmtIsoDate(lv[0])) + (lv.length > 1 ? ' <span class="cell-sub">+' + (lv.length - 1) + " more</span>" : "") : '<span class="muted">None</span>') + "</td>" +
          "<td>" + weekBooked(u.id) + '</td><td><button class="btn btn-sm" data-open="' + u.id + '">View week</button></td></tr>'; }).join("")
        : '<tr><td colspan="6"><div class="state"><h3>No trainers here</h3><p class="muted">Pick another branch or trainer.</p></div></td></tr>') + "</tbody></table></div>";
  }
  function one(uid) {
    var u = App.byId(D.users, uid), a = PT.avail(uid), tt = App.byId(D.trainerTypes, u.trainerTypeId) || {};
    return '<dl class="kv kv-wide" data-trainer-facts><dt>Branch</dt><dd>' + esc(App.branchName(u.branchIds[0])) + "</dd><dt>Trainer type</dt><dd>" + esc(tt.name || "Not set yet") + "</dd><dt>Slot length</dt><dd>" + (App.setting("ptSlotMinutes") || 60) + " minutes</dd><dt>Booked next 7 days</dt><dd>" + weekBooked(uid) + "</dd></dl>" +
      '<h2 class="sec-title mt-3">Week</h2><div class="av-week" data-week>' + DAYS.map(function (d) { var on = a.week[d] || [];
        return '<div class="card av-day"><strong>' + d + '</strong><span class="cell-sub">' + (on.length ? on.length + (on.length === 1 ? " slot" : " slots") : "Off") + "</span>" +
          ALL_SLOTS.map(function (t) { var x = on.indexOf(t) > -1; return '<span class="av-slot' + (x ? " on" : "") + '">' + PT.timeText(t) + (x ? "" : ' <span class="sr-only">off</span>') + "</span>"; }).join("") + "</div>"; }).join("") + "</div>" +
      '<h2 class="sec-title mt-3">Leave</h2><div class="card" data-leave>' + (a.leave.length ? '<ul class="plain-list">' + a.leave.slice().sort().map(function (d) { return "<li>" + esc(App.fmtIsoDate(d)) + (d < App.todayIso() ? ' <span class="cell-sub">past</span>' : "") + "</li>"; }).join("") + "</ul>" : '<p class="muted">No leave set.</p>') + "</div>";
  }
  function render() {
    var sc = scope();
    if (!sc || sc === "None") { $("head").innerHTML = '<div class="ph-left">' + App.crumbsHtml([["Staff", "availability.html"], ["Trainer availability", "availability.html"]]) + '<h1 class="page-title">Trainer availability</h1></div>'; $("filters").innerHTML = ""; $("panel").innerHTML = '<div class="state" data-noaccess><h3>Trainer availability isn\'t part of your role</h3><p class="muted">Access comes from Settings › Roles &amp; permissions (row "View trainer availability"). Trainers see their own in the trainer app.</p></div>'; return; }
    if (S.open && trainers().map(function (u) { return u.id; }).indexOf(S.open) < 0) S.open = null;
    head(); filters();
    if (S.mode === "loading") { $("panel").innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>'; return; }
    if (S.mode === "error") { $("panel").innerHTML = '<div class="banner banner-danger"><strong>Couldn\'t load trainer availability.</strong> <button class="btn btn-sm" data-retry>Retry</button></div>'; return; }
    $("panel").innerHTML = S.open ? one(S.open) : list();
    Array.prototype.forEach.call(document.querySelectorAll("#filters select"), function (x) { App.enhanceSelect(x); });
  }
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-open]"); if (o) { S.open = o.dataset.open; location.hash = S.open; render(); return; }
    var r = e.target.closest("[data-trainer]"); if (r && !e.target.closest("button")) { S.open = r.dataset.trainer; location.hash = S.open; render(); return; }
    var c = e.target.closest("[data-crumbs] a"); if (c && !/#u\d+$/.test(c.getAttribute("href"))) { e.preventDefault(); S.open = null; history.replaceState(null, "", location.pathname + location.search); render(); return; }
    if (e.target.closest("[data-retry]")) { S.mode = "normal"; render(); }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id === "avBranch") { App.setBranch(e.target.value); S.trainer = ""; }   // same state as the top-bar switcher
    if (e.target.id === "avTrainer") { S.trainer = e.target.value; render(); }
  });
  window.addEventListener("hashchange", function () { S.open = /^#u\d+$/.test(location.hash) ? location.hash.slice(1) : null; render(); });
  document.addEventListener("mock:context", render);
  document.addEventListener("mock:data", render);
  document.addEventListener("DOMContentLoaded", function () {
    var b = $("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) { var x = e.target.closest("[data-state]"); if (x) { S.mode = x.dataset.state; render(); } });
    if (/^#u\d+$/.test(location.hash)) S.open = location.hash.slice(1);
    render();
  });
  App.Availability = { state: S, render: render };
})();
