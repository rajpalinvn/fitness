/* CRM › Assessments (#161, docs/release-2-spec.md). List of every assessment in my scope + Effort report tab.
   Stages: Due · In progress (Step N of 5 · trainer · days left) · Closed; Overdue = past the finish window (red).
   Filters by role scope (#157): CEO / RM branch picker, CM / MXM their branch as text, trainer filter, search. */
(function () {
  var D = window.DUMMY, esc = App.esc, AS = App.Assessment;
  var $ = function (id) { return document.getElementById(id); };
  var CARDS = [["Due", "Due", "waiting for a trainer"], ["InProgress", "In progress", "forms and numbers"], ["review", "Sent for review", "MXM / CM picks the outcome"], ["overdue", "Overdue", "past the finish window"], ["Closed", "Closed", "this month"]];
  var S = { sel: null, tab: /[?&]tab=effort\b/.test(location.search) ? "effort" : /[?&]tab=split\b/.test(location.search) ? "split" : "list", card: "", q: "", trainer: "", branch: "all", month: 0, mode: "loading" };
  function scopeV() { return App.can("assessment.work"); }
  function can() { var v = scopeV(); return !!v && v !== "None"; }
  function picker() { return scopeV() === "All" || (scopeV() === "Branch" && (App.demoUser() || {}).branchIds.length > 1); }
  function branches() { return App.scopeBranches("assessment.work"); }
  function monthStart(off) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - off); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-01"; }
  function inMonth(iso, off) { return iso >= monthStart(off) && (off === 0 || iso < monthStart(off - 1)); }
  function isoOf(at) { return at ? new Date(at).toISOString().slice(0, 10) : ""; }
  function inScope(r) {
    var p = App.byId(D.people, r.personId); if (!p) return false;
    if (S.branch !== "all" && r.branchId !== S.branch) return false;
    if (scopeV() === "Own") return r.trainerUserId === (App.demoUser() || {}).id;
    return branches().indexOf(r.branchId) > -1;
  }
  function all() { return S.mode === "empty" ? [] : D.assessments.filter(inScope); }
  function cardOf(r) { return AS.overdue(r) ? "overdue" : r.status; }
  function inCard(r, k) { if (k === "review") return AS.inReview(r);   // #170 Q47: a filter on In progress, not a status
    return k === "Closed" ? r.status === "Closed" && inMonth(isoOf(r.closedAt), 0) : cardOf(r) === k; }
  function list() {
    var q = S.q.trim().toLowerCase();
    return all().filter(function (r) {
      var p = App.byId(D.people, r.personId);
      if (S.card ? !inCard(r, S.card) : r.status === "Closed" && !inMonth(isoOf(r.closedAt), 0)) return false;
      if (S.trainer && r.trainerUserId !== S.trainer) return false;
      if (q && [p.name, p.clientNo, p.mobile].join(" ").toLowerCase().indexOf(q) < 0 && !App.phoneMatches(p, q)) return false;
      return true;
    }).sort(function (a, b) { var o = { overdue: 0, Due: 1, InProgress: 2, Closed: 3 }; return o[cardOf(a)] - o[cardOf(b)] || (a.dueDate < b.dueDate ? -1 : 1); });
  }
  function trainers() { return D.users.filter(function (u) { return u.roleKey === "TRAINER" && u.active !== false && u.branchIds.some(function (b) { return branches().indexOf(b) > -1 && (S.branch === "all" || b === S.branch); }); }); }
  function head() {
    var root = "../../", parts = [["CRM", root + "features/clients/index.html"], ["Assessments", root + "features/assessments/index.html"]];
    if (S.tab === "effort") parts.push(["Effort report", "?tab=effort"]);
    $("head").innerHTML = '<div class="ph-left">' + App.crumbsHtml(parts) + '<h1 class="page-title" data-page-title>' + (S.tab === "effort" ? "Assessment effort report" : "Assessments") + "</h1></div>" +
      '<div class="stack"><span class="muted cell-sub">Every active client every ' + (App.setting("assessEveryDays") || 45) + " days · finish within " + (App.setting("assessWindowDays") || 7) + " days</span></div>";
    $("asTabs").innerHTML = [["list", "List"], ["split", "Split view (pilot)"], ["effort", "Effort report"]].map(function (t) { var on = S.tab === t[0]; return '<button class="tab' + (on ? " active" : "") + '" role="tab" aria-selected="' + on + '" data-astab="' + t[0] + '">' + t[1] + "</button>"; }).join("");
  }
  function filters() {
    var bs = branches();
    $("filters").innerHTML = (S.tab === "list" ? '<input class="input grow" type="search" id="asSearch" placeholder="Filter: name, mobile, client no" aria-label="Filter this list" value="' + esc(S.q) + '">' : "") +
      (picker() ? '<select class="input" id="asBranch" aria-label="Branch"><option value="all">' + (scopeV() === "All" ? "All branches" : "All my branches") + "</option>" + bs.map(function (b) { return '<option value="' + b + '"' + (S.branch === b ? " selected" : "") + ">" + esc(App.branchName(b)) + "</option>"; }).join("") + "</select>"
        : bs.length ? '<span class="filter-fixed" data-branch-fixed>' + App.icon("building", "ico-sm") + "Branch: <strong>" + esc(App.branchName(bs[0])) + "</strong></span>" : "") +
      (scopeV() !== "Own" ? '<select class="input" id="asTrainer" aria-label="Trainer"><option value="">All trainers</option>' + trainers().map(function (u) { return '<option value="' + u.id + '"' + (S.trainer === u.id ? " selected" : "") + ">" + esc(u.name) + "</option>"; }).join("") + "</select>" : "") +
      (S.tab === "effort" ? '<select class="input" id="asMonth" aria-label="Month"><option value="0"' + (S.month === 0 ? " selected" : "") + ">This month</option><option value=\"1\"" + (S.month === 1 ? " selected" : "") + ">Last month</option></select>" : "");
    ["asBranch", "asTrainer", "asMonth"].forEach(function (id) { if ($(id)) App.enhanceSelect($(id)); });
  }
  function row(r) {
    var p = App.byId(D.people, r.personId), o = AS.outcome(r.outcome), work = r.status !== "Closed" && AS.canWork(r);
    return '<tr data-id="' + p.id + '" data-as="' + r.id + '"><td><span class="cell-title">' + esc(p.name) + '</span><div class="cell-sub">' + esc(p.clientNo || "") + " · " + esc(App.branchName(r.branchId)) + "</div></td>" +
      "<td>" + AS.badge(r) + " " + AS.reviewChip(r) + '<div class="cell-sub' + (AS.overdue(r) ? " text-danger" : "") + '">' + esc(AS.detail(r, null, true)) + "</div></td>" +
      "<td>" + (r.trainerUserId ? esc(App.userName(r.trainerUserId)) : '<span class="muted">Not set yet</span>') + "</td>" +
      "<td>" + esc(App.fmtIsoDate(r.dueDate)) + '<div class="cell-sub">' + (r.status === "Closed" ? "Closed " + esc(App.fmtIsoDate(isoOf(r.closedAt))) : "Finish by " + esc(App.fmtIsoDate(AS.windowEnd(r)))) + "</div></td>" +
      '<td class="col-low">' + (o ? esc(o.name) : '<span class="muted">—</span>') + (r.ptTrialId ? '<div class="cell-sub">PT trial linked</div>' : "") + "</td>" +
      '<td><div class="row-actions">' + (work ? '<button class="btn btn-sm btn-primary" data-act="work" data-id="' + r.id + '">' + (r.status === "Due" ? "Start" : "Continue") + "</button>" : "") +
        (r.status === "InProgress" && AS.manager(p) ? '<button class="btn btn-sm" data-act="resched" data-id="' + r.id + '">Reschedule</button>' : "") + "</div></td></tr>";
  }
  function listPanel() {
    var a = all(), l = list();
    $("asCards").hidden = false;
    $("asCards").innerHTML = CARDS.map(function (c) { var n = a.filter(function (r) { return inCard(r, c[0]); }).length, sel = S.card === c[0];
      return '<button class="pipe-card' + (c[0] === "overdue" && n ? " attention" : "") + (sel ? " selected" : "") + '" data-card="' + c[0] + '" aria-pressed="' + sel + '"><span class="count">' + n + '</span><span class="label">' + c[1] + ' <span class="cell-sub">· ' + c[2] + "</span></span>" + (sel ? '<span class="pipe-on">' + App.icon("check", "ico-xs") + "Filter on · click to clear</span>" : "") + "</button>"; }).join("");
    var t = []; if (S.card) t.push(["card", CARDS.filter(function (c) { return c[0] === S.card; })[0][1]]); if (S.trainer) t.push(["trainer", "Trainer: " + App.userName(S.trainer)]); if (S.q) t.push(["q", 'Search: "' + S.q + '"']);
    $("asFilters").innerHTML = "<span>Showing <strong>" + l.length + "</strong> · open first, overdue on top" + (S.card ? "" : " (closed: this month)") + "</span>" + (t.length ? '<span class="muted"> · filters:</span>' + t.map(function (x) { return '<button class="filter-tag" data-clear="' + x[0] + '">' + esc(x[1]) + App.icon("x", "ico-sm") + "</button>"; }).join("") + '<button class="link-btn" data-clearall>Clear all</button>' : "");
    return '<div class="table-wrap"><table class="table table-a3" id="asTable"><thead><tr><th>Client</th><th>Stage</th><th>Trainer</th><th>Due</th><th class="col-low">Outcome</th><th>Actions</th></tr></thead><tbody>' +
      (l.length ? l.map(row).join("") : '<tr><td colspan="6"><div class="state">' + (a.length ? '<h3>No assessments match these filters</h3><button class="btn" data-clearall>Clear filters</button>' : "<h3>No assessments yet</h3><p class=\"muted\">The system opens one for every active client (new clients on their join date, then every " + (App.setting("assessEveryDays") || 45) + " days).</p>") + "</div></td></tr>") + "</tbody></table></div>" +
      '<p class="hint">"Never had PT" clients are here and under Clients › More filters › No PT (not on PT clients).</p>';
  }
  // ---------- #175 Split view (pilot, Assessments only) ----------
  // Narrow list on the left (cards: name, client no, status chip, due), the selected assessment on the right with the shared
  // header (icon + title + "n of N", avatar · name · status, ‹ › / J K). Picking another card switches without closing; the
  // list keeps its filter and scroll. Below 1024 the list hides while one is open and "← Back to Assessments" shows.
  function svCard(r) {
    var p = App.byId(D.people, r.personId), on = S.sel === r.id;
    return '<button type="button" class="sv-card' + (on ? " selected" : "") + '" data-sv="' + r.id + '" aria-current="' + on + '"><span class="sv-card-top"><strong>' + esc(p.name) + "</strong>" + AS.badge(r) + "</span>" +
      '<span class="cell-sub">' + esc(p.clientNo || p.kind) + " · " + esc(App.branchName(r.branchId)) + "</span>" +
      '<span class="cell-sub' + (AS.overdue(r) ? " text-danger" : "") + '">' + (r.status === "Closed" ? "Closed " + esc(App.fmtIsoDate(isoOf(r.closedAt))) : "Due " + esc(App.fmtIsoDate(r.dueDate)) + " · finish by " + esc(App.fmtIsoDate(AS.windowEnd(r)))) + "</span>" + AS.reviewChip(r) + "</button>";
  }
  function svListHtml() {
    var l = list();
    return l.length ? l.map(svCard).join("") : '<div class="state"><h3>No assessments match these filters</h3><button class="btn" data-clearall>Clear filters</button></div>';
  }
  function splitPanel() {
    listPanel();   // cards + filter line stay the same as the List tab
    return '<div class="sv' + (S.sel ? " sv-has-sel" : "") + '" id="sv"><aside class="sv-list" id="svList" aria-label="Assessments">' + svListHtml() + '</aside>' +
      '<section class="sv-pane" id="svPane" aria-live="polite"></section></div>';
  }
  function svHead(r) {
    var p = App.byId(D.people, r.personId), l = list(), i = l.indexOf(r);
    return '<div class="drawer-head dm-head sv-head"><div class="dm-crumb"><button class="btn btn-sm dm-back sv-back" data-sv-back>' + App.icon("chevron-left", "ico-sm") + "<span>Back to Assessments</span></button>" +
        '<span class="dm-sep sv-back" aria-hidden="true"></span><span class="hd-ico" aria-hidden="true">' + App.icon("assessments") + '</span><h2 class="dm-title" id="svTitle">Assessment</h2>' +
        '<span class="muted hd-pos">' + (i > -1 ? (i + 1) + " of " + l.length : "") + "</span>" +
        '<span class="dm-sep" aria-hidden="true"></span><span class="avatar avatar-sm dm-av" aria-hidden="true">' + esc(App.initials(p.name)) + '</span><button class="link-btn dm-name" data-sv-profile="' + p.id + '">' + esc(p.name) + "</button>" + (App.statusChip ? App.statusChip(p) : "") + "</div>" +
      '<div class="hd-nav"><button class="hd-navbtn" data-sv-nav="-1"' + (i <= 0 ? " disabled" : "") + App.tipAttrs("Previous assessment (K)") + ' aria-label="Previous assessment">' + App.icon("chevron-left") + "</button>" +
        '<button class="hd-navbtn" data-sv-nav="1"' + (i < 0 || i >= l.length - 1 ? " disabled" : "") + App.tipAttrs("Next assessment (J)") + ' aria-label="Next assessment">' + App.icon("chevron-right") + "</button></div></div>";
  }
  function svOpen(id) {
    S.sel = id;
    var sv = $("sv"); if (!sv) return;
    sv.classList.toggle("sv-has-sel", !!id);
    Array.prototype.forEach.call(document.querySelectorAll("#svList [data-sv]"), function (c) { var on = c.dataset.sv === id; c.classList.toggle("selected", on); c.setAttribute("aria-current", on); });
    var pane = $("svPane");
    if (!id) { pane.innerHTML = '<div class="state sv-empty">' + App.icon("assessments") + "<h3>Pick an assessment</h3><p class=\"muted\">It opens here; the list stays on the left.</p></div>"; App.fillIcons(pane); return; }
    var r = App.byId(D.assessments, id), p = App.byId(D.people, r.personId);
    pane.innerHTML = svHead(r) + '<div class="dm-body sv-body" data-sv-body></div><div class="drawer-foot sv-foot" data-sv-foot></div>';
    App.fillIcons(pane);
    var body = pane.querySelector("[data-sv-body]"), foot = pane.querySelector("[data-sv-foot]");
    if (r.status === "Closed" || !AS.canWork(r)) {   // closed or not mine: a short read-only summary + the profile
      var o = AS.outcome(r.outcome);
      $("svTitle").textContent = "Assessment · " + (r.status === "Closed" ? "Closed" : "View only");
      body.innerHTML = '<section class="wm-card wm-sec" data-sv-summary><h4 class="wm-sec-title">' + (r.status === "Closed" ? "Closed · " + esc(o ? o.name : "—") : "In progress") + '</h4><p class="muted wm-sec-sub">' + esc(AS.detail(r, null)) + "</p>" +
        '<dl class="wm-kv"><dt>Trainer</dt><dd>' + esc(r.trainerUserId ? App.userName(r.trainerUserId) : "Not set yet") + "</dd><dt>Due</dt><dd>" + esc(App.fmtIsoDate(r.dueDate)) + "</dd>" + (r.closedBy ? "<dt>Closed by</dt><dd>" + esc(App.userTag(r.closedBy)) + "</dd>" : "") + "</dl></section>";
      foot.innerHTML = '<span></span><button class="btn" data-sv-profile="' + p.id + '">Open profile</button>';
      return;
    }
    var box = { title: $("svTitle"), body: body, foot: foot, backLabel: "Back to Assessments",
      exit: function () { App.dataChanged(); svOpen(S.sel); },
      success: function (o) {
        body.innerHTML = App.successCard(o); var nx = o.next || [];
        foot.innerHTML = '<span></span><span class="stack"><button class="btn' + (nx.length ? "" : " btn-primary") + '" data-ok-back>Next assessment</button>' + nx.map(function (b, i) { return '<button class="btn btn-primary" data-ok-next="' + i + '">' + esc(b.label) + "</button>"; }).join("") + "</span>";
        foot.querySelector("[data-ok-back]").onclick = function () { svNav(1); };
        Array.prototype.forEach.call(foot.querySelectorAll("[data-ok-next]"), function (b) { b.onclick = function () { nx[+b.dataset.okNext].act(); }; });
      } };
    AS.wizard(id, { box: box });
  }
  function svNav(d) {
    var l = list(), i = l.map(function (r) { return r.id; }).indexOf(S.sel), n = l[i + d]; if (!n) return;
    svOpen(n.id); var c = document.querySelector('#svList [data-sv="' + n.id + '"]'); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest" });
  }
  // List refresh that keeps the scroll position and the open pane (filters, data changes)
  function svRefresh() {
    var L = $("svList"); if (!L) return false;
    var top = L.scrollTop; listPanel(); L.innerHTML = svListHtml(); L.scrollTop = top;
    if (S.sel && !list().some(function (r) { return r.id === S.sel; })) { /* filtered out: keep it open, the card is just hidden */ }
    return true;
  }
  document.addEventListener("click", function (e) {
    if (S.tab === "split" && S.sel && e.target.closest("[data-asw]")) svRefresh();   // (the wizard may have redrawn the button already)   // the pane changed the assessment: the list card follows
    var c = e.target.closest("#svList [data-sv]"); if (c) { svOpen(c.dataset.sv); return; }
    var nv = e.target.closest("[data-sv-nav]"); if (nv && !nv.disabled) { svNav(+nv.dataset.svNav); return; }
    if (e.target.closest("[data-sv-back]")) { svOpen(null); return; }
    var pr = e.target.closest("[data-sv-profile]"); if (pr) { App.openProfile(pr.dataset.svProfile); return; }
  });
  document.addEventListener("keydown", function (e) {
    if (S.tab !== "split" || !S.sel || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (document.querySelector(".modal.open, .drawer.open")) return;
    var k = e.key.toLowerCase();
    if (k === "j" || k === "k") { e.preventDefault(); svNav(k === "j" ? 1 : -1); }
    if (e.key === "Escape" && App.screen && App.screen() !== "desktop") svOpen(null);
  });
  // Effort report: per branch, per MXM / CM (who ran it) and per trainer, for a month.
  function effort() {
    $("asCards").hidden = true; $("asFilters").innerHTML = "";
    var rows = all().filter(function (r) { return (!S.trainer || r.trainerUserId === S.trainer) && (inMonth(r.dueDate, S.month) || (r.closedAt && inMonth(isoOf(r.closedAt), S.month))); });
    function stats(l) {
      var due = l.filter(function (r) { return inMonth(r.dueDate, S.month); }).length;
      var closed = l.filter(function (r) { return r.status === "Closed" && inMonth(isoOf(r.closedAt), S.month); });
      var onTime = closed.filter(function (r) { return isoOf(r.closedAt) <= AS.windowEnd(r); }).length;
      var outs = {}; closed.forEach(function (r) { var o = AS.outcome(r.outcome); if (o) outs[o.name] = (outs[o.name] || 0) + 1; });
      var sale = closed.filter(function (r) { var o = AS.outcome(r.outcome), p = App.byId(D.people, r.personId); return o && (o.next === "quote" || o.next === "trial") && p.pt && new Date(p.pt.start) >= new Date(new Date(r.closedAt).getTime() - 864e5 * 30); }).length;
      return { due: due, onTime: onTime, late: closed.length - onTime, overdue: l.filter(function (r) { return AS.overdue(r); }).length, outs: Object.keys(outs).map(function (k) { return k + " " + outs[k]; }).join(" · ") || "—", sale: sale };
    }
    function table(title, key, nameOf, k) {
      var groups = {}; rows.forEach(function (r) { var g = key(r); if (g) (groups[g] = groups[g] || []).push(r); });
      var ks = Object.keys(groups);
      return '<section class="card" data-effort="' + k + '"><h2 class="sec-title">' + title + '</h2><div class="table-wrap"><table class="table"><thead><tr><th>' + title.replace("Per ", "") + "</th><th>Due</th><th>Done on time</th><th>Done late</th><th>Overdue</th><th>Outcomes</th><th>Led to a PT sale</th></tr></thead><tbody>" +
        (ks.length ? ks.map(function (g) { var s = stats(groups[g]); return "<tr><td><strong>" + esc(nameOf(g)) + "</strong></td><td>" + s.due + "</td><td>" + s.onTime + "</td><td>" + s.late + '</td><td>' + (s.overdue ? '<span class="badge badge-danger">' + s.overdue + "</span>" : "0") + '</td><td class="cell-sub">' + esc(s.outs) + "</td><td>" + s.sale + "</td></tr>"; }).join("")
          : '<tr><td colspan="7"><div class="state"><p class="muted">No assessments in this month.</p></div></td></tr>') + "</tbody></table></div></section>";
    }
    return '<p class="hint">A PT trial booked from an assessment is not a separate win: the outcome counts once and the PT sale once. "Client did not come / refused" counts as done (effort was made).</p>' +
      table("Per branch", function (r) { return r.branchId; }, App.branchName, "branch") +
      table("Per MXM / CM", function (r) { return r.assignedBy || r.closedBy; }, function (id) { return App.userName(id); }, "mgr") +
      table("Per trainer", function (r) { return r.trainerUserId; }, function (id) { return App.userName(id); }, "trainer");
  }
  function render() {
    head();
    $("errorBanner").hidden = S.mode !== "error";
    if (!can()) { $("asTabs").innerHTML = ""; $("asCards").innerHTML = ""; $("filters").innerHTML = ""; $("asFilters").innerHTML = ""; $("panel").innerHTML = '<div class="state" data-as-noaccess>' + App.icon("lock") + "<h3>Assessments aren't part of your role</h3><p class=\"muted\">Access comes from Settings → Roles &amp; permissions (row \"Assessment\"). Sales staff send PT interest from the profile; it opens an assessment.</p></div>"; return; }
    filters();
    if (S.mode === "loading") { $("asCards").innerHTML = ""; $("panel").innerHTML = '<div class="card"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
    if (S.mode === "error") { $("asCards").innerHTML = ""; $("panel").innerHTML = ""; return; }
    if (S.tab === "split" && svRefresh()) return;   // #175: keep the list scroll and the open pane
    $("panel").innerHTML = S.tab === "effort" ? effort() : S.tab === "split" ? splitPanel() : listPanel();
    if (S.tab === "split") { if (!S.sel && App.screen && App.screen() === "desktop") { var f = list()[0]; if (f) S.sel = f.id; } svOpen(S.sel || null); }
    App.fillIcons && App.fillIcons($("panel"));
  }
  document.addEventListener("click", function (e) {
    var tb = e.target.closest("[data-astab]"); if (tb) { S.tab = tb.dataset.astab; history.replaceState(null, "", S.tab === "effort" ? "?tab=effort" : S.tab === "split" ? "?tab=split" : location.pathname); render(); return; }
    var c = e.target.closest("[data-card]"); if (c && $("asCards").contains(c)) { S.card = S.card === c.dataset.card ? "" : c.dataset.card; render(); return; }
    var cl = e.target.closest("[data-clear]"); if (cl) { S[cl.dataset.clear] = ""; render(); return; }
    if (e.target.closest("[data-clearall]")) { S.card = ""; S.q = ""; S.trainer = ""; render(); return; }
    var b = e.target.closest("#asTable [data-act]"); if (b) { if (b.dataset.act === "work") AS.wizard(b.dataset.id); if (b.dataset.act === "resched") AS.reschedule(b.dataset.id); return; }
    var tr = e.target.closest("#asTable tr[data-id]"); if (tr) App.openProfile(tr.dataset.id);
  });
  document.addEventListener("input", function (e) { if (e.target.id === "asSearch") { S.q = e.target.value; var pos = e.target.selectionStart; render(); var s = $("asSearch"); s.focus(); s.setSelectionRange(pos, pos); } });
  document.addEventListener("change", function (e) {
    if (e.target.id === "asBranch") { S.branch = e.target.value; S.trainer = ""; render(); }
    if (e.target.id === "asTrainer") { S.trainer = e.target.value; render(); }
    if (e.target.id === "asMonth") { S.month = Number(e.target.value); render(); }
  });
  $("btnRetry").addEventListener("click", function () { S.mode = "loading"; render(); setTimeout(function () { S.mode = "normal"; render(); }, 400); });
  document.addEventListener("mock:context", function (e) { var b = e.detail && e.detail.branchId; S.branch = b && b !== "all" && branches().indexOf(b) > -1 ? b : "all"; render(); });
  document.addEventListener("mock:data", function () { if (S.mode === "normal") render(); });
  if (App.isDebug()) { $("debugBar").hidden = false; $("debugBar").addEventListener("click", function (e) { var b = e.target.closest("[data-state]"); if (b) { S.mode = b.dataset.state; render(); } }); }
  document.addEventListener("DOMContentLoaded", function () {
    var b = App.state.branchId; if (b && b !== "all" && branches().indexOf(b) > -1) S.branch = b;
    render(); setTimeout(function () { if (S.mode === "loading") { S.mode = "normal"; render(); } }, 400);
  });
  App.AssessPage = { render: render, state: S, open: function (id) { svOpen(id); }, nav: function (d) { svNav(d); } };
})();
