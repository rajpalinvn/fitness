/* Settings › PT sessions (#140 L). ONE policy for all branches, VERSIONED: every save = a new version with who / when / what changed.
   A booking stores only the version number (session.policyV). CEO edits; other roles see it read-only. */
(function () {
  var D = window.DUMMY, esc = App.esc, PT = App.PT;
  var S = { state: "normal", draft: null, err: {} };
  function $(id) { return document.getElementById(id); }
  function canEdit() { var u = App.demoUser(); return !!u && u.roleKey === "CEO"; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function input(f, v, ro) {
    var k = f[0], t = f[2];
    if (t === "yesno") return '<div class="seg" role="radiogroup" aria-label="' + esc(f[1]) + '">' + [[true, "Yes"], [false, "No"]].map(function (x) {
      return '<button type="button" class="seg-btn' + (v === x[0] ? " active" : "") + '" role="radio" aria-checked="' + (v === x[0]) + '" data-k="' + k + '" data-v="' + x[0] + '"' + (ro ? " disabled" : "") + ">" + x[1] + "</button>"; }).join("") + "</div>";
    if (Array.isArray(t)) return '<select class="input" id="ps-' + k + '" data-k="' + k + '"' + (ro ? " disabled" : "") + ">" + t.map(function (o) { return "<option" + (o === v ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select>";
    return '<div class="input-unit"><input class="input input-num' + (S.err[k] ? " invalid" : "") + '" type="number" min="0" id="ps-' + k + '" data-k="' + k + '" value="' + esc(v) + '"' + (ro ? " disabled" : "") + '><span class="muted">' + esc(t) + "</span></div>" +
      (S.err[k] ? '<span class="error">' + esc(S.err[k]) + "</span>" : "");
  }
  var HINTS = { whoCanBook: "Who may ask for a session. The other side accepts (any time before the start).", freeCancelHours: "Cancel before this = free. Later = Late cancel (client: counts as a no-show; trainer: Trainer miss).",
    graceMinutes: "No PIN within this time after the start = No-show.", noShowUses: "A no-show uses one of the client's sessions.",
    pinLockAfter: "After this many wrong PINs the session locks and shows in MXM Today; the MXM unlocks it.", disputeHours: "From the start of the session: the client may tap \"I was there\" (no-show) or \"Trainer didn't come\"; the MXM decides.",
    reminderHours: "Reminder to client and trainer before the start.", pinLength: "The client shows the PIN; only the trainer types it to mark the session Done (clients can't mark Done)." };
  function render() {
    var panel = $("panel"), bar = $("ptBar"), cur = PT.policy(), ro = !canEdit();
    $("banner").hidden = S.state !== "error";
    $("banner").innerHTML = '<div class="banner banner-danger"><strong>Couldn\'t load the PT session policy.</strong> <button class="btn btn-sm" data-retry>Retry</button></div>';
    if (S.state === "loading") { panel.innerHTML = '<div class="card"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; bar.hidden = true; return; }
    if (S.state === "error") { panel.innerHTML = ""; bar.hidden = true; return; }
    if (!S.draft) S.draft = clone(cur.values);
    var d = S.draft, dirty = JSON.stringify(d) !== JSON.stringify(cur.values);
    panel.innerHTML = '<p class="muted">One policy for all branches. Each save makes a new version; a session keeps the version it was booked under.' + (ro ? ' <span class="badge" data-ro>View only · CEO changes this</span>' : "") + "</p>" +
      '<div class="card" data-policy><h3 class="sec-title">Current · version ' + cur.v + '</h3><div class="set-list">' +
      PT.FIELDS.map(function (f) { return '<div class="set-row" data-field="' + f[0] + '"><div><div class="pref-title">' + esc(f[1]) + '</div><div class="cell-sub">' + esc(HINTS[f[0]]) + "</div></div><div>" + input(f, d[f[0]], ro) + "</div></div>"; }).join("") +
      '<div class="set-row" data-field="channels"><div><div class="pref-title">Channels</div><div class="cell-sub">In-app popup now. WhatsApp, SMS and email come later (off).</div></div><div class="stack">' +
        [["popup", "In-app popup"], ["whatsapp", "WhatsApp"], ["sms", "SMS"], ["email", "Email"]].map(function (c) {
          var later = c[0] !== "popup";
          return '<label class="check"><input type="checkbox" data-ch="' + c[0] + '"' + (d.channels[c[0]] ? " checked" : "") + (later || ro ? " disabled" : "") + "> " + c[1] + (later ? ' <span class="badge">Later</span>' : "") + "</label>"; }).join("") +
      "</div></div></div></div>" +
      // #145 pay rules: fixed (not part of the versioned policy).
      '<div class="card mt-3" data-pay-rules><h3 class="sec-title">Trainer pay rules</h3><p class="muted">Fixed rules, the same for every version.</p><div class="table-wrap"><table class="table"><thead><tr><th>Session ends as</th><th>Trainer</th></tr></thead><tbody>' +
        PT.PAY_RULES.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td><span class="badge ' + (/^Paid/.test(r[1]) ? "badge-success" : "badge-warning") + '">' + esc(r[1].split(" · ")[0]) + "</span>" + (r[1].indexOf(" · ") > -1 ? '<div class="cell-sub">' + esc(r[1].split(" · ").slice(1).join(" · ")) + "</div>" : "") + "</td></tr>"; }).join("") +
        '</tbody></table></div><p class="hint">Only the trainer marks a session Done, by typing the client\'s PIN. ' + esc(String(d.pinLockAfter)) + " wrong PINs lock the session (PIN locked in MXM Today).</p></div>" +
      '<div class="card mt-3" data-versions><h3 class="sec-title">Version history</h3><div class="table-wrap"><table class="table"><thead><tr><th>Version</th><th>When</th><th>Who</th><th>What changed</th><th>Sessions booked</th></tr></thead><tbody>' +
      D.ptPolicyVersions.slice().reverse().map(function (v) {
        var n = D.ptSessions.filter(function (s) { return s.policyV === v.v; }).length;
        return "<tr><td>v" + v.v + (v.v === cur.v ? ' <span class="badge badge-success">Current</span>' : "") + "</td><td>" + esc(App.fmtShortWhen(v.at)) + ", " + esc(App.fmtTime(v.at)) + "</td><td>" + esc(App.userLabel(v.byUserId)) + "</td><td>" + esc(v.changes) + "</td><td>" + n + "</td></tr>"; }).join("") +
      "</tbody></table></div></div>";
    Array.prototype.forEach.call(panel.querySelectorAll("select"), function (s) { App.enhanceSelect(s); });
    bar.hidden = ro || !dirty;
    bar.innerHTML = '<span>Unsaved changes · saving makes version ' + (cur.v + 1) + '</span><div class="stack"><button class="btn" data-discard>Discard</button><button class="btn btn-primary" data-save>Save as version ' + (cur.v + 1) + "</button></div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-k][data-v]");
    if (b && !b.disabled) { S.draft[b.dataset.k] = b.dataset.v === "true"; render(); return; }
    if (e.target.closest("[data-discard]")) { S.draft = null; S.err = {}; render(); return; }
    if (e.target.closest("[data-retry]")) { S.state = "normal"; render(); return; }
    if (e.target.closest("[data-save]") && $("ptBar").contains(e.target)) {
      S.err = {};
      [["freeCancelHours", 0, 72], ["graceMinutes", 0, 120], ["disputeHours", 1, 168], ["reminderHours", 0, 48], ["pinLength", 4, 6], ["pinLockAfter", 3, 10]].forEach(function (r) {
        var v = Number(S.draft[r[0]]); if (!(v >= r[1] && v <= r[2]) || Math.round(v) !== v) S.err[r[0]] = "Whole number " + r[1] + "–" + r[2] + "."; });
      if (Object.keys(S.err).length) { render(); return; }
      var v = PT.savePolicy(S.draft, App.demoUser().id);
      App.Perm && App.Perm.audit && App.Perm.audit([{ tab: "PT sessions", what: "Policy version " + v.v, from: "v" + (v.v - 1), to: v.changes }]);
      S.draft = null; App.toast("Saved · PT session policy version " + v.v, "success"); render();
    }
  });
  document.addEventListener("change", function (e) {
    var k = e.target.dataset && e.target.dataset.k, c = e.target.dataset && e.target.dataset.ch;
    if (k) { S.draft[k] = e.target.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value; render(); }
    if (c) { S.draft.channels[c] = e.target.checked; render(); }
  });
  document.addEventListener("mock:context", function () { S.draft = null; render(); });
  document.addEventListener("DOMContentLoaded", function () {
    var b = $("debugBar"); b.hidden = !App.isDebug();
    b.addEventListener("click", function (e) { var s = e.target.closest("[data-state]"); if (!s) return; S.state = s.dataset.state; render(); if (S.state === "loading") setTimeout(function () { S.state = "normal"; render(); }, 700); });
    render();
  });
})();
