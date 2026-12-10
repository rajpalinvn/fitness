/* Settings: Display preferences (live) + "Coming soon" club setup cards. */
(function () {
  var esc = App.esc;
  var PREFS = [
    { k: "drawer", t: "Drawer width", d: "How wide every drawer opens: profiles, Convert / Renew / Upgrade / Assessment / trials, quick lead, settings forms. Tablet always uses 92%.", range: true,
      o: [["60", "60%"], ["70", "70%"], ["80", "80%"], ["92", "92%"]] },
    { k: "density", t: "Density", d: "Padding and spacing between items.",
      o: [["compact", "Compact"], ["comfortable", "Comfortable"], ["spacious", "Spacious"]] },
    { k: "text", t: "Text size", d: "Size of all text in the app.",
      o: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] },
    { k: "search", t: "Search bar width", d: "Width of the search bar in the top bar.",
      o: [["narrow", "Narrow"], ["medium", "Medium"], ["wide", "Wide"]] },
    { k: "sidebar", t: "Sidebar default", d: "How the sidebar starts on desktop. Tablet always starts collapsed.",
      o: [["expanded", "Expanded"], ["collapsed", "Collapsed"]] }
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
    document.getElementById("prefs").innerHTML = PREFS.map(function (p) {
      var cur = App.prefs[p.k], def = App.PREF_DEFAULTS[p.k];
      // #170: drawer width = slider 50-95 % (step 1) + quick buttons 60 / 70 / 80 / 92
      var rng = p.range ? '<div class="pref-range"><input type="range" class="range" min="' + App.DRAWER_MIN + '" max="' + App.DRAWER_MAX + '" step="1" value="' + App.drawerPct() + '" data-pref-range="' + p.k + '" aria-labelledby="pt-' + p.k + '">' +
        '<output class="pref-val" data-pref-out="' + p.k + '">' + App.drawerPct() + "%</output></div>" : "";
      return '<div class="pref-row"><div><div class="pref-title" id="pt-' + p.k + '">' + p.t + '</div><div class="cell-sub">' + p.d + "</div></div>" +
        "<div" + (p.range ? ' class="pref-ctl"' : "") + ">" + rng + '<div class="seg" role="radiogroup" aria-labelledby="pt-' + p.k + '">' + p.o.map(function (o) {
          var on = o[0] === String(cur);
          return '<button class="seg-btn' + (on ? " active" : "") + '" role="radio" aria-checked="' + on + '" data-pref="' + p.k + '" data-val="' + o[0] + '">' +
            esc(o[1]) + (o[0] === def ? ' <span class="muted">(default)</span>' : "") + "</button>";
        }).join("") + "</div></div></div>";
    }).join("");
    // #157: one card per page from App.Settings (same list as the sub-nav); only pages this role can use.
    document.getElementById("soon").innerHTML = App.Settings.visible().filter(function (x) { return x.k !== "display"; }).map(function (s) {
      return '<a class="card soon-card" href="' + s.f + '" data-set-card="' + s.k + '"><span class="tl-ico">' + App.icon(s.ic) + '</span><strong>' + esc(s.t) +
        '</strong><span class="cell-sub">' + esc(s.d) + '</span><span class="badge badge-success">Open</span></a>';
    }).join("") + SOON.map(function (s) {
      return '<div class="card soon-card"><span class="tl-ico">' + App.icon(s[0]) + '</span><strong>' + s[1] +
        '</strong><span class="cell-sub">' + s[2] + '</span><span class="badge">Coming soon</span></div>';
    }).join("");
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pref]");
    if (b) { App.setPref(b.dataset.pref, b.dataset.val); App.toast(b.closest(".pref-row").querySelector(".pref-title").textContent + ": " + b.textContent.replace(" (default)", ""), ""); return; }
    if (e.target.closest("#btnReset")) { App.resetPrefs(); App.toast("Display reset to default", ""); }
    if (e.target.closest("#btnPreview")) App.openProfile("p1");
  });
  // #170 slider: live preview while dragging, saved on release
  document.addEventListener("input", function (e) {
    var r = e.target.closest && e.target.closest("[data-pref-range]"); if (!r) return;
    document.documentElement.style.setProperty("--drawer-pct", App.drawerPct(r.value));
    var o = document.querySelector('[data-pref-out="' + r.dataset.prefRange + '"]'); if (o) o.textContent = App.drawerPct(r.value) + "%";
  });
  document.addEventListener("change", function (e) {
    var r = e.target.closest && e.target.closest("[data-pref-range]"); if (!r) return;
    App.setPref(r.dataset.prefRange, String(App.drawerPct(r.value))); App.toast("Drawer width: " + App.drawerPct(r.value) + "%", "");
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
