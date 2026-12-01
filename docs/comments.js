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
          var el = m.kind === "video" ? '<video controls preload="metadata" src="' + esc(m.url) + '" style="width:100%;max-height:360px"></video>' : '<img loading="lazy" decoding="async" src="' + esc(m.url) + '" alt="" style="width:100%;height:auto">';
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
    var btn = document.getElementById("smm-cmb"), pan = document.getElementById("smm-cm");
    var home = !!document.querySelector(".seg button[data-k]") && document.body.innerText.indexOf("\u0642\u0633\u0645 \u0627\u0644\u0647\u0648\u0627\u0629 \u0627\u0644\u062f\u0631\u062c\u0629 10") > -1;
    if (!home) { if (btn) btn.remove(); if (pan) pan.remove(); return; }
    var mid = "MA-A10";
    if (!pan) {
      pan = document.createElement("div"); pan.id = "smm-cm"; pan.setAttribute("data-mid", mid);
      pan.style.cssText = "display:none;position:fixed;left:8px;right:8px;top:8%;bottom:140px;z-index:99999;overflow:auto;background:#0d2038;color:#fff;border:1px solid #f5c542;border-radius:14px;padding:14px";
      document.body.appendChild(pan); build(pan, mid);
      var x = document.createElement("button"); x.type = "button"; x.textContent = "\u2715 \u0625\u063a\u0644\u0627\u0642"; x.style.cssText = "position:sticky;top:0;float:left";
      x.onclick = function () { pan.style.display = "none"; }; pan.insertBefore(x, pan.firstChild);
    }
    if (!btn) {
      btn = document.createElement("button"); btn.id = "smm-cmb"; btn.type = "button"; btn.textContent = "\ud83d\udcac \u062a\u0639\u0644\u064a\u0642\u0627\u062a \u0648\u0635\u0648\u0631 \u0648\u0641\u064a\u062f\u064a\u0648";
      btn.style.cssText = "position:fixed;left:12px;bottom:84px;z-index:99998;padding:10px 14px;border-radius:24px;border:0;background:#1fd38a;color:#06210f;font-weight:700";
      btn.onclick = function () { var q = document.getElementById("smm-cm"); if (q) q.style.display = q.style.display === "none" ? "block" : "none"; };
      document.body.appendChild(btn);
    }
  }
  function init() {
    setInterval(render, 1000);
    window.addEventListener("hashchange", function () { setTimeout(render, 300); });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

// === SMM_INSTANT_FLAGS_JS ===
(function(){
  function forceInstantFlags(){
    var imgs = document.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.getAttribute("loading") === "lazy") img.setAttribute("loading", "eager");
      var ds = img.getAttribute("data-src") || img.getAttribute("data-flag-src");
      if (ds && (!img.getAttribute("src") || img.getAttribute("src") !== ds)) img.setAttribute("src", ds);
      img.style.opacity = "1";
      img.style.visibility = "visible";
    }
  }
  forceInstantFlags();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", forceInstantFlags);
  window.addEventListener("load", forceInstantFlags);
  setInterval(forceInstantFlags, 250);
})();

// === SMM_CONTINUOUS_TICKER_JS ===
(function(){
  function keepTickerAlive(){
    var bars = document.querySelectorAll(".smm-ticker, #smmTickerBar, .ticker-bar, [data-ticker], .smm-promo-ticker, .promo-ticker");
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      b.style.opacity = "1";
      b.style.visibility = "visible";
      if (getComputedStyle(b).display === "none") b.style.display = "flex";
      var tracks = b.querySelectorAll(".smm-ticker-track, .ticker-track, .smm-marquee, .marquee-track, marquee");
      for (var j = 0; j < tracks.length; j++) {
        var t = tracks[j];
        t.style.opacity = "1";
        t.style.visibility = "visible";
        t.style.animationPlayState = "running";
        if (t.tagName === "MARQUEE" && typeof t.start === "function") { try { t.start(); } catch(e){} }
      }
    }
  }
  keepTickerAlive();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", keepTickerAlive);
  setInterval(keepTickerAlive, 300);
})();

// === SMM_LOCK_TICKER_VISIBLE_JS_V2 ===
(function(){
  function lockTicker(){
    var sel = ".smm-ticker, #smmTickerBar, .ticker-bar, [data-ticker], .smm-promo-ticker, .promo-ticker, .smm-ticker-track, .ticker-track, .smm-marquee, .marquee-track, marquee";
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.removeAttribute("hidden");
      el.style.setProperty("display", el.tagName === "MARQUEE" ? "block" : "flex", "important");
      el.style.setProperty("visibility", "visible", "important");
      el.style.setProperty("opacity", "1", "important");
      if (el.style.animationPlayState === "paused") el.style.animationPlayState = "running";
      if (el.tagName === "MARQUEE" && typeof el.start === "function") { try { el.start(); } catch(e){} }
    }
  }
  lockTicker();
  document.addEventListener("DOMContentLoaded", lockTicker);
  window.addEventListener("load", lockTicker);
  setInterval(lockTicker, 150);
})();

// === SMM_TICKER_DIR_LOCK_JS_V3 ===
(function(){
  function isArabicText(str){
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(str || "");
  }
  function applyTickerRule(){
    var sel = ".smm-ticker, #smmTickerBar, .ticker-bar, [data-ticker], .smm-promo-ticker, .promo-ticker, .smm-ticker-track, .ticker-track, .smm-marquee, .marquee-track, marquee";
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.removeAttribute("hidden");
      el.style.setProperty("display", el.tagName === "MARQUEE" ? "block" : "flex", "important");
      el.style.setProperty("visibility", "visible", "important");
      el.style.setProperty("opacity", "1", "important");
      var raw = (el.innerText || el.textContent || "").trim();
      var arabic = isArabicText(raw) || (!raw && document.documentElement.lang && document.documentElement.lang.toLowerCase().indexOf("ar") === 0);
      if (arabic) {
        el.setAttribute("data-smm-ticker-dir", "ar-ltr");
        el.setAttribute("dir", "ltr");
        el.style.setProperty("direction", "ltr", "important");
        if (el.tagName === "MARQUEE") el.setAttribute("direction", "right");
      } else {
        el.setAttribute("data-smm-ticker-dir", "other-rtl");
        el.setAttribute("dir", "rtl");
        el.style.setProperty("direction", "rtl", "important");
        if (el.tagName === "MARQUEE") el.setAttribute("direction", "left");
      }
      if (el.style.animationPlayState === "paused") el.style.animationPlayState = "running";
      if (el.tagName === "MARQUEE" && typeof el.start === "function") { try { el.start(); } catch(e){} }
    }
  }
  applyTickerRule();
  document.addEventListener("DOMContentLoaded", applyTickerRule);
  window.addEventListener("load", applyTickerRule);
  setInterval(applyTickerRule, 120);
})();

// === SMM_TICKER_DIR_FORCE_JS_V4 ===
(function(){
  function hasArabic(str){
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(str || "");
  }
  function syncTickerDirection(){
    var sel = ".smm-ticker, #smmTickerBar, .ticker-bar, [data-ticker], .smm-promo-ticker, .promo-ticker, .smm-ticker-track, .ticker-track, .smm-marquee, .marquee-track, marquee";
    var bars = document.querySelectorAll(sel);
    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      bar.removeAttribute("hidden");
      bar.style.setProperty("display", bar.tagName === "MARQUEE" ? "block" : "flex", "important");
      bar.style.setProperty("visibility", "visible", "important");
      bar.style.setProperty("opacity", "1", "important");

      var text = (bar.innerText || bar.textContent || "").trim();
      var isAr = hasArabic(text);

      // عربي => من اليسار إلى اليمين (ltr) | لغة أخرى => من اليمين إلى اليسار (rtl)
      var dirVal = isAr ? "ltr" : "rtl";
      var attrVal = isAr ? "ar-ltr" : "other-rtl";

      bar.setAttribute("data-smm-ticker-dir", attrVal);
      bar.setAttribute("dir", dirVal);
      bar.style.setProperty("direction", dirVal, "important");

      if (bar.tagName === "MARQUEE") {
        bar.setAttribute("direction", isAr ? "right" : "left");
      }

      var children = bar.querySelectorAll("*");
      for (var j = 0; j < children.length; j++) {
        var ch = children[j];
        ch.setAttribute("dir", dirVal);
        ch.style.setProperty("direction", dirVal, "important");
        ch.style.setProperty("unicode-bidi", "isolate", "important");
        if (ch.tagName === "MARQUEE") {
          ch.setAttribute("direction", isAr ? "right" : "left");
        }
      }
    }
  }
  syncTickerDirection();
  document.addEventListener("DOMContentLoaded", syncTickerDirection);
  window.addEventListener("load", syncTickerDirection);
  setInterval(syncTickerDirection, 120);
})();
