(function () {
  var U = "https://gbvcmlfgoeptaqetsbwg.supabase.co", K = "sb_publishable_tnRZW4FwUATCGCg0mX0I-Q_2w0h_S8Y";
  var H = { apikey: K };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var safe = function (s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, "_"); };
  function get(t, mid) {
    return fetch(U + "/rest/v1/" + t + "?match_id=eq." + encodeURIComponent(mid) + "&order=created_at.desc&limit=100", { headers: H }).then(function (r) { return r.json(); });
  }
  function post(t, row) {
    return fetch(U + "/rest/v1/" + t, { method: "POST", headers: { apikey: K, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) }).then(function (r) { if (!r.ok) throw new Error(r.status); });
  }
  function upload(mid, f) {
    var ext = (f.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "").slice(0, 5);
    var path = safe(mid) + "/" + Date.now() + "_" + Math.random().toString(36).slice(2, 8) + "." + ext;
    return fetch(U + "/storage/v1/object/media/" + path, { method: "POST", headers: { apikey: K, "Content-Type": f.type || "application/octet-stream" }, body: f })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return U + "/storage/v1/object/public/media/" + path; });
  }
  function build(box, mid) {
    var nm = ""; try { nm = localStorage.getItem("smm.cname") || ""; } catch (e) { }
    box.innerHTML = '<h2>💬 التعليقات</h2>' +
      '<input id="cmN" maxlength="40" placeholder="اسمك" value="' + esc(nm) + '" style="width:100%;margin:4px 0;padding:8px">' +
      '<textarea id="cmB" maxlength="500" rows="3" placeholder="اكتب تعليقك..." style="width:100%;margin:4px 0;padding:8px"></textarea>' +
      '<button id="cmS" type="button">إرسال التعليق</button>' +
      '<h2>📷 الصور والفيديوهات</h2>' +
      '<input id="cmF" type="file" accept="image/*,video/*" style="width:100%;margin:4px 0">' +
      '<input id="cmC" maxlength="120" placeholder="وصف (اختياري)" style="width:100%;margin:4px 0;padding:8px">' +
      '<button id="cmU" type="button">رفع</button>' +
      '<p id="cmM" class="muted"></p><div id="cmMedia"></div><div id="cmList"></div>';
    var msg = function (s) { box.querySelector("#cmM").textContent = s; };
    function load() {
      get("comments", mid).then(function (a) {
        box.querySelector("#cmList").innerHTML = (Array.isArray(a) ? a : []).map(function (c) {
          return '<div class="res" style="display:block"><b>' + esc(c.name) + '</b> <span class="muted">' + esc((c.created_at || "").slice(0, 16).replace("T", " ")) + '</span><div>' + esc(c.body) + '</div></div>';
        }).join("") || '<p class="muted">لا توجد تعليقات بعد.</p>';
      }).catch(function () { });
      get("media", mid).then(function (a) {
        box.querySelector("#cmMedia").innerHTML = (Array.isArray(a) ? a : []).map(function (m) {
          var el = m.kind === "video" ? '<video controls preload="metadata" src="' + esc(m.url) + '" style="width:100%;max-height:360px"></video>' : '<img loading="lazy" src="' + esc(m.url) + '" style="width:100%;height:auto">';
          return '<div style="margin:8px 0">' + el + (m.caption ? '<div class="muted">' + esc(m.caption) + '</div>' : '') + '</div>';
        }).join("");
      }).catch(function () { });
    }
    box.querySelector("#cmS").onclick = function () {
      var n = box.querySelector("#cmN").value.trim(), b = box.querySelector("#cmB").value.trim();
      if (!n || !b) { msg("اكتب الاسم والتعليق"); return; }
      try { localStorage.setItem("smm.cname", n); } catch (e) { }
      post("comments", { match_id: mid, name: n.slice(0, 40), body: b.slice(0, 500) }).then(function () { box.querySelector("#cmB").value = ""; msg("تم الإرسال"); load(); }).catch(function () { msg("فشل الإرسال"); });
    };
    box.querySelector("#cmU").onclick = function () {
      var f = box.querySelector("#cmF").files[0];
      if (!f) { msg("اختر ملفاً"); return; }
      if (f.size > 45 * 1024 * 1024) { msg("الحد الأقصى 45MB"); return; }
      var kind = (f.type || "").indexOf("video") === 0 ? "video" : "image";
      msg("جاري الرفع...");
      upload(mid, f).then(function (url) { return post("media", { match_id: mid, kind: kind, url: url, caption: box.querySelector("#cmC").value.trim().slice(0, 120) || null }); })
        .then(function () { box.querySelector("#cmF").value = ""; box.querySelector("#cmC").value = ""; msg("تم الرفع"); load(); }).catch(function () { msg("فشل الرفع"); });
    };
    load();
  }
  function render() {
    var h = location.hash.split("/");
    var old = document.getElementById("smm-cm");
    if (h[1] !== "analyze" || !h[2] || !h[3]) { if (old) old.remove(); return; }
    var v = document.getElementById("view");
    if (!v || !v.querySelector(".hero")) return;
    var mid = h[4] ? decodeURIComponent(h[4]) : h[2] + "_" + h[3];
    if (old) { if (old.getAttribute("data-mid") === mid) return; old.remove(); }
    var box = document.createElement("div"); box.id = "smm-cm"; box.setAttribute("data-mid", mid);
    box.style.cssText = "margin:16px auto;padding:0 16px;max-width:760px";
    v.parentNode.insertBefore(box, v.nextSibling); build(box, mid);
  }
  function init() {
    setInterval(render, 1000);
    window.addEventListener("hashchange", function () { setTimeout(render, 300); });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
