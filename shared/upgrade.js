/* Part 22 (#164–#166, docs/upgrade-spec.md): profile Transactions list (App.Txn) and Upgrade (App.Upgrade).
   Loaded after release2.js on every page that opens a profile. Dummy data: shared/data.js only.
   Transactions are built from the same data as Plans and the summary box, so Total paid = Lifetime and Due = Due. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon;
  function person(id) { return App.byId(D.people, id); }
  function isoOf(at) { var d = new Date(at); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function plusDays(iso, n) { var d = new Date(iso); d.setDate(d.getDate() + n); return d.toISOString(); }
  function pkg(id) { return App.byId(D.packages, id); }
  function priceOf(k) { return k ? (k.priceHistory ? App.priceInfo(k).price : k.price) : 0; }

  // ======================= Transactions =======================
  // type: bill · payment · refund · fob · upgrade · item. counted = money actually received (+) or paid back (−); bills are "billed", not counted.
  var TYPES = [["all", "All"], ["bill", "Bills"], ["payment", "Payments"], ["upgrade", "Upgrades"], ["fob", "Key fob"], ["item", "Items"], ["refund", "Refunds"]];
  var T = App.Txn = {
    TYPES: TYPES,
    rows: function (p) {
      var out = [], seen = [];
      var lines = [["m", p.membership], ["pt", p.pt], ["nm", p.nextMembership], ["npt", p.nextPt]].concat((p.pastMemberships || []).map(function (l) { return ["m", l]; }), (p.pastPts || []).map(function (l) { return ["pt", l]; })).filter(function (x) { return x[1]; });
      lines.forEach(function (x) {
        var l = x[1], pay = l.payment, ups = l.upgrades || [], b = l.branchId || p.branchId;
        var firstAt = pay && pay.receipts[0] ? pay.receipts[0].at : l.start;
        var orig = ups.length ? ups[0].from : null, billedPkg = orig ? orig.billed : (l.finalPrice != null ? l.finalPrice : l.price || 0);
        out.push({ type: "bill", at: firstAt, what: "Sale · bill", item: orig ? orig.package : l.package, amount: billedPkg, counted: false, receipt: pay && pay.receipts[0] ? pay.receipts[0].no : null, by: l.salesRepUserId || (pay && pay.receipts[0] && pay.receipts[0].by), branch: b, status: orig ? "Upgraded" : null });
        ups.forEach(function (u) {
          out.push({ type: "upgrade", at: u.at, what: "Upgrade difference", item: u.from.package + " → " + u.to.package, amount: u.toPay - (u.oldDue || 0), counted: false, receipt: u.receiptNo, by: u.byUserId, branch: u.branchId,
            note: U.billLine(u) + (u.discount ? " · discount " + App.fmtMoney(u.discount) : "") + (u.oldDue ? " · old due " + App.fmtMoney(u.oldDue) + " carried over" : "") });
        });
        var upTotal = ups.reduce(function (s, u) { return s + u.toPay - (u.oldDue || 0); }, 0);
        if (pay) {
          var dep = Math.round((pay.total - billedPkg - upTotal) * 100) / 100;
          if (dep > 0 && x[0] === "m") out.push({ type: "fob", at: firstAt, what: "Key fob deposit taken", item: p.keyFob || "Key fob", amount: dep, counted: false, receipt: pay.receipts[0] ? pay.receipts[0].no : null, by: pay.receipts[0] && pay.receipts[0].by, branch: b, note: "billed with the sale" });
          var sum = 0, billedSoFar = 0;
          pay.receipts.forEach(function (rc, i) {
            if (seen.indexOf(rc) > -1) return; seen.push(rc);
            rc.rows.forEach(function (r) {
              sum += r.amount;
              var what = rc.upgrade ? "Upgrade payment" : i === 0 ? (pay.total - r.amount > 0.009 && rc.rows.length === 1 ? "Partial payment" : "Payment") : "Due collected";
              out.push({ type: rc.upgrade ? "upgrade" : "payment", at: rc.at, what: what, item: rc.upgrade || !orig ? l.package : orig.package, amount: r.amount, counted: true, method: r.method, receipt: rc.no, by: rc.by, branch: b, ref: r.ref });
            });
          });
          var gap = Math.round((pay.paid - sum) * 100) / 100;   // older data: paid recorded without a receipt row (or a shared Premium PT receipt)
          if (Math.abs(gap) > 0.009) out.push({ type: "payment", at: firstAt, what: "Payment", item: l.package, amount: gap, counted: true, receipt: pay.receipts[0] ? pay.receipts[0].no : null, by: pay.receipts[0] && pay.receipts[0].by, branch: b, note: "recorded on the sale" });
        }
        (l.freeItems || []).forEach(function (f) { out.push({ type: "item", at: firstAt, what: "Free item", item: f.name + " × " + f.qty, amount: 0, counted: false, branch: b, note: f.status }); });
      });
      (p.trials || []).forEach(function (t) { if (t.kind === "paid" && t.paid) out.push({ type: "payment", at: t.bookedAt, what: "Paid trial", item: t.package, amount: t.paid, counted: true, method: t.payment ? t.payment.method : null, receipt: t.receiptNo, by: t.bookedByUserId, branch: t.branchId }); });
      (D.collections || []).forEach(function (c) {
        if (c.personId !== p.id) return;
        if (c.type === "Key fob deposit") out.push({ type: "fob", at: c.at, what: "Key fob deposit taken", item: "Key fob", amount: c.amount, counted: true, method: c.method, receipt: c.no, by: c.byUserId, branch: c.branchId });
        else if (c.type === "Accessories") out.push({ type: "item", at: c.at, what: "Accessory sold", item: c.note || "Accessories", amount: c.amount, counted: true, method: c.method, receipt: c.no, by: c.byUserId, branch: c.branchId });
        else if (c.amount < 0) out.push({ type: /Key fob/.test(c.note || "") ? "fob" : "refund", at: c.at, what: /Key fob/.test(c.note || "") ? "Key fob deposit returned" : "Refund", item: c.note || "—", amount: c.amount, counted: true, method: c.method, receipt: c.no, by: c.byUserId, branch: c.branchId });
        else if (c.type === "Deposit forfeited") out.push({ type: "fob", at: c.at, what: "Key fob deposit forfeited", item: c.note || "Key fob", amount: c.amount, counted: false, receipt: c.no, by: c.byUserId, branch: c.branchId, note: "kept by the gym, no cash" });
      });
      return out.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    },
    totals: function (p) {
      var r = T.rows(p);
      return { paid: Math.round(r.filter(function (x) { return x.counted; }).reduce(function (s, x) { return s + x.amount; }, 0) * 100) / 100,
        billed: r.filter(function (x) { return x.type === "bill" || (x.type === "upgrade" && !x.counted) || (x.type === "fob" && x.what === "Key fob deposit taken" && !x.counted); }).reduce(function (s, x) { return s + x.amount; }, 0) };
    },
    html: function (p, f) {
      f = f || "all";
      var all = T.rows(p), l = all.filter(function (x) { return f === "all" || x.type === f; }), tot = T.totals(p), mo = App.moneyOf(p);
      var head = '<div class="txn-top" data-txn-top><div><span class="muted">Total paid</span><strong data-txn-paid>' + App.fmtMoney(tot.paid) + "</strong></div>" +
        '<div><span class="muted">Due</span><strong data-txn-due>' + App.fmtMoney(mo.due) + "</strong></div>" +
        '<div><span class="muted">Billed</span><strong>' + App.fmtMoney(tot.billed) + '</strong></div><p class="hint">Total paid = money received minus refunds (same as Lifetime). Bills show what was charged; they are not money in.</p></div>';
      var chips = '<div class="chips txn-filter" role="radiogroup" aria-label="Type">' + TYPES.map(function (t) { var n = t[0] === "all" ? all.length : all.filter(function (x) { return x.type === t[0]; }).length, on = t[0] === f;
        return '<button type="button" class="chip' + (on ? " selected" : "") + '" role="radio" aria-checked="' + on + '" data-txn-f="' + t[0] + '">' + esc(t[1]) + ' <span class="chip-n">' + n + "</span></button>"; }).join("") + "</div>";
      if (!all.length) return head + '<div class="state">No money entries yet.</div>';
      return head + chips + '<div class="table-wrap txn-wrap"><table class="table txn-table" data-txn-table><thead><tr><th>Date</th><th>What</th><th>Package / item</th><th class="num">Amount</th><th>Method</th><th>Receipt no.</th><th>By</th><th>Branch</th></tr></thead><tbody>' +
        (l.length ? l.map(function (x) {
          var amt = x.counted ? '<span class="' + (x.amount < 0 ? "text-danger" : "txn-in") + '">' + (x.amount < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(x.amount)) + "</span>" : '<span class="muted" title="billed, not money in">' + App.fmtMoney(x.amount) + "</span>";
          return '<tr data-txn="' + x.type + '"><td>' + esc(App.fmtDate(x.at)) + "</td><td><strong>" + esc(x.what) + "</strong>" + (x.status ? ' <span class="badge" data-txn-upgraded>' + esc(x.status) + "</span>" : "") + (x.note ? '<div class="cell-sub">' + esc(x.note) + "</div>" : "") + "</td>" +
            "<td>" + esc(x.item || "—") + '</td><td class="num">' + amt + "</td><td>" + esc(x.method || "—") + '</td><td class="mono">' + esc(x.receipt || "—") + "</td><td>" + esc(x.by ? App.firstName(App.byId(D.users, x.by)) : "—") + "</td><td>" + esc(App.branchName(x.branch) || "—") + "</td></tr>";
        }).join("") : '<tr><td colspan="8"><div class="state">No entries of this type.</div></td></tr>') + "</tbody></table></div>";
    }
  };

  // ======================= Upgrade =======================
  // Same type, higher price, while the old package is Active / Renewal due. To pay = new price − billed price (+ old due). No new permission row.
  var U = App.Upgrade = {
    // #168 (Q42 decided): the bill / receipt shows the credit line "Upgrade <old> → <new>: old ₹x, new ₹y, difference ₹z".
    billLine: function (u) { return "Upgrade " + u.from.package + " → " + u.to.package + ": old " + App.fmtMoney(u.from.billed) + ", new " + App.fmtMoney(u.to.price) + ", difference " + App.fmtMoney(u.diff); },
    forReceipt: function (line, no) { return (line && line.upgrades || []).filter(function (u) { return u.receiptNo === no; })[0] || null; },
    catOf: function (p, which) { var m = p.membership; if (which === "pt") return "PT"; return m && m.premium ? "Premium PT" : "Membership"; },
    lineOf: function (p, which) { return which === "pt" ? p.pt : p.membership; },
    billed: function (p, which) {
      if (U.catOf(p, which) === "Premium PT") return (p.membership.finalPrice || 0) + (p.pt && p.pt.premium ? p.pt.finalPrice || 0 : 0);
      var l = U.lineOf(p, which); return l.finalPrice != null ? l.finalPrice : l.price || 0;
    },
    // Why not (or "" when allowed). Who = the same rows as Sell: membership = sell membership + convert scope; PT / Premium PT = MXM / CM (pt.quote) or sell PT direct.
    why: function (p, which) {
      var l = p && U.lineOf(p, which); if (!l) return "No package";
      var st = App.packageStatus(l); if (!st || !(st.key === "active" || st.key === "renewal") || new Date(l.start) > new Date()) return "Only a running package (Active or Renewal due)";
      if (l.saleType && l.saleType !== "Paid") return "Trials are not upgraded";
      if (l.corporate) return "Corporate memberships are not upgraded";
      var cat = U.catOf(p, which);
      var ok = cat === "Membership" ? App.can("sales.sellMembership") === true && App.scopeAllows("sales.convert", p) : (App.scopeAllows("pt.quote", p, { strictOwn: true }) || App.can("sales.sellPTDirect") === true);
      if (!ok) return cat === "Membership" ? "Your role can't sell memberships" : "PT upgrades are done by the MXM / CM (PT quote flow)";
      if (!U.options(p, which).length) return "No bigger " + cat + " package at this branch";
      return "";
    },
    can: function (p, which) { return !U.why(p, which); },
    options: function (p, which) {
      var cat = U.catOf(p, which), b = U.billed(p, which), cur = U.lineOf(p, which).packageId;
      return D.packages.filter(function (k) { return k.active && !k.isTrial && k.category === cat && k.id !== cur && k.branchIds.indexOf(p.branchId) > -1 && priceOf(k) > b; })
        .sort(function (a, c) { return priceOf(a) - priceOf(c); });
    },
    open: function (pid, which) {
      var p = person(pid); var w = U.why(p, which); if (w) { App.toast(w, "error"); return; }
      var l = U.lineOf(p, which), cat = U.catOf(p, which), prem = cat === "Premium PT", billed = U.billed(p, which);
      var oldDue = App.payBalance(l.payment) + (prem && p.pt && p.pt.premium ? App.payBalance(p.pt.payment) : 0);
      var C = { step: 1, pkg: "", disc: 0, amt: null, pay: { method: (App.activePayMethods()[0] || {}).name || "", ref: "", bank: "", dupOk: false, dupWhy: "" }, E: {}, err: {}, done: false };
      var m = App.DrawerMode.open(pid, { key: "upgrade", id: "upMode", title: "Upgrade " + (prem ? "Premium PT" : cat === "PT" ? "PT" : "membership"), onExit: function () { if (!C.done) App.toast("Upgrade not saved · nothing changed", ""); } });
      function k() { return C.pkg ? pkg(C.pkg) : null; }
      function diff() { return k() ? priceOf(k()) - billed : 0; }
      function toPay() { return Math.max(0, diff() - C.disc) + oldDue; }
      function endIso() { return k() ? plusDays(l.start, (k().days || 1) - 1) : l.end; }
      function maxDisc() { return App.discountMaxAmount ? App.discountMaxAmount(diff()) : 0; }
      function stepper() {
        return '<ol class="stepper" aria-label="Steps">' + ["Choose package", "Price difference", "Pay"].map(function (t, i) { var n = i + 1, s = n < C.step ? "done" : n === C.step ? "current" : "";
          return '<li class="step ' + s + '"' + (s === "current" ? ' aria-current="step"' : "") + '><span class="step-no">' + (s === "done" ? icon("check", "ico-sm") : n) + "</span>" + t + "</li>"; }).join("") + "</ol>";
      }
      function line2(a, b, cls) { return '<div class="up-row' + (cls ? " " + cls : "") + '"><span>' + a + "</span><strong>" + b + "</strong></div>"; }
      function body() {
        var h = stepper() + '<p class="muted" data-up-now>Now: <strong>' + esc(l.package) + "</strong> · billed " + App.fmtMoney(billed) + " · " + esc(App.fmtDate(l.start)) + " – " + esc(App.fmtDate(l.end)) +
          (cat !== "Membership" && p.pt ? " · " + (App.PT ? App.PT.used(p) : 0) + " sessions used" : "") + "</p>";
        if (C.step === 1) {
          var ops = U.options(p, which);
          return h + '<div class="up-options" role="radiogroup" aria-label="New package">' + ops.map(function (o) { var on = o.id === C.pkg, d = priceOf(o) - billed;
            return '<button type="button" class="up-opt' + (on ? " selected" : "") + '" role="radio" aria-checked="' + on + '" data-up-pkg="' + o.id + '"><strong>' + esc(o.name) + '</strong><span class="cell-sub">' + App.fmtMoney(priceOf(o)) + " · " + o.days + " days" + (o.sessions ? " · " + o.sessions + " sessions" : "") + '</span><span class="up-pay">To pay ' + App.fmtMoney(d + oldDue) + "</span></button>"; }).join("") + "</div>" +
            (C.err.pkg ? '<span class="error">' + esc(C.err.pkg) + "</span>" : "") + '<p class="hint">Only ' + esc(cat) + " packages with a higher price. No downgrade.</p>";
        }
        if (C.step === 2) {
          var o = k(), used = cat !== "Membership" && App.PT ? App.PT.used(p) : 0;
          return h + '<div class="up-calc" data-up-calc>' + line2("Old: " + esc(l.package) + " (billed)", App.fmtMoney(billed)) + line2("New: " + esc(o.name), App.fmtMoney(priceOf(o))) + line2("Difference", App.fmtMoney(diff()), "up-sum") +
            line2("Old due carried over", App.fmtMoney(oldDue)) + line2("To pay", App.fmtMoney(diff() + oldDue), "up-total") +
            line2("Period", esc(App.fmtDate(l.start)) + " → " + esc(App.fmtDate(endIso())) + " (same start date)") +
            (o.sessions ? line2("Sessions", o.sessions + " total · " + used + " used · " + (o.sessions - used) + " left") : "") + "</div>" +
            '<p class="hint">GST ' + (o.gstRate != null ? o.gstRate + "%" : "") + " is inside the difference (prices include GST). Key fob, FF ID and free items stay as they are." + (cat !== "Membership" ? " Trainer stays the same; booked sessions stay booked." : "") + "</p>";
        }
        var max = maxDisc(), due = toPay(), amt = C.amt == null ? due : C.amt;
        return h + line2("To pay", App.fmtMoney(due), "up-total") +
          '<div class="form-grid mt-3"><div class="field"><label for="upDisc">Discount on the difference</label><input class="input input-num" id="upDisc" type="number" min="0" max="' + max + '" value="' + C.disc + '"><span class="hint">' + esc(App.discountRuleText ? App.discountRuleText() : "") + " · max " + App.fmtMoney(max) + "</span>" + (C.err.disc ? '<span class="error">' + esc(C.err.disc) + "</span>" : "") + "</div>" +
          '<div class="field"><label for="upAmt">Amount now <span class="req">*</span></label><input class="input input-num" id="upAmt" type="number" min="0" max="' + due + '" value="' + amt + '"><span class="hint">Less than the total = the rest becomes Due.</span>' + (C.err.amt ? '<span class="error">' + esc(C.err.amt) + "</span>" : "") + "</div>" +
          '<div class="field"><label for="upMethod">Method <span class="req">*</span></label><select class="input" id="upMethod">' + App.activePayMethods().map(function (x) { return "<option" + (x.name === C.pay.method ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></div>" +
          (amt < due ? '<div class="field"><label for="upDueDate">Due by <span class="req">*</span></label><input class="input" type="date" id="upDueDate" value="' + esc(C.dueDate || "") + '">' + (C.err.dueDate ? '<span class="error">' + esc(C.err.dueDate) + "</span>" : "") + "</div>" : "") + "</div>" +
          '<div data-up-ref>' + App.PayRef.fields(C.pay, { attr: "upr", id: "upr", i: 0, receipt: App.nextReceiptNo(p.branchId), e: C.E }) + "</div>";
      }
      function foot() {
        m.foot.innerHTML = '<button class="btn" data-up="prev"' + (C.step === 1 ? " disabled" : "") + ">Previous</button>" +
          (C.step < 3 ? '<button class="btn btn-primary" data-up="next">Next</button>' : '<button class="btn btn-primary" data-up="save">Save upgrade</button>');
      }
      function draw() { m.body.innerHTML = '<div class="up-wiz" data-up-wizard data-step="' + C.step + '">' + body() + "</div>"; foot(); var s = m.body.querySelector("#upMethod"); if (s) App.enhanceSelect(s); }
      function read() {
        var g = function (id) { var e = m.body.querySelector(id); return e ? e.value : null; };
        if (g("#upDisc") != null) C.disc = Math.max(0, Number(g("#upDisc")) || 0);
        if (g("#upAmt") != null) C.amt = g("#upAmt") === "" ? 0 : Number(g("#upAmt"));
        if (g("#upMethod") != null) C.pay.method = g("#upMethod");
        if (g("#upDueDate") != null) C.dueDate = g("#upDueDate");
      }
      function save() {
        var o = k(), due = toPay(), amt = C.amt == null ? due : C.amt, now = new Date().toISOString(), me = App.me();
        C.err = {}; if (C.disc > maxDisc()) C.err.disc = "Above your discount limit (" + App.fmtMoney(maxDisc()) + ").";
        if (!(amt >= 0) || amt > due) C.err.amt = "Enter 0 to " + App.fmtMoney(due) + ".";
        if (amt < due && !C.dueDate) C.err.dueDate = "Pick the date the rest is due.";
        C.E = amt > 0 ? App.PayRef.check(C.pay) : {};
        if (Object.keys(C.err).length || Object.keys(C.E).length) { draw(); return; }
        var no = App.nextReceiptNo(p.branchId, true), fromPkg = l.package, add = diff() - C.disc;
        // one save: old line marked Upgraded (kept in upgrades[]), the package continues as the new one from its original start date
        var u = { at: now, byUserId: me.id, branchId: p.branchId, from: { packageId: l.packageId, package: l.package, billed: billed, end: l.end }, to: { packageId: o.id, package: o.name, price: priceOf(o) },
          diff: diff(), oldDue: oldDue, discount: C.disc, toPay: add + oldDue, paid: amt, receiptNo: no, gstRate: o.gstRate };
        l.upgrades = (l.upgrades || []).concat(u);
        l.packageId = o.id; l.package = prem ? o.name + " · Membership (included)" : o.name; l.price = priceOf(o); l.finalPrice = billed + add; l.discount = (l.discount || 0) + C.disc; l.end = endIso();
        if (prem && p.pt && p.pt.premium) { p.pt.package = o.name + " · PT (included)"; p.pt.end = endIso(); p.pt.sessions = o.sessions || p.pt.sessions; }
        if (cat === "PT") l.sessions = o.sessions || l.sessions;
        l.payment = l.payment || { total: 0, paid: 0, dueDate: null, receipts: [] };
        l.payment.total += add; l.payment.paid += amt; l.payment.dueDate = App.payBalance(l.payment) ? (C.dueDate || l.payment.dueDate) : null;
        if (amt > 0) {
          var row = Object.assign(App.PayRef.save(C.pay, no, p, amt), { amount: amt, slip: null });
          l.payment.receipts.push({ no: no, at: now, by: me.id, upgrade: true, rows: [row] });
          D.collections.push({ id: "colU" + Date.now(), no: no, at: now, branchId: p.branchId, personId: p.id, type: "Sale payment", tag: "Upgrade", method: C.pay.method, ref: C.pay.method === "Cash" ? no : C.pay.ref || null,
            amount: amt, gstRate: o.gstRate || 0, gst: o.gstRate ? Math.round(amt * o.gstRate / (100 + o.gstRate) * 100) / 100 : 0, byUserId: me.id, note: "Upgrade " + fromPkg + " → " + o.name, noCash: false });
        }
        App.addTimeline(p.id, "milestone", "Upgraded " + fromPkg.replace(/ Membership$/, "") + " → " + o.name + " by " + App.firstName(me) + " · difference " + App.fmtMoney(diff()) + " · paid " + App.fmtMoney(amt) + (App.payBalance(l.payment) ? " · due " + App.fmtMoney(App.payBalance(l.payment)) : ""));
        App.Event && App.Event.log && App.Event.log(p.id, { type: "PackageUpgraded", from: u.from.packageId, to: o.id, remark: no });
        C.done = true;
        // #171: shared success card; Collect payment when something is still due
        var due = App.payBalance(l.payment);
        m.success({ attr: "data-up-done", title: "Upgraded to " + o.name,
          facts: [["Start", App.fmtDate(l.start)], ["End", App.fmtDate(l.end)], ["Paid", App.fmtMoney(amt)], amt > 0 ? ["Receipt", no] : null, due ? ["Due", App.fmtMoney(due)] : null],
          html: '<p class="ok-line" data-up-billline>' + esc(U.billLine(u)) + "</p>",
          next: due && App.scopeAllows("clients.collectPayment", p) ? [{ label: "Collect payment", act: function () { App.collectPayment(p.id, cat === "PT" ? "pt" : ""); } }] : [] });
        App.toast("Upgraded to " + o.name, "success"); App.dataChanged();
      }
      m.el.addEventListener("click", function (e) {
        var o = e.target.closest("[data-up-pkg]"); if (o) { C.pkg = o.dataset.upPkg; C.err = {}; C.amt = null; draw(); return; }
        var b = e.target.closest("[data-up]"); if (!b) return; read();
        var a = b.dataset.up;
        if (a === "prev") { C.step = Math.max(1, C.step - 1); draw(); }
        if (a === "next") { if (C.step === 1 && !C.pkg) { C.err.pkg = "Choose the new package."; draw(); return; } C.step++; draw(); }
        if (a === "save") save();
        if (a === "done") m.exit(true);
      });
      m.el.addEventListener("input", function (e) { var kk = e.target.dataset && e.target.dataset.upr; if (kk && App.PayRef.input(C.pay, kk, e.target, e.type)) { read(); draw(); } });
      m.el.addEventListener("change", function (e) { if (e.target.id === "upDisc" || e.target.id === "upAmt" || e.target.id === "upMethod") { read(); C.E = {}; draw(); } });
      draw();
    }
  };
})();
