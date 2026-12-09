/* Part 23 (#167, docs/cash-close-spec.md, option B): cash drawer closed by SHIFT.
   One drawer per branch. A shift starts at sign-in / the first cash entry and ends when the person holding the cash taps
   "Close my shift" (count + difference with a reason). The last SE out closes. A forgotten shift auto-closes 12 h after it
   started as "Not counted" (red for the CM). Cash taken after a shift (or day) is closed goes to the next shift.
   The CM / RM / CEO "Check day" once every shift of the day is closed; Finance views only. Dummy data: D.cashShifts. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon;
  var AUTO_H = 12;
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dayOf(at) { return iso(new Date(at)); }
  function me() { return App.demoUser(); }
  var C = App.Cash = {
    shiftsOf: function (b) { return (D.cashShifts || []).filter(function (s) { return s.branchId === b; }).sort(function (a, c) { return a.startAt < c.startAt ? -1 : 1; }); },
    openShift: function (b) { return C.shiftsOf(b).filter(function (s) { return s.status === "Open"; })[0] || null; },
    // The shift a cash entry belongs to: the one running at that time; after a closed shift -> the next shift (or the open one).
    shiftFor: function (x) {
      var l = C.shiftsOf(x.branchId), t = new Date(x.at);
      return l.filter(function (s) { return t >= new Date(s.startAt) && (!s.endAt || t <= new Date(s.endAt)); })[0] ||
        l.filter(function (s) { return new Date(s.startAt) > t; })[0] || l.filter(function (s) { return s.status === "Open"; })[0] || null;
    },
    isCash: function (x) { return x.method === "Cash" && !x.noCash; },
    entries: function (s) { return D.collections.filter(function (x) { return x.branchId === s.branchId && C.isCash(x) && C.shiftFor(x) === s; }).sort(function (a, c) { return a.at < c.at ? -1 : 1; }); },
    // Live numbers for an open shift; closed / not counted shifts keep what was saved.
    live: function (s) {
      if (s.status !== "Open") return s;
      var cin = 0, cout = 0; C.entries(s).forEach(function (x) { if (x.amount >= 0) cin += x.amount; else cout -= x.amount; });
      return Object.assign({}, s, { cashIn: cin, cashOut: cout, expected: s.opening + cin - cout });
    },
    dayOf: function (s) { return dayOf(s.startAt); },
    lastCounted: function (b) { var l = C.shiftsOf(b).filter(function (s) { return s.status === "Closed"; }); return l.length ? l[l.length - 1].counted : (D.cashFloat[b] || 0); },
    can: function () { return App.can("reports.shiftClose") === true; },
    myBranch: function () { var u = me(); return u && u.branchIds.length === 1 ? u.branchIds[0] : null; },
    // A shift starts at sign-in: the first page a shift-closing user opens at a branch with no open shift.
    ensure: function () {
      var b = C.myBranch(); if (!C.can() || !b || C.openShift(b)) return C.openShift(b);
      var s = { id: "sh" + Date.now(), branchId: b, startAt: new Date().toISOString(), endAt: null, openedBy: me().id, closedBy: null, status: "Open", opening: C.lastCounted(b), cashIn: 0, cashOut: 0, expected: 0, counted: null, diff: null, reason: null, auto: false };
      D.cashShifts.push(s); return s;
    },
    // Forgotten shift: auto-closes 12 h after it started as "Not counted".
    autoClose: function () {
      var n = 0; (D.cashShifts || []).forEach(function (s) {
        if (s.status !== "Open" || Date.now() - new Date(s.startAt).getTime() < AUTO_H * 3600e3) return;
        var v = C.live(s); s.cashIn = v.cashIn; s.cashOut = v.cashOut; s.expected = v.expected;
        s.status = "Not counted"; s.auto = true; s.endAt = new Date(new Date(s.startAt).getTime() + AUTO_H * 3600e3).toISOString(); n++;
      }); return n;
    },
    statusBadge: function (s) {
      if (s.status === "Open") return '<span class="badge badge-info" data-shift-st="open">Open</span>';
      if (s.status === "Not counted") return '<span class="badge badge-danger" data-shift-st="notcounted">Not counted' + (s.auto ? " · auto-closed after " + AUTO_H + " h" : "") + "</span>";
      return s.diff ? '<span class="badge badge-warning" data-shift-st="diff">Difference</span>' : '<span class="badge badge-success" data-shift-st="ok">OK</span>';
    },
    // "Close my shift": cash payments in the shift, opening handed over, expected, counted, difference (reason required), Close shift.
    closeMine: function () {
      var b = C.myBranch(); if (!C.can() || !b) { App.toast("Close my shift is for staff at one branch with the \"Close my shift\" right", "error"); return; }
      var s = C.ensure(), v = C.live(s), list = C.entries(s), m = App.makeModal("shiftModal"), alertAt = Number(App.setting("cashDiffAlert"));
      var opener = App.byId(D.users, s.openedBy);
      m.title.textContent = "Close my shift · " + App.branchName(b);
      m.body.innerHTML = '<p class="muted" data-shift-head>Shift started ' + esc(App.fmtShortWhen(s.startAt)) + " " + esc(App.fmtTime(s.startAt)) + (opener ? " · opened by " + esc(App.firstName(opener)) : "") + " · one drawer for the branch: the last one out closes.</p>" +
        '<h4 class="sec-title">Cash payments in this shift</h4>' + (list.length ? '<ul class="item-list" data-shift-list>' +
          list.map(function (x) { var p = App.byId(D.people, x.personId); return "<li><span>" + esc(App.fmtTime(x.at)) + (dayOf(x.at) !== App.todayIso() ? " " + esc(App.fmtShortWhen(x.at)) : "") + ' · <span class="mono">' + esc(x.no) + "</span> · " + esc(p ? p.name : "—") + '</span><strong class="' + (x.amount < 0 ? "amt-out" : "amt-in") + '">' + (x.amount < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(x.amount)) + "</strong></li>"; }).join("") + "</ul>"
          : '<p class="muted">No cash taken in this shift yet.</p>') +
        '<dl class="kv kv-wide mt-3"><dt>Opening cash handed over</dt><dd data-shift-open>' + App.fmtMoney(v.opening) + "</dd><dt>Cash in</dt><dd>" + App.fmtMoney(v.cashIn) + "</dd><dt>Cash out (refunds)</dt><dd>" + App.fmtMoney(v.cashOut) +
        '</dd><dt>Cash expected</dt><dd><strong data-shift-exp>' + App.fmtMoney(v.expected) + "</strong></dd></dl>" +
        '<div class="field mt-3"><label for="shCount">Cash counted <span class="req">*</span></label><input class="input input-num" type="number" min="0" step="1" id="shCount" placeholder="Count the drawer"><span class="hint" data-shift-diff>Difference: —</span><span class="error" data-sh-err hidden></span></div>' +
        '<div class="field" data-sh-reason-f hidden><label for="shReason">Reason for the difference <span class="req">*</span></label><input class="input" id="shReason" placeholder="e.g. change given twice"><span class="error" data-sh-rerr hidden></span></div>' +
        '<p class="hint">After closing, the shift is locked; the next cash goes to the next shift. A difference above ' + App.fmtMoney(alertAt) + " also notifies the RM.</p>";
      var cnt = m.body.querySelector("#shCount");
      function diff() { return cnt.value === "" ? null : Math.round((Number(cnt.value) - v.expected) * 100) / 100; }
      cnt.addEventListener("input", function () {
        var dv = diff(); m.body.querySelector("[data-shift-diff]").textContent = "Difference: " + (dv == null ? "—" : dv === 0 ? "₹0 · matches" : (dv < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(dv)) + (dv < 0 ? " short" : " over"));
        m.body.querySelector("[data-sh-reason-f]").hidden = !dv;
      });
      m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Close shift</button>';
      m.foot.querySelector("[data-save]").onclick = function () {
        var dv = diff(), er = m.body.querySelector("[data-sh-err]"), rr = m.body.querySelector("[data-sh-rerr]"), reason = m.body.querySelector("#shReason").value.trim();
        er.hidden = rr.hidden = true;
        if (dv == null || Number(cnt.value) < 0) { er.textContent = "Enter the cash counted."; er.hidden = false; return; }
        if (dv && !reason) { rr.textContent = "A reason is needed when the count doesn't match."; rr.hidden = false; return; }
        var now = new Date().toISOString();
        Object.assign(s, { status: "Closed", endAt: now, closedBy: me().id, cashIn: v.cashIn, cashOut: v.cashOut, expected: v.expected, counted: Number(cnt.value), diff: dv, reason: dv ? reason : null });
        if (dv && Math.abs(dv) > alertAt) App.Notify.send("cashDiff", b, "Cash difference " + (dv < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(dv)) + " · " + App.branchName(b) + " shift closed by " + App.firstName(me()) + " · " + reason, []);
        App.close(m.el); App.toast("Shift closed · counted " + App.fmtMoney(Number(cnt.value)) + (dv ? " · difference " + App.fmtMoney(Math.abs(dv)) : ""), "success"); App.dataChanged();
      };
      App.openModal("shiftModal");
    }
  };
  C.autoClose();
  document.addEventListener("DOMContentLoaded", function () { if (App.Cash.can()) App.Cash.ensure(); });
  document.addEventListener("mock:context", function () { if (App.Cash.can()) App.Cash.ensure(); });
})();
