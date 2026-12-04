/* Clients list (decision #91). Same list-first pattern as Leads. Reads only window.DUMMY.
   Cards count role + top-bar branch only. "Needs attention" = any pending item, same helpers as Today. */
(function () {
  var D = window.DUMMY, esc = App.esc;
  var $ = function (id) { return document.getElementById(id); };
  // #151: cards are membership only and ARE the status filter (click = filter, click again = clear).
  var CARDS = [["attention", "Needs attention", "pending items"], ["active", "Active", "membership > 15 days left"], ["renewal", "Renewal due", "membership ≤ 15 days"],
    ["expired", "Expired", "membership ended"], ["ex", "Ex-client", "membership ended long ago"]];
  // #151: one Pending filter: Key fob · Payment due · Pending issue (free item not yet given) · FF ID.
  var PENDING_TYPES = [["goFob", "Key fob pending"], ["pay", "Payment due"], ["issue", "Pending issue"], ["addFf", "FF ID pending"]];
  var S = { card: "", search: "", rep: "", owner: "", branch: App.state.branchId, pending: "", from: "", to: "", pt: false, bal: false, ptw: "", mode: "loading" };
  if (/[?&]view=attention\b/.test(location.search)) S.card = "attention";
  if (/[?&]view=renewal\b/.test(location.search)) S.card = "renewal";   // Today "Renewals due" View all (#129)
  var lastList = [];

  // ---------- data helpers ----------
  function noLeadsRole() { return App.can("clients.view") === "None"; }   // grid row clients.view (#96)
  // Status by the LAST package end (membership or PT, #103 Q25): Active > 15 days, Renewal due <= 15, Expired for N days
  // (Settings "Ex-client after"), then Ex-client (own card, out of renewals). (Paid trials are leads, #92: never on this list.)
  // #151: membership only (PT has its own page, PT clients).
  function status(p) {
    var m = p.membership, left = App.daysFromToday(m.end), n = App.setting("exClientAfterDays");
    if (left < 0 && -left >= n) return { key: "ex", text: "Ex-client", badge: "", left: left };
    if (left < 0) return { key: "expired", text: "Expired", badge: "badge-danger", left: left };
    if (left <= 15) return { key: "renewal", text: "Renewal due", badge: "badge-warning", left: left };
    return { key: "active", text: "Active", badge: "badge-success", left: left };
  }
  function statusOld(p) {
    var ms = App.clientStatus(p);
    if (ms.key === "ex") return { key: "ex", text: "Ex-client", badge: "", left: ms.left };
    if (ms.cls === "red") return { key: "expired", text: "Expired", badge: "badge-danger", left: ms.left };
    // Renewal due = ANY package <= 15 days OR already expired while the client is still Active (c7); Expired / Ex-client stay client level.
    var rd = App.packagesNeedingRenewal(p);
    if (rd.length) return { key: "renewal", text: rd.map(function (x) { return x.label; }).join(" · "), badge: "badge-warning", left: Math.min.apply(null, rd.map(function (x) { return x.st.left; })), due: rd };
    return { key: "active", text: "Active", badge: "badge-success", left: ms.left };
  }
  function balances(p) {
    return [["membership", p.membership], ["pt", p.pt]].filter(function (x) { return x[1] && App.payBalance(x[1].payment); })
      .map(function (x) { return { what: x[0], amount: App.payBalance(x[1].payment), due: x[1].payment.dueDate }; });
  }
  function scope() { return S.mode === "empty" ? [] : App.visibleClients(S.branch).filter(function (p) { return p.membership; }); }
  function base() {
    var q = S.search.trim().toLowerCase();
    return scope().filter(function (p) {
      if (q) {
        var hit = [p.name, p.email, p.clientNo, p.ffId, p.keyFob].some(function (v) { return (v || "").toLowerCase().indexOf(q) > -1; });
        if (!hit) hit = App.phoneMatches(p, q);   // mobile rule #11, E.164 (#119)
        if (!hit) return false;
      }
      if (S.rep && p.membership.salesRepUserId !== S.rep) return false;
      if (S.owner && p.ownerUserId !== S.owner) return false;
      if (S.ptw && App.Assess.work(p) !== S.ptw) return false;   // MXM PT work card (#130)
      if (S.bal && !balances(p).length) return false;
      if (S.pending && !App.profilePending(p).some(function (i) { return i.k === S.pending; })) return false;
      if (S.from && new Date(p.joinedAt) < new Date(S.from + "T00:00")) return false;
      if (S.to && new Date(p.joinedAt) > new Date(S.to + "T23:59:59")) return false;
      return true;
    });
  }
  function inCard(p, k) {
    if (k === "attention") return App.clientNeedsAttention(p);
    return status(p).key === k;
  }
  function applyCard(list) {
    return list.filter(function (p) { return S.card ? inCard(p, S.card) : ["expired", "ex"].indexOf(status(p).key) < 0; });   // default: Active + Renewal due
  }
  // Sort: needs attention first, then fewest days left.
  function sortList(list) {
    return list.sort(function (a, b) {
      return (App.clientNeedsAttention(b) ? 1 : 0) - (App.clientNeedsAttention(a) ? 1 : 0) || status(a).left - status(b).left;
    });
  }

  // ---------- filters ----------
  function opts(sel, first, items, firstVal) {
    var v = sel.value;
    sel.innerHTML = '<option value="' + (firstVal || "") + '">' + first + "</option>" + items.map(function (i) { return '<option value="' + esc(i[0]) + '">' + esc(i[1]) + "</option>"; }).join("");
    sel.value = v;
  }
  function fillFilters() {
    var reps = D.users.filter(function (u) { return D.people.some(function (p) { return p.membership && p.membership.salesRepUserId === u.id; }); }).map(function (u) { return [u.id, u.name]; });
    opts($("mRep"), "All sales reps", reps);
    // Owner (More filters): same rule as Leads, users who own at least one person on this list.
    opts($("fOwner"), "Owner: anyone", D.users.filter(function (u) { return D.people.some(function (p) { return p.membership && p.ownerUserId === u.id; }); }).map(function (u) { return [u.id, u.name]; }));
    opts($("fPending"), "Pending: any", PENDING_TYPES);
    syncControls();
  }
  function syncControls() {
    $("fSearch").value = S.search; $("mRep").value = S.rep; $("fOwner").value = S.owner;
    $("fPending").value = S.pending; $("fFrom").value = S.from; $("fTo").value = S.to;
    [$("fFrom"), $("fTo")].forEach(function (i) { if (i._syncDate) i._syncDate(); });
    App.syncAllSelects(document.querySelector(".main"));
  }
  function renderPipeline(list) {
    function card(c) {
      var n = list.filter(function (p) { return inCard(p, c[0]); }).length, sel = S.card === c[0] || (c[0] === "attention" && S.card === "attention");
      return '<button class="pipe-card' + (c[0] === "attention" ? " attention" : "") + (sel ? " selected" : "") + '" data-card="' + c[0] + '" aria-pressed="' + sel + '">' +
        '<span class="count">' + n + '</span><span class="label">' + c[1] + ' <span class="cell-sub">· ' + c[2] + "</span></span>" + (sel ? '<span class="pipe-on" data-card-on>' + App.icon("check", "ico-xs") + "Filter on · click to clear</span>" : "") + "</button>";
    }
    $("attnRow").innerHTML = card(CARDS[0]) + '<div class="reason-chips" id="reasonChips"></div>';
    $("pipeline").innerHTML = CARDS.slice(1).map(card).join("");
    // #151: "Needs attention" reasons as quick filters, so one reason does not hide the others.
    var att = list.filter(function (p) { return App.clientNeedsAttention(p); });
    var rc = $("reasonChips");
    rc.innerHTML = '<span class="muted">Needs attention because:</span>' + PENDING_TYPES.map(function (x) {
      var n = att.filter(function (p) { return App.profilePending(p).some(function (i) { return i.k === x[0]; }); }).length, on = S.pending === x[0];
      return '<button class="chip' + (on ? " selected" : "") + '" data-reason="' + x[0] + '" aria-pressed="' + on + '">' + esc(x[1]) + ' <span class="chip-n">' + n + "</span></button>"; }).join("");
  }
  // MXM PT work cards (#130): Never assessed, Trial running, Quote sent, Re-assess due, PT active. pt.quote users only.
  function renderPtWork(list) {
    var box = $("ptWork"), on = App.can("pt.quote") !== "None";
    box.hidden = !on; if (!on) { box.innerHTML = ""; return; }
    // #143: the label is its own line ABOVE the cards. It used to be a grid child of .pipeline, so it took a card slot.
    box.innerHTML = '<div class="pt-work-label" data-ptw-label>PT work</div><div class="pipeline pt-work-cards">' + App.Assess.CARDS.map(function (c) {
      var n = list.filter(function (p) { return App.Assess.work(p) === c[0]; }).length, sel = S.ptw === c[0];
      return '<button class="pipe-card' + (sel ? " selected" : "") + '" data-ptw="' + c[0] + '" aria-pressed="' + sel + '"><span class="count">' + n + '</span><span class="label">' + c[1] + ' <span class="cell-sub">· ' + c[2] + "</span></span></button>";
    }).join("") + "</div>";
  }
  var shown = 0, total = 0;
  function renderActiveFilters() {
    var t = [];
    if (S.card) t.push(["card", CARDS.filter(function (c) { return c[0] === S.card; })[0][1]]);
    if (S.search) t.push(["search", 'Search: "' + S.search + '"']);
    if (S.rep) t.push(["rep", "Sales rep: " + App.userName(S.rep)]);
    if (S.owner) t.push(["owner", "Owner: " + App.userName(S.owner)]);
    if (S.pending) t.push(["pending", "Pending: " + PENDING_TYPES.filter(function (x) { return x[0] === S.pending; })[0][1]]);
    if (S.from) t.push(["from", "Joined from " + App.fmtIsoDate(S.from)]);
    if (S.to) t.push(["to", "Joined to " + App.fmtIsoDate(S.to)]);
    if (S.bal) t.push(["bal", "Balance due"]);
    // #151: one line "Showing X of Y clients · filters: …" + Clear all.
    $("activeFilters").innerHTML = '<span data-showing>Showing <strong>' + shown + "</strong> of " + total + " clients</span>" + (t.length ? '<span class="muted"> · filters:</span>' + t.map(function (x) {
      return '<button class="filter-tag" data-clear="' + x[0] + '" aria-label="Remove filter ' + esc(x[1]) + '">' + esc(x[1]) + App.icon("x", "ico-sm") + "</button>";
    }).join("") + '<button class="link-btn" id="btnClear">Clear all</button>' : '<span class="muted"> · Active + Renewal due (default). Click a card for others.</span>');
  }

  // ---------- rows ----------
  function endsCell(p) {
    var st = status(p), left = st.left, end = p.membership.end;
    // #143: plain text here; the status badge shows only in the Membership column.
    return '<div class="when">' + esc(App.fmtDate(end)) + "</div>" + (st.key === "ex" ? '<div class="cell-sub" data-left>Ended ' + (-left) + " days ago</div>" :
      ('<div class="cell-sub" data-left>' + (left < 0 ? "Ended " + (-left === 1 ? "1 day" : -left + " days") + " ago" : left === 0 ? "Ends today" : left + (left === 1 ? " day" : " days") + " left") + "</div>")) +
      (p.pt && p.pt.end && p.membership && p.membership.end && p.pt.end !== p.membership.end ? '<div class="cell-sub">Membership ' + esc(App.fmtDate(p.membership.end)) + " · PT " + esc(App.fmtDate(p.pt.end)) + "</div>" : "");
  }
  function ptCell(p) {
    if (!p.pt) return '<span class="muted">—</span>';
    var t = p.pt, un = App.ptUnlockedOf(p);
    if (App.ptOnHold(p)) return esc(t.package) + '<div><span class="badge badge-warning" data-pt-hold>' + esc(App.ptHoldText(p)) + "</span></div>";
    return esc(t.package) + '<div class="cell-sub">' + un + " of " + t.sessions + " unlocked · " + App.ptUsable(p) + " usable now</div>";
  }
  function balCell(p) {
    var b = balances(p); if (!b.length) return '<span class="muted">—</span>';
    return b.map(function (x) {
      return '<div class="bal-line"><strong>' + App.fmtMoney(x.amount) + "</strong>" + (x.due ? ' <span class="cell-sub">by ' + esc(App.fmtIsoDate(x.due)) + "</span>" : "") +
        (x.what === "pt" ? ' <span class="cell-sub">· PT</span>' : "") + "</div>";
    }).join("");
  }
  function pendCell(p) {
    var items = App.profilePending(p); if (!items.length) return '<span class="muted">—</span>';
    // #140 N: all chips, one under another (no +N).
    return '<div class="pend-stack" data-pending>' + items.map(function (i) {
      var label = i.k === "pay" ? "Payment due" + (i.itemId === "pt" ? " · PT" : "") : i.t;
      return '<span class="badge badge-warning">' + esc(label) + "</span>";
    }).join("") + "</div>";
  }
  function row(p) {
    var st = status(p), b = balances(p);
    return '<tr data-id="' + p.id + '">' +
      '<td class="sticky-1"><div class="stack"><span class="cell-title">' + esc(p.name) + "</span>" + (p.pt ? '<span class="badge badge-info" data-pt-tag title="Has PT · details on PT clients">PT</span>' : "") + (p.synced ? '<span class="badge badge-info" title="Synced from Meta">Meta</span>' : "") + "</div>" +
        '<div class="cell-sub">' + esc(p.cc + " " + p.mobile) + " · " + esc(p.clientNo) + "</div></td>" +
      '<td class="sticky-2 col-next">' + endsCell(p) + "</td>" +
      "<td>" + esc(p.membership.package) + '<div><span class="badge ' + st.badge + '">' + esc(st.text) + "</span></div></td>" +
      "<td>" + balCell(p) + "</td><td>" + pendCell(p) + "</td>" +
      "<td>" + esc(App.userName(p.membership.salesRepUserId)) + "</td>" +
      '<td class="col-branch">' + esc(App.branchName(p.branchId)) + "</td>" +
      // #140 N: Call + WhatsApp icons on one row, the main button under them.
      '<td><div class="row-actions row-actions-2">' +
        '<div class="ra-icons"><button class="btn btn-sm icon-btn" data-act="call" data-id="' + p.id + '" title="Call" aria-label="Call ' + esc(p.name) + '">' + App.icon("phone") + "</button>" +
        '<button class="btn btn-sm icon-btn" data-act="wa" data-id="' + p.id + '" title="WhatsApp" aria-label="WhatsApp ' + esc(p.name) + '">' + App.icon("message") + "</button></div>" +
        (b.length ? '<button class="btn btn-sm btn-primary" data-act="pay" data-id="' + p.id + '" data-what="' + b[0].what + '">Collect payment</button>'
          : (st.key === "renewal" || st.key === "expired") && App.Renew.can(p) ? '<button class="btn btn-sm btn-primary" data-act="renew" data-id="' + p.id + '">' + App.icon("refresh") + "Renew</button>"   // #129
          : '<button class="btn btn-sm" data-act="follow" data-id="' + p.id + '">' + App.icon("plus") + "Follow-up</button>") +
      "</div></td></tr>";
  }

  function render() {
    $("errorBanner").hidden = S.mode !== "error";
    $("clientTable").classList.toggle("hide-branch", S.branch !== "all");
    var box = $("stateBox"), tbody = $("rows"); box.innerHTML = "";
    if (S.mode === "loading") {
      tbody.innerHTML = [1, 2, 3, 4, 5].map(function () { return '<tr class="loading-row"><td colspan="8"><div class="skeleton"></div></td></tr>'; }).join("");
      $("pipeline").innerHTML = ""; $("ptWork").hidden = true; $("clientCount").textContent = "Loading…"; return;
    }
    if (S.mode === "error") { tbody.innerHTML = ""; $("pipeline").innerHTML = ""; $("clientCount").textContent = ""; return; }
    if (noLeadsRole()) {
      tbody.innerHTML = ""; $("pipeline").innerHTML = ""; $("clientCount").textContent = ""; $("activeFilters").innerHTML = "";
      box.innerHTML = '<div class="state"><h3>Clients aren\'t part of your role</h3><p class="muted">Viewing as ' + esc(App.state.role) +
        '. Access comes from Settings → Roles &amp; permissions (row "View clients").</p></div>';
      return;
    }
    var sc = scope(), list = sortList(applyCard(base()));
    shown = list.length; total = sc.length;
    renderPipeline(sc); renderPtWork(sc); renderActiveFilters();
    $("clientCount").textContent = list.length + (list.length === 1 ? " client" : " clients") + " · needs attention first, then fewest days left";
    lastList = list.map(function (p) { return p.id; });
    tbody.innerHTML = list.map(row).join("");
    if (list.length) return;
    box.innerHTML = !sc.length
      ? '<div class="state"><h3>No clients yet</h3><p>Clients appear here when a lead is converted and the first payment is saved.</p></div>'
      : '<div class="state"><h3>No clients match these filters</h3><p>Try fewer filters or a different search.</p><button class="btn" id="btnClear2">Clear filters</button></div>';
  }
  function load() { S.mode = "loading"; render(); setTimeout(function () { if (S.mode === "loading") { S.mode = "normal"; render(); } }, 400); }
  function openProfile(id) { App.openProfile(id, { list: lastList.indexOf(id) > -1 ? lastList : [id], tab: "membership" }); }

  // ---------- events ----------
  $("rows").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (b) {
      var p = App.byId(D.people, b.dataset.id);
      if (b.dataset.act === "call") App.toast("Calling " + p.name + " · " + p.cc + " " + p.mobile, "");
      if (b.dataset.act === "wa") App.toast("Opening WhatsApp for " + p.name, "");
      if (b.dataset.act === "follow") App.Followup.openAdd(p.id);
      if (b.dataset.act === "pay") App.collectPayment(p.id, b.dataset.what);
      if (b.dataset.act === "renew") App.Renew.open(p.id);
      return;
    }
    var tr = e.target.closest("tr[data-id]"); if (tr) openProfile(tr.dataset.id);
  });
  $("ptWork").addEventListener("click", function (e) {
    var c = e.target.closest("[data-ptw]"); if (!c) return;
    S.ptw = S.ptw === c.dataset.ptw ? "" : c.dataset.ptw; if (S.ptw) S.card = ""; syncControls(); render();
  });
  $("pipeline").addEventListener("click", function (e) {
    var c = e.target.closest("[data-card]"); if (!c) return;
    S.card = S.card === c.dataset.card ? "" : c.dataset.card; syncControls(); render();
  });
  $("activeFilters").addEventListener("click", function (e) {
    var t = e.target.closest("[data-clear]"); if (!t) return;
    var k = t.dataset.clear; S[k] = k === "bal" ? false : ""; syncControls(); render();
  });
  function bind(id, key, ev) {
    $(id).addEventListener(ev || "change", function () { S[key] = this.type === "checkbox" ? this.checked : this.value; syncControls(); render(); });
  }
  bind("fSearch", "search", "input"); bind("mRep", "rep");
  bind("fOwner", "owner"); bind("fPending", "pending"); bind("fFrom", "from"); bind("fTo", "to");
  $("btnMore").addEventListener("click", function () { $("moreFilters").classList.toggle("open"); });
  function clearAll() { S.card = ""; S.search = ""; S.rep = ""; S.owner = ""; S.pending = ""; S.from = ""; S.to = ""; S.pt = false; S.bal = false; S.ptw = ""; syncControls(); render(); }
  $("btnRetry").addEventListener("click", load);
  document.addEventListener("click", function (e) {
    if (e.target.closest("#btnClear2") || e.target.closest("#btnClear")) clearAll();
    var r = e.target.closest("[data-reason]"); if (r) { S.pending = S.pending === r.dataset.reason ? "" : r.dataset.reason; if (S.pending) S.card = "attention"; syncControls(); render(); }
  });
  document.addEventListener("mock:context", function (e) { S.branch = e.detail.branchId; syncControls(); render(); });
  document.addEventListener("mock:data", function () { if (S.mode === "normal") render(); });
  App.openLead = openProfile;   // command palette + #client-… links

  if (App.isDebug()) {
    $("debugBar").hidden = false;
    $("debugBar").addEventListener("click", function (e) { var b = e.target.closest("[data-state]"); if (b) { S.mode = b.dataset.state; render(); } });
  }
  document.addEventListener("DOMContentLoaded", function () {
    fillFilters();
    ["mRep", "fOwner", "fPending"].forEach(function (id) { App.enhanceSelect($(id)); });
    load();
  });
})();
