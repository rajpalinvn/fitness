/* Client web app (#140 J), mobile-first. Login (mock mobile + code) -> Home (popup requests, next session + PIN) · Book · My sessions.
   Popup: "Sanjay asks: PT session Wed 6:00 · Accept / Decline". Book from the trainer's free slots (trainer accepts).
   The session PIN shows here; the trainer types it at the session. "I was there" (after a no-show, within the dispute hours)
   and "Trainer didn't come" go to the MXM. Rules: App.PT (app.js). Dummy data: shared/data.js only. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon, PT = App.PT;
  var KEY = "mock.clientId", S = { tab: "home", state: "normal", bookDate: App.todayIso(), bookTime: "" };
  var TABS = [{ k: "home", t: "Home", ic: "today" }, { k: "book", t: "Book", ic: "plus" }, { k: "sessions", t: "My sessions", ic: "calendar" }];
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function meId() { var q = /[?&]as=(p\d+)/.exec(location.search); return (q && q[1]) || ss(KEY); }
  function me() { return App.byId(D.people, meId()); }
  function el() { return document.getElementById("mapp"); }
  // #154: PT clients, plus anyone with a PT trial still running or coming (they need the trial day PIN).
  function ptTrials(p) { return (p.trials || []).filter(function (t) { return t.type === "PT" && !App.Trial.isEnded(t); }); }
  function ptClients() { return D.people.filter(function (p) { return (p.kind === "Client" && p.pt && App.packageStatus(p.pt) && App.packageStatus(p.pt).key !== "expired") || ptTrials(p).length; }); }
  // Trial days still to come (today or later, not logged): each shows its own PIN (#154).
  function trialDayCards(p) {
    var out = [];
    ptTrials(p).forEach(function (t) { var ds = PT.trialDays(t); ds.forEach(function (d, i) { if (d.date >= App.todayIso() && !PT.logOf(t, d.date)) out.push({ t: t, d: d, n: i + 1, of: ds.length }); }); });
    return out.slice(0, 3).map(function (x) {
      return '<div class="mcard" data-trial-pin="' + x.t.id + "|" + x.d.date + '"><div class="mcard-row"><strong>PT trial · Day ' + x.n + " of " + x.of + '</strong><span class="badge badge-info">' + esc(x.d.date === App.todayIso() ? "Today" : App.fmtIsoDate(x.d.date)) + "</span></div>" +
        "<div>" + esc(App.fmtIsoDate(x.d.date)) + (x.d.slot ? " · " + esc(PT.timeText(x.d.slot)) : "") + " · " + esc(App.userName(x.t.trainerUserId)) + "</div>" +
        '<div class="cell-sub">Show this PIN to your trainer. It confirms you came for this trial day.</div><div class="mpin" data-pin>' + esc(PT.dayPin(x.t, x.d.date).pin) + "</div></div>"; }).join("");
  }
  function trainer(p) { return App.byId(D.users, p.pt.trainerUserId); }
  function when(s) { return App.fmtIsoDate(s.date) + " · " + PT.timeText(s.time); }
  function notices(p) { return D.clientNotices.filter(function (n) { return n.personId === p.id; }); }

  function login() {
    var sh = App.mobileShell({ el: el(), app: "Member", title: "Sign in" });
    sh.body.innerHTML = '<div class="mlogin"><h2>Sign in</h2><div class="field"><label for="clMob">Mobile number</label><div class="mbtns"><span class="input" style="flex:0 0 auto">+91</span><input class="input" id="clMob" inputmode="tel" placeholder="90000 01257"></div></div>' +
      '<div class="field"><label for="clOtp">Code from SMS</label><input class="input" id="clOtp" inputmode="numeric" maxlength="4" placeholder="1234"><span class="hint">Mockup: any registered PT client mobile, code 1234.</span></div>' +
      '<span class="error" id="clErr" hidden></span><button class="btn btn-primary" data-signin>Sign in</button>' +
      '<p class="cell-sub">Demo clients: ' + ptClients().map(function (p) { return '<button class="link-btn" data-demo="' + p.id + '">' + esc(p.name) + "</button>"; }).join(" · ") + "</p></div>";
    sh.body.onclick = function (e) {
      var d = e.target.closest("[data-demo]"); if (d) { ss(KEY, d.dataset.demo); render(); return; }
      if (!e.target.closest("[data-signin]")) return;
      var mob = App.mobileDigits(el().querySelector("#clMob").value), otp = el().querySelector("#clOtp").value.trim(), er = el().querySelector("#clErr");
      var p = ptClients().filter(function (x) { return App.mobileDigits(x.mobile) === mob; })[0];
      er.hidden = false; er.textContent = !p ? "No PT client with this mobile." : otp !== "1234" ? "Wrong code." : "";
      if (p && otp === "1234") { ss(KEY, p.id); render(); }
    };
  }
  function render() {
    var p = me(); if (!p) { login(); return; }
    var sh = App.mobileShell({ el: el(), app: "Member", title: TABS.filter(function (t) { return t.k === S.tab; })[0].t, user: p.name, tabs: TABS, active: S.tab, bell: notices(p).filter(function (n) { return n.unread; }).length, layout: "top",
      onTab: function (k) { S.tab = k; render(); }, onLogout: function () { ss(KEY, null); render(); } });
    var b = sh.body;
    if (S.state === "loading") { b.innerHTML = '<div class="mcard"><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
    if (S.state === "error") { b.innerHTML = '<div class="mcard state">' + icon("alert") + '<h3>Couldn\'t load</h3><p class="muted">Check your connection.</p><button class="btn btn-primary" data-retry>Retry</button></div>'; return; }
    b.innerHTML = { home: home, book: book, sessions: sessions }[S.tab](p);
    b.onclick = onClick; b.onchange = onChange;
  }
  function list(p) { return S.state === "empty" ? [] : PT.sessionsOf(p.id); }
  function popups(p) { return list(p).filter(function (s) { return s.status === "Requested" && s.requestedBy === "trainer"; }); }
  // ---------- Home ----------
  function home(p) {
    if (!p.pt) return '<h2 class="mh2">Your PT trial</h2>' + (trialDayCards(p) || '<div class="mcard state">' + icon("calendar") + "<p>No trial day coming.</p></div>") +
      '<p class="hint">After the trial your trainer shares a plan. Booking sessions opens once you buy PT.</p>';
    var t = trainer(p), next = list(p).filter(function (s) { return s.status === "Booked" && PT.at(s.date, s.time) > new Date(Date.now() - PT.rules(s.policyV).graceMinutes * 60000); })[0];
    var asked = list(p).filter(function (s) { return s.status === "Requested" && s.requestedBy === "client"; });
    var un = App.ptUnlockedOf(p), use = App.ptUsable(p), used = Math.min(un, PT.used(p));
    var wide = App.mappWide("phone"), out = {};
    out.pop = trialDayCards(p) + popups(p).map(function (s) {
      return '<div class="mcard mpop" role="alertdialog" aria-label="Session request" data-popup="' + s.id + '"><strong>' + esc(App.firstName(App.byId(D.users, s.trainerUserId))) + " asks: PT session " + esc(App.fmtDay(s.date + "T12:00:00").split(",")[0] + " " + App.fmtIsoDate(s.date).replace(/ \d{4}$/, "")) + " · " + esc(PT.timeText(s.time)) + "</strong>" +
        '<div class="mbtns"><button class="btn" data-cdecline="' + s.id + '">Decline</button><button class="btn btn-primary" data-caccept="' + s.id + '">Accept</button></div></div>'; }).join("");
    out.pt = '<div class="mcard" data-pt-card><div class="mcard-row"><h3>' + esc(p.pt.package) + '</h3><span class="cell-sub">with ' + esc(t.name) + "</span></div>" +
        '<div class="sbar"><div class="sbar-track"><span class="sbar-seg used" style="flex:' + used + '"></span><span class="sbar-seg usable" style="flex:' + use + '"></span><span class="sbar-seg locked" style="flex:' + (p.pt.sessions - un) + '"></span></div>' +
        '<div class="sbar-text"><strong>' + used + " of " + p.pt.sessions + ' used</strong><span class="sbar-key"><i class="sbar-dot usable"></i>' + use + " left to book</span></div></div>" +
        '<div class="cell-sub">Valid till ' + esc(App.fmtDate(p.pt.end)) + "</div></div>";
    out.next = (next ? '<div class="mcard" data-next-session><div class="mcard-row"><strong>Next session</strong>' + PT.badge(next) + '</div><div>' + esc(when(next)) + " · " + esc(App.byId(D.users, next.trainerUserId).name) + "</div>" +
          '<div class="cell-sub">Show this PIN to your trainer. Only your trainer marks the session done, by typing it.</div><div class="mpin" data-pin>' + esc(next.pin) + "</div>" +
          '<div class="mbtns"><button class="btn" data-ccancel="' + next.id + '">Cancel</button>' + (PT.canNoCome(next) ? '<button class="btn" data-nocome="' + next.id + '">Trainer didn\'t come</button>' : "") + "</div>" +
          '<p class="hint">' + (PT.isLate(next) ? "Cancelling now is a late cancel: it counts as a no-show." : "Free to cancel until " + PT.rules(next.policyV).freeCancelHours + " hours before.") + "</p></div>"
        : '<div class="mcard state" data-no-next>' + icon("calendar") + '<p>No session booked.</p><button class="btn btn-primary" data-go="book">Book a session</button></div>');
    out.rest = (asked.length ? '<h2 class="mh2">Waiting for ' + esc(App.firstName(t)) + "</h2>" + asked.map(function (s) { return '<div class="mcard"><div class="mcard-row"><span>' + esc(when(s)) + "</span>" + PT.badge(s) + '</div><div class="mbtns"><button class="btn btn-ghost" data-ccancel="' + s.id + '">Withdraw</button></div></div>'; }).join("") : "") +
      '<h2 class="mh2">Updates</h2>' + (notices(p).length ? notices(p).slice(0, 5).map(function (n) { return '<div class="mcard"><div class="mcard-row"><span>' + esc(n.text) + '</span><span class="cell-sub">' + esc(App.fmtShortWhen(n.at)) + "</span></div></div>"; }).join("") : '<p class="muted">No updates.</p>');
    if (!wide) return out.pop + out.pt + out.next + out.rest;   // phone: as before
    // #148 wide: left = popups + next session with PIN + waiting / updates; right = membership, PT progress, plans.
    return '<div class="mcols" data-home-cols><section class="mcol" data-col="left">' + out.pop + out.next + out.rest + '</section><section class="mcol" data-col="right">' + memCard(p) + out.pt + plansCard(p) + "</section></div>";
  }
  function memCard(p) {
    var m = p.membership, st = m && App.packageStatus(m);
    if (!m || !st) return '<div class="mcard" data-mem-card><h3>Membership</h3><p class="muted">Not set yet</p></div>';
    return '<div class="mcard" data-mem-card><div class="mcard-row"><h3>' + esc(m.package) + '</h3><span class="badge ' + st.badge + '">' + esc(st.text) + "</span></div>" +
      '<div class="cell-sub">Membership · ' + esc(App.fmtDate(m.start)) + " to " + esc(App.fmtDate(m.end)) + "</div><div><strong>" + (st.left >= 0 ? st.left + (st.left === 1 ? " day" : " days") + " left" : "Ended " + -st.left + " days ago") + "</strong></div></div>";
  }
  function plansCard(p) {
    var l = App.packageStatuses(p);
    return '<div class="mcard" data-plans-card><h3>My plans</h3>' + (l.length ? '<div class="mplans">' + l.map(function (x) {
      return '<div class="mcard-row"><span>' + esc(x.line.package) + ' <span class="cell-sub">· ' + esc(x.what) + "</span></span>" + '<span class="badge ' + x.st.badge + '">' + esc(x.st.text) + " · ends " + esc(App.fmtDate(x.line.end)) + "</span></div>"; }).join("") + "</div>" : '<p class="muted">No plans.</p>') +
      '<p class="hint">Renew or upgrade at the front desk.</p></div>';
  }
  // ---------- Book ----------
  function book(p) {
    if (!p.pt) return '<div class="mcard state">' + icon("info") + "<p>Booking sessions opens once you buy PT. Your trial days are on Home.</p></div>";
    var t = trainer(p), free = PT.freeSlots(t.id, S.bookDate), r = PT.rules(), left = App.ptUsable(p);
    if (r.whoCanBook === "Trainer only") return '<div class="mcard state">' + icon("info") + "<p>Your trainer books your sessions. You accept them on Home.</p></div>";
    return '<div class="mcol mbook"><p class="muted">Pick a free slot of ' + esc(t.name) + ". " + esc(App.firstName(t)) + " accepts it.</p>" +
      (left <= 0 ? '<div class="callout callout-warn">' + icon("alert") + "<span>No sessions left to book. Pay the balance or renew PT at the desk.</span></div>" : "") +
      '<div class="field"><label for="bkDay">Day</label><input class="input" type="date" id="bkDay" min="' + App.todayIso() + '" max="' + p.pt.end.slice(0, 10) + '" value="' + S.bookDate + '"></div>' +
      '<div class="mcard mslots" data-slots-card><strong>Free slots · ' + esc(App.fmtIsoDate(S.bookDate)) + "</strong>" +
        (!PT.hasSlots(t.id) ? '<p class="muted">No slots set by your trainer yet.</p>' : PT.onLeave(t.id, S.bookDate) ? '<p class="muted">' + esc(App.firstName(t)) + " is on leave this day.</p>" : free.length ? '<div class="chips" data-free>' + free.map(function (x) { return '<button type="button" class="chip' + (x === S.bookTime ? " selected" : "") + '" data-bt="' + x + '">' + PT.timeText(x) + "</button>"; }).join("") + "</div>" : '<p class="muted">No free slot this day. Try another day.</p>') +
      "</div>" + (function () { var ok = left > 0 && !!S.bookTime && free.indexOf(S.bookTime) > -1;   // #168: only with a free time picked
        return '<button class="btn btn-primary" data-book' + (ok ? "" : " disabled") + ">Ask for this session</button>" + (ok || left <= 0 ? "" : '<p class="hint" data-book-hint>' + (free.length ? "Pick a free time first." : "No free time this day: pick another day.") + "</p>"); })() + "</div>";
  }
  // ---------- My sessions ----------
  function sessions(p) {
    var l = list(p).slice().reverse();
    return l.length ? '<div class="mgrid" data-session-grid>' + l.map(function (s) {
      var acts = "";
      // #145: within 24 h of the start: "I was there" (No-show) / "Trainer didn't come". The MXM decides.
      if (PT.canDispute(s) || PT.canNoCome(s)) acts = '<div class="mbtns">' + (PT.canDispute(s) ? '<button class="btn" data-there="' + s.id + '">I was there</button>' : "") +
        (PT.canNoCome(s) ? '<button class="btn" data-nocome="' + s.id + '">Trainer didn\'t come</button>' : "") + '</div><p class="hint">Within ' + PT.rules(s.policyV).disputeHours + " hours of the start. The MXM decides.</p>";
      if (s.dispute && s.dispute.status === "Open") acts = '<p class="hint">' + (s.dispute.kind === "wasThere" ? "You said \"I was there\"" : "You said the trainer didn't come") + " · the MXM decides.</p>";
      return '<div class="mcard" data-my-session="' + s.id + '"><div class="mcard-row"><strong>' + esc(when(s)) + "</strong>" + PT.badge(s) + "</div>" +
        '<div class="cell-sub">' + esc(App.byId(D.users, s.trainerUserId).name) + (s.status === "Done" ? " · session " + esc(PT.doneNo(s)) : s.status === "Late cancel" || s.status === "No-show" ? (PT.usesSession(s) ? " · counts as used" : "") : s.status === "Trainer miss" ? " · not used" : s.status === "Expired" ? " · not accepted in time · nothing used" : "") + "</div>" +
        (s.status === "Booked" ? '<div class="cell-sub">PIN <strong class="mono">' + esc(s.pin) + "</strong></div>" : "") + acts + "</div>"; }).join("") + "</div>"
      : '<div class="mcard state" data-empty>' + icon("calendar") + "<p>No sessions yet.</p></div>";
  }
  function onClick(e) {
    var t = e.target.closest("button"); if (!t) return;
    var d = t.dataset, id = d.caccept || d.cdecline || d.ccancel || d.there || d.nocome, s = id ? App.byId(D.ptSessions, id) : null, p = me();
    if (d.retry != null) { S.state = "normal"; render(); }
    if (d.go) { S.tab = d.go; render(); }
    if (d.caccept) { PT.accept(s, "client"); App.toast("Accepted · PIN " + s.pin, "success"); render(); }
    if (d.cdecline) { PT.decline(s, "client"); PT.trainerNotice(s.trainerUserId, p.name + " declined " + when(s), p); App.toast("Declined", ""); render(); }
    if (d.ccancel) {
      var late = s.status === "Booked" && PT.isLate(s);
      if (late && !t.dataset.sure) { t.dataset.sure = "1"; t.textContent = "Cancel anyway (counts as used)"; t.classList.add("btn-danger"); return; }
      var st = PT.cancel(s, "client"); PT.trainerNotice(s.trainerUserId, p.name + " cancelled " + when(s) + (st === "Late cancel" ? " (late)" : ""), p);
      App.toast(st === "Late cancel" ? "Late cancel · counts as a no-show" : "Cancelled · free", st === "Late cancel" ? "error" : ""); render();
    }
    if (d.there) { PT.wasThere(s); App.toast("Sent to the MXM", "success"); render(); }
    if (d.nocome) { PT.trainerDidntCome(s); App.toast("Sent to the MXM · the session is not used", "success"); render(); }
    if (d.bt) { S.bookTime = d.bt; render(); }
    if (d.book != null) {
      if (!S.bookTime) { App.toast("Pick a free slot first.", "error"); return; }
      PT.request(p.id, p.pt.trainerUserId, S.bookDate, S.bookTime, "client"); App.toast("Asked · " + App.firstName(trainer(p)) + " will accept", "success"); S.bookTime = ""; S.tab = "home"; render();
    }
  }
  function onChange(e) { if (e.target.id === "bkDay") { S.bookDate = e.target.value || App.todayIso(); S.bookTime = ""; render(); } }
  // #148: re-render when crossing the 768 px step.
  var lastWide = App.mappWide("phone");
  window.addEventListener("resize", function () { var w = App.mappWide("phone"); if (w !== lastWide) { lastWide = w; if (me()) render(); } });
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) { var s = e.target.closest("[data-state]"); if (!s) return; S.state = s.dataset.state; render(); if (S.state === "loading") setTimeout(function () { S.state = "normal"; render(); }, 700); });
    var tq = /[?&]tab=(\w+)/.exec(location.search); if (tq) S.tab = tq[1];
    render();
  });
  App.ClientApp = { state: S, render: render, me: me };
})();
