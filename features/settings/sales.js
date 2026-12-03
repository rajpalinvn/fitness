/* Settings → Sales rules. Tabs: Discount limits (read-only view of the grid row sales.discountMax) · Payment methods.
   Decisions #77, #80, #96. Access from the Roles & permissions grid (see docs/permissions.md). */
(function () {
  var D = window.DUMMY, esc = App.esc, A = window.Admin;
  var TABS = [["limits", "Discount limits"], ["methods", "Payment methods"]];
  var S = { tab: (/[?&]tab=(\w+)/.exec(location.search) || [])[1] || "limits", adding: false, err: "" };

  function can() { return App.access.salesRules(); }
  function render() {
    if (!TABS.some(function (t) { return t[0] === S.tab; })) S.tab = "limits";
    document.getElementById("srTabs").innerHTML = TABS.map(function (t) {
      var on = t[0] === S.tab; return '<button class="tab' + (on ? " active" : "") + '" role="tab" aria-selected="' + on + '" data-stab="' + t[0] + '">' + t[1] + "</button>";
    }).join("");
    var panel = document.getElementById("panel"), view = App.access.viewMaster("salesRules");
    A.banner(document.getElementById("banner"), !view ? "none" : can() ? "edit" : "view", S.tab === "limits" ? "discount limits" : "payment methods");
    document.getElementById("headActions").innerHTML = S.tab === "methods" && can() && !S.adding ? '<button class="btn btn-primary" data-sr="add">' + App.icon("plus") + "Payment method</button>" : "";
    if (!view) { panel.innerHTML = A.noAccess("sales rules"); return; }
    var st = A.debugState();
    if (st !== "normal") { panel.innerHTML = '<div class="table-wrap"><table class="table table-admin"><tbody>' + A.stateHtml(st, st === "empty" ? "<h3>Nothing set up yet</h3>" : "", 4) + "</tbody></table></div>"; return; }
    panel.innerHTML = S.tab === "limits" ? limits() : methods();
  }
  function limits() {
    var roles = D.roles.map(function (r) { return r.name; });
    var mp = App.minFirstPayPct(), mpd = D.salesRuleDefaults.minFirstPayPct;
    return '<div class="card mb-3 min-pay"><div><div class="pref-title" id="mpT">Minimum first payment on packages</div><div class="cell-sub">At conversion at least this % of the package after discount ' +
        "must be paid, plus accessories and the key fob deposit in full. Later installments (Collect payment) can be any amount up to the balance.</div></div>" +
        '<div class="row row-tight">' + (can() ? '<input class="input input-num input-xs" type="number" min="0" max="100" value="' + mp + '" data-minpay aria-labelledby="mpT"><span>%</span>' : "<strong>" + mp + "%</strong>") +
        ' <span class="cell-sub">default ' + mpd + "%</span>" + (mp !== mpd ? ' <span class="badge badge-info">Changed</span>' : "") + ' <span class="badge badge-demo">Default, can change</span></div></div>' +
      // #144 company setting: Prices include GST (Yes / No).
      '<div class="card mb-3 min-pay" data-gst-incl><div><div class="pref-title" id="giT">Prices include GST</div><div class="cell-sub">Yes: the price on a package or item is what the client pays; GST is worked out from it. ' +
        "No: the price is the taxable value; GST is added on the bill. Each line uses its own GST rate (0 / 5 / 18 / 40 %).</div></div>" +
        '<div class="row row-tight">' + (can() ? '<div class="seg" role="radiogroup" aria-labelledby="giT">' + [[true, "Yes"], [false, "No"]].map(function (o) {
          var on = App.pricesIncludeGst() === o[0]; return '<button type="button" class="seg-btn' + (on ? " active" : "") + '" role="radio" aria-checked="' + on + '" data-gstincl="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>"
          : "<strong>" + (App.pricesIncludeGst() ? "Yes" : "No") + "</strong>") + ' <span class="cell-sub">default Yes</span>' + (!App.pricesIncludeGst() ? ' <span class="badge badge-info">Changed</span>' : "") + "</div></div>" +
      '<p class="muted">Highest discount each role can give on a <strong>package</strong> in Sell mode. The LOWER of the % and the ₹ cap applies per package line (Premium PT: on the PT part only). Accessories and the key fob deposit are never discounted. ' +
      'One source: the grid row "Max discount % · max ₹"' + (can() ? ' · <a href="roles.html" data-edit-limits>Edit in Roles &amp; permissions</a>' : " (edited by the CEO in Roles &amp; permissions)") + "</p>" +
      '<div class="table-wrap"><table class="table table-admin"><thead><tr><th>Role</th><th>Max discount</th><th>Default</th></tr></thead><tbody>' +
      D.roles.map(function (r) {
        var dd = D.permissionDefs.filter(function (d) { return d.key === "sales.discountMax"; })[0], v = App.discountRule(r.name), def = App.Perm.defaultOf(r.short, dd);
        return '<tr data-limit-row="' + esc(r.name) + '"><td>' + esc(r.name) + "</td><td><strong>" + esc(App.Perm.text(v, dd)) + '</strong></td><td class="muted">' + esc(App.Perm.text(def, dd)) + (!App.Perm.same(v, def) ? ' <span class="badge badge-info">Changed</span>' : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" + (S.err ? '<p class="error">' + esc(S.err) + "</p>" : "");
  }
  function methods() {
    var list = D.paymentMethods;
    return '<p class="muted">Methods staff can pick in the Payment step. Online payment (gateway) comes later. <span class="badge badge-demo">Default, can change</span></p>' +
      (S.adding ? '<div class="card mb-3"><div class="form-grid"><div class="field"><label for="pmName">Name <span class="req">*</span></label><input class="input" id="pmName" placeholder="e.g. Cheque">' +
        (S.err ? '<span class="error">' + esc(S.err) + "</span>" : "") + "</div>" +
        '<div class="field"><label>Reference no.</label><label class="switch"><input type="checkbox" id="pmRef" checked><span>Required</span></label></div></div>' +
        '<div class="stack"><button class="btn" data-sr="cancel">Cancel</button><button class="btn btn-primary" data-sr="save">Add method</button></div></div>' : "") +
      '<div class="table-wrap"><table class="table table-admin"><thead><tr><th>Method</th><th>Needs reference</th><th>Status</th></tr></thead><tbody>' +
      list.map(function (m) {
        return "<tr><td>" + esc(m.name) + (m.isDefault ? ' <span class="cell-sub">default</span>' : "") + "</td><td>" + (m.name === "Cash" ? 'No <span class="cell-sub">· reference = receipt no. (auto)</span>' : m.needsRef ? "Yes" + (m.refLabel ? ' <span class="cell-sub">· ' + esc(m.refLabel) + (m.needsBank ? " + bank name" : "") + "</span>" : "") : "No") + "</td><td>" +
          (can() ? '<label class="switch"><input type="checkbox" data-pm="' + m.id + '"' + (m.active ? " checked" : "") + '><span>' + (m.active ? "Active" : "Disabled") + "</span></label>"
            : '<span class="badge ' + (m.active ? "badge-success" : "") + '">' + (m.active ? "Active" : "Disabled") + "</span>") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  document.addEventListener("click", function (e) {
    var g = e.target.closest("[data-gstincl]");
    if (g && can()) { App.setPricesIncludeGst(g.dataset.gstincl === "true"); App.toast("Prices include GST: " + (App.pricesIncludeGst() ? "Yes" : "No"), "success"); render(); return; }
    var t = e.target.closest("[data-stab],[data-sr]"); if (!t) return;
    if (t.dataset.stab) { S.tab = t.dataset.stab; S.adding = false; S.err = ""; render(); return; }
    var a = t.dataset.sr;
    if (a === "add") { S.adding = true; S.err = ""; render(); var n = document.getElementById("pmName"); if (n) n.focus(); }
    if (a === "cancel") { S.adding = false; S.err = ""; render(); }
    if (a === "save") {
      var name = document.getElementById("pmName").value.trim();
      if (!name) S.err = "Enter a name.";
      else if (D.paymentMethods.some(function (m) { return m.name.toLowerCase() === name.toLowerCase(); })) S.err = "This method already exists.";
      else { S.err = ""; S.adding = false; D.paymentMethods.push({ id: "pm" + (D.paymentMethods.length + 1), name: name, needsRef: document.getElementById("pmRef").checked, active: true, isDefault: false }); App.toast("Payment method added · " + name, "success"); }
      render();
    }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-minpay")) {
      var x = Number(t.value);
      if (t.value === "" || !(x >= 0 && x <= 100)) { S.err = "Minimum first payment must be between 0 and 100%."; render(); return; }
      S.err = ""; D.salesRules.minFirstPayPct = Math.round(x * 100) / 100; App.toast("Minimum first payment: " + x + "%", "success"); render(); return;
    }
    if (t.dataset.pm) {
      var m = App.byId(D.paymentMethods, t.dataset.pm);
      if (!t.checked && App.activePayMethods().length === 1) { App.toast("At least one method must stay active", "error"); render(); return; }
      m.active = t.checked; App.toast(m.name + (m.active ? " enabled" : " disabled"), ""); render();
    }
  });
  document.addEventListener("mock:context", render);
  document.addEventListener("mock:data", render);
  A.initDebug(render);
  document.addEventListener("DOMContentLoaded", render);
})();
