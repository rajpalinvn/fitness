/* PT clients (#152). CRM page for MXM / CM / RM / CEO (grid row ptclients.view). Active clients only (membership Active or
   Renewal due, same rule as the old PT work cards). Cards = PT status filter (click = filter, click again = clear).
   Actions (max 3): Book PT trial · Create quote · Change trainer · Ask a session. Dummy data: shared/data.js only. */
(function () {
  var D = window.DUMMY, esc = App.esc, PT = App.PT;
  var $ = function (id) { return document.getElementById(id); };
  // #162 Release 2: only people with PT involvement. "Never had PT" clients are on Assessments and Clients › No PT, not here.
  var CARDS = [["running", "Trial running", "PT trial on"], ["trialdone", "Trial done", "no PT bought yet"], ["quote", "Quote sent", "waiting for the sale"],
    ["starting", "Starting soon", "bought, not started"], ["active", "PT active", "running PT"], ["renew", "Low sessions / renewal due", "≤ 2 left or ≤ 15 days"],
    ["hold", "On hold", "membership expired"], ["ended", "PT ended", "last 60 days · renewal chance"]];
  var S = { card: "", q: "", trainer: "", low: false, branch: App.state.branchId, mode: "loading" };
  function can() { var v = App.can("ptclients.view"); return !!v && v !== "None"; }
  function used(p) { return Math.min(App.ptUnlockedOf(p), PT.used(p)); }
  function left(p) { return p.pt ? p.pt.sessions - used(p) : 0; }
  // One PT status per client (#152).
  function ptState(p) {
    var w = App.Assess.work(p);
    if (w === "running" || w === "quote") return w;
    if (w !== "pt") {
      var lastEnd = (p.pastPts || []).concat(p.pt ? [p.pt] : []).map(function (x) { return x.end; }).sort().pop();
      if (lastEnd && App.daysFromToday(lastEnd) < 0 && App.daysFromToday(lastEnd) >= -60) return "ended";
      return App.Assess.last(p) ? "trialdone" : "";
    }
    if (new Date(p.pt.start) > new Date()) return "starting";
    if (App.ptOnHold(p)) return "hold";
    var st = App.packageStatus(p.pt);
    if ((st && st.key === "renewal") || left(p) <= 2) return "renew";
    return "active";
  }
  function scope() { return S.mode === "empty" ? [] : App.visibleClients(S.branch).filter(function (p) { return ptState(p) && App.scopeAllows("ptclients.view", p, { strictOwn: true }); }); }   // #162 SE Own = own clients
  function list() {
    var q = S.q.trim().toLowerCase();
    return scope().filter(function (p) {
      if (S.card && ptState(p) !== S.card) return false;
      if (S.trainer && !(p.pt && p.pt.trainerUserId === S.trainer)) return false;
      if (S.low && !(p.pt && left(p) <= 2)) return false;
      if (q && [p.name, p.clientNo, p.mobile].join(" ").toLowerCase().indexOf(q) < 0 && !App.phoneMatches(p, q)) return false;
      return true;
    });
  }
  function nextOf(p) { return PT.sessionsOf(p.id).filter(function (s) { return (s.status === "Booked" || s.status === "Requested") && s.date >= App.todayIso(); })[0]; }
  function cardOf(k) { return CARDS.filter(function (c) { return c[0] === k; })[0]; }
  function row(p) {
    var t = p.pt, st = ptState(p), a = App.Assess.last(p), n = t && nextOf(p), acts = [];
    var mxm = App.can("pt.quote") !== "None";
    var se = !mxm;   // #162: SE sees only sell / renew actions; trial, quote and change trainer stay MXM / CM
    if (se && st === "quote" && App.can("sales.sellFromQuote") === true) acts.push('<button class="btn btn-sm btn-primary" data-act="bill" data-id="' + p.id + '">Bill quote</button>');
    if (se && (st === "renew" || st === "ended") && App.Renew.can(p)) acts.push('<button class="btn btn-sm btn-primary" data-act="renew" data-id="' + p.id + '">Renew</button>');
    if (mxm && (st === "trialdone" || st === "ended") && App.Trial.canBookPT(p)) acts.push('<button class="btn btn-sm btn-primary" data-act="trial" data-id="' + p.id + '">Book PT trial</button>');
    if (mxm && (st === "running" || st === "trialdone" || st === "ended") && App.Quote.canCreate && App.Quote.canCreate(p)) acts.push('<button class="btn btn-sm" data-act="quote" data-id="' + p.id + '">Create quote</button>');
    if (t && st !== "hold" && mxm) acts.push('<button class="btn btn-sm" data-act="ask" data-id="' + p.id + '">Ask a session</button>');
    if (t && mxm) acts.push('<button class="btn btn-sm btn-ghost" data-act="trainer" data-id="' + p.id + '">Change trainer</button>');
    var c = cardOf(st);
    return '<tr data-id="' + p.id + '"><td><span class="cell-title">' + esc(p.name) + '</span><div class="cell-sub">' + esc(p.cc + " " + p.mobile) + " · " + esc(p.clientNo) + "</div></td>" +
      "<td>" + (t ? esc(t.package) : '<span class="muted">No PT yet</span>') + '<div><span class="badge ' + ({ renew: "badge-warning", hold: "badge-warning", active: "badge-success", starting: "badge-info" }[st] || "badge-info") + '" data-pt-state="' + st + '">' + esc(c[1]) + "</span></div></td>" +
      "<td>" + (t ? esc(App.userName(t.trainerUserId)) : '<span class="muted">—</span>') + "</td>" +
      "<td>" + (t ? '<div class="wbar"><span class="wbar-fill" style="width:' + Math.round(used(p) / t.sessions * 100) + '%"></span></div><span class="cell-sub">' + used(p) + " used · " + App.ptUnlockedOf(p) + " unlocked · " + left(p) + " left</span>" : '<span class="muted">—</span>') + "</td>" +
      "<td>" + (t ? esc(App.fmtDate(t.end)) + '<div class="cell-sub">' + (App.daysFromToday(t.end) >= 0 ? App.daysFromToday(t.end) + " days left" : "Ended") + "</div>" : '<span class="muted">—</span>') + "</td>" +
      "<td>" + (n ? esc(App.fmtIsoDate(n.date)) + " " + esc(PT.timeText(n.time)) + '<div class="cell-sub">' + esc(n.status) + "</div>" : '<span class="muted">Not set yet</span>') + "</td>" +
      '<td class="col-low">' + (a ? App.Assess.badge(a.status, a) + '<div class="cell-sub">' + esc(a.label) + "</div>" : '<span class="muted">No PT trial yet</span>') + "</td>" +
      '<td><div class="row-actions">' + acts.slice(0, 3).join("") + "</div></td></tr>";
  }
  function render() {
    $("errorBanner").hidden = S.mode !== "error";
    var box = $("stateBox"), tb = $("ptRows"); box.innerHTML = "";
    if (!can()) { tb.innerHTML = ""; $("ptCards").innerHTML = ""; $("ptCount").textContent = ""; box.innerHTML = '<div class="state"><h3>PT clients aren\'t part of your role</h3><p class="muted">Access comes from Settings → Roles &amp; permissions (row "View PT clients"). Trainers see their own clients in the trainer app.</p></div>'; return; }
    if (S.mode === "loading") { tb.innerHTML = [1, 2, 3, 4].map(function () { return '<tr class="loading-row"><td colspan="8"><div class="skeleton"></div></td></tr>'; }).join(""); $("ptCount").textContent = "Loading…"; return; }
    if (S.mode === "error") { tb.innerHTML = ""; $("ptCards").innerHTML = ""; $("ptCount").textContent = ""; return; }
    var sc = scope(), l = list();
    $("ptCards").innerHTML = CARDS.map(function (c) {
      var n = sc.filter(function (p) { return ptState(p) === c[0]; }).length, sel = S.card === c[0];
      return '<button class="pipe-card' + (sel ? " selected" : "") + '" data-card="' + c[0] + '" aria-pressed="' + sel + '"><span class="count">' + n + '</span><span class="label">' + c[1] + ' <span class="cell-sub">· ' + c[2] + "</span></span>" + (sel ? '<span class="pipe-on">' + App.icon("check", "ico-xs") + "Filter on · click to clear</span>" : "") + "</button>"; }).join("");
    $("ptCount").textContent = l.length + (l.length === 1 ? " client" : " clients") + " · PT trial, quote, PT or PT ended in the last 60 days";
    var t = [];
    if (S.card) t.push(["card", cardOf(S.card)[1]]); if (S.trainer) t.push(["trainer", "Trainer: " + App.userName(S.trainer)]); if (S.low) t.push(["low", "Low sessions"]); if (S.q) t.push(["q", 'Search: "' + S.q + '"']);
    $("pFilters").innerHTML = "<span>Showing <strong>" + l.length + "</strong> of " + sc.length + "</span>" + (t.length ? '<span class="muted"> · filters:</span>' + t.map(function (x) { return '<button class="filter-tag" data-clear="' + x[0] + '">' + esc(x[1]) + App.icon("x", "ico-sm") + "</button>"; }).join("") + '<button class="link-btn" id="pClear">Clear all</button>' : "");
    tb.innerHTML = l.map(row).join("");
    if (!l.length) box.innerHTML = !sc.length ? '<div class="state"><h3>No PT work here</h3><p>Clients show here once they have a PT trial, a quote or PT. Never had PT: see Assessments or Clients › No PT.</p></div>' : '<div class="state"><h3>No clients match these filters</h3><button class="btn" id="pClear2">Clear filters</button></div>';
  }
  function sync() {
    $("pSearch").value = S.q; $("pTrainer").value = S.trainer; $("pStatus").value = S.card; $("pLow").checked = S.low; App.syncAllSelects(document.querySelector(".main"));
  }
  function clearAll() { S.card = ""; S.q = ""; S.trainer = ""; S.low = false; sync(); render(); }
  // Change trainer (#152): new sessions go to the new trainer; already booked sessions stay as they are (rebook if needed).
  function changeTrainer(pid) {
    var p = App.byId(D.people, pid), trs = App.Quote.trainers(p).filter(function (u) { return u.id !== p.pt.trainerUserId; }), m = App.makeModal("ptTrainerModal");
    var booked = PT.sessionsOf(p.id).filter(function (s) { return (s.status === "Booked" || s.status === "Requested") && s.date >= App.todayIso(); }).length;
    m.title.textContent = "Change trainer · " + p.name;
    m.body.innerHTML = '<p class="muted">Now: ' + esc(App.userName(p.pt.trainerUserId)) + "</p>" +
      '<div class="field"><label for="ctTrainer">New trainer <span class="req">*</span></label><select class="input" id="ctTrainer"><option value="">Choose</option>' + trs.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select><span class="error" data-ct-err hidden>Choose a trainer.</span></div>' +
      '<div class="field"><label for="ctReason">Reason <span class="req">*</span></label><input class="input" id="ctReason" placeholder="e.g. client asked, timing"><span class="error" data-ct-rerr hidden>Add a reason.</span></div>' +
      (booked ? '<p class="hint">' + booked + (booked === 1 ? " booked session stays" : " booked sessions stay") + " with the current trainer. New sessions go to the new trainer.</p>" : '<p class="hint">New sessions go to the new trainer.</p>');
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Change trainer</button>';
    App.enhanceSelect(m.body.querySelector("#ctTrainer"));
    m.foot.querySelector("[data-save]").onclick = function () {
      var v = m.body.querySelector("#ctTrainer").value, r = m.body.querySelector("#ctReason").value.trim();
      m.body.querySelector("[data-ct-err]").hidden = !!v; m.body.querySelector("[data-ct-rerr]").hidden = !!r; if (!v || !r) return;
      var was = App.userName(p.pt.trainerUserId); p.pt.trainerUserId = v;
      App.addTimeline(p.id, "note", "PT trainer changed · " + was + " → " + App.userName(v) + " · " + r);
      App.close(m.el); App.toast("Trainer changed · " + App.userName(v), "success"); App.dataChanged ? App.dataChanged() : render();
    };
    App.openModal("ptTrainerModal");
  }
  $("ptRows").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (b) { var id = b.dataset.id, a = b.dataset.act;
      if (a === "trial") App.PTUI.bookTrial(id); if (a === "quote") App.QuoteUI.create(id); if (a === "ask") App.PTUI.backup(id); if (a === "trainer") changeTrainer(id); if (a === "bill") App.QuoteUI.bill(id); if (a === "renew") App.Renew.open(id); return; }
    var tr = e.target.closest("tr[data-id]"); if (tr) App.openProfile(tr.dataset.id, { tab: "membership" });
  });
  $("ptCards").addEventListener("click", function (e) { var c = e.target.closest("[data-card]"); if (!c) return; S.card = S.card === c.dataset.card ? "" : c.dataset.card; sync(); render(); });
  $("pFilters").addEventListener("click", function (e) { var t = e.target.closest("[data-clear]"); if (t) { S[t.dataset.clear] = t.dataset.clear === "low" ? false : ""; sync(); render(); } if (e.target.closest("#pClear")) clearAll(); });
  document.addEventListener("click", function (e) { if (e.target.closest("#pClear2")) clearAll(); });
  $("pSearch").addEventListener("input", function () { S.q = this.value; render(); });
  $("pTrainer").addEventListener("change", function () { S.trainer = this.value; render(); });
  $("pStatus").addEventListener("change", function () { S.card = this.value; render(); });
  $("pLow").addEventListener("change", function () { S.low = this.checked; render(); });
  $("btnRetry").addEventListener("click", function () { S.mode = "loading"; render(); setTimeout(function () { S.mode = "normal"; render(); }, 400); });
  document.addEventListener("mock:context", function (e) { S.branch = e.detail.branchId; render(); });
  document.addEventListener("mock:data", function () { if (S.mode === "normal") render(); });
  App.openLead = function (id) { App.openProfile(id, { tab: "membership" }); };
  if (App.isDebug()) { $("debugBar").hidden = false; $("debugBar").addEventListener("click", function (e) { var b = e.target.closest("[data-state]"); if (b) { S.mode = b.dataset.state; render(); } }); }
  document.addEventListener("DOMContentLoaded", function () {
    var trs = D.users.filter(function (u) { return D.people.some(function (p) { return p.pt && p.pt.trainerUserId === u.id; }); });
    $("pTrainer").innerHTML = '<option value="">All trainers</option>' + trs.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("");
    $("pStatus").innerHTML = '<option value="">PT status: any</option>' + CARDS.map(function (c) { return '<option value="' + c[0] + '">' + esc(c[1]) + "</option>"; }).join("");
    ["pTrainer", "pStatus"].forEach(function (id) { App.enhanceSelect($(id)); });
    var v = /[?&]view=(\w+)/.exec(location.search); if (v) S.card = v[1];
    sync(); render(); setTimeout(function () { if (S.mode === "loading") { S.mode = "normal"; render(); } }, 400);
  });
  App.PtClients = { state: function (p) { return ptState(p); }, render: render };
})();
