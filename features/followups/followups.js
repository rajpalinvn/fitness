/* Follow-ups page (#137 H, rebuilt in Part 26d #173): ONE list for lead AND client follow-ups.
   Cards (they are the tabs): Overdue · Today · Upcoming · Not set (open leads with no follow-up).
   Filters: Owner (Assigned to me / Everyone / one person) · Branch · Type (from Settings › Follow-up types) · Lead / Client.
   Row: person · type · due · owner · last outcome. Actions (max 3): Log outcome · Reschedule (assignee) · Close (manager).
   A person click opens the profile drawer; the page underneath stays. Badge in the sidebar = Overdue + Today (default owner). */
(function () {
  var D = window.DUMMY, esc = App.esc;
  var S = { who: null, when: null, branch: "", type: "", kind: "" };
  var WHEN = [["overdue", "Overdue", "red", "Past their date"], ["today", "Today", "amber", "Due today"], ["upcoming", "Upcoming", "green", "Later dates"], ["notset", "Not set", "grey", "Open leads with no follow-up"]];
  function me() { return App.me() || {}; }
  function inFilters(p, f) {
    if (S.branch && p.branchId !== S.branch) return false;
    if (S.kind && p.kind !== S.kind) return false;
    if (f && S.type && App.fuShow(f).type !== S.type) return false;
    if (f && S.who === "mine" && App.fuAssignee(f) !== me().id) return false;
    if (f && S.who && S.who !== "mine" && S.who !== "everyone" && App.fuAssignee(f) !== S.who) return false;
    if (!f && S.who === "mine" && p.ownerUserId !== me().id) return false;
    if (!f && S.who && S.who !== "mine" && S.who !== "everyone" && p.ownerUserId !== S.who) return false;
    return true;
  }
  function fuRows(when) {
    return App.fuVisible().filter(function (f) { var p = App.byId(D.people, f.personId); return App.fuWhen(f) === when && inFilters(p, f); })
      .sort(function (a, b) { return new Date(App.dueIso(a)) - new Date(App.dueIso(b)); });
  }
  // Not set = open leads (not lost, with an owner) without an open follow-up. Clients don't need one, so they never show here.
  function notSet() {
    if (S.type || S.kind === "Client") return [];
    return App.visibleLeads(App.state.branchId).filter(function (p) { return p.stage !== "Lost" && p.ownerUserId && !App.nextFollowUp(p.id) && inFilters(p, null); })
      .sort(function (a, b) { return new Date(a.lastActivityAt || a.createdAt) - new Date(b.lastActivityAt || b.createdAt); });
  }
  function count(k) { return k === "notset" ? notSet().length : fuRows(k).length; }
  function list() { return S.when === "notset" ? [] : fuRows(S.when); }
  function lastOutcome(pid) {
    var d = D.followUps.filter(function (f) { return f.personId === pid && f.status === "Done"; }).sort(function (a, b) { return new Date(b.doneAt || App.dueIso(b)) - new Date(a.doneAt || App.dueIso(a)); })[0];
    if (!d) return '<span class="muted">No outcome yet</span>';
    var o = App.FU && App.FU.outcomeOf ? App.FU.outcomeOf(d) : null, name = (o && o.name) || d.outcome || "Done";
    return esc(name) + '<div class="cell-sub">' + esc(App.fuShow(d).type) + " · " + esc(App.fmtShortWhen(d.doneAt || App.dueIso(d))) + "</div>";
  }
  // #174: every follow-up row shows Log outcome + Reschedule. Only the assignee can use them (#137 C); anyone else sees them
  // disabled with the reason. Close (manager, own branch) ends someone else's follow-up with a reason; the assignee is notified.
  function actions(f, p, mine) {
    var who = App.firstName(App.byId(D.users, App.fuAssignee(f))), why = mine ? null : "Only " + who + " (assigned) logs the outcome or moves the date.";
    var tip = function (t, x) { return why ? " disabled" + App.tipAttrs({ title: t + " is for " + who, text: why }) : ""; };
    return '<button class="btn btn-sm btn-primary" data-fout="' + f.id + '"' + tip("Log outcome") + ">Log outcome</button>" +
      '<button class="btn btn-sm" data-fres="' + f.id + '"' + tip("Reschedule") + ">Reschedule</button>" +
      (!mine && App.Followup.canClose(f) ? '<button class="btn btn-sm btn-ghost" data-fclose="' + f.id + '"' + App.tipAttrs({ title: "Close " + who + "'s follow-up", text: "Ends it with a reason (no outcome). " + who + " is notified. Use it when the follow-up is no longer needed." }) + ">Close</button>" : "");
  }
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function owners() {
    var ids = {}; App.fuVisible().forEach(function (f) { var a = App.fuAssignee(f); if (a) ids[a] = 1; });
    return D.users.filter(function (u) { return ids[u.id] && u.id !== me().id; }).map(function (u) { return [u.id, u.name]; });
  }
  function render() {
    if (S.who == null) S.who = App.fuDefaultWho();
    if (S.when == null) S.when = count("overdue") ? "overdue" : "today";
    var st = App.isDebug() ? (S.debug || "normal") : "normal", body = document.getElementById("rows");
    var types = App.fuStaffTypes().map(function (t) { return [t.name, t.name]; });   // Settings › Follow-up types, staff types (#174: system reasons are not types)
    var bar = document.getElementById("fuBar");
    bar.innerHTML =
      '<select class="input" id="fWho" aria-label="Owner">' + opts([["mine", "Assigned to me"], ["everyone", "Everyone I can see"]].concat(owners()), S.who) + "</select>" +
      '<select class="input" id="fBr" aria-label="Branch">' + opts([["", "All branches"]].concat(D.branches.filter(function (b) { return App.state.branchId === "all" || b.id === App.state.branchId; }).map(function (b) { return [b.id, b.name]; })), S.branch) + "</select>" +
      '<select class="input" id="fType" aria-label="Type">' + opts([["", "All types"]].concat(types), S.type) + "</select>" +
      '<select class="input" id="fKind" aria-label="Lead or client">' + opts([["", "Leads and clients"], ["Lead", "Leads"], ["Client", "Clients"]], S.kind) + "</select>" +
      ((S.who !== App.fuDefaultWho() || S.branch || S.type || S.kind) ? '<button class="btn btn-ghost" data-fclear>Clear all</button>' : "");
    bar.querySelectorAll("select").forEach(function (s) { App.enhanceSelect(s); });
    document.getElementById("fuCards").innerHTML = WHEN.map(function (w) {
      var n = count(w[0]), on = S.when === w[0];
      return '<button class="pipe-card' + (on ? " selected" : "") + (w[0] === "overdue" && n ? " attention" : "") + '" role="tab" aria-selected="' + on + '" data-fwhen="' + w[0] + '"><span class="count" data-fcount="' + w[0] + '">' + n + '</span><span class="label"><strong>' + w[1] + "</strong> · " + w[3] + "</span></button>";
    }).join("");
    var rows = list(), ns = S.when === "notset" ? notSet() : null, n = ns ? ns.length : rows.length;
    document.getElementById("fuSummary").innerHTML = n + " " + (ns ? (n === 1 ? "lead" : "leads") + " without a follow-up" : "open follow-up" + (n === 1 ? "" : "s")) + " · " + (S.who === "mine" ? "assigned to you" : S.who === "everyone" ? "everyone you can see" : esc(App.userName(S.who))) +
      ' · <a href="../tasks/index.html" data-to-tasks>Other tasks are on the Tasks page</a>';
    var head = document.querySelector("#fuTable thead tr");
    head.innerHTML = ns ? "<th>Person</th><th>Stage</th><th>Last activity</th><th>Owner</th><th>Last outcome</th><th></th>" : "<th>Person</th><th>Type</th><th>Due</th><th>Owner</th><th class=\"col-low\">Last outcome</th><th></th>";
    if (st === "loading") { body.innerHTML = [1, 2, 3, 4].map(function () { return '<tr class="skel-row"><td colspan="6"><div class="skeleton"></div></td></tr>'; }).join(""); return; }
    if (st === "error") { body.innerHTML = '<tr><td colspan="6"><div class="state">' + App.icon("alert") + "<h3>Couldn't load follow-ups</h3><p class=\"muted\">Please check your connection and try again.</p><button class=\"btn btn-primary\" data-fretry>Retry</button></div></td></tr>"; return; }
    if (st === "empty" || !n) {
      var filtered = S.branch || S.type || S.kind || S.who !== App.fuDefaultWho();
      body.innerHTML = '<tr><td colspan="6"><div class="state"><h3>' + (st === "empty" ? "No open follow-ups" : filtered ? "No results for these filters" : S.when === "overdue" ? "Nothing overdue" : S.when === "today" ? "Nothing due today" : S.when === "notset" ? "Every open lead has a follow-up" : "Nothing upcoming") + '</h3><p class="muted">' +
        (filtered ? '<button class="btn" data-fclear>Clear all filters</button>' : S.who === "mine" ? 'Pick "Everyone I can see" to see your team’s follow-ups.' : "New follow-ups show here as soon as they are set.") + "</p></div></td></tr>"; return;
    }
    if (ns) {
      body.innerHTML = ns.map(function (p) {
        return '<tr data-id="' + p.id + '" data-pid="' + p.id + '"><td><button class="link-btn" data-fopen="' + p.id + '"><strong>' + esc(p.name) + '</strong></button><div class="cell-sub">Lead · ' + esc(App.branchName(p.branchId)) + "</div></td>" +
          '<td><span class="badge">' + esc(p.stage) + '</span> <span class="badge badge-danger">No follow-up</span></td><td>' + esc(App.fmtShortWhen(p.lastActivityAt || p.createdAt)) + "</td><td>" + esc(App.userName(p.ownerUserId)) + "</td><td>" + lastOutcome(p.id) + "</td>" +
          '<td><div class="row-actions">' + (App.Followup.blockReason(p) ? "" : '<button class="btn btn-sm btn-primary" data-fadd="' + p.id + '">Add follow-up</button>') + "</div></td></tr>";
      }).join(""); return;
    }
    body.innerHTML = rows.map(function (f) {
      var p = App.byId(D.people, f.personId), s = App.followUpStatus(App.dueIso(f)), mine = App.Followup.isAssignee(f);
      return '<tr data-id="' + f.id + '" data-pid="' + p.id + '"><td><button class="link-btn" data-fopen="' + p.id + '"><strong>' + esc(p.name) + "</strong></button>" +
        '<div class="cell-sub"><span class="badge ' + (p.kind === "Client" ? "badge-success" : "badge-info") + '" data-fkind>' + (p.kind === "Client" ? "Client" : "Lead") + "</span> " + esc(App.branchName(p.branchId)) + "</div></td>" +
        "<td>" + esc(App.fuShow(f).type) + (App.fuShow(f).sub ? '<div class="cell-sub"' + (App.fuShow(f).system ? " data-fu-reason" : "") + ">" + esc(App.fuShow(f).sub) + "</div>" : "") + "</td>" +
        '<td><span class="badge ' + s.badge + '">' + esc(s.text) + '</span><div class="cell-sub">' + esc(App.fmtDue(f)) + "</div></td>" +
        "<td>" + esc(App.userName(App.fuAssignee(f))) + (f.bySystem ? '<div class="cell-sub">Made by the system</div>' : "") + "</td>" +
        '<td class="col-low">' + lastOutcome(p.id) + "</td>" +
        '<td><div class="row-actions">' + actions(f, p, mine) + "</div></td></tr>";
    }).join("");
  }
  document.addEventListener("change", function (e) {
    var id = e.target.id, map = { fWho: "who", fBr: "branch", fType: "type", fKind: "kind" }; if (!map[id]) return;
    S[map[id]] = e.target.value; render();
  });
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-fwhen]"))) { S.when = t.dataset.fwhen; render(); return; }
    if (e.target.closest("[data-fclear]")) { S.who = App.fuDefaultWho(); S.branch = S.type = S.kind = ""; render(); return; }
    if ((t = e.target.closest("[data-fout]"))) { App.Followup.openOutcome(t.dataset.fout); return; }
    if ((t = e.target.closest("[data-fres]"))) { App.Followup.reschedule(t.dataset.fres); return; }
    if ((t = e.target.closest("[data-fclose]"))) { App.Followup.close(t.dataset.fclose); return; }
    if ((t = e.target.closest("[data-fadd]"))) { App.Followup.openAdd(t.dataset.fadd); return; }
    if ((t = e.target.closest("[data-fopen]"))) { App.openProfile(t.dataset.fopen, { list: Array.prototype.map.call(document.querySelectorAll("#rows tr[data-pid]"), function (r) { return r.dataset.pid; }) }); return; }
    if ((t = e.target.closest("#rows tr[data-pid]")) && !e.target.closest("button, a")) { App.openProfile(t.dataset.pid, { list: Array.prototype.map.call(document.querySelectorAll("#rows tr[data-pid]"), function (r) { return r.dataset.pid; }) }); return; }
    if (e.target.closest("[data-fretry]")) { S.debug = "normal"; render(); return; }
    if ((t = e.target.closest("#debugBar [data-state]"))) { S.debug = t.dataset.state; render(); if (S.debug === "loading") setTimeout(function () { if (S.debug === "loading") { S.debug = "normal"; render(); } }, 900); }
  });
  document.addEventListener("DOMContentLoaded", function () { var b = document.getElementById("debugBar"); if (b) b.hidden = !App.isDebug(); render(); });
  document.addEventListener("mock:context", function () { S.who = null; render(); });   // View as: default follows the scope
  document.addEventListener("mock:data", render);
  App.FollowupsPage = { state: function () { return S; }, rows: list, count: count, notSet: notSet, set: function (o) { Object.assign(S, o); render(); } };
})();
