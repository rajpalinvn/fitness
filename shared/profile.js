/* Profile drawer — one profile per person (Lead or Client).
     App.openProfile(personId, { list: [ids], state: "loading" | "error" })
   Left: identity, badges, quick actions, NEXT STEP, owner/source, Convert / Re-open.
   Right: tabs Timeline · Tasks · Details · Docs (+ Membership for clients).
   Load after followup.js. */
(function () {
  var D = window.DUMMY, L = D.lists, esc = App.esc, icon = App.icon;
  var S = { id: null, list: [], tab: "timeline", filter: "all", role: "", mode: "note", editing: false, state: "normal" };
  App.profileId = function () { return S.id; };   // #161: Release 2 actions (release2.js) act on the open profile
  var drawer, form = null;

  function P() { return App.byId(D.people, S.id); }
  function isClient(p) { return p.kind === "Client"; }
  function isLost(p) { return p.stage === "Lost"; }

  // ---------- skeleton ----------
  function build() {
    drawer = document.createElement("aside");
    drawer.className = "drawer profile-drawer"; drawer.id = "profileDrawer";
    drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-modal", "true"); drawer.setAttribute("aria-labelledby", "pdTitle");
    drawer.innerHTML =
      // #172 C7: one header for the profile and every work mode: "← Back to <page>" · avatar · name · status chip › title
      '<div class="drawer-head pd-head">' +
        // #172 add-on 2 A: ONE header: "← Back to …" · icon + bold title + "1 of 14" · person (avatar, name, status) · ‹ › (no ✕; Esc = Back)
        '<div class="pd-crumb pd-head-title"><button class="btn btn-sm dm-back" data-close data-pd-back>' + icon("chevron-left", "ico-sm") + '<span data-pd-back-label>Back</span></button>' +
          '<span class="dm-sep" aria-hidden="true"></span><span class="hd-ico" aria-hidden="true">' + icon("user") + '</span><span class="pd-kind dm-title" id="pdTitle"></span><span class="muted pd-pos hd-pos"></span>' +
          '<span class="dm-sep" aria-hidden="true"></span><span class="avatar avatar-sm dm-av" aria-hidden="true" data-pd-av></span><span class="dm-name" data-pd-name></span><span data-pd-chip></span></div>' +
        '<div class="pd-head-actions hd-nav">' +
          '<button class="hd-navbtn" data-pd="prev" aria-label="Previous" data-tip="Previous" data-tip-keys="K">' + icon("chevron-left") + "</button>" +
          '<button class="hd-navbtn" data-pd="next" aria-label="Next" data-tip="Next" data-tip-keys="J">' + icon("chevron-right") + "</button>" +
        "</div></div>" +
      '<div class="pd-body"></div>';
    document.body.appendChild(drawer);
    drawer.addEventListener("click", onClick);
    drawer.addEventListener("change", onChange);
    drawer.onCloseHook = function () { setHash(null); };
    drawer.beforeClose = function () { if (MODE) { MODE.exit(); return false; } };
  }

  // ---------- Drawer work modes (decision #64) ----------
  // The profile drawer itself switches to a wide mode: header "<Name> › <title>", "Back" returns to the profile.
  // Used by Convert to Client; Renewal, Upgrade and Transfer will open the same way.
  //   var m = App.DrawerMode.open(personId, { key: "convert", title: "Convert to client", onExit: fn })
  //   -> { el, title, body, foot, exit() }
  var MODE = null;
  App.DrawerMode = {
    open: function (personId, opts) {
      opts = opts || {};
      // #170 Back rule: Back returns to where the user came from, and a drawer never changes the page underneath.
      // Opened from a page (a list row, Today, a card) -> Back / Esc closes the drawer and the user is on the same page.
      // Opened from inside the profile -> Back returns to the profile.
      var fromPage = !drawer || !drawer.classList.contains("open") || S.id !== personId;
      var keepBack = MODE && MODE.origin === "page" ? MODE.backLabel : null;
      if (MODE && !fromPage) fromPage = MODE.origin === "page";   // a mode opened from another mode keeps the first origin
      // #171 Q49: the back button says where it goes: "Back to Assessments" (the page name) or "Back to profile".
      var backLabel = keepBack || (fromPage ? "Back to " + App.pageLabel() : "Back to profile");
      if (!drawer || !drawer.classList.contains("open") || S.id !== personId) App.openProfile(personId, { state: "normal", noHash: true });
      if (MODE) MODE.exit(true);
      var p = P(), root = document.createElement("div");
      root.className = "dmode"; root.id = opts.id || "sellMode"; root.dataset.dmode = opts.key || "work"; root.dataset.origin = fromPage ? "page" : "profile";
      // #171 header: "← Back to …" · small avatar · client name › task title, on one line
      root.innerHTML = '<div class="drawer-head dm-head">' +
          '<div class="dm-crumb"><button class="btn btn-sm dm-back" data-dm-back>' + icon("chevron-left", "ico-sm") + '<span data-dm-back-label>' + esc(backLabel) + "</span></button>" +
          '<span class="dm-sep" aria-hidden="true"></span><span class="hd-ico" aria-hidden="true">' + icon(opts.icon || { assessment: "assessments", convert: "card", pttrial: "calendar", trial: "calendar", upgrade: "refresh" }[opts.key] || "tasks") + '</span><h2 class="dm-title" id="dmTitle" data-dm-title>' + esc(opts.title || "") + "</h2>" +
          '<span class="dm-sep" aria-hidden="true"></span><span class="avatar avatar-sm dm-av" aria-hidden="true">' + esc(App.initials(p.name)) + '</span><span class="dm-name">' + esc(p.name) + "</span>" + App.statusChip(p) + "</div></div>" +
        '<div class="dm-body" data-dm-body></div><div class="drawer-foot" data-dm-foot></div>';
      drawer.appendChild(root);
      drawer.classList.add("mode-wide", "in-mode");
      drawer.setAttribute("aria-labelledby", "dmTitle");
      var api = {
        el: root, title: root.querySelector("[data-dm-title]"), body: root.querySelector("[data-dm-body]"), foot: root.querySelector("[data-dm-foot]"),
        origin: fromPage ? "page" : "profile",
        backLabel: backLabel,
        // #171 rule d: end screen = the shared success card + 1-2 next-step buttons. next = [{ label, act, primary }]; the back button is always there.
        success: function (o) {
          api.body.innerHTML = App.successCard(o);
          var nx = o.next || [];
          api.foot.innerHTML = '<span></span><span class="stack">' + '<button class="btn' + (nx.length ? "" : " btn-primary") + '" data-ok-back ' + (o.backAttr || "") + '>' + esc(api.backLabel) + "</button>" +
            nx.map(function (b, i) { return '<button class="btn' + (b.primary !== false ? " btn-primary" : "") + '" data-ok-next="' + i + '">' + esc(b.label) + "</button>"; }).join("") + "</span>";
          api.foot.querySelector("[data-ok-back]").onclick = function () { (o.onBack || api.exit)(); };
          Array.prototype.forEach.call(api.foot.querySelectorAll("[data-ok-next]"), function (b) { b.onclick = function () { nx[+b.dataset.okNext].act(); }; });
          api.el.classList.add("dm-done");
        },
        exit: function (silent) {
          if (MODE !== api) return;
          MODE = null; root.remove(); drawer.classList.remove("mode-wide", "in-mode");
          drawer.setAttribute("aria-labelledby", "pdTitle");
          if (!silent && opts.onExit) opts.onExit();
          if (!silent && api.origin === "page") { App.close(drawer); return; }   // back to the page it came from
          render();
        }
      };
      root.querySelector("[data-dm-back]").onclick = function () { api.exit(); };
      MODE = api;
      var f = root.querySelector("[data-dm-back]"); setTimeout(function () { f.focus(); }, 30);
      return api;
    },
    active: function () { return MODE ? MODE.el.dataset.dmode : null; }
  };
  // #171 Q49: name of the page under the drawer ("Assessments", "Clients", "Today" …) for "Back to …".
  App.pageLabel = function () {
    var a = document.querySelector(".sidebar .nav-item.active"), t = document.querySelector(".tb-title");
    var n = (a && (a.getAttribute("data-tip") || a.textContent)) || (t && t.textContent) || "the list";
    return n.replace(/\s*\d+\s*$/, "").trim() || "the list";
  };
  // #171 rule A2 / d: shared success card. o = { title, facts: [[label, value]], lines: [text], html, attr }
  //   large tick in theme colour, bold headline with the key result, key values bold, then the next-step buttons (footer).
  App.successCard = function (o) {
    return '<section class="ok-card" data-success-card' + (o.attr ? " " + o.attr : "") + '><span class="ok-tick" aria-hidden="true">' + icon("check") + "</span>" +
      '<h3 class="ok-title" data-ok-title>' + esc(o.title) + "</h3>" +
      ((o.facts || []).length ? '<dl class="ok-facts">' + o.facts.filter(function (f) { return f && f[1] != null && f[1] !== ""; }).map(function (f) { return "<div><dt>" + esc(f[0]) + "</dt><dd>" + (f[2] ? f[1] : esc(f[1])) + "</dd></div>"; }).join("") + "</dl>" : "") +
      (o.lines || []).map(function (l) { return '<p class="ok-line">' + esc(l) + "</p>"; }).join("") + (o.html || "") + "</section>";
  };
  // #171 rule A1: work layout = main column (max --form-max) in section cards + a context panel on the right
  // (under the form below --bp-tablet). main / panel = HTML; main is wrapped in a card unless it brings its own.
  App.workLayout = function (main, panel, opts) {
    opts = opts || {};
    return '<div class="wm-grid' + (panel ? "" : " wm-solo") + '"><div class="wm-main">' + (opts.cards ? main : '<section class="wm-card">' + main + "</section>") + "</div>" +
      (panel ? '<aside class="wm-panel" aria-label="About this client" data-wm-panel>' + panel + "</aside>" : "") + "</div>";
  };
  // #171: client card for the context panel: photo, name, plan, status, PT / non-PT + extra rows [[label, value, html?]]
  App.clientCard = function (p, rows) {
    var ms = p.membership, st = App.clientStatus ? App.clientStatus(p) : null, pt = App.hasRunningPt && App.hasRunningPt(p);
    return '<section class="wm-card wm-client" data-client-card><div class="wm-client-head"><span class="avatar avatar-lg">' + esc(App.initials(p.name)) + "</span><div><strong>" + esc(p.name) + '</strong><span class="cell-sub">' +
      esc(p.clientNo || p.kind) + " · " + esc(App.branchName(p.branchId)) + "</span></div></div>" +
      '<dl class="wm-kv"><dt>Plan</dt><dd>' + esc(ms ? ms.package : "Not set yet") + "</dd>" +
      (st ? '<dt>Status</dt><dd><span class="badge ' + st.badge + '">' + esc(st.text) + "</span></dd>" : "") +
      "<dt>PT</dt><dd>" + (pt ? '<span class="badge badge-info">PT client</span>' : '<span class="badge">No PT</span>') + "</dd>" +
      // #172 add-on 2 B: 4 lines show; the rest sits behind "Show more"; long items get "View all" (opens the profile on its tab)
      (function () {
        var rr = (rows || []).filter(function (r) { return r; }), cut = Math.max(0, 1), vis = rr.slice(0, cut), more = rr.slice(cut);
        function kvr(r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + (r[2] ? r[1] : esc(r[1])) + "</dd>"; }
        return vis.map(kvr).join("") + "</dl>" + (more.length ? '<details class="wm-more" data-wm-more><summary>Show more (' + more.length + ')</summary><dl class="wm-kv">' + more.map(kvr).join("") + "</dl></details>" : "");
      })() +
      '<button type="button" class="link-btn wm-viewall" data-wm-viewall="' + p.id + '">View all in the profile</button></section>';
  };
  document.addEventListener("click", function (e) {   // "View all" -> the profile (Tasks tab: assessments, onboarding, health notes)
    var b = e.target.closest && e.target.closest("[data-wm-viewall]"); if (!b) return;
    if (MODE) MODE.exit(true);
    App.openProfile(b.dataset.wmViewall, { state: "normal", tab: "tasks" });
  });

  // ---------- open ----------
  App.openProfile = function (id, opts) {
    if (id !== S.id) S.txnF = "all";   // #164: Transactions filter resets for another person
    opts = opts || {};
    if (!drawer) build();
    if (opts.list) S.list = opts.list;
    if (S.list.indexOf(id) < 0) S.list = [id];
    if (S.id !== id) { S.pkg = "all"; S.tab = "timeline"; S.filter = "all"; S.role = ""; S.mode = "note"; S.editing = false; }
    S.id = id; S.state = opts.state || "loading";
    if (opts.tab) S.tab = opts.tab;
    if (opts.tab || S.id !== id) S.asView = opts.asOpen ? { id: opts.asOpen, mode: "form" } : null;   // #178: form open in the Assessment tab
    if (opts.pkg) S.pkg = opts.pkg;
    render();
    if (!drawer.classList.contains("open")) App.openDrawer("profileDrawer");
    if (!opts.noHash) setHash(P());   // #170: a work mode opened from a page leaves the page URL alone
    if (S.state === "loading") setTimeout(function () { if (S.state === "loading") { S.state = "normal"; render(); } }, 300);
  };
  App.closeProfile = function () { if (drawer) App.close(drawer); };

  // ---------- Linkable profiles: #lead-aarav / #client-vivaan (decision #33) ----------
  function slug(p) {
    var first = p.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    var clash = D.people.filter(function (o) { return o.name.split(" ")[0].toLowerCase() === p.name.split(" ")[0].toLowerCase(); }).length > 1;
    return (p.kind === "Client" ? "client-" : "lead-") + first + (clash ? "-" + p.id : "");
  }
  App.profileSlug = slug;
  function fromHash() {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")).toLowerCase(); if (!h) return null;
    // match even if the person changed type since the link was made (lead-x -> client-x)
    var bare = h.replace(/^(lead|client)-/, "");
    return D.people.filter(function (p) { return slug(p) === h || slug(p).replace(/^(lead|client)-/, "") === bare; })[0] || null;
  }
  function setHash(p) {
    try { history.replaceState(null, "", p ? "#" + slug(p) : location.pathname + location.search); } catch (e) {}
  }
  function openFromHash() {
    var p = fromHash();
    if (p) { if (App.openLead) App.openLead(p.id); else App.openProfile(p.id); }
    else if (drawer && drawer.classList.contains("open") && !location.hash) App.close(drawer);
  }
  window.addEventListener("hashchange", openFromHash);
  document.addEventListener("DOMContentLoaded", function () { setTimeout(openFromHash, 0); });

  function render() {
    if (MODE) return;   // a work mode owns the drawer; the profile re-renders when it exits
    var p = P(), body = drawer.querySelector(".pd-body");
    var i = S.list.indexOf(S.id);
    drawer.querySelector("#pdTitle").textContent = p ? (isClient(p) ? "Client profile" : "Lead profile") : "Profile";
    drawer.querySelector("[data-pd-back-label]").textContent = "Back to " + App.pageLabel();   // #171 Q49 / #172: says where it goes
    drawer.querySelector("[data-pd-av]").textContent = p ? App.initials(p.name) : "";
    drawer.querySelector("[data-pd-name]").textContent = p ? p.name : "";
    drawer.querySelector("[data-pd-chip]").innerHTML = p && S.state !== "loading" && S.state !== "error" ? App.statusChip(p) : "";
    drawer.querySelector(".pd-pos").textContent = S.list.length > 1 ? (i + 1) + " of " + S.list.length : "";
    var kindWord = p && isClient(p) ? "client" : "lead", nb = drawer.querySelector('[data-pd="next"]'), pb = drawer.querySelector('[data-pd="prev"]');
    pb.dataset.tip = "Previous " + kindWord + " (K)"; nb.dataset.tip = "Next " + kindWord + " (J)"; pb.setAttribute("aria-label", "Previous " + kindWord); nb.setAttribute("aria-label", "Next " + kindWord);
    drawer.querySelector(".hd-nav").hidden = S.list.length < 2;
    drawer.querySelector('[data-pd="prev"]').disabled = i <= 0;
    drawer.querySelector('[data-pd="next"]').disabled = i < 0 || i >= S.list.length - 1;
    if (S.state === "loading") {
      body.innerHTML = '<div class="pd-grid"><div class="pd-left">' + skel(8) + '</div><div class="pd-right"><div class="pd-scroll">' + skel(10) + "</div></div></div>";
      return;
    }
    if (S.state === "error" || !p) {
      body.innerHTML = '<div class="state"><h3>Couldn\'t load this profile</h3><p>Please check your connection and try again.</p>' +
        '<button class="btn btn-primary" data-pd="retry">Retry</button></div>';
      return;
    }
    var ro = App.Cross.readOnly(p) || App.Quote.viewOnly(p);   // other branch (#105) or quote access only (#110)
    // #172 C1/C2: ONE layout for lead, client and view-only (roLeft kept only as the old reference, not used).
    body.innerHTML = '<div class="pd-grid"><div class="pd-left">' + left(p, ro) + '</div><div class="pd-right">' + right(p, ro) + "</div></div>";
    App.fillIcons(body);
    if (S.tab === "assessment" && S.asView && S.asView.mode === "form") mountAssess(p);
    body.querySelectorAll("select").forEach(function (s) { App.enhanceSelect(s); });
    body.querySelectorAll('input[type="date"]').forEach(App.enhanceDate);
  }
  function skel(n) { var h = ""; for (var k = 0; k < n; k++) h += '<div class="skeleton"></div>'; return h; }

  // ---------- Exact-search cards (#133): Leads list + global search. Actions: own follow-up, trial at my branch, Sell here, Ask to own. ----------
  App.crossCards = function (list) {
    return '<div class="callout" data-cross-hits>' + icon("lock") + '<div class="grow"><strong>Found across the company · exact match</strong>' + list.map(function (p) {
      var C2 = App.Cross, lead = p.kind === "Lead", acts = [];
      if (lead) acts.push('<button class="btn btn-sm" data-ro-open="' + p.id + '">Open (read only)</button>');
      if (C2.canFollowUp(p)) acts.push('<button class="btn btn-sm" data-cross-act="fu" data-id="' + p.id + '">' + icon("plus") + "My follow-up</button>");
      if (C2.canTrialHere(p)) acts.push('<button class="btn btn-sm" data-cross-act="trial" data-id="' + p.id + '">Trial at my branch</button>');
      if (C2.canSellHere(p)) acts.push('<button class="btn btn-sm btn-primary" data-cross-act="sell" data-id="' + p.id + '">Sell here</button>');
      if (C2.canAskOwn(p)) acts.push('<button class="btn btn-sm btn-ghost" data-cross-act="own" data-id="' + p.id + '">Ask to own</button>');
      else if (lead && C2.myOwnPending(p)) acts.push('<span class="badge badge-warning" data-own-pending>Asked · waiting for approval</span>');
      return '<div class="cross-card mt-2" data-ro-row="' + p.id + '"><div><strong>' + esc(p.name) + '</strong> <span class="badge badge-warning" data-cross-label>' + esc(C2.label(p)) + "</span> " +
        '<span class="badge">' + (lead ? "Lead · " + esc(p.stage) : "Client · " + esc(App.empty(p.clientNo))) + "</span>" +
        '<div class="cell-sub">' + esc(p.cc + " " + p.mobile) + " · " + esc(App.branchName(p.branchId)) + " · Owner: " + esc(p.ownerUserId ? App.userName(p.ownerUserId) : "Unassigned") + "</div></div>" +
        '<div class="stack mt-1">' + (acts.join("") || '<span class="hint">Ask ' + esc(App.branchName(p.branchId)) + " to help this person.</span>") + "</div></div>";
    }).join("") + "</div></div>";
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-cross-act]"); if (!b) return;
    var p = App.byId(D.people, b.dataset.id), a = b.dataset.crossAct;
    if (App.closeSearch) App.closeSearch();
    if (a === "fu") App.Lead.crossFollowUp(p.id, {});
    if (a === "sell") App.Lead.crossFollowUp(p.id, { sellHere: true });
    if (a === "trial") App.Trial.open(p.id, { atBranch: App.Cross.myBranch() });
    if (a === "own") { if (App.Cross.askOwn(p)) { App.toast("Asked to own " + p.name + " · waiting for approval (owner and approvers notified)", "success"); b.disabled = true; b.textContent = "Asked · waiting for approval"; } }
  });

  // ---------- READ-ONLY (#105): another branch's lead found by the full mobile. Shows everything, no actions. ----------
  function roLeft(p) {
    var owner = p.ownerUserId ? App.userName(p.ownerUserId) + " (" + App.branchName(p.branchId) + ")" : "Unassigned (" + App.branchName(p.branchId) + ")";
    var fu = App.Cross.canFollowUp(p), sell = App.Cross.canSellHere(p), qv = App.Quote.viewOnly(p);
    return '<div class="pd-id"><span class="avatar avatar-xl">' + esc(App.initials(p.name)) + "</span>" +
        '<h2 class="pd-name">' + esc(p.name) + "</h2>" +
        '<div class="pd-mobile">' + esc(p.cc + " " + p.mobile) + "</div>" +
        '<div class="cell-sub">' + esc(App.branchName(p.branchId)) + " · Created " + esc(App.fmtDay(p.createdAt)) + "</div></div>" +
      '<div class="stack pd-badges"><span class="badge badge-info">Lead</span><span class="badge' + (p.stage === "Lost" ? " badge-danger" : "") + '">' + esc(p.stage) + "</span>" +
        '<span class="badge" data-ro>' + (App.Quote.viewOnly(p) ? "View only · PT quote" : "Read only · " + esc(App.Cross.label(p))) + "</span></div>" +
      '<div class="callout" data-ro-box>' + icon("lock") + "<div><strong>Owner: " + esc(owner) + "</strong>" +
        '<div class="cell-sub" data-ro-why>' + (qv ? "You see this lead because of a PT quote (request to you or your open quote): view + quote actions only."
          : "This lead belongs to " + esc(App.branchName(p.branchId)) + ". You can see it because the full mobile number matched." +
        (fu ? " Add a follow-up for yourself to work on it (walk-in / inquiry)." : App.Cross.isOpenLead(p) ? " Your role can't add follow-ups on other branches' leads." : "")) + "</div></div></div>" + App.QuoteUI.box(p) +
      '<dl class="kv pd-kv"><dt>Owner</dt><dd data-ro-owner>' + esc(owner) + "</dd><dt>Branch</dt><dd>" + esc(App.branchName(p.branchId)) + "</dd>" +
        "<dt>Stage</dt><dd>" + esc(p.stage) + "</dd><dt>Source</dt><dd>" + esc(p.source) + "</dd>" +
        "<dt>Last activity</dt><dd>" + esc(App.fmtShortWhen(p.lastActivityAt)) + "</dd></dl>" +
      '<div class="pd-bottom">' +
        (sell ? '<button class="btn btn-primary btn-block" data-pd="sellHere">Sell here</button>' : "") +
        (fu ? '<button class="btn btn-block" data-pd="crossFu">' + icon("plus") + "Add a follow-up for myself</button>" : "") +
        (App.Cross.canTrialHere(p) ? '<button class="btn btn-block" data-cross-act="trial" data-id="' + p.id + '">Trial at my branch</button>' : "") +
        (App.Cross.canAskOwn(p) ? '<button class="btn btn-block btn-ghost" data-cross-act="own" data-id="' + p.id + '">Ask to own</button>'
          : App.Cross.myOwnPending(p) ? '<span class="badge badge-warning" data-own-pending>Asked to own · waiting for approval</span>' : "") + "</div>";
  }

  // #172 C1: view-only / read-only = the same layout + this small note; actions = the ones the viewer may use.
  function roNote(p) {
    var owner = p.ownerUserId ? App.userName(p.ownerUserId) + " (" + App.branchName(p.branchId) + ")" : "Unassigned (" + App.branchName(p.branchId) + ")";
    var fu = App.Cross.canFollowUp(p), qv = App.Quote.viewOnly(p);
    return '<div class="callout pd-ro-note" data-ro-box>' + icon("lock") + "<div><strong>" + (qv ? "View only" : "Read only") + "</strong> · Owner: <span data-ro-owner>" + esc(owner) + "</span>" +
      '<div class="cell-sub" data-ro-why>' + (qv ? "You see this lead because of a PT quote (request to you or your open quote): view + quote actions only."
        : "This lead belongs to " + esc(App.branchName(p.branchId)) + ". You can see it because the full mobile number matched." +
      (fu ? " Add a follow-up for yourself to work on it (walk-in / inquiry)." : App.Cross.isOpenLead(p) ? " Your role can't add follow-ups on other branches' leads." : "")) + "</div></div></div>";
  }
  function roActions(p) {
    return (App.Cross.canSellHere(p) ? '<button class="btn btn-primary btn-block" data-pd="sellHere">Sell here</button>' : "") +
      (App.Cross.canFollowUp(p) ? '<button class="btn btn-block" data-pd="crossFu">' + icon("plus") + "Add a follow-up for myself</button>" : "") +
      (App.Cross.canTrialHere(p) ? '<button class="btn btn-block" data-cross-act="trial" data-id="' + p.id + '">Trial at my branch</button>' : "") +
      (App.Cross.canAskOwn(p) ? '<button class="btn btn-block btn-ghost" data-cross-act="own" data-id="' + p.id + '">Ask to own</button>'
        : App.Cross.myOwnPending(p) ? '<span class="badge badge-warning" data-own-pending>Asked to own · waiting for approval</span>' : "");
  }

  // ---------- #156 summary strip under the name: Due · Lifetime · PT sessions left (no wallet) ----------
  function moneyStrip(p, client) {
    var m = App.moneyOf(p); if (!client && !m.hasPayments) return "";
    var ptRun = client && p.pt && App.packageStatus(p.pt) && App.packageStatus(p.pt).key !== "expired" && new Date(p.pt.start) <= new Date();
    var left = ptRun ? p.pt.sessions - Math.min(App.ptUnlockedOf(p), App.PT ? App.PT.used(p) : 0) : null;
    // #169: three boxes Due (Collect) · Lifetime · PT left, as in ProfileClean.
    return '<div class="pd-strip" data-money-strip>' +
      (m.due > 0 ? '<button type="button" class="pd-chip pd-chip-red" data-pd="pay" data-item="' + m.dueWhat + '" data-strip="due" title="Collect payment"><span class="ps-l">Due</span><strong>' + App.fmtMoney(m.due) + '</strong><span class="ps-a">Collect</span></button>'
        : '<span class="pd-chip pd-chip-green" data-strip="due"><span class="ps-l">Due</span><strong>' + App.fmtMoney(0) + "</strong></span>") +
      '<span class="pd-chip" data-strip="lifetime" title="Total paid minus refunds"><span class="ps-l">Lifetime</span><strong>' + App.fmtMoney(m.lifetime) + "</strong></span>" +
      (ptRun ? '<span class="pd-chip" data-strip="pt"><span class="ps-l">PT left</span><strong>' + left + " / " + p.pt.sessions + "</strong></span>" : "") + "</div>";
  }

  // ---------- LEFT column (#169 Part 25 = docs/designs/ProfileClean.dc.html) ----------
  // Rounded-square photo with the status on its corner · mobile + email (copy) · tags · FF ID / key fob · client no · branch · since ·
  // owner · source · last activity on ONE line · Due / Lifetime / PT left · Email + Follow-up · "Work for this client" (one line per open item).
  // The full cards (Next step, PT trial, Onboarding, Assessment) live in the Tasks tab. #158: Call / WhatsApp / SMS hidden until the phone app integration.
  function photoStatus(p) {
    if (!isClient(p)) { var lost = isLost(p); return { t: lost ? "Lost" : p.stage, cls: lost ? "red" : p.stage === "Trial" ? "blue" : "grey" }; }
    var ms = App.clientStatus(p); if (!ms) return { t: "Client", cls: "green" };
    return ms.key === "ex" ? { t: "Ex-client", cls: "grey" } : ms.key === "expired" ? { t: "Expired", cls: "red" } : { t: "Active", cls: "green" };
  }
  // #172: the key status as a chip (header of the profile and of every work mode): colour + words.
  App.statusChip = function (p) {
    var ps = photoStatus(p), b = { green: "badge-success", red: "badge-danger", blue: "badge-info", grey: "" }[ps.cls] || "";
    return '<span class="badge ' + b + ' dm-chip" data-head-status>' + esc((isClient(p) ? "" : "Lead · ") + ps.t) + "</span>";
  };
  function idHead(p) {
    var ps = photoStatus(p);
    return '<div class="pc-head pd-id"><div class="pc-photo pc-' + ps.cls + '"><span class="pc-initials" aria-hidden="true">' + esc(App.initials(p.name)) + "</span>" +
        '<span class="pc-status pc-' + ps.cls + '" data-photo-status>' + esc(ps.t) + "</span></div>" +
      '<div class="pc-contact"><h2 class="pd-name">' + esc(p.name) + "</h2>" +
        '<div class="pd-mobile">' + esc(p.cc + " " + p.mobile) + '<button class="btn btn-ghost icon-btn btn-xs" data-pd="copy" aria-label="Copy mobile number" title="Copy">' + icon("copy", "ico-sm") + "</button></div>" +
        '<div class="pd-mobile pc-email" data-pc-email>' + (p.email ? '<span class="pc-ell">' + esc(p.email) + '</span><button class="btn btn-ghost icon-btn btn-xs" data-pd="copyEmail" aria-label="Copy email" title="Copy">' + icon("copy", "ico-sm") + "</button>" : '<span class="muted">No email yet</span>') + "</div>" +
      "</div></div>";
  }
  // One line: owner (Change) · source · last activity. Keeps .pd-kv so the owner actions stay where they were found.
  function metaLine(p) {
    var owner = p.ownerUserId ? App.userName(p.ownerUserId) : null;
    return '<div class="pd-kv pc-meta" data-pc-meta><span class="pc-own" title="Owner">' + ownerRow(p, owner) + '</span><span class="pc-dot" aria-hidden="true">·</span>' +
      '<span title="Source">' + esc(p.source) + (p.synced ? " · Meta" : "") + '</span><span class="pc-dot" aria-hidden="true">·</span><span title="Last activity">Active ' + esc(App.fmtShortWhen(p.lastActivityAt)) + "</span></div>";
  }
  function left(p, ro) {
    var lost = isLost(p), client = isClient(p);
    var stageCls = lost ? "badge-danger" : p.stage === "Trial" ? "badge-info" : "";
    var tags = client
      ? '<span class="badge badge-success">Client</span>' + (App.hasRunningPt && App.hasRunningPt(p) ? '<span class="badge badge-info" data-tag-pt>PT</span>' : "") + clientTag(p)
      : '<span class="badge badge-info">Lead</span>' + (App.Trial.running(p).length ? '<span class="badge badge-info" data-trial-badge>Trial · ' + esc(App.Trial.running(p).map(function (t) { return t.type; }).join(" + ")) + "</span>" : "") +   // #172 add-on 1: the stage is on the photo badge only (one fact in one place)
        (ro ? "" : leadFlag(p) || '<span class="badge badge-' + p.temperature.toLowerCase() + '">' + esc(p.temperature) + "</span>");
    if (ro) tags += '<span class="badge" data-ro>' + (App.Quote.viewOnly(p) ? "View only · PT quote" : "Read only · " + esc(App.Cross.label(p))) + "</span>";
    return (
      idHead(p) +
      '<div class="stack pd-badges">' + tags + "</div>" +
      '<div class="pc-facts">' + (client ? corpLine(p) : "") +
        '<div class="cell-sub" data-pc-ids>' + (client ? esc(App.empty(p.clientNo)) + " · " + esc(App.branchName(p.branchId)) + " · Client since " + esc(App.fmtDate(p.joinedAt)) : esc(App.branchName(p.branchId)) + " · Created " + esc(App.fmtDay(p.createdAt))) +
          (p.campaign ? " · " + esc(p.campaign) : "") + "</div>" +
        metaLine(p) + "</div>" +
      moneyStrip(p, client) +
      (ro ? roNote(p) :
      '<div class="pd-actions">' +
        (App.PHONE_ACTIONS ? qa("call", "phone", "Call", false) + qa("wa", "message", "WhatsApp", false) : "") +   // #158: hidden until the phone app integration
        qa("email", "mail", "Email", !p.email, "No email yet") +
        qa("follow", "plus", "Follow-up", !!App.Followup.blockReason(p), fuWhy(p)) +
        qa("note", "note", "Note", false) +   // #172 C3: notes open a small box (no composer under the timeline)
      "</div>") +
      (!client && !ro && noOwner(p) ? noOwnerBox(p) : "") + (ro ? "" : transferBox(p)) + (ro ? App.QuoteUI.box(p) : workList(p)) +   // view only: no Tasks tab, so the PT quote card stays here
      '<div class="pd-bottom">' + (ro ? roActions(p) : bottomActions(p)) + "</div>"
    );
  }
  // #172: the Follow-up tooltip says who can (the composer hint used to say it)
  function fuWhy(p) {
    var r = App.Followup.blockReason(p); if (!r) return "";
    if (p.kind === "Client" && !isLost(p)) return r + ". Client follow-ups are for " + (p.ownerUserId ? App.firstName(App.byId(D.users, p.ownerUserId)) + " (owner)" : "the owner") +
      " and roles with “Edit client details + client follow-ups”. You can add a note.";
    return r + ".";
  }
  // Tag next to Client / PT: renewal due or PT on hold (Active / Expired / Ex-client sit on the photo corner).
  function clientTag(p) {
    var ms = App.clientStatus(p); if (!ms || ms.key === "ex" || ms.key === "expired") return "";
    if (App.ptOnHold(p)) return '<span class="badge badge-warning" data-client-status data-pkg-status="PT">PT on hold</span>';
    var due = App.renewalsDue(p).sort(function (a, b) { return a.st.left - b.st.left; })[0];
    return due ? '<span class="badge badge-warning" data-client-status data-pkg-status="' + due.what + '">' + due.what + " · renewal due</span>" : "";
  }
  // "Work for this client": one line per open item, status chip + chevron; a click goes to where the work is done.
  function workRow(k, title, sub, chip, chipCls, attrs, cls) {
    return '<button type="button" class="wl-row' + (cls ? " " + cls : "") + '" data-work="' + k + '" ' + attrs + '><span class="wl-main"><span class="wl-title">' + esc(title) + "</span>" +
      (sub ? '<span class="wl-sub">' + sub + "</span>" : "") + '</span><span class="badge ' + chipCls + '">' + esc(chip) + "</span>" + icon("chevron-right", "ico-sm wl-chev") + "</button>";
  }
  function workItems(p, ro) {
    var rows = [], ms = isClient(p) && App.clientStatus(p), f = App.nextFollowUp(p.id), tasks = 'data-tab-k="tasks"';
    if (ro) return [];   // view only: the PT quote card shows under the list
    if (!isClient(p)) return leadItems(p, f, tasks);
    if (ms) {
      var urgent = App.renewalsDue(p).sort(function (a, b) { return a.st.left - b.st.left; })[0], m = p.membership, mline = m ? esc(m.package) + " · ends " + esc(App.fmtDate(m.end)) : "";
      var renew = App.Renew.can(p) ? 'data-pd="renew"' : tasks;
      if (ms.key === "ex" || ms.key === "expired") rows.push(workRow("next", (ms.key === "ex" ? "Ex-client" : "Expired") + " · last package ended " + App.fmtDate(ms.end), mline, ms.key === "ex" ? "Ex-client" : "Expired", ms.key === "ex" ? "" : "badge-danger", renew, "next-step red"));
      else if (App.ptOnHold(p)) rows.push(workRow("next", "Renew membership to continue PT", esc(App.ptHoldText(p)), "PT on hold", "badge-danger", renew, "next-step red"));
      else if (urgent) rows.push(workRow("next", urgent.what + " renews in " + urgent.st.left + (urgent.st.left === 1 ? " day" : " days"), mline, "Renew", "badge-info", renew, "next-step amber"));
      else rows.push(workRow("next", "Active · " + ms.left + " days left", mline, "Active", "badge-success", tasks, "next-step green"));
    }
    if (f) { var st = App.followUpStatus(App.dueIso(f));
      rows.push(workRow("followup", "Follow-up · " + App.fuShow(f).type, (App.fuShow(f).system ? esc(App.fuShow(f).sub) + " · " : "") + esc(App.fmtDue(f)) + " · " + esc(App.userTag(App.fuAssignee(f))), st.cls === "red" ? "Overdue" : st.cls === "amber" ? "Due today" : "Scheduled", st.cls === "red" ? "badge-danger" : st.cls === "amber" ? "badge-warning" : "badge-success",
        App.Followup.isAssignee(f) ? 'data-pd="outcome" data-f="' + f.id + '"' : tasks)); }
    App.Trial.running(p).forEach(function (t) { var left = App.daysFromToday(t.to);
      rows.push(workRow("trial", t.type + " trial", (left === 0 ? "Ends today" : "Ends " + esc(App.fmtShortWhen(t.to))) + (trialTag(p, t) ? " · " + esc(trialTag(p, t)) : ""), "Running", "badge-info", tasks)); });
    var pend = pendingList(p);
    pend.forEach(function (x) {
      var can = App.access.pendingActions(p, x.k), at = can ? 'data-pd="' + x.k + '"' + (x.itemId ? ' data-item="' + x.itemId + '"' : "") : tasks;
      var corpItem = x.k === "addFf" || x.k === "goFob";
      rows.push(workRow("pending-" + x.k, x.t, corpItem ? esc(App.CORP_LABEL) : can ? esc(x.a) : "", x.k === "pay" ? "Due" : "Pending", "badge-warning", at));
    });
    if (App.Onboarding && App.Onboarding.pending(p)) {
      var oc = App.Onboarding.count(p), oi = App.Onboarding.items(p), late = oi.some(function (x) { return x.late; });
      rows.push(workRow("onboarding", "Onboarding " + oc.done + "/" + oc.of, esc(oi.filter(function (x) { return !x.done; }).map(function (x) { return x.i.name; }).join(", ")) + " left", late ? "Late" : "To do", late ? "badge-danger" : "badge-warning", tasks));
    }
    var AS = App.Assessment, r = AS && AS.open(p);
    if (r) rows.push(workRow("assessment", "Assessment", esc(AS.detail(r)), AS.overdue(r) ? "Overdue" : r.status === "Due" ? "Due" : AS.inReview(r) ? "Sent for review" : "In progress",
      AS.overdue(r) ? "badge-danger" : r.status === "Due" ? "badge-warning" : "badge-info", AS.canWork(r) ? 'data-r2="asWork" data-id="' + r.id + '"' : 'data-tab-k="assessment"'));   // #178: the Assessment tab
    var pr = ptRow(p); if (pr) rows.push(pr);
    return rows;
  }
  function ptRow(p) {
    if (!App.QuoteUI.box(p)) return "";
    var as = App.Assess.list(p), last = as[as.length - 1] || null, act = (App.QuoteUI.actions(p, last) || [])[0];
    return workRow("pttrial", "PT trial", last ? esc(last.label) + " · " + esc(App.Assess.STATUS[last.status][1]) : "No PT trial yet" + (act ? " · " + esc(act.t.toLowerCase()) : ""), last ? App.Assess.STATUS[last.status][1] : "Not started", "",
      act ? 'data-pd="' + act.k + '"' + (act.id ? ' data-id="' + act.id + '"' : "") : 'data-tab-k="tasks"');
  }
  // #172 C1: a lead's work list = the same rows as a client's: next step (follow-up / none / lost) · running trials · PT trial.
  function leadItems(p, f, tasks) {
    var rows = [];
    if (isLost(p)) rows.push(workRow("next", "Lost · " + App.empty(p.lostReason), "Re-open the lead to follow up again.", "Lost", "badge-danger", App.scopeAllows("leads.reopen", p) ? 'data-pd="reopen"' : tasks, "next-step grey"));
    else if (!noOwner(p)) {
      if (!f) { var why = App.Followup.blockReason(p);
        rows.push(workRow("next", "No follow-up set", "Add one so this lead isn't forgotten.", "Not set", "badge-danger", why ? tasks : 'data-pd="follow"', "next-step red")); }
      else { var st = App.followUpStatus(App.dueIso(f)), head = st.cls === "red" ? "Overdue since " + App.fmtDay(App.dueIso(f)) : st.cls === "amber" ? "Due today · " + App.dueTimeText(f) : "Next: " + App.fmtDue(f);
        rows.push(workRow("next", head, esc(App.fuShow(f).label) + " · " + esc(App.userTag(App.fuAssignee(f))), st.cls === "red" ? "Overdue" : st.cls === "amber" ? "Due today" : "Scheduled",
          st.cls === "red" ? "badge-danger" : st.cls === "amber" ? "badge-warning" : "badge-success", App.Followup.isAssignee(f) ? 'data-pd="outcome" data-f="' + f.id + '"' : tasks, "next-step " + st.cls)); }
    }
    App.Trial.lines(p).forEach(function (l) {
      rows.push(workRow("trial", l.running ? l.t.type + " trial" : "Trial", esc(l.text) + (l.running && trialTag(p, l.t) ? " · " + esc(trialTag(p, l.t)) : ""), l.running ? "Running" : "Ended", l.running ? "badge-info" : "badge-warning", tasks));
    });
    var pr = ptRow(p); if (pr) rows.push(pr);
    return rows;
  }
  function workList(p, ro) {
    var rows = workItems(p, ro), who = isClient(p) ? "client" : "lead", open = rows.filter(function (r) { return !/data-work="next"/.test(r) || !/next-step (green|grey)/.test(r); }).length;
    return '<section class="pd-card wl" data-work-list aria-label="Work for this ' + who + '"><div class="pd-card-head"><strong>Work for this ' + who + '</strong><span class="badge" data-work-count>' + (open ? open + " open" : "Nothing open") + "</span></div>" +
      (rows.length ? rows.join("") : '<p class="muted wl-empty">Nothing open for this ' + who + ".</p>") + "</section>";
  }
  // Tasks tab (#169): the full cards that used to sit in the left column.
  function workCards(p) {   // #172: leads too (Next step + PT trial)
    return '<div class="work-cards" data-work-cards>' + nextStep(p) + App.QuoteUI.box(p) + (App.Assessment ? App.Assessment.card(p) : "") + "</div>";
  }
  // #170 (replaces part of #169): "Corporate entry" = the FF ID + key fob section, NOT tied to a package. Same label for every client.
  function corpTitle() { return App.CORP_LABEL; }
  App.corpTitle = corpTitle;
  // #137 F: a lead with no owner (Released / Unassigned) shows ONE amber box with Take this lead / Assign and one hint line.
  // Every other button stays full size, disabled, with the reason only in its tooltip.
  function noOwner(p) { return p.kind === "Lead" && !isLost(p) && !p.ownerUserId; }
  function noOwnerBox(p) {
    var h = (p.ownerHistory || []).filter(function (x) { return x.to === null || x.how === "Released"; }).slice(-1)[0], was = h && h.from;
    var line = p.unassignedReason === "Released" ? "released " + App.fmtDate(p.releasedAt || (h && h.at)) + (was ? " (was " + App.userTag(was) + ")" : "") : "new lead, not assigned yet";
    var take = App.Lead.canTake(p), asg = canAssign(p);
    return '<div class="next-step amber" role="status" data-no-owner><div class="ns-label">No owner</div><strong>No owner</strong> · ' + esc(line) +
      ((take || asg) ? '<div class="ns-actions">' + (take ? '<button class="btn btn-sm btn-primary" data-pd="take">Take this lead</button>' : "") +
        (asg ? '<button class="btn btn-sm" data-pd="assign">Assign</button>' : "") + "</div>" : "") + "</div>" +
      '<p class="hint" data-no-owner-hint>' + (take || asg ? "Follow-ups, trials and sales start once the lead has an owner." : "Ask a manager to take or assign this lead.") + "</p>";
  }
  // Owner row (#99, #100): Change / Assign need leads.assign on this person; Take needs leads.take (unassigned only).
  function canAssign(p) { return App.scopeAllows("leads.assign", p, { strictOwn: true }); }
  // #138 B: client card shows FF ID and key fob (with its status) under the mobile line.
  function fobStatus(p) {
    var m = p.membership, f = p.keyFob && D.keyFobs.filter(function (k) { return k.no === p.keyFob; })[0];
    if (f) return { text: f.status, cls: f.status === "Assigned" ? "badge-success" : "badge-warning" };
    if (m && m.saleType !== "Paid") return { text: "No key fob on trial", cls: "" };
    return { text: "Pending", cls: "badge-warning" };
  }
  function corpLine(p) {
    var fs = fobStatus(p), paid = p.membership && p.membership.saleType === "Paid";
    return '<div class="pd-corp" data-card-corp><span><span class="muted">FF ID</span> ' + (p.ffId ? '<strong class="mono">' + esc(p.ffId) + "</strong>" : '<span class="badge ' + (paid ? "badge-warning" : "") + '">' + (paid ? "Pending" : "Not set yet") + "</span>") + "</span>" +
      '<span><span class="muted">Key fob</span> ' + (p.keyFob ? '<strong class="mono">' + esc(p.keyFob) + "</strong> " : "") + '<span class="badge ' + fs.cls + '" data-card-fob>' + esc(fs.text) + "</span></span></div>";
  }
  function ownerRow(p, owner) {
    if (owner) return esc(App.userLabel(p.ownerUserId)) + (canAssign(p) ? ' <button class="link-btn" data-pd="assign">Change</button>' : "");
    if (noOwner(p)) return '<span class="muted">No owner · see the box above</span>';   // #138 D: the amber box already says why
    return '<span class="badge badge-warning">Unassigned' + (p.unassignedReason ? " · " + esc(p.unassignedReason) : "") + "</span>" +
      (App.Lead.canTake(p) ? ' <button class="btn btn-sm btn-primary" data-pd="take">Take this lead</button>' : "") +
      (canAssign(p) ? ' <button class="btn btn-sm" data-pd="assign">Assign</button>' : "");
  }
  // Transferred in (#98, L13): waiting for the new branch's CM to pick the follow-up person.
  function transferBox(p) {
    if (!p.transferredIn || isClient(p)) return "";
    var t = p.transferredIn;
    return '<div class="callout callout-warn" data-transfer>' + icon("swap") + "<div><strong>Transferred in · needs follow-up person</strong>" +
      '<div class="cell-sub">From ' + esc(App.branchName(t.from)) + " by " + esc(App.firstName(App.byId(D.users, t.by))) + " · " + esc(App.fmtShortWhen(t.at)) + "</div>" +
      (App.Lead.canPick(p) ? '<button class="btn btn-sm mt-1" data-pd="pick">Pick follow-up person</button>' : "") + "</div></div>";
  }
  // The one extra lead badge (#137 I): the most useful flag, or "" (then the temperature shows).
  function leadFlag(p) {
    if (!p.ownerUserId && !isLost(p)) return "";   // the amber No-owner box says it (#137 F)
    var own = App.ownershipBadges(p, { noUnassigned: true }); if (own) return own.match(/^<span[^>]*>.*?<\/span>/)[0];
    if (p.reopenedAt && !isLost(p)) return '<span class="badge badge-info">Re-opened</span>';
    var tb = !App.Trial.running(p).length && trialBadges(p); if (tb) return tb;
    if (p.synced) return '<span class="badge badge-info" title="Synced from Meta">Meta</span>';
    return "";
  }
  // Trials (#94): one badge per running trial (+ approval), or "Trial ended" after the last one.
  function trialBadges(p) {
    var run = App.Trial.running(p), h = "";
    run.forEach(function (t) { h += '<span class="badge badge-info">' + esc(t.type) + " trial</span>" + (t.approval !== "Approved" ? App.Trial.approvalBadge(t) : ""); });
    if (!run.length) { var last = App.Trial.lastEnded(p); if (last && !last.adjustedAt && p.kind === "Lead") h += '<span class="badge badge-warning">Trial ended</span>'; }
    return h;
  }
  function trialButton(p) {
    var cb = App.Trial.canBook(p); if (!cb.show) return "";
    return '<button class="btn btn-block" data-pd="trial"' + (cb.disabled ? ' disabled title="' + esc(cb.why) + '" aria-label="Book trial (' + esc(cb.why) + ')"' : "") + ">" + icon("clock") + "Book trial</button>";
  }
  // #137 I: ONE client status badge (Active / renewal due / PT on hold / Expired / Ex-client), never Client + Active + Membership active.
  function clientBadge(p) {
    var ms = App.clientStatus(p); if (!ms) return "";
    if (ms.key === "ex" || ms.key === "expired") return '<span class="badge ' + ms.badge + '" data-client-status>' + (ms.key === "ex" ? "Ex-client" : "Expired") + "</span>";
    if (App.ptOnHold(p)) return '<span class="badge badge-warning" data-client-status data-pkg-status="PT">PT on hold</span>';
    var due = App.renewalsDue(p).sort(function (a, b) { return a.st.left - b.st.left; })[0];
    if (due) return '<span class="badge badge-warning" data-client-status data-pkg-status="' + due.what + '">' + due.what + " · renewal due</span>";
    return '<span class="badge badge-success" data-client-status>Active</span>';
  }
  function memberBadge(p) {
    // Client level by the LATER end (Active / Expired / Ex-client), then one badge per package (#27 per package, c6).
    var ms = App.clientStatus(p); if (!ms) return "";
    var label = ms.key === "ex" ? "Ex-client" : ms.key === "expired" ? "Expired" : "Active";
    var h = '<span class="badge ' + (ms.key === "renewal" ? "badge-success" : ms.badge) + '" data-client-status>' + label + "</span>";
    if (ms.key === "ex" || ms.key === "expired") return h;
    App.packageStatuses(p).forEach(function (x) {
      if (x.what === "PT" && App.ptOnHold(p)) { h += '<span class="badge badge-warning" data-pkg-status="PT">PT on hold</span>'; return; }
      h += '<span class="badge ' + x.st.badge + '" data-pkg-status="' + x.what + '">' + x.what + " · " + (x.st.key === "renewal" ? "renewal due" : x.st.key === "expired" ? "expired" : "active") + "</span>";
    });
    return h;
  }
  // #172 C5: disabled buttons explain why in the shared tooltip (title + reason); enabled ones need no tooltip (the label is visible).
  function qa(act, ic, label, disabled, why) {
    return '<button class="btn qa" data-pd="' + act + '"' + (disabled ? " disabled" + App.tipAttrs({ title: label + " is not available", text: why }) + ' aria-label="' + label + " (" + esc(why) + ')"' : "") + ">" +
      icon(ic) + '<span class="qa-label">' + label + "</span></button>";
  }
  function renewButton(p) { return App.Renew.can(p) ? '<button class="btn btn-primary btn-block" data-pd="renew">' + icon("refresh") + esc(App.Renew.label(p)) + "</button>" : ""; }
  function bottomActions(p) {
    if (isClient(p)) return renewButton(p) + trialButton(p);   // #129: Renew; Book trial only for Ex-clients
    if (isLost(p)) return (App.scopeAllows("leads.reopen", p) ? '<button class="btn btn-primary btn-block" data-pd="reopen">' + icon("refresh") + "Re-open lead</button>" : "") + trialButton(p);
    function item(act, ic, label) { return '<button class="dd-item" role="menuitem" tabindex="-1" data-pd="' + act + '"><span class="dd-check">' + icon(ic) + "</span><span>" + label + "</span></button>"; }
    return '<button class="btn btn-primary btn-block" data-pd="convert">Convert to Client</button>' + trialButton(p) +
      '<div class="dd"><button class="btn btn-block" data-dd="pdmore" aria-haspopup="menu" aria-expanded="false">' + icon("more") + "More</button>" +
      '<div class="dd-menu dd-up" data-dd-menu="pdmore" role="menu" hidden>' +
        item("lost", "flag", "Mark as lost") +
        (canAssign(p) ? item("assign", "user", p.ownerUserId ? "Change owner" : "Assign owner") : "") +
        (App.Lead.canMove(p) ? item("move", "swap", "Move to another branch") : "") +
      "</div></div>";
  }

  // NEXT STEP box (decision #24 + #27)
  function nextStep(p) {
    var f = App.nextFollowUp(p.id), out = "";
    if (isLost(p)) {
      return '<div class="next-step grey"><div class="ns-label">Next step</div><strong>Lost</strong> · ' + esc(App.empty(p.lostReason)) +
        '<div class="cell-sub">Re-open the lead to follow up again.</div></div>';
    }
    if (isClient(p)) {
      var ms = App.clientStatus(p);
      if (ms) {
        // NEXT STEP = the most urgent package (c6): PT on hold first, then the soonest renewal due, else client level.
        var urgent = App.renewalsDue(p).sort(function (a, b) { return a.st.left - b.st.left; })[0], cls = ms.cls;
        var txt = ms.key === "ex" ? "<strong>Ex-client</strong> · last package ended " + esc(App.fmtDate(ms.end))
          : ms.key === "expired" ? "<strong>Expired</strong> · last package ended " + esc(App.fmtDate(ms.end))
          : App.ptOnHold(p) ? (cls = "red", '<strong data-hold>Renew membership to continue PT</strong><div class="cell-sub">' + esc(App.ptHoldText(p)) + " · PT ends " + esc(App.fmtDate(p.pt.end)) + "</div>")
          : urgent ? (cls = "amber", "<strong>" + urgent.what + " renews in " + urgent.st.left + (urgent.st.left === 1 ? " day" : " days") + "</strong>")
          : (cls = "green", "<strong>Active</strong> · " + ms.left + " days left");
        out = '<div class="next-step ' + cls + '"><div class="ns-label">Next step</div>' + txt +
          '<div class="cell-sub">' + esc(p.membership.package) + " · ends " + esc(App.fmtDate(p.membership.end)) + "</div>" +
          App.Trial.running(p).map(function (t) { var left = App.daysFromToday(t.to);
            return '<div class="cell-sub" data-trial-line>' + esc(t.type) + " trial · " + (left === 0 ? "ends today" : "ends " + esc(App.fmtShortWhen(t.to))) + " · " + esc(trialTag(p, t)) + "</div>"; }).join("") + pendingItems(p) +
          (f ? '<div class="ns-sub">Follow-up: ' + esc(f.type) + " · " + esc(App.fmtDue(f)) + " · " + esc(App.userTag(App.fuAssignee(f))) + "</div>" +
            (App.Followup.isAssignee(f) ? '<div class="ns-actions"><button class="btn btn-sm" data-pd="outcome" data-f="' + f.id + '">Log outcome</button></div>' : "") : "") + "</div>";
      }
      return out;
    }
    var st = App.followUpStatus(f && App.dueIso(f)), body;
    // Trials (#94): one line per running trial (or the last ended one) in NEXT STEP.
    var trialLine = App.Trial.lines(p).map(function (l) { return '<div class="cell-sub" data-trial-line>' + esc(l.text) + (l.running ? " · " + esc(l.t.package) + (l.t.kind === "paid" ? " · " + App.fmtMoney(l.t.paid) + " paid in full" : "") + (trialTag(p, l.t) ? " · " + esc(trialTag(p, l.t)) : "") : "") + "</div>"; }).join("");
    if (!f) body = trialLine + "<strong>No follow-up set</strong><div class=\"cell-sub\">Add one so this lead isn't forgotten.</div>" +
      (App.Followup.blockReason(p) ? '<div class="ns-actions"><button class="btn btn-sm btn-primary" data-pd="follow" disabled title="' + esc(App.Followup.blockReason(p)) + '" data-fu-block>' + icon("plus") + "Add follow-up</button></div>"
        : '<div class="ns-actions"><button class="btn btn-sm btn-primary" data-pd="follow">' + icon("plus") + "Add follow-up</button></div>");
    else {
      var head = st.cls === "red" ? "Overdue since " + App.fmtDay(App.dueIso(f)) : st.cls === "amber" ? "Due today · " + App.dueTimeText(f) : "Next: " + App.fmtDue(f);
      body = trialLine + "<strong>" + esc(head) + "</strong>" +
        '<div class="cell-sub">' + esc(App.fuShow(f).label) + " · " + esc(App.userTag(App.fuAssignee(f))) + "</div>" +
        (App.Followup.isAssignee(f) ? '<div class="ns-actions"><button class="btn btn-sm btn-primary" data-pd="outcome" data-f="' + f.id + '">Log outcome</button></div>' : "");
    }
    return '<div class="next-step ' + st.cls + '" role="status"><div class="ns-label">Next step</div>' + body + "</div>";
  }

  // Decision #38: Paid membership needs FF ID and key fob; each shows as its own pending item until filled.
  // Free items not yet given (decision #46) are pending items too: "Pending issue · T-shirt" -> Issue item.
  function pendingList(p) {
    var out = [];
    if (!p.membership) return out;
    if (p.membership.saleType === "Paid") {
      if (!p.ffId) out.push({ k: "addFf", t: "FF ID pending", a: "Add FF ID" });
      if (!p.keyFob) out.push({ k: "goFob", t: "Key fob pending", a: "Assign fob" });
    }
    (p.membership.freeItems || []).forEach(function (f) {
      if (f.status === "Pending issue") out.push({ k: "issue", t: "Pending issue · " + f.name, a: "Issue item", itemId: f.itemId });
    });
    // Balance due (decision #82): "Payment due" until collected.
    [["membership", p.membership, ""], ["pt", p.pt, "PT "]].forEach(function (x) {
      var b = x[1] && App.payBalance(x[1].payment);
      if (b) out.push({ k: "pay", t: "Payment due · " + x[2] + App.fmtMoney(b) + (x[1].payment.dueDate ? " by " + App.fmtIsoDate(x[1].payment.dueDate) : ""), a: "Collect payment", itemId: x[0] });
    });
    return out;
  }
  function pendingItems(p) {
    var list = pendingList(p);
    function one(x) {
      var can = App.access.pendingActions(p, x.k);
      return '<div class="ns-pending"><span class="badge badge-warning">' + esc(x.t) + "</span> " +
        (can ? '<button class="link-btn" data-pd="' + x.k + '"' + (x.itemId ? ' data-item="' + x.itemId + '"' : "") + ">" + esc(x.a) + "</button>" : "") + "</div>";
    }
    var corp = list.filter(function (x) { return x.k === "addFf" || x.k === "goFob"; }), rest = list.filter(function (x) { return x.k !== "addFf" && x.k !== "goFob"; });
    return (corp.length ? '<div class="corp-label">' + esc(App.CORP_LABEL) + "</div>" + corp.map(one).join("") : "") + rest.map(one).join("");
  }
  App.CORP_LABEL = "Corporate entry: FF ID & key fob";
  App.profilePending = pendingList;

  // ---------- Pending-item actions, shared by the profile and Today (decisions #40, #46, #62) ----------
  function canWaive(p) { return App.scopeAllows("clients.waive", p); }   // grid row clients.waive (#96)
  // ---------- Source vs Inquiry type (#127) ----------
  // Source = how they heard of us (marketing channel, master, branch-wise). Inquiry type = how they contacted us (fixed, required).
  // Campaign shows only for sources with "has campaigns"; Referral asks "Referred by" (pick an existing client or type a name).
  App.Src = {
    hasCampaigns: function (s) { return (L.campaignSources || []).indexOf(s) > -1; },
    isReferral: function (s) { return (L.referralSources || []).indexOf(s) > -1; },
    // pre = "ql" (quick lead, data-q) or "pd" (Details form, name=…). Both fields are always in the form; hidden unless the source needs them.
    extraFields: function (source, v, pre, e) {
      e = e || {};
      var ql = pre === "ql", a = function (k) { return ql ? 'data-q="' + k + '"' : 'name="' + k + '"'; };
      return '<div class="field" data-src-show="campaign"' + (App.Src.hasCampaigns(source) ? "" : " hidden") + '><label for="' + pre + 'Camp">Campaign</label>' +
          '<input class="input" id="' + pre + 'Camp" ' + a("campaign") + ' value="' + esc(v.campaign || "") + '" placeholder="e.g. Diwali Fit 2026"><span class="hint">Only for sources with campaigns.</span></div>' +
        '<div class="field ref-field" data-src-show="referral"' + (App.Src.isReferral(source) ? "" : " hidden") + '><label for="' + pre + 'Ref">Referred by <span class="req">*</span></label>' +
          '<input class="input' + (e.referredBy ? " invalid" : "") + '" id="' + pre + 'Ref" ' + a("referredBy") + ' data-ref-input value="' + esc(v.referredBy || "") + '" autocomplete="off" placeholder="Search a client or type a name">' +
          '<input type="hidden" ' + a("referredById") + ' data-ref-id value="' + esc(v.referredById || "") + '">' +
          '<div class="ref-sugg dd-menu" data-ref-sugg hidden></div>' +
          (e.referredBy ? '<span class="error">' + e.referredBy + "</span>" : '<span class="hint" data-ref-hint>' + (v.referredById ? "Client: " + esc(v.referredBy) : "Search an existing client or type a name.") + "</span>") + "</div>";
    },
    matches: function (q) {
      q = String(q || "").toLowerCase().trim(); if (q.length < 2) return [];
      return D.people.filter(function (o) { return o.kind === "Client" && (o.name.toLowerCase().indexOf(q) > -1 || App.phoneMatches(o, q)); }).slice(0, 5);
    }
  };
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t.matches || !t.matches("[data-ref-input]") || t._picking) return;
    var box = t.parentNode.querySelector("[data-ref-sugg]"), hid = t.parentNode.querySelector("[data-ref-id]"), list = App.Src.matches(t.value);
    if (hid.value) { hid.value = ""; hid.dispatchEvent(new Event("input", { bubbles: true })); }
    var hint = t.parentNode.querySelector("[data-ref-hint]"); if (hint) hint.textContent = "Search an existing client or type a name.";
    box.innerHTML = list.length ? list.map(function (o) { return '<button type="button" class="dd-item" data-ref-pick="' + o.id + '"><span><strong>' + esc(o.name) + '</strong> <span class="cell-sub">' + esc(o.cc + " " + o.mobile) + " · " + esc(App.empty(o.clientNo)) + "</span></span></button>"; }).join("")
      : (t.value.trim().length > 1 ? '<div class="dd-empty muted">No client matches · the typed name is kept</div>' : "");
    box.hidden = !box.innerHTML;
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ref-pick]");
    Array.prototype.forEach.call(document.querySelectorAll("[data-ref-sugg]"), function (x) { if (!b || !x.contains(b)) x.hidden = true; });
    if (!b) return;
    var f = b.closest(".ref-field"), o = App.byId(D.people, b.dataset.refPick), inp = f.querySelector("[data-ref-input]"), hid = f.querySelector("[data-ref-id]");
    inp._picking = true; inp.value = o.name; inp.dispatchEvent(new Event("input", { bubbles: true })); inp._picking = false;
    hid.value = o.id; hid.dispatchEvent(new Event("input", { bubbles: true }));
    f.querySelector("[data-ref-sugg]").hidden = true;
    var hint = f.querySelector("[data-ref-hint]"); if (hint) hint.textContent = "Client: " + o.name;
  });
  // Details form: Campaign / Referred by follow the Source select without a re-render.
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-details] [name="source"]')) return;
    var f = t.closest("[data-details]");
    f.querySelector('[data-src-show="campaign"]').hidden = !App.Src.hasCampaigns(t.value);
    f.querySelector('[data-src-show="referral"]').hidden = !App.Src.isReferral(t.value);
  });

  App.canEditLocked = function () { return App.can("leads.editLocked") === true; };   // #134
  // Details edit (#126): clients need clients.edit; leads unchanged.
  App.canEditDetails = function (p) { return !!p && (p.kind !== "Client" || App.scopeAllows("clients.edit", p)); };
  // FF ID (#126): only via clients.issueItems and only while empty; never edited afterwards.
  App.addFfId = function (pid) {
    var p = App.byId(D.people, pid);
    if (!p || p.ffId) { App.toast("FF ID is already set and can't be changed", "error"); return; }
    if (!App.access.pendingActions(p, "addFf")) { App.toast("Your role can't add an FF ID", "error"); return; }
    var m = App.makeModal("ffModal");
    m.title.textContent = "Add FF ID · " + p.name;
    m.body.innerHTML = '<div class="field"><label for="ffIn">FF ID <span class="req">*</span></label><input class="input mono" id="ffIn" placeholder="e.g. FF-20500">' +
      '<span class="hint">Permanent client ID from the corporate software. Unique company-wide.</span><span class="error" data-fferr hidden></span></div>';
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save FF ID</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var v = m.body.querySelector("#ffIn").value.trim(), er = m.body.querySelector("[data-fferr]");
      var dup = v && D.people.filter(function (o) { return o.id !== p.id && (o.ffId || "").toLowerCase() === v.toLowerCase(); })[0];
      var bad = !v ? "Enter the FF ID." : dup ? (dup.branchId === p.branchId ? "Already used by <strong>" + esc(dup.name) + "</strong>."
        : "Already exists in " + esc(App.branchName(dup.branchId)) + " · Owner: " + esc(App.firstName(App.byId(D.users, dup.ownerUserId))) + ".") : "";
      if (bad) { er.innerHTML = bad; er.hidden = false; m.body.querySelector("#ffIn").classList.add("invalid"); return; }
      p.ffId = v; App.addTimeline(p.id, "milestone", "FF ID added · " + v);
      App.close(m.el); App.toast("FF ID saved for " + p.name, "success"); App.dataChanged();
    };
    App.openModal("ffModal");
  };
  App.assignFob = function (pid) {
    if (!drawer || !drawer.classList.contains("open") || S.id !== pid) App.openProfile(pid, { state: "normal", tab: "membership" });
    fobAction("assign");   // #171: an open profile keeps its tab
  };
  App.issueItem = function (pid, itemId) {
    var p = App.byId(D.people, pid), line = (p.membership.freeItems || []).filter(function (f) { return f.itemId === itemId && f.status === "Pending issue"; })[0];
    if (!line) return;
    var st = D.itemStock.filter(function (x) { return x.itemId === itemId && x.branchId === p.branchId; })[0], qty = st ? st.qty : 0, ok = qty >= line.qty;
    var m = App.makeModal("issueModal"), waive = canWaive(p);
    m.title.textContent = "Issue " + line.name + " · " + p.name;
    m.body.innerHTML = '<dl class="kv kv-wide"><dt>Item</dt><dd>' + esc(line.name) + " × " + line.qty + " (free with " + esc(p.membership.package) + ")</dd>" +
        "<dt>" + esc(App.branchName(p.branchId)) + " stock</dt><dd>" + qty + (ok ? ' <span class="badge badge-success">In stock</span>' : ' <span class="badge badge-danger">Out of stock</span>') + "</dd></dl>" +
      (ok ? '<p class="hint">Stock goes down by ' + line.qty + ".</p>" : '<div class="callout callout-warn mt-3">' + icon("alert") + "<span>Out of stock at " + esc(App.branchName(p.branchId)) +
        ". Stock in from Settings → Items &amp; stock, or a manager can waive it.</span></div>") +
      (waive ? '<div class="field mt-3" data-waive hidden><label for="waiveWhy">Reason to waive <span class="req">*</span></label><input class="input" id="waiveWhy" placeholder="e.g. Client doesn\'t want it">' +
        '<span class="error" data-werr hidden>A reason is needed.</span></div>' : "");
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button>' + (waive ? '<button class="btn" data-wv>Waive</button>' : "") +
      '<button class="btn btn-primary" data-save' + (ok ? "" : ' disabled title="Out of stock"') + ">Issue item</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      st.qty -= line.qty; line.status = "Issued";
      D.stockMoves.push({ itemId: itemId, branchId: p.branchId, qty: -line.qty, at: new Date().toISOString(), by: App.me().id, note: "Free with " + p.membership.package + " · " + p.name });
      p.freeItemsReceived = (p.freeItemsReceived || []).concat(itemId);
      App.addTimeline(p.id, "milestone", line.name + " given (free with " + p.membership.package + ")");
      App.close(m.el); App.toast(line.name + " issued to " + p.name, "success"); App.dataChanged();
    };
    var wb = m.foot.querySelector("[data-wv]");
    if (wb) wb.onclick = function () {
      var box = m.body.querySelector("[data-waive]");
      if (box.hidden) { box.hidden = false; wb.textContent = "Confirm waive"; m.body.querySelector("#waiveWhy").focus(); return; }
      var why = m.body.querySelector("#waiveWhy").value.trim();
      if (!why) { m.body.querySelector("[data-werr]").hidden = false; return; }
      line.status = "Waived"; line.waiveReason = why; line.waivedBy = App.me().id;
      App.addTimeline(p.id, "milestone", "Free " + line.name + " waived · " + why);
      App.close(m.el); App.toast(line.name + " waived for " + p.name, ""); App.dataChanged();
    };
    App.openModal("issueModal");
  };

  // ---------- RIGHT: tabs ----------
  function tabsFor(p) {
    var t = [{ k: "timeline", t: "Timeline" }, { k: "tasks", t: "Tasks", n: tasksOf(p).filter(function (x) { return x.status === "Open"; }).length },
      { k: "details", t: "Details" }, { k: "docs", t: "Docs", n: docsOf(p).length }];
    if (isClient(p)) t.push({ k: "membership", t: "Plans" });   // #139 (was "Packages", #138 C): key stays "membership" (deep links)
    // #164 Part 22: Transactions (every money entry) + Items (key fob, free items, accessories). Plans = packages only.
    if (isClient(p) && App.Txn) t.push({ k: "txn", t: "Transactions" }, { k: "items", t: "Items" });
    if (isClient(p) && App.Assessment) { var ar = App.Assessment.open(p); t.push({ k: "assessment", t: "Assessment", dot: !!ar && (ar.status === "Due" || App.Assessment.overdue(ar)) }); }   // #178
    return t;
  }
  function right(p, ro) {
    if (S.tab === "membership" && S.pkg === "corp") { S.tab = "items"; S.pkg = "all"; }   // #164: old deep links to Plans › Corporate open the Items tab
    var tabs = ro ? tabsFor(p).filter(function (t) { return t.k === "timeline"; }) : tabsFor(p);
    if (!tabs.some(function (t) { return t.k === S.tab; })) S.tab = "timeline";
    var html = '<div class="tabs pd-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button class="tab' + (t.k === S.tab ? " active" : "") + '" role="tab" aria-selected="' + (t.k === S.tab) + '" data-tab-k="' + t.k + '">' +
        t.t + (t.n ? ' <span class="tab-count">' + t.n + "</span>" : "") + (t.dot ? '<span class="tab-dot" data-tab-dot aria-label="due"></span>' : "") + "</button>";
    }).join("") + "</div>";
    var panel = { timeline: timelinePanel, tasks: tasksPanel, details: detailsPanel, docs: docsPanel, membership: membershipPanel, txn: txnPanel, items: itemsPanel, assessment: assessPanel }[S.tab](p);
    var flush = S.tab === "assessment";   // #178: form / past view = bars attached top and bottom, only the middle scrolls
    return html + '<div class="pd-scroll' + (flush ? " pd-scroll-flush" : "") + '" role="tabpanel">' + panel + "</div>";   // #172 C3: no composer; the timeline gets the full height
  }

  // ---------- Timeline (#137 D) ----------
  // One entry = time · round icon coloured by kind · one box: "Name ROLE" + the action, details on the 2nd line.
  // Colours: blue follow-up · violet PT / trial · green sale / message · amber note · grey owner / system · red lost.
  var FILTERS = [["all", "All"], ["followups", "Follow-ups"], ["notes", "Notes"], ["whatsapp", "WhatsApp"], ["milestones", "Milestones"]];
  var ROLE_ORDER = ["SE", "SM", "MXM", "TR", "CM", "RM", "CEO", "FIN", "System"];
  var TYPE_NAME = { blue: "Follow-up", violet: "PT / trial", green: "Sale / message", amber: "Note", grey: "Owner / system", red: "Lost" };
  var LEGEND = [["blue", "Follow-up"], ["violet", "PT / trial"], ["green", "Sale / message"], ["amber", "Note"], ["grey", "Owner / system"], ["red", "Lost"]];
  function events(p) {
    var ev = [];
    if (p.synced) ev.push({ at: p.createdAt, kind: "milestone", by: null, text: "Lead synced from Meta · " + p.source });
    else ev.push({ at: p.createdAt, kind: "milestone", by: p.createdByUserId || null, text: (p.createdByUserId ? "created this lead" : "Lead created at the front desk") + " · " + p.source });
    D.timeline.forEach(function (t) { if (t.personId === p.id) ev.push(t); });
    var sys = {};
    D.followUps.forEach(function (f) {
      if (f.personId !== p.id) return;
      var planned = App.fmtDay(App.dueIso(f)).replace(/^\w+, /, "");
      if (f.status === "Done") ev.push({ at: f.doneAt || App.dueIso(f), kind: "followup", fu: f, parts: App.Followup.doneParts(f), by: f.doneByUserId || App.fuAssignee(f) });
      if (f.status === "Cancelled") ev.push({ at: f.cancelledAt || App.dueIso(f), kind: "cancelled", by: f.cancelledByUserId || App.fuAssignee(f),
        text: "cancelled the " + f.type + " planned " + planned + " · Reason: " + (f.cancelReason || "Not set yet") });
      if (f.status === "Closed") ev.push({ at: f.closedAt, kind: "cancelled", by: f.closedByUserId,
        text: "closed " + App.userTag(App.fuAssignee(f)) + "'s " + f.type + " planned " + planned + " · Reason: " + (f.closeReason || "Not set yet") });
      if (f.status === "Closed by system") {   // ONE line per batch (#137 C)
        var k = String(f.closedAt || "").slice(0, 16) + "|" + f.closeReason;
        if (!sys[k]) { sys[k] = { at: f.closedAt || App.dueIso(f), kind: "sysclose", by: null, fus: [], reason: f.closeReason }; ev.push(sys[k]); }
        sys[k].fus.push(f);
      }
    });
    ev.forEach(function (e) {
      if (e.kind !== "sysclose") return;
      e.text = "System closed " + e.fus.length + " follow-up" + (e.fus.length === 1 ? "" : "s") + " · because " + String(e.reason || "").toLowerCase().replace(/ \(inactive\)/, " (no follow-up for too long)") +
        " · " + e.fus.map(function (f) { return f.type + " " + App.fmtDay(App.dueIso(f)).replace(/^\w+, /, ""); }).join(", ");
    });
    return ev.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
  }
  function dayLabel(iso) {
    var d = App.daysFromToday(iso);
    return d === 0 ? "Today" : d === -1 ? "Yesterday" : new Date(iso).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
  }
  // Kind -> colour, icon and filter chip.
  function cat(e) {
    if (e.kind === "followup") return { c: "blue", ic: "phone", f: "followups" };
    if (e.kind === "cancelled") return { c: "blue", ic: "x", f: "followups" };
    if (e.kind === "sysclose") return { c: "grey", ic: "x", f: "followups" };
    if (e.kind === "note") return { c: "amber", ic: "note", f: "notes" };
    if (e.kind === "whatsapp") return { c: "green", ic: "message", f: "whatsapp" };
    var t = e.text || "";
    if (/Marked as Lost|marked as Lost/.test(t)) return { c: "red", ic: "flag", f: "milestones" };
    if (/^(Converted|Payment |Renewed|Bought|Sold)|· Converted$/.test(t)) return { c: "green", ic: "check", f: "milestones" };
    if (/trial|Assessment|quote|PT /i.test(t)) return { c: "violet", ic: "calendar", f: "milestones" };
    if (e.change || e.handover || /owner|own this|Moved |moved |Taken|Released|Re-opened/i.test(t)) return { c: "grey", ic: "swap", f: "milestones" };
    return { c: "grey", ic: "flag", f: "milestones" };
  }
  function roleOf(e) { var u = e.by && App.byId(D.users, e.by); return u ? App.roleShort(u) : "System"; }
  function byKey(e) { var u = e.by && App.byId(D.users, e.by); return u ? u.id : "system"; }
  function who(by) {
    var u = by && App.byId(D.users, by);
    return u ? '<strong class="tl-name">' + esc(App.firstName(u)) + '</strong> <span class="role-tag">' + esc(App.roleShort(u)) + "</span>"
      : '<strong class="tl-name">System</strong>';
  }
  // "Priya noted: x" -> "noted" + x below; "Re-opened by Priya Sharma" -> "re-opened". The name is never repeated.
  var VERBISH = /^(sent|set|took|made|gave|sold|paid|bought|asked|noted|logged|booked|changed|moved|marked|re-opened|converted|approved|rejected|cancelled|closed|created|started|requested|added|edited|released|renewed|collected|issued|assigned|picked|returned)\b/i;
  function sentence(e) {
    var u = e.by && App.byId(D.users, e.by), t = String(e.text || "");
    var names = u ? [u.name, App.firstName(u)] : ["System"];
    names.forEach(function (n) { if (t.indexOf(n + " ") === 0) t = t.slice(n.length + 1); });
    if (u) t = t.replace(new RegExp(" by (" + u.name + "|" + App.firstName(u) + ")(?= ·|$)"), "");
    var br = /^\(([^)]*)\) /.exec(t); if (br) t = t.slice(br[0].length) + " · from " + br[1];
    t = t.replace(/^(PT trial #\d+) · (Converted|No sale)/, "closed $1 · $2").replace(/^Payment (₹[\d,.]+) received/, "received $1");   // "Priya (Sec 31) added …" -> "added … · from Sec 31"
    var c = (e.kind === "note" || e.kind === "whatsapp") && /^(noted|wrote|sent|messaged)\b/i.test(t) ? t.indexOf(": ") : -1;   // "noted: x" -> x below
    var i = c >= 0 ? c : t.indexOf(" · "), act = i < 0 ? t : t.slice(0, i), rest = i < 0 ? "" : t.slice(i + (c >= 0 ? 2 : 3));
    if (VERBISH.test(act)) join = " " + esc(act.charAt(0).toLowerCase() + act.slice(1)); else join = '<span class="tl-sep"> · </span>' + esc(act);
    return { head: join, rest: rest, quote: c >= 0 };
  }
  var CHANGE_WHY = { Assigned: "assigned", Taken: "took the lead", Reopened: "re-opened", TransferPick: "picked after a branch move",
    CrossBranch: "cross-branch", BulkChange: "bulk change", askOwn: "Ask to own · approved", AskToOwn: "Ask to own · approved" };
  var CHANGE_ITEMS = { move: "moved to the new owner", close: "closed, 1 new follow-up for the new owner", keep: "kept with the old owner" };
  function fuNoLine(f) {
    var no = S.fuNo && S.fuNo[f.id], late = Math.round((App.startOfDay(new Date(f.doneAt)) - App.startOfDay(new Date(App.dueIso(f)))) / 86400000);
    return (no ? ordinal(no) + " follow-up · " : "") + "planned " + App.fmtDay(App.dueIso(f)).replace(/^\w+, /, "") + " · " +
      (late > 0 ? "done " + late + (late === 1 ? " day" : " days") + " late" : "done on time");
  }
  function entryBox(e) {
    if (e.parts) {
      var d = e.parts, f = e.fu, o = App.FU.outcomeOf(f), tone = (OUTCOME_BADGE[d.outcome] || "");
      return '<div class="tl2-head">' + who(e.by) + " " + esc(d.verb) + (d.verb === "couldn't call" ? "" : '<span class="tl-sep"> · </span><span class="badge ' + tone + '">' + esc(d.outcome) + "</span>") + "</div>" +
        '<div class="tl2-sub">' + esc(f.type) + " · " + esc(fuNoLine(f)) + "</div>" +
        (f.outcomeNote ? (d.reasonText ? '<div class="tl2-sub" data-reason>Reason: ' + esc(f.outcomeNote) + "</div>" : '<div class="tl-quote">' + esc(f.outcomeNote) + "</div>") : "") +
        (d.next ? '<div class="tl2-next" data-next-kind="' + d.next.kind + '">' + icon(d.next.kind === "reschedule" ? "refresh" : "chevron-right", "ico-sm") + esc(d.next.text) + "</div>" : "") +
        (d.noNext ? '<div class="tl2-next" data-next-kind="none">' + icon("info", "ico-sm") + esc(d.noNext) + "</div>" : "");
    }
    if (e.change) {
      var c = e.change, u = App.byId(D.users, e.by);
      var verb = c.from ? "changed the owner" + (c.bulk ? " of " + c.bulk + " leads" : "") : "set the owner";
      return '<div class="tl2-head">' + who(e.by) + " " + esc(verb) + "</div>" +
        '<div class="tl2-sub">' + esc(c.from ? App.userTag(c.from) + " → " : "") + esc(App.userTag(c.to)) + " · " + esc(CHANGE_WHY[c.reason] || c.reason || "changed") +
        (c.choice ? " · open items " + esc(CHANGE_ITEMS[c.choice] || c.choice) : "") + (c.moved ? " · moved " + esc(App.branchName(c.moved.from)) + " → " + esc(App.branchName(c.moved.to)) : "") + "</div>";
    }
    var x = sentence(e);
    return '<div class="tl2-head' + (e.struck ? " struck" : "") + '">' + who(e.by) + x.head + "</div>" +
      (x.rest ? (x.quote ? '<div class="tl-quote">' + esc(x.rest) + "</div>" : '<div class="tl2-sub">' + esc(x.rest) + "</div>") : "");
  }
  function timelinePanel(p) {
    var upcoming = D.followUps.filter(function (f) { return f.personId === p.id && f.status === "Open"; })
      .sort(function (a, b) { return new Date(App.dueIso(a)) - new Date(App.dueIso(b)); });
    var all = events(p);
    // Follow-up numbers: 1st = the first one, by due date, counting done and open ones (cancelled / closed are not attempts).
    S.fuNo = {};
    D.followUps.filter(function (f) { return f.personId === p.id && (f.status === "Done" || f.status === "Open"); })
      .sort(function (a, b) { return new Date(App.dueIso(a)) - new Date(App.dueIso(b)); })
      .forEach(function (f, i) { S.fuNo[f.id] = i + 1; });
    var count = function (k) { return all.filter(function (e) { return k === "all" || cat(e).f === k; }).length + (k === "all" || k === "followups" ? upcoming.length : 0); };
    // #172 C4: ONE searchable "People" dropdown next to Milestones: the people who made entries on THIS profile (name · role).
    var ppl = [], seen = {};
    all.forEach(function (e) { var k = byKey(e); if (!seen[k]) { seen[k] = 1; ppl.push(k); } });
    if (S.role && ppl.indexOf(S.role) < 0) S.role = "";
    var html = '<div class="chips tl-filters" role="group" aria-label="Filter timeline">' + FILTERS.map(function (f) {
      var dot = { followups: "blue", notes: "amber", whatsapp: "green", milestones: "grey" }[f[0]];   // #178: the meaning sits on the chip (no legend line)
      return '<button class="chip' + (S.filter === f[0] ? " selected" : "") + '" aria-pressed="' + (S.filter === f[0]) + '" data-tl-filter="' + f[0] + '">' + (dot ? '<span class="tl-dot c-' + dot + '" aria-hidden="true"></span>' : "") + f[1] +
        ' <span class="chip-count">' + count(f[0]) + "</span></button>";
    }).join("") +
      '<span class="tl-people" data-tl-people><select class="input" data-tl-person data-search data-below aria-label="Entries by"><option value="">Everyone</option>' +
        ppl.sort(function (a, b) { return a === "system" ? 1 : b === "system" ? -1 : App.userName(a).localeCompare(App.userName(b)); }).map(function (k) {
          var u = k !== "system" && App.byId(D.users, k);
          return '<option value="' + k + '"' + (S.role === k ? " selected" : "") + ">" + esc(u ? u.name + " · " + App.roleShort(u) : "System") + "</option>";
        }).join("") + "</select></span></div>";
    // Open follow-ups pinned on top: assignee = Log outcome + Cancel; CM / RM / CEO on someone else's = Close. No overdue badge here.
    if (upcoming.length && (S.filter === "all" || S.filter === "followups") && !S.role) {
      html += '<div class="tl-group-label">Open follow-ups</div>' + upcoming.map(function (f) {
        var mine = App.Followup.isAssignee(f), close = App.Followup.canClose(f);
        return '<div class="tl-item tl-upcoming" data-open-fu="' + f.id + '"><span class="tl2-ico c-blue">' + icon("clock", "ico-sm") + "</span>" +
          '<div class="tl-main"><div><span class="tl-num">' + ordinal(S.fuNo[f.id]) + "</span> <strong>" + esc(App.fuShow(f).type) + "</strong>" + (App.fuShow(f).system ? " · " + esc(App.fuShow(f).reason) : "") + " · due " + esc(App.fmtDue(f)) + "</div>" +
          '<div class="cell-sub">For ' + esc(App.userTag(App.fuAssignee(f))) + (f.bySystem ? " · made by the system" : "") + (f.note ? " · " + esc(f.note) : "") + "</div></div>" +
          '<div class="tl-actions">' + (mine ? '<button class="btn btn-sm btn-primary" data-pd="outcome" data-f="' + f.id + '">Log outcome</button>' +
            '<button class="btn btn-sm btn-ghost" data-pd="cancelfu" data-f="' + f.id + '">Cancel</button>' : "") +
            (close ? '<button class="btn btn-sm" data-pd="closefu" data-f="' + f.id + '">Close</button>' : "") + "</div></div>";
      }).join("");
    }
    var list = all.filter(function (e) { return (S.filter === "all" || cat(e).f === S.filter) && (!S.role || byKey(e) === S.role); });
    if (!list.length) return html + '<div class="state">' + (S.filter === "all" && !S.role ? "No history yet." : "Nothing here yet.") + " Use Note above to add one.</div>";
    var last = "", rows = "";
    list.forEach(function (e) {
      var lab = dayLabel(e.at), k = cat(e);
      if (lab !== last) { rows += '<li class="tl2-day"><span></span><span class="tl2-rail"></span><span class="tl-group-label">' + esc(lab) + "</span></li>"; last = lab; }
      rows += '<li class="tl2-item" data-kind="' + k.c + '"><span class="tl2-time">' + esc(App.fmtTime(e.at)) + "</span>" +
        '<span class="tl2-rail"><span class="tl2-ico c-' + k.c + '" tabindex="0" data-tip="' + esc(TYPE_NAME[k.c] || "Entry") + '">' + icon(k.ic, "ico-sm") + "</span></span>" +
        '<div class="tl2-box">' + entryBox(e) + "</div></li>";
    });
    return html + '<ol class="tl2">' + rows + "</ol>";   // #178: legend line removed; colours explained on the chips and the icon tooltips
  }
  function legend() {
    return '<div class="tl-legend" aria-label="Colour legend">' + LEGEND.map(function (l) { return '<span><span class="tl-dot c-' + l[0] + '"></span>' + l[1] + "</span>"; }).join("") + "</div>";
  }
  // Outcome badge colour: status = colour + the outcome words (never colour alone).
  var OUTCOME_BADGE = { "Interested": "badge-success", "Will visit": "badge-success", "Will pay on date": "badge-success", "Call later": "badge-warning",
    "No answer": "badge-warning", "Couldn't call": "badge-warning", "Not interested": "badge-danger" };
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  // A trial's tag in NEXT STEP (#136 E): a PT trial names its assessment ("PT trial #1"); a membership trial its approval.
  function trialTag(p, t) {
    if (t.type === "PT") { var a = App.Assess.list(p).filter(function (x) { return x.trial === t; })[0]; return a ? a.label : "PT trial"; }
    return t.approval === "Not needed" ? "" : t.approval === "Approved" ? "Approved" : t.approval === "Rejected" ? "Rejected" : t.approval === "No approver available" ? "No approver available" : "Approval pending";
  }

  // #172 C3: the composer under the timeline is gone: Note / Follow-up are buttons in the action row (App.addNote, App.Followup.openAdd).

  // ---------- #178 Assessment tab (clients): list -> form / read-only view in the same tab area ----------
  function asNo(p, r) { return App.Assessment.list(p).indexOf(r) + 1; }
  function asTail(r) { var AS = App.Assessment, left = AS.daysLeft(r); return left < 0 ? "overdue " + (-left) + (left === -1 ? " day" : " days") : left === 0 ? "last day today" : left + (left === 1 ? " day left" : " days left"); }
  function asMeta(r) {
    return "Due " + App.fmtIsoDate(r.dueDate).replace(/ \d{4}$/, "") + " · finish by " + App.fmtIsoDate(App.Assessment.windowEnd(r)).replace(/ \d{4}$/, "") + " · " +
      (r.trainerUserId ? "trainer " + App.firstName(App.byId(D.users, r.trainerUserId)) : "trainer not set");
  }
  function asDelta(r, prev) {
    var n = r.numbers || {}, o = (prev && prev.numbers) || {}, out = [];
    [["weight", "weight", " kg"], ["fat", "body fat", "%"]].forEach(function (x) {
      if (n[x[0]] == null) return; out.push(x[1] + " " + (o[x[0]] != null ? o[x[0]] + " → " : "") + n[x[0]] + x[2]);
    });
    return out.join(" · ");
  }
  function closedDate(r) { return App.fmtIsoDate(new Date(r.closedAt).toISOString().slice(0, 10)); }
  function assessPanel(p) {
    var AS = App.Assessment, all = AS.list(p);
    if (S.asView && S.asView.mode === "form") return '<div class="as-tab" data-as-tab="form" id="asMode"></div>';
    if (S.asView && S.asView.mode === "view") return asView(p, App.byId(D.assessments, S.asView.id));
    var cur = AS.open(p), past = all.filter(function (r) { return r.status === "Closed"; }).slice().reverse();
    var html = '<div class="as-tab" data-as-tab="list"><div class="as-subhead"><span class="muted as-tab-line">Every ' + (App.setting("assessEveryDays") || 45) + " days · this client's assessments</span></div><div class=\"as-tab-body as-list-body\">";
    if (cur) {
      var can = AS.canWork(cur);
      html += '<div class="card as-item as-current" data-as-item="' + cur.id + '"><div class="as-item-main"><strong>Assessment #' + asNo(p, cur) + " · due " + esc(App.fmtIsoDate(cur.dueDate)) + "</strong>" +
        '<span class="cell-sub' + (AS.overdue(cur) ? " text-danger" : "") + '">Finish by ' + esc(App.fmtIsoDate(AS.windowEnd(cur)).replace(/ \d{4}$/, "")) + " · " + (cur.trainerUserId ? "trainer " + esc(App.firstName(App.byId(D.users, cur.trainerUserId))) : "trainer not set") + " · " + esc(asTail(cur)) + "</span></div>" +
        '<span class="stack">' + AS.badge(cur) + AS.reviewChip(cur) + (can ? '<button class="btn btn-sm btn-primary" data-as-open="' + cur.id + '">' + (cur.status === "Due" ? "Start" : "Continue") + "</button>" : '<button class="btn btn-sm" data-as-view="' + cur.id + '">View</button>') + "</span></div>";
    }
    past.forEach(function (r) {
      var o = AS.outcome(r.outcome), prev = all[all.indexOf(r) - 1];
      html += '<button type="button" class="card as-item as-past" data-as-view="' + r.id + '"><span class="as-item-main"><strong>Assessment #' + asNo(p, r) + " · " + esc(closedDate(r)) + "</strong>" +
        '<span class="cell-sub">' + esc([r.trainerUserId ? App.firstName(App.byId(D.users, r.trainerUserId)) : null, asDelta(r, prev)].filter(Boolean).join(" · ") || "No numbers saved") + "</span></span>" +
        '<span class="stack"><span class="badge badge-success">' + esc(o ? o.name : "Closed") + "</span>" + icon("chevron-right", "ico-sm") + "</span></button>";
    });
    if (!cur && !past.length) html += '<div class="state"><h3>No assessments yet</h3><p class="muted">The system opens one on the join date, then every ' + (App.setting("assessEveryDays") || 45) + " days.</p></div>";
    return html + "</div></div>";
  }
  function asSubhead(title, chips, meta) {
    return '<div class="as-subhead"><button class="btn btn-sm dm-back" data-as-back>' + icon("chevron-left", "ico-sm") + "<span>Back to assessment list</span></button>" +
      '<strong class="as-subtitle" data-as-subtitle data-dm-title>' + esc(title) + "</strong>" + chips + '<span class="as-meta muted" data-as-meta>' + esc(meta || "") + "</span></div>";
  }
  function asView(p, r) {
    var AS = App.Assessment, o = AS.outcome(r.outcome), n = r.numbers || {}, closed = r.status === "Closed";
    var nums = [["height", "Height", "cm"], ["weight", "Weight", "kg"], ["fat", "Body fat", "%"], ["muscle", "Muscle / lean mass", "kg"], ["visceral", "Visceral fat", "level"], ["waist", "Waist", "cm"]]
      .filter(function (x) { return n[x[0]] != null; });
    var forms = D.assessForms.filter(function (f) { return r.forms && r.forms[f.id]; });
    return '<div class="as-tab" data-as-tab="view">' + asSubhead("Assessment #" + asNo(p, r) + " · " + (closed ? closedDate(r) : App.fmtIsoDate(r.dueDate)),
        (closed ? '<span class="badge badge-success">' + esc(o ? o.name : "Closed") + "</span>" : AS.badge(r)) + '<span class="badge" data-as-ro>Read only</span>', closed ? (r.trainerUserId ? "Trainer " + App.userName(r.trainerUserId) : "") : asMeta(r)) +
      '<div class="as-tab-body"><div class="as-cards">' +
        '<section class="card wm-sec" data-as-nums><h4 class="wm-sec-title">Numbers</h4>' + (nums.length ? '<dl class="wm-kv">' + nums.map(function (x) { return "<dt>" + x[1] + "</dt><dd>" + esc(n[x[0]]) + " " + x[2] + "</dd>"; }).join("") + "</dl>" : '<p class="muted">No numbers saved.</p>') + "</section>" +
        '<section class="card wm-sec" data-as-notes><h4 class="wm-sec-title">Forms and notes</h4><dl class="wm-kv"><dt>Forms</dt><dd>' + (forms.length ? esc(forms.map(function (f) { return f.name; }).join(", ")) : "None uploaded") + "</dd>" +
          "<dt>Doctor clearance</dt><dd>" + esc(App.empty(r.doctor, "Not set")) + "</dd><dt>Goal</dt><dd>" + esc(App.empty(r.goal, "—")) + "</dd><dt>Strengths</dt><dd>" + esc(App.empty(r.strengths, "—")) + "</dd>" +
          "<dt>Weak points</dt><dd>" + esc(App.empty(r.weak, "—")) + "</dd>" + (closed ? "<dt>Outcome note</dt><dd>" + esc(App.empty(r.outcomeNote, "—")) + "</dd><dt>Closed by</dt><dd>" + esc(App.userTag(r.closedBy)) + "</dd>" : "") + "</dl></section>" +
      "</div></div></div>";
  }
  // The form (the same step wizard) inside the tab: sub-header + stages + step message + section cards side by side + footer.
  function mountAssess(p) {
    var host = drawer.querySelector("[data-as-tab=form]"); if (!host) return;
    var AS = App.Assessment, r = App.byId(D.assessments, S.asView.id);
    host.innerHTML = asSubhead("Assessment #" + asNo(p, r), (AS.overdue(r) ? '<span class="badge badge-danger" data-as-overdue>Overdue · ' + esc(asTail(r).replace("overdue ", "")) + "</span>" : AS.badge(r)), asMeta(r)) +
      '<div class="as-tab-body" data-as-body></div><div class="as-tab-foot" data-as-foot></div>';
    App.fillIcons(host);
    var title = host.querySelector("[data-as-subtitle]"), body = host.querySelector("[data-as-body]"), foot = host.querySelector("[data-as-foot]");
    var chipHtml = function () { return AS.overdue(r) ? '<span class="badge badge-danger" data-as-overdue>Overdue · ' + esc(asTail(r).replace("overdue ", "")) + "</span>" : AS.badge(r) + AS.reviewChip(r); };
    var box = { title: title, body: body, foot: foot, backLabel: "Back to assessment list",
      onDraw: function () {   // the sub-header follows every step (status chip, trainer, finish by)
        var sh = host.querySelector(".as-subhead"), m = sh.querySelector("[data-as-meta]");
        Array.prototype.forEach.call(sh.querySelectorAll(":scope > .badge"), function (b) { b.remove(); });
        title.insertAdjacentHTML("afterend", chipHtml()); m.textContent = asMeta(r);
      },
      exit: function () { S.asView = null; render(); },
      success: function (o) {
        body.innerHTML = App.successCard(o); var nx = o.next || [];
        foot.innerHTML = '<span></span><span class="stack"><button class="btn' + (nx.length ? "" : " btn-primary") + '" data-as-back data-asw="done">Back to assessment list</button>' + nx.map(function (b, i) { return '<button class="btn btn-primary" data-ok-next="' + i + '">' + esc(b.label) + "</button>"; }).join("") + "</span>";
        Array.prototype.forEach.call(foot.querySelectorAll("[data-ok-next]"), function (b) { b.onclick = function () { nx[+b.dataset.okNext].act(); }; });
      } };
    AS.wizard(r.id, { box: box, inTab: true, titlePrefix: "Assessment #" + asNo(p, r) });
  }

  // ---------- Tasks ----------
  function tasksOf(p) { return D.workTasks.filter(function (t) { return t.personId === p.id; }); }
  function taskStatus(t) {
    if (t.status === "Open" && App.daysFromToday(t.dueAt) < 0) return { b: "badge-danger", t: "Overdue" };
    return { Open: { b: "badge-info", t: "Open" }, Done: { b: "badge-success", t: "Done" }, Cancelled: { b: "", t: "Cancelled" },
      "Closed by system": { b: "", t: "Closed by system" + (t.closeReason ? " · " + t.closeReason : "") } }[t.status] || { b: "", t: t.status };
  }
  function tasksPanel(p) {
    var list = tasksOf(p).sort(function (a, b) { return (a.status === "Open" ? 0 : 1) - (b.status === "Open" ? 0 : 1) || new Date(App.dueIso(a)) - new Date(App.dueIso(b)); });
    // #165: every task linked to this person: the Onboarding master task (5 sub-tasks), manual tasks and system tasks. Follow-ups stay in Timeline.
    var html = '<div class="panel-head"><span class="muted">All tasks linked to ' + esc(p.name.split(" ")[0]) + " · follow-ups are in the Timeline</span>" +
      '<button class="btn btn-sm" data-pd="task">' + icon("plus") + "Task</button></div>";
    html += workCards(p);   // #169: Next step, PT trial and Assessment cards moved here from the left column
    html += App.Onboarding ? App.Onboarding.taskRow(p) : "";   // #162: one Onboarding row, expand for the sub-tasks
    if (!list.length) return html + (App.Onboarding && App.Onboarding.has(p) ? "" : '<div class="state">No tasks yet.</div>');
    var pri = { Critical: "badge-danger", High: "badge-warning", Medium: "badge-info", Low: "" };
    return html + list.map(function (t) {
      var s = taskStatus(t);
      return '<div class="task-row' + (t.status !== "Open" ? " is-closed" : "") + '"><div class="tl-main"><div class="cell-title' + (t.status === "Cancelled" ? " struck" : "") + '">' + esc(t.title) + "</div>" +
        '<div class="cell-sub">Due ' + esc(App.fmtWhen(t.dueAt)) + " · " + esc(App.userName(t.assignedUserId)) + (t.note ? " · " + esc(t.note) : "") + "</div></div>" +
        '<div class="stack"><span class="badge" data-task-src>' + (t.system || t.createdByUserId === null ? "System" : "Manual") + '</span><span class="badge ' + pri[t.priority] + '">' + esc(t.priority) + '</span><span class="badge ' + s.b + '">' + s.t + "</span></div></div>";
    }).join("");
  }

  // ---------- Details (view + edit) ----------
  function kv(label, val) { return "<dt>" + label + "</dt><dd>" + esc(App.empty(val, "Not set yet")) + "</dd>"; }
  function detailsPanel(p) {
    var client = isClient(p);
    if (!S.editing) {
      return '<div class="panel-head"><span class="muted">' + (client ? "Client" : "Lead") + ' details</span>' +
        (App.canEditDetails(p) ? '<button class="btn btn-sm" data-pd="edit">' + icon("edit") + "Edit</button>" : '<span class="hint" data-no-edit>View only · editing needs Edit client details</span>') + "</div>" +
        '<h4 class="sec-title">Contact</h4><dl class="kv kv-wide">' +
          kv("Name", p.name) + kv("Mobile", p.cc + " " + p.mobile) + kv("Email", p.email) + kv("Gender", p.gender) +
          kv("Birth date", p.birthDate && App.fmtIsoDate(p.birthDate)) + (client ? kv("FF ID", p.ffId) : "") + "</dl>" +
        '<h4 class="sec-title">' + (client ? "Lead history" : "Lead info") + '</h4><dl class="kv kv-wide">' +
          kv("Stage", p.stage) + (isLost(p) ? kv("Lost reason", p.lostReason) : "") + kv("Temperature", p.temperature) + kv("Source", p.source) +
          kv("Inquiry type", p.inquiryType) + (App.Src.hasCampaigns(p.source) || p.campaign ? kv("Campaign", p.campaign) : "") +
          (App.Src.isReferral(p.source) ? kv("Referred by", p.referredBy) : "") + kv("Owner", p.ownerUserId && App.userName(p.ownerUserId)) +
          kv("Branch", App.branchName(p.branchId)) + kv("Remarks", p.remarks) + kv("External ID", p.externalId) + "</dl>" +
        (client ? '<h4 class="sec-title">Client</h4><dl class="kv kv-wide">' + kv("Client no", p.clientNo) + kv("Home branch", App.branchName(p.homeBranchId)) +
          kv("Joined", p.joinedAt && App.fmtDate(p.joinedAt)) + kv("Key fob", p.keyFob) + kv("Photo", p.photo) + "</dl>" : "") +
        '<h4 class="sec-title">System</h4><dl class="kv kv-wide">' + kv("Created", App.formatDate(p.createdAt)) + kv("Last activity", App.formatDate(p.lastActivityAt)) + "</dl>";
    }
    function opt(list, v, empty) {
      return (empty ? '<option value="">Not set yet</option>' : "") + list.map(function (o) { return "<option" + (o === v ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("");
    }
    var stageEditable = !client && !isLost(p);
    // Edit locks (#134): Mobile, Source group and Inquiry type locked (grid row leads.editLocked may change them, reason required);
    // Email / Gender / Birth date are fill-once (editable only while empty). A disabled fieldset disables everything inside.
    var lk = App.canEditLocked(), lock = function (html) { return '<fieldset class="lock-fs" data-lock' + (lk ? "" : " disabled") + ">" + html + "</fieldset>"; };
    var once = function (k, html) { return '<fieldset class="lock-fs" data-once="' + k + '"' + (p[k] && !lk ? " disabled" : "") + ">" + html + "</fieldset>"; };
    var onceHint = function (k, emptyHint) { return !p[k] ? emptyHint : lk ? "Filled once · you may change it (reason required)." : "Filled once · ask a manager to change."; };
    var lockHint = lk ? "Locked field: you may change it (reason required)." : "Locked after creation. Ask a Club Manager.";
    return '<div class="panel-head"><span class="muted">Editing details</span></div>' +
      '<form class="details-form" data-details novalidate>' +
        '<div class="grid grid-2">' +
          fld("Name", '<input class="input" name="name" value="' + esc(p.name) + '">', true) +
          lock(fld("Mobile", '<div class="row row-tight"><select class="input cc" name="cc" data-no-highlight aria-label="Country code">' + opt(L.countryCodes, p.cc) +
            '</select><input class="input" name="mobile" value="' + esc(p.mobile) + '" inputmode="tel"></div>', true, "Unique across all branches. " + lockHint)) +
          once("email", fld("Email", '<input class="input" name="email" type="email" value="' + esc(p.email || "") + '">', false, onceHint("email", "Unique across all branches. Can be filled once."))) +
          once("gender", fld("Gender", '<select class="input" name="gender">' + opt(L.genders, p.gender, true) + "</select>", false, onceHint("gender", "Can be filled once."))) +
          once("birthDate", fld("Birth date", '<input class="input" name="birthDate" type="date" value="' + esc(p.birthDate || "") + '">', false, onceHint("birthDate", "Can be filled once."))) +
          // FF ID (#127): not on leads (only in Convert and on clients); client = read-only (#126).
          (client ? fld("FF ID", '<div class="ro-val" data-ff-ro>' + esc(App.empty(p.ffId, "Not set yet")) + "</div>", false, "Read-only. Added once from Membership (Add FF ID).") : "") +
          lock(fld("Source", '<select class="input" name="source">' + opt(App.sourcesFor(p.branchId).concat(p.source && App.sourcesFor(p.branchId).indexOf(p.source) < 0 ? [p.source] : []), p.source) + "</select>", true, p.source && App.sourcesFor(p.branchId).indexOf(p.source) < 0 ? "Not used at this branch. Change it to pick from " + App.branchName(p.branchId) + "'s sources." : "Only sources for " + App.branchName(p.branchId) + ".")) +
          fld("Temperature", '<select class="input" name="temperature">' + opt(L.temperatures, p.temperature) + "</select>", true) +
          (stageEditable ? fld("Stage", '<select class="input" name="stage"' + (App.Trial.anyRunning(p) ? " disabled" : "") + ">" + opt(p.stage === "Trial" ? ["Trial"].concat(L.stageChoices) : L.stageChoices, p.stage) + "</select>", true,
            App.Trial.anyRunning(p) ? "Locked while a trial runs (Trial is set by Book trial). It unlocks when the trial ends." : "New / Contacted / Negotiation. Trial is set by Book trial; Converted and Lost by their own actions.") : "") +
          lock(fld("Inquiry type", '<select class="input" name="inquiryType">' + opt(L.inquiryTypes, p.inquiryType, true) + "</select>", true, "How they contacted us. " + lockHint)) +
          lock(App.Src.extraFields(p.source, { campaign: p.campaign, referredBy: p.referredBy, referredById: p.referredById }, "pd")) +
        "</div>" +
        (lk ? fld("Reason for changing locked fields", '<textarea class="input" name="lockReason" rows="2" placeholder="Needed only when you change Mobile, Source, Campaign, Referred by, Inquiry type or a filled Email / Gender / Birth date"></textarea>') : "") +
        fld("Remarks", '<textarea class="input" name="remarks" rows="2">' + esc(p.remarks || "") + "</textarea>") +
        '<div class="error form-error" data-derr hidden></div>' +
        '<div class="composer-foot"><button type="button" class="btn" data-pd="cancelEdit">Cancel</button><button type="button" class="btn btn-primary" data-pd="saveEdit">Save changes</button></div>' +
      "</form>";
  }
  function fld(label, ctl, req, hint) {
    return '<div class="field"><label>' + label + (req ? ' <span class="req">*</span>' : "") + "</label>" + ctl +
      (hint ? '<span class="hint">' + hint + "</span>" : "") + "</div>";
  }
  function saveDetails(p) {
    var f = drawer.querySelector("[data-details]"), v = {}, err = drawer.querySelector("[data-derr]");
    Array.prototype.forEach.call(f.elements, function (el) { if (el.name && !el.matches(":disabled")) v[el.name] = el.value.trim(); });   // locked / filled-once fields are skipped (#134)
    var lockReason = v.lockReason || ""; delete v.lockReason;
    f.querySelectorAll(".invalid").forEach(function (x) { x.classList.remove("invalid"); });
    function fail(name, msg) { var el = f.elements[name]; if (el) { el.classList.add("invalid"); el.focus(); } err.innerHTML = msg; err.hidden = false; }
    if (!v.name) return fail("name", "Name is required.");
    if (v.mobile != null && App.mobileDigits(v.mobile).length < 10) return fail("mobile", "Enter a 10-digit mobile number.");
    var e164 = v.mobile != null ? App.toE164(v.cc || p.cc, v.mobile) : p.phone, hit = v.mobile != null ? App.findByPhone(e164, p.id) : null;   // #118: E.164, staff numbers too
    if (hit) return fail("mobile", App.dupPhoneHtml(hit, 'data-pd="openDup"'));
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return fail("email", "Enter a valid email.");
    if (v.email && D.people.some(function (o) { return o.id !== p.id && (o.email || "").toLowerCase() === v.email.toLowerCase(); })) return fail("email", "This email is already used by another person.");
    if (v.inquiryType != null && !v.inquiryType) return fail("inquiryType", "Choose how they contacted us (Inquiry type).");   // #127
    if (v.source != null) {
      if (!App.Src.hasCampaigns(v.source)) v.campaign = "";
      if (!App.Src.isReferral(v.source)) { v.referredBy = ""; v.referredById = ""; }
      else if (!v.referredBy) return fail("referredBy", "Who referred them? Search a client or type a name.");
    }
    // #134: a change to a locked field needs a reason.
    var LOCKED = ["cc", "mobile", "source", "campaign", "referredBy", "referredById", "inquiryType"];
    // #136: a FILLED fill-once field (Email / Gender / Birth date) counts as locked: only leads.editLocked reaches it, with a reason.
    ["email", "gender", "birthDate"].forEach(function (k) { if (p[k]) LOCKED.push(k); });
    var lockedChanged = LOCKED.some(function (k) { return v[k] != null && (p[k] || "") !== (v[k] || ""); });
    if (lockedChanged && !lockReason) return fail("lockReason", "Give a reason for changing a locked field.");
    if (v.ffId && D.people.some(function (o) { return o.id !== p.id && o.ffId === v.ffId; })) return fail("ffId", "This FF ID is already used by another person.");
    p.phone = e164;   // stored E.164 (#118)
    var oldStage = p.stage, me1 = App.firstName(App.me());
    var labels = { name: "Name", cc: "Mobile", mobile: "Mobile", email: "Email", gender: "Gender", birthDate: "Birth date", ffId: "FF ID", source: "Source",
      temperature: "Temperature", stage: "Stage", inquiryType: "Inquiry type", campaign: "Campaign", remarks: "Remarks", referredBy: "Referred by", referredById: "Referred by" }, changed = [];
    // Every edit is logged field by field in the timeline (#134): "Priya changed Email: — → x".
    var oldMobile = p.cc + " " + p.mobile;
    Object.keys(v).forEach(function (k) {
      var nv = v[k] || null, ov = p[k] || null; if (ov === nv) return;
      p[k] = nv; if (changed.indexOf(labels[k]) > -1) return; changed.push(labels[k]);
      if (k === "referredById" || k === "stage") return;
      var from = k === "cc" || k === "mobile" ? oldMobile : ov, to = k === "cc" || k === "mobile" ? (v.cc || p.cc) + " " + (v.mobile || p.mobile) : nv;
      App.addTimeline(p.id, "note", me1 + " changed " + labels[k] + ": " + App.empty(from) + " → " + App.empty(to) + (LOCKED.indexOf(k) > -1 && lockReason ? " · reason: " + lockReason : ""));
    });
    S.editing = false;
    if (p.stage !== oldStage) App.Event.log(p.id, { type: "StageChanged", from: oldStage, to: p.stage, text: "Stage changed · " + oldStage + " → " + p.stage + " (" + App.firstName(App.me()) + ")" });   // #118
    if (changed.length) { App.toast("Details saved", "success"); App.dataChanged(); }
    else { App.toast("No changes", ""); render(); }
  }

  // ---------- Docs ----------
  // #171 Add-on 2 d: a document of a health type (Medical form) is private health data: only roles with healthForms.view see it.
  App.canSeeHealthDocs = function (p) { var v = App.can("healthForms.view"), u = App.me(); if (v === "All") return true; if (v === "Branch") return !!u && u.branchIds.indexOf(p.branchId) > -1; if (v === "Own") return !!(p.pt && p.pt.trainerUserId === (u || {}).id); return false; };
  App.isHealthDocType = function (name) { return D.docTypes.some(function (t) { return t.name === name && t.health; }); };
  App.docTypesFor = function (p) { var h = App.canSeeHealthDocs(p); return D.docTypes.filter(function (t) { return t.active && (h || !t.health); }); };
  function docsOf(p) { var h = App.canSeeHealthDocs(p); return D.docs.filter(function (d) { return d.personId === p.id && (h || !App.isHealthDocType(d.type)); }); }
  function hiddenDocs(p) { return App.canSeeHealthDocs(p) ? 0 : D.docs.filter(function (d) { return d.personId === p.id && App.isHealthDocType(d.type); }).length; }
  // #171 B5: upload a document from the onboarding item (modal over the Tasks tab); type limited to what the item still needs.
  App.uploadDoc = function (pid, itemId) {
    var p = App.byId(D.people, pid), it = itemId && App.byId(D.onboardItems, itemId), need = it && App.Onboarding ? App.Onboarding.missingTypes(p, it) : [];
    var types = App.docTypesFor(p).filter(function (t) { return !need.length || need.indexOf(t.name) > -1; }), m = App.makeModal("docUpModal");
    m.title.textContent = "Upload document · " + p.name;
    m.body.innerHTML = '<div class="field"><label for="docUpType">Document type <span class="req">*</span></label><select class="input in-md" id="docUpType">' + types.map(function (t) { return "<option>" + esc(t.name) + "</option>"; }).join("") + "</select>" +
      (need.length > 1 ? '<span class="hint">' + esc(it.name) + " ticks itself when " + esc(need.join(" and ")) + " are uploaded.</span>" : "") + "</div>" +
      '<p class="hint">Upload is a placeholder in the mockup: it adds a sample file.</p>';
    App.enhanceSelect(m.body.querySelector("#docUpType"));
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>' + icon("upload", "ico-sm") + "Upload</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      var type = m.body.querySelector("#docUpType").value;
      D.docs.push({ personId: p.id, type: type, name: type + " (placeholder).pdf", at: new Date().toISOString(), by: App.me().id });
      App.addTimeline(p.id, "milestone", type + " uploaded"); App.close(m.el); App.toast(type + " added (placeholder)", "success"); App.dataChanged();
    };
    App.openModal("docUpModal");
  };
  function docsPanel(p) {
    var list = docsOf(p);
    return '<div class="doc-upload"><div class="field"><label for="docType">Document type</label><select class="input" id="docType">' +
        App.docTypesFor(p).map(function (t) { return "<option>" + esc(t.name) + "</option>"; }).join("") + "</select></div>" +
        '<button class="btn" data-pd="upload">' + icon("upload") + "Choose file…</button></div>" +
      '<p class="hint">Upload is a placeholder in the mockup: it adds a sample file to the list.</p>' +
      (list.length ? list.map(function (d) {
        return '<div class="task-row"><span class="tl-ico">' + icon("note", "ico-sm") + '</span><div class="tl-main"><div class="cell-title">' + esc(d.name) + "</div>" +
          '<div class="cell-sub">' + esc(App.fmtDay(d.at)) + " · " + esc(App.userName(d.by)) + '</div></div><span class="badge">' + esc(d.type) + "</span></div>";
      }).join("") : '<div class="state">No documents yet.</div>') +
      (hiddenDocs(p) ? '<p class="hint" data-docs-private>' + icon("lock", "ico-sm") + hiddenDocs(p) + (hiddenDocs(p) > 1 ? " medical forms are" : " medical form is") + " private health data (only CEO, CM, MXM and the client's trainer see them).</p>" : "");
  }

  // ---------- Membership (clients) ----------
  // ---------- Packages (#138 C): sub-tabs All · Membership · PT · Premium PT · Corporate entry ----------
  // One package = one line (membership or PT); a Premium PT sale is one package with a membership line + a PT line.
  // when: running (today inside start–end) · next (starts later) · past (ended). Payments stay per line.
  function pkgList(p) {
    var out = [];
    function add(line, cat, when, kind) { if (line) out.push({ line: line, cat: cat, when: when, kind: kind }); }
    function wh(l) { var st = App.packageStatus(l); return App.daysFromToday(l.start) > 0 ? "next" : st.key === "expired" ? "past" : "running"; }
    var prem = p.membership && p.membership.premium;
    if (p.membership) add(p.membership, prem ? "premium" : "membership", wh(p.membership), "membership");
    if (p.pt && !(prem && p.pt.premium)) add(p.pt, "pt", wh(p.pt), "pt");
    add(p.nextMembership, p.nextMembership && p.nextMembership.premium ? "premium" : "membership", "next", "membership");
    add(p.nextPt, "pt", "next", "nextPt");
    (p.pastMemberships || []).forEach(function (l) { add(l, l.premium ? "premium" : "membership", "past", "membership"); });
    (p.pastPts || []).forEach(function (l) { add(l, "pt", "past", "pt"); });
    var o = { running: 0, next: 1, past: 2 };
    return out.sort(function (a, b) { return o[a.when] - o[b.when] || (a.cat === "pt") - (b.cat === "pt"); });
  }
  var PKG_TABS = [["all", "All"], ["membership", "Membership"], ["pt", "PT"], ["premium", "Premium PT"]];   // #164: key fob / FF ID / items moved to the Items tab
  var WHEN_TXT = { running: "active", next: "next", past: "past" };
  function pkgCount(list, k) {
    var c = { running: 0, next: 0, past: 0 };
    list.forEach(function (x) { if (k === "all" || x.cat === k) c[x.when]++; });
    var parts = ["running", "next", "past"].filter(function (w) { return c[w]; }).map(function (w) { return c[w] + " " + WHEN_TXT[w]; });
    return parts.length ? parts.join(" · ") : "none yet";
  }
  function corpCount(p) {
    var paid = p.membership && p.membership.saleType === "Paid";
    if (!paid) return "not needed on a trial";
    var n = (p.ffId ? 0 : 1) + (p.keyFob ? 0 : 1);
    return n ? n + " pending" : "all set";
  }
  function membershipPanel(p) {
    if (!p.membership) return '<div class="state">No packages yet.</div>';
    var list = pkgList(p), k = S.pkg || "all";
    if (!PKG_TABS.some(function (t) { return t[0] === k; })) k = "all";
    var nav = '<div class="pkg-tabs" role="tablist" aria-label="Packages">' + PKG_TABS.map(function (t) {
      var n = t[0] === "corp" ? 0 : list.filter(function (x) { return t[0] === "all" || x.cat === t[0]; }).length;
      return '<button class="pkg-tab' + (t[0] === k ? " active" : "") + '" role="tab" aria-selected="' + (t[0] === k) + '" data-pkg-k="' + t[0] + '">' + esc(t[1]) +
        (t[0] !== "corp" ? ' <span class="tab-count">' + n + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    var title = k === "corp" ? esc(corpTitle(p)) + ' <span class="muted">' + esc(corpCount(p)) + "</span>"
      : esc(k === "all" ? "All packages" : PKG_TABS.filter(function (t) { return t[0] === k; })[0][1]) + ' <span class="muted">' + esc(pkgCount(list, k)) + "</span>";
    var head = '<h4 class="pkg-head" data-pkg-head>' + title + "</h4>";
    var body = k === "all" ? pkgAll(p, list) : k === "membership" ? pkgMembership(p, list) : k === "pt" ? pkgPt(p, list) : k === "premium" ? pkgPremium(p, list) : corpSection(p);
    return nav + head + '<div data-pkg-panel="' + k + '">' + body + "</div>";
  }
  function payBadge(line) {
    var pay = line.payment; if (!pay) return '<span class="badge">No payment yet</span>';
    var bal = App.payBalance(pay);
    return bal ? '<span class="badge badge-warning">' + App.fmtMoney(bal) + " due" + (pay.dueDate ? " by " + esc(App.fmtIsoDate(pay.dueDate)) : "") + "</span>" : '<span class="badge badge-success">Paid in full</span>';
  }
  function whenBadge(x) {
    if (x.when === "next") return '<span class="badge badge-info">Next</span>';
    if (x.when === "past") return '<span class="badge">Ended</span>';
    var st = App.packageStatus(x.line);
    return '<span class="badge ' + (st.cls === "amber" ? "badge-warning" : st.cls === "red" ? "badge-danger" : "badge-success") + '">' + esc(st.text) + "</span>";
  }
  var CAT_TXT = { membership: "Membership", pt: "PT", premium: "Premium PT" };
  // #144 / #145: GST rate of a sale line = the rate stored at sale, else the package's rate valid on the sale date (old bills keep their rate).
  function lineRate(line) {
    var k = line && App.byId(D.packages, line.packageId);
    return typeof line.gstRate === "number" ? line.gstRate : k && typeof k.gstRate === "number" ? App.rateOn(k, String(line.start || "").slice(0, 10) || App.todayIso()) : null;
  }
  function gstKv(line) {
    var rate = lineRate(line);
    if (rate == null) return "";
    var g = App.gstSplit(line.finalPrice != null ? line.finalPrice : line.price || 0, rate);
    return '<dt>GST</dt><dd data-gst-kv>' + rate + "% · " + App.fmtMoney2(g.gst) + ' <span class="cell-sub">taxable ' + App.fmtMoney2(g.base) + "</span></dd>";
  }
  function pkgCard(p, x) {
    var l = x.line, pt = x.cat === "pt";
    var dates = x.kind === "nextPt" ? "Starts when the current PT finishes" : App.fmtDate(l.start) + " – " + App.fmtDate(l.end);
    return '<div class="pkg-card pkg-' + x.when + '" data-pkg-card="' + x.cat + "-" + x.when + '"><div class="pkg-card-top"><span class="cell-sub">' + CAT_TXT[x.cat] + "</span>" + whenBadge(x) + "</div>" +
      '<div class="cell-title">' + esc(l.package) + "</div><div class=\"cell-sub\">" + esc(dates) + (lineRate(l) != null ? ' · <span data-gst-card>GST ' + lineRate(l) + "%</span>" : "") + "</div>" +
      (pt && x.when === "running" && x.kind === "pt" ? sessionBar(p) : "") +
      '<div class="pkg-card-pay"><span class="muted">Payment</span> ' + payBadge(l) + (x.cat === "premium" && p.pt && p.pt.premium && x.when === "running" ? ' <span class="muted">· PT line</span> ' + payBadge(p.pt) : "") + "</div>" +
      upNote(l) + (x.when === "running" && (x.kind === "membership" || x.kind === "pt") ? upBtn(p, x.kind === "pt" ? "pt" : "m") : "") + "</div>";
  }
  // #164 Upgrade (docs/upgrade-spec.md): note on the upgraded card + the button on the running package's card.
  function upNote(l) {
    var u = l && (l.upgrades || []).slice(-1)[0]; if (!u) return "";
    return '<div class="cell-sub up-note" data-up-note>' + icon("history", "ico-sm") + "Upgraded from " + esc(u.from.package.replace(/ Membership$/, "")) + " on " + esc(App.fmtDate(u.at)) + "</div>";
  }
  function upBtn(p, which) {
    if (!App.Upgrade) return "";
    var why = App.Upgrade.why(p, which);
    if (why && /running package|Trials|Corporate|No package/.test(why)) return "";
    return '<div class="pkg-card-act"><button class="btn btn-sm' + (why ? "" : " btn-primary") + '" data-pd="upgrade" data-which="' + which + '"' + (why ? ' disabled title="' + esc(why) + '"' : "") + ">" + icon("swap", "ico-sm") + "Upgrade</button>" +
      (why ? '<span class="cell-sub" data-up-why>' + esc(why) + "</span>" : "") + "</div>";
  }
  // #164 Transactions tab: every money entry, newest first (App.Txn in shared/upgrade.js).
  function txnPanel(p) { return App.Txn.html(p, S.txnF || "all"); }
  // #164 Items tab: FF ID, key fob (number, status, deposit, Return / Lost / Replace), free items and accessories given.
  function itemsPanel(p) {
    var lines = [p.membership, p.pt, p.nextMembership].concat(p.pastMemberships || []).filter(Boolean);
    var fob = p.keyFob && D.keyFobs.filter(function (k) { return k.no === p.keyFob; })[0];
    var free = [], given = [];
    lines.forEach(function (l) { (l.freeItems || []).forEach(function (f) { free.push({ f: f, l: l }); }); (l.items || []).forEach(function (i) { given.push({ i: i, l: l }); }); });
    var acc = (D.collections || []).filter(function (c) { return c.personId === p.id && c.type === "Accessories"; });
    return '<h4 class="sec-title">' + esc(corpTitle(p)) + ' <span class="muted">' + esc(corpCount(p)) + "</span></h4>" + corpSection(p) +
      (fob && fob.deposit ? '<p class="cell-sub" data-fob-deposit>Deposit ' + App.fmtMoney(fob.deposit.amount) + (fob.deposit.refunded ? " · refunded " + App.fmtMoney(fob.deposit.refunded) : " · held") + "</p>" : "") +
      '<h4 class="sec-title mt-3">Free items</h4>' + (free.length ? '<ul class="item-list" data-free-items>' + free.map(function (x) {
          var b = x.f.status === "Issued" ? "badge-success" : x.f.status === "Pending issue" ? "badge-warning" : "";
          return "<li><span>" + esc(x.f.name) + " × " + x.f.qty + ' <span class="cell-sub">· with ' + esc(x.l.package) + '</span></span><span class="badge ' + b + '">' + esc(x.f.status) + "</span></li>"; }).join("") + "</ul>" : '<p class="muted">None.</p>') +
      '<h4 class="sec-title mt-3">Items and accessories given</h4>' + (given.length || acc.length ? '<ul class="item-list" data-items-given>' +
          given.map(function (x) { return "<li><span>" + esc(x.i.name) + " × " + x.i.qty + ' <span class="cell-sub">· ' + esc(App.fmtDate(x.i.at)) + (x.i.free ? " · free" + (x.i.reason ? " · " + esc(x.i.reason) : "") : " · " + App.fmtMoney(x.i.price)) + "</span></span></li>"; }).join("") +
          acc.map(function (c) { return "<li><span>Accessories " + App.fmtMoney(c.amount) + ' <span class="cell-sub">· ' + esc(App.fmtDate(c.at)) + " · " + esc(c.method || "—") + " · " + esc(c.no) + "</span></span></li>"; }).join("") + "</ul>" : '<p class="muted">None.</p>');
  }
  function pkgAll(p, list) {
    return payOverview(p) + '<div class="pkg-grid">' + list.map(function (x) { return pkgCard(p, x); }).join("") + "</div>" + renewRow(p);
  }
  function pastList(p, list, cat) {
    var past = list.filter(function (x) { return x.cat === cat && x.when === "past"; });
    return past.length ? '<h4 class="sec-title mt-3">Past</h4><div class="pkg-grid" data-pkg-past>' + past.map(function (x) { return pkgCard(p, x); }).join("") + "</div>" : "";
  }
  function renewRow(p) {
    return App.Renew.can(p) ? '<div class="stack mt-3"><button class="btn btn-primary" data-pd="renew">' + icon("refresh") + esc(App.Renew.label(p)) + '</button><span class="hint">Starts ' + esc(App.fmtIsoDate(App.Renew.startIso(p))) + ". FF ID and key fob stay the same.</span></div>" : "";
  }
  // #138 C: PT sessions as a bar. Usable now · On hold (unlocked, membership expired) · Locked (unpaid). "Used" joins when attendance comes.
  function sessionBar(p) {
    // #140 K: Used = Done (+ No-show / Late cancel when the policy says so).
    var t = p.pt, un = App.ptUnlockedOf(p), use = App.ptUsable(p), used = App.PT ? Math.min(un, App.PT.used(p)) : 0, lock = t.sessions - un, hold = Math.max(0, un - used - use);
    function seg(n, cls, label) { return n > 0 ? '<span class="sbar-seg ' + cls + '" style="flex:' + n + '" title="' + label + ": " + n + '"></span>' : ""; }
    return '<div class="sbar" data-pt-bar><div class="sbar-track" role="img" aria-label="' + un + " of " + t.sessions + " sessions unlocked, " + use + ' usable now">' +
        seg(used, "used", "Used") + seg(use, "usable", "Usable now") + seg(hold, "hold", "On hold") + seg(lock, "locked", "Locked (unpaid)") + "</div>" +
      '<div class="sbar-text"><strong data-pt-bar-text>' + un + " of " + t.sessions + " unlocked</strong>" +
        '<span class="sbar-key"><i class="sbar-dot used"></i>Used ' + used + "</span>" + '<span class="sbar-key"><i class="sbar-dot usable"></i>Usable now ' + use + "</span>" + (hold ? '<span class="sbar-key"><i class="sbar-dot hold"></i>On hold ' + hold + "</span>" : "") +
        '<span class="sbar-key"><i class="sbar-dot locked"></i>Locked (unpaid) ' + lock + "</span></div></div>";
  }
  function pkgPt(p, list) {
    var cur = p.pt && !(p.membership && p.membership.premium && p.pt.premium);
    if (!cur && !p.nextPt && !list.some(function (x) { return x.cat === "pt"; })) return '<div class="state">No PT package yet.</div>';
    return (cur ? sessionBar(p) + ptSection(p) + (App.PTUI ? App.PTUI.sessionsHtml(p) : "") : '<p class="muted">No PT running.</p>') + nextPtSection(p) + pastList(p, list, "pt");
  }
  function pkgPremium(p, list) {
    var m = p.membership;
    if (!(m && m.premium)) return '<div class="state">No Premium PT package.</div>' + pastList(p, list, "premium");
    return '<p class="hint">One package: the membership is included. Payments stay per line.</p>' + memberDetail(p, "Membership line · payment") +
      (p.pt && p.pt.premium ? sessionBar(p) + ptSection(p) + (App.PTUI ? App.PTUI.sessionsHtml(p) : "") : "") + pastList(p, list, "premium");
  }
  function pkgMembership(p, list) {
    if (p.membership.premium) return '<p class="muted">The running membership is part of the Premium PT package. See Premium PT.</p>' + nextMem(p) + pastList(p, list, "membership");
    return memberDetail(p, "Membership payment") + nextMem(p) + pastList(p, list, "membership") + renewRow(p);
  }
  function nextMem(p) {
    return (p.nextMembership ? '<section class="corp-sec" data-next-mem><h4 class="sec-title">Next membership (renewed in advance)</h4><dl class="kv kv-wide">' +
        kv("Package", p.nextMembership.package) + kv("Starts", App.fmtDate(p.nextMembership.start)) + kv("Ends", App.fmtDate(p.nextMembership.end)) +
        kv("Sales rep", App.userName(p.nextMembership.salesRepUserId)) + kv("Final price", App.fmtMoney(p.nextMembership.finalPrice)) + "</dl></section>" : "") +
      (p.nextMembership && p.nextMembership.branchId && p.nextMembership.branchId !== p.homeBranchId ? '<p class="hint" data-home-move>Home branch moves to ' + esc(App.branchName(p.nextMembership.branchId)) + " on " + esc(App.fmtDate(p.nextMembership.start)) + " (with the owner).</p>" : "");
  }
  function corpSection(p) {
    var m = p.membership, paid = m.saleType === "Paid", fob = p.keyFob && App.byId(D.keyFobs.map(function (k) { return Object.assign({ id: k.no }, k); }), p.keyFob);
    var stock = D.keyFobs.filter(function (k) { return k.branchId === p.homeBranchId && k.status === "In stock"; });
    var fobHtml;
    if (!paid) fobHtml = '<span class="muted">No key fob · trial memberships don\'t get one</span>';
    else if (fob) fobHtml = '<div class="fob">' + icon("key") + "<strong>" + esc(fob.no) + '</strong> <span class="badge badge-success">Assigned</span></div>' +
      '<div class="stack fob-actions"><button class="btn btn-sm" data-pd="fobReturn">Return</button><button class="btn btn-sm" data-pd="fobLost">Lost</button>' +
      '<button class="btn btn-sm" data-pd="fobReplace">' + icon("swap") + "Replace</button></div>";
    else fobHtml = '<span class="badge badge-warning">Key fob pending</span> <button class="btn btn-sm" data-pd="fobAssign"' + (stock.length ? "" : " disabled") + ">Assign from stock</button>";
    return '<section class="corp-sec" data-corp><dl class="kv kv-wide">' +
        "<dt>FF ID</dt><dd>" + (p.ffId ? esc(p.ffId) : paid ? '<span class="badge badge-warning">FF ID pending</span>' + (App.access.pendingActions(p, "addFf") ? ' <button class="link-btn" data-pd="addFf">Add FF ID</button>' : "") : "Not set yet") + "</dd>" +
        "<dt>Key fob</dt><dd>" + fobHtml + "</dd>" +
        (paid ? kv("Fob stock", App.branchName(p.homeBranchId) + ": " + stock.length + " in stock") : "") + "</dl></section>" +
      '<p class="hint">FF ID and key fob come from the corporate software. They stay the same on renewal.</p>';
  }
  function memberDetail(p, payTitle) {
    var m = p.membership, ms = App.membershipStatus(m);
    return '<div class="next-step ' + ms.cls + ' mb-3"><strong>' + esc(ms.text) + "</strong> · " +
        (ms.left < 0 ? "ended " + esc(App.fmtDate(m.end)) : ms.left + (ms.left === 1 ? " day" : " days") + " left") + "</div>" +
      '<dl class="kv kv-wide">' + kv("Package", m.package) + "<dt>Sale type</dt><dd><span class=\"badge badge-info\">" + esc(m.saleType) + "</span></dd>" +
        kv("Start", App.fmtDate(m.start)) + kv("End", App.fmtDate(m.end)) + kv("Price", App.fmtMoney(m.price)) +
        (m.discount ? kv("Discount", App.fmtMoney(m.discount) + " · " + App.empty(m.discountReason)) : "") +
        kv("Final price", App.fmtMoney(m.finalPrice != null ? m.finalPrice : m.price)) + gstKv(m) +
        kv("Sales rep", m.salesRepUserId ? App.userName(m.salesRepUserId) : m.incentive === "No incentive" ? "No incentive (Premium PT membership line)" : "Not set yet") + kv("Client no", p.clientNo) +
        "</dl>" + upNote(m) + upBtn(p, "m") +
      paySection(payTitle, m, p) +
      '<p class="hint" data-transfer-later>Moving a running membership or PT to another branch comes later as the Add-on "Transfer".</p>';
  }
  // #137 I: membership and PT payments are shown apart; the top line never says "Paid in full" while the PT line is due.
  function payOverview(p) {
    if (!p.pt || !p.membership || !p.membership.payment || !p.pt.payment) return "";
    var mb = App.payBalance(p.membership.payment), pb = App.payBalance(p.pt.payment);
    function part(what, bal, pay) { return what + " " + (bal ? '<span class="badge badge-warning">' + App.fmtMoney(bal) + " due" + (pay.dueDate ? " by " + esc(App.fmtIsoDate(pay.dueDate)) : "") + "</span>" : '<span class="badge badge-success">paid in full</span>'); }
    return '<div class="pay-overview" data-pay-overview><strong>Payments</strong> · ' + part("Membership", mb, p.membership.payment) + " · " + part("PT", pb, p.pt.payment) + "</div>";
  }
  // #137 G3: Next PT (bought while PT was running) starts when the current PT finishes: end date or last session, whichever comes first.
  function nextPtSection(p) {
    var n = p.nextPt; if (!n) return "";
    return '<section class="corp-sec" data-next-pt><h4 class="sec-title">Next PT · ' + esc(n.package) + '</h4><dl class="kv kv-wide">' +
      kv("Starts", "When the current PT finishes: " + App.fmtDate(p.pt.end) + " or the last session, whichever comes first") +
      kv("Sessions", String(n.sessions)) + kv("Trainer", App.userLabel(n.trainerUserId)) + kv("Final price", App.fmtMoney(n.finalPrice)) + "</dl></section>";
  }
  // Payments block (decisions #79–#83): Total · Paid · Balance due + receipts.
  function paySection(title, line, p, extra) {
    var pay = line && line.payment;
    if (!pay) return '<section class="corp-sec"><h4 class="sec-title">' + esc(title) + '</h4><p class="muted">No payment recorded yet.</p></section>';
    var bal = App.payBalance(pay), can = App.access.pendingActions(p, "pay");
    return '<section class="corp-sec" data-pay-sec><h4 class="sec-title">' + esc(title) + '</h4><dl class="kv kv-wide">' + (extra || "") +
        kv("Total", App.fmtMoney(pay.total)) + kv("Paid", App.fmtMoney(pay.paid)) +
        "<dt>Balance due</dt><dd>" + (bal ? '<span class="badge badge-warning">' + App.fmtMoney(bal) + (pay.dueDate ? " by " + esc(App.fmtIsoDate(pay.dueDate)) : "") + "</span>" +
          (can ? ' <button class="link-btn" data-pd="pay" data-item="' + (line === p.pt ? "pt" : "membership") + '">Collect payment</button>' : "") : '<span class="badge badge-success">Paid in full</span>') + "</dd>" +
        "<dt>Receipts</dt><dd>" + pay.receipts.map(function (r) {
          var upl = App.Upgrade && App.Upgrade.forReceipt(line, r.no);   // #168 Q42: the upgrade bill line on the receipt
          return (upl ? '<div class="cell-sub" data-up-billline>' + esc(App.Upgrade.billLine(upl)) + "</div>" : "") + '<div><span class="mono">' + esc(r.no) + "</span> · " + esc(App.fmtDate(r.at)) + " · " + r.rows.map(function (x) {
            return esc(x.method) + " " + App.fmtMoney(x.amount) + (x.ref ? " (" + (x.bank ? esc(x.bank) + " " : "") + esc(x.ref) + ")" : "") +
              (x.dup ? (x.dup.reviewed
                ? ' <span class="badge" data-pay-reviewed>Duplicate reference · Reviewed by ' + esc(App.userName(x.dup.reviewed.by)) + " · " + esc(App.fmtDate(x.dup.reviewed.at)) + "</span>" + (x.dup.reviewed.note ? ' <span class="cell-sub">“' + esc(x.dup.reviewed.note) + "”</span>" : "")
                : ' <span class="badge badge-warning" data-pay-flag title="' + esc("Reference also used on " + x.dup.usedOn + " · reason: " + x.dup.reason) + '">Duplicate reference · flagged for Finance / CEO</span>' +
                  (App.PayRef.canReview(p) ? ' <button class="link-btn" data-pd="payReview" data-no="' + esc(r.no) + '">Mark reviewed</button>' : "")) : ""); }).join(" + ") + "</div>";
        }).join("") + "</dd></dl></section>";
  }
  function ptSection(p) {
    var t = p.pt, un = App.ptUnlocked(t.price, t.discount, t.sessions, t.payment ? t.payment.paid : 0);
    return paySection("PT payment · " + t.package, t, p,
      kv("Valid", App.fmtDate(t.start) + " – " + App.fmtDate(t.end)) + kv("Per session", App.fmtMoney(Math.round((t.price - (t.discount || 0)) / t.sessions))) +
      '<dt>Sessions</dt><dd data-pt-unlocked>Sessions unlocked ' + un + " of " + t.sessions + (un < t.sessions ? ' <span class="cell-sub">· more unlock as the balance is paid</span>' : "") + "</dd>" +
      '<dt>Usable now</dt><dd data-pt-usable>' + App.ptUsable(p) + (App.ptOnHold(p) ? ' <span class="badge badge-warning">' + esc(App.ptHoldText(p)) + '</span><div class="cell-sub">Renew the membership: the same unlocked sessions become usable again. The PT end date keeps running.</div>' : "") + "</dd>");
  }

  // Collect a balance (decision #82). Same rules as the Payment step: method, amount (≤ balance), reference except Cash.
  App.collectPayment = function (pid, what) {
    var p = App.byId(D.people, pid), line = what === "pt" ? p.pt : p.membership, pay = line && line.payment; if (!pay) return;
    var bal = App.payBalance(pay), m = App.makeModal("payModal"), methods = App.activePayMethods(), receiptNo = App.nextReceiptNo(p.branchId);
    var R = { method: (methods[0] || {}).name || "", ref: "", bank: "", dupOk: false, dupWhy: "" }, E = {};
    m.title.textContent = "Collect payment · " + p.name;
    m.body.innerHTML = '<dl class="kv kv-wide"><dt>For</dt><dd>' + esc(line.package) + "</dd><dt>Balance due</dt><dd>" + App.fmtMoney(bal) + "</dd>" +
        "<dt>Receipt no.</dt><dd class=\"mono\">" + esc(receiptNo) + ' <span class="cell-sub">auto</span></dd></dl>' +
      '<div class="form-grid mt-3"><div class="field"><label for="cpMethod">Method <span class="req">*</span></label><select class="input" id="cpMethod">' +
        methods.map(function (x) { return "<option>" + esc(x.name) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label for="cpAmt">Amount <span class="req">*</span></label><input class="input" id="cpAmt" type="number" min="1" max="' + bal + '" value="' + bal + '"></div></div>' +
      '<div data-cp-ref></div><span class="error" data-cperr hidden></span>';
    // Reference part = the shared payment part (#116, #117): Cash = receipt no., per-method label, duplicate warning + confirm + reason.
    function refPart() { m.body.querySelector("[data-cp-ref]").innerHTML = App.PayRef.fields(R, { attr: "cp", id: "cp", i: 0, receipt: receiptNo, e: E }); }
    refPart();
    App.enhanceSelect(m.body.querySelector("#cpMethod"));
    m.body.querySelector("#cpMethod").addEventListener("change", function () { R.method = this.value; E = {}; refPart(); });
    var onRef = function (e) { var k = e.target.dataset && e.target.dataset.cp; if (k && App.PayRef.input(R, k, e.target, e.type)) refPart(); };
    m.body.addEventListener("input", onRef); m.body.addEventListener("change", onRef);
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Save payment</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var amt = Number(m.body.querySelector("#cpAmt").value), er = m.body.querySelector("[data-cperr]");
      R.method = m.body.querySelector("#cpMethod").value;
      var bad = !(amt > 0) ? "Enter an amount." : amt > bal ? "More than the balance (" + App.fmtMoney(bal) + ")." : "";
      E = App.PayRef.check(R); refPart();
      if (bad || Object.keys(E).length) { er.textContent = bad || "Check the reference."; er.hidden = false; return; }
      var no = App.nextReceiptNo(p.branchId, true), now = new Date().toISOString();
      var row = Object.assign(App.PayRef.save(R, no, p, amt), { amount: amt, slip: null });
      pay.receipts.push({ no: no, at: now, by: App.me().id, rows: [row] });
      pay.paid += amt; if (!App.payBalance(pay)) pay.dueDate = null;
      if (!App.payBalance(pay)) D.followUps.forEach(function (f) { if (f.personId === p.id && f.status === "Open" && f.type === "Payment expected") { f.status = "Closed by system"; f.closedAt = now; f.closeReason = "Payment received"; } });
      App.addTimeline(p.id, "milestone", "Payment " + App.fmtMoney(amt) + " received · " + R.method + " · receipt " + no + (App.payBalance(pay) ? " · balance " + App.fmtMoney(App.payBalance(pay)) : " · paid in full") + (row.dup ? " · duplicate reference, flagged" : ""));
      App.close(m.el); App.toast("Payment saved · receipt " + no, "success"); App.dataChanged();
    };
    App.openModal("payModal");
  };

  // Key fob actions (decision #13, #29)
  function fobAction(kind) {
    var p = P(), m = App.makeModal("fobModal"), cur = p.keyFob && D.keyFobs.filter(function (k) { return k.no === p.keyFob; })[0];
    var stock = D.keyFobs.filter(function (k) { return k.branchId === p.homeBranchId && k.status === "In stock"; });
    var needPick = kind === "replace" || kind === "assign";
    m.title.textContent = { ret: "Return key fob", lost: "Mark key fob as lost", replace: "Replace key fob", assign: "Assign key fob" }[kind];
    m.body.innerHTML = (cur ? "<p>Current fob: <strong>" + esc(cur.no) + "</strong></p>" : "") +
      (kind === "replace" ? '<div class="field"><label>Why replace? <span class="req">*</span></label><div class="chips">' +
        '<button type="button" class="chip selected" data-why="Lost">Old fob lost</button><button type="button" class="chip" data-why="Returned">Old fob damaged / returned</button></div></div>' : "") +
      (needPick ? '<div class="field"><label for="fobPick">New fob from ' + esc(App.branchName(p.homeBranchId)) + ' stock <span class="req">*</span></label>' +
        (stock.length ? '<select class="input" id="fobPick">' + stock.map(function (k) { return "<option>" + esc(k.no) + "</option>"; }).join("") + "</select>"
          : '<div class="error">No fobs in stock at this branch.</div>') + "</div>" : "") +
      '<p class="hint">' + { ret: "The fob status becomes Returned.", lost: "The fob status becomes Lost.", replace: "Old fob damaged / returned: the deposit moves to the new fob. Old fob lost: its deposit is forfeited and the new fob needs a new deposit (" + App.fmtMoney(App.fobDeposit()) + ", its own sale line). Stock goes down by one.", assign: "A deposit of " + App.fmtMoney(App.fobDeposit()) + " is collected as its own sale line. Stock goes down by one." }[kind] + "</p>";
    m.body.onclick = function (e) { var c = e.target.closest("[data-why]"); if (c) Array.prototype.forEach.call(c.parentNode.children, function (x) { x.classList.toggle("selected", x === c); }); };
    if (needPick && stock.length) App.enhanceSelect(m.body.querySelector("#fobPick"));
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save' + (needPick && !stock.length ? " disabled" : "") + ">Confirm</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      var text;
      if (kind === "ret" || kind === "lost") {
        cur.status = kind === "ret" ? "Returned" : "Lost"; cur.personId = null; p.keyFob = null;
        cur.history.push({ at: new Date().toISOString(), text: (kind === "ret" ? "Returned by " : "Marked as Lost · ") + p.name + (cur.deposit ? " · deposit held, refund from Items → Key fobs" : ""), by: App.me().id });
        text = "Key fob " + cur.no + (kind === "ret" ? " returned" : " marked as lost");
      } else {
        var no = m.body.querySelector("#fobPick").value, nf = D.keyFobs.filter(function (k) { return k.no === no; })[0];
        var now = new Date().toISOString();
        if (cur) { cur.status = m.body.querySelector("[data-why].selected").dataset.why; cur.personId = null;
          cur.history.push({ at: now, text: (cur.status === "Lost" ? "Marked as Lost" : "Returned") + " · replaced by " + nf.no, by: App.me().id }); }
        nf.status = "Assigned"; nf.personId = p.id; p.keyFob = nf.no;
        // Decision #58. Replace, old fob damaged/returned: the deposit moves to the new fob.
        // Replace, old fob LOST: its deposit is forfeited; the new fob needs a NEW deposit (sale line). Assign: new deposit.
        var moved = cur && cur.status === "Returned" && cur.deposit;
        if (moved) { nf.deposit = cur.deposit; cur.deposit = null; }
        else { if (cur && cur.deposit) cur.deposit.forfeited = true; nf.deposit = { amount: App.fobDeposit(), refunded: 0 }; }
        nf.history.push({ at: now, text: "Assigned to " + p.name + (moved ? " (replacement) · deposit moved from " + cur.no : (cur ? " (replacement, old fob lost)" : "") + " · deposit " + App.fmtMoney(App.fobDeposit()) + " collected (new sale line)"), by: App.me().id });
        if (cur && !moved && cur.deposit) cur.history.push({ at: now, text: "Deposit " + App.fmtMoney(cur.deposit.amount) + " forfeited (fob lost)", by: App.me().id });
        text = cur ? "Key fob replaced · " + cur.no + " → " + nf.no : "Key fob " + nf.no + " assigned";
      }
      App.addTimeline(p.id, "milestone", text);
      App.close(m.el); App.toast(text, "success"); App.dataChanged();
    };
    App.openModal("fobModal");
  }

  // ---------- events ----------
  function onClick(e) {
    var ab = e.target.closest("[data-as-open],[data-as-view],[data-as-back]");
    if (ab && drawer.contains(ab)) {   // #178 Assessment tab navigation (Back = the tab's list, never the page)
      if (ab.dataset.asOpen) S.asView = { id: ab.dataset.asOpen, mode: "form" };
      else if (ab.dataset.asView) S.asView = { id: ab.dataset.asView, mode: "view" };
      else S.asView = null;
      render(); var ps = drawer.querySelector(".pd-scroll"); if (ps) ps.scrollTop = 0; return;
    }
    var tf = e.target.closest("[data-txn-f]"); if (tf && drawer.contains(tf)) { S.txnF = tf.dataset.txnF; render(); return; }   // #164 Transactions filter
    var t = e.target.closest("[data-pd],[data-tab-k],[data-pkg-k],[data-tl-filter],[data-tl-role],[data-mode]"); if (!t || t.disabled) return;
    var p = P();
    if (t.dataset.pkgK) { S.pkg = t.dataset.pkgK; render(); var np = drawer.querySelector('[data-pkg-k="' + S.pkg + '"]'); if (np) np.focus(); return; }
    if (t.dataset.tabK) { S.tab = t.dataset.tabK; S.editing = false; S.asView = null; render(); var ps = drawer.querySelector(".pd-scroll"); if (ps) ps.classList.add("fx-fade"); var nt = drawer.querySelector('[data-tab-k="' + S.tab + '"]'); if (nt) nt.focus(); return; }
    if (t.dataset.tlFilter) { S.filter = t.dataset.tlFilter; render(); return; }
    if (t.dataset.tlRole !== undefined) { S.role = t.dataset.tlRole; render(); return; }

    var a = t.dataset.pd, me = App.firstName(App.me());
    switch (a) {
      case "prev": case "next":
        var i = S.list.indexOf(S.id) + (a === "next" ? 1 : -1); if (S.list[i]) App.openProfile(S.list[i], { state: "normal" }); break;
      case "retry": App.openProfile(S.id); break;
      case "copy": try { navigator.clipboard.writeText(p.cc + " " + p.mobile); } catch (x) {} App.toast("Mobile copied", ""); break;
      case "copyEmail": try { navigator.clipboard.writeText(p.email); } catch (x) {} App.toast("Email copied", ""); break;
      case "call": App.toast("Calling " + p.name + " · " + p.cc + " " + p.mobile, ""); App.addTimeline(p.id, "call", me + " called (no outcome logged)"); App.dataChanged(); break;
      case "wa": App.addNote(p.id, { wa: true }); break;
      case "note": App.addNote(p.id); break;
      case "email": App.toast("Opening email to " + p.email, ""); break;
      case "follow": App.Followup.openAdd(p.id); break;
      case "outcome": App.Followup.openOutcome(t.dataset.f); break;
      case "cancelfu": App.Followup.cancel(t.dataset.f); break;
      case "closefu": App.Followup.close(t.dataset.f); break;
      case "assign": App.Lead.assign(p.id); break;
      case "lost": App.Lead.markLost(p.id); break;
      case "move": App.Lead.move(p.id); break;
      case "pick": App.Lead.pickPerson(p.id); break;
      case "take": App.Lead.take(p.id); break;
      case "reopen": App.Lead.reopen(p.id); break;
      case "convert": App.Convert.open(p.id); break;
      case "crossFu": App.Lead.crossFollowUp(p.id); break;
      case "quoteReq": App.QuoteUI.request(p.id); break;
      case "quoteNew": App.QuoteUI.create(p.id); break;
      case "quoteCancel": App.QuoteUI.cancel(t.dataset.q); break;
      case "sellHere": App.Lead.crossFollowUp(p.id, { sellHere: true }); break;
      case "trial": if (App.Trial.canBook(p).ptOnly && App.PTUI) App.PTUI.bookTrial(p.id); else App.Trial.open(p.id); break;   // #140 E: PT trials book in the PT flow
      case "addFf": App.addFfId(p.id); break;
      case "goFob": fobAction("assign"); break;   // #171 B5: the modal opens over the current tab (Tasks stays Tasks)
      case "obDoc": App.uploadDoc(p.id, t.dataset.obI); break;
      case "issue": App.issueItem(p.id, t.dataset.item); break;
      case "pay": App.collectPayment(p.id, t.dataset.item); break;
      case "task": if (App.Tasks && App.Tasks.openNew) App.Tasks.openNew({ personId: p.id }); else App.toast("Task form comes with the Tasks screen", ""); break;
      case "edit": if (App.canEditDetails(p)) { S.editing = true; render(); } break;
      case "renew": App.Renew.open(p.id); break;
      case "quoteBill": App.QuoteUI.bill(p.id); break;   // #136: lead -> Convert (quote locked), client -> Buy PT
      case "ptTrial": App.PTUI.bookTrial(p.id); break;        // #140 E
      case "ptInterest": App.PTUI.interest(p.id); break;      // #140 B
      case "ptDecline": App.PTUI.decline(t.dataset.id); break;
      case "ptForm": App.PTUI.form(p.id, (App.Assess.open(p) || App.Assess.last(p)).n); break;
      case "ptNoSale": App.PTUI.noSale(p.id); break;
      case "ptBackup": App.PTUI.backup(p.id); break;
      case "ptDecide": App.PTUI.decide(t.dataset.sid); break;
      case "ptUnlock": App.PTUI.unlock(t.dataset.sid); break;   // #145 PIN locked after 5 wrong tries        // #136: after No sale, a PT trial starts the next assessment
      case "cancelEdit": S.editing = false; render(); break;
      case "saveEdit": saveDetails(p); break;
      case "openDup": App.openProfile(t.dataset.id, { state: "normal" }); break;
      case "reqAccess": App.toast("Access request sent (mockup)", ""); break;
      case "payReview": App.PayRef.review(p.id, t.dataset.no); break;
      case "saveNote": case "sendWa":
        var txt = drawer.querySelector("[data-ctext]").value.trim();
        if (!txt) { drawer.querySelector("[data-ctext]").classList.add("invalid"); drawer.querySelector("[data-ctext]").focus(); return; }
        if (a === "sendWa") { App.toast("Opening WhatsApp for " + p.name, ""); App.addTimeline(p.id, "whatsapp", me + " sent WhatsApp · " + txt); }
        else { App.addTimeline(p.id, "note", me + " noted: " + txt); App.toast("Note saved", "success"); }
        App.dataChanged(); break;
      case "saveFollow":
        var v = form && form.value(); if (!v) return;
        var f = App.Followup.create(p.id, v); App.toast("Follow-up set · " + App.fmtDue(f), "success"); App.dataChanged(); break;
      case "upload":
        var type = drawer.querySelector("#docType").value;
        D.docs.push({ personId: p.id, type: type, name: type + " (placeholder).pdf", at: new Date().toISOString(), by: App.me().id });
        App.addTimeline(p.id, "milestone", type + " uploaded");
        App.toast(type + " added (placeholder)", "success"); App.dataChanged(); break;
      case "fobReturn": fobAction("ret"); break;
      case "fobLost": fobAction("lost"); break;
      case "fobReplace": fobAction("replace"); break;
      case "upgrade": App.Upgrade.open(p.id, t.dataset.which); break;   // #164
      case "fobAssign": fobAction("assign"); break;
    }
  }
  // #172 add-on 2 A: J / K = next / previous person while the profile is open (not while typing or in a work mode / modal)
  document.addEventListener("keydown", function (e) {
    if (!drawer || !drawer.classList.contains("open") || MODE || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable], .modal.open")) return;
    if (document.querySelector(".modal.open")) return;
    var k = e.key.toLowerCase(); if (k !== "j" && k !== "k") return;
    var b = drawer.querySelector('[data-pd="' + (k === "j" ? "next" : "prev") + '"]'); if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });
  function onChange(e) {   // details form reads values on save
    var s2 = e.target.closest && e.target.closest("[data-tl-person]"); if (s2) { S.role = s2.value; render(); }
  }
  // #172 C3: Note = a small modal (one text box). WhatsApp (when the phone app is on) uses the same box.
  App.addNote = function (pid, o) {
    o = o || {}; var p = App.byId(D.people, pid), wa = !!o.wa, m = App.makeModal("noteModal"), me = App.firstName(App.me());
    m.title.textContent = (wa ? "WhatsApp · " : "Note · ") + p.name;
    m.body.innerHTML = '<div class="field"><label for="noteText">' + (wa ? "Message" : "Note") + ' <span class="req">*</span></label>' +
      '<textarea class="input in-full" rows="4" id="noteText" data-ctext placeholder="' + (wa ? "Type a WhatsApp message to " + esc(p.name.split(" ")[0]) + "…" : "Add a note for the team…") + '"></textarea>' +
      '<span class="error" data-note-err hidden>' + (wa ? "Type a message." : "Write the note first.") + '</span><p class="help">' + (wa ? "Opens WhatsApp and logs the message in the timeline." : "Visible to everyone who can see this profile. Shows in the timeline.") + "</p></div>";
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>' + (wa ? "Send" : "Save note") + "</button>";
    m.foot.querySelector("[data-save]").onclick = function () {
      var ta = m.body.querySelector("#noteText"), v = ta.value.trim(); m.body.querySelector("[data-note-err]").hidden = !!v; ta.classList.toggle("invalid", !v);
      if (!v) { ta.focus(); return; }
      if (wa) { App.toast("Opening WhatsApp for " + p.name, ""); App.addTimeline(p.id, "whatsapp", me + " sent WhatsApp · " + v); }
      else { App.addTimeline(p.id, "note", me + " noted: " + v); App.toast("Note saved", "success"); }
      App.close(m.el); App.dataChanged();
    };
    App.openModal("noteModal");
    setTimeout(function () { var ta = m.body.querySelector("#noteText"); if (ta) ta.focus(); }, 30);
  };

  // ---------- Quick lead (app brief screen 4; decisions #5, #11, #19, #38) ----------
  //   App.QuickLead.open({ mobile })   opens in a drawer (not a modal). Top-bar "+ Lead" and search "Create lead with this number".
  var QL = null, ql = null;
  function qlBuild() {
    var d = document.createElement("aside");
    d.className = "drawer"; d.id = "quickLeadDrawer";
    d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "qlTitle");
    d.innerHTML = '<div class="drawer-head"><h2 id="qlTitle">New lead</h2><button class="btn btn-ghost icon-btn" data-close aria-label="Close">' + icon("x") + "</button></div>" +
      '<div class="drawer-body" data-ql-body></div><div class="drawer-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-ql="save">Save lead</button></div>';
    document.body.appendChild(d);
    d.addEventListener("input", qlInput); d.addEventListener("change", qlInput); d.addEventListener("click", qlClick);
    return d;
  }
  // Owner (#118): default = me if I hold leads.own; another owner or "Unassigned" needs leads.assign; without leads.own
  // and without leads.assign the lead is created Unassigned (reason New). Value "" = Unassigned.
  function qlCanOwn() { return App.can("leads.own") === true; }
  function qlCanAssign() { return App.can("leads.assign") !== "None"; }
  function qlOwners(branchId) {
    var me = App.me(), out = qlCanOwn() ? [{ id: me.id, name: me.name + " (me)" }] : [];
    if (qlCanAssign()) {
      App.usersWith("leads.own", branchId).filter(function (u) { return u.id !== me.id; }).forEach(function (u) { out.push({ id: u.id, name: u.name }); });   // #104
      out.push({ id: "", name: "Unassigned" });
    }
    if (!out.length) out.push({ id: "", name: "Unassigned" });
    return out;
  }
  function qlDefaultOwner() { return qlCanOwn() ? App.me().id : ""; }
  function qlBranches() { var me = App.me(); return D.branches.filter(function (b) { return me.branches.indexOf(b.id) > -1; }); }
  function fmtMobile(s) { var d = App.mobileDigits(s); return d.length === 10 ? d.slice(0, 5) + " " + d.slice(5) : String(s || "").trim(); }
  function qlDup() { return App.findByPhone(App.toE164(QL.cc, QL.mobile)); }   // #118: E.164 + staff numbers
  function qlDupHtml(hit) { return App.dupPhoneHtml(hit, 'data-ql="openDup"'); }   // #118 wording
  function qlRender() {
    var b = ql.querySelector("[data-ql-body]"), e = QL.errors;
    function opt(list, v, empty) { return (empty ? '<option value="">' + empty + "</option>" : "") + list.map(function (o) { return "<option" + (o === v ? " selected" : "") + ">" + esc(o) + "</option>"; }).join(""); }
    function er(k) { return e[k] ? '<span class="error">' + e[k] + "</span>" : ""; }
    function inv(k) { return e[k] ? " invalid" : ""; }
    var dup = qlDup();
    b.innerHTML =
      '<div class="form-grid">' +
        '<div class="field"><label for="qlMobile">Mobile <span class="req">*</span></label><div class="row row-tight"><select class="input cc" id="qlCc" data-q="cc" data-no-highlight aria-label="Country code">' + opt(L.countryCodes, QL.cc) + "</select>" +
          '<input class="input' + inv("mobile") + (dup ? " invalid" : "") + '" id="qlMobile" data-q="mobile" inputmode="tel" value="' + esc(QL.mobile) + '" placeholder="90000 01234"></div>' +
          '<span class="error" data-qldup' + (dup ? "" : " hidden") + ">" + qlDupHtml(dup) + "</span>" + (dup ? "" : er("mobile")) + '<span class="hint">Unique across all branches.</span></div>' +
        // Mobile first (duplicate check before typing a name), Name second — decision #74.
        '<div class="field"><label for="qlName">Name <span class="req">*</span></label><input class="input' + inv("name") + '" id="qlName" data-q="name" value="' + esc(QL.name) + '" autocomplete="off">' + er("name") + "</div>" +
        '<div class="field"><label for="qlSource">Source <span class="req">*</span></label><select class="input' + inv("source") + '" id="qlSource" data-q="source">' + opt(App.sourcesFor(QL.branchId), QL.source, "Choose…") + "</select>" + (e.source ? er("source") : '<span class="hint">How they heard of us.</span>') + "</div>" +
        '<div class="field"><label for="qlInq">Inquiry type <span class="req">*</span></label><select class="input' + inv("inquiryType") + '" id="qlInq" data-q="inquiryType">' + opt(L.inquiryTypes, QL.inquiryType, "Choose…") + "</select>" + (e.inquiryType ? er("inquiryType") : '<span class="hint">How they contacted us.</span>') + "</div>" +
        App.Src.extraFields(QL.source, { campaign: QL.campaign, referredBy: QL.referredBy, referredById: QL.referredById }, "ql", e) +
        '<div class="field"><label>Temperature</label><div class="seg" role="radiogroup" aria-label="Temperature">' + L.temperatures.map(function (t) {
          return '<button type="button" class="seg-btn' + (QL.temperature === t ? " active" : "") + '" role="radio" aria-checked="' + (QL.temperature === t) + '" data-qltemp="' + t + '">' + t + "</button>"; }).join("") + "</div></div>" +
        '<div class="field"><label for="qlOwner">Owner <span class="req">*</span></label><select class="input" id="qlOwner" data-q="ownerUserId">' + qlOwners(QL.branchId).map(function (u) {
          return '<option value="' + u.id + '"' + (u.id === QL.ownerUserId ? " selected" : "") + ">" + esc(u.name) + "</option>"; }).join("") + "</select>" +
          (qlOwners(QL.branchId).length === 1 && !QL.ownerUserId ? '<span class="hint">You can\'t own leads: it is saved Unassigned (New).</span>' : "") + "</div>" +
        '<div class="field"><label for="qlBranch">Branch <span class="req">*</span></label><select class="input" id="qlBranch" data-q="branchId">' + qlBranches().map(function (x) {
          return '<option value="' + x.id + '"' + (x.id === QL.branchId ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></div>" +
      "</div>" +
      '<button type="button" class="link-btn ql-more" data-ql="more" aria-expanded="' + QL.more + '">' + icon(QL.more ? "minus" : "plus", "ico-sm") + "More details</button>" +
      (QL.more ? '<div class="form-grid mt-3" data-ql-more>' +
        '<div class="field"><label for="qlEmail">Email</label><input class="input' + inv("email") + '" id="qlEmail" type="email" data-q="email" value="' + esc(QL.email) + '" placeholder="name@example.com">' + (e.email ? er("email") : '<span class="hint">Optional. Unique if given.</span>') + "</div>" +
        '<div class="field"><label for="qlGender">Gender</label><select class="input" id="qlGender" data-q="gender">' + opt(L.genders, QL.gender, "Not set yet") + "</select></div>" +
        '<div class="field"><label for="qlBirth">Birth date</label><input class="input" id="qlBirth" type="date" data-q="birthDate" value="' + esc(QL.birthDate) + '" max="' + App.todayIso() + '"></div>' +

        '<div class="field"><label for="qlRem">Remarks</label><textarea class="input" id="qlRem" rows="2" data-q="remarks">' + esc(QL.remarks) + "</textarea></div>" +
      "</div>" : "") +
      '<p class="hint mt-3">' + (QL.ownerUserId || App.can("leads.viewUnassigned") !== "None" ? "After saving, the profile opens and asks for the first follow-up." : "After saving, you get a confirmation; the lead goes to the Unassigned list.") + "</p>";
    b.querySelectorAll("select").forEach(function (s) { App.enhanceSelect(s); });
    b.querySelectorAll('input[type="date"]').forEach(App.enhanceDate);
  }
  function qlInput(e) {
    var k = e.target.dataset && e.target.dataset.q; if (!k) return;
    QL[k] = e.target.value;
    if (k === "branchId" && e.type === "change") {   // owner list follows the branch
      if (!qlOwners(QL.branchId).some(function (u) { return u.id === QL.ownerUserId; })) QL.ownerUserId = qlDefaultOwner();
      if (QL.source && App.sourcesFor(QL.branchId).indexOf(QL.source) < 0) QL.source = "";   // #115: source must apply to the branch
      qlRender(); return;
    }
    if (k === "source" && e.type === "change") { qlRender(); return; }   // #127: Campaign / Referred by follow the source
    if (k === "mobile" || k === "cc") {   // live duplicate check
      var dup = qlDup(), box = ql.querySelector("[data-qldup]");
      box.innerHTML = qlDupHtml(dup); box.hidden = !dup; ql.querySelector("#qlMobile").classList.toggle("invalid", !!dup);
    }
  }
  function qlClick(e) {
    var t = e.target.closest("[data-ql],[data-qltemp]"); if (!t) return;
    if (t.dataset.qltemp) { QL.temperature = t.dataset.qltemp; qlRender(); return; }
    var a = t.dataset.ql;
    if (a === "more") { QL.more = !QL.more; qlRender(); var f = ql.querySelector(QL.more ? "#qlEmail" : "[data-ql=more]"); if (f) f.focus(); }
    if (a === "openDup") { var id = t.dataset.id; App.close(ql); App.openProfile(id, { state: "normal" }); }
    if (a === "save") qlSave();
  }
  function qlSave() {
    var e = {}, em = QL.email.trim().toLowerCase();
    if (!QL.name.trim()) e.name = "Name is required.";
    if (App.mobileDigits(QL.mobile).length < 10) e.mobile = "Enter a 10-digit mobile number.";
    if (!QL.source) e.source = "Choose a source.";
    if (!QL.inquiryType) e.inquiryType = "Choose how they contacted us.";   // #127
    if (App.Src.isReferral(QL.source) && !QL.referredBy.trim()) e.referredBy = "Who referred them? Search a client or type a name.";
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) e.email = "Check the email format.";
    else if (em && D.people.some(function (o) { return (o.email || "").toLowerCase() === em; })) e.email = "This email is already used by another person.";
    if (e.email) QL.more = true;
    QL.errors = e;
    if (Object.keys(e).length || qlDup()) { qlRender(); var f = ql.querySelector(".invalid"); if (f) f.focus(); return; }
    var now = new Date().toISOString(), me = App.me(), id = "p" + (D.people.length + 1);
    while (App.byId(D.people, id)) id += "x";
    if (!qlOwners(QL.branchId).some(function (u) { return u.id === QL.ownerUserId; })) QL.ownerUserId = qlDefaultOwner();   // never trust the select
    var owner = QL.ownerUserId || null;
    var p = { id: id, kind: "Lead", name: QL.name.trim(), cc: QL.cc, mobile: fmtMobile(QL.mobile), phone: App.toE164(QL.cc, QL.mobile), email: em || null, gender: QL.gender || null,
      birthDate: QL.birthDate || null, ffId: null, source: QL.source,
      referredBy: App.Src.isReferral(QL.source) ? QL.referredBy.trim() : null, referredById: App.Src.isReferral(QL.source) ? (QL.referredById || null) : null, temperature: QL.temperature, stage: "New", lostReason: null,
      inquiryType: QL.inquiryType || null, campaign: App.Src.hasCampaigns(QL.source) ? (QL.campaign.trim() || null) : null, ownerUserId: owner, unassignedReason: owner ? undefined : "New", branchId: QL.branchId,
      remarks: QL.remarks.trim() || null, externalId: null, createdAt: now, lastActivityAt: now, createdByUserId: me.id, ownerHistory: [], freeTrialCount: 0 };
    D.people.push(p);
    App.close(ql);
    App.dataChanged();
    // #118: a creator who can't see the (Unassigned) lead gets only a confirmation, no profile.
    if (!App.canSee(p)) { App.toast("Lead created · " + p.name + " · Unassigned (New) at " + App.branchName(p.branchId), "success"); return; }
    App.toast("Lead created · " + p.name, "success");
    App.openProfile(p.id, { state: "normal" });
    // Decision #5: a new lead asks for its first follow-up right away.
    if (p.ownerUserId) App.Followup.openAdd(p.id, { title: "Set first follow-up", intro: "Lead saved. When will you follow up with " + p.name.split(" ")[0] + "?", cancelText: "Later" });
  }
  App.QuickLead = {
    open: function (o) {
      o = o || {};
      if (drawer && drawer.classList.contains("open")) { App.close(drawer); if (drawer.classList.contains("open")) App.close(drawer); }
      if (App.can("leads.create") !== true) { App.toast("Creating leads isn't part of your role", ""); return; }   // #118: leads.create
      if (!ql) ql = qlBuild();
      var me = App.me(), br = App.state.branchId !== "all" && me.branches.indexOf(App.state.branchId) > -1 ? App.state.branchId : me.branches[0];
      var num = String(o.mobile || "").trim(), cc = "+91";
      var m1 = /^(\+\d{1,3})\s+(.*)$/.exec(num); if (m1 && L.countryCodes.indexOf(m1[1]) > -1) { cc = m1[1]; num = m1[2]; }
      QL = { name: "", cc: cc, mobile: num, source: "", temperature: "Warm", ownerUserId: qlDefaultOwner(), branchId: br, more: false,
        email: "", gender: "", birthDate: "", inquiryType: "", campaign: "", referredBy: "", referredById: "", remarks: "", errors: {} };
      qlRender();
      App.openDrawer("quickLeadDrawer");
      setTimeout(function () { var f = ql.querySelector(num ? "#qlName" : "#qlMobile"); if (f) f.focus(); }, 60);
    }
  };
  // Pages without the quick lead send "+ Lead" here as ?new=1 (&mobile=…).
  document.addEventListener("DOMContentLoaded", function () {
    if (!/[?&]new=1\b/.test(location.search)) return;
    var mm = /[?&]mobile=([^&]*)/.exec(location.search);
    setTimeout(function () { App.QuickLead.open({ mobile: mm ? decodeURIComponent(mm[1]) : "" }); }, 50);
  });

  // Re-render when data changes anywhere (outcome saved, owner changed, …)
  document.addEventListener("mock:data", function () { if (drawer && drawer.classList.contains("open") && !S.editing && !(S.tab === "assessment" && S.asView && S.asView.mode === "form")) render(); });
  document.addEventListener("mock:context", function () { if (drawer && drawer.classList.contains("open")) render(); });
})();
