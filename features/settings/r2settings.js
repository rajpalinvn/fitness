/* Settings › Club › Assessment and › Onboarding (#163, docs/release-2-spec.md). One file for both pages (same pattern as
   Follow-ups): common settings first, rare ones under "Advanced" (closed). Every setting: default + one-line help + Reset to default.
   Lists (outcomes, forms, checklist items) are like follow-up types: rename, add, switch off; a used entry is never deleted.
   Edit: CEO only; others who can open the page see it read-only. Changes save at once (toast) and go to the Audit log. */
(function () {
  var D = window.DUMMY, esc = App.esc, P = App.Perm, AS = App.Assessment;
  var PAGE = /onboarding\.html/.test(location.pathname) ? "onboarding" : /doc-types\.html/.test(location.pathname) ? "doc-types" : "assessment";
  var S = { state: "normal", err: {} };
  function ed() { return App.isTopRole(); }
  function defs(adv) { return D.settingDefs.filter(function (d) { return d.page === "assessment" && !!d.adv === adv; }); }
  function valRow(d) {
    var v = P.settings()[d.key], isDef = v === d.def, show = v === "" || v == null ? "No cap" : v + " " + d.unit.split(" (")[0];
    var input = ed() ? '<div class="row row-tight"><input class="input input-num input-xs' + (S.err[d.key] ? " invalid" : "") + '" type="number" id="sv-' + d.key + '" data-r2set="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="1" value="' + esc(v) + '" placeholder="' + (d.def === "" ? "No cap" : "") + '"><span>' + esc(d.unit) + "</span></div>"
      : '<strong data-sv-ro="' + d.key + '">' + esc(show) + '</strong> <span class="badge">Read-only</span>';
    return '<div class="pref-row set-row" data-sv-row="' + d.key + '"><div><label class="pref-title" for="sv-' + d.key + '">' + esc(d.label) + "</label>" + (isDef ? "" : ' <span class="badge">Changed</span>') +
      '<div class="cell-sub">' + esc(d.hint) + '</div><div class="cell-sub">Default ' + esc(d.def === "" ? "empty (no cap)" : d.def + " " + d.unit.split(" (")[0]) + "</div></div><div>" + input +
      (S.err[d.key] ? '<div class="error">' + esc(S.err[d.key]) + "</div>" : "") + (ed() && !isDef ? '<button class="link-btn" data-r2reset="' + d.key + '">Reset to default</button>' : "") + "</div></div>";
  }
  function toggle(kind, x) { return ed() ? '<label class="check-inline"><input type="checkbox" data-r2on="' + kind + '|' + x.id + '"' + (x.active ? " checked" : "") + "> " + (x.active ? "Active" : "Off") + "</label>" : (x.active ? '<span class="badge badge-success">Active</span>' : '<span class="badge">Off</span>'); }
  function nameCell(kind, x) { return ed() ? '<input class="input" data-r2name="' + kind + "|" + x.id + '" value="' + esc(x.name) + '" aria-label="Name">' : "<strong>" + esc(x.name) + "</strong>"; }
  function used(kind, x) {
    if (kind === "out") return D.assessments.some(function (r) { return r.outcome === x.id; });
    if (kind === "form") return D.assessments.some(function (r) { return r.forms && r.forms[x.id]; });
    if (kind === "dt") return D.docs.some(function (d) { return d.type === x.name; }) || D.onboardItems.some(function (i) { return (i.docTypes || []).indexOf(x.id) > -1; });
    return true;   // checklist items are always in use once a client has a checklist
  }
  function assessmentPage() {
    return '<div class="callout">' + App.icon("info") + "<span>Every active client gets an assessment every " + esc(P.settings().assessEveryDays) + " days. Only the CEO changes these; every change goes to the Audit log. " +
      '<span class="badge badge-demo">Default, can change</span></span></div>' +
      '<section class="card set-card" data-r2-common>' + defs(false).map(valRow).join("") + "</section>" +
      '<section class="card" id="outcomes" data-r2-outcomes><h2 class="sec-title">Assessment outcomes</h2><p class="hint">Each outcome has a fixed behaviour (what opens next). Names can change; an outcome already used can be switched off, never deleted.</p>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Outcome</th><th>For</th><th>Opens next (fixed)</th><th>Active</th></tr></thead><tbody>' +
        D.assessOutcomes.map(function (o) { return '<tr data-outcome="' + o.id + '"><td>' + nameCell("out", o) + "</td><td>" + esc(AS.FOR[o.for]) + "</td><td>" + esc(AS.NEXT[o.next]) + "</td><td>" + toggle("out", o) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        (ed() ? '<button class="btn btn-sm" data-r2add="out">' + App.icon("plus", "ico-sm") + "Outcome</button>" : "") + "</section>" +
      '<section class="card" id="forms" data-r2-forms><h2 class="sec-title">Assessment forms</h2><p class="hint">Step 2 shows only the active forms. Uploads are private health data.</p>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Form</th><th>Required</th><th>When</th><th>Active</th><th></th></tr></thead><tbody>' +
        D.assessForms.map(function (f) { return '<tr data-form="' + f.id + '"><td>' + nameCell("form", f) + "</td><td>" + (ed() ? '<label class="check-inline"><input type="checkbox" data-r2req="' + f.id + '"' + (f.required ? " checked" : "") + "> Required</label>" : f.required ? "Yes" : "No") +
          "</td><td>" + (ed() ? '<select class="input" data-r2when="' + f.id + '" aria-label="When"><option value="first"' + (f.when === "first" ? " selected" : "") + '>First time only</option><option value="every"' + (f.when === "every" ? " selected" : "") + ">Every time</option></select>" : f.when === "first" ? "First time only" : "Every time") +
          "</td><td>" + toggle("form", f) + "</td><td>" + (ed() && !used("form", f) ? '<button class="btn btn-ghost btn-sm" data-r2del="form|' + f.id + '">Delete</button>' : used("form", f) ? '<span class="cell-sub">Used · can only switch off</span>' : "") + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        (ed() ? '<button class="btn btn-sm" data-r2add="form">' + App.icon("plus", "ico-sm") + "Form</button>" : "") + "</section>" +
      '<details class="card set-adv" data-r2-adv><summary><strong>Advanced</strong> <span class="muted">· rare settings</span></summary>' + defs(true).map(valRow).join("") + "</details>";
  }
  // #171 Add-on 2 c: Document types (like follow-up types): rename, add, switch off; never deleted. Health = private (healthForms.view).
  function docTypesPage() {
    return '<div class="callout">' + App.icon("info") + "<span>Staff pick one of these when they upload a document on a profile. A type in use can be switched off, never deleted. " +
      "<strong>Medical form</strong> is private health data: only roles with Health forms (view) see those files.</span></div>" +
      '<section class="card" data-r2-doctypes><div class="table-wrap"><table class="table table-a3 set-a3"><thead><tr><th>Document type</th><th>Health data</th><th>Used</th><th>Active</th></tr></thead><tbody>' +
      D.docTypes.map(function (t) { var n = D.docs.filter(function (d) { return d.type === t.name; }).length;
        return '<tr data-doctype="' + t.id + '"><td>' + nameCell("dt", t) + "</td><td>" + (t.health ? '<span class="badge badge-warning">' + App.icon("lock", "ico-sm") + "Private</span>" : '<span class="muted">No</span>') + "</td><td>" + n + (n === 1 ? " file" : " files") + "</td><td>" + toggle("dt", t) + "</td></tr>"; }).join("") +
      "</tbody></table></div>" + (ed() ? '<button class="btn btn-sm" data-r2add="dt">' + App.icon("plus", "ico-sm") + "Document type</button>" : "") + "</section>";
  }
  // #171: "Ticks itself when" = a fixed rule; "Document of type uploaded" also picks one or more document types.
  function ruleCell(i) {
    var r = (D.onboardRules.filter(function (x) { return x[0] === i.rule; })[0] || ["", "Manual"])[1];
    if (i.rule !== "docType") return esc(r);
    return '<span>' + esc(r) + ':</span><div class="ob-dtypes" data-ob-dtypes="' + i.id + '">' + D.docTypes.filter(function (t) { return t.active || (i.docTypes || []).indexOf(t.id) > -1; }).map(function (t) {
      var on = (i.docTypes || []).indexOf(t.id) > -1;
      return ed() ? '<label class="check-inline"><input type="checkbox" data-r2dt="' + i.id + "|" + t.id + '"' + (on ? " checked" : "") + "> " + esc(t.name) + "</label>" : on ? '<span class="badge">' + esc(t.name) + "</span>" : "";
    }).join("") + "</div>" + '<span class="cell-sub">All chosen types must be uploaded</span>';
  }
  function onboardingPage() {
    return '<div class="callout">' + App.icon("info") + "<span>When a person gets their first membership, the system creates one Onboarding task with these items. Items already done tick themselves. A new item = one new row here. " +
      '<span class="badge badge-demo">Default, can change</span></span></div>' +
      '<section class="card" data-r2-items><div class="table-wrap"><table class="table table-a3 set-a3"><thead><tr><th>Item</th><th>Done by</th><th>Days to do</th><th>Ticks itself when</th><th>Active</th></tr></thead><tbody>' +
      D.onboardItems.map(function (i) {
        return '<tr data-item="' + i.id + '"><td>' + nameCell("item", i) + "</td><td>" + esc(i.role) + "</td><td>" + (ed() ? '<span class="r2-days"><input class="input input-num input-xs" type="number" min="0" max="60" data-r2days="' + i.id + '" value="' + i.days + '" aria-label="Days to do"><span>days</span></span>' : "Day " + i.days) +
          "</td><td>" + ruleCell(i) + "</td><td>" + toggle("item", i) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<p class="hint">Default days: SE items day 0–1, Intro session within 7 days. Intro session: SE, MXM or CM assigns a GT trainer; the trainer (or SE / MXM / CM) marks it done with a comment.</p>' +
      (ed() ? '<button class="btn btn-sm" data-r2add="item">' + App.icon("plus", "ico-sm") + "Item</button>" : "") + "</section>";
  }
  function render() {
    var panel = document.getElementById("panel"), dbg = window.Admin && Admin.debugState ? Admin.debugState() : S.state;
    if (S.state === "loading") { panel.innerHTML = '<div class="card"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
    if (S.state === "error") { panel.innerHTML = '<div class="card state">' + App.icon("alert") + "<h3>Couldn't load these settings</h3><p class=\"muted\">Please try again.</p></div>"; return; }
    var pg = App.Settings.PAGES.filter(function (x) { return x.k === PAGE; })[0];
    if (!pg.can()) { panel.innerHTML = '<div class="state" data-r2-noaccess>' + App.icon("lock") + "<h3>You don't have access to " + esc(pg.t) + " settings</h3><p class=\"muted\">Only the CEO changes these.</p></div>"; return; }
    panel.innerHTML = (ed() ? "" : '<div class="callout" data-r2-viewonly>' + App.icon("eye") + "<span>View only · only the CEO changes these settings.</span></div>") + (PAGE === "onboarding" ? onboardingPage() : PAGE === "doc-types" ? docTypesPage() : assessmentPage());
    App.fillIcons && App.fillIcons(panel);
    Array.prototype.forEach.call(panel.querySelectorAll("select"), function (s) { App.enhanceSelect(s); });
    if (location.hash) { var t = document.querySelector(location.hash); if (t && t.closest("details")) t.closest("details").open = true; }
  }
  function audit(what, from, to) { P.audit([{ tab: PAGE === "onboarding" ? "Onboarding" : PAGE === "doc-types" ? "Document types" : "Assessment", what: what, from: String(from), to: String(to) }]); }
  function listOf(kind) { return kind === "out" ? D.assessOutcomes : kind === "form" ? D.assessForms : kind === "dt" ? D.docTypes : D.onboardItems; }
  function addModal(kind) {
    var m = App.makeModal("r2AddModal"), nm = { out: "outcome", form: "form", item: "checklist item", dt: "document type" }[kind];
    m.title.textContent = "New " + nm;
    m.body.innerHTML = '<div class="field"><label for="r2Name">Name <span class="req">*</span></label><input class="input" id="r2Name"><span class="error" data-r2err hidden>Enter a name.</span></div>' +
      (kind === "out" ? '<div class="field"><label for="r2For">For</label><select class="input" id="r2For">' + Object.keys(AS.FOR).map(function (k) { return '<option value="' + k + '">' + esc(AS.FOR[k]) + "</option>"; }).join("") + '</select></div><div class="field"><label for="r2Next">Opens next (fixed behaviour)</label><select class="input" id="r2Next">' + Object.keys(AS.NEXT).map(function (k) { return '<option value="' + k + '">' + esc(AS.NEXT[k]) + "</option>"; }).join("") + "</select></div>" : "") +
      (kind === "form" ? '<div class="field"><label for="r2When">When</label><select class="input" id="r2When"><option value="every">Every time</option><option value="first">First time only</option></select></div><label class="check-inline"><input type="checkbox" id="r2Req"> Required</label>' : "") +
      (kind === "item" ? '<div class="field"><label for="r2Role">Done by</label><select class="input" id="r2Role"><option>SE</option><option>MXM</option><option>CM</option><option>GT trainer</option></select></div><div class="field"><label for="r2Days">Days to do</label><input class="input input-num input-xs" type="number" id="r2Days" min="0" max="60" value="1"></div><div class="field"><label for="r2Rule">Ticks itself when</label><select class="input" id="r2Rule">' + D.onboardRules.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === "manual" ? " selected" : "") + ">" + esc(r[1]) + "</option>"; }).join("") + '</select><span class="hint">One fixed rule from the list, or Manual.</span></div>' +
        '<div class="field" data-r2-newdt><label>Document types (for "Document of type uploaded")</label><div class="ob-dtypes">' + D.docTypes.filter(function (t) { return t.active; }).map(function (t) { return '<label class="check-inline"><input type="checkbox" data-newdt="' + t.id + '"> ' + esc(t.name) + "</label>"; }).join("") + "</div></div>" : "") +
      (kind === "dt" ? '<label class="check-inline"><input type="checkbox" id="r2Health"> Health data (private: only roles with Health forms view)</label>' : "");
    Array.prototype.forEach.call(m.body.querySelectorAll("select"), function (s) { App.enhanceSelect(s); });
    m.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-save>Add</button>';
    m.foot.querySelector("[data-save]").onclick = function () {
      var g = function (id) { var e = m.body.querySelector(id); return e ? e.value : null; }, n = g("#r2Name").trim();
      m.body.querySelector("[data-r2err]").hidden = !!n; if (!n) return;
      var l = listOf(kind), id = kind + Date.now(), x = { id: id, name: n, active: true };
      if (kind === "out") { x.for = g("#r2For"); x.next = g("#r2Next"); }
      if (kind === "form") { x.when = g("#r2When"); x.required = m.body.querySelector("#r2Req").checked; }
      if (kind === "item") { x.role = g("#r2Role"); x.days = Number(g("#r2Days")) || 0; x.rule = g("#r2Rule");
        if (x.rule === "docType") { x.docTypes = Array.prototype.filter.call(m.body.querySelectorAll("[data-newdt]"), function (c) { return c.checked; }).map(function (c) { return c.dataset.newdt; }); if (!x.docTypes.length) { App.toast("Pick at least one document type", "error"); return; } } }
      if (kind === "dt") { x.health = m.body.querySelector("#r2Health").checked; if (D.docTypes.some(function (t) { return t.name.toLowerCase() === n.toLowerCase(); })) { App.toast(n + " already exists", "error"); return; } }
      l.push(x); audit("Added " + nm, "—", n); App.close(m.el); App.toast(n + " added", "success"); render();
    };
    App.openModal("r2AddModal");
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-r2reset],[data-r2add],[data-r2del]"); if (!t || !ed()) return;
    if (t.dataset.r2reset) { var l = P.resetSettings([t.dataset.r2reset]); delete S.err[t.dataset.r2reset]; App.toast("Reset to default" + (l.length ? "" : " (already default)"), "success"); render(); }
    if (t.dataset.r2add) addModal(t.dataset.r2add);
    if (t.dataset.r2del) { var p = t.dataset.r2del.split("|"), li = listOf(p[0]), x = App.byId(li, p[1]); if (x && !used(p[0], x)) { li.splice(li.indexOf(x), 1); audit("Deleted form", x.name, "—"); App.toast(x.name + " deleted", "success"); render(); } }
  });
  document.addEventListener("change", function (e) {
    var t = e.target, d = t.dataset; if (!ed()) return;
    if (d.r2set) {
      var def = App.byId(D.settingDefs.map(function (x) { return Object.assign({ id: x.key }, x); }), d.r2set), v = t.value === "" ? "" : Number(t.value);
      if (v === "" && def.def !== "") S.err[d.r2set] = "Enter a whole number " + def.min + "–" + def.max + ".";
      else if (v !== "" && (Math.round(v) !== v || v < def.min || v > def.max)) S.err[d.r2set] = "Enter a whole number " + def.min + "–" + def.max + (def.def === "" ? ", or leave empty for no cap." : ".");
      else { delete S.err[d.r2set]; var o = {}; o[d.r2set] = v; if (P.saveSettings(o).length) App.toast(def.label + " saved", "success"); }
      render(); return;
    }
    if (d.r2on) { var p = d.r2on.split("|"), x = App.byId(listOf(p[0]), p[1]); x.active = t.checked; audit(x.name, t.checked ? "Off" : "Active", t.checked ? "Active" : "Off"); App.toast(x.name + (t.checked ? " switched on" : " switched off"), "success"); render(); }
    if (d.r2name) { var q = d.r2name.split("|"), y = App.byId(listOf(q[0]), q[1]), n = t.value.trim(); if (n && n !== y.name) { audit("Renamed", y.name, n); y.name = n; App.toast("Renamed to " + n, "success"); } render(); }
    if (d.r2req) { var f = App.byId(D.assessForms, d.r2req); f.required = t.checked; audit(f.name + " · required", !t.checked ? "Yes" : "No", t.checked ? "Yes" : "No"); render(); }
    if (d.r2when) { var g = App.byId(D.assessForms, d.r2when); audit(g.name + " · when", g.when, t.value); g.when = t.value; render(); }
    if (d.r2dt) { var z = d.r2dt.split("|"), it = App.byId(D.onboardItems, z[0]), cur = (it.docTypes || []).slice();
      if (t.checked) cur.push(z[1]); else cur = cur.filter(function (k) { return k !== z[1]; });
      if (!cur.length) { App.toast("Keep at least one document type", "error"); render(); return; }
      audit(it.name + " · document types", (it.docTypes || []).length, cur.length); it.docTypes = cur; App.toast(it.name + " · document types saved", "success"); render(); return; }
    if (d.r2days) { var i = App.byId(D.onboardItems, d.r2days), n2 = Math.max(0, Math.round(Number(t.value) || 0)); audit(i.name + " · days to do", i.days, n2); i.days = n2; App.toast(i.name + " · day " + n2, "success"); render(); }
  });
  document.addEventListener("mock:context", render);
  if (App.isDebug()) { var db = document.getElementById("debugBar"); db.hidden = false; db.addEventListener("click", function (e) { var b = e.target.closest("[data-state]"); if (b) { S.state = b.dataset.state; render(); } }); }
  document.addEventListener("DOMContentLoaded", render);
})();
