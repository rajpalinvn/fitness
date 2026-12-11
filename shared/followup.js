/* Shared follow-up + lead-status flows. ONE implementation used by the list,
   the profile drawer composer and the NEXT STEP box.
     App.Followup.mountForm(container, personId) -> { value(), reset() }
     App.Followup.openAdd(personId, opts)        add follow-up modal
     App.Followup.openOutcome(followUpId)        log outcome -> (lost?) -> next follow-up
     App.Followup.cancel(followUpId)             cancel (never delete)
     App.Lead.markLost(personId, opts)           reason modal ("Other" needs text)
     App.Lead.reopen(personId)                   clears reason, timeline "Re-opened", asks next follow-up
     App.Lead.assign(personId)                   pick owner from the lead's branch -> App.Owner.change
     App.Lead.move(personId)                     move to another branch
     App.Lead.pickPerson(personId)               transferred in: new-branch CM picks the follow-up SE
     App.Lead.take(personId)                     "Take this lead"
     App.Owner.change(ids, newOwnerId, opts)     THE owner-change dialog: single, bulk, client, re-open
     App.Owner.apply(ids, newOwnerId, choice, o) the same without UI (choice: move | close | keep)
   Load after shell.js. */
(function () {
  var D = window.DUMMY, L = D.lists, esc = App.esc;
  var PICKS = [{ k: "1", t: "Tomorrow", d: 1 }, { k: "3", t: "In 3 days", d: 3 }, { k: "7", t: "In 1 week", d: 7 }, { k: "c", t: "Custom" }];

  function person(id) { return App.byId(D.people, id); }
  function isOpenLead(p) { return p && p.kind === "Lead" && p.stage !== "Lost" && p.stage !== "Converted"; }
  function openFollowUps(pid) { return D.followUps.filter(function (f) { return f.personId === pid && f.status === "Open"; }); }
  function chips(name, items, selected) {
    return '<div class="chips" role="radiogroup">' + items.map(function (i) {
      var v = typeof i === "string" ? i : i.k, t = typeof i === "string" ? i : i.t;
      return '<button type="button" class="chip' + (v === selected ? " selected" : "") + '" role="radio" aria-checked="' + (v === selected) +
        '" data-chip="' + name + '" data-v="' + esc(v) + '">' + esc(t) + "</button>";
    }).join("") + "</div>";
  }
  function selectChip(btn) {
    Array.prototype.forEach.call(btn.parentNode.children, function (c) { c.classList.toggle("selected", c === btn); c.setAttribute("aria-checked", c === btn); });
  }
  function chipValue(root, name) { var c = root.querySelector('[data-chip="' + name + '"].selected'); return c ? c.dataset.v : ""; }
  function isoDate(d) { var x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); }
  function plusDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d; }

  // ---------- The ONE follow-up form ----------
  function mountForm(container, personId, opts) {
    opts = opts || {};
    var p = person(personId), types = App.FU.staffTypes(p).map(function (t) { return t.name; });   // #137: system types never show here
    var defType = types.indexOf(opts.type) > -1 ? opts.type : types[0];
    container.innerHTML =
      '<div class="ff">' +
        '<div class="field"><label>Type <span class="req">*</span></label>' + chips("ftype", types, defType) + "</div>" +
        '<div class="field"><label>When <span class="req">*</span></label>' + chips("fpick", PICKS, "1") +
          '<div class="row ff-when"><input class="input ff-date" type="date" aria-label="Date" hidden>' +
          '<input class="input ff-time" type="time" value="11:00" aria-label="Time (optional)" title="Time is optional"></div>' +
          '<span class="hint ff-preview"></span><span class="error ff-err" hidden></span></div>' +
        '<div class="field"><label>Note <span class="req">*</span></label><textarea class="input ff-note" rows="2" placeholder="What is this follow-up about?"></textarea><span class="error ff-nerr" hidden>Add a note: what is this follow-up about?</span></div>' +
        assignField(p) +
      "</div>";
    var root = container.querySelector(".ff");
    var asel = root.querySelector(".ff-assign"); if (asel) App.enhanceSelect(asel);
    function dueDate() {
      var pick = chipValue(root, "fpick"), t = root.querySelector(".ff-time").value, base;
      if (pick === "c") { var v = root.querySelector(".ff-date").value; if (!v) return null; base = new Date(v + "T00:00"); }
      else base = plusDays(Number(pick));
      var hm = (t || "00:00").split(":"); base.setHours(Number(hm[0]), Number(hm[1]), 0, 0); base.noTime = !t; return base;
    }
    function preview() {
      var d = dueDate();
      root.querySelector(".ff-preview").textContent = d ? "Due " + (d.noTime ? App.fmtDay(d.toISOString()) + " · any time" : App.fmtWhen(d.toISOString())) : "Pick a date";
    }
    root.addEventListener("click", function (e) {
      var c = e.target.closest("[data-chip]"); if (!c) return;
      selectChip(c);
      if (c.dataset.chip === "fpick") {
        var custom = c.dataset.v === "c", di = root.querySelector(".ff-date");
        di.hidden = !custom; if (custom) { di.value = di.value || isoDate(plusDays(2)); di.min = isoDate(new Date()); di.focus(); }
      }
      preview();
    });
    root.addEventListener("input", preview);
    preview();
    return {
      value: function () {
        var err = root.querySelector(".ff-err"), d = dueDate();
        var bad = !d ? "Pick a date." : App.startOfDay(d) < App.startOfDay(new Date()) ? "The date can't be in the past." : "";
        err.hidden = !bad; err.textContent = bad;
        var nt = root.querySelector(".ff-note"), nerr = root.querySelector(".ff-nerr"), noNote = !nt.value.trim();   // #127: note required
        nerr.hidden = !noNote; nt.classList.toggle("invalid", noNote);
        if (bad || noNote) return null;
        var as = root.querySelector(".ff-assign");
        return { assignedToUserId: as ? as.value : (p && p.ownerUserId) || null, type: chipValue(root, "ftype"), dueDate: isoDate(d), dueTime: d.noTime ? null : ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2), note: root.querySelector(".ff-note").value.trim() || null };
      },
      reset: function () { mountForm(container, personId, opts); }
    };
  }

  // "Assigned to" (#97): only with the grid row leads.assignFollowUp (Own = leads I own, Branch, All). Default = owner.
  // Staff from ANY branch whose role works leads (leads.view not None).
  function followUpStaff() {
    return D.users.filter(function (u) {
      var r = !u.platform && u.active !== false && App.Perm.roleByName(u.role); return r && App.Perm.get(r.short, "leads.view") !== "None";
    });
  }
  function canAssignFollowUp(p) { return !!p && !!p.ownerUserId && App.scopeAllows("leads.assignFollowUp", p, { strictOwn: true }); }
  function assignField(p) {
    if (!canAssignFollowUp(p)) return '<p class="hint">Assigned to ' + esc(p && p.ownerUserId ? App.userLabel(p.ownerUserId) + " · lead owner" : "the lead owner (not set yet)") + ".</p>";
    return '<div class="field"><label for="ffAssign' + p.id + '">Assigned to</label><select class="input ff-assign" id="ffAssign' + p.id + '">' +
      followUpStaff().map(function (u) {
        return '<option value="' + u.id + '"' + (u.id === p.ownerUserId ? " selected" : "") + ' data-sub="' + esc(App.userBranches(u)) + '">' + esc(App.userLabel(u)) + (u.id === p.ownerUserId ? " · lead owner" : "") +
          " · " + esc(App.userBranches(u)) + "</option>";
      }).join("") + '</select><span class="hint">Any branch. They see this lead while the follow-up is open; the owner stays the same.</span></div>';
  }
  function create(personId, v) {
    var p = person(personId), to = v.assignedToUserId || p.ownerUserId || null;
    var ty = App.FU.type(v.typeId || v.type);
    var f = { id: "f" + Date.now() + Math.floor(Math.random() * 1000), personId: personId, type: v.type, typeId: ty ? ty.id : null, dueDate: v.dueDate, dueTime: v.dueTime,
      ownerUserId: p.ownerUserId, assignedToUserId: to, status: "Open", outcome: null, note: v.note, createdAt: new Date().toISOString(),
      createdByUserId: (App.me() || {}).id || null };
    if (ty && ty.madeBy === "System") f.bySystem = true;   // Trial ended / Payment expected rows are made by the system
    D.followUps.push(f);
    if (to && to !== p.ownerUserId) App.addTimeline(personId, "milestone", App.firstName(App.me()) + " set a follow-up for " + App.userName(to) + " · " + v.type);
    p.lastActivityAt = f.createdAt;
    return f;
  }

  // Decision #37: the system never marks a follow-up Done. When a lead is lost, converted or
  // transferred its open follow-ups become "Closed by system" and each owner gets a notification.
  // "Closed by system" notice (#119): to the lead's owner AND the follow-up's assignee if different.
  function closeBySystem(personId, reason) {
    var p = person(personId), now = new Date().toISOString(), closed = openFollowUps(personId);
    // One timeline line for the whole batch (#137 C): "System closed 2 follow-ups · because client converted" (built from the rows).
    closed.forEach(function (f) {
      f.status = "Closed by system"; f.closedAt = now; f.closeReason = reason;
      var to = [p.ownerUserId, App.fuAssignee(f)].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      D.notifications.unshift({ id: "n" + Date.now() + f.id, text: f.type + " with " + p.name + " was closed by system · " + reason.toLowerCase(),
        at: now, unread: true, toUserIds: to, event: "closedBySystem" });
    });
    return closed.length;
  }

  // ---------- Add follow-up modal ----------
  // Why a follow-up can't be added (#119): lost -> re-open first; unassigned lead -> take or assign first. "" = allowed.
  function blockReason(p) {
    if (!p) return "Not found";
    if (p.kind === "Lead" && p.stage === "Lost") return "Re-open the lead first";
    if (p.kind === "Lead" && !p.ownerUserId) return "Take or assign this lead first";
    if (p.kind === "Client" && !App.scopeAllows("clients.edit", p)) return "Your role can't add follow-ups for this client";   // #126 clients.edit
    return "";
  }
  function openAdd(personId, opts) {
    opts = opts || {};
    var p = person(personId), why = blockReason(p);
    if (why) { App.toast(why + " to add a follow-up", "error"); return; }
    if (!isOpenLead(p) && !(p && p.kind === "Client")) { App.toast("Re-open the lead first to add a follow-up", "error"); return; }
    var m = App.makeModal("fuAddModal");
    m.title.textContent = opts.title || "Add follow-up";
    m.body.innerHTML = '<p class="muted">' + esc(p.name) + " · " + esc(p.cc + " " + p.mobile) + "</p>" +
      (opts.intro ? '<div class="callout">' + esc(opts.intro) + "</div>" : "") + '<div data-ff></div>';
    var form = mountForm(m.body.querySelector("[data-ff]"), personId, { type: opts.type });
    m.foot.innerHTML = '<button class="btn" data-close>' + (opts.cancelText || "Cancel") + '</button><button class="btn btn-primary" data-save>Save follow-up</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var v = form.value(); if (!v) return;
      var f = create(personId, v);
      App.close(m.el);
      App.toast("Follow-up set for " + p.name + " · " + App.fmtDue(f), "success");
      App.dataChanged();
      if (opts.onDone) opts.onDone(f);
    };
    if (!m.el.classList.contains("open")) App.openModal("fuAddModal");
  }

  // ---------- Log outcome (#137 B): "Did you talk to them?" -> that group's chips -> Note / Reason -> reschedule / next / Ask Lost ----------
  // Who may log: the assignee only (#137 C). The modal itself does not check, so tests and the NEXT STEP keep one door.
  function isOwnerOf(p) { var me = App.me(); return !!me && !!p && p.ownerUserId === me.id; }
  // The OWNER must set a next / reschedule unless they already hold their own open follow-up (system rows and other staff don't count).
  function ownerHasOwnOpen(p, exceptId) {
    return openFollowUps(p.id).some(function (x) { return x.id !== exceptId && !x.bySystem && App.fuAssignee(x) === p.ownerUserId && !(App.FU.typeOf(x) || {}).locked; });
  }
  function nextRequired(p, f) { return p.kind === "Lead" && isOpenLead(p) && isOwnerOf(p) && !ownerHasOwnOpen(p, f.id); }
  function canMarkLostHere(p) { return isOwnerOf(p) || (App.scopeAllows("leads.markLost", p) && App.can("leads.markLost") !== "Own"); }
  function whenFields(prefix, dateVal) {
    return '<div class="row ff-when"><input class="input" type="date" id="' + prefix + 'Date" aria-label="Date" value="' + esc(dateVal || "") + '" min="' + App.todayIso() + '">' +
      '<input class="input ff-time" type="time" id="' + prefix + 'Time" value="11:00" aria-label="Time (optional)" title="Time is optional"></div>';
  }
  function openOutcome(fid) {
    var f = App.byId(D.followUps, fid); if (!f) return;
    var p = person(f.personId), t = App.FU.typeOf(f), m = App.makeModal("fuOutcomeModal"), S = { talk: "", oid: "", setNext: null, why: "", whyText: "" };
    // #139: "Set a next follow-up" checkbox on Next / Reschedule outcomes. Owner of an open lead: ticked by default (unticking needs a
    // reason + warning). Non-owner assignee and clients: unticked by default. Owner who already holds their own open follow-up: step skipped.
    var skipNext = p.kind === "Lead" && isOpenLead(p) && isOwnerOf(p) && ownerHasOwnOpen(p, f.id);
    var NO_NEXT = ["Client will call back", "Waiting for client", "Other"];
    m.title.textContent = "Log outcome";
    var head = '<div class="fu-head"><strong>' + esc(f.type) + "</strong> with " + esc(p.name) + ' <span class="muted">· planned ' + esc(App.fmtDue(f)) + "</span>" +
      (f.note ? '<div class="cell-sub">' + esc(f.note) + "</div>" : "") + "</div>";
    function render() {
      var o = S.oid && App.FU.outcome(S.oid), list = S.talk ? App.FU.outcomesFor(f, p, S.talk === "yes" ? "Talked" : "Not talked") : [];
      var eff = o ? (o.effect === "AskLost" && p.kind === "Client" ? "Next" : o.effect) : "", req = nextRequired(p, f);
      var html = head +
        '<div class="field"><label>Did you talk to them? <span class="req">*</span></label><div class="seg" role="radiogroup" aria-label="Did you talk to them?">' +
          [["yes", "Yes"], ["no", "No"]].map(function (x) { return '<button type="button" class="seg-btn' + (S.talk === x[0] ? " active" : "") + '" role="radio" aria-checked="' + (S.talk === x[0]) + '" data-talk="' + x[0] + '">' + x[1] + "</button>"; }).join("") +
        '</div><span class="error" data-terr hidden>Choose Yes or No.</span></div>';
      if (S.talk) html += '<div class="field"><label>' + (S.talk === "yes" ? "What happened?" : "Why not?") + ' <span class="req">*</span></label>' +
        chips("outcome", list.map(function (x) { return { k: x.id, t: x.name }; }), S.oid) + '<span class="error" data-oerr hidden>Choose an outcome.</span></div>';
      if (o) {
        var lab = o.text === "Reason" ? "Reason" : "Note";
        html += '<div class="field"><label for="fuONote">' + lab + ' <span class="req">*</span></label><textarea class="input" id="fuONote" rows="2" placeholder="' +
          (o.text === "Reason" ? "Why couldn't you?" : "What did they say?") + '">' + esc(S.note || "") + '</textarea><span class="error" data-onerr hidden>Add a ' + lab.toLowerCase() + ".</span></div>";
        if ((eff === "Reschedule" || eff === "Next") && !skipNext) {
          if (S.setNext === null) S.setNext = req;
          html += '<label class="check" data-setnext-row><input type="checkbox" id="fuSetNext" data-setnext' + (S.setNext ? " checked" : "") + "> Set a next follow-up</label>";
          if (!S.setNext && req) html += '<div class="field" data-nonext><label>Why no next follow-up? <span class="req">*</span></label>' +
            chips("nonext", NO_NEXT, S.why) + (S.why === "Other" ? '<input class="input mt-2" id="fuNoNextText" placeholder="Write the reason" value="' + esc(S.whyText) + '">' : "") +
            '<span class="error" data-nnerr hidden>Choose a reason.</span>' +
            '<div class="callout callout-warn mt-2" data-nonext-warn>' + App.icon("alert") + "<span>This lead will show in Today 'Overdue or not set' and is released after 7 days with no follow-up.</span></div></div>";
        }
        var showWhen = !skipNext && S.setNext;
        if (eff === "Reschedule" && showWhen) html += '<div class="field" data-resched><label>Reschedule the ' + esc(f.type) + ' to <span class="req">*</span></label>' + whenFields("fuR", S.date || isoDate(plusDays(1))) +
          '<span class="hint">Same type, new date. It stays linked to this one.</span><span class="error" data-werr hidden></span></div>';
        if (eff === "Next" && showWhen) {
          var types = App.FU.staffTypes(p), def = S.ntype || (o.nextTypeId && types.some(function (x) { return x.id === o.nextTypeId; }) ? o.nextTypeId : t && t.madeBy === "Staff" ? t.id : types[0].id);
          S.ntype = def;
          html += '<div class="field" data-next><label>Next follow-up <span class="req">*</span></label>' +
            chips("ntype", types.map(function (x) { return { k: x.id, t: x.name }; }), def) + whenFields("fuN", S.date || isoDate(plusDays(1))) +
            '<span class="error" data-werr hidden></span></div>';
        }
        if (eff === "AskLost" && !isOwnerOf(p) && !canMarkLostHere(p)) html += '<p class="hint" data-lost-note>Saves the outcome only. ' + esc(App.firstName(App.byId(D.users, p.ownerUserId))) + " (owner) is notified to decide.</p>";
      }
      m.body.innerHTML = html;
    }
    m.body.onclick = function (e) {
      var tk = e.target.closest("[data-talk]"), c = e.target.closest("[data-chip]");
      if (tk) { keep(); if (S.talk !== tk.dataset.talk) S.oid = ""; S.talk = tk.dataset.talk; render(); return; }
      if (c && c.dataset.chip === "outcome") { keep(); S.oid = c.dataset.v; S.date = ""; S.ntype = ""; S.setNext = null; render(); return; }
      if (c && c.dataset.chip === "nonext") { keep(); S.why = c.dataset.v; render(); return; }
      if (e.target.closest("[data-setnext]")) { keep(); S.setNext = e.target.checked; render(); return; }
      if (c && c.dataset.chip === "ntype") { selectChip(c); S.ntype = c.dataset.v; }
    };
    function keep() { var n = m.body.querySelector("#fuONote"), w = m.body.querySelector("#fuNoNextText"); if (n) S.note = n.value; if (w) S.whyText = w.value; }
    function when(prefix) {
      var d = m.body.querySelector("#" + prefix + "Date"), tm = m.body.querySelector("#" + prefix + "Time");
      return d && d.value ? { dueDate: d.value, dueTime: tm && tm.value ? tm.value : null } : null;
    }
    render();
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save outcome</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      if (!S.talk) { m.body.querySelector("[data-terr]").hidden = false; return; }
      var o = S.oid && App.FU.outcome(S.oid);
      if (!o) { m.body.querySelector("[data-oerr]").hidden = false; return; }
      var nt = m.body.querySelector("#fuONote"), note = nt.value.trim();
      m.body.querySelector("[data-onerr]").hidden = !!note; nt.classList.toggle("invalid", !note);   // Note / Reason always required
      if (!note) return;
      var eff = o.effect === "AskLost" && p.kind === "Client" ? "Next" : o.effect, req = nextRequired(p, f);
      var w = eff === "Reschedule" ? when("fuR") : eff === "Next" ? when("fuN") : null, werr = m.body.querySelector("[data-werr]"), noWhy = "";
      if (werr) {
        var bad = !w ? "Pick a date, or untick \"Set a next follow-up\"." : w.dueDate < App.todayIso() ? "The date can't be in the past." : "";
        werr.hidden = !bad; werr.textContent = bad; if (bad) return;
      }
      if (m.body.querySelector("[data-nonext]")) {
        keep(); noWhy = S.why === "Other" ? S.whyText.trim() : S.why;
        var nn = m.body.querySelector("[data-nnerr]"); nn.textContent = S.why === "Other" ? "Write the reason." : "Choose a reason.";
        nn.hidden = !!noWhy; if (!noWhy) return;
      }
      if (eff === "AskLost" && isOpenLead(p)) {
        if (canMarkLostHere(p)) { askLost(m, f, p, o, note); return; }
        finishDone(f, o, note);
        D.notifications.unshift({ id: "nl" + Date.now(), event: "askLost", text: App.firstName(App.me()) + " logged Not interested on " + p.name + " · decide: mark as Lost or keep", at: new Date().toISOString(), unread: true, toUserIds: [p.ownerUserId] });
        App.close(m.el); App.toast("Outcome saved · " + o.name + " · " + App.firstName(App.byId(D.users, p.ownerUserId)) + " is notified", "success"); App.dataChanged(); return;
      }
      finishDone(f, o, note);
      if (noWhy) f.noNextReason = noWhy;
      if (w) {
        var n = create(p.id, { type: eff === "Reschedule" ? f.type : App.FU.type(S.ntype).name, typeId: eff === "Reschedule" ? f.typeId : S.ntype, dueDate: w.dueDate, dueTime: w.dueTime,
          note: eff === "Reschedule" ? f.note : note, assignedToUserId: App.fuAssignee(f) || p.ownerUserId });
        if (eff === "Reschedule") { n.rescheduledFromId = f.id; if (f.bySystem) n.bySystem = true; }
        f.nextId = n.id; f.nextKind = eff === "Reschedule" ? "reschedule" : "next";
      }
      App.close(m.el);
      App.toast("Outcome saved · " + o.name + (w ? (eff === "Reschedule" ? " · rescheduled to " : " · next ") + App.fmtIsoDate(w.dueDate) : ""), "success");
      App.dataChanged();
    };
    if (!m.el.classList.contains("open")) App.openModal("fuOutcomeModal");
  }
  function finishDone(f, o, note) {
    if (typeof o === "string") o = App.FU.outcome(o) || { id: null, name: o };
    f.status = "Done"; f.outcome = o.name; f.outcomeId = o.id; f.doneAt = new Date().toISOString(); f.doneByUserId = (App.me() || {}).id || null;
    // The outcome remark is its own field; f.note stays the plan ("what is this follow-up about?"), so the two never mix.
    if (note) f.outcomeNote = note;
    var p = person(f.personId); p.lastActivityAt = f.doneAt;
    App.dataChanged();
  }
  function askLost(m, f, p, o, note) {
    m.body.onclick = null;
    m.title.textContent = "Mark as Lost?";
    m.body.innerHTML = '<div class="callout callout-warn">' + App.icon("alert") + "<span><strong>" + esc(p.name) +
      "</strong> is not interested. Do you want to mark this lead as <strong>Lost</strong>?</span></div>" +
      '<p class="muted">If you keep it as a lead, you set the next follow-up.</p>';
    m.foot.innerHTML = '<button class="btn" data-keep>No, keep as lead</button><button class="btn btn-danger" data-lost>Yes, mark as Lost</button>';
    m.foot.querySelector("[data-keep]").onclick = function () { finishDone(f, o, note); askNext(m, f, p); };
    m.foot.querySelector("[data-lost]").onclick = function () {
      lostForm(m, p, "Not interested", function () { finishDone(f, o, note); });
    };
  }
  function askNext(m, f, p) {
    App.toast("Outcome saved · " + f.outcome, "success");
    if (!isOpenLead(p)) { App.close(m.el); return; } // lost or converted: no next follow-up
    var req = nextRequired(p, f);
    m.body.onclick = null;
    m.title.textContent = "Next follow-up";
    m.body.innerHTML = '<div class="callout">' + esc(p.name) + " stays a lead" + (req ? ", so set the next follow-up." : ". Set the next follow-up if you want one.") + "</div><div data-ff></div>";
    var form = mountForm(m.body.querySelector("[data-ff]"), p.id, { type: "Call" });
    m.foot.innerHTML = (req ? "" : '<button class="btn" data-close>Skip</button>') + '<button class="btn btn-primary" data-save>Save next follow-up</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var v = form.value(); if (!v) return;
      var n = create(p.id, v); f.nextId = n.id; f.nextKind = "next";
      App.close(m.el);
      App.toast("Next follow-up · " + App.fmtDue(n), "success");
      App.dataChanged();
    };
  }

  // ---------- Ending a follow-up (#137 C): outcome · Cancel · Close · System close. Each writes one timeline line. ----------
  function isAssignee(f) { var me = App.me(); return !!me && App.fuAssignee(f) === me.id; }
  // Close = CM / RM / CEO (Branch / All on leads.assign, not SM) on SOMEONE ELSE's follow-up in their own branch.
  function canClose(f) {
    var me = App.me(), p = f && person(f.personId); if (!me || !p || isAssignee(f)) return false;
    var short = App.roleShort(me); if (["CM", "RM", "CEO"].indexOf(short) < 0) return false;
    return App.can("leads.assign") === "All" || me.branchIds.indexOf(p.branchId) > -1;
  }
  function endModal(fid, kind) {
    var f = App.byId(D.followUps, fid), p = person(f.personId), id = kind === "close" ? "fuCloseModal" : "fuCancelModal", m = App.makeModal(id);
    m.title.textContent = kind === "close" ? "Close follow-up?" : "Cancel follow-up?";
    m.body.innerHTML = "<p><strong>" + esc(f.type) + "</strong> with " + esc(p.name) + " · " + esc(App.fmtDue(f)) + (kind === "close" ? " · " + esc(App.userLabel(App.fuAssignee(f))) : "") + "</p>" +
      '<div class="field"><label for="' + (kind === "close" ? "fuXReason" : "fuCReason") + '">Reason <span class="req">*</span></label><input class="input" id="' + (kind === "close" ? "fuXReason" : "fuCReason") + '" placeholder="' + (kind === "close" ? "e.g. Duplicate of the call follow-up" : "e.g. Duplicate, they asked us to stop") + '">' +
      '<span class="error" data-cerr hidden>Add a reason.</span></div>' +
      '<p class="hint">' + (kind === "close" ? esc(App.firstName(App.byId(D.users, App.fuAssignee(f)))) + " is notified. " : "") + "It stays in the timeline." +
      (openFollowUps(p.id).length === 1 && isOpenLead(p) ? " This lead will have no follow-up set." : "") + "</p>";
    m.foot.innerHTML = '<button class="btn" data-close>Keep it</button><button class="btn btn-danger" data-save>' + (kind === "close" ? "Close follow-up" : "Cancel follow-up") + "</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      var r = m.body.querySelector(kind === "close" ? "#fuXReason" : "#fuCReason"), why = r.value.trim();
      m.body.querySelector("[data-cerr]").hidden = !!why; r.classList.toggle("invalid", !why); if (!why) return;
      var now = new Date().toISOString();
      if (kind === "close") {
        f.status = "Closed"; f.closedAt = now; f.closedByUserId = App.me().id; f.closeReason = why;
        D.notifications.unshift({ id: "nc" + Date.now(), event: "fuClosed", text: App.firstName(App.me()) + " closed your " + f.type + " with " + p.name + " · " + why, at: now, unread: true, toUserIds: [App.fuAssignee(f)] });
      } else { f.status = "Cancelled"; f.cancelledAt = now; f.cancelledByUserId = App.me().id; f.cancelReason = why; }
      App.close(m.el); App.toast(kind === "close" ? "Follow-up closed" : "Follow-up cancelled", ""); App.dataChanged();
    };
    App.openModal(id);
  }
  function cancel(fid) { endModal(fid, "cancel"); }
  function closeFu(fid) { endModal(fid, "close"); }

  // Lost reason chips: type to filter (#128).
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t.matches || !t.matches("[data-chip-filter]")) return;
    var f = t.closest(".field"), q = t.value.toLowerCase().trim(), n = 0;
    Array.prototype.forEach.call(f.querySelectorAll("[data-chip]"), function (c) { var on = !q || c.textContent.toLowerCase().indexOf(q) > -1; c.hidden = !on; if (on) n++; });
    f.querySelector("[data-chip-nomatch]").hidden = n > 0;
  });

  // ---------- Lost / Re-open / Assign ----------
  function lostForm(m, p, preset, beforeSave) {
    m.title.textContent = "Mark " + p.name + " as Lost";
    m.body.innerHTML = '<div class="field"><label>Reason <span class="req">*</span></label>' +
      '<input class="input mb-2" type="text" data-chip-filter placeholder="Type to filter reasons" aria-label="Filter lost reasons" autocomplete="off">' + chips("lreason", L.lostReasons, preset || "") +
      '<span class="muted" data-chip-nomatch hidden>No match</span>' +
      '<span class="error" data-lerr hidden></span></div>' +
      '<div class="field" data-other hidden><label for="lostOther">Describe the reason <span class="req">*</span></label>' +
      '<input class="input" id="lostOther" placeholder="Required when the reason is Other"></div>' +
      '<p class="hint">Open follow-ups will be closed by system and their owners notified. You can re-open the lead later.</p>';
    m.body.onclick = function (e) {
      var c = e.target.closest("[data-chip]"); if (!c) return;
      selectChip(c); m.body.querySelector("[data-other]").hidden = c.dataset.v !== "Other";
      m.body.querySelector("[data-lerr]").hidden = true;
      if (c.dataset.v === "Other") m.body.querySelector("#lostOther").focus();
    };
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-danger" data-save>Mark as Lost</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var r = chipValue(m.body, "lreason"), other = m.body.querySelector("#lostOther").value.trim(), err = m.body.querySelector("[data-lerr]");
      if (!r) { err.textContent = "Choose a reason."; err.hidden = false; return; }
      if (r === "Other" && !other) { err.textContent = "Please describe the reason."; err.hidden = false; m.body.querySelector("#lostOther").classList.add("invalid"); return; }
      if (beforeSave) beforeSave();
      var reason = r === "Other" ? "Other: " + other : r;
      var from = p.stage;
      p.stageBeforeLost = p.stage; p.stage = "Lost"; p.lostReason = reason; p.lostAt = new Date().toISOString();
      App.Event.log(p.id, { type: "MarkedLost", from: from, to: "Lost", reason: reason });   // #118
      closeBySystem(p.id, "Lead lost");
      App.addTimeline(p.id, "milestone", "Marked as Lost · " + reason);
      App.close(m.el); App.toast(p.name + " marked as Lost", ""); App.dataChanged();
    };
  }
  function markLost(personId) {
    var p = person(personId); if (!isOpenLead(p)) return;
    if (!App.scopeAllows("leads.markLost", p)) { App.toast("Marking this lead lost isn't allowed for your role", ""); return; }   // #118
    var m = App.makeModal("lostModal"); lostForm(m, p, "", null); App.openModal("lostModal");
  }
  function reopen(personId) {
    var p = person(personId); if (!p || p.stage !== "Lost") return;
    var m = App.makeModal("reopenModal");
    m.title.textContent = "Re-open " + p.name + "?";
    // L24: back to the stage before Lost; Trial with no running trial -> Negotiation.
    var backTo = p.stageBeforeLost || "Contacted"; if (backTo === "Trial" && !App.Trial.anyRunning(p)) backTo = "Negotiation";
    m.body.innerHTML = "<p>The lead goes back to <strong>" + esc(backTo) + "</strong>. The old lost reason (" +
      esc(App.empty(p.lostReason)) + ") will be cleared.</p><p class=\"muted\">Next, you will set a follow-up so the lead is not forgotten.</p>";
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Re-open lead</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      p.stage = backTo; p.lostReason = null; p.lostAt = null; p.reopenedAt = new Date().toISOString();
      App.Event.log(p.id, { type: "Reopened", from: "Lost", to: backTo });   // #118
      App.addTimeline(p.id, "milestone", "Re-opened by " + App.me().name);
      App.close(m.el); App.dataChanged();
      function askFollowUp() { openAdd(p.id, { title: "Set next follow-up", intro: p.name + " is open again. Set the next follow-up.", cancelText: "Later" }); }
      // L22 / #100: re-opening someone else's lost lead makes you the owner; the owner-change dialog shows only if anything is open.
      var me = App.me();
      if (me && p.ownerUserId !== me.id) Owner.change([p.id], me.id, { reason: "reopen", silentIfNone: true, onDone: askFollowUp });
      else askFollowUp();
    };
    App.openModal("reopenModal");
  }
  function assign(personId) {
    var p = person(personId), m = App.makeModal("assignModal");
    var staff = App.usersWith("leads.own", p.branchId);   // #104: grid row, not role names
    m.title.textContent = p.ownerUserId ? "Change owner" : "Assign owner";
    m.body.innerHTML = '<p class="muted">' + esc(p.name) + " · " + esc(App.branchName(p.branchId)) + "</p>" +
      '<div class="field"><label for="assignUser">Staff member <span class="req">*</span></label>' +
      '<select class="input" id="assignUser"><option value="">Choose…</option>' + staff.map(function (u) {
        return '<option value="' + u.id + '"' + (u.id === p.ownerUserId ? " selected" : "") + ">" + esc(App.userLabel(u)) + " · " + esc(App.userBranches(u)) + "</option>";
      }).join("") + '</select><span class="hint">Staff from this lead\'s branch. Next you choose what happens to the old owner\'s open follow-ups and tasks.</span>' +
      '<span class="error" data-aerr hidden>Choose a staff member.</span></div>';
    App.enhanceSelect(m.body.querySelector("#assignUser"));
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>' + (p.ownerUserId ? "Save" : "Assign") + "</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      var uid = m.body.querySelector("#assignUser").value;
      if (!uid) { m.body.querySelector("[data-aerr]").hidden = false; return; }
      if (uid === p.ownerUserId) { App.close(m.el); return; }
      App.close(m.el);
      Owner.change([p.id], uid, { noConfirm: true });
    };
    App.openModal("assignModal");
  }
  // Bulk assign (#99): one staff for all selected leads, then the same owner-change dialog (one choice for all).
  function assignMany(ids) {
    var people = ids.map(person).filter(Boolean), m = App.makeModal("assignManyModal"), branches = {};
    people.forEach(function (p) { branches[p.branchId] = true; });
    var staff = App.usersWith("leads.own").filter(function (u) { return u.branchIds.some(function (b) { return branches[b]; }); });
    m.title.textContent = "Change owner of " + people.length + (people.length === 1 ? " lead" : " leads");
    m.body.innerHTML = '<p class="muted">' + esc(people.map(function (p) { return p.name; }).join(", ")) + "</p>" +
      '<div class="field"><label for="assignManyUser">New owner <span class="req">*</span></label>' +
      '<select class="input" id="assignManyUser"><option value="">Choose…</option>' + staff.map(function (u) {
        return '<option value="' + u.id + '">' + esc(App.userLabel(u)) + " · " + esc(App.userBranches(u)) + "</option>";
      }).join("") + '</select><span class="hint">Staff from the branches of the selected leads. The lead\'s branch does not change.</span>' +
      '<span class="error" data-aerr hidden>Choose a staff member.</span></div>';
    App.enhanceSelect(m.body.querySelector("#assignManyUser"));
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Next</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var uid = m.body.querySelector("#assignManyUser").value;
      if (!uid) { m.body.querySelector("[data-aerr]").hidden = false; return; }
      App.close(m.el); Owner.change(ids, uid, {});
    };
    App.openModal("assignManyModal");
  }

  // ---------- Owner change (#99, notes L16–L17) ----------
  // Acts ONLY on open follow-ups / tasks assigned to the OLD owner. Follow-ups assigned to other staff stay with them
  // and are not counted. History, notes, timeline and trial approvals never move.
  var Owner = {};
  Owner.itemsOf = function (p) {
    var old = p.ownerUserId; if (!old) return { fus: [], tasks: [] };
    return {
      fus: D.followUps.filter(function (f) { return f.personId === p.id && f.status === "Open" && App.fuAssignee(f) === old; }),
      tasks: D.workTasks.filter(function (t) { return t.personId === p.id && t.status === "Open" && t.assignedUserId === old; })
    };
  };
  Owner.count = function (ids) {
    return ids.reduce(function (n, id) { var p = person(id); if (!p) return n; var it = Owner.itemsOf(p); return n + it.fus.length + it.tasks.length; }, 0);
  };
  // Earliest open due date (follow-ups dueDate, tasks dueAt) among the old owner's items, "YYYY-MM-DD".
  // Q32 (#103): if that date is already past, the new follow-up is due TODAY (bulk too).
  Owner.earliestDue = function (p) {
    var it = Owner.itemsOf(p), d = null;
    it.fus.forEach(function (f) { if (!d || f.dueDate < d) d = f.dueDate; });
    it.tasks.forEach(function (t) { var x = isoDate(t.dueAt); if (!d || x < d) d = x; });
    return d && d < App.todayIso() ? App.todayIso() : d;
  };
  // choice: "move" (default) | "close" (closed by system + ONE new follow-up for the new owner) | "keep" (old owner keeps them).
  Owner.apply = function (ids, newOwnerId, choice, o) {
    o = o || {}; choice = choice || "move";
    var me = App.me(), now = new Date().toISOString(), done = [];
    ids.forEach(function (id) {
      var p = person(id); if (!p || p.ownerUserId === newOwnerId) return;
      var old = p.ownerUserId, it = Owner.itemsOf(p), n = it.fus.length + it.tasks.length, earliest = Owner.earliestDue(p);
      if (choice === "move") {
        it.fus.forEach(function (f) { f.assignedToUserId = newOwnerId; f.ownerUserId = newOwnerId; });
        it.tasks.forEach(function (t) { t.assignedUserId = newOwnerId; });
      } else if (choice === "close") {
        it.fus.forEach(function (f) { f.status = "Closed by system"; f.closedAt = now; f.closeReason = "Owner changed"; });
        it.tasks.forEach(function (t) { t.status = "Closed by system"; t.closedAt = now; t.closeReason = "Owner changed"; });
      }
      p.ownerHistory = p.ownerHistory || [];
      p.ownerHistory.push({ from: old || null, to: newOwnerId, at: now, by: me ? me.id : null, how: o.reason === "reopen" ? "Re-opened" : o.reason === "take" ? "Taken" : o.reason === "askOwn" ? "Asked to own (approved)" : "Changed" });
      p.ownerUserId = newOwnerId; p.unassignedReason = null; p.releaseWarnedAt = null;
      // Event (#104): reason Assigned / Taken / Reopened / TransferPick / CrossBranch / BulkChange.
      var why = { reopen: "Reopened", take: "Taken", transferPick: "TransferPick", crossBranch: "CrossBranch", askOwn: "AskToOwn" }[o.reason] || (ids.length > 1 ? "BulkChange" : "Assigned");
      App.Event.log(p.id, { type: "OwnerChanged", from: old || null, to: newOwnerId, reason: why });
      if (choice === "close" && n) {
        var due = (ids.length === 1 && o.due) || earliest || App.todayIso();
        D.followUps.push({ id: "f" + Date.now() + Math.floor(Math.random() * 100000), personId: p.id, type: "Call", dueDate: due, dueTime: null, ownerUserId: newOwnerId,
          assignedToUserId: newOwnerId, status: "Open", outcome: null, note: "Owner changed · pick up from " + App.firstName(App.byId(D.users, old)), createdAt: now, bySystem: true });
      }
      var what = { move: n + " open item" + (n === 1 ? "" : "s") + " moved", close: n + " closed · 1 new follow-up", keep: n + " kept with " + App.firstName(App.byId(D.users, old)) }[choice];
      App.addTimeline(p.id, "milestone", (old ? "Owner changed from " + App.firstName(App.byId(D.users, old)) + " to " + App.firstName(App.byId(D.users, newOwnerId)) : "Owner set to " + App.firstName(App.byId(D.users, newOwnerId))) +
        " by " + App.firstName(me) + (n ? " · " + what : ""),
        // The timeline shows these as details: from -> to, why, and which follow-ups moved, closed or stayed.
        { change: { from: old || null, to: newOwnerId, reason: why, choice: n ? choice : null, fuIds: it.fus.map(function (f) { return f.id; }) } });
      done.push(p.id);
    });
    App.dataChanged();
    return done;
  };
  Owner.change = function (ids, newOwnerId, opts) {
    opts = opts || {};
    ids = ids.filter(function (id) { var p = person(id); return p && p.ownerUserId !== newOwnerId; });
    if (!ids.length) { if (opts.onDone) opts.onDone(); return; }
    var n = Owner.count(ids), many = ids.length > 1, nu = App.userName(newOwnerId);
    function finish(choice, due) {
      Owner.apply(ids, newOwnerId, choice, { due: due, reason: opts.reason });
      App.toast((many ? ids.length + " leads" : person(ids[0]).name) + " · owner " + nu, "success");
      if (opts.onDone) opts.onDone();
    }
    var allUnassigned = ids.every(function (id) { return !person(id).ownerUserId; });
    if (!n && (opts.silentIfNone || allUnassigned)) { finish("move"); return; }   // nothing to hand over from an unassigned lead
    var m = App.makeModal("ownerModal"), p0 = person(ids[0]);
    m.title.textContent = opts.reason === "reopen" ? "You are the new owner" : "Change owner";
    var head = '<p>' + (many ? "<strong>" + ids.length + " leads</strong>" : "<strong>" + esc(p0.name) + "</strong>" + (p0.ownerUserId ? " · now " + esc(App.userName(p0.ownerUserId)) : " · Unassigned")) +
      " → <strong>" + esc(nu) + "</strong></p>";
    if (!n) {
      m.body.innerHTML = head + '<p class="muted">No open follow-ups or tasks to hand over. History, notes and the timeline stay as they are.</p>';
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Change owner</button>';
      m.foot.querySelector("[data-save]").onclick = function () { App.close(m.el); finish("move"); };
      App.openModal("ownerModal"); return;
    }
    var earliest = many ? null : Owner.earliestDue(p0), oldName = many ? "the old owner" : App.firstName(App.byId(D.users, p0.ownerUserId));
    function opt(v, title, sub, checked) {
      return '<label class="radio-card"><input type="radio" name="ownerChoice" value="' + v + '"' + (checked ? " checked" : "") + '><span><strong>' + esc(title) + '</strong><span class="cell-sub">' + esc(sub) + "</span></span></label>";
    }
    m.body.innerHTML = head +
      '<div class="field"><label>Open follow-ups and tasks (' + n + ") <span class=\"req\">*</span></label>" +
        '<div class="radio-list" role="radiogroup">' +
          opt("move", "Move to the new owner", "They become " + App.firstName(App.byId(D.users, newOwnerId)) + "'s, with the same dates.", true) +
          opt("close", "Close them and create one new follow-up", "Closed by system · Owner changed. One new follow-up for " + App.firstName(App.byId(D.users, newOwnerId)) + (many ? " per lead (due = that lead's earliest open due date, or today if it has passed)." : "."), false) +
          opt("keep", "Keep with the old owner", oldName + " keeps them and still sees the lead while they stay open.", false) +
        "</div>" +
        (many ? '<span class="hint">One choice applies to all ' + ids.length + " leads.</span>" : "") +
      "</div>" +
      (many ? "" : '<div class="field" data-due hidden><label for="ownerDue">New follow-up due</label><input class="input" type="date" id="ownerDue" value="' + esc(earliest || App.todayIso()) + '"><span class="hint">Earliest open due date (today if that date has passed). You can change it.</span></div>') +
      '<p class="hint">Only items assigned to the old owner are counted. Follow-ups other staff hold stay with them. History, notes, timeline and trial approvals never move.</p>';
    m.body.onchange = function () { var d = m.body.querySelector("[data-due]"); if (d) d.hidden = m.body.querySelector('input[name="ownerChoice"]:checked').value !== "close"; };
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Change owner</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var c = m.body.querySelector('input[name="ownerChoice"]:checked').value, d = m.body.querySelector("#ownerDue");
      App.close(m.el); finish(c, d ? d.value : null);
    };
    App.openModal("ownerModal");
  };

  // ---------- Move to another branch (#98, notes L12–L15) ----------
  function sesOf(branchId) { return App.usersWith("leads.own", branchId); }   // #104: access by grid row leads.own
  function canMove(p) { return isOpenLead(p) && App.scopeAllows("leads.move", p); }
  function canPickOnMove(p) { return !!p.ownerUserId && App.scopeAllows("leads.movePickPerson", p); }
  function seField(id, branchId) {
    var list = sesOf(branchId);
    return '<select class="input" id="' + id + '"><option value="">Choose…</option>' + list.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select>";
  }
  function move(personId) {
    var p = person(personId); if (!canMove(p)) return;
    var m = App.makeModal("moveModal"), others = D.branches.filter(function (b) { return b.id !== p.branchId; }), pick = canPickOnMove(p);
    m.title.textContent = "Move to another branch";
    m.body.innerHTML = '<p class="muted">' + esc(p.name) + " · now " + esc(App.branchName(p.branchId)) + (p.ownerUserId ? " · owner " + esc(App.userName(p.ownerUserId)) : " · Unassigned") + "</p>" +
      '<div class="field"><label for="moveBranch">New branch <span class="req">*</span></label><select class="input" id="moveBranch"><option value="">Choose…</option>' +
        others.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label for="moveRemark">Remark <span class="req">*</span></label><textarea class="input" id="moveRemark" rows="2" placeholder="Why is the lead moving? e.g. lives near Golf Course now"></textarea></div>' +
      (pick ? '<div data-pick hidden><div class="field"><label for="movePerson">Follow-up person <span class="req">*</span></label><span data-pick-sel></span><span class="hint">Staff of the new branch who can own leads. They get a follow-up now.</span></div>' +
        '<div class="field"><label for="moveDue">Follow-up due <span class="req">*</span></label><input class="input" type="date" id="moveDue" value="' + isoDate(plusDays(1)) + '" min="' + isoDate(new Date()) + '"></div></div>' : "") +
      '<p class="hint">' + (p.ownerUserId ? "The owner stays " + esc(App.firstName(App.byId(D.users, p.ownerUserId))) + " and keeps their open follow-ups." +
        (pick ? "" : " The new branch's Club Manager picks the follow-up person (\"Transferred in\").") : "The lead stays Unassigned; only the branch changes.") + "</p>" +
      '<span class="error" data-merr hidden></span>';
    var bsel = m.body.querySelector("#moveBranch"); App.enhanceSelect(bsel);
    bsel.onchange = function () {
      var box = m.body.querySelector("[data-pick]"); if (!box) return;
      box.hidden = !bsel.value; box.querySelector("[data-pick-sel]").innerHTML = bsel.value ? seField("movePerson", bsel.value) : "";
      var s2 = box.querySelector("#movePerson"); if (s2) App.enhanceSelect(s2);
    };
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Move lead</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var to = bsel.value, remark = m.body.querySelector("#moveRemark").value.trim(), err = m.body.querySelector("[data-merr]");
      var ps = m.body.querySelector("#movePerson"), due = m.body.querySelector("#moveDue");
      var bad = !to ? "Choose the new branch." : !remark ? "Add a remark: why is the lead moving?" : (pick && ps && !ps.value) ? "Choose the follow-up person." : (pick && due && !due.value) ? "Pick the follow-up date." : "";
      m.body.querySelector("#moveRemark").classList.toggle("invalid", !!to && !remark);
      if (bad) { err.textContent = bad; err.hidden = false; return; }
      Lead.applyMove(p.id, to, remark, pick && ps ? { seId: ps.value, due: due.value } : null);
      App.close(m.el); App.toast(p.name + " moved to " + App.branchName(to), "success");
    };
    App.openModal("moveModal");
  }
  // No UI: move + (optional) follow-up person. Without one, an owned lead is flagged transferredIn for the new branch's CM.
  function applyMove(personId, toBranchId, remark, pickOpt) {
    var p = person(personId), from = p.branchId, me = App.me();
    p.branchId = toBranchId;
    App.addTimeline(p.id, "milestone", "Moved " + App.branchName(from) + " → " + App.branchName(toBranchId) + " by " + App.firstName(me) + " · " + remark);
    App.Event.log(p.id, { type: "BranchMoved", from: from, to: toBranchId, remark: remark, branchId: toBranchId });
    if (!p.ownerUserId) { p.transferredIn = null; App.dataChanged(); return; }       // unassigned stays unassigned, only the branch changes
    if (pickOpt && pickOpt.seId) { p.transferredIn = null; givePerson(p, pickOpt.seId, pickOpt.due); }
    else {
      p.transferredIn = { from: from, by: me ? me.id : null, at: new Date().toISOString() };
      // Notification rules (#108): "Lead transferred in" -> ticked roles of the NEW branch + the owner (directly involved).
      App.Notify.send("transferIn", toBranchId, p.name + " transferred in to " + App.branchName(toBranchId) + " · pick the follow-up person", [p.ownerUserId]);
    }
    App.dataChanged();
  }
  function givePerson(p, seId, due) {
    D.followUps.push({ id: "f" + Date.now() + Math.floor(Math.random() * 1000), personId: p.id, type: "Call", dueDate: due || isoDate(plusDays(1)), dueTime: null,
      ownerUserId: p.ownerUserId, assignedToUserId: seId, status: "Open", outcome: null, note: "Transferred in · first call from " + App.branchName(p.branchId), createdAt: new Date().toISOString() });
    App.addTimeline(p.id, "milestone", "Follow-up person: " + App.firstName(App.byId(D.users, seId)) + " (" + App.branchName(p.branchId) + ") · picked by " + App.firstName(App.me()));
    App.Event.log(p.id, { type: "FollowUpAssigned", to: seId, reason: "TransferPick" });
  }
  // Transferred in (#98, L13): picking needs leads.assign at Branch or higher on the lead (new branch).
  function canPick(p) { var s = App.can("leads.assign"); return !!p && !!p.transferredIn && (s === "Branch" || s === "All") && App.scopeAllows("leads.assign", p, { strictOwn: true }); }
  function pickPerson(personId) {
    var p = person(personId); if (!canPick(p)) return;
    var m = App.makeModal("pickModal"), t = p.transferredIn;
    m.title.textContent = "Pick the follow-up person";
    m.body.innerHTML = '<p class="muted">' + esc(p.name) + " · moved from " + esc(App.branchName(t.from)) + " by " + esc(App.firstName(App.byId(D.users, t.by))) + " · owner stays " + esc(App.userName(p.ownerUserId)) + "</p>" +
      '<div class="field"><label for="pickSe">Follow-up person (' + esc(App.branchName(p.branchId)) + ') <span class="req">*</span></label>' + seField("pickSe", p.branchId) + "</div>" +
      '<div class="field"><label for="pickDue">Follow-up due <span class="req">*</span></label><input class="input" type="date" id="pickDue" value="' + isoDate(plusDays(1)) + '" min="' + isoDate(new Date()) + '"></div>' +
      '<div class="field"><label><input type="checkbox" id="pickOwner" checked> Make them owner</label>' +
        '<span class="hint">Owner change rules apply: you choose what happens to ' + esc(App.firstName(App.byId(D.users, p.ownerUserId))) + "'s open follow-ups. Untick: the owner stays.</span></div>" +
      '<span class="error" data-perr hidden></span>';
    App.enhanceSelect(m.body.querySelector("#pickSe"));
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Give follow-up</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var se = m.body.querySelector("#pickSe").value, due = m.body.querySelector("#pickDue").value, err = m.body.querySelector("[data-perr]");
      if (!se || !due) { err.textContent = !se ? "Choose the follow-up person." : "Pick the follow-up date."; err.hidden = false; return; }
      var mk = m.body.querySelector("#pickOwner").checked;
      p.transferredIn = null; givePerson(p, se, due);
      App.close(m.el); App.toast(App.userName(se) + " will follow up " + p.name, "success"); App.dataChanged();
      if (mk && p.ownerUserId !== se) Owner.change([p.id], se, { reason: "transferPick" });   // #109: owner change rules (#99)
    };
    App.openModal("pickModal");
  }
  // Take this lead (#100, L21): unassigned only, grid row leads.take; branch does not change.
  function canTake(p) { return !!p && p.kind === "Lead" && !p.ownerUserId && p.stage !== "Lost" && App.scopeAllows("leads.take", p); }
  function take(personId) {
    var p = person(personId), me = App.me(); if (!canTake(p) || !me) return;
    p.ownerHistory = p.ownerHistory || []; p.ownerHistory.push({ from: null, to: me.id, at: new Date().toISOString(), by: me.id, how: "Taken" });
    p.ownerUserId = me.id; p.unassignedReason = null;
    App.addTimeline(p.id, "milestone", "Taken by " + App.firstName(me));
    App.Event.log(p.id, { type: "OwnerChanged", from: null, to: me.id, reason: "Taken" });
    App.toast("You own " + p.name + " now", "success"); App.dataChanged();
  }

  // ---------- Cross-branch work (#105, #106) ----------
  // Take over on the trigger (setting crossBranchOwnerChange): lead moves to my branch, I become the owner, the old owner's
  // open follow-ups / tasks close "Closed by system · Taken over by <branch>". The inactivity clock restarts (ownerHistory).
  function crossTakeOver(p, uid) {
    var u = App.byId(D.users, uid), from = p.branchId, to = u.branchIds.indexOf(App.state.branchId) > -1 ? App.state.branchId : u.branchIds[0];
    var old = p.ownerUserId, now = new Date().toISOString(), why = "Taken over by " + App.branchName(to);
    if (old === uid && from === to) return;
    D.followUps.forEach(function (f) {
      if (f.personId !== p.id || f.status !== "Open" || !old || App.fuAssignee(f) !== old) return;
      f.status = "Closed by system"; f.closedAt = now; f.closeReason = why;
      App.Event.log(p.id, { type: "FollowUpClosed", from: old, reason: "System", remark: why });
    });
    D.workTasks.forEach(function (t) { if (t.personId === p.id && t.status === "Open" && old && t.assignedUserId === old) { t.status = "Closed by system"; t.closedAt = now; t.closeReason = why; } });
    // my own open follow-up stays mine; it now also counts as the owner's
    D.followUps.forEach(function (f) { if (f.personId === p.id && f.status === "Open" && App.fuAssignee(f) === uid) f.ownerUserId = uid; });
    p.branchId = to; p.transferredIn = null;
    p.ownerHistory = p.ownerHistory || []; p.ownerHistory.push({ from: old || null, to: uid, at: now, by: uid, how: "Cross-branch" });
    p.ownerUserId = uid; p.unassignedReason = null; p.releaseWarnedAt = null;
    App.Event.log(p.id, { type: "BranchMoved", from: from, to: to, reason: "CrossBranch", branchId: to });
    App.Event.log(p.id, { type: "OwnerChanged", from: old || null, to: uid, reason: "CrossBranch", branchId: to,
      text: "Taken over by " + App.firstName(u) + " (" + App.branchName(to) + ") from " + (old ? App.firstName(App.byId(D.users, old)) + " (" + App.branchName(from) + ")" : "Unassigned") + " · open follow-ups closed by system" });
    App.Notify.send("crossBranch", from, p.name + " was taken over by " + App.userName(uid) + " (" + App.branchName(to) + ")", [old]);
  }
  function crossSetting() { return App.setting("crossBranchOwnerChange") || "On sale"; }
  // Add a follow-up for myself on another branch's lead (walk-in / inquiry). o.sellHere: Sell here (remark required), then Convert.
  function crossFollowUp(personId, o) {
    o = o || {};
    var p = person(personId), me = App.me();
    if (!p || !(o.sellHere ? App.Cross.canSellHere(p) : App.Cross.canFollowUp(p))) return;
    var m = App.makeModal("crossModal"), owner = p.ownerUserId ? App.userName(p.ownerUserId) : "Unassigned", set = crossSetting();
    m.title.textContent = o.sellHere ? "Sell here" : "Add a follow-up for myself";
    var effect = set === "Never" ? "Owner and branch stay (" + owner + ", " + App.branchName(p.branchId) + ")" + (o.sellHere ? "; you are the sales rep." : ".")
      : set === "On first follow-up" ? "You become the owner now and the lead moves to " + App.branchName(App.Cross.myBranch()) + "."
      : o.sellHere ? "When the sale is saved, you become the owner and the lead moves to " + App.branchName(App.Cross.myBranch()) + "."
      : "Owner stays " + owner + " until a sale; if you sell, you become the owner.";
    m.body.innerHTML = '<p class="muted">' + esc(p.name) + " · " + esc(App.branchName(p.branchId)) + " · Owner: " + esc(owner) + "</p>" +
      (o.sellHere ? "" : '<div class="field"><label for="crossDue">Follow-up due <span class="req">*</span></label><input class="input" type="date" id="crossDue" value="' + App.todayIso() + '" min="' + App.todayIso() + '"></div>') +
      '<div class="field"><label for="crossRemark">Remark' + (o.sellHere ? ' <span class="req">*</span>' : "") + '</label><textarea class="input" id="crossRemark" rows="2" placeholder="e.g. walked in at ' + esc(App.branchName(App.Cross.myBranch())) + ', wants to join today"></textarea></div>' +
      '<p class="hint" data-cross-effect>' + esc(effect) + ' <span class="cell-sub">(Settings: "' + esc(set) + '")</span> ' + esc(App.firstName(App.byId(D.users, p.ownerUserId))) + " is told.</p>" +
      '<span class="error" data-cerr hidden></span>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>' + (o.sellHere ? "Continue to sale" : "Add follow-up") + "</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      var remark = m.body.querySelector("#crossRemark").value.trim(), due = m.body.querySelector("#crossDue"), err = m.body.querySelector("[data-cerr]");
      if (o.sellHere && !remark) { err.textContent = "Add a remark: why are you selling this lead here?"; err.hidden = false; m.body.querySelector("#crossRemark").classList.add("invalid"); return; }
      if (due && !due.value) { err.textContent = "Pick the follow-up date."; err.hidden = false; return; }
      App.close(m.el);
      applyCross(p.id, { sellHere: !!o.sellHere, remark: remark, due: due ? due.value : App.todayIso() });
      if (o.sellHere) App.Convert.open(p.id, { sellHere: true });
      else App.openProfile(p.id, { state: "normal" });
    };
    App.openModal("crossModal");
  }
  // No UI: my follow-up (makes the lead "Own" for me, #97) + events + notification; "On first follow-up" takes over now.
  function applyCross(personId, o) {
    var p = person(personId), me = App.me(), from = p.branchId, now = new Date().toISOString();
    var f = { id: "f" + Date.now() + Math.floor(Math.random() * 100000), personId: p.id, type: o.sellHere ? "Visit" : "Call", dueDate: o.due || App.todayIso(), dueTime: null,
      ownerUserId: p.ownerUserId, assignedToUserId: me.id, status: "Open", outcome: null, note: (o.sellHere ? "Sell here" : "Cross-branch") + (o.remark ? " · " + o.remark : ""), createdAt: now };
    D.followUps.push(f);
    App.Event.log(p.id, { type: "FollowUpAssigned", to: me.id, reason: "CrossBranch", remark: o.remark,
      text: App.firstName(me) + " (" + App.branchName(App.Cross.myBranch()) + ") added a follow-up for " + (me.id === f.assignedToUserId ? "themselves" : App.userName(f.assignedToUserId)) + (o.remark ? " · " + o.remark : "") });
    if (o.sellHere) App.Event.log(p.id, { type: "SellHereStarted", to: me.id, remark: o.remark, text: "Sell here started by " + App.firstName(me) + " (" + App.branchName(App.Cross.myBranch()) + ") · " + o.remark });
    App.Notify.send("crossBranch", from, App.userName(me.id) + " (" + App.branchName(App.Cross.myBranch()) + ") " + (o.sellHere ? "started a sale on " : "added a follow-up on ") + p.name + " · " + App.branchName(from), [p.ownerUserId]);
    if (crossSetting() === "On first follow-up") crossTakeOver(p, me.id);
    App.dataChanged();
    return f;
  }

  // Human sentence for a finished follow-up: "Priya called · Interested · next call Fri"
  // A done follow-up in parts, so the timeline can show the outcome as a badge and the next follow-up as a chip.
  // #137 D: "Arjun SE talked · Call later" / "Arjun SE couldn't call"; next = "↻ Rescheduled the Call 28 Nov → 5 Dec" or "→ Next: Visit Sun 7 Dec, 10 am".
  function doneParts(f) {
    var by = f.doneByUserId || App.fuAssignee(f), o = App.FU.outcomeOf(f), talked = !o || o.group === "Talked";
    var n = f.nextId && App.byId(D.followUps, f.nextId), resched = n && (f.nextKind === "reschedule" || (!f.nextKind && n.rescheduledFromId === f.id));
    var next = !n ? null : resched
      ? { fu: n, kind: "reschedule", text: "Rescheduled the " + f.type + " " + App.fmtDay(App.dueIso(f)).replace(/^\w+, /, "") + " → " + App.fmtDay(App.dueIso(n)).replace(/^\w+, /, "") }
      : { fu: n, kind: "next", text: "Next: " + n.type + " " + App.fmtShortWhen(App.dueIso(n)) };
    return { type: f.type, by: by, talked: talked, verb: talked ? "talked" : (f.outcome === "Couldn't call" ? "couldn't call" : "didn't talk"),
      title: App.userTag(by) + " " + (talked ? "talked" : "didn't talk"), outcome: f.outcome, reasonText: o && o.text === "Reason", next: next,
      noNext: f.noNextReason ? "No next follow-up · reason: " + f.noNextReason : null };
  }
  function describeDone(f) {
    var d = doneParts(f);
    return App.userTag(d.by) + " " + d.verb + (d.verb === "couldn't call" ? "" : " · " + d.outcome) + (d.next ? " · " + d.next.text : "") + (f.noNextReason ? " · no next follow-up · reason: " + f.noNextReason : "");
  }

  // #173: Reschedule from the Follow-ups page (assignee only): move the same follow-up to a new date; no outcome logged.
  function reschedule(fid) {
    var f = App.byId(D.followUps, fid), p = f && App.byId(D.people, f.personId); if (!f || !p) return;
    var m = App.makeModal("fuReschedModal"), tm = new Date(); tm.setDate(tm.getDate() + 1);
    var iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    m.title.textContent = "Reschedule · " + f.type + " · " + p.name;
    m.body.innerHTML = '<p class="help">Now due ' + esc(App.fmtDue(f)) + '. Moves this follow-up to a new date; to log what happened, use Log outcome.</p>' +
      '<div class="field"><label for="frDate">New date <span class="req">*</span></label><input class="input in-md" type="date" id="frDate" min="' + iso(new Date()) + '" value="' + iso(tm) + '"><span class="error" data-fr-err hidden>Pick a date from today on.</span></div>' +
      '<div class="field"><label for="frTime">Time</label><input class="input in-sm" type="time" id="frTime" value="' + esc(f.dueTime || "") + '"><span class="hint">Leave empty for any time.</span></div>' +
      '<div class="field"><label for="frWhy">Reason</label><input class="input in-full" id="frWhy" placeholder="e.g. Asked to call after the weekend"></div>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Reschedule</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var d = m.body.querySelector("#frDate").value, ok = d && d >= iso(new Date());
      m.body.querySelector("[data-fr-err]").hidden = !!ok; if (!ok) return;
      var from = App.fmtDue(f); f.dueDate = d; f.dueTime = m.body.querySelector("#frTime").value || null;
      var why = m.body.querySelector("#frWhy").value.trim();
      App.addTimeline(p.id, "milestone", App.firstName(App.me()) + " rescheduled the " + f.type + " · " + from + " → " + App.fmtDue(f) + (why ? " · " + why : ""));
      App.close(m.el); App.toast(f.type + " moved to " + App.fmtDue(f), "success"); App.dataChanged();
    };
    App.openModal("fuReschedModal");
    if (App.enhanceDate) App.enhanceDate(m.body.querySelector("#frDate"));
  }
  App.Followup = { reschedule: reschedule, mountForm: mountForm, openAdd: openAdd, openOutcome: openOutcome, cancel: cancel, close: closeFu, canClose: canClose, isAssignee: isAssignee, nextRequired: nextRequired, create: create,
    describeDone: describeDone, doneParts: doneParts, isOpenLead: isOpenLead, closeBySystem: closeBySystem, blockReason: blockReason, openFollowUps: openFollowUps };
  var Lead = { markLost: markLost, reopen: reopen, assign: assign, assignMany: assignMany, move: move, applyMove: applyMove, pickPerson: pickPerson, take: take,
    canMove: canMove, canPick: canPick, canTake: canTake, canAssignFollowUp: canAssignFollowUp,
    crossFollowUp: crossFollowUp, applyCross: applyCross, crossTakeOver: crossTakeOver, crossSetting: crossSetting };
  // Ask to own · review (#136 4): Approve / Reject with a reason (required to reject). The lead moves to the requester ONLY on
  // approval, through the owner-change dialog (open follow-ups / tasks). Owner + requester are notified either way.
  function reviewOwn(rid) {
    var r = App.byId(D.ownRequests, rid), p = r && person(r.personId); if (!r || !p || r.status !== "Pending") return;
    var by = App.byId(D.users, r.byUserId), m = App.makeModal("ownReviewModal"), decision = "";
    m.title.textContent = "Ask to own · " + p.name;
    m.body.innerHTML = "<p><strong>" + esc(by.name) + "</strong> (" + esc(App.branchName(r.branchId)) + ") asks to own <strong>" + esc(p.name) + "</strong> · " + esc(App.branchName(p.branchId)) +
        " · now " + esc(p.ownerUserId ? App.userName(p.ownerUserId) : "Unassigned") + " · asked " + esc(App.fmtShortWhen(r.at)) + "</p>" +
      '<div class="seg" role="radiogroup" aria-label="Decision">' + [["Approved", "Approve"], ["Rejected", "Reject"]].map(function (d) {
        return '<button type="button" class="seg-btn" role="radio" aria-checked="false" data-own-dec="' + d[0] + '">' + d[1] + "</button>"; }).join("") + "</div>" +
      '<span class="error" data-own-derr hidden>Choose Approve or Reject.</span>' +
      '<div class="field mt-2"><label for="ownReason">Reason <span class="req" data-own-req hidden>*</span></label><textarea class="input" id="ownReason" rows="2" placeholder="e.g. Walked in at Sec 31, Priya has been calling"></textarea>' +
      '<span class="error" data-own-rerr hidden>A reason is needed to reject.</span></div>' +
      '<p class="hint">Approve changes the owner to ' + esc(App.userLabel(by)) + (r.branchId !== p.branchId ? " and moves the lead to " + esc(App.branchName(r.branchId)) + "; open follow-ups go to " + esc(App.firstName(by)) + " with the same dates. " : " (same branch). ") +
        (r.byUserId === App.me().id ? "You may approve your own request." : "") + "</p>";
    m.body.onclick = function (e) {
      var b = e.target.closest("[data-own-dec]"); if (!b) return; decision = b.dataset.ownDec;
      m.body.querySelectorAll("[data-own-dec]").forEach(function (x) { x.classList.toggle("active", x === b); x.setAttribute("aria-checked", x === b); });
      m.body.querySelector("[data-own-req]").hidden = decision !== "Rejected"; m.body.querySelector("[data-own-derr]").hidden = true;
    };
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save decision</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var reason = m.body.querySelector("#ownReason").value.trim();
      if (!decision) { m.body.querySelector("[data-own-derr]").hidden = false; return; }
      if (decision === "Rejected" && !reason) { m.body.querySelector("[data-own-rerr]").hidden = false; m.body.querySelector("#ownReason").classList.add("invalid"); return; }
      App.close(m.el);
      var cross = r.branchId !== p.branchId;
      App.Cross.decideOwn(r.id, decision, reason);
      if (decision === "Approved" && cross) { Owner.apply([p.id], r.byUserId, "move", { reason: "askOwn" }); App.toast(p.name + " · moved to " + App.branchName(r.branchId) + " · owner " + App.userLabel(r.byUserId), "success"); }
      else if (decision === "Approved") Owner.change([p.id], r.byUserId, { reason: "askOwn" });
      else { App.toast("Ask to own rejected · " + p.name, ""); App.dataChanged(); }
    };
    App.openModal("ownReviewModal");
  }
  Lead.reviewOwn = reviewOwn;
  App.Lead = Lead; App.Owner = Owner;
})();
