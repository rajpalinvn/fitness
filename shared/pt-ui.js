/* PT work on staff screens (#140 Part 11). Load after trial.js.
     App.PTUI.interest(pid)            SE "PT interest" -> MXM (replaces Request PT quote)                     (B)
     App.PTUI.decline(interestId)      MXM declines an interest with a reason (SE notified)                    (B)
     App.PTUI.bookTrial(pid)           MXM Book PT trial in the profile drawer work mode: package, trainer,   (E)
                                       start date + slot chips from the trainer's free slots, one row per day
     App.PTUI.form(pid, n)             Fitness form (trial trainer fills, MXM edits, edits logged)            (G)
     App.PTUI.dayLog(trialId, date)    Trial day log (trainer)                                                 (F)
     App.PTUI.noSale(pid, n)           Close the round as No sale with a reason (MXM / CM)                     (H)
     App.PTUI.backup(pid)              MXM books a PT session as a backup (booked directly)                    (K)
     App.PTUI.decide(sessionId)        MXM decides "I was there" / "Trainer didn't come"                        (K)
   All dummy data lives in shared/data.js; rules in App.PT (app.js). */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon, PT = App.PT;
  function person(id) { return App.byId(D.people, id); }
  function user(id) { return App.byId(D.users, id); }
  function me() { return App.demoUser() || App.me(); }
  function chips(name, items, sel, multi) {
    return '<div class="chips" role="' + (multi ? "group" : "radiogroup") + '">' + items.map(function (i) {
      var v = typeof i === "string" ? i : i.k, t = typeof i === "string" ? i : i.t, on = multi ? (sel || []).indexOf(v) > -1 : v === sel, dis = typeof i === "object" && i.dis;
      return '<button type="button" class="chip' + (on ? " selected" : "") + '" ' + (multi ? 'aria-pressed="' + on + '"' : 'role="radio" aria-checked="' + on + '"') +
        ' data-chip="' + name + '" data-v="' + esc(v) + '"' + (dis ? " disabled" : "") + ">" + esc(t) + "</button>";
    }).join("") + "</div>";
  }
  function toggle(arr, v) { var i = arr.indexOf(v); if (i > -1) arr.splice(i, 1); else arr.push(v); return arr; }
  function field(label, req, html, hint, err) {
    return '<div class="field"><label>' + label + (req ? ' <span class="req">*</span>' : "") + "</label>" + html + (hint ? '<span class="hint">' + hint + "</span>" : "") +
      (err ? '<span class="error">' + esc(err) + "</span>" : "") + "</div>";
  }
  function isMxm() { var u = me(); return !!u && (u.roleKey === "MXM" || App.can("pt.quote") !== "None"); }
  function ageText(iso) { var d = -App.daysFromToday(iso); return d <= 0 ? "today" : d === 1 ? "1 day" : d + " days"; }

  // ---------- B. PT interest ----------
  function interest(pid) {
    var p = person(pid); if (!PT.canInterest(p)) return;
    // #160: for a CLIENT, PT interest opens an assessment now (Due today); for a lead it stays a request to the MXM for a PT trial.
    if (p.kind === "Client" && App.Assessment) {
      var am = App.makeModal("ptInterestModal");
      am.title.textContent = "PT interest · " + p.name;
      am.body.innerHTML = '<p class="muted" data-pti-assess>This opens an assessment for ' + esc(p.name.split(" ")[0]) + " (Due today). The MXM / CM picks the trainer; the assessment ends with an outcome such as a PT trial or a quote.</p>" +
        '<div class="field"><label for="piRemark">Remark <span class="req">*</span></label><textarea class="input" id="piRemark" rows="2" placeholder="e.g. Wants to build strength, mornings"></textarea><span class="error" data-pi-err hidden>Add a remark.</span></div>';
      am.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Open assessment</button>';
      am.foot.querySelector("[data-save]").onclick = function () {
        var v = am.body.querySelector("#piRemark").value.trim(); am.body.querySelector("[data-pi-err]").hidden = !!v; if (!v) return;
        var r = App.Assessment.openByHand(p.id, "PT interest from " + App.firstName(me()) + " · " + v); if (!r) return;
        App.Notify.send("quoteRequested", p.branchId, "Assessment due today: " + p.name + " · PT interest from " + App.firstName(me()) + " · " + v, PT.mxmFor(p.branchId).map(function (u) { return u.id; }));
        App.close(am.el); App.toast("Assessment opened · due today", "success"); App.dataChanged();
      };
      App.openModal("ptInterestModal"); return;
    }
    var to = PT.mxmFor(p.branchId), S = { how: "", time: "", to: to.length === 1 ? to[0].id : "", remark: "" }, err = {}, m = App.makeModal("ptInterestModal");
    m.title.textContent = "PT interest · " + p.name;
    function draw() {
      m.body.innerHTML = '<p class="muted">The MXM books a PT trial or makes a quote. You bill the quote later.</p>' +
        field("How it came up", true, chips("how", PT.HOW, S.how), "", err.how) +
        field("Send to", true, chips("to", to.map(function (u) { return { k: u.id, t: App.userLabel(u) }; }), S.to), to.length ? "" : "No MXM at " + esc(App.branchName(p.branchId)) + ".", err.to) +
        field("Preferred time", true, chips("time", PT.TIMES, S.time), "", err.time) +
        '<div class="field"><label for="piRemark">Remark <span class="req">*</span></label><textarea class="input' + (err.remark ? " invalid" : "") + '" id="piRemark" rows="2" placeholder="e.g. Wants weight loss, mornings, budget about ₹20,000">' + esc(S.remark) + "</textarea>" +
          (err.remark ? '<span class="error">' + esc(err.remark) + "</span>" : "") + "</div>";
    }
    m.body.onclick = function (e) { var c = e.target.closest("[data-chip]"); if (!c) return; S.remark = m.body.querySelector("#piRemark").value; S[c.dataset.chip] = c.dataset.v; draw(); };
    draw();
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Send to MXM</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      S.remark = m.body.querySelector("#piRemark").value.trim(); err = {};
      if (!S.how) err.how = "Choose how it came up."; if (!S.to) err.to = "Choose the MXM."; if (!S.time) err.time = "Choose a time."; if (!S.remark) err.remark = "Add a remark.";
      if (Object.keys(err).length) { draw(); return; }
      var i = { id: "pi" + Date.now(), personId: p.id, byUserId: me().id, toUserId: S.to, how: S.how, time: S.time, remark: S.remark, at: new Date().toISOString(), status: "Open" };
      D.ptInterests.push(i);
      App.Event.log(p.id, { type: "PtInterest", to: S.to, remark: S.remark, text: "PT interest sent to " + App.firstName(user(S.to)) + " · " + S.how + " · " + S.time + " · " + S.remark });
      App.Notify.send("quoteRequested", p.branchId, "PT interest: " + p.name + " (" + App.firstName(me()) + ") · " + S.how + " · " + S.time + " · " + S.remark, [S.to]);
      App.close(m.el); App.toast("PT interest sent to " + App.userName(S.to), "success"); App.dataChanged();
    };
    App.openModal("ptInterestModal");
  }
  function decline(iid) {
    var i = App.byId(D.ptInterests, iid); if (!i || i.status !== "Open") return;
    var p = person(i.personId), m = App.makeModal("ptDeclineModal");
    m.title.textContent = "Decline PT interest · " + p.name;
    m.body.innerHTML = '<p class="muted">' + esc(App.firstName(user(i.byUserId))) + " is notified with your reason.</p>" +
      '<div class="field"><label for="piWhy">Reason <span class="req">*</span></label><input class="input" id="piWhy" placeholder="e.g. Client said not now; ask again at renewal"><span class="error" data-err hidden>Add a reason.</span></div>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-danger" data-save>Decline</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var w = m.body.querySelector("#piWhy").value.trim(); m.body.querySelector("[data-err]").hidden = !!w; if (!w) return;
      i.status = "Declined"; i.declinedAt = new Date().toISOString(); i.declineReason = w; i.declinedBy = me().id;
      App.addTimeline(p.id, "milestone", "PT interest declined by " + App.firstName(me()) + " · " + w);
      D.notifications.unshift({ id: "nt" + Date.now(), event: "ptInterest", text: App.firstName(me()) + " declined your PT interest: " + p.name + " · " + w, at: new Date().toISOString(), unread: true, toUserIds: [i.byUserId] });
      App.close(m.el); App.toast("PT interest declined · " + App.firstName(user(i.byUserId)) + " is notified", ""); App.dataChanged();
    };
    App.openModal("ptDeclineModal");
  }

  // ---------- E. Book PT trial (drawer work mode) ----------
  function trialPkgs(p) { return App.Trial.ptPackagesFor(p); }   // #153
  function bookTrial(pid) {
    var p = person(pid), cb = App.Trial.canBook(p); if (!App.Trial.canBookPT(p) || !cb.show || cb.disabled) { if (cb.why) App.toast(cb.why, "error"); return; }
    var oi = PT.openInterest(p.id), pk = trialPkgs(p), trs = App.Quote.trainers(p);
    var C = { pkg: pk.length === 1 ? pk[0].id : "", tr: trs.length === 1 ? trs[0].id : "", start: App.todayIso(), slot: "", days: [], err: {}, pay: { method: (App.activePayMethods()[0] || {}).name || "", ref: "", bank: "", dupOk: false, dupWhy: "" }, payE: {}, done: false };
    var pref = oi ? oi.time : "";
    var m = App.DrawerMode.open(pid, { key: "pttrial", id: "ptTrialMode", title: "Book PT trial", onExit: function () { if (!C.done) App.toast("PT trial not booked", ""); } });
    function k() { return C.pkg ? App.byId(D.packages, C.pkg) : null; }
    function nDays() { var x = k(); return x ? Math.max(1, x.sessions || 1) : 1; }
    function lastDay() { var x = k(); return x ? PT.addDays(C.start, (x.days || 1) - 1) : C.start; }
    function rebuild() {   // same slot each day: consecutive days from start where the slot is free; a day can be changed after
      C.days = []; if (!C.slot || !C.tr) return;
      var d = C.start, guard = 0;
      while (C.days.length < nDays() && d <= lastDay() && guard++ < 60) { if (PT.freeSlots(C.tr, d).indexOf(C.slot) > -1 || d === C.start) C.days.push({ date: d, slot: C.slot }); d = PT.addDays(d, 1); }
    }
    function slotChips(date, sel, name, idx) {
      var free = PT.freeSlots(C.tr, date);
      if (!PT.hasSlots(C.tr)) return '<p class="hint" data-no-slots>No slots set for ' + esc(App.firstName(user(C.tr))) + ". Ask the trainer to set availability.</p>";
      if (PT.onLeave(C.tr, date)) return '<p class="hint">' + esc(App.firstName(user(C.tr))) + " is on leave on " + esc(App.fmtIsoDate(date)) + ".</p>";
      if (!free.length) return '<p class="hint">No free slot on ' + esc(App.fmtIsoDate(date)) + ".</p>";
      var order = free.slice().sort(function (a, b) { return (PT.partOf(a) === pref ? 0 : 1) - (PT.partOf(b) === pref ? 0 : 1) || (a < b ? -1 : 1); });   // preferred time first
      return '<div class="chips" role="radiogroup">' + order.map(function (t) { var on = t === sel;
        return '<button type="button" class="chip' + (on ? " selected" : "") + '" role="radio" aria-checked="' + on + '" data-' + name + '="' + t + '"' + (idx != null ? ' data-i="' + idx + '"' : "") + ">" + esc(PT.timeText(t)) +
          (PT.partOf(t) === pref ? ' <span class="cell-sub">preferred</span>' : "") + "</button>"; }).join("") + "</div>";
    }
    function draw() {
      if (C.done) return;
      var x = k(), paid = x && x.price > 0;
      var h = '<div class="cv-wrap"><div class="cv-card">' +
        (oi ? '<div class="assess-line" data-pti-line>' + icon("note", "ico-sm") + "PT interest from " + esc(App.firstName(user(oi.byUserId))) + " · " + esc(oi.how) + " · prefers " + esc(oi.time) + " · “" + esc(oi.remark) + "”</div>" : "") +
        '<p class="assess-line">' + icon("note", "ico-sm") + "This starts " + esc(App.Assess.labelOf(App.Assess.nextNo(p))) + "</p>" +
        (!pk.length ? '<div class="callout callout-warn" data-no-pt-pkg>' + icon("alert") + "<span>No PT trial package for this branch — ask the CEO to add one.</span></div>" : "") +
        field("Trial package", true, chips("pkg", pk.map(function (z) { return { k: z.id, t: z.name + " · " + (z.sessions || 1) + (z.sessions > 1 ? " sessions" : " session") + " · " + z.days + (z.days > 1 ? " days" : " day") + " · " + (z.price ? App.fmtMoney(z.price) : "Free") }; }), C.pkg),
          "The package sets the days, the sessions and free or paid.", C.err.pkg) +
        field("Trainer", true, chips("tr", trs.map(function (u) { return { k: u.id, t: u.name + (PT.hasSlots(u.id) ? "" : " · no slots set") }; }), C.tr), "", C.err.tr) +
        '<div class="field"><label for="btStart">Start date <span class="req">*</span></label><input class="input" type="date" id="btStart" min="' + App.todayIso() + '" value="' + esc(C.start) + '"></div>' +
        (C.tr ? field("Slot (same each day)", true, slotChips(C.start, C.slot, "slot"), pref ? "Preferred time (" + esc(pref) + ") first." : "", C.err.slot) : "") +
        (C.days.length ? '<div class="field" data-bt-days><label>Days</label><table class="table table-compact"><tbody>' + C.days.map(function (d, i) {
          return "<tr><td>Day " + (i + 1) + '</td><td><input class="input" type="date" data-day-date="' + i + '" min="' + C.start + '" max="' + lastDay() + '" value="' + d.date + '"></td><td>' + slotChips(d.date, d.slot, "dslot", i) + "</td></tr>"; }).join("") +
          "</tbody></table>" + (C.days.length < nDays() ? '<span class="error">Only ' + C.days.length + " of " + nDays() + " days have this slot free. Change a day or pick another slot.</span>" : "") + "</div>" : "") +
        (paid ? '<div class="field"><label>Payment · ' + App.fmtMoney(x.price) + ' in full</label><div data-bt-pay></div></div>' : "") +
        "</div></div>";
      m.body.innerHTML = h;
      if (paid) m.body.querySelector("[data-bt-pay]").innerHTML = '<select class="input" id="btMethod">' + App.activePayMethods().map(function (pm) { return "<option" + (pm.name === C.pay.method ? " selected" : "") + ">" + esc(pm.name) + "</option>"; }).join("") + "</select>" +
        App.PayRef.fields(C.pay, { attr: "bt", id: "bt", i: 0, receipt: App.nextReceiptNo(p.branchId), e: C.payE });
      m.foot.innerHTML = '<button class="btn" data-dm-x>Cancel</button><button class="btn btn-primary" data-bt-save' + (pk.length ? "" : " disabled") + '>Book PT trial</button>';   // #153
      m.foot.querySelector("[data-dm-x]").onclick = function () { m.exit(); };
      m.foot.querySelector("[data-bt-save]").onclick = save;
    }
    m.body.onclick = function (e) {
      var c = e.target.closest("[data-chip]"), s = e.target.closest("[data-slot]"), ds = e.target.closest("[data-dslot]");
      if (c) { C[c.dataset.chip] = c.dataset.v; if (c.dataset.chip !== "pkg") C.slot = ""; rebuild(); draw(); }
      if (s) { C.slot = s.dataset.slot; rebuild(); draw(); }
      if (ds) { C.days[Number(ds.dataset.i)].slot = ds.dataset.dslot; draw(); }
    };
    m.body.onchange = function (e) {
      if (e.target.id === "btStart") { C.start = e.target.value || App.todayIso(); C.slot = ""; rebuild(); draw(); }
      else if (e.target.dataset.dayDate) { var d = C.days[Number(e.target.dataset.dayDate)]; d.date = e.target.value; if (PT.freeSlots(C.tr, d.date).indexOf(d.slot) < 0) d.slot = ""; draw(); }
      else if (e.target.id === "btMethod") { C.pay.method = e.target.value; C.payE = {}; draw(); }
      else { var kk = e.target.dataset && e.target.dataset.bt; if (kk && App.PayRef.input(C.pay, kk, e.target, e.type)) draw(); }
    };
    m.body.oninput = function (e) { var kk = e.target.dataset && e.target.dataset.bt; if (kk) App.PayRef.input(C.pay, kk, e.target, e.type); };
    function save() {
      var x = k(); C.err = {};
      if (!x) C.err.pkg = "Choose a trial package."; if (!C.tr) C.err.tr = "Choose a trainer."; else if (!C.slot) C.err.slot = "Choose a slot.";
      if (!Object.keys(C.err).length && (C.days.length < nDays() || C.days.some(function (d) { return !d.slot || !d.date; }))) C.err.slot = "Every day needs a date and a free slot.";
      if (x && x.price > 0) { C.payE = App.PayRef.check(C.pay); if (Object.keys(C.payE).length) C.err.pay = 1; }
      if (Object.keys(C.err).length) { draw(); return; }
      var days = C.days.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }), an = App.Assess.nextNo(p), now = new Date().toISOString(), paid = x.price > 0;
      var t = { id: "tr" + Date.now(), type: "PT", kind: paid ? "paid" : "free", packageId: x.id, package: x.name, from: days[0].date + "T00:01:00", to: days[days.length - 1].date + "T23:00:00",
        price: x.price, paid: paid ? x.price : 0, branchId: p.branchId, bookedByUserId: me().id, bookedAt: now, comment: oi ? oi.remark : "", approverUserId: null, approval: "Not needed",
        trainerUserId: C.tr, endedFollowUpId: null, slot: C.slot, days: days.map(function (d) { return { date: d.date, slot: d.slot }; }) };
      if (paid) { t.receiptNo = App.nextReceiptNo(p.branchId, true); t.payment = App.PayRef.save(C.pay, t.receiptNo, p, x.price); }
      p.trials = (p.trials || []).concat(t); x.soldCount = (x.soldCount || 0) + 1;
      if (p.kind === "Lead" && p.stage !== "Trial") { var st0 = p.stage; p.stage = "Trial"; App.Event.log(p.id, { type: "StageChanged", from: st0, to: "Trial", reason: "TrialBooked" }); }
      App.addTimeline(p.id, "milestone", App.Assess.labelOf(an) + " started · PT trial with " + App.firstName(user(C.tr)) + " · " + x.name + " · " + days.length + (days.length > 1 ? " days" : " day") + " from " +
        App.fmtIsoDate(days[0].date) + " · " + PT.timeText(C.slot) + (paid ? " · " + App.fmtMoney(x.price) + " paid in full (receipt " + t.receiptNo + ")" : " · free"));
      App.Event.log(p.id, { type: "TrialBooked", to: t.id, reason: "PT", remark: "" });
      App.Event.log(p.id, { type: "AssessmentStarted", to: "TrialBooked", reason: "PtTrial", remark: App.Assess.labelOf(an) });
      if (App.Assessment) App.Assessment.linkTrial(p, t);   // #160: linked to the open assessment (no second entry)
      PT.closeInterest(p.id, "Trial booked");
      PT.trainerNotice(C.tr, "PT trial booked: " + p.name + " · " + days.length + (days.length > 1 ? " days" : " day") + " from " + App.fmtIsoDate(days[0].date) + " " + PT.timeText(C.slot), p);
      C.done = true;
      m.title.textContent = "PT trial booked";
      m.body.innerHTML = '<div class="state" data-bt-done>' + icon("check") + "<h3>PT trial booked for " + esc(p.name) + '</h3><p class="muted">' + esc(App.Assess.labelOf(an)) + " · " + esc(x.name) + " · trainer " + esc(user(C.tr).name) + "</p>" +
        '<ul class="plain-list">' + days.map(function (d, i) { return "<li>Day " + (i + 1) + " · " + esc(App.fmtIsoDate(d.date)) + " · " + esc(PT.timeText(d.slot)) + "</li>"; }).join("") + "</ul></div>";
      m.foot.innerHTML = '<button class="btn btn-primary" data-bt-back>Done · back to profile</button>';
      m.foot.querySelector("[data-bt-back]").onclick = function () { m.exit(); };
      App.dataChanged();
    }
    draw();
    return { state: C };
  }

  // ---------- F. Trial day log (trainer) ----------
  function dayLog(trialId, date) {
    var p = D.people.filter(function (x) { return (x.trials || []).some(function (t) { return t.id === trialId; }); })[0]; if (!p) return;
    var t = p.trials.filter(function (x) { return x.id === trialId; })[0], ex = PT.logOf(t, date), m = App.makeModal("ptDayModal");
    var S = ex ? JSON.parse(JSON.stringify(ex)) : { attended: null, done: [], body: {}, remark: "", reason: "", newDate: "", newSlot: "" }, err = {};
    var no = PT.trialDays(t).map(function (d) { return d.date; }).indexOf(date) + 1;
    m.title.textContent = "Trial day " + no + " of " + PT.trialDays(t).length + " · " + p.name;
    function draw() {
      var h = '<p class="muted">' + esc(App.fmtIsoDate(date)) + " · " + esc(t.package) + "</p>" +
        field("Attended?", true, '<div class="seg" role="radiogroup">' + [[true, "Yes"], [false, "No"]].map(function (x) { var on = S.attended === x[0];
          return '<button type="button" class="seg-btn' + (on ? " active" : "") + '" role="radio" aria-checked="' + on + '" data-att="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>", "", err.att);
      // #154: "Attended: Yes" is confirmed by the client's PIN for this day (not needed when it was already confirmed).
      var dp = PT.dayPin(t, date), confirmed = ex && ex.attended;
      if (S.attended === true && !confirmed) h += dp.locked
        ? '<div class="callout callout-warn" data-day-locked>' + icon("lock") + "<span>PIN locked after " + dp.fails + " wrong tries. The MXM checks and unlocks it.</span></div>"
        : '<div class="field"><label for="dlPin">Client PIN <span class="req">*</span></label><input class="input mpin-in" id="dlPin" inputmode="numeric" maxlength="' + (PT.rules().pinLength || 4) + '" placeholder="••••" value="' + esc(S.pin || "") + '">' +
          '<span class="hint">The client shows this day\'s PIN in the member app.</span>' + (err.pin ? '<span class="error" data-pin-err>' + esc(err.pin) + "</span>" : "") + "</div>";
      if (S.attended === true) h += field("What was done", true, chips("done", PT.DONE, S.done, true), "", err.done) +
        '<div class="field"><label>Body values <span class="muted">(optional)</span></label><div class="form-grid form-grid-3">' + [["weight", "Weight", "kg"]].concat(PT.BODY).map(function (b) {
          return '<label class="mini-field">' + b[1] + ' <span class="cell-sub">' + b[2] + '</span><input class="input" type="number" min="0" data-body="' + b[0] + '" value="' + esc(S.body[b[0]] == null ? "" : S.body[b[0]]) + '"></label>'; }).join("") + "</div></div>" +
        '<div class="field"><label for="dlRemark">Day remark <span class="muted">(optional)</span></label><textarea class="input" id="dlRemark" rows="2">' + esc(S.remark || "") + "</textarea></div>";
      if (S.attended === false) {
        h += field("Reason", true, chips("reason", PT.NO_REASONS, S.reason), "", err.reason);
        if (S.reason === "Client moved it") h += '<div class="field"><label for="dlNew">New day <span class="req">*</span></label><input class="input" type="date" id="dlNew" min="' + App.todayIso() + '" value="' + esc(S.newDate) + '">' +
          (S.newDate ? '<div class="chips mt-1">' + (PT.freeSlots(t.trainerUserId, S.newDate, t).map(function (x) { return '<button type="button" class="chip' + (x === S.newSlot ? " selected" : "") + '" data-nslot="' + x + '">' + PT.timeText(x) + "</button>"; }).join("") || '<span class="hint">No free slot that day.</span>') + "</div>" : "") +
          (err.newDate ? '<span class="error">' + esc(err.newDate) + "</span>" : "") + "</div>";
        h += '<div class="field"><label for="dlRemark">Remark <span class="req">*</span></label><textarea class="input" id="dlRemark" rows="2">' + esc(S.remark || "") + "</textarea>" + (err.remark ? '<span class="error">' + esc(err.remark) + "</span>" : "") + "</div>";
      }
      m.body.innerHTML = h;
    }
    function keep() { var r = m.body.querySelector("#dlRemark"); if (r) S.remark = r.value; var pi = m.body.querySelector("#dlPin"); if (pi) S.pin = pi.value.trim(); Array.prototype.forEach.call(m.body.querySelectorAll("[data-body]"), function (i) { S.body[i.dataset.body] = i.value === "" ? null : Number(i.value); }); }
    m.body.onclick = function (e) {
      var a = e.target.closest("[data-att]"), c = e.target.closest("[data-chip]"), ns = e.target.closest("[data-nslot]");
      if (a) { keep(); S.attended = a.dataset.att === "true"; draw(); }
      if (c) { keep(); if (c.dataset.chip === "done") toggle(S.done, c.dataset.v); else S.reason = c.dataset.v; draw(); }
      if (ns) { keep(); S.newSlot = ns.dataset.nslot; draw(); }
    };
    m.body.onchange = function (e) { if (e.target.id === "dlNew") { keep(); S.newDate = e.target.value; S.newSlot = ""; draw(); } };
    draw();
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save day</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      keep(); err = {};
      if (S.attended === null) err.att = "Choose Yes or No.";
      if (S.attended === true && !S.done.length) err.done = "Pick what was done.";
      if (S.attended === false) { if (!S.reason) err.reason = "Choose a reason."; if (!String(S.remark || "").trim()) err.remark = "Add a remark."; if (S.reason === "Client moved it" && (!S.newDate || !S.newSlot)) err.newDate = "Pick the new day and a free slot."; }
      if (S.attended === true && !(ex && ex.attended) && !err.done) {   // #154 PIN check last, so a wrong PIN is not used up by other errors
        var dp2 = PT.dayPin(t, date);
        if (dp2.locked) err.pin = "PIN locked";
        else if (!S.pin) err.pin = "Enter the client's PIN.";
        else if (!PT.enterDayPin(t, date, S.pin)) { err.pin = dp2.locked ? "PIN locked · the MXM is told" : "PIN does not match · " + PT.dayTriesLeft(t, date) + (PT.dayTriesLeft(t, date) === 1 ? " try" : " tries") + " left"; S.pin = ""; if (dp2.locked) App.toast("PIN locked · the MXM is told", "error"); }
      }
      if (Object.keys(err).length) { draw(); return; }
      var body = {}; Object.keys(S.body).forEach(function (k2) { if (S.body[k2] != null) body[k2] = S.body[k2]; });
      PT.logDay(t, date, S.attended ? { attended: true, done: S.done, body: body, remark: String(S.remark || "").trim() } : { attended: false, reason: S.reason, remark: S.remark.trim(), newDate: S.newDate || null, newSlot: S.newSlot || null }, me().id);
      App.close(m.el); App.toast(t.endedEarlyAt ? "Saved · trial ended (client didn't come on any day)" : "Trial day saved", "success"); App.dataChanged();
    };
    App.openModal("ptDayModal");
  }

  // ---------- G. Fitness form ----------
  function canEditForm(p, a) {
    var u = me(); if (!u) return false;
    if (a.trial && a.trial.trainerUserId === u.id) return true;
    return App.scopeAllows("pt.quote", p, { strictOwn: true });   // MXM / CM can edit
  }
  function cmpVal(prev, k2, unit) { if (!prev || prev[k2] == null) return ""; return ' <span class="cell-sub" data-prev>was ' + prev[k2] + (unit ? " " + unit : "") + "</span>"; }
  function form(pid, n, opts) {
    opts = opts || {};
    var p = person(pid), a = App.Assess.list(p).filter(function (x) { return x.n === n; })[0]; if (!a) return;
    var ex = PT.formOf(p, n), prev = PT.prevForm(p, n), edit = canEditForm(p, a) && !opts.readOnly, health = PT.canSeeHealth(), m = App.makeModal("ptFormModal", "lg");
    var S = ex ? JSON.parse(JSON.stringify(ex)) : { goals: [], height: prev ? prev.height : null, weight: null, health: [], healthOther: "", level: "", routine: "", remark: "", suggestPackageId: "" }, err = {};
    PT.BODY.forEach(function (b) { if (!(b[0] in S)) S[b[0]] = null; });
    m.title.textContent = "Fitness form · " + a.label + " · " + p.name;
    var pkgs = App.QuoteUI.packages(p);
    function v(x) { return x == null ? "" : x; }
    function view() {
      var f = ex; if (!f) return '<div class="state">No fitness form yet.</div>';
      function row(lbl, val, k2, unit) { return "<dt>" + lbl + "</dt><dd>" + esc(val == null || val === "" ? "—" : val + (unit ? " " + unit : "")) + (k2 ? cmpVal(prev, k2, unit) : "") + "</dd>"; }
      return (prev ? '<p class="hint" data-prev-vs>Previous vs now: "was" shows ' + esc(App.Assess.labelOf(prev.assessN)) + ".</p>" : "") +
        '<dl class="kv kv-wide" data-form-view>' + row("Goal", f.goals.join(", ")) + row("Height", f.height, "height", "cm") + row("Weight", f.weight, "weight", "kg") +
        "<dt>BMI</dt><dd>" + (PT.bmi(f.height, f.weight) || "—") + (prev && PT.bmi(prev.height, prev.weight) ? ' <span class="cell-sub" data-prev>was ' + PT.bmi(prev.height, prev.weight) + "</span>" : "") + "</dd>" +
        PT.BODY.map(function (b) { return f[b[0]] != null ? row(b[1], f[b[0]], b[0], b[2]) : ""; }).join("") +
        (health ? row("Health", f.health.join(", ") + (f.healthOther ? " · " + f.healthOther : "")) : "<dt>Health</dt><dd class=\"muted\" data-health-hidden>Hidden for your role</dd>") +
        row("Level", f.level) + row("Routine", f.routine) + row("Remark", f.remark) + row("Package suggestion", f.suggestPackageId ? (App.byId(D.packages, f.suggestPackageId) || {}).name : "") +
        row("Filled by", App.userLabel(f.byUserId) + " · " + App.fmtShortWhen(f.at)) + "</dl>" +
        (f.edits && f.edits.length ? '<h4 class="sec-title">Edits</h4><ul class="plain-list" data-form-edits>' + f.edits.map(function (e) { return "<li>" + esc(App.fmtShortWhen(e.at)) + " · " + esc(App.userTag(e.byUserId)) + " · " + esc(e.what) + "</li>"; }).join("") + "</ul>" : "");
    }
    function num(id, lbl, val, unit, req, k2) { return '<label class="mini-field">' + lbl + (req ? ' <span class="req">*</span>' : "") + ' <span class="cell-sub">' + unit + '</span><input class="input' + (err[id] ? " invalid" : "") + '" type="number" min="0" step="0.1" data-ff="' + id + '" value="' + esc(v(val)) + '">' + (k2 ? cmpVal(prev, k2, unit) : "") + "</label>"; }
    function draw() {
      if (!edit) { m.body.innerHTML = view(); return; }
      m.body.innerHTML = (prev ? '<p class="hint" data-prev-vs>Re-assessment: "was" shows ' + esc(App.Assess.labelOf(prev.assessN)) + ".</p>" : "") +
        field("Goal", true, chips("goals", PT.GOALS, S.goals, true), "", err.goals) +
        '<div class="form-grid form-grid-3">' + num("height", "Height", S.height, "cm", true, "height") + num("weight", "Weight", S.weight, "kg", true, "weight") +
          '<div class="mini-field">BMI <span class="cell-sub">auto</span><div class="ro-val" data-bmi>' + (PT.bmi(S.height, S.weight) || "—") + "</div></div></div>" +
        (err.hw ? '<span class="error">' + esc(err.hw) + "</span>" : "") +
        '<div class="field"><label>Body <span class="muted">(optional)</span></label><div class="form-grid form-grid-3">' + PT.BODY.map(function (b) { return num(b[0], b[1], S[b[0]], b[2], false, b[0]); }).join("") + "</div></div>" +
        (health ? field("Health", true, chips("health", PT.HEALTH, S.health, true) + (S.health.indexOf("Other") > -1 ? '<input class="input mt-1" data-ff="healthOther" placeholder="What?" value="' + esc(S.healthOther) + '">' : ""), "Hidden from Sales.", err.health) : "") +
        field("Level", true, chips("level", PT.LEVELS, S.level), "", err.level) +
        '<div class="field"><label for="ffRoutine">Routine <span class="muted">(optional)</span></label><input class="input" id="ffRoutine" data-ff="routine" placeholder="e.g. Desk job, walks 30 min" value="' + esc(S.routine) + '"></div>' +
        '<div class="field"><label for="ffRemark">Remark <span class="req">*</span></label><textarea class="input' + (err.remark ? " invalid" : "") + '" id="ffRemark" data-ff="remark" rows="2">' + esc(S.remark) + "</textarea>" + (err.remark ? '<span class="error">' + esc(err.remark) + "</span>" : "") + "</div>" +
        '<div class="field"><label for="ffPkg">Package suggestion <span class="muted">(optional)</span></label><select class="input" id="ffPkg" data-ff="suggestPackageId"><option value="">No suggestion</option>' +
          pkgs.map(function (x) { return '<option value="' + x.id + '"' + (x.id === S.suggestPackageId ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + '</select><span class="hint">No trainer suggestion: the MXM picks the trainer in the quote.</span></div>';
      App.enhanceSelect(m.body.querySelector("#ffPkg"));
    }
    function keep() { Array.prototype.forEach.call(m.body.querySelectorAll("[data-ff]"), function (i) { var k2 = i.dataset.ff; S[k2] = i.type === "number" ? (i.value === "" ? null : Number(i.value)) : i.value; }); }
    m.body.onclick = function (e) { var c = e.target.closest("[data-chip]"); if (!c) return; keep(); var k2 = c.dataset.chip;
      if (k2 === "level") S.level = c.dataset.v; else if (k2 === "health") { if (c.dataset.v === "None") S.health = ["None"]; else { S.health = S.health.filter(function (x) { return x !== "None"; }); toggle(S.health, c.dataset.v); } } else toggle(S[k2], c.dataset.v); draw(); };
    m.body.oninput = function (e) { if (e.target.dataset.ff === "height" || e.target.dataset.ff === "weight") { keep(); var b = m.body.querySelector("[data-bmi]"); if (b) b.textContent = PT.bmi(S.height, S.weight) || "—"; } };
    draw();
    m.foot.innerHTML = edit ? '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save form</button>' : '<button class="btn" data-close>Close</button>';
    if (edit) m.foot.querySelector("[data-save]").onclick = function () {
      keep(); err = {};
      if (!S.goals.length) err.goals = "Pick at least one goal."; if (!S.height || !S.weight) err.hw = "Height and weight are needed."; if (health && !S.health.length) err.health = "Pick None or a condition.";
      if (!S.level) err.level = "Choose a level."; if (!String(S.remark || "").trim()) err.remark = "Add a remark.";
      if (Object.keys(err).length) { draw(); return; }
      var now = new Date().toISOString(), u = me();
      if (ex) {   // edits logged: what changed
        var ch = [];
        ["goals", "height", "weight", "level", "routine", "remark", "suggestPackageId", "health"].concat(PT.BODY.map(function (b) { return b[0]; })).forEach(function (k2) {
          var a1 = JSON.stringify(ex[k2] == null ? "" : ex[k2]), b1 = JSON.stringify(S[k2] == null ? "" : S[k2]); if (a1 !== b1) ch.push(k2 === "suggestPackageId" ? "Package suggestion" : k2.charAt(0).toUpperCase() + k2.slice(1)); });
        if (!ch.length) { App.close(m.el); return; }
        Object.keys(S).forEach(function (k2) { if (k2 !== "edits" && k2 !== "id") ex[k2] = S[k2]; });
        ex.edits = (ex.edits || []).concat({ at: now, byUserId: u.id, what: ch.join(", ") + " changed" });
        App.addTimeline(p.id, "milestone", "Fitness form edited (" + a.label + ") · " + ch.join(", "));
      } else {
        D.fitnessForms.push(Object.assign({ id: "ff" + Date.now(), personId: p.id, assessN: n, trialId: a.trial ? a.trial.id : null, byUserId: u.id, at: now, edits: [] }, S));
        App.addTimeline(p.id, "milestone", "Fitness form filled (" + a.label + ") · " + S.goals.join(", ") + " · BMI " + PT.bmi(S.height, S.weight));
        PT.mxmFor(p.branchId).forEach(function (x) { if (x.id !== u.id) D.notifications.unshift({ id: "nt" + Date.now() + x.id, event: "ptForm", text: "Ready to quote: " + p.name + " · fitness form by " + App.firstName(u), at: now, unread: true, toUserIds: [x.id] }); });
      }
      App.close(m.el); App.toast("Fitness form saved", "success"); App.dataChanged();
    };
    App.openModal("ptFormModal");
  }

  // ---------- H. No sale ----------
  function noSale(pid, n) {
    var p = person(pid), a = App.Assess.open(p); if (!a) return;
    var S = { reason: "", other: "" }, m = App.makeModal("ptNoSaleModal");
    m.title.textContent = "No sale · " + a.label + " · " + p.name;
    function draw(er) {
      m.body.innerHTML = '<p class="muted">Closes the round. Re-assess comes due ' + App.setting("reassessAfterDays") + " days later.</p>" + field("Reason", true, chips("reason", PT.NOSALE, S.reason), "", er && er.reason) +
        '<div class="field"><label for="nsRemark">Remark' + (S.reason === "Other" ? ' <span class="req">*</span>' : ' <span class="muted">(optional)</span>') + '</label><input class="input" id="nsRemark" value="' + esc(S.other) + '">' + (er && er.other ? '<span class="error">' + esc(er.other) + "</span>" : "") + "</div>";
    }
    m.body.onclick = function (e) { var c = e.target.closest("[data-chip]"); if (!c) return; S.other = m.body.querySelector("#nsRemark").value; S.reason = c.dataset.v; draw(); };
    draw();
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-danger" data-save>Close as No sale</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      S.other = m.body.querySelector("#nsRemark").value.trim();
      var er = {}; if (!S.reason) er.reason = "Choose a reason."; if (S.reason === "Other" && !S.other) er.other = "Write the reason.";
      if (Object.keys(er).length) { draw(er); return; }
      App.Quote.list(p.id).forEach(function (q) { if (q.status === "Open") { q.status = "Cancelled"; q.cancelledAt = new Date().toISOString(); q.cancelReason = "No sale · " + S.reason; } });
      PT.noSale(p, a.n, S.reason, S.other, me().id);
      App.close(m.el); App.toast(a.label + " closed · No sale", ""); App.dataChanged();
    };
    App.openModal("ptNoSaleModal");
  }

  // ---------- K. backup booking + disputes ----------
  function backup(pid) {
    var p = person(pid), tr = p.pt && p.pt.trainerUserId; if (!tr) return;
    var S = { date: App.todayIso(), time: "" }, m = App.makeModal("ptBackupModal");
    m.title.textContent = "Book a PT session (backup) · " + p.name;
    function draw(er) {
      var free = PT.freeSlots(tr, S.date);
      m.body.innerHTML = '<p class="callout callout-warn">' + icon("alert") + "<span>Only as a backup: the client or the trainer normally books. The session is booked directly and both are told.</span></p>" +
        '<div class="field"><label for="bkDate">Day</label><input class="input" type="date" id="bkDate" min="' + App.todayIso() + '" value="' + S.date + '"></div>' +
        field("Free slot · " + esc(user(tr).name), true, !PT.hasSlots(tr) ? '<p class="hint">No slots set.</p>' : free.length ? '<div class="chips">' + free.map(function (t) { return '<button type="button" class="chip' + (t === S.time ? " selected" : "") + '" data-t="' + t + '">' + PT.timeText(t) + "</button>"; }).join("") + "</div>" : '<p class="hint">No free slot that day.</p>', "", er);
    }
    m.body.onclick = function (e) { var c = e.target.closest("[data-t]"); if (c) { S.time = c.dataset.t; draw(); } };
    m.body.onchange = function (e) { if (e.target.id === "bkDate") { S.date = e.target.value; S.time = ""; draw(); } };
    draw();
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Book session</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      if (!S.time) { draw("Choose a free slot."); return; }
      PT.request(p.id, tr, S.date, S.time, "mxm");
      App.addTimeline(p.id, "milestone", "PT session booked by " + App.firstName(me()) + " (backup) · " + App.fmtIsoDate(S.date) + " " + PT.timeText(S.time));
      App.close(m.el); App.toast("Session booked · client and trainer are told", "success"); App.dataChanged();
    };
    App.openModal("ptBackupModal");
  }
  function decide(sid) {
    var s = App.byId(D.ptSessions, sid); if (!s || !s.dispute || s.dispute.status !== "Open") return;
    var p = person(s.personId), m = App.makeModal("ptDecideModal"), was = s.dispute.kind === "wasThere";
    m.title.textContent = (was ? "\"I was there\" · " : "Trainer didn't come · ") + p.name;
    m.body.innerHTML = '<dl class="kv"><dt>Session</dt><dd>' + esc(App.fmtIsoDate(s.date)) + " · " + esc(PT.timeText(s.time)) + " · " + esc(user(s.trainerUserId).name) + "</dd><dt>Now</dt><dd>" + PT.badge(s) + "</dd><dt>Raised</dt><dd>" + esc(App.fmtShortWhen(s.dispute.at)) + "</dd></dl>" +
      '<p class="muted">' + (was ? "Attended = the session counts as Done (used, trainer paid). Not attended = it stays a No-show (used, trainer paid)." :
        "For the client = Trainer miss: the session is not used and the trainer is not paid. For the trainer = the trainer is paid (#145).") + "</p>";
    m.foot.innerHTML = '<button class="btn" data-no>' + (was ? "Not attended" : "For the trainer (paid)") + '</button><button class="btn btn-primary" data-yes>' + (was ? "Attended" : "For the client (not paid)") + "</button>";
    function go(ok) {
      PT.decide(s, ok, me().id);
      App.addTimeline(p.id, "milestone", "PT session " + App.fmtIsoDate(s.date) + " · " + (was ? (ok ? "\"I was there\" accepted · Done" : "\"I was there\" rejected · stays No-show") : (ok ? "trainer miss confirmed · not paid" : "decided for the trainer · trainer paid")) + " · by " + App.firstName(me()));
      App.close(m.el); App.toast("Decision saved", "success"); App.dataChanged();
    }
    m.foot.querySelector("[data-yes]").onclick = function () { go(true); };
    m.foot.querySelector("[data-no]").onclick = function () { go(false); };
    App.openModal("ptDecideModal");
  }

  // ---------- Plans › PT: sessions list (staff view) ----------
  function sessionsHtml(p) {
    var l = PT.sessionsOf(p.id); if (!p.pt) return "";
    var canBk = App.scopeAllows("pt.quote", p, { strictOwn: true });
    return '<section class="corp-sec" data-pt-sessions><h4 class="sec-title">Sessions</h4>' + (l.length ? '<table class="table table-compact"><thead><tr><th>Day</th><th>Time</th><th>Status</th><th>Trainer paid</th><th>Policy</th></tr></thead><tbody>' +
      l.slice().reverse().map(function (s) { return '<tr data-sid="' + s.id + '"><td>' + esc(App.fmtIsoDate(s.date)) + "</td><td>" + esc(PT.timeText(s.time)) + "</td><td>" + PT.badge(s) +
        (s.dispute && s.dispute.status === "Open" ? ' <span class="badge badge-warning">' + (s.dispute.kind === "wasThere" ? "Says \"I was there\"" : "Says trainer didn't come") + "</span>" + (canBk ? ' <button class="link-btn" data-pd="ptDecide" data-sid="' + s.id + '">Decide</button>' : "") : "") +
        (s.pinLocked && s.status === "Booked" ? ' <span class="badge badge-danger" data-pin-locked>PIN locked</span>' + (canBk ? ' <button class="link-btn" data-pd="ptUnlock" data-sid="' + s.id + '">Unlock</button>' : "") : "") +
        (s.dispute && s.dispute.kind === "trainerMiss" && s.dispute.status === "Trainer" ? ' <span class="cell-sub">decided for the trainer</span>' : "") +
        (s.requestedBy === "mxm" ? ' <span class="cell-sub">backup by MXM</span>' : "") + "</td><td>" + (["Done", "No-show", "Late cancel", "Trainer miss"].indexOf(s.status) > -1 ? (PT.paysTrainer(s) ? "Yes" : "No") : "—") + "</td><td>v" + s.policyV + "</td></tr>"; }).join("") +
      "</tbody></table>" : '<p class="muted">No sessions yet. The client or the trainer books from their screens.</p>') +
      (canBk ? '<button class="btn btn-sm mt-2" data-pd="ptBackup">' + icon("calendar") + "Book session (backup)</button>" : "") +
      '<p class="hint mt-2" data-pay-rules>Trainer paid: Done, No-show, Late cancel. Trainer miss: only if the MXM decides for the trainer. Only the trainer marks Done, with the client\'s PIN.</p></section>';
  }
  // #145: MXM unlocks a PIN-locked session (5 wrong PINs). The trainer can then type the PIN again.
  // #154: unlock a trial day PIN (MXM).
  function unlockDay(trialId, date) {
    var p = D.people.filter(function (x) { return (x.trials || []).some(function (t) { return t.id === trialId; }); })[0]; if (!p) return;
    var t = p.trials.filter(function (x) { return x.id === trialId; })[0], d = PT.dayPin(t, date), m = App.makeModal("ptUnlockDayModal");
    m.title.textContent = "Trial day PIN locked · " + p.name;
    m.body.innerHTML = '<dl class="kv"><dt>Trial day</dt><dd>' + esc(App.fmtIsoDate(date)) + " · " + esc(t.package) + "</dd><dt>Trainer</dt><dd>" + esc(App.userName(t.trainerUserId)) + "</dd><dt>Wrong PIN</dt><dd>" + d.fails + " times</dd></dl>" +
      '<p class="muted">Check with the client and the trainer, then unlock so the trainer can type the PIN again.</p>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Unlock PIN</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      PT.unlockDayPin(t, date, me().id); App.addTimeline(p.id, "milestone", "PT trial day " + App.fmtIsoDate(date) + " · PIN unlocked by " + App.firstName(me()));
      App.close(m.el); App.toast("PIN unlocked", "success"); App.dataChanged();
    };
    App.openModal("ptUnlockDayModal");
  }
  function unlock(sid) {
    var s = App.byId(D.ptSessions, sid); if (!s || !s.pinLocked) return;
    var p = person(s.personId), m = App.makeModal("ptUnlockModal");
    m.title.textContent = "PIN locked · " + p.name;
    m.body.innerHTML = '<dl class="kv"><dt>Session</dt><dd>' + esc(App.fmtIsoDate(s.date)) + " · " + esc(PT.timeText(s.time)) + " · " + esc(user(s.trainerUserId).name) + "</dd><dt>Wrong PIN</dt><dd>" + (s.pinFails || 0) + " times</dd></dl>" +
      '<p class="muted">Check with the client and the trainer, then unlock so the trainer can type the client\'s PIN again.</p>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Unlock PIN</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      PT.unlockPin(s, me().id);
      App.addTimeline(p.id, "milestone", "PT session " + App.fmtIsoDate(s.date) + " · PIN unlocked by " + App.firstName(me()));
      App.close(m.el); App.toast("PIN unlocked", "success"); App.dataChanged();
    };
    App.openModal("ptUnlockModal");
  }

  App.PTUI = { interest: interest, decline: decline, bookTrial: bookTrial, dayLog: dayLog, form: form, noSale: noSale, backup: backup, decide: decide, unlock: unlock, unlockDay: unlockDay, sessionsHtml: sessionsHtml, ageText: ageText, isMxm: isMxm };
})();
