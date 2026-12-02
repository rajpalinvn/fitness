/* Follow-ups list (#137 H): every OPEN follow-up the viewer can see, soonest first.
   Filter "Whose": CM / RM / CEO default = Everyone, everyone else = Assigned to me. When: All / Overdue / Today / Upcoming.
   Row actions (max 3): Open · Log outcome (assignee) · Close (CM / RM / CEO on someone else's, own branch). */
(function () {
  var D = window.DUMMY, esc = App.esc;
  var S = { who: null, when: "all" };
  function managerView() { return ["CM", "RM", "CEO"].indexOf(App.roleShort(App.me())) > -1; }
  function defWho() { return managerView() ? "everyone" : "mine"; }
  function inBranch(p) { var b = App.state.branchId; return !b || b === "all" || p.branchId === b; }
  function canSee(p, f) {
    var me = App.me(); if (!me || !p) return false;
    if (App.fuAssignee(f) === me.id || p.ownerUserId === me.id) return true;
    var s = App.can("leads.view"); return s === "All" || (s === "Branch" && me.branchIds.indexOf(p.branchId) > -1);
  }
  function list() {
    var me = App.me();
    return D.followUps.filter(function (f) {
      var p = App.byId(D.people, f.personId);
      if (f.status !== "Open" || !p || !inBranch(p) || !canSee(p, f)) return false;
      if (S.who === "mine" && App.fuAssignee(f) !== me.id) return false;
      var st = App.followUpStatus(App.dueIso(f)).cls;
      return S.when === "all" || (S.when === "overdue" && st === "red") || (S.when === "today" && st === "amber") || (S.when === "upcoming" && st === "green");
    }).sort(function (a, b) { return new Date(App.dueIso(a)) - new Date(App.dueIso(b)); });
  }
  function render() {
    if (S.who == null) S.who = defWho();
    var st = App.isDebug() ? (S.debug || "normal") : "normal", rows = list(), body = document.getElementById("rows");
    document.getElementById("fuBar").innerHTML =
      '<div class="field"><label>Whose</label><div class="seg" role="radiogroup" aria-label="Whose follow-ups">' + [["mine", "Assigned to me"], ["everyone", "Everyone"]].map(function (x) {
        return '<button class="seg-btn' + (S.who === x[0] ? " active" : "") + '" role="radio" aria-checked="' + (S.who === x[0]) + '" data-fw="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="field"><label>When</label><div class="chips">' + [["all", "All"], ["overdue", "Overdue"], ["today", "Due today"], ["upcoming", "Upcoming"]].map(function (x) {
        return '<button class="chip' + (S.when === x[0] ? " selected" : "") + '" aria-pressed="' + (S.when === x[0]) + '" data-fwhen="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>";
    document.getElementById("fuSummary").textContent = rows.length + " open follow-up" + (rows.length === 1 ? "" : "s") + " · " + (S.who === "mine" ? "assigned to you" : "everyone you can see") +
      (managerView() ? "" : "") ;
    if (st === "loading") { body.innerHTML = [1, 2, 3, 4].map(function () { return '<tr class="skel-row"><td colspan="5"><div class="skeleton"></div></td></tr>'; }).join(""); return; }
    if (st === "error") { body.innerHTML = '<tr><td colspan="5"><div class="state">' + App.icon("alert") + "<h3>Couldn't load follow-ups</h3><button class=\"btn\" data-fretry>Retry</button></div></td></tr>"; return; }
    if (st === "empty" || !rows.length) {
      body.innerHTML = '<tr><td colspan="5"><div class="state"><h3>' + (st === "empty" || S.when === "all" ? "No open follow-ups" : "Nothing here") + '</h3><p class="muted">' +
        (S.who === "mine" ? 'Try "Everyone" to see your team’s follow-ups.' : "New follow-ups show here as soon as they are set.") + "</p></div></td></tr>"; return;
    }
    body.innerHTML = rows.map(function (f) {
      var p = App.byId(D.people, f.personId), s = App.followUpStatus(App.dueIso(f));
      return '<tr data-id="' + f.id + '"><td><button class="link-btn" data-fopen="' + p.id + '"><strong>' + esc(p.name) + "</strong></button>" +
        '<div class="cell-sub">' + (p.kind === "Client" ? "Client" : "Lead") + " · " + esc(App.branchName(p.branchId)) + "</div></td>" +
        "<td>" + esc(f.type) + (f.note ? '<div class="cell-sub">' + esc(f.note) + "</div>" : "") + "</td>" +
        '<td><span class="badge ' + s.badge + '">' + esc(s.text) + '</span><div class="cell-sub">' + esc(App.fmtDue(f)) + "</div></td>" +
        "<td>" + esc(App.userName(App.fuAssignee(f))) + (f.bySystem ? '<div class="cell-sub">Made by the system</div>' : "") + "</td>" +
        '<td class="row-actions">' + (App.Followup.isAssignee(f) ? '<button class="btn btn-sm btn-primary" data-fout="' + f.id + '">Log outcome</button>' : "") +
          (App.Followup.canClose(f) ? '<button class="btn btn-sm" data-fclose="' + f.id + '">Close</button>' : "") +
          '<button class="btn btn-sm btn-ghost" data-fopen="' + p.id + '">Open</button></td></tr>';
    }).join("");
  }
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-fw]"))) { S.who = t.dataset.fw; render(); return; }
    if ((t = e.target.closest("[data-fwhen]"))) { S.when = t.dataset.fwhen; render(); return; }
    if ((t = e.target.closest("[data-fout]"))) { App.Followup.openOutcome(t.dataset.fout); return; }
    if ((t = e.target.closest("[data-fclose]"))) { App.Followup.close(t.dataset.fclose); return; }
    if ((t = e.target.closest("[data-fopen]"))) { App.openProfile(t.dataset.fopen); return; }
    if (e.target.closest("[data-fretry]")) { S.debug = "normal"; render(); return; }
    if ((t = e.target.closest("#debugBar [data-state]"))) { S.debug = t.dataset.state; render(); if (S.debug === "loading") setTimeout(function () { if (S.debug === "loading") { S.debug = "normal"; render(); } }, 900); }
  });
  document.addEventListener("DOMContentLoaded", function () { var b = document.getElementById("debugBar"); if (b) b.hidden = !App.isDebug(); render(); });
  document.addEventListener("mock:context", function () { S.who = null; render(); });   // View as: default follows the role
  document.addEventListener("mock:data", render);
  App.FollowupsPage = { state: function () { return S; }, rows: list };
})();
