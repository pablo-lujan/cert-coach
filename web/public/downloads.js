/**
 * downloads.js — the progress exchange on the downloads page (`/`).
 *
 * Kept as a real file, NOT inline, so the console's Content-Security-Policy can stay
 * strict: `script-src 'self'` blocks inline scripts, which is exactly what the old
 * inline block was — the export/import buttons below silently did nothing. A served
 * module is `'self'` and runs.
 *
 * The filename to save is server-derived (the workspace code), so it rides on the
 * button as `data-download` rather than being interpolated into a script.
 */
(function () {
  "use strict";
  var say = function (id, t) { var n = document.getElementById(id); if (n) n.textContent = t; };

  var exp = document.getElementById("exp");
  if (exp) exp.addEventListener("click", async function () {
    say("expmsg", "…");
    try {
      var r = await fetch("/api/progress/export", { credentials: "same-origin" });
      if (!r.ok) { say("expmsg", "failed: HTTP " + r.status); return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = exp.getAttribute("data-download") || "coach-console-progress.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 0);
      say("expmsg", "downloaded");
    } catch (e) { say("expmsg", "failed: " + (e && e.message ? e.message : e)); }
  });

  var imp = document.getElementById("imp");
  if (imp) imp.addEventListener("change", async function (ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) return;
    say("impmsg", "…");
    try {
      var r = await fetch("/api/progress/import", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: await f.text(),
      });
      var j = await r.json().catch(function () { return {}; });
      say("impmsg", r.ok
        ? "loaded — " + (j.merged || 0) + " record(s) merged, " + (j.kept || 0) + " belong to another workspace"
        : "failed: " + (j.error || r.status));
    } catch (e) { say("impmsg", "failed: " + (e && e.message ? e.message : e)); }
  });
})();
