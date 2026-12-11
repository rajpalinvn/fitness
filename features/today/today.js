/* Today: the first screen staff see every day (decisions #22, #24, #61–#63).
   Sections: Overdue or not set · Due today · My open tasks · Unassigned leads (New / Released) ·
   Transferred in · needs follow-up person · Quotes to bill · Ownership requests · Trial approvals pending · Clients with pending items.
   Each: count, up to 5 rows, ONE main action per row, "View all". Uses the shared flows only. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon;
  var MAX = 5, PRI = { Critical: 0, High: 1, Medium: 2, Low: 3 }, PRI_BADGE = { Critical: "badge-danger", High: "badge-warning", Medium: "badge-info", Low: "" };
  var state = "normal";

  function role() { return App.state.role; }
  function me() { return App.demoUser(); }
  // Access = the Roles & permissions grid (#96): leads.view, leads.assign + leads.viewUnassigned, clients.view.
  function leadsRole() { return App.can("leads.view") !== "None"; }
  function managerView() { return App.can("leads.view") !== "Own"; }   // owner shown when the user sees other people's leads
  function inTopBranch(p) { var b = App.state.branchId; return !b || b === "all" || p.branchId === b; }
  function daysAgo(iso) { var d = -App.daysFromToday(iso); return d === 1 ? "1 day" : d + " days"; }

  // ---------- data per section (same helpers as the sidebar badges, so numbers always match) ----------
  function releasing() {
    if (!leadsRole()) return [];
    return App.visibleLeads(App.state.branchId).filter(function (p) { var i = App.Release.info(p); return i && i.inactive && i.warn; });   // one rule with the Leads filter (#122)
  }
  function attention() {
    if (!leadsRole()) return [];
    // #173: client follow-ups that are overdue need attention too (one row per client, the oldest one)
    var seen = {}, cl = App.fuVisible().filter(function (f) { var p = App.byId(D.people, f.personId); return p.kind === "Client" && App.fuWhen(f) === "overdue"; })
      .sort(function (a, b) { return new Date(App.dueIso(a)) - new Date(App.dueIso(b)); })
      .filter(function (f) { if (seen[f.personId]) return false; seen[f.personId] = 1; return true; }).map(function (f) { return { p: App.byId(D.people, f.personId), f: f }; });
    return App.visibleLeads(App.state.branchId).filter(App.needsAttention).map(function (p) { return { p: p, f: App.nextFollowUp(p.id) }; }).concat(cl)
      .sort(function (a, b) {
        if (a.f && b.f) return new Date(App.dueIso(a.f)) - new Date(App.dueIso(b.f));
        if (a.f || b.f) return a.f ? -1 : 1;
        return new Date(a.p.createdAt) - new Date(b.p.createdAt);
      });
  }
  function dueToday() {
    if (!leadsRole()) return [];
    return App.fuVisible().filter(function (f) { return App.fuWhen(f) === "today"; })   // #173: leads AND clients
      .sort(function (a, b) { return (a.dueTime ? 0 : 1) - (b.dueTime ? 0 : 1) || new Date(App.dueIso(a)) - new Date(App.dueIso(b)); })
      .map(function (f) { return { f: f, p: App.byId(D.people, f.personId) }; });
  }
  // #173: My open tasks = the Tasks page "My tasks" Open + Late (onboarding, intro session, assessment, manual), late first
  function myTasks() {
    var u = me(); if (!u) return [];
    if (App.Tasks) return App.Tasks.mine().filter(function (t) { return t.status !== "Done"; })
      .sort(function (a, b) { return (a.status === "Late" ? 0 : 1) - (b.status === "Late" ? 0 : 1) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0); });
    return D.workTasks.filter(function (t) { return t.status === "Open" && t.assignedUserId === u.id; })
      .sort(function (a, b) {
        var oa = App.daysFromToday(a.dueAt) < 0 ? 0 : 1, ob = App.daysFromToday(b.dueAt) < 0 ? 0 : 1;
        return oa - ob || PRI[a.priority] - PRI[b.priority] || new Date(a.dueAt) - new Date(b.dueAt);
      });
  }
  // Unassigned (#100): visibility = grid row leads.viewUnassigned; reason New / Released; action Take (leads.take) or Assign (leads.assign).
  function unassignedRole() { return App.can("leads.viewUnassigned") !== "None"; }
  function unassigned() {
    if (!unassignedRole()) return [];
    return App.visibleLeads(App.state.branchId).filter(function (p) { return !p.ownerUserId && p.stage !== "Lost"; })
      .sort(function (a, b) { return new Date(b.releasedAt || b.createdAt) - new Date(a.releasedAt || a.createdAt); });
  }
  // Transferred in (#98, L13): the new branch's CM (leads.assign at Branch or higher; RM / CEO by scope) picks the follow-up person.
  function transferRole() { var s = App.can("leads.assign"); return s === "Branch" || s === "All"; }
  function transferred() {
    if (!transferRole()) return [];
    return App.visibleLeads(App.state.branchId).filter(function (p) { return p.transferredIn && App.Lead.canPick(p); })
      .sort(function (a, b) { return new Date(a.transferredIn.at) - new Date(b.transferredIn.at); });
  }
  function pendingRole() { return App.can("clients.view") !== "None"; }
  // PT quote requests (#111): for pt.quote users, the open requests asked from ME.
  function quoteRole() { return App.can("pt.quote") !== "None"; }
  function quoteReqs() { var u = me(); return quoteRole() && u ? D.quoteRequests.filter(function (r) { return r.status === "Open" && r.askedUserId === u.id; }) : []; }
  // Quotes to bill (#136 3): open PT quotes on MY leads / clients, soonest expiry first.
  function billRole() { return App.can("sales.sellFromQuote") === true; }
  function toBill() { return billRole() ? App.Quote.toBill().filter(function (x) { return inTopBranch(x.p); }) : []; }
  // Ownership requests (#136 4): Ask to own requests I can approve (leads.assign of the requester's branch).
  function ownRole() { var s = App.can("leads.assign"); return s === "Branch" || s === "All"; }
  function ownReqs() { return ownRole() ? App.Cross.ownForMe() : []; }
  function approvalsRole() { return App.can("trials.approve") !== "None"; }
  function approvals() { return approvalsRole() ? App.Trial.pendingApprovals().filter(function (x) { return inTopBranch(x.p); }) : []; }
  function renewals() {
    if (!pendingRole()) return [];
    return App.visibleClients(App.state.branchId).filter(function (p) { var s = App.Renew.status(p); return s && (s.key === "renewal" || s.key === "expired") && App.Renew.can(p); })
      .sort(function (a, b) { return new Date(a.membership.end) - new Date(b.membership.end); });
  }
  function pending() {
    if (!pendingRole()) return [];
    return App.visibleClients(App.state.branchId).filter(function (p) { return App.profilePending(p).length; })
      .sort(function (a, b) { return new Date(a.joinedAt) - new Date(b.joinedAt); })
      .map(function (p) { return { p: p, items: App.profilePending(p) }; });
  }

  // ---------- #140 C: MXM sections (pt.quote users) ----------
  function ptPeople() { return D.people.filter(function (p) { return inTopBranch(p) && App.scopeAllows("pt.quote", p, { strictOwn: true }); }); }
  function ptInterest() {
    var u = me(); if (!quoteRole() || !u) return [];
    var mineOrBranch = D.ptInterests.filter(function (i) { var p = App.byId(D.people, i.personId); return i.status === "Open" && p && inTopBranch(p) && (i.toUserId === u.id || App.scopeAllows("pt.quote", p, { strictOwn: true })); });
    return mineOrBranch.sort(function (a, b) { return new Date(b.at) - new Date(a.at); }).map(function (i) {
      var d = -App.daysFromToday(i.at); return { i: i, p: App.byId(D.people, i.personId), grp: d <= 0 ? "Today" : d === 1 ? "Yesterday" : "Pending" }; });
  }
  function roundsWith(st) { return quoteRole() ? ptPeople().map(function (p) { var a = App.Assess.open(p); return a && st.indexOf(a.status) > -1 ? { p: p, a: a } : null; }).filter(Boolean) : []; }
  function assessToDo() { return quoteRole() ? ptPeople().filter(function (p) { return p.kind === "Client" && App.Assess.work(p) === "reassess" && !App.PT.openInterest(p.id); }) : []; }
  function trialsToday() {
    if (!quoteRole()) return [];
    var out = [], today = App.todayIso();
    ptPeople().forEach(function (p) { (p.trials || []).forEach(function (t) {
      if (t.type !== "PT" || App.Trial.isEnded(t) && !App.PT.logOf(t, today)) return;
      App.PT.trialDays(t).forEach(function (d, i) { if (d.date === today) out.push({ p: p, t: t, d: d, n: i + 1, of: App.PT.trialDays(t).length, log: App.PT.logOf(t, today) }); });
    }); });
    return out.sort(function (a, b) { return (a.d.slot || "") < (b.d.slot || "") ? -1 : 1; });
  }
  function quotesExpiring() {
    if (!quoteRole()) return [];
    return D.ptQuotes.filter(function (q) { var p = App.byId(D.people, q.personId); return q.status === "Open" && p && inTopBranch(p) && App.scopeAllows("pt.quote", p, { strictOwn: true }) && App.daysFromToday(q.validTill + "T12:00:00") <= 2; })
      .sort(function (a, b) { return a.validTill < b.validTill ? -1 : 1; }).map(function (q) { return { q: q, p: App.byId(D.people, q.personId) }; });
  }
  function sessionIssues() { return quoteRole() ? App.PT.disputes().map(function (s) { return { s: s, p: App.byId(D.people, s.personId) }; }).concat(App.PT.pinLocks().map(function (s) { return { s: s, p: App.byId(D.people, s.personId), lock: true }; })).concat(App.PT.dayPinLocks().map(function (x) { return { s: { id: x.t.id, date: x.date, time: (App.PT.trialDays(x.t).filter(function (d) { return d.date === x.date; })[0] || {}).slot || "", trainerUserId: x.t.trainerUserId, pinFails: x.t.dayPins[x.date].fails }, p: x.p, lock: true, day: x.date, trial: x.t.id }; })).filter(function (x) { return inTopBranch(x.p) && App.scopeAllows("pt.quote", x.p, { strictOwn: true }); }) : []; }
  // ---------- #161 / #162 Release 2: Assessments (MXM / CM / RM / CEO) and late Onboarding items (SE) ----------
  function asMgr() { var v = App.can("assessment.work"); return !!App.Assessment && (v === "Branch" || v === "All"); }
  function assessList() {
    if (!asMgr()) return [];
    return D.assessments.filter(function (r) { var p = App.byId(D.people, r.personId); return r.status !== "Closed" && p && inTopBranch(p) && App.Assessment.manager(p) && (r.status === "InProgress" || r.dueDate <= App.todayIso()); })
      .sort(function (a, b) { return (App.Assessment.overdue(b) ? 1 : 0) - (App.Assessment.overdue(a) ? 1 : 0) || (a.dueDate < b.dueDate ? -1 : 1); });
  }
  function obLate() { var u = me(); return App.Onboarding && u && App.state.role === "Sales Executive" ? App.Onboarding.lateFor(u, "SE").filter(function (x) { return inTopBranch(x.p); }) : []; }
  // #167 My shift (cash drawer): the person holding the cash closes their shift here or on Collections.
  function myShift() { var C = App.Cash; if (!C || !C.can() || !C.myBranch()) return []; var sh = C.openShift(C.myBranch()) || C.ensure(); return sh ? [C.live(sh)] : []; }
  var R2_SECTIONS = [
    { k: "shift", area: "m", t: "My shift", ic: "collections", tone: "amber", get: myShift, words: "close it when you hand over the cash", show: function () { return !!App.Cash && App.Cash.can() && !!App.Cash.myBranch(); },
      empty: "No open shift", allToast: "Collections › Cash drawer shows every shift of the day",
      row: function (s) {
        return row({ title: "Shift since " + esc(App.fmtTime(s.startAt)) + ' <span class="muted">· ' + esc(App.branchName(s.branchId)) + "</span>", sub: "Opening " + App.fmtMoney(s.opening) + " · cash in " + App.fmtMoney(s.cashIn) + " · expected " + App.fmtMoney(s.expected),
          status: '<span class="badge badge-info">Open</span>', action: btn("shiftclose", "Close my shift", {}) });
      } },
    { k: "assess", area: "m", t: "Assessments", ic: "assessments", tone: "amber", get: assessList, words: "due or in progress", show: asMgr,
      empty: "No assessment due", all: "../assessments/index.html",
      row: function (r) {
        var p = App.byId(D.people, r.personId);
        return row({ open: p.id, title: esc(p.name), sub: '<span' + (App.Assessment.overdue(r) ? ' class="text-danger"' : "") + ">" + esc(App.Assessment.detail(r)) + "</span>",
          status: App.Assessment.badge(r), action: btn("asWork", r.status === "Due" ? "Start" : "Continue", { id: r.id }) });
      } },
    { k: "onboard", area: "m", t: "Onboarding late", ic: "onboarding", tone: "red", get: obLate, words: "checklist items past their day",
      show: function () { return !!App.Onboarding && App.state.role === "Sales Executive"; }, empty: "No onboarding item late", allToast: "Late items of your own clients are all listed here",
      row: function (x) {
        return row({ open: x.p.id, tab: "tasks", title: esc(x.p.name), sub: "Onboarding · " + esc(x.x.i.name) + " · due " + esc(App.fmtIsoDate(x.x.due)), status: '<span class="badge badge-danger">Late</span>', action: btn("obopen", "Open checklist", { p: x.p.id }, false) });
      } }
  ];
  var PT_SECTIONS = [
    { k: "ptint", area: "m", t: "PT interest", ic: "user", tone: "amber", get: ptInterest, words: "from Sales · book a trial or decline", show: quoteRole,
      empty: "No PT interest waiting", allToast: "All open PT interest for your branch is listed here",
      row: function (x, i, list) {
        var head = i === 0 || list[i - 1].grp !== x.grp ? '<li class="today-grp" data-grp="' + x.grp + '">' + x.grp + "</li>" : "";
        return head + row({ open: x.p.id, title: esc(x.p.name) + ' <span class="muted">· ' + (x.p.kind === "Client" ? "Client" : "Lead") + "</span>",
          sub: esc(x.i.how) + " · prefers " + esc(x.i.time) + " · from " + esc(App.userTag(x.i.byUserId)) + '<div class="cell-sub">“' + esc(x.i.remark) + "”</div>",
          status: '<span class="badge ' + (x.grp === "Pending" ? "badge-warning" : "badge-info") + '" data-age>' + (x.grp === "Pending" ? "Waiting " + esc(App.PTUI.ageText(x.i.at)) : x.grp) + "</span>",
          action: btn("pttrial", "Book PT trial", { p: x.p.id }) });
      } },
    { k: "ptassess", area: "m", t: "PT trials", ic: "calendar", tone: "amber", get: assessToDo, words: "PT trial again due", show: quoteRole,
      empty: "No PT trials due again", all: "../clients/index.html",
      row: function (p) {
        var last = App.Assess.last(p);
        return row({ open: p.id, title: esc(p.name), sub: (last ? esc(last.label) + " · " + esc(App.Assess.STATUS[last.status][1]) + (last.endAt ? " · " + esc(App.fmtIsoDate(last.endAt.slice(0, 10))) : "") : "PT ended, not renewed") + " · " + esc(App.branchName(p.branchId)),
          status: '<span class="badge badge-warning">PT trial again due</span>', action: btn("pttrial", "Book PT trial", { p: p.id }) });
      } },
    { k: "pttrials", area: "m", t: "Trials today", ic: "clock", tone: "amber", get: trialsToday, words: "PT trial days today", show: quoteRole,
      empty: "No PT trial today", expand: true,   // #147: "View all" only when more than 5; it opens the full list in place
      row: function (x) {
        return row({ open: x.p.id, title: esc(x.p.name) + ' <span class="muted">· ' + esc(x.d.slot ? App.PT.timeText(x.d.slot) : "any time") + "</span>",
          sub: "Day " + x.n + " of " + x.of + " · trainer " + esc(App.userTag(x.t.trainerUserId)) + " · " + esc(x.t.package),
          status: x.log ? (x.log.attended ? '<span class="badge badge-success">Attended</span>' : '<span class="badge badge-danger">Not attended</span>') : '<span class="badge badge-info">Not logged yet</span>', action: "" });
      } },
    { k: "ptforms", area: "m", t: "Forms pending", ic: "note", tone: "amber", get: function () { return roundsWith(["FormPending"]); }, words: "trial over, fitness form missing", show: quoteRole,
      empty: "No forms pending",
      row: function (x) {
        return row({ open: x.p.id, title: esc(x.p.name), sub: esc(x.a.label) + " · trial with " + esc(App.userTag(x.a.trial.trainerUserId)) + " ended " + esc(App.fmtIsoDate(x.a.trial.to.slice(0, 10))),
          status: '<span class="badge badge-warning">Form pending</span>', action: btn("ptform", "Fill form", { p: x.p.id }) });
      } },
    { k: "ptready", area: "m", t: "Ready to quote", ic: "note", tone: "amber", get: function () { return roundsWith(["Assessed"]); }, words: "form done, no quote yet", show: quoteRole,
      empty: "Nothing ready to quote",
      row: function (x) {
        var f = App.PT.formOf(x.p, x.a.n);
        return row({ open: x.p.id, title: esc(x.p.name), sub: esc(x.a.label) + " · " + esc(f.goals.join(", ")) + (f.suggestPackageId ? " · suggests " + esc(App.byId(D.packages, f.suggestPackageId).name) : ""),
          status: '<span class="badge badge-info">Form done</span>', action: btn("quote", "Create quote", { p: x.p.id }) });
      } },
    { k: "ptexp", area: "m", t: "Quotes expiring", ic: "clock", tone: "red", get: quotesExpiring, words: "valid for 2 days or less · no extension", show: quoteRole,
      empty: "No quote expiring soon",
      row: function (x) {
        var left = App.daysFromToday(x.q.validTill + "T12:00:00");
        return row({ open: x.p.id, title: esc(x.p.name), sub: esc(x.q.package) + " · " + App.fmtMoney(App.Quote.money(x.q).final) + " · owner " + esc(x.p.ownerUserId ? App.userTag(x.p.ownerUserId) : "Unassigned"),
          status: '<span class="badge badge-danger" data-valid-till>' + (left <= 0 ? "Expires today" : left === 1 ? "Expires tomorrow" : "Expires in " + left + " days") + "</span>", action: "" });
      } },
    { k: "ptissues", area: "m", t: "PT session issues", ic: "alert", tone: "red", get: sessionIssues, words: "\"I was there\" / trainer didn't come / PIN locked", show: quoteRole,
      empty: "No session issues",
      row: function (x) {
        if (x.lock) return row({ open: x.p.id, tab: "membership", title: esc(x.p.name) + ' <span class="muted">· ' + esc(App.fmtIsoDate(x.s.date)) + (x.s.time ? " " + esc(App.PT.timeText(x.s.time)) : "") + "</span>",
          sub: (x.day ? "Trial day · " : "") + "Trainer " + esc(App.userTag(x.s.trainerUserId)) + " · wrong PIN " + (x.s.pinFails || 0) + " times", status: '<span class="badge badge-danger" data-pin-locked>PIN locked</span>', action: x.day ? btn("ptunlockday", "Unlock", { t: x.trial, d: x.day }) : btn("ptunlock", "Unlock", { s: x.s.id }) });
        return row({ open: x.p.id, tab: "membership", title: esc(x.p.name) + ' <span class="muted">· ' + esc(App.fmtIsoDate(x.s.date)) + " " + esc(App.PT.timeText(x.s.time)) + "</span>",
          sub: "Trainer " + esc(App.userTag(x.s.trainerUserId)) + " · " + (x.s.dispute.kind === "wasThere" ? "client says \"I was there\"" : "client says the trainer didn't come"),
          status: App.PT.badge(x.s), action: btn("ptdecide", "Decide", { s: x.s.id }) });
      } }
  ];

  // ---------- rows ----------
  function row(opts) {
    return '<li class="today-row' + (opts.open ? " clickable" : "") + '"' + (opts.open ? ' data-open="' + opts.open + '"' + (opts.tab ? ' data-tab="' + opts.tab + '"' : "") : "") + ">" +
      '<div class="tr-main"><div class="tr-title">' + opts.title + '</div><div class="cell-sub">' + opts.sub + "</div></div>" +
      '<div class="tr-status">' + (opts.status || "") + "</div>" +
      '<div class="tr-action">' + opts.action + "</div></li>";
  }
  function btn(act, label, data, primary) {
    return '<button class="btn btn-sm' + (primary === false ? "" : " btn-primary") + '" data-act="' + act + '"' +
      Object.keys(data).map(function (k) { return " data-" + k + '="' + esc(data[k]) + '"'; }).join("") + ">" + esc(label) + "</button>";
  }
  function ownerBit(p) { return managerView() ? " · " + esc(p.ownerUserId ? App.firstName(App.byId(D.users, p.ownerUserId)) : "Unassigned") : ""; }

  var SECTIONS = [
    { k: "attention", area: "a", t: "Overdue or not set", ic: "flag", tone: "red", get: attention, words: "need a follow-up",
      empty: "All caught up · every lead has a follow-up on time", all: "../leads/index.html?view=attention",
      row: function (x) {
        var p = x.p, f = x.f;
        return row({ open: p.id, title: esc(p.name) + (p.synced ? ' <span class="badge badge-info">Meta</span>' : "") + " " + App.ownershipBadges(p, { noUnassigned: true }),
          sub: (f ? esc(App.fuShow(f).type) + (App.fuShow(f).system ? " · " + esc(App.fuShow(f).reason) : "") + " · due " + esc(App.fmtDue(f)) : "Lead from " + esc(p.source) + " · " + esc(App.branchName(p.branchId))) + ownerBit(p),
          status: f ? '<span class="badge badge-danger">Overdue · ' + daysAgo(App.dueIso(f)) + "</span>" : '<span class="badge badge-danger">No follow-up set</span>',
          action: f ? btn("outcome", "Log outcome", { f: f.id }) : !p.ownerUserId && p.kind === "Lead"
            ? (App.scopeAllows("leads.assign", p, { strictOwn: true }) ? btn("assign", "Assign", { p: p.id }) : App.Lead.canTake(p) ? btn("take", "Take this lead", { p: p.id }) : "")   // #120: as the Unassigned section
            : btn("addfu", "Add follow-up", { p: p.id }) });
      } },
    { k: "today", area: "t", t: "Due today", ic: "clock", tone: "amber", get: dueToday, words: "follow-ups to do",
      empty: "Nothing due today", all: "../leads/index.html?follow=Due%20today",
      row: function (x) {
        return row({ open: x.p.id, title: esc(x.p.name), sub: esc(App.fuShow(x.f).label) + ownerBit(x.p),
          status: '<span class="badge badge-warning">' + (x.f.dueTime ? esc(App.fmtTime(App.dueIso(x.f))) : "Any time") + "</span>",
          action: btn("outcome", "Log outcome", { f: x.f.id }) });
      } },
    { k: "tasks", area: "k", t: "My open tasks", ic: "tasks", tone: "neutral", get: myTasks, words: "assigned to you",
      empty: "No open tasks", all: "../tasks/index.html",
      row: function (t) {
        if (t.kind) {   // #173 shared task (App.Tasks)
          var pp = t.personId && App.byId(D.people, t.personId);
          return row({ open: pp ? pp.id : null, tab: "tasks", title: '<span class="badge">' + esc(App.Tasks.KINDS[t.kind]) + "</span> " + esc(t.title),
            sub: (pp ? esc(pp.name) + " · " : "") + "due " + esc(App.fmtIsoDate(t.due)) + (t.sub ? " · " + esc(t.sub) : ""),
            status: t.status === "Late" ? '<span class="badge badge-danger">Late</span>' : '<span class="badge badge-info">Open</span>',
            action: t.kind === "manual" ? btn("done", "Mark done", { t: t.ref }, false) : btn("tkopen", t.kind === "assessment" ? "Continue" : "Open", { t: t.id }, false) });
        }
        var p = t.personId && App.byId(D.people, t.personId), over = App.daysFromToday(t.dueAt) < 0;
        return row({ open: p ? p.id : null, tab: "tasks", title: esc(t.title),
          sub: (p ? esc(p.name) + " · " : "") + "due " + esc(App.fmtShortWhen(t.dueAt)) + ", " + esc(App.fmtTime(t.dueAt)),
          status: (over ? '<span class="badge badge-danger">Overdue</span> ' : "") + '<span class="badge ' + PRI_BADGE[t.priority] + '">' + esc(t.priority) + "</span>",
          action: btn("done", "Mark done", { t: t.id }, false) });
      } },
    { k: "unassigned", area: "u", t: "Unassigned leads", ic: "user", tone: "amber", get: unassigned, words: "without an owner (New / Released)",
      empty: "Every lead has an owner", all: "../leads/index.html?owner=none", show: unassignedRole,
      row: function (p) {
        // Q36 (#103): "Assign" for users with leads.assign; "Take this lead" only for users with leads.take but not leads.assign.
        var rel = p.unassignedReason === "Released", act = App.scopeAllows("leads.assign", p, { strictOwn: true }) ? btn("assign", "Assign", { p: p.id })
          : App.Lead.canTake(p) ? btn("take", "Take this lead", { p: p.id }) : "";
        return row({ open: p.id, title: esc(p.name) + (p.synced ? ' <span class="badge badge-info">Meta</span>' : ""),
          sub: esc(p.source) + " · " + esc(App.branchName(p.branchId)) + (rel ? " · released " + esc(App.fmtShortWhen(p.releasedAt)) : " · received " + esc(App.fmtShortWhen(p.createdAt)) + ", " + esc(App.fmtTime(p.createdAt))),
          status: '<span class="badge badge-warning">Unassigned · ' + esc(p.unassignedReason || "New") + "</span>", action: act });
      } },
    // Releasing soon (#121, #122): my visible leads inside the release-warning window (same rule as the Leads "Releasing" filter). Add follow-up resets the clock.
    { k: "releasing", area: "r", t: "Releasing soon", ic: "clock", tone: "amber", get: releasing, words: "add a follow-up to keep them",
      empty: "No lead is releasing soon", all: "../leads/index.html?view=releasing", show: leadsRole,
      row: function (p) {
        var f = App.nextFollowUp(p.id);
        return row({ open: p.id, title: esc(p.name), sub: (f ? esc(f.type) + " · due " + esc(App.fmtDue(f)) : "No follow-up set") + ownerBit(p),
          status: '<span class="badge badge-warning">' + esc(App.Release.badgeText(App.Release.info(p))) + "</span>", action: btn("addfu", "Add follow-up", { p: p.id }) });
      } },
    // Renewals due (#129): clients whose membership is renewal due or expired (still counted in renewals) that I can renew.
    { k: "renewals", area: "n", t: "Renewals due", ic: "refresh", tone: "amber", get: renewals, words: "renew or buy the next membership in advance",
      empty: "No renewals due", all: "../clients/index.html?view=renewal", show: pendingRole,
      row: function (p) {
        var s = App.Renew.status(p);
        return row({ open: p.id, tab: "membership", title: esc(p.name) + ' <span class="muted">· ' + esc(p.clientNo) + "</span>",
          sub: esc(p.membership.package) + " · ends " + esc(App.fmtDate(p.membership.end)) + " · " + esc(App.branchName(p.branchId)),
          status: '<span class="badge ' + s.badge + '">' + (s.key === "expired" ? "Expired" : "Renewal due · " + (s.left === 0 ? "today" : s.left + (s.left === 1 ? " day" : " days"))) + "</span>",
          action: btn("renew", App.Renew.label(p), { p: p.id }) });
      } },
    { k: "transferred", area: "x", t: "Transferred in · needs follow-up person", ic: "swap", tone: "amber", get: transferred, words: "moved to your branch",
      empty: "No transferred leads waiting", all: "../leads/index.html?view=transferred", show: transferRole,
      row: function (p) {
        var t = p.transferredIn;
        return row({ open: p.id, title: esc(p.name),
          sub: "From " + esc(App.branchName(t.from)) + " → " + esc(App.branchName(p.branchId)) + " · by " + esc(App.firstName(App.byId(D.users, t.by))) + " · owner " + esc(App.firstName(App.byId(D.users, p.ownerUserId))),
          status: '<span class="badge badge-warning">Transferred in</span>', action: btn("pick", "Pick person", { p: p.id }) });
      } },
    { k: "quotes", area: "q", t: "PT quote requests", ic: "note", tone: "amber", get: quoteReqs, words: "asked from you", show: quoteRole,
      empty: "No PT quote requests", allToast: "All requests asked from you are listed here",
      row: function (r) {
        var p = App.byId(D.people, r.personId);
        return row({ open: p.id, title: esc(p.name) + ' <span class="muted">· ' + esc(p.stage) + "</span>",
          sub: "From " + esc(App.firstName(App.byId(D.users, r.byUserId))) + " · " + esc(App.fmtShortWhen(r.at)) + " · " + esc(App.branchName(p.branchId)) + '<div class="cell-sub">“' + esc(r.note) + "”</div>",
          status: '<span class="badge badge-warning">Quote requested</span>', action: App.Quote.canCreate(p) ? btn("quote", "Create quote", { p: p.id }) : "" });
      } },
    { k: "tobill", area: "b", t: "Quotes to bill", ic: "note", tone: "amber", get: toBill, words: "PT quotes on your leads / clients", show: billRole,
      empty: "No quotes to bill", allToast: "All open quotes on your leads and clients are listed here",
      row: function (x) {
        var q = x.q, p = x.p, mo = App.Quote.money(q), left = App.daysFromToday(q.validTill + "T12:00:00");
        var a = App.Assess.list(p).filter(function (r) { return r.quotes.indexOf(q) > -1; })[0];
        return row({ open: p.id, title: esc(p.name) + ' <span class="muted">· ' + (p.kind === "Client" ? "Client" : "Lead") + "</span>",
          sub: esc(q.package) + " · " + App.fmtMoney(mo.final) + " · trainer " + esc(App.firstName(App.byId(D.users, q.trainerUserId))) + (a ? " · " + esc(a.label) : "") + " · " + esc(App.branchName(p.branchId)),
          status: '<span class="badge ' + (left <= 1 ? "badge-danger" : "badge-warning") + '" data-valid-till>Valid till ' + esc(App.fmtIsoDate(q.validTill)) + "</span>",
          action: btn("bill", p.kind === "Client" ? "Buy PT" : "Convert", { p: p.id }) });
      } },
    { k: "ownreq", area: "o", t: "Ownership requests", ic: "user", tone: "amber", get: ownReqs, words: "Ask to own · approve or reject", show: ownRole,
      empty: "No ownership requests", allToast: "All requests you can decide are listed here",
      row: function (x) {
        var r = x.r, p = x.p;
        return row({ open: p.id, title: esc(p.name) + ' <span class="muted">· ' + esc(App.branchName(p.branchId)) + "</span>",
          sub: esc(App.firstName(App.byId(D.users, r.byUserId))) + " (" + esc(App.branchName(r.branchId)) + ") asks to own · now " + esc(p.ownerUserId ? App.firstName(App.byId(D.users, p.ownerUserId)) : "Unassigned") + " · " + esc(App.fmtShortWhen(r.at)),
          status: '<span class="badge badge-warning">Waiting for approval</span>', action: btn("ownrev", "Review", { r: r.id }) });
      } },
    // Flagged payments (#117): duplicate payment references, for the people the "Duplicate payment reference" rule notifies.
    { k: "flagged", area: "f", t: "Flagged payments", ic: "alert", tone: "red", get: function () { return App.PayRef.flaggedForMe(); }, words: "duplicate references", show: function () { return ruleOn(); },
      empty: "No flagged payments", allToast: "All flagged payments are listed here",
      row: function (x) {
        var d = x.r.dup, other = App.byId(D.people, d.personId);
        return row({ open: x.p.id, tab: "membership", title: esc(x.p.name) + ' <span class="muted">· ' + App.fmtMoney(x.r.amount) + "</span>",
          sub: esc(x.r.method) + " " + esc(x.r.ref) + " · receipt " + esc(x.no) + '<div class="cell-sub">Used before: ' + esc(d.usedAt ? App.fmtDay(d.usedAt) + " in " : "") + esc(other ? other.name : "—") + "'s payment (" + esc(d.usedOn) + ")</div>" +
            '<div class="cell-sub">' + esc(App.userName(d.by)) + " · reason: “" + esc(d.reason) + "”</div>",
          status: '<span class="badge badge-danger">Duplicate reference</span>', action: btn("payrev", "Mark reviewed", { p: x.p.id, no: x.no }) });
      } },
    // Complimentary sales (#141): free accessory or free key fob, for CM / RM of the branch to acknowledge.
    { k: "comp", area: "f", t: "Complimentary to acknowledge", ic: "alert", tone: "amber", get: function () { return App.Comp.forMe(); }, words: "free accessory or key fob", show: function () { return App.Comp.roleOk(); },
      empty: "No complimentary sales to acknowledge", allToast: "All complimentary sales are listed here",
      row: function (x) {
        return row({ open: x.p.id, tab: "membership", title: esc(x.p.name) + ' <span class="muted">\u00b7 ' + esc(App.branchName(x.p.branchId)) + "</span>",
          sub: esc(x.what) + " \u00b7 worth " + App.fmtMoney(x.value) + '<div class="cell-sub">' + esc(App.userName(x.by)) + (x.at ? " \u00b7 " + esc(App.fmtShortWhen(x.at)) : "") + " \u00b7 reason: \u201c" + esc(App.empty(x.reason, "Not set yet")) + "\u201d</div>",
          status: '<span class="badge badge-warning">Complimentary</span>', action: btn("compack", "Acknowledge", { c: x.id }) });
      } },
    { k: "approvals", area: "v", t: "Trial approvals pending", ic: "clock", tone: "amber", get: approvals, words: "trials asked from you", show: approvalsRole,
      empty: "No trial approvals waiting", allToast: "All pending approvals are listed here",
      row: function (x) {
        var t = x.t, p = x.p;
        return row({ open: p.id, title: esc(p.name) + ' <span class="muted">· ' + esc(t.package) + "</span>",
          sub: esc(t.type) + (t.kind === "paid" ? " · " + App.fmtMoney(t.paid) + " paid" : " · free") + " · " + esc(App.fmtDate(t.from)) + " · " + esc(App.branchName(p.branchId)) + " · booked by " + esc(App.firstName(App.byId(D.users, t.bookedByUserId))) +
            (t.comment ? '<div class="cell-sub">“' + esc(t.comment) + "”</div>" : ""),
          status: App.Trial.approvalBadge(t) + (t.approverUserId ? '<div class="cell-sub">asked from ' + esc(App.firstName(App.byId(D.users, t.approverUserId))) + "</div>" : ""),
          action: btn("review", "Review", { tr: t.id }) });
      } },
    { k: "pending", area: "p", t: "Clients with pending items", ic: "key", tone: "amber", get: pending, words: "FF ID, key fob, free item or payment",
      empty: "No pending items", all: "../clients/index.html?view=attention", show: pendingRole,
      row: function (x) {
        var first = x.items.filter(function (it) { return App.access.pendingActions(x.p, it.k); })[0] || x.items[0];
        var allowed = App.access.pendingActions(x.p, first.k), act = { addFf: "ff", goFob: "fob", issue: "issue", pay: "pay" }[first.k];
        return row({ open: x.p.id, tab: "membership", title: esc(x.p.name) + ' <span class="muted">· ' + esc(x.p.clientNo) + "</span>",
          sub: esc(x.p.membership.package) + " · " + esc(App.branchName(x.p.branchId)) + " · joined " + esc(App.fmtShortWhen(x.p.joinedAt)) +
            '<div class="stack mt-1">' + pendBadges(x.items, x.p) + "</div>",
          status: "",
          action: allowed ? btn(act, first.a, { p: x.p.id, item: first.itemId || "" }) : "" });
      } }
  ];
  SECTIONS = R2_SECTIONS.concat(PT_SECTIONS, SECTIONS);   // #140 C: an MXM's day starts with PT work
  // Same grouping as the profile: "Corporate entry: FF ID & key fob" first, then free items.
  function pendBadges(items, p) {
    function b(i) { return '<span class="badge badge-warning">' + esc(i.t) + "</span>"; }
    var corp = items.filter(function (i) { return i.k === "addFf" || i.k === "goFob"; }), rest = items.filter(function (i) { return i.k !== "addFf" && i.k !== "goFob"; });
    return (corp.length ? '<span class="corp-label">' + esc(App.CORP_LABEL) + "</span>" + corp.map(b).join("") : "") + rest.map(b).join("");
  }
  function ruleOn() { var u = me(), r = u && App.Perm.roleByName(u.role); return !!(r && (App.Notify.rules().dupRef || {})[r.short]); }
  function visible() { return SECTIONS.filter(function (s) { return (s.show ? s.show() : true) && (leadsRole() || s.k === "tasks" || s.k === "quotes" || s.k === "flagged" || s.k === "comp" || s.area === "m"); }); }

  // ---------- render ----------
  function greeting() {
    var h = new Date().getHours(), u = me();
    return (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening") + ", " + esc(u ? App.firstName(u) : "there") +
      ' <span class="muted today-date">· ' + esc(App.fmtDay(new Date().toISOString())) + "</span>";
  }
  function render() {
    var secs = visible(), data = {};
    secs.forEach(function (s) { data[s.k] = state === "empty" ? [] : s.get(); });
    var total = secs.reduce(function (n, s) { return n + data[s.k].length; }, 0);
    document.getElementById("greet").innerHTML = greeting();
    var strip = document.getElementById("strip"), box = document.getElementById("sections"), sum = document.getElementById("summary");
    if (state === "loading") {
      sum.textContent = "Loading your day…";
      strip.innerHTML = secs.map(function () { return '<div class="today-card"><div class="skeleton"></div><div class="skeleton"></div></div>'; }).join("");
      box.innerHTML = '<div class="today-grid">' + secs.map(function (s) { return '<section class="card today-sec" data-area="' + s.area + '"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></section>'; }).join("") + "</div>";
      return;
    }
    if (state === "error") {
      sum.textContent = ""; strip.innerHTML = "";
      box.innerHTML = '<div class="card state">' + icon("alert") + "<h3>Couldn't load Today</h3><p class=\"muted\">Please check your connection and try again.</p>" +
        '<button class="btn btn-primary" data-act="retry">Retry</button></div>';
      return;
    }
    sum.textContent = total ? total + (total === 1 ? " thing needs" : " things need") + " you today." : "All caught up. Nothing needs you right now.";
    strip.innerHTML = secs.map(function (s) {
      var n = data[s.k].length;
      return '<button class="today-card' + (n ? " tone-" + s.tone : " tone-clear") + '" data-jump="' + s.k + '"><span class="count">' + n + '</span><span class="label">' + esc(s.t) + "</span>" +
        '<span class="cell-sub">' + (n ? esc(s.words) : icon("check", "ico-xs") + " All clear") + "</span></button>";
    }).join("");
    // No leads role: name the work this user does have here (PT quote requests); the old line only when nothing else shows.
    var extra = secs.filter(function (s) { return s.k === "quotes" || s.k === "flagged" || s.k === "comp" || s.area === "m"; });
    var note = leadsRole() ? "" : '<div class="callout" data-role-note>' + icon("info") + "<span>" +
      (extra.length ? "Your work here: " + extra.filter(function (s, i) { return i < 3; }).map(function (s) { return s.t; }).join(", ") + (extra.length > 3 ? " and more" : "") + ", and your tasks." : "Leads and follow-ups aren't part of your role. Your tasks are below.") + "</span></div>";
    if (!total) {
      box.innerHTML = note + '<div class="card today-clear">' + icon("check") + "<h2>All caught up</h2><p class=\"muted\">Nothing needs you right now. New leads and follow-ups will show up here.</p></div>";
      return;
    }
    box.innerHTML = note + '<div class="today-grid' + (secs.some(function (s) { return s.area === "u"; }) ? "" : " no-unassigned") + (secs.some(function (s) { return s.area === "x"; }) ? "" : " no-transfer") + '">' + secs.map(function (s) {
      var list = data[s.k], n = list.length;
      return '<section class="card today-sec" id="sec-' + s.k + '" data-area="' + s.area + '" aria-labelledby="h-' + s.k + '">' +
        '<header class="today-sec-head"><span class="tl-ico ' + (n ? s.tone : "green") + '">' + icon(s.ic, "ico-sm") + '</span><h2 id="h-' + s.k + '">' + esc(s.t) + "</h2>" +
          '<span class="tab-count">' + n + "</span>" +
          (s.expand ? (n > MAX ? '<button class="link-btn today-all" data-expand="' + s.k + '">' + (OPEN[s.k] ? "Show less" : "View all (" + n + ")") + "</button>" : "")
            : n ? (s.all ? '<a class="link-btn today-all" href="' + s.all + '">View all (' + n + ")</a>" : '<button class="link-btn today-all" data-toast="' + esc(s.allToast) + '" data-toast-kind="">View all (' + n + ")</button>") : "") +
        "</header>" +
        (n ? '<ul class="today-list">' + list.slice(0, OPEN[s.k] ? n : MAX).map(function (x, i, l) { return s.row(x, i, l); }).join("") + "</ul>" + (n > MAX && !OPEN[s.k] ? '<p class="cell-sub today-more">+' + (n - MAX) + " more</p>" : "")
          : '<div class="today-empty">' + icon("check") + "<span>" + esc(s.empty) + "</span></div>") +
        "</section>";
    }).join("") + "</div>";
    App.fillIcons && App.fillIcons(box);
  }

  // ---------- events ----------
  var OPEN = {};
  document.addEventListener("click", function (e) {
    var ex = e.target.closest("[data-expand]"); if (ex) { OPEN[ex.dataset.expand] = !OPEN[ex.dataset.expand]; render(); return; }
    var a = e.target.closest("[data-act]");
    if (a && document.getElementById("sections").contains(a) || a && a.dataset.act === "retry") {
      var d = a.dataset;
      if (d.act === "outcome") App.Followup.openOutcome(d.f);
      if (d.act === "addfu") App.Followup.openAdd(d.p);
      if (d.act === "assign") App.Lead.assign(d.p);
      if (d.act === "take") App.Lead.take(d.p);
      if (d.act === "pick") App.Lead.pickPerson(d.p);
      if (d.act === "quote") App.QuoteUI.create(d.p);
      if (d.act === "pttrial") App.PTUI.bookTrial(d.p);
      if (d.act === "ptform") { var pp = App.byId(D.people, d.p); App.PTUI.form(d.p, App.Assess.open(pp).n); }
      if (d.act === "ptdecide") App.PTUI.decide(d.s);
      if (d.act === "asWork") App.Assessment.wizard(d.id);
      if (d.act === "shiftclose") App.Cash.closeMine();
      if (d.act === "obopen") App.openProfile(d.p, { tab: "tasks" });
      if (d.act === "tkopen") App.Tasks.open(d.t);
      if (d.act === "ptunlock") App.PTUI.unlock(d.s);
      if (d.act === "ptunlockday") App.PTUI.unlockDay(d.t, d.d);
      if (d.act === "ff") App.addFfId(d.p);
      if (d.act === "renew") App.Renew.open(d.p);
      if (d.act === "fob") App.assignFob(d.p);
      if (d.act === "issue") App.issueItem(d.p, d.item);
      if (d.act === "pay") App.collectPayment(d.p, d.item);
      if (d.act === "compack") App.Comp.ack(d.c);
      if (d.act === "payrev") App.PayRef.review(d.p, d.no);
      if (d.act === "review") App.Trial.review(d.tr);
      if (d.act === "bill") App.QuoteUI.bill(d.p);
      if (d.act === "ownrev") App.Lead.reviewOwn(d.r);
      if (d.act === "done") {
        var t = App.byId(D.workTasks, d.t); t.status = "Done"; t.doneAt = new Date().toISOString();
        if (t.personId) App.addTimeline(t.personId, "milestone", App.firstName(App.me()) + " finished task · " + t.title);
        App.toast("Task done · " + t.title, "success"); App.dataChanged();
      }
      if (d.act === "retry") { state = "normal"; render(); }
      return;
    }
    var j = e.target.closest("[data-jump]");
    if (j) { var sec = document.getElementById("sec-" + j.dataset.jump); if (sec) { sec.scrollIntoView({ behavior: "smooth", block: "start" }); var h = sec.querySelector("h2"); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } return; }
    var r = e.target.closest(".today-row[data-open]");
    if (r && !e.target.closest("button, a")) {
      var ids = Array.prototype.map.call(r.parentNode.querySelectorAll("[data-open]"), function (x) { return x.dataset.open; });
      App.openProfile(r.dataset.open, { list: ids, tab: r.dataset.tab || undefined });
    }
  });
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) {
      var s = e.target.closest("[data-state]"); if (!s) return;
      state = s.dataset.state; render();
      if (state === "loading") setTimeout(function () { if (state === "loading") { state = "normal"; render(); } }, 900);
    });
    render();
  });
  document.addEventListener("mock:data", render);
  document.addEventListener("mock:context", render);
})();
