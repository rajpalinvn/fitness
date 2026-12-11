/* Release 2 (docs/release-2-spec.md, decisions #160–#163): the regular client Assessment and the Onboarding checklist.
   Loaded after pt-ui.js on every page that opens a profile. Dummy data: shared/data.js (D.assessments, D.assessOutcomes,
   D.assessForms, D.onboardItems). Staff work stays three kinds: Follow-up · Task · Assessment. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon;
  function user(id) { return App.byId(D.users, id); }
  function person(id) { return App.byId(D.people, id); }
  function today() { return App.todayIso(); }
  function addDays(iso, n) { var d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function isoOf(at) { var d = new Date(at); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function daysBetween(a, b) { return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5); }
  function me() { return App.demoUser() || App.me(); }
  function setNum(k) { var v = App.setting(k); return v === "" || v == null ? null : Number(v); }
  function trainersAt(bid) { return D.users.filter(function (u) { return u.roleKey === "TRAINER" && u.active !== false && u.branchIds.indexOf(bid) > -1; }); }
  App.hasRunningPt = function (p) { var st = p && p.pt && App.packageStatus(p.pt); return !!st && st.key !== "expired" && new Date(p.pt.start) <= new Date(); };

  // ======================= Assessment =======================
  var AS = App.Assessment = {
    STEPS: ["Trainer and date", "Forms", "Numbers", "Goal and notes", "Outcome"],
    NEXT: { quote: "Create quote (pre-filled)", trial: "Book PT trial (linked to this assessment)", followup: "Follow-up date", reason: "Reason", none: "Nothing", change: "Change trainer or plan" },
    FOR: { nopt: "Client without PT", pt: "Client with PT", any: "Anyone" },
    list: function (p) { return D.assessments.filter(function (r) { return r.personId === p.id; }).sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; }); },
    open: function (p) { return AS.list(p).filter(function (r) { return r.status !== "Closed"; })[0] || null; },
    lastClosed: function (p) { var l = AS.list(p).filter(function (r) { return r.status === "Closed"; }); return l[l.length - 1] || null; },
    isFirst: function (r) { return !D.assessments.some(function (x) { return x.personId === r.personId && x.status === "Closed" && x !== r; }); },
    outcome: function (id) { return App.byId(D.assessOutcomes, id); },
    // Who: manager = assessment.work Branch / All on this client (MXM / CM / RM / CEO); trainer = Own = assigned to me.
    manager: function (p) { var v = App.can("assessment.work"); return (v === "Branch" || v === "All") && App.scopeAllows("assessment.work", p, { strictOwn: true }); },
    canWork: function (r) { var p = person(r.personId); if (AS.manager(p)) return true; return App.can("assessment.work") === "Own" && r.trainerUserId === (me() || {}).id; },
    canSeeForms: function (r) { var v = App.can("healthForms.view"), u = me(); if (v === "All") return true; if (v === "Branch") return u.branchIds.indexOf(r.branchId) > -1; if (v === "Own") return r.trainerUserId === u.id; return false; },
    windowEnd: function (r) { return r.windowEnd || addDays(r.dueDate, setNum("assessWindowDays") || 7); },
    overdue: function (r) { return r.status !== "Closed" && AS.windowEnd(r) < today(); },
    daysLeft: function (r) { return daysBetween(today(), AS.windowEnd(r)); },
    // One line of detail, same on the list, the profile card and Today: "Step 3 of 5 · trainer Rahul · 4 days left".
    // #170: stepNow = the step on screen (wizard), so the info box and this line always say the same step.
    // noBy: leave out the finish-by date (the Assessments list shows it in its own Due column)
    detail: function (r, stepNow, noBy) {
      if (r.status === "Closed") { var o = AS.outcome(r.outcome); return (o ? o.name : "Closed") + " · " + App.fmtIsoDate(isoOf(r.closedAt)); }
      var left = AS.daysLeft(r), tail = left < 0 ? "overdue " + (-left) + (left === -1 ? " day" : " days") : left === 0 ? "last day today" : left + (left === 1 ? " day left" : " days left");
      // #170: "Due 4 Dec · finish by 11 Dec · 1 day left" (the days count to the finish-by date, so say that date too)
      var by = noBy ? "" : "finish by " + App.fmtIsoDate(AS.windowEnd(r)) + " · ";
      if (r.status === "Due") return "Due " + App.fmtIsoDate(r.dueDate) + (r.by ? " · opened by " + App.firstName(user(r.by)) : " · by System") + " · " + by + tail;
      return "Step " + (stepNow || AS.stepOf(r)) + " of 5 · trainer " + App.firstName(user(r.trainerUserId)) + " · " + by + tail;
    },
    // #170 Q47: "Sent for review" is a label, not a status: In progress with steps 2-4 done (trainer sent it), waiting for MXM / CM.
    inReview: function (r) { return r.status === "InProgress" && r.step >= 4; },
    reviewChip: function (r) { return AS.inReview(r) ? '<span class="badge badge-review" data-as-review>Sent for review</span>' : ""; },
    // #171: a trainer's next free slot from now: their weekly availability, not on leave, not taken by a PT session, a PT
    // trial day or an assessment (an assessment holds its time, or the day's first slot when it has no time). Looks 14 days ahead.
    nextFree: function (uid) {
      var PT = App.PT, d = today(), DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      for (var i = 0; i < 14; i++, d = addDays(d, 1)) {
        var day = d, wk = PT.avail(uid).week[DN[new Date(day + "T00:00").getDay()]] || [];
        var held = D.assessments.filter(function (x) { return x.trainerUserId === uid && x.status !== "Closed" && x.date === day; }).map(function (x) { return x.time || wk[0]; });
        var free = PT.freeSlots(uid, day).filter(function (t) { return held.indexOf(t) < 0; });
        if (free.length) return { date: day, time: free[0] };
      }
      return null;
    },
    nextFreeText: function (uid) { var n = AS.nextFree(uid); return n ? (n.date === today() ? "today" : n.date === addDays(today(), 1) ? "tomorrow" : App.fmtIsoDate(n.date)) + " " + App.PT.timeText(n.time) : "no free slot in 14 days"; },
    // #171 context panel: health flag (only for people who may see health forms)
    healthFlag: function (p, r) {
      if (r && !AS.canSeeForms(r)) return '<span class="muted">Private (health forms)</span>';
      var ff = (D.fitnessForms || []).filter(function (f) { return f.personId === p.id; }).slice(-1)[0], h = ff ? ff.health.filter(function (x) { return x !== "None"; }).concat(ff.healthOther ? [ff.healthOther] : []) : [];
      var doc = AS.list(p).filter(function (x) { return x.doctor === "Yes"; }).slice(-1)[0];
      if (doc) h.push("doctor clearance" + (doc.doctorNote ? ": " + doc.doctorNote : ""));
      return h.length ? '<span class="badge badge-warning" data-health-flag>Health notes</span> <span class="cell-sub">' + esc(h.join(", ")) + "</span>" : '<span class="muted" data-health-flag>None noted</span>';
    },
    stepOf: function (r) { return r.status === "Due" ? 1 : Math.max(1, Math.min(5, r.step + 1)); },
    badge: function (r) {
      if (AS.overdue(r)) return '<span class="badge badge-danger" data-as-stage="overdue">Overdue</span>';
      var m = { Due: ["badge-warning", "Due"], InProgress: ["badge-info", "In progress"], Closed: ["badge-success", "Closed"] }[r.status];
      return '<span class="badge ' + m[0] + '" data-as-stage="' + r.status + '">' + m[1] + "</span>";
    },
    // System opens Due only for Active / Renewal due clients. Expired: by hand only. Ex-client: no.
    systemEligible: function (p) { var s = p && p.kind === "Client" && p.membership && App.packageStatus(p.membership); return !!s && (s.key === "active" || s.key === "renewal"); },
    handEligible: function (p) { var s = p && p.kind === "Client" && App.clientStatus && App.clientStatus(p); return !!s && s.key !== "ex" && !AS.open(p); },
    nextDue: function (p) {
      var last = AS.lastClosed(p); if (last) return addDays(isoOf(last.closedAt), setNum("assessEveryDays") || 45);
      if (AS.list(p).length) return null;
      var join = isoOf(p.joinedAt), go = D.r2GoLive;
      if (join >= go) return join;   // new client: due on the join date
      // Go-live: existing clients spread over the first 45 days by join date.
      var old = D.people.filter(function (x) { return x.kind === "Client" && x.joinedAt && isoOf(x.joinedAt) < go; }).sort(function (a, b) { return new Date(a.joinedAt) - new Date(b.joinedAt); });
      var i = old.indexOf(p); return addDays(go, Math.floor(i * 45 / Math.max(1, old.length)));
    },
    create: function (p, o) {
      o = o || {};
      var r = { id: "as" + Date.now() + Math.floor(Math.random() * 1000), personId: p.id, branchId: p.branchId, status: "Due", by: o.by || null, note: o.note || "", dueDate: o.dueDate || today(), createdAt: new Date().toISOString(),
        trainerUserId: null, assignedBy: null, date: null, windowEnd: null, step: 0, forms: {}, doctor: null, doctorNote: "", numbers: {}, goal: "", strengths: "", weak: "", outcome: null, outcomeNote: "", followUpDate: null, closedAt: null, closedBy: null, resched: [], ptTrialId: null };
      D.assessments.push(r); return r;
    },
    // MOCKUP page-load job (the real app: the existing 02:00 nightly job). Opens Due when it is due, one open per client, daily cap.
    run: function () {
      var cap = setNum("assessDailyCap"), madeToday = D.assessments.filter(function (r) { return !r.by && isoOf(r.createdAt) === today(); }).length, n = 0;
      D.people.forEach(function (p) {
        if (!AS.systemEligible(p) || AS.open(p)) return;
        var due = AS.nextDue(p); if (!due || due > today()) return;
        if (cap != null && madeToday >= cap) return;
        AS.create(p, { dueDate: due }); madeToday++; n++;
      });
      return n;
    },
    // MXM / CM opens one by hand (any client, any time, also expired); SE "PT interest" on a client opens one Due today.
    openByHand: function (pid, note) {
      var p = person(pid); if (!AS.handEligible(p)) { App.toast(AS.open(p) ? "This client already has an open assessment" : "Ex-clients don't get an assessment", "error"); return null; }
      var r = AS.create(p, { by: me().id, note: note || "" });
      App.addTimeline(p.id, "milestone", "Assessment due today · opened by " + App.firstName(me()) + (note ? " · " + note : ""));
      App.dataChanged(); return r;
    },
    linkTrial: function (p, trial) {   // a PT trial booked while an assessment is open links to it (no second entry)
      var r = AS.open(p) || AS.list(p).filter(function (x) { return x.status === "Closed" && x.outcome === "ao2" && !x.ptTrialId; }).pop();
      if (!r) return null; r.ptTrialId = trial.id; App.addTimeline(p.id, "milestone", "PT trial linked to the assessment"); return r;
    },
    outcomesFor: function (p) { var pt = App.hasRunningPt(p); return D.assessOutcomes.filter(function (o) { return o.active && (o.for === "any" || (o.for === "pt") === pt); }); },
    bmi: function (n) { return n && n.height && n.weight ? Math.round(n.weight / Math.pow(n.height / 100, 2) * 10) / 10 : null; },
    reschedule: function (id) {
      var r = App.byId(D.assessments, id), p = person(r.personId), m = App.makeModal("asReschedModal"), err = {};
      m.title.textContent = "Reschedule · " + p.name;
      function draw(v) {
        m.body.innerHTML = (r.resched.length >= 2 ? '<div class="callout callout-warn" data-as-hint>' + icon("info") + "<span>Rescheduled " + r.resched.length + " times already. Close with a reason? (a hint, not a block)</span></div>" : "") +
          '<div class="field"><label for="asNewDate">New date <span class="req">*</span></label><input class="input" type="date" id="asNewDate" value="' + esc(v.date || "") + '" min="' + today() + '">' + (err.date ? '<span class="error">' + err.date + "</span>" : "") + '<span class="hint">The ' + (setNum("assessWindowDays") || 7) + "-day window moves with it.</span></div>" +
          '<div class="field"><label for="asReason">Reason <span class="req">*</span></label><input class="input" id="asReason" value="' + esc(v.reason || "") + '" placeholder="e.g. Client travelling">' + (err.reason ? '<span class="error">' + err.reason + "</span>" : "") + "</div>";
      }
      draw({});
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Reschedule</button>';
      m.foot.querySelector("[data-save]").onclick = function () {
        var v = { date: m.body.querySelector("#asNewDate").value, reason: m.body.querySelector("#asReason").value.trim() }; err = {};
        if (!v.date) err.date = "Pick the new date."; if (!v.reason) err.reason = "Add a reason.";
        if (err.date || err.reason) { draw(v); return; }
        r.resched.push({ from: r.date || r.dueDate, to: v.date, reason: v.reason, by: me().id, at: new Date().toISOString() });
        r.date = v.date; r.windowEnd = addDays(v.date, setNum("assessWindowDays") || 7);
        App.addTimeline(p.id, "milestone", "Assessment rescheduled to " + App.fmtIsoDate(v.date) + " · " + v.reason);
        App.close(m.el); App.toast("Rescheduled to " + App.fmtIsoDate(v.date), "success"); App.dataChanged();
      };
      App.openModal("asReschedModal");
    },
    // The step wizard (Next / Previous, like membership sell). Opens in the profile drawer (work mode) or, with opts.modal, in a modal (trainer app).
    wizard: function (id, opts) {
      opts = opts || {};
      var r = App.byId(D.assessments, id), p = person(r.personId), tr = !!opts.modal, mgr = !tr && AS.manager(p), first = AS.isFirst(r), err = {};
      // #178: ONE entry. Outside the trainer app the form lives in the client profile's Assessment tab (no separate work-mode drawer).
      if (!opts.modal && !opts.box) { App.openProfile(p.id, { tab: "assessment", asOpen: id, state: "normal" }); return; }
      // opts.modal = the trainer app: the signed-in trainer works steps 2–4 of an assessment assigned to them.
      if (tr ? r.trainerUserId !== me().id : !AS.canWork(r)) { App.toast("Only MXM / CM or the assigned trainer can work on this assessment", "error"); return; }
      var C = JSON.parse(JSON.stringify({ trainer: r.trainerUserId || "", date: r.date || today(), forms: r.forms, doctor: r.doctor, doctorNote: r.doctorNote, numbers: r.numbers, goal: r.goal, strengths: r.strengths, weak: r.weak, outcome: r.outcome || "", outcomeNote: r.outcomeNote, followUpDate: r.followUpDate || "" }));
      var step = opts.step || (r.status === "Due" ? 1 : Math.min(5, Math.max(mgr ? 1 : 2, r.step + 1)));
      if (!mgr && step === 1) step = 2;
      var box;
      if (opts.box) box = opts.box;   // #175 split view: the wizard draws in the page's right pane
      else if (opts.modal) { var mm = App.makeModal("asWizardModal"); box = { title: mm.title, body: mm.body, foot: mm.foot, exit: function () { App.close(mm.el); App.dataChanged(); } }; App.openModal("asWizardModal"); }
      else { var dm = App.DrawerMode.open(p.id, { key: "assessment", id: "asMode", title: "Assessment" }); box = dm; }
      if (!opts.box) box.title.textContent = "Assessment" + (opts.modal ? " · " + p.name : "");
      function forms() { return D.assessForms.filter(function (f) { return f.active && (f.when === "every" || first); }); }
      // #169 Part 25 = docs/designs/AssessSteps.dc.html (variant A): three stage boxes Open / In progress / Closed with NOW / DONE / LATER.
      var closed = false;
      function stage(n, title, mo, inner, who) {
        return '<div class="as-stage as-' + mo + '" data-as-stage-box="' + n + '"><div class="as-stage-top"><span class="as-stage-name">' + n + " · " + title + '</span><span class="as-tag as-tag-' + mo + '">' + { now: "NOW", done: "DONE", later: "LATER" }[mo] + "</span></div>" +
          '<div class="as-stage-steps">' + inner + '</div><span class="as-stage-who">' + who + "</span></div>";
      }
      function num(k, label, mo) { return '<span class="as-sub"><span class="as-num as-' + mo + '">' + (mo === "done" ? icon("check", "ico-sm") : k) + "</span>" + label + "</span>"; }
      function stepper() {
        var m1 = step === 1 && !closed ? "now" : "done", m2 = closed || step === 5 ? "done" : step === 1 ? "later" : "now", m3 = closed ? "done" : step === 5 ? "now" : "later";
        var sub = function (k) { return closed || step > k ? "done" : step === k ? "now" : "later"; };
        var arrow = '<span class="as-arrow" aria-hidden="true">' + icon("chevron-right", "ico-sm") + "</span>";
        return '<div class="as-stages" aria-label="Stages">' +
          stage(1, "OPEN", m1, num(1, "Trainer and date", m1), "MXM / CM assigns") + arrow +
          stage(2, "IN PROGRESS", m2, num(2, "Forms", sub(2)) + num(3, "Numbers", sub(3)) + num(4, "Goal and notes", sub(4)), "Trainer fills during / after the session") + arrow +
          stage(3, "CLOSED", m3, num(5, "Outcome", m3), "MXM / CM reviews and closes") + "</div>";
      }
      var MSG = { 1: ["Step 1 of 5 · Trainer and date (MXM / CM).", "Only pick the trainer and date. When you assign, it moves to In progress and the trainer is notified."],
        2: ["Step 2 of 5 · Forms (trainer).", "Upload the forms the gym uses. Only the pre-assessment is required, and only the first time."],
        3: ["Step 3 of 5 · Numbers (optional).", "Fill what you measured; leave the rest empty. BMI is worked out from height and weight."],
        4: ["Step 4 of 5 · Goal and notes (optional).", "When done, send it for review. MXM / CM then picks the outcome."],
        5: ["Step 5 of 5 · Outcome (MXM / CM only).", "Pick one outcome. Each opens its next action, already filled for this client."] };
      function msg() { var x = closed ? ["Closed.", "The next assessment is scheduled automatically."] : MSG[step];
        return '<div class="as-msg" data-as-msg>' + icon("info", "ico-sm") + "<div><strong>" + esc(x[0]) + "</strong><span>" + esc(x[1]) + "</span></div></div>"; }
      function statusText() { return closed ? "Closed" : r.status === "Due" ? "Open" : step === 5 || AS.inReview(r) ? "In progress · Sent for review" : "In progress"; }   // #170 Q47: label, not a status
      function fld(label, req, inner, e, hint) { return '<div class="field"><label>' + label + (req ? ' <span class="req">*</span>' : "") + "</label>" + inner + (e ? '<span class="error">' + esc(e) + "</span>" : "") + (hint ? '<span class="hint">' + hint + "</span>" : "") + "</div>"; }
      // #172 C7: the body is section cards (border, small padding, equal gaps), never one big empty card.
      function sec(title, html, attr) { return '<section class="wm-card wm-sec"' + (attr ? " " + attr : "") + '><h4 class="wm-sec-title">' + esc(title) + "</h4>" + html + "</section>"; }
      function body() {
        if (closed) return stepper() + msg() + summary();
        var det = opts.inTab ? "" : '<p class="muted wm-sec-sub" data-as-detail>' + esc(AS.detail(r, closed ? null : step)) + "</p>", h = msg();   // #178: in the tab the sub-header already says due / finish by / trainer
        if (step === 1) {
          if (!mgr) return h + sec("Trainer and date", det + '<p class="hint">MXM / CM picks the trainer and the date.</p>');
          // #171: each trainer shows the next free slot; the date has quick chips Today / Tomorrow / Pick date
          var nf = C.trainer && AS.nextFree(C.trainer), td = today(), tm = addDays(td, 1);
          var s1 = fld("Trainer", true, '<select class="input in-md" id="asWzTrainer"><option value="">Choose a trainer</option>' + trainersAt(p.branchId).map(function (u) { return '<option value="' + u.id + '"' + (u.id === C.trainer ? " selected" : "") + ">" + esc(u.name) + " · next free " + esc(AS.nextFreeText(u.id)) + "</option>"; }).join("") + "</select>", err.trainer,
              C.trainer ? 'Next free slot: <strong data-as-nextfree>' + esc(AS.nextFreeText(C.trainer)) + "</strong>" + (nf && nf.date !== C.date ? ' · <button type="button" class="link-btn" data-asw="date" data-v="' + nf.date + '">Use this day</button>' : "") + " · the trainer gets notified" : "The trainer gets notified"), s2 =
            fld("Assessment date", true, '<div class="chips as-date-chips" role="radiogroup" aria-label="Quick date">' + [[td, "Today"], [tm, "Tomorrow"]].map(function (x) { var on = C.date === x[0]; return '<button type="button" class="chip' + (on ? " selected" : "") + '" role="radio" aria-checked="' + on + '" data-asw="date" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("") +
              '<button type="button" class="chip' + (C.date !== td && C.date !== tm ? " selected" : "") + '" data-asw="pickdate">Pick date</button></div>' +
              '<input class="input in-md" type="date" id="asDate" value="' + esc(C.date) + '">', err.date, "Trainer must complete it within " + (setNum("assessWindowDays") || 7) + " days");
          if (r.status === "InProgress") s2 += '<button class="btn btn-sm" data-asw="resched">' + icon("calendar", "ico-sm") + "Reschedule</button>" + (r.resched.length ? ' <span class="muted">Rescheduled ' + r.resched.length + "×</span>" : "");
          return h + sec("Trainer", det + s1, "data-as-sec=\"trainer\"") + sec("Date", s2, "data-as-sec=\"date\"");
        }
        if (step === 2) {
          if (!(tr || AS.canSeeForms(r))) return h + sec("Forms", det + '<p class="hint" data-as-noforms>Health forms are private: only CEO, CM, MXM and the assigned trainer see them.</p>');
          return h + sec("Forms", det + '<p class="hint">Files are private health data.</p>' + forms().map(function (f) {
            var have = C.forms[f.id];
            return '<div class="as-form" data-as-form="' + f.id + '"><div class="as-form-name"><strong>' + esc(f.name) + "</strong>" + (f.required ? ' <span class="req">*</span>' : ' <span class="muted">(optional)</span>') + '<div class="cell-sub">' + (f.when === "first" ? "First time only" : "Every time") + "</div></div>" +
              (have ? '<span class="badge badge-success" data-as-uploaded>' + icon("check", "ico-sm") + esc(have) + '</span> <button class="btn btn-ghost btn-sm" data-asw="unfile" data-f="' + f.id + '">Replace</button>'
                : '<label class="btn btn-sm">' + icon("upload", "ico-sm") + 'Upload<input type="file" hidden data-as-file="' + f.id + '"></label>') +
              (err["f" + f.id] ? '<span class="error as-form-err">' + esc(err["f" + f.id]) + "</span>" : "") + "</div>";
          }).join(""), 'data-as-sec="forms"') + (first ? sec("Doctor clearance", fld("Doctor clearance needed?", false, '<div class="seg" role="radiogroup">' + ["Yes", "No"].map(function (v) { return '<button type="button" class="seg-btn' + (C.doctor === v ? " active" : "") + '" role="radio" aria-checked="' + (C.doctor === v) + '" data-asw="doctor" data-v="' + v + '">' + v + "</button>"; }).join("") + "</div>") +
            fld("Note", false, '<input class="input in-full" id="asDocNote" value="' + esc(C.doctorNote || "") + '" placeholder="e.g. knee surgery 2023, cleared">'), 'data-as-sec="doctor"') : "");
        }
        if (step === 3) {
          var n = C.numbers, b = AS.bmi(n), prev = AS.lastClosed(p);
          function num(k, l, u) { return '<div class="field"><label for="asN' + k + '">' + l + '</label><div class="row row-tight"><input class="input input-num in-sm" type="number" step="0.1" min="0" id="asN' + k + '" data-as-num="' + k + '" value="' + esc(n[k] == null ? "" : n[k]) + '"><span>' + u + "</span></div>" + (prev && prev !== r && prev.numbers[k] != null ? '<span class="hint">Last time ' + prev.numbers[k] + " " + u + "</span>" : "") + "</div>"; }
          return h + sec("Body numbers", det + '<p class="hint">All optional. They build the progress graph on the profile.</p><div class="as-nums">' + num("height", "Height", "cm") + num("weight", "Weight", "kg") + num("fat", "Body fat", "%") + num("muscle", "Muscle / lean mass", "kg") + num("visceral", "Visceral fat", "level") + num("waist", "Waist", "cm") +
            '<div class="field"><label>BMI</label><strong data-as-bmi>' + (b ? b : "—") + '</strong><span class="hint">Worked out from height + weight</span></div></div>', 'data-as-sec="numbers"');
        }
        if (step === 4) return h + sec("Goal and notes", det + fld("Goal", false, '<input class="input in-full" id="asGoal" value="' + esc(C.goal) + '" placeholder="One line, e.g. Lose 5 kg by March">') + fld("Strengths", false, '<textarea class="input in-full" rows="3" id="asStr">' + esc(C.strengths) + "</textarea>") + fld("Weak points", false, '<textarea class="input in-full" rows="3" id="asWeak">' + esc(C.weak) + "</textarea>"), 'data-as-sec="goal"');
        // step 5
        if (!mgr) return h + sec("Outcome", det + '<p class="hint" data-as-mgronly>MXM / CM chooses the outcome and closes the assessment. Your forms, numbers and notes are saved.</p>');
        var o = AS.outcome(C.outcome), s5 = det;
        s5 += fld("Outcome", true, '<div class="chips" role="radiogroup">' + AS.outcomesFor(p).map(function (x) { var on = x.id === C.outcome; return '<button type="button" class="chip' + (on ? " selected" : "") + '" role="radio" aria-checked="' + on + '" data-asw="outcome" data-v="' + x.id + '">' + esc(x.name) + "</button>"; }).join("") + "</div>", err.outcome,
          App.hasRunningPt(p) ? "Client with PT: outcomes about the trainer and PT renewal." : "Client without PT: outcomes that move towards PT.");
        if (o) {
          s5 += '<p class="muted" data-as-next>Opens next: ' + esc(AS.NEXT[o.next]) + "</p>";
          if (o.next === "followup") s5 += fld("Follow-up date", true, '<input class="input in-md" type="date" id="asFu" min="' + today() + '" value="' + esc(C.followUpDate) + '">', err.fu);
          s5 += fld(o.next === "reason" ? "Reason" : o.next === "change" ? "Next action" : "Note", o.next === "reason" || o.next === "change", '<input class="input in-full" id="asOutNote" value="' + esc(C.outcomeNote) + '">', err.note);
        }
        return h + sec("Outcome", s5, 'data-as-sec="outcome"');
      }
      function foot() {
        if (closed) { var o = AS.outcome(r.outcome), nx = o && !opts.modal && (o.next === "quote" ? ["quote", "Create quote"] : o.next === "trial" ? ["trial", "Book PT trial"] : null);
          box.foot.innerHTML = '<span></span><span class="stack"><button class="btn' + (nx ? "" : " btn-primary") + '" data-asw="done">' + esc(box.backLabel || "Done") + '</button>' + (nx ? '<button class="btn btn-primary" data-asw="go-' + nx[0] + '">' + nx[1] + "</button>" : "") + "</span>"; return; }
        var last = step === 5 && mgr, canPrev = step > (mgr ? 1 : 2);
        var label = step === 1 ? (r.status === "Due" ? "Assign to trainer → In progress" : "Next") : step === 4 ? "Send for review" : "Next";
        var later = (step >= 2 && step <= 4) || (step === 5 && !mgr) || (step === 1 && r.status !== "Due");
        box.foot.innerHTML = (opts.inTab && !canPrev ? '<button class="btn" data-asw="cancel">Cancel</button>' : '<button class="btn" data-asw="prev"' + (canPrev ? "" : " disabled") + ">Previous</button>") +
          '<span class="stack">' + (later ? '<button class="btn" data-asw="save">Save and continue later</button>' : "") +
          (last ? '<button class="btn btn-primary" data-asw="close">Close assessment</button>' : step < 5 ? '<button class="btn btn-primary" data-asw="' + (step === 4 && !mgr ? "review" : "next") + '">' + label + "</button>" : "") + "</span>";
      }
      // #171 rule A2: closed = the shared success card with the key result + Create quote / Book PT trial when the outcome needs it.
      function done() {
        var o = AS.outcome(r.outcome), fl = forms(), up = fl.filter(function (f) { return r.forms[f.id]; }).length, nd = AS.nextDue(p);
        var nx = o && (o.next === "quote" ? { label: "Create quote", act: function () { box.exit(); App.dataChanged(); if (App.QuoteUI) App.QuoteUI.create(p.id); } }
          : o.next === "trial" ? { label: "Book PT trial", act: function () { box.exit(); App.dataChanged(); if (App.PTUI) App.PTUI.bookTrial(p.id); } } : null);
        box.success({ attr: 'data-as-done data-as-wizard="' + r.id + '"', backAttr: 'data-asw="done"', title: "Assessment closed · " + (o ? o.name : "—"),
          facts: [["Trainer", r.trainerUserId ? App.userName(r.trainerUserId) : "—"], ["Forms", up + " of " + fl.length], ["Closed by", App.userTag(r.closedBy)], ["Next assessment", nd ? App.fmtIsoDate(nd) : "—"]],
          lines: o ? ["Next: " + AS.NEXT[o.next] + (r.outcomeNote ? " · " + r.outcomeNote : "")] : [],
          html: '<p class="ok-line" data-as-nextdue>Next assessment due <strong>' + esc(nd ? App.fmtIsoDate(nd) : "—") + "</strong> (close + " + (setNum("assessEveryDays") || 45) + " days)</p>",
          next: nx ? [nx] : [] });
      }
      // Closed summary (trainer-app modal): outcome, trainer, forms, numbers, who closed, next due date.
      function summary() {
        var o = AS.outcome(r.outcome), fl = forms(), up = fl.filter(function (f) { return r.forms[f.id]; }).length, nn = Object.keys(r.numbers || {}).filter(function (k) { return r.numbers[k] != null; }).length, nd = AS.nextDue(p);
        return '<div class="as-done" data-as-done><strong>Assessment closed · ' + esc(o ? o.name : "—") + "</strong>" +
          "<span>Trainer " + esc(r.trainerUserId ? App.userName(r.trainerUserId) : "—") + " · forms " + up + " of " + fl.length + " uploaded · " + nn + (nn === 1 ? " number" : " numbers") + " saved · closed by " + esc(App.userTag(r.closedBy)) + " on " + esc(App.fmtIsoDate(isoOf(r.closedAt))) + "</span>" +
          (o ? "<span>Next: " + esc(AS.NEXT[o.next]) + (r.outcomeNote ? " · " + esc(r.outcomeNote) : "") + "</span>" : "") +
          '<strong data-as-nextdue>Next assessment due: ' + esc(nd ? App.fmtIsoDate(nd) : "—") + " (close + " + (setNum("assessEveryDays") || 45) + " days)</strong></div>";
      }
      // #171 A1: context panel = client card + this assessment (previous one, health flag)
      function panel() {
        var last = AS.lastClosed(p), lo = last && AS.outcome(last.outcome), we = setNum("assessWindowDays") || 7;
        return App.clientCard(p, [["Last assessment", last ? App.fmtIsoDate(isoOf(last.closedAt)) + " · " + (lo ? lo.name : "—") : "None yet"], ["Health", AS.healthFlag(p, r), true]]) +
          '<section class="wm-card" data-as-this><h4 class="wm-panel-title">This assessment</h4><dl class="wm-kv"><dt>Due</dt><dd>' + esc(App.fmtIsoDate(r.dueDate)) + "</dd><dt>Finish by</dt><dd>" + esc(App.fmtIsoDate(r.status === "Due" ? addDays(C.date || today(), we) : AS.windowEnd(r))) + "</dd>" +
          "<dt>Trainer</dt><dd>" + (r.trainerUserId ? esc(App.userName(r.trainerUserId)) : '<span class="muted">Not set yet</span>') + "</dd>" + (r.resched.length ? "<dt>Rescheduled</dt><dd>" + r.resched.length + "×</dd>" : "") + (r.note ? "<dt>Note</dt><dd>" + esc(r.note) + "</dd>" : "") + "</dl></section>";
      }
      function draw() {
        box.title.textContent = (opts.titlePrefix || "Assessment" + (opts.modal ? " · " + p.name : "")) + " · " + statusText();
        if (closed && box.success) { done(); return; }
        var inner = closed ? body() : opts.modal ? stepper() + body() : opts.inTab ? stepper() + '<div class="wm-main as-tab-main">' + body() + "</div>" : stepper() + App.workLayout(body(), panel(), { cards: true });   // #178: in the profile tab the left column already shows the client
        box.body.innerHTML = '<div class="as-wiz" data-as-wizard="' + r.id + '" data-step="' + (closed ? "done" : step) + '">' + inner + "</div>"; foot(); if (box.onDraw) box.onDraw(); var s = box.body.querySelector("#asWzTrainer"); if (s) App.enhanceSelect(s); var dt = box.body.querySelector("#asDate"); if (dt && App.enhanceDate) App.enhanceDate(dt); }
      function read() {
        var g = function (q) { var e = box.body.querySelector(q); return e ? e.value : null; };
        if (step === 1 && mgr) { C.trainer = g("#asWzTrainer") || ""; C.date = g("#asDate") || ""; }
        if (step === 2 && g("#asDocNote") != null) C.doctorNote = g("#asDocNote");
        if (step === 3) Array.prototype.forEach.call(box.body.querySelectorAll("[data-as-num]"), function (i) { C.numbers[i.dataset.asNum] = i.value === "" ? null : Number(i.value); });
        if (step === 4) { C.goal = g("#asGoal"); C.strengths = g("#asStr"); C.weak = g("#asWeak"); }
        if (step === 5 && mgr) { if (g("#asFu") != null) C.followUpDate = g("#asFu"); if (g("#asOutNote") != null) C.outcomeNote = g("#asOutNote").trim(); }
      }
      function check() {
        err = {};
        if (step === 1 && mgr) { if (!C.trainer) err.trainer = "Choose the trainer."; if (!C.date) err.date = "Pick the date."; }
        if (step === 2 && (tr || AS.canSeeForms(r))) forms().forEach(function (f) { if (f.required && !C.forms[f.id]) err["f" + f.id] = "Upload this form to go on."; });
        if (step === 5 && mgr) { var o = AS.outcome(C.outcome); if (!o) err.outcome = "Choose the outcome."; else { if (o.next === "followup" && !C.followUpDate) err.fu = "Pick the follow-up date."; if ((o.next === "reason" || o.next === "change") && !C.outcomeNote) err.note = o.next === "reason" ? "Add the reason." : "Add the next action."; } }
        return !Object.keys(err).length;
      }
      function commit() {   // save steps 1–4 (saved and continued later)
        if (mgr && C.trainer && r.status === "Due") { r.status = "InProgress"; r.assignedBy = me().id; r.windowEnd = addDays(C.date, setNum("assessWindowDays") || 7); App.addTimeline(p.id, "milestone", "Assessment started · trainer " + App.firstName(user(C.trainer)) + " · finish by " + App.fmtIsoDate(r.windowEnd)); }
        else if (mgr && C.trainer && C.date !== r.date && r.date) r.windowEnd = addDays(C.date, setNum("assessWindowDays") || 7);
        if (mgr) { r.trainerUserId = C.trainer || r.trainerUserId; r.date = C.date || r.date; }
        r.forms = C.forms; r.doctor = C.doctor; r.doctorNote = C.doctorNote; r.numbers = C.numbers; r.goal = C.goal; r.strengths = C.strengths; r.weak = C.weak;
        r.step = Math.max(r.step, Math.min(4, step));
      }
      box.foot.onclick = box.body.onclick = function (e) {
        var t = e.target.closest("[data-asw]"); if (!t) return; var a = t.dataset.asw; read();
        if (a === "doctor") { C.doctor = t.dataset.v; draw(); }
        else if (a === "date") { C.date = t.dataset.v; err.date = null; draw(); }
        else if (a === "pickdate") { var di = box.body.querySelector("#asDate"), df = di && di.closest(".date-field"), fb = (df && df.querySelector("button, input:not([type=hidden])")) || di; if (fb) fb.focus(); if (di && di.showPicker) { try { di.showPicker(); } catch (x) {} } }
        else if (a === "unfile") { delete C.forms[t.dataset.f]; draw(); }
        else if (a === "outcome") { C.outcome = t.dataset.v; err = {}; draw(); }
        else if (a === "resched") { commit(); AS.reschedule(r.id); }
        else if (a === "prev") { step = Math.max(mgr ? 1 : 2, step - 1); err = {}; draw(); }
        else if (a === "next") { if (!check()) { draw(); return; } commit(); step = Math.min(5, step + 1); draw(); }
        else if (a === "review") { commit(); r.step = 4; App.addTimeline(p.id, "milestone", "Assessment sent for review by " + App.firstName(me())); App.toast("Sent for review · MXM / CM picks the outcome", "success"); box.exit(); App.dataChanged(); }
        else if (a === "done") { box.exit(); App.dataChanged(); }
        else if (a === "cancel") { box.exit(); }
        else if (a === "go-quote") { box.exit(); App.dataChanged(); if (App.QuoteUI) App.QuoteUI.create(p.id); }
        else if (a === "go-trial") { box.exit(); App.dataChanged(); if (App.PTUI) App.PTUI.bookTrial(p.id); }
        else if (a === "save") { if (step === 1 && mgr && !check()) { draw(); return; } commit(); App.toast("Assessment saved · continue any time", "success"); box.exit(); App.dataChanged(); }
        else if (a === "close") {
          if (!check()) { draw(); return; }
          commit(); var o = AS.outcome(C.outcome);
          r.status = "Closed"; r.step = 5; r.outcome = o.id; r.outcomeNote = C.outcomeNote; r.followUpDate = C.followUpDate || null; r.closedAt = new Date().toISOString(); r.closedBy = me().id;
          if (!r.trainerUserId) r.trainerUserId = C.trainer || null;
          var nd = AS.nextDue(p);
          App.addTimeline(p.id, "milestone", "Assessment closed · " + o.name + (C.outcomeNote ? " · " + C.outcomeNote : "") + " · next due " + App.fmtIsoDate(nd));
          if (o.next === "followup") {
            var ty = (D.fuTypes || []).filter(function (x) { return x.name === "Call"; })[0];
            D.followUps.push({ id: "f" + Date.now(), personId: p.id, type: "Call", typeId: ty ? ty.id : undefined, dueDate: C.followUpDate, dueTime: null, ownerUserId: me().id, assignedToUserId: me().id, status: "Open", outcome: null, note: "After assessment · Will think", createdAt: new Date().toISOString(), createdByUserId: me().id });
          }
          App.toast("Assessment closed · " + o.name, "success"); closed = true; App.dataChanged(); draw();   // #169: closed summary with the next due date (+ its next action)
        }
      };
      box.body.onchange = function (e) {
        var f = e.target.dataset && e.target.dataset.asFile; if (f) { read(); C.forms[f] = e.target.files && e.target.files[0] ? e.target.files[0].name : "Form (placeholder).pdf"; draw(); }
        else if (e.target.id === "asWzTrainer" || e.target.id === "asDate") { read(); draw(); }   // #171: next free slot + date chips follow the pick
      };
      box.body.oninput = function (e) { if (e.target.dataset && e.target.dataset.asNum) { read(); var b = box.body.querySelector("[data-as-bmi]"); if (b) b.textContent = AS.bmi(C.numbers) || "—"; } };
      draw();
    },
    // Profile card: stage + detail, last outcome, progress (weight / body fat over closed assessments), one action.
    card: function (p) {
      if (p.kind !== "Client") return "";
      var r = AS.open(p), last = AS.lastClosed(p), mgr = AS.manager(p), act = "";
      if (!r && !last && !mgr) return "";
      if (r && AS.canWork(r)) act = '<button class="btn btn-sm btn-primary" data-r2="asWork" data-id="' + r.id + '">' + (r.status === "Due" ? "Start" : "Continue") + "</button>";
      else if (!r && mgr && AS.handEligible(p)) act = '<button class="btn btn-sm" data-r2="asOpen">Open assessment</button>';
      var pts = AS.list(p).filter(function (x) { return x.status === "Closed" && x.numbers && x.numbers.weight; });
      var graph = pts.length ? '<div class="as-progress" data-as-progress>' + icon("history", "ico-sm") + "Progress: " + pts.map(function (x) { return x.numbers.weight + " kg" + (x.numbers.fat ? " · " + x.numbers.fat + "%" : "") + " (" + App.fmtIsoDate(isoOf(x.closedAt)) + ")"; }).join(" → ") + "</div>" : "";
      var nd = !r ? AS.nextDue(p) : null;
      return '<div class="pd-card as-card" data-as-card>' +
        '<div class="pd-card-head"><strong>' + icon("assessments", "ico-sm") + "Assessment</strong>" + (r ? AS.badge(r) : last ? '<span class="badge badge-success">Closed</span>' : '<span class="badge">Not started</span>') + "</div>" +
        (r ? '<div class="cell-sub' + (AS.overdue(r) ? " text-danger" : "") + '" data-as-line>' + esc(AS.detail(r)) + "</div>" : "") +
        (last ? '<div class="cell-sub">Last: ' + esc(AS.detail(last)) + (nd ? " · next due " + esc(App.fmtIsoDate(nd)) : "") + "</div>" : !r ? '<div class="cell-sub">' + (AS.systemEligible(p) ? "First due " + esc(App.fmtIsoDate(AS.nextDue(p) || today())) : "The system opens one for Active / Renewal due clients") + "</div>" : "") +
        graph + (act ? '<div class="ns-actions">' + act + "</div>" : "") + "</div>";
    }
  };

  // ======================= Onboarding checklist =======================
  var OB = App.Onboarding = {
    // One master task with five sub-tasks, created when the person gets their first membership (here: clients who joined since go-live).
    has: function (p) { return !!p && p.kind === "Client" && !!p.joinedAt && isoOf(p.joinedAt) >= D.r2GoLive; },
    items: function (p) {
      if (!OB.has(p)) return [];
      var join = isoOf(p.joinedAt), docs = D.docs.filter(function (d) { return d.personId === p.id; });
      return D.onboardItems.filter(function (i) { return i.active; }).map(function (i) {
        var done = null;
        if (i.rule === "ffId" && p.ffId) done = { at: p.joinedAt, how: "ticked itself" };
        if (i.rule === "keyFob" && p.keyFob) done = { at: p.joinedAt, how: "ticked itself" };
        if (i.rule === "document" && docs.length) done = { at: docs[0].at, how: "ticked itself" };
        if (i.rule === "docType") {   // #171: every chosen document type uploaded (default: ID proof AND Photo)
          var want = OB.typeNames(i), got = want.map(function (n) { return docs.filter(function (d) { return d.type === n; })[0]; });
          if (want.length && got.every(Boolean)) done = { at: got.map(function (d) { return d.at; }).sort().slice(-1)[0], how: "ticked itself" };
        }
        if (i.rule === "appLogin" && p.appLoginAt) done = { at: p.appLoginAt, how: "ticked itself" };
        if (i.rule === "manual" && p.intro && p.intro.doneAt) done = { at: p.intro.doneAt, by: p.intro.doneBy, how: p.intro.comment };
        var due = addDays(join, i.days);
        return { i: i, done: done, due: due, late: !done && due < today(), who: i.rule === "manual" ? (p.intro && p.intro.assignedUserId) || null : p.ownerUserId };
      });
    },
    typeNames: function (i) { return (i.docTypes || []).map(function (id) { var t = App.byId(D.docTypes, id); return t ? t.name : null; }).filter(Boolean); },
    missingTypes: function (p, i) { var docs = D.docs.filter(function (d) { return d.personId === p.id; }); return OB.typeNames(i).filter(function (n) { return !docs.some(function (d) { return d.type === n; }); }); },
    count: function (p) { var l = OB.items(p); return { done: l.filter(function (x) { return x.done; }).length, of: l.length }; },
    pending: function (p) { var c = OB.count(p); return c.of > 0 && c.done < c.of; },
    // Today: a late item shows for its role (SE items to the owner SE; Intro session to the trainer).
    lateFor: function (u, role) {
      var out = [];
      D.people.forEach(function (p) { OB.items(p).forEach(function (x) {
        if (!x.late) return;
        if (role === "SE" && x.i.role === "SE" && p.ownerUserId === u.id) out.push({ p: p, x: x });
        if (role === "TR" && x.i.rule === "manual" && x.who === u.id) out.push({ p: p, x: x });
      }); });
      return out;
    },
    canAssign: function (p) { var r = App.state.role; return ["Sales Executive", "MXM", "Club Manager", "Regional Manager"].indexOf(r) > -1   /* #166: RM too (Q41) */ && App.scopeAllows("clients.view", p) || App.isTopRole(); },
    canDone: function (p) { var u = me(); return OB.canAssign(p) || (p.intro && p.intro.assignedUserId === u.id); },
    list: function (p) {
      var it = OB.items(p);
      return '<ul class="ob-list" data-ob-list>' + it.map(function (x) {
        var st = x.done ? '<span class="badge badge-success">' + icon("check", "ico-sm") + "Done</span>" : x.late ? '<span class="badge badge-danger">Late</span>' : '<span class="badge badge-warning">To do</span>';
        var who = x.done ? (x.done.by ? App.firstName(user(x.done.by)) + " · " : "") + esc(x.done.how) + " · " + esc(App.fmtDate(x.done.at)) : "Due " + esc(App.fmtIsoDate(x.due)) + " · " + (x.who ? esc(App.firstName(user(x.who))) : x.i.rule === "manual" ? "no trainer yet" : "owner");
        var act = "";
        if (!x.done && x.i.rule === "manual") act = (OB.canAssign(p) ? '<button class="btn btn-sm" data-r2="obAssign">' + (x.who ? "Change trainer" : "Assign") + "</button>" : "") + (x.who && OB.canDone(p) ? '<button class="btn btn-sm btn-primary" data-r2="obDone">Mark done</button>' : "");
        // #171 B5: the self-ticking items get their action too; each opens its modal over the Tasks tab (the tab never changes)
        var pa = App.access && App.access.pendingActions;
        if (!x.done && x.i.rule === "ffId" && pa && pa(p, "addFf")) act = '<button class="btn btn-sm btn-primary" data-pd="addFf">Add FF ID</button>';
        if (!x.done && x.i.rule === "keyFob" && pa && pa(p, "goFob")) act = '<button class="btn btn-sm btn-primary" data-pd="goFob">Assign key fob</button>';
        if (!x.done && (x.i.rule === "docType" || x.i.rule === "document")) act = '<button class="btn btn-sm btn-primary" data-pd="obDoc" data-ob-i="' + x.i.id + '">Upload ' + esc(x.i.rule === "docType" ? OB.missingTypes(p, x.i).join(" + ") || "document" : "document") + "</button>";
        return '<li class="ob-item' + (act ? " ob-click" : "") + '" data-ob-item="' + x.i.id + '"><div><strong>' + esc(x.i.name) + '</strong><div class="cell-sub">' + who + "</div></div>" + st + (act ? '<span class="stack">' + act + "</span>" : "") + "</li>";
      }).join("") + "</ul>";
    },
    card: function (p) {
      if (!OB.has(p)) return "";
      var c = OB.count(p), late = OB.items(p).some(function (x) { return x.late; });
      return '<details class="pd-card ob-card" data-ob-card' + (c.done < c.of ? " open" : "") + '><summary class="pd-card-head"><strong>' + icon("onboarding", "ico-sm") + "Onboarding " + c.done + "/" + c.of + "</strong>" +
        (c.done === c.of ? '<span class="badge badge-success">Complete</span>' : late ? '<span class="badge badge-danger">Late</span>' : '<span class="badge badge-warning">In progress</span>') + "</summary>" + OB.list(p) + "</details>";
    },
    taskRow: function (p) {
      if (!OB.has(p)) return "";
      var c = OB.count(p);
      return '<details class="ob-task" data-ob-task><summary><span>' + icon("tasks", "ico-sm") + "<strong>Onboarding · " + esc(p.name) + " · " + c.done + "/" + c.of + "</strong></span>" +
        (c.done === c.of ? '<span class="badge badge-success">Done</span>' : '<span class="badge badge-warning">Open</span>') + "</summary>" + OB.list(p) + "</details>";
    },
    assign: function (pid) {
      var p = person(pid), m = App.makeModal("obAssignModal"), trs = trainersAt(p.branchId), cur = p.intro && p.intro.assignedUserId;
      m.title.textContent = "Intro session · " + p.name;
      m.body.innerHTML = '<div class="field"><label for="obTr">GT trainer <span class="req">*</span></label><select class="input" id="obTr"><option value="">Choose a trainer</option>' + trs.map(function (u) { return '<option value="' + u.id + '"' + (u.id === cur ? " selected" : "") + ">" + esc(u.name) + "</option>"; }).join("") + '</select><span class="error" data-ob-err hidden>Choose the trainer.</span></div>';
      App.enhanceSelect(m.body.querySelector("#obTr"));
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Assign</button>';
      m.foot.querySelector("[data-save]").onclick = function () {
        var v = m.body.querySelector("#obTr").value; m.body.querySelector("[data-ob-err]").hidden = !!v; if (!v) return;
        p.intro = Object.assign(p.intro || {}, { assignedUserId: v, assignedBy: me().id, assignedAt: new Date().toISOString() });
        App.addTimeline(p.id, "milestone", "Onboarding · Intro session assigned to " + App.firstName(user(v)));
        App.close(m.el); App.toast("Intro session assigned to " + App.userName(v), "success"); App.dataChanged();
      };
      App.openModal("obAssignModal");
    },
    done: function (pid) {
      var p = person(pid), m = App.makeModal("obDoneModal");
      m.title.textContent = "Intro session done · " + p.name;
      m.body.innerHTML = '<div class="field"><label for="obCm">Comment <span class="req">*</span></label><textarea class="input" rows="3" id="obCm" placeholder="e.g. Showed the floor and machines, booked first class"></textarea><span class="error" data-ob-err hidden>Add a comment.</span></div>';
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Mark done</button>';
      m.foot.querySelector("[data-save]").onclick = function () {
        var v = m.body.querySelector("#obCm").value.trim(); m.body.querySelector("[data-ob-err]").hidden = !!v; if (!v) return;
        p.intro = Object.assign(p.intro || {}, { doneAt: new Date().toISOString(), doneBy: me().id, comment: v });
        App.addTimeline(p.id, "milestone", "Onboarding · Intro session done · " + v);
        App.close(m.el); App.toast("Intro session marked done", "success"); App.dataChanged();
      };
      App.openModal("obDoneModal");
    }
  };

  // ---------- #173 Part 26d: Tasks (Release 2) = staff work that is NOT a follow-up ----------
  // Kinds: Onboarding (master task, its items inside) · Intro session · Assessment · Manual (D.workTasks).
  // Status: Open · Late (past its due date) · Done. Scope = grid row tasks.view: Own = My tasks; Branch / All = My tasks + Team.
  var TK = App.Tasks = {
    KINDS: { onboarding: "Onboarding", intro: "Intro session", assessment: "Assessment", manual: "Task" },
    scope: function () { return App.can("tasks.view") || "Own"; },
    hasTeam: function () { var v = TK.scope(); return v === "Branch" || v === "All"; },
    mgrOf: function (branchId) {   // who assigns an open assessment: the branch MXM, else the CM
      var b = D.users.filter(function (u) { return u.active !== false && u.branchIds.length === 1 && u.branchIds[0] === branchId; });
      return (b.filter(function (u) { return u.role === "MXM"; })[0] || b.filter(function (u) { return u.role === "Club Manager"; })[0] || {}).id || null;
    },
    all: function () {
      var out = [], td = today();
      D.people.forEach(function (p) {
        if (!OB.has(p)) return;
        var it = OB.items(p), c = OB.count(p), open = it.filter(function (x) { return !x.done; });
        var due = open.length ? open.map(function (x) { return x.due; }).sort()[0] : it.map(function (x) { return x.due; }).sort().slice(-1)[0];
        out.push({ id: "ob-" + p.id, kind: "onboarding", title: "Onboarding · " + c.done + "/" + c.of, sub: open.map(function (x) { return x.i.name; }).join(", ") || "All items done",
          personId: p.id, branchId: p.branchId, assignee: p.ownerUserId, due: due, status: c.done === c.of ? "Done" : open.some(function (x) { return x.late; }) ? "Late" : "Open" });
        var intro = it.filter(function (x) { return x.i.rule === "manual"; })[0];
        if (intro) out.push({ id: "in-" + p.id, kind: "intro", title: "Intro session", sub: intro.who ? "Trainer " + App.firstName(user(intro.who)) : "No trainer yet · assign one",
          personId: p.id, branchId: p.branchId, assignee: intro.who || TK.mgrOf(p.branchId), due: intro.due, status: intro.done ? "Done" : intro.late ? "Late" : "Open" });
      });
      D.assessments.forEach(function (r) {
        var p = person(r.personId); if (!p) return;
        var closed = r.status === "Closed";
        out.push({ id: "as-" + r.id, kind: "assessment", ref: r.id, title: "Assessment" + (r.status === "Due" ? " · assign trainer" : closed ? "" : " · step " + AS.stepOf(r) + " of 5"),
          sub: AS.detail(r, null, true), personId: p.id, branchId: r.branchId || p.branchId, assignee: r.status === "Due" ? TK.mgrOf(r.branchId || p.branchId) : r.trainerUserId,
          due: AS.windowEnd(r), status: closed ? "Done" : AS.overdue(r) ? "Late" : "Open" });
      });
      D.workTasks.forEach(function (t) {
        if (t.status === "Cancelled" || t.status === "Closed by system") return;
        var p = t.personId && person(t.personId), u = user(t.assignedUserId), dd = isoOf(t.dueAt);
        out.push({ id: "wt-" + t.id, kind: "manual", ref: t.id, title: t.title, sub: t.note || (t.system ? "Made by the system" : ""), personId: t.personId || null,
          branchId: p ? p.branchId : u && u.branchIds[0], assignee: t.assignedUserId, due: dd, status: t.status === "Done" ? "Done" : dd < td ? "Late" : "Open" });
      });
      return out;
    },
    visible: function () {
      var u = me() || {}, v = TK.scope(), b = App.state.branchId;
      return TK.all().filter(function (t) {
        if (b && b !== "all" && t.branchId && t.branchId !== b) return false;
        if (t.assignee === u.id) return true;
        if (v === "All") return true;
        if (v === "Branch") return !!t.branchId && u.branchIds.indexOf(t.branchId) > -1;
        return false;
      });
    },
    mine: function () { var u = me() || {}; return TK.visible().filter(function (t) { return t.assignee === u.id; }); },
    // Sidebar Tasks badge = My tasks, Open + Late (the Tasks page "My tasks" Open + Late cards)
    badge: function () { return TK.mine().filter(function (t) { return t.status !== "Done"; }).length; },
    // Open the work in place (the page underneath stays; Back returns to the Tasks page)
    open: function (id) {
      var t = TK.all().filter(function (x) { return x.id === id; })[0]; if (!t) return;
      if (t.kind === "assessment") { AS.wizard(t.ref); return; }
      if (t.kind === "onboarding" || t.kind === "intro") { App.openProfile(t.personId, { tab: "tasks" }); return; }
      TK.view(t.ref);
    },
    // Manual task: details + one-click Done (optional comment)
    view: function (wid) {
      var w = App.byId(D.workTasks, wid), p = w.personId && person(w.personId), m = App.makeModal("taskModal"), done = w.status === "Done";
      m.title.textContent = w.title;
      m.body.innerHTML = '<dl class="wm-kv"><dt>Assigned to</dt><dd>' + esc(App.userName(w.assignedUserId)) + "</dd><dt>Due</dt><dd>" + esc(App.fmtWhen(w.dueAt)) + "</dd>" +
        "<dt>Person</dt><dd>" + (p ? '<button class="link-btn" data-task-person="' + p.id + '">' + esc(p.name) + "</button>" : '<span class="muted">Not set</span>') + "</dd>" +
        "<dt>Note</dt><dd>" + esc(App.empty(w.note, "—")) + "</dd><dt>Status</dt><dd>" + (done ? '<span class="badge badge-success">Done</span>' + (w.doneComment ? " · " + esc(w.doneComment) : "") : '<span class="badge badge-info">Open</span>') + "</dd></dl>" +
        (done ? "" : '<div class="field mt-2"><label for="tkComment">Comment</label><input class="input in-full" id="tkComment" placeholder="Optional, e.g. Handed over at the desk"></div>');
      m.foot.innerHTML = '<button class="btn" data-close>Close</button>' + (done ? "" : '<button class="btn btn-primary" data-save>Mark done</button>');
      if (!done) m.foot.querySelector("[data-save]").onclick = function () {
        w.status = "Done"; w.doneAt = new Date().toISOString(); w.doneBy = me().id; w.doneComment = m.body.querySelector("#tkComment").value.trim() || null;
        if (p) App.addTimeline(p.id, "milestone", "Task done · " + w.title + (w.doneComment ? " · " + w.doneComment : ""));
        App.close(m.el); App.toast("Task done · " + w.title, "success"); App.dataChanged();
      };
      m.body.onclick = function (e) { var b = e.target.closest("[data-task-person]"); if (b) { App.close(m.el); App.openProfile(b.dataset.taskPerson); } };
      App.openModal("taskModal");
    },
    // "+ Task": title, person (optional), assignee, due, note
    openNew: function (o) {
      o = o || {};
      var u = me(), m = App.makeModal("taskNewModal"), team = TK.hasTeam();
      var staff = team ? D.users.filter(function (x) { return x.active !== false && !x.platform && (TK.scope() === "All" || x.branchIds.some(function (b) { return u.branchIds.indexOf(b) > -1; })); }) : [u];
      var ppl = D.people.filter(function (p) { return App.canSee ? (p.kind === "Lead" ? App.canSee(p) : App.scopeAllows("clients.view", p)) : true; });
      var tm = addDays(today(), 1);
      m.title.textContent = "New task";
      m.body.innerHTML = '<div class="field"><label for="tnTitle">Title <span class="req">*</span></label><input class="input in-full" id="tnTitle" placeholder="e.g. Print welcome kit"><span class="error" data-tn-err="title" hidden>Write a title.</span></div>' +
        '<div class="field"><label for="tnPerson">Person</label><select class="input" id="tnPerson" data-search><option value="">Not linked to a person</option>' + ppl.map(function (p) { return '<option value="' + p.id + '"' + (p.id === o.personId ? " selected" : "") + ">" + esc(p.name + " · " + p.kind) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label for="tnWho">Assigned to <span class="req">*</span></label><select class="input" id="tnWho"' + (team ? " data-search" : "") + ">" + staff.map(function (x) { return '<option value="' + x.id + '"' + (x.id === u.id ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select>" +
          (team ? "" : '<span class="hint">Your role adds tasks for yourself.</span>') + "</div>" +
        '<div class="field"><label for="tnDue">Due <span class="req">*</span></label><input class="input in-md" type="date" id="tnDue" min="' + today() + '" value="' + tm + '"><span class="error" data-tn-err="due" hidden>Pick a date from today on.</span></div>' +
        '<div class="field"><label for="tnNote">Note</label><textarea class="input in-full" rows="2" id="tnNote"></textarea></div>';
      ["#tnPerson", "#tnWho"].forEach(function (s) { App.enhanceSelect(m.body.querySelector(s)); });
      if (App.enhanceDate) App.enhanceDate(m.body.querySelector("#tnDue"));
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Add task</button>';
      m.foot.querySelector("[data-save]").onclick = function () {
        var g = function (s) { return m.body.querySelector(s).value.trim(); }, title = g("#tnTitle"), due = g("#tnDue");
        m.body.querySelector('[data-tn-err="title"]').hidden = !!title; m.body.querySelector('[data-tn-err="due"]').hidden = !!due && due >= today();
        if (!title || !due || due < today()) return;
        var t = { id: "t" + (D.workTasks.length + 100), title: title, assignedUserId: g("#tnWho"), dueAt: due + "T18:00:00", priority: "Medium", personId: g("#tnPerson") || null, status: "Open", note: g("#tnNote") || null, createdByUserId: u.id };
        D.workTasks.push(t);
        if (t.personId) App.addTimeline(t.personId, "milestone", "Task added · " + title + " · for " + App.firstName(user(t.assignedUserId)));
        App.close(m.el); App.toast("Task added · " + title + " · due " + App.fmtIsoDate(due), "success"); App.dataChanged();
      };
      App.openModal("taskNewModal");
    }
  };

  // Profile hooks: cards under NEXT STEP (left column) and the Onboarding row on the Tasks tab.
  App.R2 = { profileCards: function (p) { return OB.card(p) + AS.card(p); } };
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-r2]"); if (!t) return;
    var w = t.closest("[data-pid]"), pid = w ? w.dataset.pid : (App.profileId ? App.profileId() : null);
    var a = t.dataset.r2;
    if (a === "asWork") AS.wizard(t.dataset.id, { modal: !!t.dataset.modal });
    if (a === "asOpen") { var r = AS.openByHand(pid); if (r) AS.wizard(r.id); }
    if (a === "obAssign") OB.assign(pid);
    if (a === "obDone") OB.done(pid);
  });
  AS.run();
})();
// #171 B5: an onboarding row with an action is clickable as a whole (no text selection); the click runs its main action.
document.addEventListener("click", function (e) {
  var li = e.target.closest && e.target.closest(".ob-item.ob-click"); if (!li || e.target.closest("button, a, input, select, label")) return;
  var b = li.querySelector(".btn-primary") || li.querySelector(".btn"); if (b) b.click();
});
