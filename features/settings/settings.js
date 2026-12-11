/* Settings: Display preferences (live) + "Coming soon" club setup cards. */
(function () {
  var esc = App.esc;
  // #177: the Display page in the new design = section cards of related preferences (rows keep their keys)
  var SECS = [["Drawers", "drawer", ["drawer"]], ["Text and spacing", "text", ["text", "density"]], ["Top bar and sidebar", "search", ["search", "sidebar"]], ["Settings view", "settings", ["settingsView"]]];
  var PREFS = [
    { k: "drawer", t: "Drawer width", d: "How wide every drawer opens: profiles, Convert / Renew / Upgrade / Assessment / trials, quick lead, settings forms. Tablet always uses 92%.", range: true },
    { k: "density", t: "Density", d: "Padding and spacing between items.",
      o: [["compact", "Compact"], ["comfortable", "Comfortable"], ["spacious", "Spacious"]] },
    { k: "text", t: "Text size", d: "Size of all text in the app (90-120 %).", range: true },
    { k: "search", t: "Search bar width", d: "Width of the search bar in the top bar (200-480 px). Small screens may show it narrower.", range: true },
    { k: "sidebar", t: "Sidebar default", d: "How the sidebar starts on desktop. Tablet always starts collapsed.",
      o: [["expanded", "Expanded"], ["collapsed", "Collapsed"]] },
    { k: "settingsView", t: "Settings view", d: "How the Settings home shows its pages: a left menu or grouped cards. Below 1024 px it is always Cards.",
      o: [["menu", "Menu"], ["cards", "Cards"]] }
  ];
  // Live admin pages (decision #56: placeholder access shown on each page).
  var LIVE = [
    ["tag", "Packages", "Membership, PT and Add-ons. Price incl. GST, price history, free items.", "packages.html"],
    ["box", "Items & stock", "Accessories, free items and the key fob. Branch stock and history.", "items.html?tab=items"],
    ["key", "Key fobs", "Fob numbers per branch, deposits and refunds.", "items.html?tab=fobs"],
    ["percent", "Tax categories", "GST rates used by packages and items.", "items.html?tab=tax"],
    ["flag", "Sales rules · Discount limits", "Highest discount % each role can give on a package.", "sales.html?tab=limits"],
    ["card", "Payment methods", "Cash, UPI, Bank transfer (NEFT / IMPS / Net banking), Card. Add or disable methods.", "sales.html?tab=methods"],
    ["settings", "General settings", "Settings values: free-trial limits, inactivity release, quote validity and more. Opens if you can change at least one.", "values.html"],
    ["clock", "Follow-ups", "Follow-up types and outcomes for the whole company. Add, rename, reorder, switch off.", "followups.html"],
    ["calendar", "PT sessions", "One policy for all branches: who books, free cancel, grace, no-show, trainer pay, PIN. Every save is a new version.", "pt-sessions.html"],
    ["building", "Branches & staff", "Branches by region (city, state, PIN, GSTIN) and each staff member's role and branches.", "branches.html"],
    ["shield", "Roles & permissions", "Fixed roles × actions grid, settings values, trainer types, audit log. CEO only.", "roles.html"]
  ];
  var SOON = [
    ["leads", "Lead sources", "Walk-in, Referral, Facebook, Instagram and more."],
    ["flag", "Lost reasons", "Reasons staff pick when a lead is marked as Lost."],
    ["tasks", "Lead stages", "New, Contacted, Trial, Negotiation. Converted and Lost are fixed."]
  ];

  function render() {
    var rowHtml = function (p) {
      var cur = App.prefs[p.k], def = App.PREF_DEFAULTS[p.k], R = p.range && App.RANGES[p.k], val = R && App.rangeVal(p.k);
      // #170 / #172: drawer width, text size and search bar width = slider (exact value) + quick buttons; Density / Sidebar = buttons
      var rng = R ? '<div class="pref-range"><input type="range" class="range" min="' + R.min + '" max="' + R.max + '" step="1" value="' + val + '" data-pref-range="' + p.k + '" aria-labelledby="pt-' + p.k + '">' +
        '<output class="pref-val" data-pref-out="' + p.k + '">' + val + R.unit + "</output></div>" : "";
      var opts = R ? R.quick : p.o;
      return '<div class="pref-row" data-pref-row="' + p.k + '"><div><div class="pref-title" id="pt-' + p.k + '">' + p.t + '</div><div class="cell-sub">' + p.d + "</div></div>" +
        "<div" + (R ? ' class="pref-ctl"' : "") + ">" + rng + '<div class="seg" role="radiogroup" aria-labelledby="pt-' + p.k + '">' + opts.map(function (o) {
          var on = R ? +o[0] === val : o[0] === String(cur);
          return '<button class="seg-btn' + (on ? " active" : "") + '" role="radio" aria-checked="' + on + '" data-pref="' + p.k + '" data-val="' + o[0] + '">' +
            esc(o[1]) + (R ? (o[1].indexOf(R.unit) < 0 ? ' <span class="muted">' + o[0] + R.unit + "</span>" : "") : "") + (o[0] === def ? ' <span class="muted">(default)</span>' : "") + "</button>";
        }).join("") + "</div></div></div>";
    };
    var byK = {}; PREFS.forEach(function (p) { byK[p.k] = p; });
    document.getElementById("prefs").innerHTML = SECS.map(function (s) {
      return '<section class="card set-sec" data-set-sec="' + s[1] + '"><h3 class="sec-title">' + esc(s[0]) + "</h3>" + s[2].map(function (k) { return rowHtml(byK[k]); }).join("") + "</section>";
    }).join("");
    cardsView();
    // #157: one card per page from App.Settings (same list as the sub-nav); only pages this role can use.
    document.getElementById("soon").innerHTML = App.Settings.visible().filter(function (x) { return x.k !== "display"; }).map(function (s) {
      return '<a class="card soon-card" href="' + s.f + '" data-set-card="' + s.k + '"><span class="tl-ico">' + App.icon(s.ic) + '</span><strong>' + esc(s.t) +
        '</strong><span class="cell-sub">' + esc(s.d) + '</span><span class="badge badge-success">Open</span></a>';
    }).join("") + SOON.map(function (s) {
      return '<div class="card soon-card"><span class="tl-ico">' + App.icon(s[0]) + '</span><strong>' + s[1] +
        '</strong><span class="cell-sub">' + s[2] + '</span><span class="badge">Coming soon</span></div>';
    }).join("");
  }

  // #177 Cards view of the Settings home: one card per page, grouped Selling / Club / System / You (+ Coming soon).
  // Built from the same App.Settings list as the left menu; Display stays inside a card in "You".
  function cardsView() {
    var layout = document.querySelector(".set-layout"), body = document.querySelector(".set-body"); if (!layout || !body) return;
    var cards = App.Settings.view() === "cards", box = document.getElementById("setCards"), disp = document.getElementById("dispSection"), club = document.getElementById("clubSection");
    layout.classList.toggle("set-view-cards", cards);
    var h1 = document.querySelector("[data-page-title]"), crumbs = document.querySelector(".page-head .crumbs");
    if (h1) h1.lastChild.textContent = cards ? "Settings" : "Display";   // Cards = the Settings home; Menu = the Display page
    if (crumbs) crumbs.hidden = cards;
    if (!cards) { if (box) { body.insertBefore(disp, club); box.remove(); } club.hidden = false; return; }
    if (!box) { box = document.createElement("div"); box.id = "setCards"; var ph = body.querySelector(".page-head"); body.insertBefore(box, ph ? ph.nextSibling : body.firstChild); }
    var vis = App.Settings.visible();
    box.innerHTML = App.Settings.GROUPS.map(function (g) {
      var l = vis.filter(function (x) { return x.g === g && x.k !== "display"; });
      if (g === "You") return '<section class="set-group" data-set-group="You"><h2 class="sec-title">You</h2><div data-you></div></section>';
      if (!l.length) return "";
      return '<section class="set-group" data-set-group="' + g + '"><h2 class="sec-title">' + esc(g) + '</h2><div class="grid-auto">' + l.map(function (x) {
        return '<a class="card set-card" href="' + x.f + '" data-set-card="' + x.k + '"><span class="tl-ico">' + App.icon(x.ic) + "</span><strong>" + esc(x.t) + '</strong><span class="cell-sub">' + esc(x.d) + "</span></a>"; }).join("") + "</div></section>";
    }).join("") + '<section class="set-group" data-set-group="soon"><h2 class="sec-title">Coming soon</h2><div class="grid-auto">' + SOON.map(function (s) {
      return '<div class="card set-card set-card-soon"><span class="tl-ico">' + App.icon(s[0]) + "</span><strong>" + s[1] + '</strong><span class="cell-sub">' + s[2] + '</span><span class="badge">Coming soon</span></div>'; }).join("") + "</div></section>";
    box.querySelector("[data-you]").appendChild(disp);
    club.hidden = true;
  }
  window.addEventListener("resize", function () { var c = document.querySelector(".set-layout"); if (c && c.classList.contains("set-view-cards") !== (App.Settings.view() === "cards")) cardsView(); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pref]");
    if (b) { App.setPref(b.dataset.pref, b.dataset.val); App.toast(b.closest(".pref-row").querySelector(".pref-title").textContent + ": " + b.textContent.replace(" (default)", "").replace(/\s+/g, " ").trim(), ""); return; }
    if (e.target.closest("#btnReset")) { App.resetPrefs(); App.toast("Display reset to default", ""); }
    if (e.target.closest("#btnPreview")) App.openProfile("p1");
  });
  // #170 slider: live preview while dragging, saved on release
  document.addEventListener("input", function (e) {
    var r = e.target.closest && e.target.closest("[data-pref-range]"); if (!r) return;
    var k = r.dataset.prefRange, v = App.rangeVal(k, r.value), st = document.documentElement.style;
    if (k === "drawer") st.setProperty("--drawer-pct", v);
    if (k === "text") st.setProperty("--text-scale", v / 100);
    if (k === "search") st.setProperty("--search-px", v);
    var o = document.querySelector('[data-pref-out="' + k + '"]'); if (o) o.textContent = v + App.RANGES[k].unit;
  });
  document.addEventListener("change", function (e) {
    var r = e.target.closest && e.target.closest("[data-pref-range]"); if (!r) return;
    var k = r.dataset.prefRange, v = App.rangeVal(k, r.value);
    App.setPref(k, String(v)); App.toast(r.closest(".pref-row").querySelector(".pref-title").textContent + ": " + v + App.RANGES[k].unit, "");
  });
  // Arrow keys move within a radio group
  document.addEventListener("keydown", function (e) {
    var b = e.target.closest && e.target.closest("[data-pref]"); if (!b || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    var sibs = Array.prototype.slice.call(b.parentNode.children), i = sibs.indexOf(b) + (e.key === "ArrowRight" ? 1 : -1);
    var n = sibs[(i + sibs.length) % sibs.length]; e.preventDefault(); n.click(); var f = document.querySelector('[data-pref="' + n.dataset.pref + '"][data-val="' + n.dataset.val + '"]'); if (f) f.focus();
  });
  document.addEventListener("mock:prefs", render);
  document.addEventListener("mock:context", render);   // View-as change: General settings card follows the role (#121)
  document.addEventListener("DOMContentLoaded", render);
})();
