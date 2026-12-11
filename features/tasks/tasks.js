/* Tasks page (#173, Release 2): staff work that is not a follow-up.
   Views: My tasks · Team (only when the grid row tasks.view is Branch / All; Team is grouped by role).
   Status cards: Open · Late · Done. Filters: kind, assigned to (Team), linked person search.
   Opening a task opens its work in place (assessment work mode, profile Tasks tab, task modal); Back returns here.
   Follow-ups live on the Follow-ups page (link at the top). */
(function () {
  var D = window.DUMMY, esc = App.esc, T = function () { return App.Tasks; };
  var S = { view: "mine", status: "open", kind: "", who: "", q: "" };
  var STAT = [["open", "Open", "Not done yet, date still ahead"], ["late", "Late", "Past their due date"], ["done", "Done", "Finished"]];
  var ROLE_ORDER = ["CEO", "RM", "CM", "SM", "MXM", "SE", "TR", "FIN", "MKT", "HR"];
  function base() {
    if (S.view === "team" && !T().hasTeam()) S.view = "mine";
    return (S.view === "mine" ? T().mine() : T().visible()).filter(function (t) {
      if (S.kind && t.kind !== S.kind) return false;
      if (S.view === "team" && S.who && t.assignee !== S.who) return false;
      if (S.q) { var p = t.personId && App.byId(D.people, t.personId); if (!((t.title + " " + (p ? p.name : "")).toLowerCase().indexOf(S.q.toLowerCase()) > -1)) return false; }
      return true;
    });
  }
  function count(k) { return base().filter(function (t) { return t.status.toLowerCase() === k; }).length; }
  function rows() { return base().filter(function (t) { return t.status.toLowerCase() === S.status; }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; }); }
  function roleOf(id) { var u = id && App.byId(D.users, id); return u ? App.roleShort(u) : "—"; }
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function statusChip(t) { return t.status === "Done" ? '<span class="badge badge-success">Done</span>' : t.status === "Late" ? '<span class="badge badge-danger">Late</span>' : '<span class="badge badge-info">Open</span>'; }
  function row(t) {
    var p = t.personId && App.byId(D.people, t.personId);
    return '<tr data-tk="' + t.id + '" data-kind="' + t.kind + '"><td><div class="cell-title"><span class="badge" data-tk-kind>' + esc(T().KINDS[t.kind]) + "</span> " + esc(t.title) + "</div>" + (t.sub ? '<div class="cell-sub">' + esc(t.sub) + "</div>" : "") + "</td>" +
      "<td>" + (p ? '<button class="link-btn" data-tk-person="' + p.id + '">' + esc(p.name) + '</button><div class="cell-sub">' + esc(p.kind) + " · " + esc(App.branchName(p.branchId)) + "</div>" : '<span class="muted">—</span>') + "</td>" +
      "<td>" + (t.assignee ? esc(App.userName(t.assignee)) : '<span class="muted">Not assigned</span>') + "</td>" +
      "<td>" + esc(App.fmtIsoDate(t.due)) + "</td><td>" + statusChip(t) + "</td>" +
      '<td><div class="row-actions"><button class="btn btn-sm' + (t.status === "Done" ? "" : " btn-primary") + '" data-tk-open="' + t.id + '">' + (t.status === "Done" ? "View" : t.kind === "assessment" ? "Continue" : "Open") + "</button>" +
        (t.kind === "manual" && t.status !== "Done" && t.assignee === (App.me() || {}).id ? '<button class="btn btn-sm" data-tk-done="' + t.ref + '">Done</button>' : "") + "</div></td></tr>";
  }
  function render() {
    var st = App.isDebug() ? (S.debug || "normal") : "normal", body = document.getElementById("rows"), team = T().hasTeam();
    if (!team) S.view = "mine";
    document.getElementById("tkViews").innerHTML = [["mine", "My tasks"]].concat(team ? [["team", "Team"]] : []).map(function (v) {
      return '<button class="tab' + (S.view === v[0] ? " active" : "") + '" role="tab" aria-selected="' + (S.view === v[0]) + '" data-tk-view="' + v[0] + '">' + v[1] + "</button>"; }).join("");
    document.getElementById("tkCards").innerHTML = STAT.map(function (x) {
      var n = count(x[0]), on = S.status === x[0];
      return '<button class="pipe-card' + (on ? " selected" : "") + (x[0] === "late" && n ? " attention" : "") + '" role="tab" aria-selected="' + on + '" data-tk-status="' + x[0] + '"><span class="count" data-tk-count="' + x[0] + '">' + n + '</span><span class="label"><strong>' + x[1] + "</strong> · " + x[2] + "</span></button>";
    }).join("");
    var staff = {}; T().visible().forEach(function (t) { if (t.assignee) staff[t.assignee] = 1; });
    var bar = document.getElementById("tkBar");
    bar.innerHTML = '<input class="input grow" id="tkQ" placeholder="Filter: task or person name" value="' + esc(S.q) + '" aria-label="Filter tasks">' +
      '<select class="input" id="tkKind" aria-label="Kind">' + opts([["", "All kinds"], ["onboarding", "Onboarding"], ["intro", "Intro session"], ["assessment", "Assessment"], ["manual", "Manual tasks"]], S.kind) + "</select>" +
      (S.view === "team" ? '<select class="input" id="tkWho" aria-label="Assigned to">' + opts([["", "Everyone"]].concat(D.users.filter(function (u) { return staff[u.id]; }).map(function (u) { return [u.id, u.name]; })), S.who) + "</select>" : "") +
      (S.kind || S.who || S.q ? '<button class="btn btn-ghost" data-tk-clear>Clear all</button>' : "");
    bar.querySelectorAll("select").forEach(function (s) { App.enhanceSelect(s); });
    var r = rows();
    document.getElementById("tkSummary").innerHTML = r.length + " " + S.status + " task" + (r.length === 1 ? "" : "s") + " · " + (S.view === "mine" ? "assigned to you" : "your team (" + (T().scope() === "All" ? "all branches" : "your branch") + ")") +
      ' · <a href="../followups/index.html" data-to-followups>Follow-ups are on the Follow-ups page</a>';
    if (st === "loading") { body.innerHTML = [1, 2, 3, 4].map(function () { return '<tr class="skel-row"><td colspan="6"><div class="skeleton"></div></td></tr>'; }).join(""); return; }
    if (st === "error") { body.innerHTML = '<tr><td colspan="6"><div class="state">' + App.icon("alert") + "<h3>Couldn't load tasks</h3><p class=\"muted\">Please check your connection and try again.</p><button class=\"btn btn-primary\" data-tk-retry>Retry</button></div></td></tr>"; return; }
    if (st === "empty" || !r.length) {
      var f = S.kind || S.who || S.q;
      body.innerHTML = '<tr><td colspan="6"><div class="state"><h3>' + (f ? "No results for these filters" : S.status === "late" ? "Nothing late" : S.status === "done" ? "Nothing done yet" : "No open tasks") + "</h3>" +
        (f ? '<button class="btn" data-tk-clear>Clear all filters</button>' : '<p class="muted">New tasks show here: onboarding, intro sessions, assessments and tasks added with “+ Task”.</p>') + "</div></td></tr>"; return;
    }
    if (S.view === "team") {   // grouped by role (CEO → RM → CM … ), each group by due date
      var groups = {}; r.forEach(function (t) { var k = t.assignee ? roleOf(t.assignee) : "Not assigned"; (groups[k] = groups[k] || []).push(t); });
      body.innerHTML = ROLE_ORDER.concat(["Not assigned"]).filter(function (k) { return groups[k]; }).map(function (k) {
        return '<tr class="tk-group" data-tk-group="' + k + '"><td colspan="6"><strong>' + esc(k === "Not assigned" ? k : (D.roles.filter(function (x) { return x.short === k; })[0] || {}).name || k) + '</strong> <span class="muted">' + groups[k].length + "</span></td></tr>" + groups[k].map(row).join("");
      }).join("");
    } else body.innerHTML = r.map(row).join("");
  }
  document.addEventListener("input", function (e) { if (e.target.id === "tkQ") { S.q = e.target.value; var c = e.target.selectionStart; render(); var i = document.getElementById("tkQ"); i.focus(); i.setSelectionRange(c, c); } });
  document.addEventListener("change", function (e) { if (e.target.id === "tkKind") { S.kind = e.target.value; render(); } if (e.target.id === "tkWho") { S.who = e.target.value; render(); } });
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-tk-view]"))) { S.view = t.dataset.tkView; S.who = ""; render(); return; }
    if ((t = e.target.closest("[data-tk-status]"))) { S.status = t.dataset.tkStatus; render(); return; }
    if (e.target.closest("[data-tk-clear]")) { S.kind = S.who = S.q = ""; render(); return; }
    if (e.target.closest("[data-tk-new]")) { T().openNew({}); return; }
    if ((t = e.target.closest("[data-tk-done]"))) { var w = App.byId(D.workTasks, t.dataset.tkDone); w.status = "Done"; w.doneAt = new Date().toISOString(); w.doneBy = App.me().id; if (w.personId) App.addTimeline(w.personId, "milestone", "Task done · " + w.title); App.toast("Task done · " + w.title, "success"); App.dataChanged(); return; }
    if ((t = e.target.closest("[data-tk-person]"))) { App.openProfile(t.dataset.tkPerson); return; }
    if ((t = e.target.closest("[data-tk-open]"))) { T().open(t.dataset.tkOpen); return; }
    if ((t = e.target.closest("#rows tr[data-tk]")) && !e.target.closest("button, a")) { T().open(t.dataset.tk); return; }
    if (e.target.closest("[data-tk-retry]")) { S.debug = "normal"; render(); return; }
    if ((t = e.target.closest("#debugBar [data-state]"))) { S.debug = t.dataset.state; render(); if (S.debug === "loading") setTimeout(function () { if (S.debug === "loading") { S.debug = "normal"; render(); } }, 900); }
  });
  document.addEventListener("DOMContentLoaded", function () { var b = document.getElementById("debugBar"); if (b) b.hidden = !App.isDebug(); App.fillIcons(document); render(); });
  document.addEventListener("mock:context", render);
  document.addEventListener("mock:data", render);
  App.TasksPage = { state: function () { return S; }, rows: rows, count: count, set: function (o) { Object.assign(S, o); render(); } };
})();
