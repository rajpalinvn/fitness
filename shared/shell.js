/* App shell: sidebar, top bar, dropdowns, inline search, display preferences, SVG icons.
   ONE place for every page. Usage in a page:
     <div class="app" data-shell="leads" data-root="../../"> <main class="main">…</main> </div>
   Load order: data.js, app.js, shell.js. */
(function () {
  var $ = App.$, $all = App.$all, esc = App.esc;

  // ---------- #170 screen size: breakpoints come ONLY from tokens.css (--bp-tablet, --bp-phone) ----------
  // <html> gets .scr-tablet (width < --bp-tablet, phone included), .scr-phone (width < --bp-phone), .scr-wide (desktop) and .lt-<name> per token;
  // styles.css uses these classes instead of repeating the numbers in @media queries.
  App.bp = function (k) { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bp-" + k)) || 0; };
  // #171: phone < --bp-phone · tablet < --bp-tablet · desktop >= --bp-tablet
  App.screen = function () { var w = window.innerWidth; return w < App.bp("phone") ? "phone" : w < App.bp("tablet") ? "tablet" : "desktop"; };
  App.BP_NAMES = ["phone", "tablet", "desktop", "compact", "small", "tiny"];
  function applyScreen() {
    var r = document.documentElement, sc = App.screen(), w = window.innerWidth;
    r.classList.toggle("scr-tablet", sc !== "desktop"); r.classList.toggle("scr-phone", sc === "phone");
    r.classList.toggle("scr-wide", sc === "desktop");
    App.BP_NAMES.forEach(function (k) { r.classList.toggle("lt-" + k, w < App.bp(k)); });
    return sc;
  }
  var lastScreen = applyScreen();
  window.addEventListener("resize", function () { var sc = applyScreen(); if (sc !== lastScreen) { lastScreen = sc; document.dispatchEvent(new CustomEvent("mock:screen", { detail: sc })); } });

  // ---------- Display preferences (decision #35) ----------
  // Per user in the real app; session storage in the mockup. Applied as data attributes
  // on <html>; tokens.css switches token values, so pages need no changes.
  var PREF_DEFAULTS = { drawer: "90", density: "comfortable", text: "100", search: "400", sidebar: "expanded", settingsView: "menu" };   // #177: Settings home Menu / Cards   // #172: drawer 90 %, text / search are numbers (sliders)
  App.PREF_DEFAULTS = PREF_DEFAULTS;
  App.prefs = (function () {
    var saved = {}; try { saved = JSON.parse(App.sessionGet("prefs") || "{}") || {}; } catch (e) {}
    return Object.assign({}, PREF_DEFAULTS, saved);
  })();
  App.applyPrefs = function () {
    var r = document.documentElement;
    ["drawer", "density", "text", "search"].forEach(function (k) { r.setAttribute("data-" + k, App.prefs[k]); });
    r.style.setProperty("--drawer-pct", App.drawerPct());   // #170: any 50-95 % (slider), every drawer uses it
    r.style.setProperty("--text-scale", App.textPct() / 100);   // #172: text size 90-120 % (slider)
    r.style.setProperty("--search-px", App.searchPx());   // #172: search bar 200-480 px (slider)
  };
  App.DRAWER_MIN = 50; App.DRAWER_MAX = 95; App.DRAWER_QUICK = [60, 70, 80, 92];
  App.drawerPct = function (v) { var n = Math.round(+(v == null ? App.prefs.drawer : v)); return isFinite(n) && n ? Math.min(App.DRAWER_MAX, Math.max(App.DRAWER_MIN, n)) : +PREF_DEFAULTS.drawer; };
  // #172: one helper per slider pref: clamp to its range; old preset words (small / medium / large, narrow / medium / wide) still read.
  App.RANGES = {
    drawer: { min: 50, max: 95, unit: "%", quick: [["60", "60%"], ["70", "70%"], ["80", "80%"], ["90", "90%"]] },
    text: { min: 90, max: 120, unit: "%", quick: [["92", "Small"], ["100", "Medium"], ["112", "Large"]], old: { small: 92, medium: 100, large: 112 } },
    search: { min: 200, max: 480, unit: "px", quick: [["300", "Narrow"], ["400", "Medium"], ["480", "Wide"]], old: { narrow: 300, medium: 400, wide: 480 } }
  };
  App.rangeVal = function (k, v) {
    var R = App.RANGES[k], x = v == null ? App.prefs[k] : v; if (R.old && R.old[x] != null) x = R.old[x];
    var n = Math.round(+x); return isFinite(n) && n ? Math.min(R.max, Math.max(R.min, n)) : +PREF_DEFAULTS[k];
  };
  App.textPct = function (v) { return App.rangeVal("text", v); };
  App.searchPx = function (v) { return App.rangeVal("search", v); };
  App.setPref = function (k, v) {
    App.prefs[k] = v; App.sessionSet("prefs", JSON.stringify(App.prefs)); App.applyPrefs();
    if (k === "sidebar" && app) { App.sessionSet("sidebar", ""); if (!isTablet.matches) setCollapsed(v === "collapsed", false); }
    document.dispatchEvent(new CustomEvent("mock:prefs", { detail: App.prefs }));
  };
  App.resetPrefs = function () {
    App.prefs = Object.assign({}, PREF_DEFAULTS); App.sessionSet("prefs", "{}"); App.applyPrefs();
    if (app) { App.sessionSet("sidebar", ""); if (!isTablet.matches) setCollapsed(false, false); }
    document.dispatchEvent(new CustomEvent("mock:prefs", { detail: App.prefs }));
  };
  App.applyPrefs();

  // ---------- #176 (add-on 2 D): an icon next to every page / section title ----------
  // Page titles take the page's sidebar icon; section titles take an icon by their words (fallback: a neutral "drawer" icon).
  var TITLE_SEL = ".main h1.page-title, .main .page-head h1, .sec-title, .mh2, .msec, .cv-card-title, .wm-sec-title, .wm-panel-title, .bill-title, .pd-card-head > strong, #dispTitle, #clubTitle";
  var TITLE_WORDS = [[/drawer/i, "box"], [/text|spacing/i, "edit"], [/top bar|sidebar/i, "search"], [/selling/i, "tag"], [/system/i, "settings"], [/your display|^\s*you\s*$/i, "eye"], [/coming soon/i, "clock"],
    [/work for|task|onboarding|checklist/i, "tasks"], [/assessment/i, "assessments"], [/trainer|staff|people|owner|client|person|who/i, "user"], [/date|day|calendar|schedule|session|availability|leave/i, "calendar"], [/form|document|upload|file/i, "upload"],
    [/doctor|health|alert|warning/i, "alert"], [/number|progress|history|report|effort/i, "history"], [/goal|outcome|result|status/i, "flag"], [/work|task|onboarding|checklist/i, "tasks"],
    [/pay|money|bill|price|amount|collect|cash|receipt/i, "card"], [/package|plan|membership|pt\b|item|stock|tag/i, "tag"], [/display|view/i, "eye"], [/branch|club|setup|region/i, "building"],
    [/follow|call|contact/i, "followups"], [/note|detail|summary|about/i, "note"], [/role|permission|access|setting|rule/i, "shield"], [/key|fob|corporate/i, "key"]];
  App.titleIcon = function (txt) { for (var i = 0; i < TITLE_WORDS.length; i++) if (TITLE_WORDS[i][0].test(txt)) return TITLE_WORDS[i][1]; return "info"; };
  // #178: page help lines live in an (i) next to the top-bar title (shared tooltip), not as a line on the page.
  App.setPageHelp = function (text) {
    App._pageHelp = text || "";
    var t = document.querySelector(".tb-title"); if (!t) return;
    var b = t.querySelector("[data-page-help]");
    if (!text) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "tb-help"; b.setAttribute("data-page-help", ""); b.setAttribute("aria-label", "About this page"); t.appendChild(b); }
    b.innerHTML = App.icon("info", "ico-sm"); b.setAttribute("data-tip-title", (t.querySelector(".tb-title-text") || t).textContent.trim()); b.setAttribute("data-tip", text);
  };
  App.decorateTitles = function (root) {
    var list = (root || document).querySelectorAll ? (root || document).querySelectorAll(TITLE_SEL) : [];
    Array.prototype.forEach.call(list, function (h) {
      if (h.querySelector(".title-ico, svg") || h.closest(".state, .ok-card")) return;
      var page = h.matches(".page-title, .page-head h1"), key = page ? ((document.querySelector(".app[data-shell]") || { dataset: {} }).dataset.shell || "") : "";
      var s2 = document.createElement("span"); s2.className = "title-ico"; s2.setAttribute("aria-hidden", "true");
      s2.innerHTML = App.icon(key && ICONS[key] ? key : App.titleIcon(h.textContent || ""));
      h.insertBefore(s2, h.firstChild); h.classList.add("has-title-ico");
    });
  };
  (function () {
    var pending = false;
    function run() { pending = false; App.decorateTitles(document); }
    function start() { run(); new MutationObserver(function () { if (!pending) { pending = true; (window.requestAnimationFrame || setTimeout)(run); } }).observe(document.body, { childList: true, subtree: true }); }
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  })();

  // ---------- Icons: 24x24, line style, stroke = currentColor ----------
  var ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    followups: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/><path d="M20 3l-5 5M15 3v5h5"/>',
    tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
    leads: '<path d="M3 4h18l-7 8v6l-4 2v-8L3 4z"/>',
    clients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    availability: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
    ptclients: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    assessments: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/>',
    onboarding: '<path d="M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h7"/>',
    settings: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h3a1 1 0 0 1 1 1v11M3 21h18M8 7h4M8 11h4M8 15h4"/>',
    bug: '<rect x="8" y="6" width="8" height="13" rx="4"/><path d="M12 10v9M9 4l1.5 2M15 4l-1.5 2M8 11H4M16 11h4M8 16H4.5M16 16h3.5"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    "chevron-down": '<path d="M6 9l6 6 6-6"/>',
    "chevrons-left": '<path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/>',
    "chevrons-right": '<path d="M13 17l5-5-5-5M6 17l5-5-5-5"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    phone: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    message: '<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    "x-circle": '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    "chevron-left": '<path d="M15 18l-6-6 6-6"/>',
    "chevron-right": '<path d="M9 18l6-6-6-6"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    alert: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    collections: '<rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6 10v5M18 10v5"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/><path d="M12 7v5l3 2"/>'
  };
  App.icon = function (name, cls) {
    return '<svg class="ico ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
  };
  // Static HTML can ask for an icon with <span data-icon="x"></span>.
  App.fillIcons = function (root) {
    $all("[data-icon]", root).forEach(function (el) {
      if (!el.querySelector("svg")) el.insertAdjacentHTML("afterbegin", App.icon(el.dataset.icon));
    });
  };

  // ---------- Shared modal skeleton: App.makeModal("id") -> { el, title, body, foot } ----------
  App.makeModal = function (id, size) {
    var m = document.getElementById(id);
    if (!m) {
      m = document.createElement("div"); m.id = id; m.className = "modal" + (size ? " modal-" + size : "");
      m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", id + "-t");
      m.innerHTML = '<div class="modal-head"><h3 id="' + id + '-t" data-m-title></h3>' +
        '<button class="btn btn-ghost icon-btn" data-close aria-label="Close">' + App.icon("x") + "</button></div>" +
        '<div class="modal-body" data-m-body></div><div class="modal-foot" data-m-foot></div>';
      document.body.appendChild(m);
    }
    return { el: m, title: m.querySelector("[data-m-title]"), body: m.querySelector("[data-m-body]"), foot: m.querySelector("[data-m-foot]") };
  };

  // ---------- Styled select: keeps the native <select> (hidden) as the value store ----------
  var selSeq = 0;
  App.enhanceSelect = function (sel) {
    if (!sel || sel._dd) { if (sel) App.syncSelect(sel); return; }
    if (!sel.id) sel.id = "sel" + (++selSeq);
    var name = "sel-" + sel.id, wrap = document.createElement("div");
    wrap.className = "dd dd-select" + (sel.classList.contains("block") || sel.closest(".field") ? " block" : "");
    if (sel.classList.contains("tablet-hide")) wrap.classList.add("tablet-hide");
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel); sel.hidden = true;
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "pill select-btn";
    btn.dataset.dd = name; btn.setAttribute("aria-haspopup", "menu"); btn.setAttribute("aria-expanded", "false");
    var lab = sel.getAttribute("aria-label") || (document.querySelector('label[for="' + sel.id + '"]') || {}).textContent || "";
    btn.setAttribute("aria-label", lab.trim());
    var lbl = document.querySelector('label[for="' + sel.id + '"]'); if (lbl) lbl.setAttribute("for", "");
    var menu = document.createElement("div"); menu.className = "dd-menu dd-left"; menu.dataset.ddMenu = name; menu.setAttribute("role", "menu"); menu.hidden = true;
    wrap.appendChild(btn); wrap.appendChild(menu);
    sel._dd = { btn: btn, menu: menu };
    new MutationObserver(function () { App.syncSelect(sel); }).observe(sel, { childList: true });
    App.syncSelect(sel);
  };
  // Searchable dropdowns (#128): lists that can be long get a "Type to filter" box + "No match".
  // Owner, Assigned to, Sales rep, Source, Branch, Package, Staff / trainer / approver pickers, State, Region; plus any list of 10+.
  // Short fixed lists (gender, temperature, stage, country code, method, discount reason…) stay plain.
  App.SEARCH_SELECT = /^(fOwner|fRep|mRep|fBranch|fSource|fRegion|qlOwner|qlBranch|qlSource|assignUser|assignManyUser|ffAssign.*|movePerson|pickSe|cvRep|cvPkg.*|trTrainer|trApprover|qrAsk|qPkg|qTrainer|sfBranch|brState|brRegion|fiItem.*)$/;
  App.isSearchSelect = function (sel) {
    return sel.dataset.search != null || App.SEARCH_SELECT.test(sel.id) || sel.name === "source" || sel.classList.contains("ff-assign") || sel.options.length >= 10;
  };
  // Staff pickers (#135): an option whose value is a staff id shows "Name (SE)" with a branch line below.
  App.staffLabel = function (op) {
    var u = op && op.value && /^u\d+$/.test(op.value) && DUMMY.users.filter(function (x) { return x.id === op.value; })[0]; if (!u) return null;
    var r = (DUMMY.roles.filter(function (x) { return x.key === u.roleKey; })[0] || {}).short || "";
    var mine = App.demoUser && App.demoUser() && App.demoUser().id === u.id;
    return { name: u.name + (r ? " (" + r + ")" : "") + (mine ? " · me" : ""), sub: (u.branchIds || []).map(App.branchName).join(", ") || "—" };
  };
  App.syncSelect = function (sel) {
    if (!sel || !sel._dd) return;
    var o = sel.options[sel.selectedIndex], first = sel.options[0];
    var so = o && App.staffLabel(o);
    sel._dd.btn.innerHTML = '<span class="pill-text">' + esc(so ? so.name : o ? o.text : "") + "</span>" + App.icon("chevron-down", "ico-sm");
    sel._dd.btn.classList.toggle("is-set", !!o && !!first && o !== first && sel.dataset.noHighlight == null);
    sel._dd.btn.disabled = sel.disabled;
    var search = App.isSearchSelect(sel);
    sel._dd.menu.classList.toggle("dd-searchable", search);
    sel._dd.menu.innerHTML = (search ? '<div class="dd-search">' + App.icon("search") + '<input class="input" type="text" data-dd-search placeholder="Type to filter" aria-label="Filter ' + esc(sel._dd.btn.getAttribute("aria-label") || "list") + '" autocomplete="off"></div>' : "") +
      Array.prototype.map.call(sel.options, function (op) {
      var st = App.staffLabel(op);
      return '<button class="dd-item" role="menuitemradio" tabindex="-1" data-sel="' + esc(sel.id) + '" data-val="' + esc(op.value) +
        '" aria-checked="' + (op.selected) + '"><span class="dd-check">' + (op.selected ? App.icon("check") : "") + "</span><span>" +
        (st ? esc(st.name) + '<span class="dd-sub" data-staff-sub>' + esc(st.sub) + "</span>" : esc(op.text)) + "</span></button>";
    }).join("") + (search ? '<div class="dd-empty muted" data-dd-nomatch hidden>No match</div>' : "");
  };
  App.syncAllSelects = function (root) { $all("select", root).forEach(function (s) { if (s._dd) App.syncSelect(s); }); };

  // ---------- Navigation ----------
  var GROUPS = [
    { label: "Daily work", items: [
      { key: "today", label: "Today", path: "features/today/index.html", badge: "attention" },
      { key: "followups", label: "Follow-ups", path: "features/followups/index.html", badge: "dueToday" },
      { key: "tasks", label: "Tasks", path: "features/tasks/index.html", badge: "openTasks" }] },
    { label: "CRM", items: [
      { key: "leads", label: "Leads", path: "features/leads/index.html" },
      { key: "clients", label: "Clients", path: "features/clients/index.html" },
      { key: "ptclients", label: "PT clients", path: "features/pt-clients/index.html", perm: "ptclients.view" },   // #152
      { key: "assessments", label: "Assessments", path: "features/assessments/index.html", perm: "assessment.work" }] },   // #161
    // #157: Staff group: Trainer availability (+ leaves, trainer profile). Grid row staff.availability.
    { label: "Staff", perm: "staff.availability", items: [
      { key: "availability", label: "Trainer availability", path: "features/staff/availability.html", perm: "staff.availability" }] },
    // #142: Reports group, shown only when a report's grid row is not None.
    { label: "Reports", perm: "reports.collections", items: [
      { key: "collections", label: "Collections", path: "features/reports/collections.html", perm: "reports.collections" }] }
  ];
  var SETTINGS = { key: "settings", label: "Settings", path: "features/settings/index.html" };
  var BADGE = {
    attention: { cls: "red", say: "need attention (overdue or no follow-up)" },
    dueToday: { cls: "amber", say: "follow-ups overdue or due today" },   // #173 = page cards Overdue + Today
    openTasks: { cls: "neutral", say: "open tasks" }
  };
  App.built = ["today", "followups", "tasks", "leads", "clients", "ptclients", "assessments", "availability", "settings", "collections"]; // screens that exist; others show a toast instead of a broken link

  var app, root, active, isTablet = { get matches() { return App.screen() !== "desktop"; } };   // #170: from tokens.css

  function navItem(n, counts) {
    var built = App.built.indexOf(n.key) > -1 && n.path;
    var attrs = built ? 'href="' + root + n.path + '"' : 'href="#" data-toast="' + (n.key === "tasks" ? "Tasks page comes in Release 2" : n.label + " screen is not built yet") + '" data-toast-kind=""';   // #171 B9
    var badge = "";
    if (n.badge && counts[n.badge] > 0) {
      var c = counts[n.badge], b = BADGE[n.badge];
      badge = '<span class="nav-badge ' + b.cls + '" aria-label="' + c + " " + b.say + '">' + (c > 99 ? "99+" : c) + "</span>";
    }
    var on = n.key === active;
    return '<a class="nav-item' + (on ? " active" : "") + '" ' + attrs + ' data-tip="' + n.label + '"' + (on ? ' aria-current="page"' : "") + ">" +
      '<span class="nav-icon">' + App.icon(n.key) + badge + '</span><span class="nav-label">' + n.label + "</span></a>";
  }

  function renderSidebar() {
    var counts = App.counts(), u = App.demoUser(), collapsed = app.classList.contains("sb-collapsed"), unseen = App.WhatsNew.unseen().length;
    $(".sidebar", app).innerHTML =
      '<div class="sb-brand"><div class="sb-logo" aria-hidden="true">FL</div><div class="sb-text">' +
        '<div class="sb-name">Fitness Labs</div><div class="sb-branch">' + esc(App.branchName(App.state.branchId)) + "</div></div></div>" +
      '<nav class="sb-nav" aria-label="Main">' + GROUPS.filter(function (g) { var s = g.perm && App.can(g.perm); return !g.perm || (s && s !== "None"); }).map(function (g) {
        return '<div class="sb-group"><div class="sb-group-label">' + g.label + "</div>" +
          g.items.filter(function (n) { var s = n.perm && App.can(n.perm); return !n.perm || (s && s !== "None"); }).map(function (n) { return navItem(n, counts); }).join("") + "</div>";
      }).join("") + "</nav>" +
      '<div class="sb-bottom">' + navItem(SETTINGS, counts) +
        '<button class="nav-item sb-toggle" data-sb-toggle data-tip="' + (collapsed ? "Expand sidebar" : "Collapse sidebar") +
          '" aria-label="' + (collapsed ? "Expand sidebar" : "Collapse sidebar") + '" aria-expanded="' + !collapsed + '">' +
          '<span class="nav-icon">' + App.icon(collapsed ? "chevrons-right" : "chevrons-left") + '</span><span class="nav-label">Collapse</span></button>' +
        '<div class="sb-user" data-tip="' + esc(App.userLabel(u)) + '"><span class="avatar">' + esc(App.initials(u.name)) + "</span>" +
          '<span class="sb-user-text"><span class="sb-user-name">' + esc(u.name) + '</span><span class="sb-user-role">' + esc(App.roleShort(u) + (u.branchIds.length && u.branchIds.length < DUMMY.branches.length ? " · " + App.userBranches(u) : u.branchIds.length ? " · All branches" : "")) + "</span></span></div>" +
        // Two lines under the user (#124): What's new (unseen count) + a small grey version line.
        '<button class="nav-item sb-news" data-whats-new data-tip="What&#39;s new" aria-label="What&#39;s new' + (unseen ? ", " + unseen + " new" : "") + '">' +
          '<span class="nav-icon">' + App.icon("info") + (unseen ? '<span class="nav-badge neutral" data-news-count>' + unseen + "</span>" : "") + "</span>" +
          '<span class="nav-label">What&#39;s new</span></button>' +
        '<div class="sb-version" data-version>' + esc(App.buildLine()) + "</div>" +
      "</div>";
  }

  // ---------- What's new (#124) ----------
  // #155: "Version 0.18.0 · built 8 Dec 2026" (+ commit) in the sidebar footer.
  App.buildLine = function () { var b = DUMMY.build || {}; return "Version " + App.empty(b.version) + " · built " + (b.date ? App.fmtIsoDate(b.date) : "—") + " · " + App.empty(b.commit); };
  App.WhatsNew = {
    // "Seen" is remembered per user in localStorage (#125). Wrapped: storage can be blocked.
    key: function () { return "mock.newsSeen." + ((App.demoUser() || {}).id || "anon"); },
    seen: function () { try { return (localStorage.getItem(App.WhatsNew.key()) || "").split(",").filter(Boolean); } catch (e) { return []; } },
    markSeen: function () { try { localStorage.setItem(App.WhatsNew.key(), DUMMY.releaseNotes.map(function (n) { return n.id; }).join(",")); } catch (e) {} },
    unseen: function () { var s = App.WhatsNew.seen(); return DUMMY.releaseNotes.filter(function (n) { return s.indexOf(n.id) < 0; }); },
    open: function () {
      var m = App.makeModal("newsModal"), s = App.WhatsNew.seen();
      m.title.textContent = "What's new";
      m.body.innerHTML = DUMMY.releaseNotes.length ? '<ul class="news-list">' + DUMMY.releaseNotes.map(function (n) {
        return '<li><div class="row row-tight"><strong>' + esc(n.title) + "</strong>" + (s.indexOf(n.id) < 0 ? ' <span class="badge badge-info">New</span>' : "") +
          '</div><div class="cell-sub">' + esc(App.formatDate(n.date)) + "</div><p>" + esc(n.text) + "</p></li>";
      }).join("") + "</ul>" : '<p class="muted">Nothing new yet.</p>';
      m.body.innerHTML += '<p class="sb-version">' + esc(App.buildLine()) + "</p>";
      m.foot.innerHTML = '<button class="btn btn-primary" data-close>Close</button>';
      App.openModal("newsModal");
      App.WhatsNew.markSeen();
      render();
    }
  };

  function menuItem(attrs, label, selected, icon) {
    return '<button class="dd-item" role="' + (selected == null ? "menuitem" : "menuitemradio") + '" tabindex="-1" ' + attrs +
      (selected == null ? "" : ' aria-checked="' + selected + '"') + ">" +
      '<span class="dd-check">' + (selected ? App.icon("check") : icon ? App.icon(icon) : "") + "</span><span>" + label + "</span></button>";
  }

  // Branch switcher (#124): grouped by region; a search box from 6 branches.
  App.BRANCH_SEARCH_FROM = 6;
  function branchMenu(br) {
    var many = DUMMY.branches.length >= App.BRANCH_SEARCH_FROM;
    var groups = DUMMY.regions.map(function (r) { return { r: r, list: DUMMY.branches.filter(function (b) { return b.regionId === r.id; }) }; })
      .concat([{ r: { name: "No region" }, list: DUMMY.branches.filter(function (b) { return !App.byId(DUMMY.regions, b.regionId); }) }])
      .filter(function (g) { return g.list.length; });
    return (many ? '<div class="dd-search">' + App.icon("search") + '<input class="input" type="text" data-branch-search placeholder="Search branches" aria-label="Search branches" autocomplete="off"></div>' : "") +
      menuItem('data-branch="all"', "All branches", br === "all") +
      groups.map(function (g) {
        return '<div class="dd-group" data-branch-group><div class="dd-sublabel">' + esc(g.r.name) + "</div>" +
          g.list.map(function (b) { return menuItem('data-branch="' + b.id + '" data-branch-name="' + esc((b.name + " " + (b.city || "") + " " + g.r.name).toLowerCase()) + '"', esc(b.name), br === b.id); }).join("") + "</div>";
      }).join("") + '<div class="dd-empty muted" data-branch-none hidden>No branch matches</div>';
  }
  function filterBranches(q) {
    q = q.toLowerCase().trim(); var any = false;
    $all("[data-branch-group]").forEach(function (g) {
      var vis = 0;
      $all("[data-branch-name]", g).forEach(function (i) { var on = !q || i.dataset.branchName.indexOf(q) > -1; i.hidden = !on; if (on) vis++; });
      g.hidden = !vis; if (vis) any = true;
    });
    var all = $('[data-branch="all"]'); if (all) all.hidden = !!q;
    var none = $("[data-branch-none]"); if (none) none.hidden = any;
  }
  App.filterBranches = filterBranches;
  // Filter a searchable select menu (#128). The first option ("All …" / "Choose…") stays visible.
  App.filterMenu = function (menu, q) {
    q = String(q || "").toLowerCase().trim(); var shown = 0, list = $all("[data-sel]", menu);
    list.forEach(function (b, i) { var on = !q || i === 0 && !b.dataset.val || b.textContent.toLowerCase().indexOf(q) > -1; b.hidden = !on; if (on && (b.dataset.val || i > 0)) shown++; });
    var nm = $("[data-dd-nomatch]", menu); if (nm) nm.hidden = shown > 0;
  };

  // #172 add-on 3: View as Role -> Branch -> Person. One person in the role (CEO) = switch at once; else a small modal.
  App.viewAs = function (role) {
    var ppl = App.viewAsPeople(role);
    if (ppl.length <= 1) { App.setViewAs(role, ppl[0] ? ppl[0].id : null); return; }
    var cur = App.demoUser(), st = { role: role, branch: null, person: null };
    var brs = App.viewAsBranches(role);
    st.branch = cur && cur.role === role ? (brs.filter(function (b) { return cur.branchIds.indexOf(b.id) > -1; })[0] || brs[0]).id : brs[0].id;
    st.person = cur && cur.role === role ? cur.id : null;
    var m = App.makeModal("viewAsModal");
    function chip(k, v, label, on, sub) { return '<button type="button" class="chip' + (on ? " selected" : "") + '" role="radio" aria-checked="' + on + '" data-va="' + k + '" data-v="' + v + '">' + esc(label) + (sub ? ' <span class="muted">' + esc(sub) + "</span>" : "") + "</button>"; }
    function draw() {
      var list = App.viewAsPeople(st.role, st.branch); if (!list.some(function (u) { return u.id === st.person; })) st.person = list.length === 1 ? list[0].id : null;
      m.title.textContent = "View as · " + st.role;
      m.body.innerHTML = '<p class="help">Demo tool. Every page then shows this person\'s own leads and clients, their branch and their permissions. Kept until the tab closes.</p>' +
        '<div class="field"><label>Branch</label><div class="chips" role="radiogroup" aria-label="Branch" data-va-branches>' + App.viewAsBranches(st.role).map(function (b) { return chip("branch", b.id, b.name, b.id === st.branch, App.viewAsPeople(st.role, b.id).length + " " + (App.viewAsPeople(st.role, b.id).length === 1 ? "person" : "people")); }).join("") + "</div></div>" +
        '<div class="field"><label>Person <span class="req">*</span></label><div class="chips" role="radiogroup" aria-label="Person" data-va-people>' + list.map(function (u) { return chip("person", u.id, u.name, u.id === st.person, u.branchIds.length > 1 ? u.branchIds.map(App.branchName).join(", ") : ""); }).join("") + '</div><span class="error" data-va-err hidden>Choose the person.</span></div>';
    }
    m.body.onclick = function (e) { var c = e.target.closest("[data-va]"); if (!c) return; st[c.dataset.va] = c.dataset.v; draw(); };
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>View as this person</button>';
    m.foot.querySelector("[data-save]").onclick = function () { if (!st.person) { m.body.querySelector("[data-va-err]").hidden = false; return; } App.close(m.el); App.setViewAs(st.role, st.person); };
    draw(); App.openModal("viewAsModal");
  };
  function renderTopbar() {
    var counts = App.counts(), u = App.demoUser(), role = App.state.role, br = App.state.branchId;
    var title = app.dataset.title || (GROUPS.concat([{ items: [SETTINGS] }]).reduce(function (a, g) { return a.concat(g.items); }, [])
      .filter(function (n) { return n.key === active; })[0] || {}).label || "";
    var navIco = (GROUPS.concat([{ items: [SETTINGS] }]).reduce(function (a, g) { return a.concat(g.items); }, []).filter(function (n) { return n.key === active; })[0] || {}).key;
    $(".tb-title", app).innerHTML = (title ? '<span class="title-ico" aria-hidden="true">' + App.icon(ICONS[navIco] ? navIco : "info") + "</span>" : "") + '<span class="tb-title-text">' + esc(title) + "</span>";   // #176: icon next to every page title
    if (App._pageHelp) App.setPageHelp(App._pageHelp);
    var tmp = document.createElement("div");
    tmp.innerHTML =
      '<div class="tb-right">' +
        // #172 add-on 3: "Viewing as: Priya · SE · Sec 31" (cut with … when narrow; full text in the shared tooltip)
        '<button class="demo-chip" data-dd="user" aria-haspopup="menu" data-tip-title="Viewing as ' + esc(u.name) + '" data-tip="' + esc(role + " · " + (u.branchIds.length >= DUMMY.branches.length ? "All branches" : u.branchIds.map(App.branchName).join(", ") || "No branch") + ". Demo tool: pick a role, branch and person to see the app as them.") + '">' + App.icon("eye") +
          '<span class="dc-long">Viewing as:</span><span class="dc-short">As:</span><strong class="dc-role">' + esc(App.viewAsLabel()) + "</strong></button>" +
        '<button class="btn btn-primary" data-new-lead>' + App.icon("plus") + "Lead</button>" +
        '<button class="btn btn-ghost icon-btn" data-report-bug title="Report a bug" aria-label="Report a bug">' + App.icon("bug") + "</button>" +   // #155
        '<div class="dd">' +
          '<button class="pill" data-dd="branch" aria-haspopup="menu" aria-expanded="false" aria-label="Branch: ' + esc(App.branchName(br)) + '">' +
            App.icon("building") + '<span class="pill-text">' + esc(App.branchName(br)) + "</span>" + App.icon("chevron-down", "ico-sm") + "</button>" +
          '<div class="dd-menu" data-dd-menu="branch" role="menu" hidden>' +
            '<div class="dd-label">Branch</div>' + branchMenu(br) +
          "</div></div>" +
        '<div class="dd">' +
          '<button class="icon-round" data-dd="bell" aria-haspopup="menu" aria-expanded="false" aria-label="Notifications' +
            (counts.unread ? ", " + counts.unread + " unread" : "") + '">' + App.icon("bell") +
            (counts.unread ? '<span class="dot">' + counts.unread + "</span>" : "") + "</button>" +
          '<div class="dd-menu dd-wide" data-dd-menu="bell" role="menu" hidden>' +
            '<div class="dd-label dd-label-row"><span>Notifications</span>' +
              (counts.unread ? '<button class="link-btn" data-mark-read tabindex="-1">Mark all read</button>' : "") + "</div>" +
            App.Notify.mine().map(function (n) {
              return '<button class="dd-item notif' + (n.unread ? " unread" : "") + '" role="menuitem" tabindex="-1" data-notif="' + n.id + '">' +
                '<span class="dd-check">' + App.icon("clock") + '</span><span><span class="notif-text">' + esc(n.text) +
                '</span><span class="notif-time">' + esc(App.formatDate(n.at)) + (n.unread ? " · Unread" : "") + "</span></span></button>";
            }).join("") +
          "</div></div>" +
        '<div class="dd">' +
          '<button class="avatar-btn" data-dd="user" aria-haspopup="menu" aria-expanded="false" aria-label="Account menu for ' + esc(u.name) + '">' +
            '<span class="avatar">' + esc(App.initials(u.name)) + "</span></button>" +
          '<div class="dd-menu dd-right" data-dd-menu="user" role="menu" hidden>' +
            '<div class="dd-user"><span class="avatar avatar-lg">' + esc(App.initials(u.name)) + '</span><span><strong>' + esc(u.name) +
              '</strong><span class="sb-user-role">' + esc(App.roleShort(u) + (u.branchIds.length && u.branchIds.length < DUMMY.branches.length ? " · " + App.userBranches(u) : u.branchIds.length ? " · All branches" : "")) + "</span></span></div>" +
            '<div class="dd-label dd-demo">View as (demo)</div>' +
            // #150: Trainer opens the trainer app as a demo trainer; "Client (member app)" opens the client app as a demo client.
            DUMMY.roles.map(function (r) { return r.key === "TRAINER" ? menuItem('data-demo-app="trainer"', esc(r.name) + ' <span class="cell-sub">· trainer app</span>', false) : menuItem('data-role="' + esc(r.name) + '"', esc(r.name), r.name === role); }).join("") +
            menuItem('data-demo-app="client"', 'Client (member app)', false) +
            menuItem('data-demo-app="bugs"', 'SuperAdmin · bug reports', false) +
            '<div class="dd-sep"></div>' +
            menuItem('data-toast="My profile comes later" data-toast-kind=""', "My profile", null, "user") +
            menuItem('data-toast="Sign out is not part of the mockup" data-toast-kind=""', "Sign out", null, "logout") +
          "</div></div>" +
      "</div>";
    $(".tb-right", app).replaceWith(tmp.firstChild);
  }

  // #143: "mock:data" can fire before the shell is built (a data sweep at load, or a page with no data-shell) -> nothing to draw yet.
  function render() { if (!app || !$(".sidebar", app)) return; renderSidebar(); renderTopbar(); }

  // ---------- Sidebar collapse ----------
  function setCollapsed(c, remember) {
    app.classList.toggle("sb-collapsed", c);
    app.classList.toggle("sb-overlay-open", !c && isTablet.matches);
    if (remember) App.sessionSet("sidebar", c ? "collapsed" : "expanded");
    renderSidebar();
  }
  function initialCollapsed() {
    var saved = App.sessionGet("sidebar");
    if (isTablet.matches) return true;            // tablet always starts collapsed
    if (saved) return saved === "collapsed";      // a toggle this session wins
    return App.prefs.sidebar === "collapsed";     // Settings > Display > Sidebar default
  }

  // ---------- Dropdowns ----------
  var openDD = null; // { menu, trigger }
  function closeDD(restore) {
    if (!openDD) return false;
    openDD.menu.hidden = true;
    $all('[data-dd="' + openDD.name + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    if (restore && openDD.trigger && document.contains(openDD.trigger)) openDD.trigger.focus();
    openDD = null; return true;
  }
  function items(menu) { return $all(".dd-item:not([hidden]), [data-mark-read], [data-branch-search], [data-dd-search]", menu).filter(function (x) { return !x.closest("[hidden]"); }); }
  // #172 add-on 2: a form dropdown (App.enhanceSelect) opens as a fixed layer under its input: at least as wide as the input,
  // left-aligned to it, flipped up / shifted left so it is never cut off by a drawer, modal or the screen edge.
  function placeMenu(menu, trigger) {
    var wrap = menu.closest(".dd-select"); if (!wrap) return;
    var btn = trigger && wrap.contains(trigger) ? trigger : wrap.querySelector(".select-btn"); if (!btn) return;
    menu.classList.add("dd-fixed"); menu.style.left = menu.style.top = menu.style.bottom = ""; menu.style.minWidth = "";
    var r = btn.getBoundingClientRect(), box = (btn.closest(".drawer, .modal") || document.documentElement).getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, gap = 4;
    var lo = Math.max(0, box.left), hi = Math.min(vw, box.right || vw);
    menu.style.minWidth = r.width + "px"; menu.style.maxWidth = Math.max(r.width, hi - lo - 2 * gap) + "px";
    var anchored = !!wrap.querySelector("[data-below]");   // #178: anchored lists keep the button's left edge; they get narrower instead
    if (anchored) menu.style.maxWidth = Math.max(r.width, hi - r.left - gap) + "px";
    var w = menu.offsetWidth, h = menu.offsetHeight, x = r.left;
    if (!anchored && x + w > hi - gap) x = Math.max(lo + gap, hi - gap - w);
    var below = vh - r.bottom - gap, above = r.top - gap;
    menu.style.left = x + "px";
    if (h > below && above > below && !wrap.querySelector("[data-below]")) { menu.style.top = "auto"; menu.style.bottom = (vh - r.top + gap) + "px"; menu.style.maxHeight = above - gap + "px"; }
    else { menu.style.top = (r.bottom + gap) + "px"; menu.style.maxHeight = Math.max(160, below - gap) + "px"; }
    // a transformed ancestor (drawer slide-in) moves "fixed" boxes: correct by the measured offset
    var m2 = menu.getBoundingClientRect(), dx = m2.left - x, wantTop = menu.style.top !== "auto" ? r.bottom + gap : null;
    if (Math.abs(dx) > 0.5) menu.style.left = (x - dx) + "px";
    if (wantTop != null && Math.abs(m2.top - wantTop) > 0.5) menu.style.top = (wantTop - (m2.top - wantTop)) + "px";
  }
  App.placeMenu = placeMenu;
  window.addEventListener("scroll", function (e) { if (openDD && openDD.menu.classList.contains("dd-fixed") && !(e.target.nodeType === 1 && openDD.menu.contains(e.target))) closeDD(false); }, true);
  window.addEventListener("resize", function () { if (openDD && openDD.menu.classList.contains("dd-fixed")) closeDD(false); });
  function openMenu(name, trigger) {
    collapseSearch();
    closeDD(false);
    var menu = $('[data-dd-menu="' + name + '"]'); if (!menu) return;
    menu.hidden = false;
    $all('[data-dd="' + name + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
    openDD = { name: name, menu: menu, trigger: trigger };
    placeMenu(menu, trigger);
    var list = items(menu), sel = menu.querySelector('[aria-checked="true"]') || list[0], srch = menu.querySelector("[data-dd-search]");
    if (srch) { srch.value = ""; App.filterMenu(menu, ""); srch.focus(); }   // searchable list: type right away (#128)
    else if (sel) sel.focus();
  }

  // ---------- Inline search (decision #34): the top-bar field expands in place ----------
  var sIndex = 0;
  function sBox() { return $("[data-tb-search]"); }
  function sInput() { return $("[data-search-input]"); }
  function searchHTML() {
    return '<div class="tb-search" data-tb-search>' +
      '<div class="tb-search-box">' + App.icon("search") +
        '<input type="text" class="tb-search-input" data-search-input autocomplete="off" spellcheck="false" role="combobox" ' +
          'aria-label="Search leads, clients, FF ID (Ctrl K)" aria-expanded="false" aria-controls="tbSearchResults" placeholder="Search leads, clients, FF ID…">' +
        "<kbd data-search-kbd>Ctrl K</kbd></div>" +
      '<div class="tb-search-results" id="tbSearchResults" role="listbox" hidden></div></div>';
  }
  function sResults() {
    var q = (sInput().value || "").toLowerCase().trim();
    var recent = App.visibleLeads("all").slice().sort(function (a, b) { return new Date(b.lastActivityAt) - new Date(a.lastActivityAt); });
    if (q) recent = recent.filter(function (p) { return p.name.toLowerCase().indexOf(q) > -1 || App.phoneMatches(p, q)   /* E.164 (#119) */; });
    var res = recent.slice(0, 5);
    // #135 global search: my visible clients too (name, mobile, client no, FF ID).
    if (q && App.visibleClients) res = res.concat(App.visibleClients("all").filter(function (p) {
      return p.name.toLowerCase().indexOf(q) > -1 || App.phoneMatches(p, q) || (p.clientNo || "").toLowerCase() === q || (p.ffId || "").toLowerCase() === q;
    }).slice(0, 5));
    return res;
  }
  function renderSearch() {
    var res = sResults(), q = sInput().value.trim(), box = $("#tbSearchResults");
    // #133: exact match (mobile / email / FF ID / client no) across the company -> cards with actions.
    var exact = q && App.findExact && App.crossCards ? App.findExact(q).filter(function (p) { return App.Cross.hidden(p); }) : [];
    sIndex = Math.min(sIndex, Math.max(res.length - 1, 0));
    box.innerHTML = (res.length
      ? res.map(function (p, i) {
          var cl = p.kind === "Client", head = i === 0 || (res[i - 1].kind === "Client") !== cl ? '<div class="pal-section" data-pal-sec="' + (cl ? "clients" : "leads") + '">' + (cl ? "Clients" : q ? "Leads" : "Recent leads") + "</div>" : "";
          return head + '<div class="pal-item' + (i === sIndex ? " active" : "") + '" role="option" id="sr-' + p.id + '" aria-selected="' + (i === sIndex) + '" data-sr-id="' + p.id + '">' +
            '<span class="avatar avatar-sm">' + esc(App.initials(p.name)) + '</span><span class="pal-main"><span>' + esc(p.name) +
            '</span><span class="pal-sub">' + esc(p.cc + " " + p.mobile) + (cl ? " · " + esc(App.empty(p.clientNo)) : "") + " · " + esc(App.branchName(p.branchId)) + "</span></span>" +
            (cl ? '<span class="badge badge-success">Client</span>' : '<span class="badge badge-info">Lead</span>') + "</div>";
        }).join("")
      : '<div class="pal-empty">No leads or clients match "' + esc(q) + '".' +
          (/^[+\d\s-]{6,}$/.test(q) ? ' <button type="button" class="btn btn-sm btn-primary" data-sr-create>' + App.icon("plus", "ico-sm") + "Create lead with this number</button>" : "") + "</div>") +
      (exact.length ? '<div class="pal-cross" data-pal-cross>' + App.crossCards(exact) + "</div>" : "") +
      '<div class="pal-foot">' + App.icon("search", "ico-sm") + " Exact mobile, email, FF ID or client no also finds people of other branches.</div>";
    sInput().setAttribute("aria-activedescendant", res[sIndex] ? "sr-" + res[sIndex].id : "");
  }
  function expandSearch() {
    var s = sBox(); if (!s || s.classList.contains("open")) return;
    closeDD(false);
    s.classList.add("open"); sIndex = 0;
    sInput().setAttribute("aria-expanded", "true"); $("[data-search-kbd]").textContent = "Esc";
    $("#tbSearchResults").hidden = false; renderSearch();
  }
  App.closeSearch = function () { return collapseSearch(); };
  function collapseSearch() {
    var s = sBox(); if (!s || !s.classList.contains("open")) return false;
    s.classList.remove("open");
    $("#tbSearchResults").hidden = true; sInput().value = "";
    sInput().setAttribute("aria-expanded", "false"); $("[data-search-kbd]").textContent = "Ctrl K";
    if (document.activeElement === sInput()) sInput().blur();
    return true;
  }
  App.isSearchOpen = function () { var s = sBox(); return !!s && s.classList.contains("open"); };
  function chooseResult(id) {
    collapseSearch();
    var pp = App.byId(DUMMY.people, id);
    if (pp && pp.kind === "Client" && App.openProfile) App.openProfile(id, { state: "normal", list: [id] });   // #135: clients from any page
    else if (App.openLead) App.openLead(id);
    else if (App.openProfile) App.openProfile(id);
    else App.toast("Opening profiles from here comes with the search screen", "");
  }

  // Quick lead (screen 4) lives in profile.js. Pages without it go to the Leads page and open it there.
  function newLead(o) {
    if (App.QuickLead) { App.QuickLead.open(o); return; }
    location.href = root + "features/leads/index.html?new=1" + (o.mobile ? "&mobile=" + encodeURIComponent(o.mobile) : "");
  }

  // Esc order: search → dropdown → tablet overlay sidebar → (app.js) modal → drawer
  App.closeShellLayer = function () {
    if (collapseSearch()) return true;
    if (closeDD(true)) return true;
    if (app && app.classList.contains("sb-overlay-open")) { setCollapsed(true, false); return true; }
    return false;
  };
  App.refreshShell = render;

  // ---------- Events ----------
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-dd]"))) {
      var name = t.dataset.dd;
      if (openDD && openDD.name === name) closeDD(false); else openMenu(name, t);
      return;
    }
    if ((t = e.target.closest("[data-sel]"))) {
      var s = document.getElementById(t.dataset.sel);
      closeDD(true);
      if (s && s.value !== t.dataset.val) { s.value = t.dataset.val; App.syncSelect(s); s.dispatchEvent(new Event("change", { bubbles: true })); }
      return;
    }
    if ((t = e.target.closest("[data-branch]"))) { closeDD(true); App.setBranch(t.dataset.branch); return; }
    if ((t = e.target.closest("[data-report-bug]"))) { closeDD(true); App.reportBug(); return; }
    if ((t = e.target.closest("[data-demo-app]"))) { if (t.dataset.demoApp === "bugs") { closeDD(true); try { sessionStorage.setItem("mock.platform", "1"); } catch (x) {} location.href = root + "features/platform/bug-reports.html"; return; } closeDD(true); location.href = root + App.demoAppUrl(t.dataset.demoApp); return; }
    if ((t = e.target.closest("[data-role]"))) { closeDD(true); App.viewAs(t.dataset.role); return; }
    if ((t = e.target.closest("[data-whats-new]"))) { App.WhatsNew.open(); return; }
    if ((t = e.target.closest("[data-mark-read]"))) {   // "Mark all read" (#120)
      DUMMY.notifications.forEach(function (n) { n.unread = false; });
      closeDD(false); renderTopbar(); App.toast("All notifications marked as read", ""); return;
    }
    if ((t = e.target.closest("[data-notif]"))) {
      var n = App.byId(DUMMY.notifications, t.dataset.notif); if (n) n.unread = false;
      closeDD(false); renderTopbar(); return;
    }
    if (openDD && !e.target.closest(".dd-menu")) closeDD(false);
    if (e.target.closest(".dd-menu .dd-item")) closeDD(false);
    if ((t = e.target.closest("[data-sr-id]"))) { chooseResult(t.dataset.srId); return; }
    if ((t = e.target.closest("[data-sr-create]"))) { var num = sInput().value.trim(); collapseSearch(); newLead({ mobile: num }); return; }
    if (e.target.closest("[data-tb-search]")) { expandSearch(); if (document.activeElement !== sInput()) sInput().focus(); return; }
    collapseSearch(); // outside click
    if (e.target.closest("[data-sb-toggle]")) { setCollapsed(!app.classList.contains("sb-collapsed"), true); return; }
    if (e.target.closest(".sb-scrim")) { setCollapsed(true, false); return; }
    if (e.target.closest("[data-new-lead]")) newLead({});
  });

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (App.isSearchOpen()) collapseSearch(); else { sInput().focus(); expandSearch(); }
      return;
    }
    // Dropdown keyboard
    if (openDD && openDD.menu.contains(document.activeElement)) {
      var list = items(openDD.menu), i = list.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); list[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); list[list.length - 1].focus(); }
      else if (e.key === "Tab") closeDD(false);
      return;
    }
    // Arrow down on a closed trigger opens it
    var trg = e.target.closest && e.target.closest("[data-dd]");
    if (trg && e.key === "ArrowDown") { e.preventDefault(); openMenu(trg.dataset.dd, trg); return; }
    // Search keyboard
    if (App.isSearchOpen() && e.target === sInput()) {
      var res = sResults();
      if (e.key === "ArrowDown") { e.preventDefault(); sIndex = Math.min(sIndex + 1, res.length - 1); renderSearch(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sIndex = Math.max(sIndex - 1, 0); renderSearch(); }
      else if (e.key === "Enter" && res[sIndex]) { e.preventDefault(); chooseResult(res[sIndex].id); }
      else if (e.key === "Tab") collapseSearch();
    }
  });
  document.addEventListener("input", function (e) {
    if (e.target.matches("[data-search-input]")) { sIndex = 0; renderSearch(); }
    if (e.target.matches("[data-branch-search]")) filterBranches(e.target.value);
    if (e.target.matches("[data-dd-search]")) App.filterMenu(e.target.closest(".dd-menu"), e.target.value);
  });
  document.addEventListener("focusin", function (e) { if (e.target.matches && e.target.matches("[data-search-input]")) expandSearch(); });
  document.addEventListener("mock:context", render);
  document.addEventListener("mock:data", render);

  // ---------- Build ----------
  document.addEventListener("DOMContentLoaded", function () {
    app = $("[data-shell]"); if (!app) return;
    active = app.dataset.shell; root = app.dataset.root || "";
    var main = $(".main", app);
    var side = document.createElement("aside"); side.className = "sidebar";
    var content = document.createElement("div"); content.className = "content";
    var top = document.createElement("header"); top.className = "topbar";
    var scrim = document.createElement("div"); scrim.className = "sb-scrim";
    app.insertBefore(side, app.firstChild);
    app.appendChild(scrim);
    app.appendChild(content);
    content.appendChild(top);
    top.innerHTML = '<div class="tb-title"></div>' + searchHTML() + '<div class="tb-right"></div>';
    var setPh = function () { sInput().placeholder = isTablet.matches ? "Search…" : "Search leads, clients, FF ID…"; };
    setPh();
    if (main) content.appendChild(main);
    app.classList.toggle("sb-collapsed", initialCollapsed());
    app.classList.add("shell-ready");   // #171 A4: the placeholder sidebar / top bar give way to the real ones
    render();
    if (active === "settings" && App.Settings) App.Settings.mount(root);   // #157: sub-nav + breadcrumb + title
    App.fillIcons(document);
    // Leaving tablet width removes the overlay state.
    var onMQ = function () { setPh(); app.classList.remove("sb-overlay-open"); if (isTablet.matches) app.classList.add("sb-collapsed"); renderSidebar(); };
    document.addEventListener("mock:screen", onMQ);
  });
  // Bell (#120): the unread count refreshes every 60 s and when the tab gets focus (the real app polls the API).
  // Read notifications older than 90 days are deleted by a nightly job at 02:00 India time (mockup: once on load).
  App.Bell = {
    REFRESH_MS: 60000, KEEP_READ_DAYS: 90,
    refresh: function () { if (app && $(".topbar", app) && !document.querySelector(".dd-menu:not([hidden])")) renderTopbar(); },
    purge: function () {
      var cut = Date.now() - App.Bell.KEEP_READ_DAYS * 864e5, n = DUMMY.notifications.length;
      DUMMY.notifications = DUMMY.notifications.filter(function (x) { return x.unread || new Date(x.at).getTime() >= cut; });
      return n - DUMMY.notifications.length;
    }
  };
  App.Bell.purge();
  setInterval(App.Bell.refresh, App.Bell.REFRESH_MS);
  window.addEventListener("focus", App.Bell.refresh);
})();

// #139: every dropdown uses the same custom look. Any native <select> added to the page is enhanced automatically
// (pages may still call App.enhanceSelect themselves; it is idempotent). Opt out only with data-native (none today).
(function () {
  var pending = false;
  function sweep() {
    pending = false;
    Array.prototype.forEach.call(document.querySelectorAll("select:not([data-native])"), function (s) { if (!s._dd && s.parentNode) App.enhanceSelect(s); });
  }
  function soon() { if (!pending) { pending = true; setTimeout(sweep, 0); } }
  document.addEventListener("DOMContentLoaded", function () {
    soon();
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) {
        var n = list[i].addedNodes[j]; if (n.nodeType === 1 && (n.tagName === "SELECT" || n.querySelector("select"))) { soon(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
})();

// #140 I/J: mobile-first app shell for the trainer and client web apps (apps later). Staff pages keep data-shell.
//   App.mobileShell({ el, app: "Trainer", user: "Sanjay Pillai", tabs: [{ k, t, ic }], active, onTab(k), onLogout(), bell: n })
//   -> { body } (the scroll area). The login screen uses the same header without tabs.
// #148: true when the window is at least this breakpoint wide. #170: k = "phone" | "tablet" (values from tokens.css).
App.mappWide = function (k) { return window.innerWidth >= App.bp(k || "tablet"); };
// ---------- #157 one navigation pattern ----------
// Breadcrumb "Section › Page › Item": every part is a link back. parts = [[label, href], ...]
App.crumbsHtml = function (parts) {
  var esc = App.esc;
  return '<nav class="crumbs" aria-label="Breadcrumb" data-crumbs>' + parts.map(function (x, i) {
    var last = i === parts.length - 1;
    return (i ? '<span class="crumb-sep" aria-hidden="true">›</span>' : "") + '<a href="' + esc(x[1] || "#") + '"' + (last ? ' aria-current="page"' : "") + (x[2] ? " " + x[2] : "") + ">" + esc(x[0]) + "</a>";
  }).join("") + "</nav>";
};
// Settings: one registry for the left sub-nav, the Settings home cards and the breadcrumb. A page shows only when the role can use it.
App.Settings = {
  GROUPS: ["Selling", "Club", "System", "You"],
  PAGES: [
    { k: "packages", g: "Selling", t: "Packages", f: "packages.html", ic: "tag", d: "Membership, PT and Add-ons. Price incl. GST, price history, free items.", can: function () { return App.access.viewMaster("packages"); } },
    { k: "items", g: "Selling", t: "Items & stock", f: "items.html", ic: "box", d: "Accessories, free items, key fobs (tab) and GST rates (tab).", can: function () { return App.access.viewMaster("items") || App.access.stock() || App.access.viewMaster("tax"); } },
    { k: "sales", g: "Selling", t: "Sales rules", f: "sales.html", ic: "flag", d: "Discount limits per role and payment methods (tab).", can: function () { return App.access.viewMaster("salesRules"); } },
    { k: "branches", g: "Club", t: "Branches & staff", f: "branches.html", ic: "building", d: "Branches by region and each staff member's role and branches.", can: function () { return ["admin.viewBranches", "admin.viewStaff", "admin.regions"].some(function (k) { var v = App.can(k); return !!v && v !== "None"; }); } },
    { k: "pt-sessions", g: "Club", t: "PT sessions", f: "pt-sessions.html", ic: "calendar", d: "One policy for all branches: booking, cancel, grace, no-show, PIN. CEO edits.", can: function () { var v = App.can("pt.quote"); return !!v && v !== "None"; } },
    { k: "followups", g: "Club", t: "Follow-ups", f: "followups.html", ic: "clock", d: "Follow-up types and outcomes for the whole company.", can: function () { return App.can("admin.followUps") === true; } },
    // #163 Release 2: new Club pages (nothing existing removed or renamed).
    { k: "assessment", g: "Club", t: "Assessment", f: "assessment.html", ic: "assessments", d: "Re-assessment days, finish window, daily cap, outcomes and forms. CEO edits.", can: function () { var v = App.can("assessment.work"); return App.isTopRole() || v === "Branch" || v === "All"; } },
    { k: "onboarding", g: "Club", t: "Onboarding", f: "onboarding.html", ic: "onboarding", d: "Checklist items for new clients: who does each, days to do, what ticks it.", can: function () { return App.isTopRole(); } },
    { k: "doc-types", g: "Club", t: "Document types", f: "doc-types.html", ic: "note", d: "Types staff pick when uploading a document (ID proof, Photo, Medical form …). CEO adds or switches off.", can: function () { return App.isTopRole(); } },   // #171
    { k: "values", g: "System", t: "General settings", f: "values.html", ic: "settings", d: "Settings values: trial limits, inactivity release, quote validity and more.", can: function () { return App.canEditSettingsValues(); } },
    { k: "roles", g: "System", t: "Roles & permissions", f: "roles.html", ic: "shield", d: "Roles × actions grid, trainer types, audit log. CEO only.", can: function () { return App.can("settings.rolesPermissions") === true; } },
    { k: "display", g: "You", t: "Display", f: "index.html", ic: "eye", d: "Drawer width, density, text size, sidebar.", can: function () { return true; } }
  ],
  visible: function () { return App.Settings.PAGES.filter(function (x) { return x.can(); }); },
  // #177: Settings home view. Below --bp-tablet (1024) always Cards; else the "Settings view" display pref (default Menu).
  view: function () { return App.screen && App.screen() !== "desktop" ? "cards" : (App.prefs.settingsView === "cards" ? "cards" : "menu"); },
  current: function () { var f = location.pathname.split("/").pop() || "index.html"; return App.Settings.PAGES.filter(function (x) { return x.f === f; })[0] || App.Settings.PAGES[App.Settings.PAGES.length - 1]; },
  navHtml: function (root) {
    var cur = App.Settings.current(), vis = App.Settings.visible(), base = root + "features/settings/";
    return '<nav class="set-nav" aria-label="Settings" data-set-nav><div class="set-search"><input class="input" type="search" data-set-search placeholder="Find a setting" aria-label="Find a setting by name" autocomplete="off"><div class="set-results" data-set-results hidden></div></div>' + App.Settings.GROUPS.map(function (g) {
      var l = vis.filter(function (x) { return x.g === g; }); if (!l.length) return "";
      return '<div class="set-nav-group"><div class="set-nav-label">' + g + "</div>" + l.map(function (x) {
        return '<a class="set-nav-item' + (x === cur ? " active" : "") + '" href="' + base + x.f + '" data-set-page="' + x.k + '"' + (x === cur ? ' aria-current="page"' : "") + ">" + App.icon(x.ic, "ico-sm") + "<span>" + App.esc(x.t) + "</span></a>"; }).join("") + "</div>";
    }).join("") + "</nav>";
  },
  // Same header on every settings page: breadcrumb (Settings › Page), title, then the page's own filter row / actions.
  mount: function (root) {
    var main = document.querySelector(".main"); if (!main || main.querySelector("[data-set-nav]")) return;
    var cur = App.Settings.current(), base = root + "features/settings/";
    var head = main.querySelector(".page-head");
    if (!head) { head = document.createElement("div"); head.className = "page-head"; var dbg = main.querySelector(".debug-bar"); main.insertBefore(head, dbg ? dbg.nextSibling : main.firstChild); }
    var old = head.querySelector(".crumbs"); if (old) old.remove();
    head.classList.add("page-head-std");
    head.insertAdjacentHTML("afterbegin", '<div class="ph-left">' + App.crumbsHtml([["Settings", base + "index.html"], [cur.t, base + cur.f]]) + '<h1 class="page-title" data-page-title>' + App.esc(cur.t) + "</h1></div>");
    var wrap = document.createElement("div"); wrap.className = "set-layout";
    var body = document.createElement("div"); body.className = "set-body";
    while (main.firstChild) body.appendChild(main.firstChild);
    wrap.innerHTML = App.Settings.navHtml(root); wrap.appendChild(body); main.appendChild(wrap);
    if (cur.k === "display") wrap.classList.add("set-home");
    document.addEventListener("mock:context", function () { var n = main.querySelector("[data-set-nav]"); if (n) n.outerHTML = App.Settings.navHtml(root); });
    // #163: "Find a setting" searches page names and every setting / list by name (only pages this role can open).
    main.addEventListener("input", function (e) {
      if (!e.target.matches("[data-set-search]")) return;
      var q = e.target.value.trim().toLowerCase(), box = main.querySelector("[data-set-results]");
      if (!q) { box.hidden = true; box.innerHTML = ""; return; }
      var hits = App.Settings.index().filter(function (x) { return (x.t + " " + (x.s || "")).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
      box.hidden = false;
      box.innerHTML = hits.length ? hits.map(function (x) { return '<a class="set-hit" href="' + base + x.href + '" data-set-hit><span>' + App.esc(x.t) + '</span><span class="cell-sub">' + App.esc(x.where) + "</span></a>"; }).join("")
        : '<div class="muted set-hit" data-set-nohit>No setting matches "' + App.esc(e.target.value.trim()) + '"</div>';
    });
  },
  // Everything findable by name: pages, settings values, Assessment / Onboarding lists, page tabs.
  index: function () {
    var D = window.DUMMY, vis = App.Settings.visible().map(function (x) { return x.k; }), out = [];
    function on(k) { return vis.indexOf(k) > -1; }
    App.Settings.visible().forEach(function (x) { out.push({ t: x.t, s: x.d, where: x.g + " › page", href: x.f }); });
    if (on("values")) D.settingDefs.filter(function (d) { return !d.page; }).forEach(function (d) { out.push({ t: d.label, s: d.hint, where: "System › General settings" + (d.adv ? " › Advanced" : ""), href: "values.html#sv-" + d.key }); });
    if (on("assessment")) {
      D.settingDefs.filter(function (d) { return d.page === "assessment"; }).forEach(function (d) { out.push({ t: d.label, s: d.hint, where: "Club › Assessment" + (d.adv ? " › Advanced" : ""), href: "assessment.html#sv-" + d.key }); });
      out.push({ t: "Assessment outcomes", s: "outcome list", where: "Club › Assessment", href: "assessment.html#outcomes" }, { t: "Assessment forms", s: "forms list upload", where: "Club › Assessment", href: "assessment.html#forms" });
    }
    if (on("onboarding")) out.push({ t: "Onboarding checklist items", s: "FF ID key fob documents client app login intro session", where: "Club › Onboarding", href: "onboarding.html" });
    if (on("items")) out.push({ t: "Key fobs", s: "fob", where: "Selling › Items & stock › tab", href: "items.html" }, { t: "GST rates", s: "tax categories", where: "Selling › Items & stock › tab", href: "items.html" });
    if (on("sales")) out.push({ t: "Payment methods", s: "upi card cash", where: "Selling › Sales rules › tab", href: "sales.html" }, { t: "Discount limits", s: "max discount", where: "Selling › Sales rules", href: "sales.html" });
    if (on("roles")) out.push({ t: "Permissions", s: "grid roles access", where: "System › Roles & permissions", href: "roles.html" }, { t: "Notification rules", s: "notify", where: "System › Roles & permissions › tab", href: "roles.html?tab=notify" }, { t: "Trainer types", s: "GT PT", where: "System › Roles & permissions › tab", href: "roles.html?tab=trainers" }, { t: "Audit log", s: "history changes", where: "System › Roles & permissions › tab", href: "roles.html?tab=audit" });
    if (on("display")) out.push({ t: "Drawer width", s: "display density text size sidebar", where: "You › Display", href: "index.html" });
    return out;
  }
};
// #155 Report a bug: what happened (required) + optional screenshot; page, user, role, time and version are added automatically.
App.reportBug = function (o) {
  o = o || {};
  var D = window.DUMMY, esc = App.esc, u = App.demoUser ? App.demoUser() : null, m = App.makeModal("bugModal"), b = D.build || {};
  var page = (document.querySelector(".tb-title") && document.querySelector(".tb-title").textContent) || document.title.split(" · ")[0];
  var info = { page: page, url: location.pathname.split("/").slice(-3).join("/"), userId: u ? u.id : null, role: (App.state && App.state.role) || "", at: new Date().toISOString(), version: b.version || "" };
  m.title.textContent = "Report a bug";
  m.body.innerHTML = '<div class="field"><label for="bugText">What happened? <span class="req">*</span></label><textarea class="input" id="bugText" rows="4" placeholder="What did you do, what did you expect, what happened instead?">' + esc(o.text || "") + '</textarea><span class="error" data-bug-err hidden>Tell us what happened.</span></div>' +
    '<div class="field"><label for="bugShot">Screenshot <span class="muted">(optional)</span></label><input class="input" type="file" id="bugShot" accept="image/*"></div>' +
    '<div class="field"><label>Added automatically</label><dl class="kv" data-bug-info><dt>Page</dt><dd>' + esc(info.page || "—") + "</dd><dt>User</dt><dd>" + esc(u ? u.name : "Not set yet") + "</dd><dt>Role</dt><dd>" + esc(info.role || "—") +
    "</dd><dt>Time</dt><dd>" + esc(App.formatDate(info.at)) + "</dd><dt>Version</dt><dd>" + esc(App.buildLine()) + "</dd>" + (o.code ? "<dt>Error</dt><dd>" + esc(o.code) + "</dd>" : "") + "</dl></div>";
  m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Send report</button>';
  m.foot.querySelector("[data-save]").onclick = function () {
    var t = m.body.querySelector("#bugText").value.trim(), f = m.body.querySelector("#bugShot").files;
    m.body.querySelector("[data-bug-err]").hidden = !!t; if (!t) return;
    var n = 1001 + D.bugReports.length, id = "BUG-" + n;
    D.bugReports.unshift(Object.assign({ id: id, text: t, screenshot: f && f[0] ? f[0].name : null, status: "Open", errCode: o.code || null }, info));
    App.close(m.el); App.toast("Thanks · " + id + " sent to the support team", "success"); App.dataChanged && App.dataChanged();
  };
  App.openModal("bugModal");
};
// #155: every error screen says "Something went wrong · ERR-xxxx" (a code to quote in a bug report).
App.errCode = function () { return "ERR-" + (Date.now() % 65536).toString(16).toUpperCase().padStart(4, "0"); };
(function () {
  function stamp() {
    var els = document.querySelectorAll(".banner-danger:not([hidden]), .state");
    Array.prototype.forEach.call(els, function (el) {
      if (el.querySelector("[data-err-code]") || el.closest("[hidden]")) return;
      if (!el.classList.contains("banner-danger") && !/Couldn.t load/.test(el.textContent)) return;
      var c = App.errCode(), s = document.createElement("div"); s.className = "err-code"; s.setAttribute("data-err-code", c);
      s.innerHTML = "Something went wrong · <strong>" + c + '</strong> <button class="link-btn" type="button" data-bug-from="' + c + '">Report a bug</button>';
      el.appendChild(s);
    });
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-bug-from]"); if (b) App.reportBug({ code: b.dataset.bugFrom }); });
  document.addEventListener("DOMContentLoaded", function () {
    stamp();
    try { new MutationObserver(function () { stamp(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); } catch (e) {}
  });
})();
// #150: demo entry points from the staff avatar menu, and the way back.
App.DEMO_TRAINER = "u13"; App.DEMO_CLIENT = "p24";
App.demoAppUrl = function (k) { return k === "trainer" ? "features/trainer-app/index.html?as=" + App.DEMO_TRAINER : "features/client-app/index.html?as=" + App.DEMO_CLIENT; };
App.mobileShell = function (o) {
  var esc = App.esc;
  // #148: o.layout "side" (trainer: left sidebar from 768 px) or "top" (client: top nav from 768 px). Phones keep bottom tabs.
  o.el.className = "mapp" + (o.layout ? " mapp-l-" + o.layout : "");
  o.el.innerHTML = '<header class="mapp-top"><span class="mapp-logo">FL</span><div class="mapp-title"><strong>' + esc(o.title || "") + '</strong><span class="cell-sub">Fitness Labs · ' + esc(o.app) + "</span></div>" +
    '<a class="link-btn mapp-back" href="../../features/today/index.html" data-back-staff title="Back to staff demo">' + App.icon("chevron-left", "ico-sm") + "<span>Back to staff demo</span></a>" +
    (o.user ? (o.bell != null ? '<span class="mapp-bell" title="Notifications" aria-label="' + o.bell + ' new">' + App.icon("bell") + (o.bell ? '<span class="nav-badge">' + o.bell + "</span>" : "") + "</span>" : "") +
      '<button class="btn btn-ghost btn-sm" data-mlogout aria-label="Log out ' + esc(o.user) + '">' + App.icon("logout") + "</button>" : "") + "</header>" +
    '<main class="mapp-body" data-mbody></main>' +
    (o.tabs ? '<nav class="mapp-tabs" aria-label="' + esc(o.app) + '">' + o.tabs.map(function (t) {
      return '<button class="mapp-tab' + (t.k === o.active ? " active" : "") + '" data-mtab="' + t.k + '"' + (t.k === o.active ? ' aria-current="page"' : "") + ">" + App.icon(t.ic) + "<span>" + esc(t.t) + "</span></button>"; }).join("") + "</nav>" : "");
  o.el.onclick = function (e) {
    var t = e.target.closest("[data-mtab]"); if (t && o.onTab) { o.onTab(t.dataset.mtab); return; }
    if (e.target.closest("[data-mlogout]") && o.onLogout) o.onLogout();
  };
  return { body: o.el.querySelector("[data-mbody]") };
};
