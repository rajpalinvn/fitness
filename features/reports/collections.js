/* Reports › Collections (#142). Money in / out from the collections ledger (D.collections), cash drawer per branch per day.
   Scope by grid row reports.collections: Own = only what I collected · Branch = my branches (RM: own region) · All. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon;
  var METHODS = ["Cash", "UPI", "Card", "Bank transfer"];
  var TYPES = ["Sale payment", "Due collection", "Paid trial", "Key fob deposit", "Accessories", "Refund out", "Deposit forfeited"];
  var RANGES = [["today", "Today"], ["yesterday", "Yesterday"], ["week", "This week"], ["month", "This month"], ["custom", "Custom"]];
  var S = { day: "", state: "normal", tab: "summary", range: "today", from: "", to: "", branch: "", method: "", by: "", type: "", q: "" };
  function $(id) { return document.getElementById(id); }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dayOf(at) { return iso(new Date(at)); }
  function plus(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function scope() { var s = App.can("reports.collections"); return s || "None"; }
  function me() { return App.demoUser(); }
  // Dates of the current range (from..to, inclusive). Week starts Monday.
  function span() {
    var t = App.todayIso(), d = new Date();
    if (S.range === "yesterday") return [plus(-1), plus(-1)];
    if (S.range === "week") { var k = (d.getDay() + 6) % 7; return [plus(-k), t]; }
    if (S.range === "month") return [t.slice(0, 8) + "01", t];
    if (S.range === "custom") { var f = S.from || t, to = S.to || t; return f <= to ? [f, to] : [to, f]; }
    return [t, t];
  }
  function inScope(x) {
    var s = scope(), u = me();
    if (s === "All") return true;
    if (s === "Branch") return !!u && u.branchIds.indexOf(x.branchId) > -1;
    if (s === "Own") return !!u && x.byUserId === u.id;
    return false;
  }
  function scoped() { return S.state === "empty" ? [] : D.collections.filter(inScope); }
  function rows() {
    var sp = span();
    return scoped().filter(function (x) {
      var d = dayOf(x.at);
      return d >= sp[0] && d <= sp[1] && (!S.branch || x.branchId === S.branch) && (!S.method || x.method === S.method) &&
        (!S.by || x.byUserId === S.by) && (!S.type || x.type === S.type) && match(x);
    }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  }
  // #143: free-text search over person name, receipt / refund no. and payment reference.
  function match(x) {
    var q = S.q.trim().toLowerCase(); if (!q) return true;
    var p = App.byId(D.people, x.personId);
    return [p && p.name, x.no, x.ref, p && p.mobile].some(function (v) { return v && String(v).toLowerCase().replace(/\s/g, "").indexOf(q.replace(/\s/g, "")) > -1; });
  }
  function branches() { var s = scope(), u = me(); return D.branches.filter(function (b) { return s === "All" || (s !== "None" && u && u.branchIds.indexOf(b.id) > -1); }); }
  function staff() { var ids = []; scoped().forEach(function (x) { if (ids.indexOf(x.byUserId) < 0) ids.push(x.byUserId); }); return ids.map(function (id) { return App.byId(D.users, id); }).filter(Boolean).sort(function (a, b) { return a.name < b.name ? -1 : 1; }); }
  function money(n) { return (n < 0 ? "− " : "") + App.fmtMoney(Math.abs(n)); }
  function money2(n) { return "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function who(id) { var u = App.byId(D.users, id); return u ? esc(u.name) + ' <span class="badge">' + esc(App.roleShort(u)) + "</span>" : "Not set yet"; }
  function totals(list) {
    var t = { in: 0, out: 0, gst: 0, kept: 0, m: {} };
    METHODS.forEach(function (m) { t.m[m] = 0; });
    list.forEach(function (x) {
      if (x.noCash) { t.kept += x.amount; return; }
      if (x.amount >= 0) { t.in += x.amount; t.gst += x.gst; t.m[x.method] = (t.m[x.method] || 0) + x.amount; }
      else t.out += -x.amount;
    });
    t.net = t.in - t.out;
    return t;
  }
  function fmtDate(d) { return App.fmtDay(d + "T12:00:00"); }

  function filtered() { return !!(S.branch || S.method || S.by || S.type || S.q.trim()); }
  // ---------- Filters ----------
  function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>"; }
  function renderFilters() {
    var sp = span(), br = branches();
    $("filters").innerHTML = '<div class="filter-bar col-filters" data-filters>' +
      '<div class="chips" role="radiogroup" aria-label="Date range">' + RANGES.map(function (r) {
        return '<button type="button" class="chip' + (S.range === r[0] ? " selected" : "") + '" role="radio" aria-checked="' + (S.range === r[0]) + '" data-range="' + r[0] + '">' + r[1] + "</button>"; }).join("") + "</div>" +
      (S.range === "custom" ? '<label class="sr-only" for="cFrom">From</label><input class="input" type="date" id="cFrom" value="' + esc(S.from || sp[0]) + '" max="' + App.todayIso() + '"><span class="muted">to</span><label class="sr-only" for="cTo">To</label><input class="input" type="date" id="cTo" value="' + esc(S.to || sp[1]) + '" max="' + App.todayIso() + '">' : "") +
      (br.length > 1 ? '<select class="input" id="cBranch" data-search aria-label="Branch">' + opt("", "All branches", S.branch) + br.map(function (b) { return opt(b.id, b.name, S.branch); }).join("") + "</select>" : "") +
      '<select class="input" id="cMethod" aria-label="Method">' + opt("", "All methods", S.method) + METHODS.map(function (m) { return opt(m, m, S.method); }).join("") + "</select>" +
      (scope() !== "Own" ? '<select class="input" id="cBy" data-search aria-label="Collected by">' + opt("", "Anyone", S.by) + staff().map(function (u) { return opt(u.id, u.name + " · " + App.roleShort(u), S.by); }).join("") + "</select>" : "") +
      '<select class="input" id="cType" aria-label="Type">' + opt("", "All types", S.type) + TYPES.map(function (t) { return opt(t, t, S.type); }).join("") + "</select>" +
      '<label class="sr-only" for="cQ">Search</label><input class="input col-q" type="search" id="cQ" value="' + esc(S.q) + '" placeholder="Name, mobile, receipt or reference" autocomplete="off">' +
      (filtered() ? '<button class="btn btn-ghost" data-clear>Clear filters</button>' : "") + "</div>";
    Array.prototype.forEach.call($("filters").querySelectorAll("select"), function (s) { App.enhanceSelect(s); });
    Array.prototype.forEach.call($("filters").querySelectorAll('input[type="date"]'), App.enhanceDate);
  }

  // ---------- Cards ----------
  function renderCards(list) {
    var t = totals(list);
    $("cards").innerHTML = '<div class="col-cards" data-cards>' +
      card("in", "Money in", '<span class="amt-in">' + App.fmtMoney(t.in) + "</span>", "GST included " + money2(t.gst), "success") +
      card("out", "Money out (refunds)", '<span class="amt-out">' + (t.out ? "− " + App.fmtMoney(t.out) : App.fmtMoney(0)) + "</span>", "Refunds paid back", "danger") +
      card("net", "Net", '<span class="' + (t.net < 0 ? "amt-out" : "amt-net") + '">' + money(t.net) + "</span>", t.kept ? "+ " + App.fmtMoney(t.kept) + " deposits kept (no cash)" : "Money in − money out", "primary") +
      METHODS.map(function (m) { return card("m-" + m, m, App.fmtMoney(t.m[m]), "In by " + m, "method"); }).join("") + "</div>";
  }
  function card(k, label, value, sub, tone) {
    return '<div class="col-card' + (tone ? " tone-" + tone : "") + '" data-card="' + esc(k) + '"><div class="col-card-label">' + esc(label) + '</div><div class="col-card-value">' + value + '</div><div class="cell-sub">' + sub + "</div></div>";
  }

  // ---------- Tabs ----------
  function groupDays(list, perBranch) {
    var g = {}, keys = [];
    list.forEach(function (x) { var k = dayOf(x.at) + (perBranch ? "|" + x.branchId : ""); if (!g[k]) { g[k] = []; keys.push(k); } g[k].push(x); });
    return keys.sort().reverse().map(function (k) { var p = k.split("|"); return { date: p[0], branchId: p[1] || null, list: g[k] }; });
  }
  function multiBranch(list) { var b = {}; list.forEach(function (x) { b[x.branchId] = 1; }); return Object.keys(b).length > 1; }
  function summary(list) {
    var multi = multiBranch(list), groups = groupDays(list, multi), all = totals(list);
    return '<div class="table-wrap"><table class="table" data-summary><thead><tr><th>Date</th>' + (multi ? "<th>Branch</th>" : "") +
      METHODS.map(function (m) { return '<th class="num">' + m + "</th>"; }).join("") + '<th class="num">Out</th><th class="num">Net</th></tr></thead><tbody>' +
      groups.map(function (g) { var t = totals(g.list);
        return '<tr data-day="' + g.date + '">' + "<td>" + esc(fmtDate(g.date)) + "</td>" + (multi ? "<td>" + esc(App.branchName(g.branchId)) + "</td>" : "") +
          METHODS.map(function (m) { return '<td class="num">' + App.fmtMoney(t.m[m]) + "</td>"; }).join("") +
          '<td class="num' + (t.out ? " amt-out" : "") + '">' + (t.out ? "− " + App.fmtMoney(t.out) : App.fmtMoney(0)) + '</td><td class="num ' + (t.net < 0 ? "amt-out" : "amt-net") + '"><strong>' + money(t.net) + "</strong></td></tr>"; }).join("") +
      '</tbody><tfoot><tr data-total><td><strong>Total</strong></td>' + (multi ? "<td></td>" : "") + METHODS.map(function (m) { return '<td class="num"><strong>' + App.fmtMoney(all.m[m]) + "</strong></td>"; }).join("") +
      '<td class="num"><strong>' + (all.out ? "− " + App.fmtMoney(all.out) : App.fmtMoney(0)) + '</strong></td><td class="num"><strong>' + money(all.net) + "</strong></td></tr></tfoot></table></div>";
  }
  // ---------- Cash drawer (#146, changed by #167 · docs/cash-close-spec.md, option B) ----------
  // Grid rows: reports.cashView (CEO All, RM / CM / Finance Branch: view) · reports.cashClose = "Check day" (CEO All, RM / CM Branch)
  // · reports.shiftClose = "Close my shift" (SE, SM, CM). Per branch per day = its shifts (App.Cash in shared/cash.js):
  // opening (first shift), cash in, cash out, expected, counted (last shift), difference (sum of shift differences).
  // A day is done when all its shifts are closed; then the CM / RM / CEO "Check day". "Close day" is gone (replaced by the shifts).
  var CA = App.Cash;
  function scopeHas(key, b) { var sc = App.can(key), u = me(); return sc === "All" || (sc === "Branch" && !!u && u.branchIds.indexOf(b) > -1); }
  function cashView() { var sc = App.can("reports.cashView"); return !!sc && sc !== "None"; }
  function checked(b, d) { return D.cashDays.filter(function (c) { return c.branchId === b && c.date === d && c.checkedBy; })[0] || null; }
  function closed(b, d) { return checked(b, d); }   // kept name: a checked day (older callers)
  function canCheck(b) { return scopeHas("reports.cashClose", b); }
  // #159 kept: cash taken after its shift / day was closed counts in the NEXT open shift (and so its day).
  function nextDay(d) { var t = new Date(d + "T00:00"); t.setDate(t.getDate() + 1); return iso(t); }
  function cashDayOf(x) { var s = CA.shiftFor(x); return s ? CA.dayOf(s) : dayOf(x.at); }
  function dayShifts(b, d) { return CA.shiftsOf(b).filter(function (s) { return CA.dayOf(s) === d; }).map(CA.live); }
  function dayDone(b, d) { var l = dayShifts(b, d); return l.length > 0 && l.every(function (s) { return s.status === "Closed"; }); }
  function lateOf(b, d) { var late = 0, from = null; D.collections.forEach(function (x) { if (x.branchId === b && CA.isCash(x) && cashDayOf(x) === d && dayOf(x.at) !== d) { late += x.amount; from = dayOf(x.at); } }); return { late: late, from: from }; }
  function drawer(b, d) {
    var l = dayShifts(b, d), lt = lateOf(b, d);
    if (!l.length) { var cin = 0, cout = 0; D.collections.forEach(function (x) { if (x.branchId === b && CA.isCash(x) && cashDayOf(x) === d) { if (x.amount >= 0) cin += x.amount; else cout -= x.amount; } }); var op = CA.lastCounted(b);
      return { shifts: l, opening: op, cin: cin, cout: cout, expected: op + cin - cout, counted: null, diff: null, late: lt.late, lateFrom: lt.from }; }
    var cin2 = 0, cout2 = 0, diff = 0, nc = false; l.forEach(function (s) { cin2 += s.cashIn; cout2 += s.cashOut; if (s.status === "Closed") diff += s.diff || 0; else nc = true; });
    var last = l[l.length - 1];
    return { shifts: l, opening: l[0].opening, cin: cin2, cout: cout2, expected: l[0].opening + cin2 - cout2, counted: !nc ? last.counted : null, diff: !nc ? diff : null, late: lt.late, lateFrom: lt.from };
  }
  function dayStatus(b, d, x) {
    var ck = checked(b, d), l = x.shifts, nc = l.filter(function (s) { return s.status === "Not counted"; }).length, open = l.filter(function (s) { return s.status === "Open"; }).length;
    var head = l.length + (l.length === 1 ? " shift" : " shifts") + " · ";
    if (ck) return '<span class="badge badge-success" data-locked data-day-st="checked">' + icon("check", "ico-xs") + "Checked</span>" + '<div class="cell-sub">' + esc(head) + "by " + esc(App.userLabel(ck.checkedBy)) + " · " + esc(App.fmtTime(ck.checkedAt)) + "</div>";
    if (nc) return '<span class="badge badge-danger" data-day-st="notcounted">' + nc + " not counted</span>" + '<div class="cell-sub">' + esc(head) + "a shift was auto-closed</div>";
    if (open) return '<span class="badge badge-info" data-day-st="open">Shift open</span>' + '<div class="cell-sub">' + esc(head) + "closes at the end of the shift</div>";
    if (!l.length) return '<span class="badge badge-warning" data-day-st="noshift">No shift</span>';
    return '<span class="badge badge-warning" data-day-st="tocheck">All shifts closed</span>' + (canCheck(b) ? ' <button class="btn btn-sm" data-check-day="' + b + "|" + d + '">Check day</button>' : "");
  }
  function cash() {
    if (!cashView()) return '<div class="state" data-noaccess>' + icon("lock") + "<h3>You can't see the cash drawer</h3><p>Ask an admin for the \"View cash drawer\" permission.</p></div>";
    if (S.day) return cashDay(S.day);
    var sp = span(), keys = {}, list = [];
    D.collections.forEach(function (x) { var d = cashDayOf(x); if (CA.isCash(x) && d >= sp[0] && d <= sp[1] && scopeHas("reports.cashView", x.branchId) && (!S.branch || x.branchId === S.branch)) keys[d + "|" + x.branchId] = 1; });
    (D.cashShifts || []).forEach(function (s) { var d = CA.dayOf(s); if (d >= sp[0] && d <= sp[1] && scopeHas("reports.cashView", s.branchId) && (!S.branch || s.branchId === S.branch)) keys[d + "|" + s.branchId] = 1; });
    list = Object.keys(keys).sort().reverse().map(function (k) { var p = k.split("|"); return { date: p[0], b: p[1] }; });
    if (!list.length) return '<div class="state" data-cash-empty>' + icon("collections") + "<h3>No cash in this period</h3><p>Cash payments and cash refunds show here per branch per day.</p></div>";
    return '<p class="muted">Cash only, for the whole branch (the method, type and staff filters don\'t apply here). Expected = opening + cash in − cash out. The person holding the cash closes their shift; the CM, RM or CEO checks the day.' + (App.can("reports.cashClose") === "None" || !App.can("reports.cashClose") ? " You can view only." : "") + "</p>" +
      '<p class="callout" data-cash-rollover>' + icon("info") + "<span>Cash taken after a shift or day is closed goes to the next open one.</span></p>" +
      '<div class="table-wrap"><table class="table" data-cash><thead><tr><th>Date</th><th>Branch</th><th class="num">Opening</th><th class="num">Cash in</th><th class="num">Cash out</th><th class="num">Expected</th><th class="num">Counted</th><th class="num">Difference</th><th>Day</th><th></th></tr></thead><tbody>' +
      list.map(function (g) {
        var x = drawer(g.b, g.date), ck = checked(g.b, g.date), nc = x.shifts.some(function (s) { return s.status === "Not counted"; });
        return '<tr data-cash-row="' + g.b + "|" + g.date + '"' + (ck ? ' class="row-locked"' : nc ? ' class="row-alert"' : "") + "><td>" + esc(fmtDate(g.date)) + "</td><td>" + esc(App.branchName(g.b)) + '</td><td class="num">' + App.fmtMoney(x.opening) +
          '</td><td class="num amt-in">' + App.fmtMoney(x.cin) + (x.late ? '<div class="cell-sub" data-late>incl. ' + App.fmtMoney(x.late) + " taken after " + esc(fmtDate(x.lateFrom)) + " was closed</div>" : "") + '</td><td class="num' + (x.cout ? " amt-out" : "") + '">' + (x.cout ? "− " + App.fmtMoney(x.cout) : App.fmtMoney(0)) + '</td><td class="num"><strong>' + App.fmtMoney(x.expected) + "</strong></td>" +
          '<td class="num">' + (x.counted == null ? '<span class="muted">—</span>' : App.fmtMoney(x.counted)) + '</td><td class="num' + (x.diff ? " amt-out" : "") + '" data-diff>' + (x.diff == null ? '<span class="muted">—</span>' : x.diff ? (x.diff < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(x.diff)) : App.fmtMoney(0)) + "</td><td>" + dayStatus(g.b, g.date, x) + "</td>" +
          '<td><button class="btn btn-sm btn-ghost" data-cash-day="' + g.b + "|" + g.date + '">Shifts</button></td></tr>';
      }).join("") + "</tbody></table></div>";
  }
  // Cash day page (per branch): every shift of the day, day total, Check day (CM / RM / CEO). Finance: view only.
  function cashDay(key) {
    var k = key.split("|"), b = k[0], d = k[1], x = drawer(b, d), ck = checked(b, d);
    var crumbs = App.crumbsHtml([["Collections", "?tab=summary"], ["Cash drawer", "#", "data-cash-back"], [App.branchName(b) + " · " + fmtDate(d), "#"]]);
    return '<div class="cash-day" data-cash-dayview="' + key + '">' + crumbs + '<h2 class="sec-title">Cash day · ' + esc(App.branchName(b)) + " · " + esc(fmtDate(d)) + "</h2>" +
      '<div class="table-wrap"><table class="table" data-shifts><thead><tr><th>Shift</th><th>Closed by</th><th class="num">Opening</th><th class="num">Cash in</th><th class="num">Cash out</th><th class="num">Expected</th><th class="num">Counted</th><th class="num">Difference</th><th>Status</th></tr></thead><tbody>' +
      (x.shifts.length ? x.shifts.map(function (s) {
        return '<tr data-shift="' + s.id + '"' + (s.status === "Not counted" ? ' class="row-alert"' : "") + "><td>" + esc(App.fmtTime(s.startAt)) + " – " + (s.endAt ? esc(App.fmtTime(s.endAt)) + (dayOf(s.endAt) !== d ? ' <span class="cell-sub">' + esc(fmtDate(dayOf(s.endAt))) + "</span>" : "") : "now") +
          '<div class="cell-sub">opened by ' + esc(App.userLabel(s.openedBy)) + "</div></td><td>" + (s.closedBy ? esc(App.userLabel(s.closedBy)) : s.status === "Not counted" ? '<span class="text-danger">Nobody · auto-closed</span>' : '<span class="muted">—</span>') + "</td>" +
          '<td class="num">' + App.fmtMoney(s.opening) + '</td><td class="num amt-in">' + App.fmtMoney(s.cashIn) + '</td><td class="num">' + (s.cashOut ? "− " + App.fmtMoney(s.cashOut) : App.fmtMoney(0)) + '</td><td class="num"><strong>' + App.fmtMoney(s.expected) + "</strong></td>" +
          '<td class="num">' + (s.counted == null ? '<span class="muted">—</span>' : App.fmtMoney(s.counted)) + '</td><td class="num' + (s.diff ? " amt-out" : "") + '">' + (s.diff == null ? '<span class="muted">—</span>' : s.diff ? (s.diff < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(s.diff)) : App.fmtMoney(0)) + (s.reason ? '<div class="cell-sub">' + esc(s.reason) + "</div>" : "") + "</td>" +
          "<td>" + CA.statusBadge(s) + "</td></tr>"; }).join("") : '<tr><td colspan="9"><div class="state">No shift on this day.</div></td></tr>') +
      "</tbody><tfoot><tr data-day-total><td><strong>Day total</strong></td><td></td><td class=\"num\">" + App.fmtMoney(x.opening) + '</td><td class="num">' + App.fmtMoney(x.cin) + '</td><td class="num">' + (x.cout ? "− " + App.fmtMoney(x.cout) : App.fmtMoney(0)) + '</td><td class="num"><strong>' + App.fmtMoney(x.expected) + '</strong></td><td class="num">' + (x.counted == null ? "—" : App.fmtMoney(x.counted)) + '</td><td class="num">' + (x.diff == null ? "—" : (x.diff < 0 ? "− " : x.diff ? "+ " : "") + App.fmtMoney(Math.abs(x.diff))) + "</td><td>" + dayStatus(b, d, x) + "</td></tr></tfoot></table></div>" +
      (ck ? "" : !dayDone(b, d) ? '<p class="hint" data-check-why>Check day comes when every shift of the day is closed' + (x.shifts.some(function (s) { return s.status === "Not counted"; }) ? ". A Not counted shift needs a count from the CM before the day can be checked." : ".") + "</p>" : "") +
      (!ck && x.shifts.some(function (s) { return s.status === "Not counted"; }) && canCheck(b) ? '<button class="btn" data-count-nc="' + key + '">Count the not-counted shift</button>' : "") + "</div>";
  }
  // Check day: once all shifts are closed. The day is then locked (no edits).
  function checkDay(key) {
    var k = key.split("|"), b = k[0], d = k[1]; if (checked(b, d) || !canCheck(b) || !dayDone(b, d)) return;
    var x = drawer(b, d), m = App.makeModal("checkDayModal");
    m.title.textContent = "Check day · " + App.branchName(b) + " · " + fmtDate(d);
    m.body.innerHTML = '<dl class="kv kv-wide"><dt>Shifts</dt><dd>' + x.shifts.length + "</dd><dt>Expected</dt><dd>" + App.fmtMoney(x.expected) + "</dd><dt>Counted (last shift)</dt><dd>" + App.fmtMoney(x.counted) + "</dd><dt>Difference</dt><dd>" + (x.diff ? (x.diff < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(x.diff)) : "₹0") + "</dd></dl>" +
      '<div class="field"><label for="ckNote">Note</label><textarea class="input" id="ckNote" rows="2" placeholder="Optional, e.g. handed to bank pickup"></textarea></div><p class="hint">Checked days are locked.</p>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Check day</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var note = m.body.querySelector("#ckNote").value.trim(), now = new Date().toISOString();
      D.cashDays.push({ branchId: b, date: d, byUserId: me().id, at: now, checkedBy: me().id, checkedAt: now, note: note || null, reason: null, opening: x.opening, cashIn: x.cin, cashOut: x.cout, expected: x.expected, counted: x.counted, diff: x.diff });
      App.close(m.el); App.toast("Day checked · " + App.branchName(b) + " · " + fmtDate(d), "success"); render();
    };
    App.openModal("checkDayModal");
  }
  // A Not counted shift: the CM counts it later (count + reason), so the day can be checked.
  function countNotCounted(key) {
    var k = key.split("|"), s = dayShifts(k[0], k[1]).filter(function (x) { return x.status === "Not counted"; })[0]; if (!s || !canCheck(k[0])) return;
    var real = App.byId(D.cashShifts, s.id), m = App.makeModal("countNcModal");
    m.title.textContent = "Count a not-counted shift";
    m.body.innerHTML = '<p class="muted">Expected ' + App.fmtMoney(s.expected) + " · auto-closed " + esc(App.fmtTime(s.endAt)) + '</p><div class="field"><label for="ncCount">Cash counted <span class="req">*</span></label><input class="input input-num" type="number" min="0" id="ncCount"></div>' +
      '<div class="field"><label for="ncReason">Reason <span class="req">*</span></label><input class="input" id="ncReason" placeholder="e.g. SE forgot to close; counted by CM next morning"></div><span class="error" data-nc-err hidden>Enter the count and a reason.</span>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save count</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var c = m.body.querySelector("#ncCount").value, r = m.body.querySelector("#ncReason").value.trim();
      m.body.querySelector("[data-nc-err]").hidden = c !== "" && !!r; if (c === "" || !r) return;
      Object.assign(real, { status: "Closed", counted: Number(c), diff: Math.round((Number(c) - s.expected) * 100) / 100, reason: r, closedBy: me().id });
      App.close(m.el); App.toast("Shift counted", "success"); render();
    };
    App.openModal("countNcModal");
  }
  function methodRef(x) { return x.noCash ? '<span class="muted">No cash · kept from deposit</span>' : esc(x.method) + (x.ref ? '<div class="cell-sub mono">' + esc(x.ref) + "</div>" : ""); }
  function entries(list) {
    return '<div class="table-wrap"><table class="table" data-entries><thead><tr><th>Date & time</th><th>Receipt / refund no.</th><th>Person</th><th>Type</th><th>Method & reference</th><th class="num">Amount</th><th class="num">GST</th><th>Collected by</th><th>Branch</th></tr></thead><tbody>' +
      list.map(function (x) {
        var p = App.byId(D.people, x.personId);
        return '<tr data-entry="' + x.id + '"><td>' + esc(App.fmtShortWhen(x.at)) + '<div class="cell-sub">' + esc(App.fmtTime(x.at)) + '</div></td><td class="mono">' + esc(x.no) + "</td>" +
          "<td>" + (p ? '<a href="#" data-open="' + p.id + '">' + esc(p.name) + "</a>" : "—") + "</td><td>" + esc(x.type) + (x.tag ? ' <span class="badge badge-info" data-col-tag>' + esc(x.tag) + "</span>" : "") + (x.note ? '<div class="cell-sub">' + esc(x.note) + "</div>" : "") + "</td>" +
          "<td>" + methodRef(x) + '</td><td class="num ' + (x.amount < 0 ? "amt-out" : "amt-in") + '">' + (x.amount < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(x.amount)) + '</td><td class="num" data-gst-cell>' + (x.noCash ? '<span class="muted">—</span>' : money2(Math.abs(x.gst)) + '<div class="cell-sub">' + x.gstRate + "%</div>") + "</td><td>" + who(x.byUserId) + "</td><td>" + esc(App.branchName(x.branchId)) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function render() {
    var s = scope(), u = me();
    $("banner").hidden = S.state !== "error";
    $("banner").innerHTML = '<div class="banner banner-danger"><strong>Couldn\'t load collections.</strong> <button class="btn btn-sm" data-retry>Retry</button></div>';
    if (s === "None") {
      $("scopeLine").textContent = ""; $("filters").innerHTML = ""; $("cards").innerHTML = ""; $("colTabs").hidden = true; $("exportBtn").hidden = true;
      $("panel").innerHTML = '<div class="state" data-noaccess>' + icon("lock") + "<h3>You can't see collections</h3><p>Ask an admin for the \"Collections report\" permission.</p></div>"; return;
    }
    $("colTabs").hidden = false; $("exportBtn").hidden = false;
    $("shiftBtn").hidden = !(App.Cash && App.Cash.can() && App.Cash.myBranch());   // #167
    $("scopeLine").textContent = s === "All" ? "All branches" : s === "Own" ? "Only what you collected" : "Your branches: " + App.userBranches(u);
    if (S.state === "loading") { $("filters").innerHTML = ""; $("cards").innerHTML = '<div class="col-cards">' + new Array(7).join('<div class="col-card"><div class="skeleton"></div><div class="skeleton"></div></div>') + "</div>"; $("panel").innerHTML = '<div class="card"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
    if (S.state === "error") { $("filters").innerHTML = ""; $("cards").innerHTML = ""; $("panel").innerHTML = ""; $("exportBtn").hidden = true; return; }
    renderFilters();
    var list = rows();
    renderCards(list);
    if (S.tab === "cash" && !cashView()) S.tab = "summary";
    Array.prototype.forEach.call(document.querySelectorAll("[data-ctab]"), function (b) { var on = b.dataset.ctab === S.tab; b.classList.toggle("active", on); b.setAttribute("aria-selected", on); if (b.dataset.ctab === "cash") b.hidden = !cashView(); });
    if (S.tab === "cash") { $("exportBtn").disabled = !list.length; $("panel").innerHTML = cash(); return; }
    $("exportBtn").disabled = !list.length;
    if (!list.length) {
      var any = scoped().length, flt = filtered();
      $("panel").innerHTML = '<div class="state" data-empty>' + icon("collections") + "<h3>" + (!any ? "No collections yet" : flt ? "No entries match these filters" : "No collections in this period") + "</h3><p>" +
        (!any ? "Payments and refunds show here as soon as they are saved." : flt ? "Change or clear the filters." : "Pick another date range.") + "</p>" + (flt ? '<button class="btn" data-clear>Clear filters</button>' : "") + "</div>";
      return;
    }
    $("panel").innerHTML = S.tab === "cash" ? cash() : S.tab === "entries" ? entries(list) : summary(list);
  }

  // ---------- Export CSV (current filter) ----------
  function csvCell(v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function csv(list) {
    var head = ["Date", "Time", "Receipt / refund no.", "Person", "Type", "Method", "Reference", "Amount", "GST rate", "GST included", "Collected by", "Role", "Branch", "Note"];
    return [head].concat(list.map(function (x) { var p = App.byId(D.people, x.personId), u = App.byId(D.users, x.byUserId);
      return [dayOf(x.at), App.fmtTime(x.at), x.no, p ? p.name : "", x.type + (x.tag ? " · " + x.tag : ""), x.noCash ? "No cash (deposit kept)" : x.method, x.ref || "", x.amount, x.gstRate + "%", x.gst, u ? u.name : "", u ? App.roleShort(u) : "", App.branchName(x.branchId), x.note || ""]; }))
      .map(function (r) { return r.map(csvCell).join(","); }).join("\n");
  }
  App.CollectionsCsv = function () { return csv(rows()); };   // used by tests
  function exportCsv() {
    var list = rows(); if (!list.length) return;
    var sp = span(), name = "collections_" + sp[0] + (sp[1] !== sp[0] ? "_to_" + sp[1] : "") + ".csv";
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv(list)], { type: "text/csv" })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    App.toast("Exported " + list.length + (list.length === 1 ? " entry" : " entries") + " · " + name, "success");
  }

  // ---------- Events ----------
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-range]"))) { S.range = t.dataset.range; if (S.range === "custom" && !S.from) { S.from = plus(-6); S.to = App.todayIso(); } render(); return; }
    if ((t = e.target.closest("[data-ctab]"))) { S.tab = t.dataset.ctab; S.day = ""; render(); return; }
    if (e.target.closest("[data-clear]")) { S.branch = S.method = S.by = S.type = S.q = ""; render(); return; }
    if ((t = e.target.closest("[data-open]"))) { e.preventDefault(); App.openProfile(t.dataset.open); return; }
    if ((t = e.target.closest("[data-check-day]"))) { checkDay(t.dataset.checkDay); return; }   // #167
    if ((t = e.target.closest("[data-cash-day]"))) { S.day = t.dataset.cashDay; render(); return; }
    if (e.target.closest("[data-cash-back]")) { e.preventDefault(); S.day = ""; render(); return; }
    if ((t = e.target.closest("[data-count-nc]"))) { countNotCounted(t.dataset.countNc); return; }
    if (e.target.closest("[data-shift-close]")) { App.Cash.closeMine(); return; }
    if (e.target.closest("[data-export]")) { exportCsv(); return; }
    if (e.target.closest("[data-retry]")) { S.state = "normal"; render(); return; }
  });
  document.addEventListener("change", function (e) {
    var id = e.target.id;
    if (id === "cBranch") S.branch = e.target.value; else if (id === "cMethod") S.method = e.target.value; else if (id === "cBy") S.by = e.target.value;
    else if (id === "cType") S.type = e.target.value; else if (id === "cFrom") S.from = e.target.value; else if (id === "cTo") S.to = e.target.value; else return;
    render();
  });
  document.addEventListener("input", function (e) {
    if (e.target.id !== "cQ") return;
    S.q = e.target.value; render();
    var q = document.getElementById("cQ"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  });
  document.addEventListener("mock:context", function () { S.branch = S.by = ""; render(); });
  document.addEventListener("mock:data", function () { render(); });   // #167: shift closed from the header / Today
  document.addEventListener("DOMContentLoaded", function () {
    var b = $("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) { var s = e.target.closest("[data-state]"); if (!s) return; S.state = s.dataset.state; render(); if (S.state === "loading") setTimeout(function () { S.state = "normal"; render(); }, 700); });
    var q = new URLSearchParams(location.search); if (q.get("range")) S.range = q.get("range"); if (S.range === "custom") { S.from = plus(-6); S.to = App.todayIso(); } if (q.get("tab")) S.tab = q.get("tab"); if (q.get("day")) S.day = q.get("day");
    render();
  });
})();
