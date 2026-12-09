/* Reports › Collections (#142). Money in / out from the collections ledger (D.collections), cash drawer per branch per day.
   Scope by grid row reports.collections: Own = only what I collected · Branch = my branches (RM: own region) · All. */
(function () {
  var D = window.DUMMY, esc = App.esc, icon = App.icon;
  var METHODS = ["Cash", "UPI", "Card", "Bank transfer"];
  var TYPES = ["Sale payment", "Due collection", "Paid trial", "Key fob deposit", "Accessories", "Refund out", "Deposit forfeited"];
  var RANGES = [["today", "Today"], ["yesterday", "Yesterday"], ["week", "This week"], ["month", "This month"], ["custom", "Custom"]];
  var S = { state: "normal", tab: "summary", range: "today", from: "", to: "", branch: "", method: "", by: "", type: "", q: "" };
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
  // ---------- Cash drawer (#146) ----------
  // Grid rows: reports.cashView (CEO All, RM / CM Branch) and reports.cashClose (CEO All, CM Branch).
  // Per branch per day: opening (= previous closed day's counted cash; first day = the float), cash in, cash out (refunds),
  // expected = opening + in − out, counted, difference = counted − expected (reason required when not 0). A closed day is locked.
  function scopeHas(key, b) { var sc = App.can(key), u = me(); return sc === "All" || (sc === "Branch" && !!u && u.branchIds.indexOf(b) > -1); }
  function cashView() { var sc = App.can("reports.cashView"); return !!sc && sc !== "None"; }
  function closed(b, d) { return D.cashDays.filter(function (c) { return c.branchId === b && c.date === d; })[0] || null; }
  function canClose(b) { return scopeHas("reports.cashClose", b); }
  // #159: cash taken after its day was closed counts in the NEXT OPEN day (a closed day stays locked).
  function nextDay(d) { var t = new Date(d + "T00:00"); t.setDate(t.getDate() + 1); return iso(t); }
  function cashDayOf(x) { var d = dayOf(x.at), cl, n = 0; while ((cl = closed(x.branchId, d)) && new Date(x.at) > new Date(cl.at) && n++ < 60) d = nextDay(d); return d; }
  function cashIO(b, d) { var cin = 0, cout = 0, late = 0, from = null; D.collections.forEach(function (x) { if (x.branchId === b && cashDayOf(x) === d && x.method === "Cash" && !x.noCash) { if (x.amount >= 0) cin += x.amount; else cout -= x.amount; if (dayOf(x.at) !== d) { late += x.amount; from = dayOf(x.at); } } }); return { cin: cin, cout: cout, late: late, from: from }; }
  function lastClosedBefore(b, d) { return D.cashDays.filter(function (c) { return c.branchId === b && c.date < d; }).sort(function (a, c) { return a.date < c.date ? 1 : -1; })[0] || null; }
  function openDayBefore(b, d) {   // an earlier day with cash that is still open -> close that first (days close in order)
    return D.collections.map(function (x) { return x.branchId === b && x.method === "Cash" && !x.noCash ? cashDayOf(x) : null; }).filter(function (x) { return x && x < d && !closed(b, x); }).sort()[0] || null;
  }
  function drawer(b, d) {
    var cl = closed(b, d); if (cl) return { opening: cl.opening, cin: cl.cashIn, cout: cl.cashOut, expected: cl.expected, counted: cl.counted, diff: cl.diff, cl: cl };
    var io = cashIO(b, d), prev = lastClosedBefore(b, d), opening = prev ? prev.counted : (D.cashFloat[b] || 0);
    return { opening: opening, cin: io.cin, cout: io.cout, expected: opening + io.cin - io.cout, counted: null, diff: null, cl: null, late: io.late, lateFrom: io.from };
  }
  function cash() {
    if (!cashView()) return '<div class="state" data-noaccess>' + icon("lock") + "<h3>You can't see the cash drawer</h3><p>Ask an admin for the \"View cash drawer\" permission.</p></div>";
    var sp = span(), keys = {}, list = [];
    D.collections.forEach(function (x) { var d = cashDayOf(x); if (x.method === "Cash" && !x.noCash && d >= sp[0] && d <= sp[1] && scopeHas("reports.cashView", x.branchId) && (!S.branch || x.branchId === S.branch)) keys[d + "|" + x.branchId] = 1; });
    D.cashDays.forEach(function (c) { if (c.date >= sp[0] && c.date <= sp[1] && scopeHas("reports.cashView", c.branchId) && (!S.branch || c.branchId === S.branch)) keys[c.date + "|" + c.branchId] = 1; });
    list = Object.keys(keys).sort().reverse().map(function (k) { var p = k.split("|"); return { date: p[0], b: p[1] }; });
    if (!list.length) return '<div class="state" data-cash-empty>' + icon("collections") + "<h3>No cash in this period</h3><p>Cash payments and cash refunds show here per branch per day.</p></div>";
    return '<p class="muted">Cash only, for the whole branch (the method, type and staff filters don\'t apply here). Expected = opening + cash in − cash out. A closed day is locked.</p>' +
      '<p class="callout" data-cash-rollover>' + icon("info") + "<span>Cash taken after a day is closed goes to the next open day.</span></p>" +
      '<div class="table-wrap"><table class="table" data-cash><thead><tr><th>Date</th><th>Branch</th><th class="num">Opening</th><th class="num">Cash in</th><th class="num">Cash out</th><th class="num">Expected</th><th class="num">Counted</th><th class="num">Difference</th><th>Day</th></tr></thead><tbody>' +
      list.map(function (g) {
        var x = drawer(g.b, g.date), cl = x.cl, day;
        if (cl) day = '<span class="badge badge-success" data-locked>' + icon("lock", "ico-xs") + "Closed · locked</span>" + '<div class="cell-sub">by ' + esc(App.userLabel(cl.byUserId)) + " · " + esc(App.fmtTime(cl.at)) + "</div>" +
          (cl.reason ? '<div class="cell-sub">Reason: ' + esc(cl.reason) + "</div>" : "") + (cl.note ? '<div class="cell-sub">“' + esc(cl.note) + "”</div>" : "");
        else {
          var before = openDayBefore(g.b, g.date);
          day = '<span class="badge badge-warning">Open</span>' + (canClose(g.b) ? (before ? '<div class="cell-sub">Close ' + esc(fmtDate(before)) + " first</div>" : ' <button class="btn btn-sm" data-close-day="' + g.b + "|" + g.date + '">Close day</button>') : "");
        }
        return '<tr data-cash-row="' + g.b + "|" + g.date + '"' + (cl ? ' class="row-locked"' : "") + "><td>" + esc(fmtDate(g.date)) + "</td><td>" + esc(App.branchName(g.b)) + '</td><td class="num">' + App.fmtMoney(x.opening) +
          '</td><td class="num amt-in">' + App.fmtMoney(x.cin) + (x.late ? '<div class="cell-sub" data-late>incl. ' + App.fmtMoney(x.late) + " taken after " + esc(fmtDate(x.lateFrom)) + " was closed</div>" : "") + '</td><td class="num' + (x.cout ? " amt-out" : "") + '">' + (x.cout ? "− " + App.fmtMoney(x.cout) : App.fmtMoney(0)) + '</td><td class="num"><strong>' + App.fmtMoney(x.expected) + "</strong></td>" +
          '<td class="num">' + (x.counted == null ? '<span class="muted">—</span>' : App.fmtMoney(x.counted)) + '</td><td class="num' + (x.diff ? " amt-out" : "") + '" data-diff>' + (x.diff == null ? '<span class="muted">—</span>' : x.diff ? (x.diff < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(x.diff)) : App.fmtMoney(0)) + "</td><td>" + day + "</td></tr>";
      }).join("") + "</tbody></table></div>";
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

  // ---------- Close day (#146): count the cash; difference needs a reason; the day is then locked ----------
  function closeDay(key) {
    var k = key.split("|"), b = k[0], d = k[1]; if (closed(b, d) || !canClose(b) || openDayBefore(b, d)) return;
    var x = drawer(b, d), m = App.makeModal("closeDayModal");
    m.title.textContent = "Close day · " + App.branchName(b) + " · " + fmtDate(d);
    m.body.innerHTML = '<dl class="kv kv-wide"><dt>Opening cash</dt><dd>' + App.fmtMoney(x.opening) + "</dd><dt>Cash in</dt><dd>" + App.fmtMoney(x.cin) + "</dd><dt>Cash out (refunds)</dt><dd>" + App.fmtMoney(x.cout) +
      "</dd><dt>Expected in the drawer</dt><dd><strong data-expected>" + App.fmtMoney(x.expected) + "</strong></dd></dl>" +
      '<div class="field mt-3"><label for="cdCount">Counted cash <span class="req">*</span></label><input class="input input-num" type="number" min="0" step="1" id="cdCount" placeholder="Count the drawer"><span class="hint" data-cd-diff>Difference: —</span><span class="error" data-cd-err hidden></span></div>' +
      '<div class="field" data-cd-reason-f hidden><label for="cdReason">Reason for the difference <span class="req">*</span></label><input class="input" id="cdReason" placeholder="e.g. change given twice"><span class="error" data-cd-rerr hidden></span></div>' +
      '<div class="field"><label for="cdNote">Note</label><textarea class="input" id="cdNote" rows="2" placeholder="Optional, e.g. handed to bank pickup"></textarea></div>' +
      '<p class="hint">Once closed, the day is locked: it can\'t be edited.</p>';
    var cnt = m.body.querySelector("#cdCount");
    function diff() { var v = cnt.value; if (v === "") return null; return Math.round((Number(v) - x.expected) * 100) / 100; }
    cnt.addEventListener("input", function () {
      var dv = diff(); m.body.querySelector("[data-cd-diff]").textContent = "Difference: " + (dv == null ? "—" : dv === 0 ? "₹0 · matches" : (dv < 0 ? "− " : "+ ") + App.fmtMoney(Math.abs(dv)) + (dv < 0 ? " short" : " over"));
      m.body.querySelector("[data-cd-reason-f]").hidden = !dv;
    });
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Close and lock day</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var dv = diff(), er = m.body.querySelector("[data-cd-err]"), rr = m.body.querySelector("[data-cd-rerr]"), reason = m.body.querySelector("#cdReason").value.trim();
      er.hidden = rr.hidden = true;
      if (dv == null || Number(cnt.value) < 0) { er.textContent = "Enter the counted cash."; er.hidden = false; return; }
      if (dv && !reason) { rr.textContent = "A reason is needed when the count doesn't match."; rr.hidden = false; return; }
      var note = m.body.querySelector("#cdNote").value.trim();
      D.cashDays.push({ branchId: b, date: d, byUserId: me().id, at: new Date().toISOString(), note: note || null, reason: dv ? reason : null,
        opening: x.opening, cashIn: x.cin, cashOut: x.cout, expected: x.expected, counted: Number(cnt.value), diff: dv });
      App.close(m.el); App.toast("Day closed and locked · " + App.branchName(b) + " · " + fmtDate(d), "success"); render();
    };
    App.openModal("closeDayModal");
  }

  // ---------- Events ----------
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-range]"))) { S.range = t.dataset.range; if (S.range === "custom" && !S.from) { S.from = plus(-6); S.to = App.todayIso(); } render(); return; }
    if ((t = e.target.closest("[data-ctab]"))) { S.tab = t.dataset.ctab; render(); return; }
    if (e.target.closest("[data-clear]")) { S.branch = S.method = S.by = S.type = S.q = ""; render(); return; }
    if ((t = e.target.closest("[data-open]"))) { e.preventDefault(); App.openProfile(t.dataset.open); return; }
    if ((t = e.target.closest("[data-close-day]"))) { closeDay(t.dataset.closeDay); return; }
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
  document.addEventListener("DOMContentLoaded", function () {
    var b = $("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) { var s = e.target.closest("[data-state]"); if (!s) return; S.state = s.dataset.state; render(); if (S.state === "loading") setTimeout(function () { S.state = "normal"; render(); }, 700); });
    var q = new URLSearchParams(location.search); if (q.get("range")) S.range = q.get("range"); if (S.range === "custom") { S.from = plus(-6); S.to = App.todayIso(); } if (q.get("tab")) S.tab = q.get("tab");
    render();
  });
})();
