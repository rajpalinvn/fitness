/* Trainer web app (#140 I), mobile-first. Login (mock) -> Today · My clients · Availability · My trials.
   The trainer sees ONLY their own items: trial days and PT sessions where trainerUserId = me, PT clients whose PT trainer = me.
   Rules come from App.PT (app.js); modals from App.PTUI (day log, fitness form). Dummy data: shared/data.js only. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon, PT = App.PT;
  var KEY = "mock.trainerId", S = { tab: ((/[?&]tab=(today|clients|avail|trials|assess)\b/.exec(location.search) || [])[1]) || "today", state: "normal", day: App.todayIso() };
  var TABS = [{ k: "today", t: "Today", ic: "today" }, { k: "clients", t: "My clients", ic: "clients" }, { k: "avail", t: "Availability", ic: "calendar" }, { k: "trials", t: "My trials", ic: "note" }, { k: "assess", t: "Assessments", ic: "assessments" }];
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function trainers() { return D.users.filter(function (u) { return u.roleKey === "TRAINER" && u.active !== false; }); }
  function meId() { var q = /[?&]as=(u\d+)/.exec(location.search); return (q && q[1]) || ss(KEY); }
  function me() { return App.byId(D.users, meId()); }
  // In this app the signed-in trainer is the acting user (timeline "by", form rights).
  App.demoUser = function () { return me() || null; };
  function el() { return document.getElementById("mapp"); }
  function unread() { var u = me(); return D.notifications.filter(function (n) { return n.unread && n.toUserIds && n.toUserIds.indexOf(u.id) > -1; }).length; }

  function login() {
    var sh = App.mobileShell({ el: el(), app: "Trainer", title: "Sign in" });
    sh.body.innerHTML = '<div class="mlogin"><h2>Trainer sign in</h2><p class="muted">Mockup: pick your name. The real app signs in with your mobile and a one-time code.</p>' +
      trainers().map(function (u) { return '<button class="btn" data-login="' + u.id + '">' + icon("user") + esc(u.name) + ' <span class="cell-sub">· ' + esc(App.branchName(u.branchIds[0])) + "</span></button>"; }).join("") + "</div>";
    sh.body.onclick = function (e) { var b = e.target.closest("[data-login]"); if (b) { ss(KEY, b.dataset.login); render(); } };
  }
  function render() {
    var u = me(); if (!u) { login(); return; }
    var sh = App.mobileShell({ el: el(), app: "Trainer", title: TABS.filter(function (t) { return t.k === S.tab; })[0].t, user: u.name, tabs: TABS, active: S.tab, bell: unread(), layout: "side",
      onTab: function (k) { S.tab = k; render(); }, onLogout: function () { ss(KEY, null); render(); } });
    var b = sh.body;
    if (S.state === "loading") { b.innerHTML = '<div class="mcard"><div class="skeleton"></div><div class="skeleton"></div></div><div class="mcard"><div class="skeleton"></div></div>'; return; }
    if (S.state === "error") { b.innerHTML = '<div class="mcard state">' + icon("alert") + '<h3>Couldn\'t load</h3><p class="muted">Check your connection.</p><button class="btn btn-primary" data-retry>Retry</button></div>'; return; }
    // #149: tablet / desktop (768 px+) = staff-style page header + filter row + table; phone keeps the cards.
    var wide = App.mappWide("phone"), T = { today: wToday, clients: wClients, trials: wTrials, avail: wAvail, assess: wAssess };   // #168: Availability + Assessments get the desktop layout too
    b.innerHTML = wide && T[S.tab] ? '<div class="mwide" data-wide="' + S.tab + '">' + T[S.tab](u) + "</div>" : { today: today, clients: clients, avail: avail, trials: trials, assess: assess }[S.tab](u);
    b.oninput = function (e) { if (e.target.id === "wSearch") { S.q = e.target.value; var pos = e.target.selectionStart; render(); var i = el().querySelector("#wSearch"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } } };
    Array.prototype.forEach.call(b.querySelectorAll("select[data-enh]"), function (x) { App.enhanceSelect && App.enhanceSelect(x); });
    App.fillIcons && App.fillIcons(b);
    b.onclick = onClick; b.onchange = onChange;
  }

  // ---------- #161 / #162 Release 2: assessments assigned to me (steps 2–4) + intro sessions (onboarding) ----------
  function assess(u) {
    var AS = App.Assessment, OB = App.Onboarding; if (!AS) return "";
    var mine = S.state === "empty" ? [] : D.assessments.filter(function (r) { return r.trainerUserId === u.id && r.status !== "Closed"; });
    var intro = S.state === "empty" ? [] : D.people.filter(function (p) { return p.intro && p.intro.assignedUserId === u.id && !p.intro.doneAt; });
    return '<h2 class="msec">My assessments</h2>' + (mine.length ? mine.map(function (r) { var p = App.byId(D.people, r.personId);
        return '<div class="mcard" data-my-assess="' + r.id + '"><div class="mcard-row"><h3>' + esc(p.name) + "</h3>" + AS.badge(r) + '</div><div class="cell-sub' + (AS.overdue(r) ? " text-danger" : "") + '">' + esc(AS.detail(r)) + "</div>" +
          '<div class="mbtns"><button class="btn btn-primary" data-r2="asWork" data-modal="1" data-id="' + r.id + '">Forms, numbers and notes</button></div><p class="hint">The MXM / CM chooses the outcome and closes it.</p></div>'; }).join("")
        : '<div class="mcard state"><p class="muted">No assessment assigned to you.</p></div>') +
      '<h2 class="msec">Intro sessions (onboarding)</h2>' + (intro.length ? intro.map(function (p) { var it = OB.items(p).filter(function (x) { return x.i.rule === "manual"; })[0];
        return '<div class="mcard" data-pid="' + p.id + '" data-my-intro="' + p.id + '"><div class="mcard-row"><h3>' + esc(p.name) + "</h3>" + (it && it.late ? '<span class="badge badge-danger">Late</span>' : '<span class="badge badge-warning">To do</span>') + '</div><div class="cell-sub">Due ' + esc(it ? App.fmtIsoDate(it.due) : "—") + " · " + esc(App.branchName(p.branchId)) + '</div><div class="mbtns"><button class="btn btn-primary" data-r2="obDone">Mark done</button></div></div>'; }).join("")
        : '<div class="mcard state"><p class="muted">No intro session waiting.</p></div>');
  }
  // ---------- Today: trials + sessions for one day ----------
  function itemCard(x) {
    if (x.k === "trial") {
      var lg = x.log;
      return '<div class="mcard" data-trial-item="' + x.t.id + '"><div class="mcard-row"><strong>' + esc(x.time === "—" ? "Any time" : PT.timeText(x.time)) + " · " + esc(x.p.name) + '</strong><span class="badge badge-info">Trial · Day ' + x.dayNo + " of " + x.of + "</span></div>" +
        '<div class="cell-sub">' + esc(x.t.package) + " · " + esc(App.Assess.list(x.p).filter(function (a) { return a.trial === x.t; }).map(function (a) { return a.label; })[0] || "") + "</div>" +
        (lg ? '<div class="cell-sub">' + (lg.attended ? '<span class="badge badge-success">Attended</span> ' + esc((lg.done || []).join(", ")) : '<span class="badge badge-danger">Not attended</span> ' + esc(lg.reason)) + "</div>" : "") +
        '<div class="mbtns"><button class="btn' + (lg ? "" : " btn-primary") + '" data-log="' + x.t.id + '" data-date="' + S.day + '">' + (lg ? "Edit day log" : "Log this day") + "</button></div></div>";
    }
    var s = x.s, p = x.p, act = "";
    // #145: 5 wrong PINs lock the session; the MXM unlocks it.
    if (s.pinLocked && (s.status === "Booked" || s.status === "Requested")) act = '<div class="callout callout-warn" data-pin-locked>' + App.icon("lock") + "<span>PIN locked after " + (s.pinFails || 0) + " wrong tries. The MXM checks and unlocks it.</span></div>";
    else if (s.status === "Booked") act = '<div class="field"><label for="pin-' + s.id + '">Client PIN</label><div class="mbtns"><input class="input mpin-in" id="pin-' + s.id + '" inputmode="numeric" maxlength="' + PT.rules(s.policyV).pinLength + '" placeholder="••••" data-pin-for="' + s.id + '"><button class="btn btn-primary" data-pin="' + s.id + '">Mark done</button></div><span class="error" data-pin-err="' + s.id + '" hidden>PIN does not match.</span></div>' +
      '<div class="mbtns"><button class="btn btn-ghost" data-tcancel="' + s.id + '">Cancel session</button></div>';
    if (s.status === "Requested") act = s.requestedBy === "client" ? '<div class="mbtns"><button class="btn" data-tdecline="' + s.id + '">Decline</button><button class="btn btn-primary" data-taccept="' + s.id + '">Accept</button></div>' +
        '<p class="hint">Client came before you accepted? Enter the PIN: it accepts and marks done.</p><div class="mbtns"><input class="input mpin-in" inputmode="numeric" maxlength="6" placeholder="PIN" data-pin-for="' + s.id + '"><button class="btn" data-pin="' + s.id + '">PIN · done</button></div><span class="error" data-pin-err="' + s.id + '" hidden>PIN does not match.</span>'
      : '<p class="hint">Waiting for ' + esc(App.firstName(p)) + ' to accept. If they come anyway, enter their PIN.</p><div class="mbtns"><input class="input mpin-in" inputmode="numeric" maxlength="6" placeholder="PIN" data-pin-for="' + s.id + '"><button class="btn" data-pin="' + s.id + '">PIN · done</button></div><span class="error" data-pin-err="' + s.id + '" hidden>PIN does not match.</span>';
    return '<div class="mcard" data-session="' + s.id + '"><div class="mcard-row"><strong>' + esc(PT.timeText(s.time)) + " · " + esc(p.name) + "</strong>" + PT.badge(s) + "</div>" +
      '<div class="cell-sub">PT session' + (p.pt ? " · " + esc(p.pt.package) : "") + (s.requestedBy === "mxm" ? " · booked by MXM" : "") + (s.status === "Done" ? " · session " + esc(PT.doneNo(s)) : "") + "</div>" + act + "</div>";
  }
  function today(u) {
    var items = S.state === "empty" ? [] : PT.trainerDay(u.id, S.day);
    var reqs = S.state === "empty" ? [] : D.ptSessions.filter(function (s) { return s.trainerUserId === u.id && s.status === "Requested" && s.requestedBy === "client" && s.date !== S.day; });
    var d = new Date(S.day + "T00:00");
    return '<div class="mcard-row"><button class="btn btn-ghost" data-day="-1" aria-label="Previous day">' + icon("chevron-left") + '</button><strong data-day-label>' + (S.day === App.todayIso() ? "Today · " : "") + esc(App.fmtIsoDate(S.day)) +
      '</strong><button class="btn btn-ghost" data-day="1" aria-label="Next day">' + icon("chevron-right") + "</button></div>" +
      (PT.onLeave(u.id, S.day) ? '<div class="callout callout-warn">' + icon("alert") + "<span>You are on leave this day.</span></div>" : "") +
      (reqs.length ? '<h2 class="mh2">Asked by clients</h2>' + reqs.map(function (s) { return itemCard({ k: "session", time: s.time, p: App.byId(D.people, s.personId), s: s }).replace('<strong>', "<strong>" + esc(App.fmtIsoDate(s.date)) + " · "); }).join("") : "") +
      (App.mappWide("tablet") && items.length ? wideDay(items) :   // #148: desktop = sessions and trials side by side
      '<h2 class="mh2">' + items.length + (items.length === 1 ? " item" : " items") + " · trials and sessions</h2>" +
      (items.length ? '<div class="mgrid">' + items.map(itemCard).join("") + "</div>" : '<div class="mcard state" data-empty>' + icon("check") + "<p>Nothing booked " + (S.day === App.todayIso() ? "today" : "this day") + ".</p></div>"));
  }
  function wideDay(items) {
    var ses = items.filter(function (x) { return x.k !== "trial"; }), tr = items.filter(function (x) { return x.k === "trial"; });
    function col(k, t, l, none) { return '<section class="mcol" data-col="' + k + '"><h2 class="mh2">' + t + " · " + l.length + "</h2>" + (l.length ? '<div class="mgrid">' + l.map(itemCard).join("") + "</div>" : '<div class="mcard"><p class="muted">' + none + "</p></div>") + "</section>"; }
    return '<div class="mtoday" data-wide-today>' + col("sessions", "PT sessions", ses, "No PT session this day.") + col("trials", "Trials", tr, "No trial this day.") + "</div>";
  }
  // ---------- #149 wide (768 px+): tables like the staff lists ----------
  function head(t, sub, extra) { return '<div class="page-head"><h1>' + esc(t) + '</h1><span class="muted">' + sub + '</span><span class="spacer"></span>' + (extra || "") + "</div>"; }
  function pinCell(s) {
    if (s.pinLocked && (s.status === "Booked" || s.status === "Requested")) return '<span class="badge badge-danger" data-pin-locked>' + icon("lock", "ico-xs") + "PIN locked</span><div class=\"cell-sub\">The MXM unlocks it</div>";
    if (s.status === "Requested") return s.requestedBy === "client" ? '<button class="btn btn-sm btn-primary" data-taccept="' + s.id + '">Accept</button> <button class="btn btn-sm" data-tdecline="' + s.id + '">Decline</button>' : '<span class="cell-sub">Waiting for the client</span>';
    if (s.status !== "Booked") return '<span class="muted">—</span>';
    return '<span class="wpin"><input class="input input-sm mpin-in" id="pin-' + s.id + '" inputmode="numeric" maxlength="' + PT.rules(s.policyV).pinLength + '" placeholder="PIN" aria-label="Client PIN" data-pin-for="' + s.id + '"><button class="btn btn-sm btn-primary" data-pin="' + s.id + '">Mark done</button><button class="btn btn-sm btn-ghost" data-tcancel="' + s.id + '">Cancel</button></span><span class="error" data-pin-err="' + s.id + '" hidden>PIN does not match.</span>';
  }
  function wToday(u) {
    var items = S.state === "empty" ? [] : PT.trainerDay(u.id, S.day), ses = items.filter(function (x) { return x.k !== "trial"; }), tr = items.filter(function (x) { return x.k === "trial"; });
    var reqs = S.state === "empty" ? [] : D.ptSessions.filter(function (s) { return s.trainerUserId === u.id && s.status === "Requested" && s.requestedBy === "client" && s.date !== S.day; });
    var nav = '<span class="wday"><button class="btn btn-sm btn-ghost" data-day="-1" aria-label="Previous day">' + icon("chevron-left") + '</button><strong data-day-label>' + (S.day === App.todayIso() ? "Today · " : "") + esc(App.fmtIsoDate(S.day)) +
      '</strong><button class="btn btn-sm btn-ghost" data-day="1" aria-label="Next day">' + icon("chevron-right") + "</button></span>";
    function sRow(s, withDate) { var p = App.byId(D.people, s.personId);
      return '<tr data-session="' + s.id + '"><td>' + (withDate ? esc(App.fmtIsoDate(s.date)) + " · " : "") + esc(PT.timeText(s.time)) + "</td><td><strong>" + esc(p.name) + "</strong></td><td>" + esc(p.pt ? p.pt.package : "—") + (s.requestedBy === "mxm" ? '<div class="cell-sub">booked by MXM</div>' : "") +
        "</td><td>" + PT.badge(s) + (s.status === "Done" ? '<div class="cell-sub">session ' + esc(PT.doneNo(s)) + "</div>" : "") + "</td><td>" + pinCell(s) + "</td></tr>"; }
    function tRow(x) { var lg = x.log;
      return '<tr data-trial-item="' + x.t.id + '"><td>' + esc(x.time === "—" ? "Any time" : PT.timeText(x.time)) + "</td><td><strong>" + esc(x.p.name) + "</strong></td><td>" + esc(x.t.package) + "</td><td>" + '<span class="badge badge-info">Day ' + x.dayNo + " of " + x.of + "</span>" +
        (lg ? " " + (lg.attended ? '<span class="badge badge-success">Attended</span>' : '<span class="badge badge-danger">Not attended</span>') : "") + '</td><td><button class="btn btn-sm' + (lg ? "" : " btn-primary") + '" data-log="' + x.t.id + '" data-date="' + S.day + '">' + (lg ? "Edit day log" : "Log day") + "</button></td></tr>"; }
    function table(k, title, rows, none) { return '<h2 class="sec-title">' + title + '</h2><div class="table-wrap" data-grid="' + k + '"><table class="table"><thead><tr><th>Time</th><th>Client</th><th>Package</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (rows.length ? rows.join("") : '<tr class="row-empty"><td colspan="5" class="muted">' + none + "</td></tr>") + "</tbody></table></div>"; }
    return head("Today", items.length + (items.length === 1 ? " item" : " items"), "") +
      '<div class="filter-bar">' + nav + "</div>" +
      (PT.onLeave(u.id, S.day) ? '<div class="callout callout-warn">' + icon("alert") + "<span>You are on leave this day.</span></div>" : "") +
      (reqs.length ? table("asked", "Asked by clients", reqs.map(function (s) { return sRow(s, true); }), "") : "") +
      table("sessions", "PT sessions · " + ses.length, ses.map(function (x) { return sRow(x.s); }), "No PT session this day.") +
      table("trials", "Trials · " + tr.length, tr.map(tRow), "No trial this day.");
  }
  function nextOf(p) { return PT.sessionsOf(p.id).filter(function (s) { return (s.status === "Booked" || s.status === "Requested") && s.date >= App.todayIso(); })[0]; }
  function leftOf(p) { return p.pt.sessions - Math.min(App.ptUnlockedOf(p), PT.used(p)); }
  var CF = [["", "All my clients"], ["low", "Low sessions (2 or fewer left)"], ["nonext", "No session booked"], ["ending", "PT ending in 15 days or less"]];
  function wClients(u) {
    var all = myClients(u), q = (S.q || "").toLowerCase(), l = all.filter(function (p) {
      if (q && (p.name + " " + p.mobile).toLowerCase().indexOf(q) < 0) return false;
      if (S.f === "low") return leftOf(p) <= 2;
      if (S.f === "nonext") return !nextOf(p);
      if (S.f === "ending") return App.daysFromToday(p.pt.end) <= 15;
      return true; });
    return head("My clients", "Showing " + l.length + " of " + all.length, "") +
      '<div class="filter-bar"><input class="input grow" type="search" id="wSearch" placeholder="Search name or mobile" value="' + esc(S.q || "") + '" aria-label="Search my clients">' +
      '<select class="input" id="wFilter" data-enh aria-label="Filter">' + CF.map(function (o) { return '<option value="' + o[0] + '"' + ((S.f || "") === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></div>" +
      '<div class="table-wrap" data-grid="clients"><table class="table"><thead><tr><th>Client</th><th>PT package</th><th>Sessions used / left</th><th>Next session</th><th>PT ends</th><th>Action</th></tr></thead><tbody>' +
      (l.length ? l.map(function (p) { var n = nextOf(p), used = Math.min(App.ptUnlockedOf(p), PT.used(p)), left = leftOf(p);
        return '<tr data-client="' + p.id + '"><td><strong>' + esc(p.name) + '</strong><div class="cell-sub">' + esc(p.cc + " " + p.mobile) + "</div></td><td>" + esc(p.pt.package) + "</td>" +
          '<td><div class="wbar"><span class="wbar-fill" style="width:' + Math.round(used / p.pt.sessions * 100) + '%"></span></div><span class="cell-sub">' + used + " used · " + left + " left" + (left <= 2 ? ' · <span class="badge badge-warning">Low</span>' : "") + "</span></td>" +
          "<td>" + (n ? esc(App.fmtIsoDate(n.date)) + " " + esc(PT.timeText(n.time)) + '<div class="cell-sub">' + esc(n.status) + "</div>" : '<span class="muted">Not set yet</span>') + "</td><td>" + esc(App.fmtDate(p.pt.end)) + "</td>" +
          '<td><button class="btn btn-sm btn-primary" data-ask="' + p.id + '">' + icon("plus") + "Ask a session</button></td></tr>"; }).join("")
        : '<tr class="row-empty"><td colspan="6" class="muted">' + (all.length ? "No client matches these filters." : "No PT clients yet.") + "</td></tr>") + "</tbody></table></div>";
  }
  function trialList(u) {
    var l = [];
    if (S.state !== "empty") D.people.forEach(function (p) { (p.trials || []).forEach(function (t) { if (t.type === "PT" && t.trainerUserId === u.id) l.push({ p: p, t: t, a: App.Assess.list(p).filter(function (a) { return a.trial === t; })[0] }); }); });
    return l.filter(function (x) { return !App.Trial.isEnded(x.t) || -App.daysFromToday(x.t.to) <= 7; }).sort(function (a, b) { return a.t.from < b.t.from ? 1 : -1; });
  }
  function wTrials(u) {
    var l = trialList(u);
    return head("My trials", l.length + (l.length === 1 ? " trial" : " trials"), "") + '<p class="muted">Log each day, then fill the fitness form.</p>' +
      '<div class="table-wrap" data-grid="trials"><table class="table"><thead><tr><th>Client</th><th>Trial</th><th>Days logged</th><th>Next day</th><th>PT trial</th><th>Actions</th></tr></thead><tbody>' +
      (l.length ? l.map(function (x) {
        var days = PT.trialDays(x.t), logged = days.filter(function (d) { return PT.logOf(x.t, d.date); }).length, form = x.a && PT.formOf(x.p, x.a.n),
          due = days.filter(function (d) { return d.date <= App.todayIso() && !PT.logOf(x.t, d.date); })[0], nx = days.filter(function (d) { return d.date >= App.todayIso(); })[0];
        return '<tr data-my-trial="' + x.t.id + '"><td><strong>' + esc(x.p.name) + "</strong></td><td>" + esc(x.t.package) + '<div class="cell-sub">' + esc(x.a ? x.a.label : "") + "</div></td><td>" + logged + " of " + days.length +
          "</td><td>" + (nx ? esc(App.fmtIsoDate(nx.date)) + (nx.slot ? " " + esc(PT.timeText(nx.slot)) : "") : '<span class="muted">—</span>') + "</td><td>" + (x.a ? App.Assess.badge(x.a.status, x.a) : "—") + "</td><td>" +
          (due ? '<button class="btn btn-sm btn-primary" data-log="' + x.t.id + '" data-date="' + due.date + '">Log day</button> ' : "") +
          (x.a && x.a.status !== "TrialBooked" && PT.trialAttended(x.t) ? '<button class="btn btn-sm" data-form="' + x.p.id + '" data-n="' + x.a.n + '">' + (form ? "Fitness form" : "Fill fitness form") + "</button>" : due ? "" : '<span class="muted">—</span>') + "</td></tr>";
      }).join("") : '<tr class="row-empty"><td colspan="6" class="muted">No PT trials right now.</td></tr>') + "</tbody></table></div>";
  }
  // ---------- My clients ----------
  function myClients(u) { return S.state === "empty" ? [] : D.people.filter(function (p) { return p.pt && p.pt.trainerUserId === u.id && App.packageStatus(p.pt) && App.packageStatus(p.pt).key !== "expired"; }); }
  function bar(p) {
    var t = p.pt, un = App.ptUnlockedOf(p), use = App.ptUsable(p), used = Math.min(un, PT.used(p)), lock = t.sessions - un, hold = Math.max(0, un - used - use);
    function seg(n, c) { return n > 0 ? '<span class="sbar-seg ' + c + '" style="flex:' + n + '"></span>' : ""; }
    return '<div class="sbar" data-pt-bar><div class="sbar-track">' + seg(used, "used") + seg(use, "usable") + seg(hold, "hold") + seg(lock, "locked") + '</div><div class="sbar-text"><strong>' + un + " of " + t.sessions + " unlocked</strong>" +
      '<span class="sbar-key"><i class="sbar-dot used"></i>Used ' + used + '</span><span class="sbar-key"><i class="sbar-dot usable"></i>Usable now ' + use + '</span><span class="sbar-key"><i class="sbar-dot locked"></i>Locked ' + lock + "</span></div></div>";
  }
  function clients(u) {
    var l = myClients(u);
    return '<p class="muted">PT clients you train. Ask a session from your free slots; the client accepts.</p>' + (l.length ? '<div class="mgrid" data-client-grid>' + l.map(function (p) {
      var next = PT.sessionsOf(p.id).filter(function (s) { return (s.status === "Booked" || s.status === "Requested") && s.date >= App.todayIso(); })[0];
      return '<div class="mcard" data-client="' + p.id + '"><div class="mcard-row"><h3>' + esc(p.name) + '</h3><span class="cell-sub">' + esc(p.pt.package) + "</span></div>" + bar(p) +
        '<div class="cell-sub">' + (next ? "Next: " + esc(App.fmtIsoDate(next.date)) + " " + esc(PT.timeText(next.time)) + " · " + esc(next.status) : "No session booked") + " · PT ends " + esc(App.fmtDate(p.pt.end)) + "</div>" +
        '<div class="mbtns"><button class="btn btn-primary" data-ask="' + p.id + '">' + icon("plus") + "Ask a session</button></div></div>";
    }).join("") + "</div>" : '<div class="mcard state" data-empty>' + icon("user") + "<p>No PT clients yet.</p></div>");
  }
  function ask(pid) {
    var p = App.byId(D.people, pid), u = me(), S2 = { date: App.todayIso(), time: "" }, m = App.makeModal("tAskModal");
    m.title.textContent = "Ask a session · " + p.name;
    function draw(er) {
      var free = PT.freeSlots(u.id, S2.date);
      m.body.innerHTML = '<div class="field"><label for="taDate">Day</label><input class="input" type="date" id="taDate" min="' + App.todayIso() + '" value="' + S2.date + '"></div>' +
        '<div class="field"><label>Your free slot <span class="req">*</span></label>' + (!PT.hasSlots(u.id) ? '<p class="hint">No slots set. Set your availability first.</p>' : free.length ? '<div class="chips">' + free.map(function (t) { return '<button type="button" class="chip' + (t === S2.time ? " selected" : "") + '" data-t="' + t + '">' + PT.timeText(t) + "</button>"; }).join("") + "</div>" : '<p class="hint">No free slot that day.</p>') +
        (er ? '<span class="error">' + er + "</span>" : "") + '</div><p class="hint">' + esc(App.firstName(p)) + " gets a popup to accept. Not accepted by the start = Expired (nothing used).</p>";
    }
    m.body.onclick = function (e) { var c = e.target.closest("[data-t]"); if (c) { S2.time = c.dataset.t; draw(); } };
    m.body.onchange = function (e) { if (e.target.id === "taDate") { S2.date = e.target.value; S2.time = ""; draw(); } };
    draw();
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Send request</button>';
    m.foot.querySelector("[data-save]").onclick = function () { if (!S2.time) { draw("Choose a free slot."); return; } PT.request(p.id, u.id, S2.date, S2.time, "trainer"); App.close(m.el); App.toast("Request sent to " + App.firstName(p), "success"); render(); };
    App.openModal("tAskModal");
  }
  // ---------- Availability ----------
  var ALL_SLOTS = ["06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
  function wAvail(u) { return head("Availability", "your week and leave days") + avail(u); }
  // #168 desktop: assigned assessments + intro sessions as tables (phone keeps the cards).
  function wAssess(u) {
    var AS = App.Assessment, OB = App.Onboarding; if (!AS) return "";
    var mine = S.state === "empty" ? [] : D.assessments.filter(function (r) { return r.trainerUserId === u.id && r.status !== "Closed"; });
    var intro = S.state === "empty" ? [] : D.people.filter(function (p) { return p.intro && p.intro.assignedUserId === u.id && !p.intro.doneAt; });
    return head("Assessments", mine.length + (mine.length === 1 ? " assessment" : " assessments") + " · " + intro.length + " intro " + (intro.length === 1 ? "session" : "sessions")) +
      '<p class="muted">You fill the forms, numbers and notes; the MXM / CM chooses the outcome and closes it.</p>' +
      '<h2 class="msec">My assessments</h2><div class="table-wrap" data-grid="assess"><table class="table"><thead><tr><th>Client</th><th>Stage</th><th>Detail</th><th>Action</th></tr></thead><tbody>' +
      (mine.length ? mine.map(function (r) { var p = App.byId(D.people, r.personId); return '<tr data-my-assess="' + r.id + '"><td><strong>' + esc(p.name) + "</strong></td><td>" + AS.badge(r) + '</td><td class="' + (AS.overdue(r) ? "text-danger" : "") + '">' + esc(AS.detail(r)) + '</td><td><button class="btn btn-sm btn-primary" data-r2="asWork" data-modal="1" data-id="' + r.id + '">Forms, numbers and notes</button></td></tr>'; }).join("")
        : '<tr><td colspan="4"><div class="state"><p class="muted">No assessment assigned to you.</p></div></td></tr>') + "</tbody></table></div>" +
      '<h2 class="msec">Intro sessions (onboarding)</h2><div class="table-wrap" data-grid="intro"><table class="table"><thead><tr><th>Client</th><th>Due</th><th>Branch</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
      (intro.length ? intro.map(function (p) { var it = OB.items(p).filter(function (x) { return x.i.rule === "manual"; })[0];
        return '<tr data-pid="' + p.id + '" data-my-intro="' + p.id + '"><td><strong>' + esc(p.name) + "</strong></td><td>" + esc(it ? App.fmtIsoDate(it.due) : "—") + "</td><td>" + esc(App.branchName(p.branchId)) + "</td><td>" + (it && it.late ? '<span class="badge badge-danger">Late</span>' : '<span class="badge badge-warning">To do</span>') + '</td><td><button class="btn btn-sm btn-primary" data-r2="obDone">Mark done</button></td></tr>'; }).join("")
        : '<tr><td colspan="5"><div class="state"><p class="muted">No intro session waiting.</p></div></td></tr>') + "</tbody></table></div>";
  }
  function avail(u) {
    var a = PT.avail(u.id), len = App.setting("ptSlotMinutes") || 60;
    return '<p class="muted">Tap a time to switch it on or off. Slot length ' + len + ' minutes (setting). Booked slots are blocked for others.</p>' +
      (!PT.hasSlots(u.id) ? '<div class="callout callout-warn" data-no-slots>' + icon("alert") + "<span>No slots set. Nobody can book a trial or a session with you yet.</span></div>" : "") +
      '<div class="mweek" data-week>' + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (d) {
        var on = a.week[d] || [];
        return '<div class="mcard"><div class="mcard-row"><strong>' + d + '</strong><span class="cell-sub">' + (on.length ? on.length + (on.length === 1 ? " slot" : " slots") : "Off") + "</span></div>" +
          '<div class="chips">' + ALL_SLOTS.map(function (t) { var x = on.indexOf(t) > -1; return '<button type="button" class="chip' + (x ? " selected" : "") + '" aria-pressed="' + x + '" data-slot-day="' + d + '" data-slot="' + t + '">' + PT.timeText(t) + "</button>"; }).join("") + "</div></div>";
      }).join("") + "</div>" +
      '<h2 class="mh2">Leave</h2><div class="mcard" data-leave>' + (a.leave.length ? '<ul class="plain-list">' + a.leave.slice().sort().map(function (d) {
        var hit = D.ptSessions.filter(function (s) { return s.trainerUserId === u.id && s.date === d && (s.status === "Booked" || s.status === "Requested"); }).length;
        return "<li>" + esc(App.fmtIsoDate(d)) + (hit ? ' <span class="badge badge-warning">' + hit + " booked · tell the MXM</span>" : "") + ' <button class="link-btn" data-unleave="' + d + '">Remove</button></li>'; }).join("") + "</ul>" : '<p class="muted">No leave set.</p>') +
      '<div class="mbtns"><input class="input" type="date" id="leaveDate" min="' + App.todayIso() + '" aria-label="Leave date"><button class="btn" data-addleave>Add leave day</button></div></div>';
  }
  // ---------- My trials ----------
  function trials(u) {
    var l = S.state === "empty" ? [] : [];
    if (S.state !== "empty") D.people.forEach(function (p) { (p.trials || []).forEach(function (t) { if (t.type === "PT" && t.trainerUserId === u.id) l.push({ p: p, t: t, a: App.Assess.list(p).filter(function (a) { return a.trial === t; })[0] }); }); });
    l = l.filter(function (x) { return !App.Trial.isEnded(x.t) || -App.daysFromToday(x.t.to) <= 7; }).sort(function (a, b) { return a.t.from < b.t.from ? 1 : -1; });
    return '<p class="muted">Your PT trials: log each day, then fill the fitness form.</p>' + (l.length ? '<div class="mgrid">' + l.map(function (x) {
      var form = x.a && PT.formOf(x.p, x.a.n), days = PT.trialDays(x.t);
      return '<div class="mcard" data-my-trial="' + x.t.id + '"><div class="mcard-row"><h3>' + esc(x.p.name) + "</h3>" + (x.a ? App.Assess.badge(x.a.status, x.a) : "") + "</div>" +
        '<div class="cell-sub">' + esc(x.a ? x.a.label : "") + " · " + esc(x.t.package) + "</div>" +
        '<ul class="plain-list">' + days.map(function (d, i) { var lg = PT.logOf(x.t, d.date), fut = d.date > App.todayIso();
          return "<li>Day " + (i + 1) + " · " + esc(App.fmtIsoDate(d.date)) + (d.slot ? " · " + esc(PT.timeText(d.slot)) : "") + " · " + (lg ? (lg.attended ? '<span class="badge badge-success">Attended</span>' : '<span class="badge badge-danger">' + esc(lg.reason) + "</span>") : fut ? '<span class="muted">Coming</span>' : '<span class="badge badge-warning">Not logged</span>') +
            (!fut ? ' <button class="link-btn" data-log="' + x.t.id + '" data-date="' + d.date + '">' + (lg ? "Edit" : "Log") + "</button>" : "") + "</li>"; }).join("") + "</ul>" +
        (x.a && x.a.status !== "TrialBooked" && PT.trialAttended(x.t) ? '<div class="mbtns"><button class="btn' + (form ? "" : " btn-primary") + '" data-form="' + x.p.id + '" data-n="' + x.a.n + '">' + icon("note") + (form ? "Fitness form" : "Fill fitness form") + "</button></div>" : "") + "</div>";
    }).join("") + "</div>" : '<div class="mcard state" data-empty>' + icon("note") + "<p>No PT trials right now.</p></div>");
  }

  function onClick(e) {
    var t = e.target.closest("button"); if (!t) return;
    var d = t.dataset, s = d.pin || d.taccept || d.tdecline || d.tcancel ? App.byId(D.ptSessions, d.pin || d.taccept || d.tdecline || d.tcancel) : null;
    if (d.retry != null) { S.state = "normal"; render(); }
    if (d.day) { S.day = PT.addDays(S.day, Number(d.day)); render(); }
    if (d.log) App.PTUI.dayLog(d.log, d.date);
    if (d.form) App.PTUI.form(d.form, Number(d.n));
    if (d.ask) ask(d.ask);
    if (d.taccept) { PT.accept(s, "trainer"); App.toast("Accepted · " + App.byId(D.people, s.personId).name + " is told", "success"); render(); }
    if (d.tdecline) { PT.decline(s, "trainer"); PT.clientNotice(s.personId, "declined", App.firstName(me()) + " can't take " + App.fmtIsoDate(s.date) + " " + PT.timeText(s.time) + ". Pick another slot."); App.toast("Declined", ""); render(); }
    if (d.tcancel) { var st = PT.cancel(s, "trainer"); PT.clientNotice(s.personId, "cancelled", App.firstName(me()) + " cancelled " + App.fmtIsoDate(s.date) + " " + PT.timeText(s.time)); App.toast(st === "Trainer miss" ? "Cancelled late · Trainer miss (not paid, MXM told)" : "Cancelled · free", st === "Trainer miss" ? "error" : ""); render(); }
    if (d.pin) {
      var inp = el().querySelector('[data-pin-for="' + s.id + '"]'), ok = PT.enterPin(s, inp.value.trim());
      if (!ok) {
        if (s.pinLocked) { App.toast("PIN locked · the MXM is told", "error"); render(); return; }
        var er = el().querySelector('[data-pin-err="' + s.id + '"]'); er.textContent = "PIN does not match · " + PT.pinTriesLeft(s) + (PT.pinTriesLeft(s) === 1 ? " try" : " tries") + " left"; er.hidden = false; inp.classList.add("invalid"); return;
      }
      App.toast("Done · session " + PT.doneNo(s), "success"); render();
    }
    if (d.slotDay) { var w = PT.avail(me().id).week[d.slotDay], i = w.indexOf(d.slot);
      if (i > -1) { if (D.ptSessions.some(function (x) { return x.trainerUserId === me().id && x.time === d.slot && (x.status === "Booked" || x.status === "Requested") && PT.DAYS[new Date(x.date + "T00:00").getDay()] === d.slotDay; })) App.toast("Booked sessions keep their time. New bookings won't use this slot.", ""); w.splice(i, 1); }
      else { w.push(d.slot); w.sort(); } render(); }
    if (d.unleave) { var a = PT.avail(me().id); a.leave.splice(a.leave.indexOf(d.unleave), 1); render(); }
    if (d.addleave != null) { var v = el().querySelector("#leaveDate").value; if (!v) { App.toast("Pick a date first.", "error"); return; } var a2 = PT.avail(me().id); if (a2.leave.indexOf(v) < 0) a2.leave.push(v); App.toast("Leave added · " + App.fmtIsoDate(v), "success"); render(); }
  }
  function onChange(e) { if (e.target.id === "wFilter") { S.f = e.target.value; render(); } }
  document.addEventListener("mock:data", function () { if (me()) render(); });
  // #148: re-render when crossing the 1024 px step.
  var lastWide = App.mappWide("phone");
  window.addEventListener("resize", function () { var w = App.mappWide("phone"); if (w !== lastWide) { lastWide = w; if (me()) render(); } });
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) { var s = e.target.closest("[data-state]"); if (!s) return; S.state = s.dataset.state; render(); if (S.state === "loading") setTimeout(function () { S.state = "normal"; render(); }, 700); });
    var tq = /[?&]tab=(\w+)/.exec(location.search); if (tq) S.tab = tq[1];
    render();
  });
  App.TrainerApp = { state: S, render: render, me: me };
})();
