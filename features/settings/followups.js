/* Settings → Follow-ups (#137 A): company-wide follow-up TYPES and OUTCOMES. One list for the whole company (no branch lists).
   Add, rename, drag to reorder, switch off; never delete. Records keep the id AND the name used at the time.
   System types (Trial ended, Payment expected) are locked: rename only. Save is refused if an active type would have no active
   outcome in a group (Talked / Not talked). Access: grid row admin.followUps (CEO). Others: view only. */
(function () {
  var esc = App.esc, A = window.Admin;
  var CHANNELS = ["Call", "Message", "Visit", "Trial", "Payment", "Other"], USED = ["Leads", "Clients", "Both"];
  var EFFECTS = [["Next", "Next follow-up"], ["Reschedule", "Reschedule"], ["AskLost", "Ask Lost"]];
  var ICONS = ["phone", "message", "building", "calendar", "flag", "card", "clock", "user", "note", "mail"];
  var S = { tab: (/[?&]tab=(\w+)/.exec(location.search) || [])[1] === "outcomes" ? "outcomes" : "types", T: null, O: null, dirty: false, log: [], err: [], editing: null, F: null, fe: {} };
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function load() { S.T = copy(App.FU.types()); S.O = copy(App.FU.outcomes()); S.dirty = false; S.log = []; S.err = []; }
  function canEdit() { return App.can("admin.followUps") === true; }
  function typeName(id) { var t = S.T.filter(function (x) { return x.id === id; })[0]; return t ? t.name : "—"; }
  function onOff(on) { return '<span class="badge ' + (on ? "badge-success" : "") + '">' + (on ? "Active" : "Switched off") + "</span>"; }

  function render() {
    var ed = canEdit(), st = A.debugState(), panel = document.getElementById("panel");
    A.banner(document.getElementById("banner"), ed ? "edit" : "view", "follow-up types and outcomes");
    if (!ed) document.getElementById("banner").innerHTML = '<div class="callout">' + App.icon("eye") + '<span><strong>View only.</strong> Only roles with "Follow-up types and outcomes" (CEO) can change these lists.</span></div>';
    document.getElementById("headActions").innerHTML = ed ? '<button class="btn btn-primary" data-fu-add>' + App.icon("plus") + (S.tab === "types" ? "Add type" : "Add outcome") + "</button>" : "";
    var tabs = '<div class="tabs" role="tablist">' + [["types", "Types", S.T.length], ["outcomes", "Outcomes", S.O.length]].map(function (t) {
      return '<button class="tab' + (S.tab === t[0] ? " active" : "") + '" role="tab" aria-selected="' + (S.tab === t[0]) + '" data-fu-tab="' + t[0] + '">' + t[1] + ' <span class="chip-count">' + t[2] + "</span></button>";
    }).join("") + "</div>";
    var intro = '<p class="muted mt-2">' + (S.tab === "types"
      ? "One list for the whole company. Drag to reorder (the order staff see in Add follow-up). System types are made by the app and can only be renamed; staff never pick them."
      : "Grouped by “Did you talk to them?”. Every active type needs at least one active outcome in each group. Note / Reason is always required.") +
      " Nothing is deleted: switch it off. Old follow-ups keep the name used at the time.</p>";
    var cols = 8, body;
    if (st !== "normal") body = A.stateHtml(st, "No " + S.tab + " yet. Add the first one.", cols);
    else body = S.tab === "types" ? typeRows(ed) : outcomeRows(ed);
    var head = S.tab === "types"
      ? "<th></th><th>Name</th><th>Icon</th><th>Channel</th><th>Made by</th><th>Used on</th><th>Status</th><th></th>"
      : "<th></th><th>Name</th><th>Effect</th><th>Text box</th><th>Shows for</th><th>Default next type</th><th>Status</th><th></th>";
    panel.innerHTML = tabs + intro + '<div class="table-wrap"><table class="table" data-fu-table="' + S.tab + '"><thead><tr>' + head + "</tr></thead><tbody>" + body + "</tbody></table></div>";
    var bar = document.getElementById("fuBar");
    bar.hidden = !S.dirty;
    bar.innerHTML = (S.err.length ? '<div class="callout callout-warn" data-fu-err>' + App.icon("alert") + "<div><strong>Can't save yet</strong><ul>" + S.err.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></div></div>" : "") +
      '<span class="muted">' + S.log.length + " unsaved change" + (S.log.length === 1 ? "" : "s") + '</span><button class="btn" data-fu-discard>Discard</button><button class="btn btn-primary" data-fu-save>Save changes</button>';
  }
  function grip(ed) { return ed ? '<td class="drag-cell" title="Drag to reorder" aria-label="Drag to reorder">' + App.icon("more", "ico-sm") + "</td>" : "<td></td>"; }
  function typeRows(ed) {
    if (!S.T.length) return A.stateHtml("empty", "No types yet. Add the first one.", 8);
    return S.T.map(function (t, i) {
      return '<tr data-row="' + i + '"' + (ed ? ' draggable="true"' : "") + (t.active ? "" : ' class="row-off"') + ">" + grip(ed) +
        "<td><strong>" + esc(t.name) + "</strong>" + (t.locked ? ' <span class="badge" title="Made by the app: rename only">' + App.icon("lock", "ico-sm") + "Locked</span>" : "") + "</td>" +
        '<td><span class="tl-ico">' + App.icon(t.icon, "ico-sm") + "</span></td><td>" + esc(t.channel) + "</td><td>" + esc(t.madeBy) + "</td><td>" + esc(t.usedOn) + "</td><td>" + onOff(t.active) + "</td>" +
        "<td>" + (ed ? '<button class="btn btn-sm" data-fu-edit="' + i + '">' + (t.locked ? "Rename" : "Edit") + "</button>" +
          (t.locked ? "" : ' <button class="btn btn-sm btn-ghost" data-fu-toggle="' + i + '">' + (t.active ? "Switch off" : "Switch on") + "</button>") : "") + "</td></tr>";
    }).join("");
  }
  function outcomeRows(ed) {
    if (!S.O.length) return A.stateHtml("empty", "No outcomes yet. Add the first one.", 8);
    var out = "";
    ["Talked", "Not talked"].forEach(function (g) {
      out += '<tr class="group-row"><td colspan="8"><strong>' + (g === "Talked" ? "Talked · Yes" : "Not talked · No") + "</strong></td></tr>";
      S.O.forEach(function (o, i) {
        if (o.group !== g) return;
        out += '<tr data-row="' + i + '"' + (ed ? ' draggable="true"' : "") + (o.active ? "" : ' class="row-off"') + ">" + grip(ed) +
          "<td><strong>" + esc(o.name) + "</strong></td><td>" + esc(EFFECTS.filter(function (e) { return e[0] === o.effect; })[0][1]) + "</td>" +
          "<td>" + esc(o.text) + " · required</td><td>" + esc(o.types.length ? o.types.map(typeName).join(", ") : "All types") + ' <span class="cell-sub">' + esc(o.on === "Both" ? "Leads and clients" : o.on) + "</span></td>" +
          "<td>" + esc(o.effect === "Next" || o.effect === "AskLost" ? (o.nextTypeId ? typeName(o.nextTypeId) : "Same type") : "—") + "</td><td>" + onOff(o.active) + "</td>" +
          "<td>" + (ed ? '<button class="btn btn-sm" data-fu-edit="' + i + '">Edit</button> <button class="btn btn-sm btn-ghost" data-fu-toggle="' + i + '">' + (o.active ? "Switch off" : "Switch on") + "</button>" : "") + "</td></tr>";
      });
    });
    return out;
  }
  function change(what) { S.dirty = true; S.err = []; S.log.push({ what: what }); render(); }

  // ---------- Add / edit form (drawer) ----------
  function openForm(i) {
    var list = S.tab === "types" ? S.T : S.O, x = i == null ? null : list[i];
    S.editing = i; S.fe = {};
    S.F = x ? copy(x) : S.tab === "types" ? { name: "", icon: "phone", channel: "Call", madeBy: "Staff", usedOn: "Both", active: true }
      : { name: "", group: "Talked", effect: "Next", text: "Note", types: [], on: "Both", nextTypeId: null, active: true };
    form(); App.openDrawer("fuDrawer");
  }
  function form() {
    var d = A.formDrawer("fuDrawer"), F = S.F, t = S.tab === "types", lockd = t && F.locked;
    d.title.textContent = (S.editing == null ? "Add " : lockd ? "Rename " : "Edit ") + (t ? "type" : "outcome");
    var h = '<div class="field"><label for="fuName">Name <span class="req">*</span></label><input class="input" id="fuName" value="' + esc(F.name) + '" maxlength="40">' + A.err(S.fe, "name") +
      (S.editing != null ? '<span class="hint">Old follow-ups keep the name used at the time.</span>' : "") + "</div>";
    if (t) {
      if (lockd) h += '<div class="callout">' + App.icon("lock") + "<span>Made by the app (" + esc(F.channel) + "). You can rename it; it can't be switched off and staff never pick it in Add follow-up.</span></div>";
      else h += '<div class="field"><label>Icon</label><div class="chips">' + ICONS.map(function (ic) { return '<button type="button" class="chip' + (F.icon === ic ? " selected" : "") + '" data-f="icon" data-v="' + ic + '" aria-label="' + ic + '">' + App.icon(ic, "ico-sm") + "</button>"; }).join("") + "</div></div>" +
        '<div class="field"><label>Channel</label>' + A.chipSeg("channel", CHANNELS, F.channel) + "</div>" +
        '<div class="field"><label>Made by</label>' + A.chipSeg("madeBy", ["Staff"], "Staff", true) + '<span class="hint">New types are made by staff. System types come with the app.</span></div>' +
        '<div class="field"><label>Used on</label>' + A.chipSeg("usedOn", USED, F.usedOn) + "</div>";
    } else {
      h += '<div class="field"><label>Group · "Did you talk to them?"</label>' + A.chipSeg("group", [["Talked", "Talked (Yes)"], ["Not talked", "Not talked (No)"]], F.group) + "</div>" +
        '<div class="field"><label>Effect</label>' + A.chipSeg("effect", EFFECTS, F.effect) + '<span class="hint">Next = any next follow-up · Reschedule = same type, new date, linked · Ask Lost = owner / manager is asked "Mark as Lost?" (on clients it acts as Next).</span></div>' +
        '<div class="field"><label>Text box</label>' + A.chipSeg("text", ["Note", "Reason"], F.text) + '<span class="hint">Always required.</span></div>' +
        '<div class="field"><label>Shows for types</label><div class="chips">' + S.T.map(function (x) {
          return '<button type="button" class="chip' + (F.types.indexOf(x.id) > -1 ? " selected" : "") + '" data-f="types" data-v="' + x.id + '">' + esc(x.name) + (x.active ? "" : " (off)") + "</button>"; }).join("") +
          '</div><span class="hint">None ticked = all types.</span></div>' +
        '<div class="field"><label>Shows for</label>' + A.chipSeg("on", [["Leads", "Leads"], ["Clients", "Clients"], ["Both", "Leads and clients"]], F.on) + "</div>" +
        (F.effect !== "Reschedule" ? '<div class="field"><label for="fuNext">Default next type</label><select class="input" id="fuNext"><option value="">Same type</option>' +
          S.T.filter(function (x) { return x.madeBy === "Staff"; }).map(function (x) { return '<option value="' + x.id + '"' + (F.nextTypeId === x.id ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></div>" : "");
    }
    d.body.innerHTML = h;
    var sel = d.body.querySelector("#fuNext"); if (sel) App.enhanceSelect(sel);
    d.foot.innerHTML = '<button class="btn" data-close>Cancel</button><button class="btn btn-primary" data-fu-apply>' + (S.editing == null ? "Add" : "Done") + "</button>";
  }
  function applyForm() {
    var F = S.F, d = document.getElementById("fuDrawer"), list = S.tab === "types" ? S.T : S.O;
    F.name = d.querySelector("#fuName").value.trim(); var sel = d.querySelector("#fuNext"); if (sel) F.nextTypeId = sel.value || null;
    if (F.effect === "Reschedule") F.nextTypeId = null;
    S.fe = {};
    if (!F.name) S.fe.name = "Enter a name.";
    else if (list.some(function (x, i) { return i !== S.editing && x.name.toLowerCase() === F.name.toLowerCase(); })) S.fe.name = "This name is already used.";
    if (S.fe.name) { form(); return; }
    if (S.editing == null) { F.id = (S.tab === "types" ? "ft" : "fo") + Date.now(); list.push(F); change("Added " + (S.tab === "types" ? "type " : "outcome ") + F.name); }
    else { var old = list[S.editing].name; list[S.editing] = F; change((old !== F.name ? "Renamed " + old + " → " + F.name : "Edited " + F.name)); }
    App.close(d);
  }

  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-fu-tab]"))) { S.tab = t.dataset.fuTab; render(); return; }
    if (e.target.closest("[data-fu-add]")) { openForm(null); return; }
    if ((t = e.target.closest("[data-fu-edit]"))) { openForm(Number(t.dataset.fuEdit)); return; }
    if ((t = e.target.closest("[data-fu-toggle]"))) { var l = S.tab === "types" ? S.T : S.O, x = l[Number(t.dataset.fuToggle)]; if (x.locked) return; x.active = !x.active; change((x.active ? "Switched on " : "Switched off ") + x.name); return; }
    if (e.target.closest("[data-fu-discard]")) { load(); render(); App.toast("Changes discarded", ""); return; }
    if (e.target.closest("[data-fu-save]")) {
      S.err = App.FU.problems(S.T, S.O);
      if (S.err.length) { render(); return; }
      App.FU.save(copy(S.T), copy(S.O), S.log); var n = S.log.length; load(); render(); App.toast("Follow-up lists saved · " + n + " change" + (n === 1 ? "" : "s"), "success"); return;
    }
    if (e.target.closest("[data-fu-apply]")) { applyForm(); return; }
    var c = e.target.closest("#fuDrawer [data-f]");
    if (c) { var F = S.F; if (c.dataset.f === "types") { var k = F.types.indexOf(c.dataset.v); if (k > -1) F.types.splice(k, 1); else F.types.push(c.dataset.v); } else F[c.dataset.f] = c.dataset.v; keepName(); form(); return; }
    var sg = e.target.closest("#fuDrawer [data-seg]");
    if (sg && !sg.disabled) { S.F[sg.dataset.seg] = sg.dataset.val; keepName(); form(); }
  });
  function keepName() { var n = document.querySelector("#fuDrawer #fuName"); if (n) S.F.name = n.value; }
  // Drag to reorder (rows of the open tab; outcomes reorder inside their group).
  var dragFrom = null;
  document.addEventListener("dragstart", function (e) { var r = e.target.closest && e.target.closest("[data-fu-table] tr[data-row]"); if (!r) return; dragFrom = Number(r.dataset.row); r.classList.add("dragging"); try { e.dataTransfer.setData("text/plain", r.dataset.row); } catch (x) {} });
  document.addEventListener("dragover", function (e) { if (dragFrom != null && e.target.closest && e.target.closest("[data-fu-table] tr[data-row]")) e.preventDefault(); });
  document.addEventListener("drop", function (e) {
    var r = e.target.closest && e.target.closest("[data-fu-table] tr[data-row]"); if (!r || dragFrom == null) return; e.preventDefault();
    var to = Number(r.dataset.row); App.FUSettings.move(dragFrom, to); dragFrom = null;
  });
  document.addEventListener("dragend", function () { dragFrom = null; });
  App.FUSettings = {
    move: function (from, to) {
      var l = S.tab === "types" ? S.T : S.O; if (from === to || !l[from] || !l[to]) return;
      if (S.tab === "outcomes" && l[from].group !== l[to].group) { App.toast("Outcomes move inside their group", "error"); return; }
      var x = l.splice(from, 1)[0]; l.splice(to, 0, x); change("Moved " + x.name);
    },
    state: function () { return S; }
  };
  load();
  A.initDebug(render);
  document.addEventListener("DOMContentLoaded", render);
  document.addEventListener("mock:context", render);
})();
