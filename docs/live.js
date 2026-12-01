/* SiiMatchMind — بطاقة «الدقة المباشرة» في صفحة الجودة (#/quality)، من سجل التوقعات data/ledger.json */
(function () {
  "use strict";
  var NEED = 30;
  var D = {
    ar: { title: "الدقة المباشرة", intro: "توقعات سُجّلت قبل المباريات ولا تُعدَّل، ثم قورنت بالنتائج الفعلية.", logged: "توقعات مسجّلة", settled: "مباريات انتهت", need: "نحتاج {n} مباراة منتهية على الأقل قبل عرض أرقام موثوقة.", of: "من", metric: "المقياس", model: "توقعاتنا", rand: "تخمين عشوائي", brier: "Brier (الأقل أفضل)", ll: "Log Loss (الأقل أفضل)", acc: "نسبة الإصابة", since: "منذ", note: "نسبة الإصابة مقياس خشن: التطبيق يعطي احتمالات وليس يقينًا." },
    en: { title: "Live accuracy", intro: "Predictions logged before the matches and never edited, then compared with real results.", logged: "predictions logged", settled: "matches finished", need: "We need at least {n} finished matches before showing reliable numbers.", of: "of", metric: "Metric", model: "Our predictions", rand: "Random guess", brier: "Brier (lower is better)", ll: "Log Loss (lower is better)", acc: "Hit rate", since: "since", note: "Hit rate is a rough measure: the app gives probabilities, not certainty." },
    fr: { title: "Précision en direct", intro: "Prédictions enregistrées avant les matchs et jamais modifiées, puis comparées aux résultats réels.", logged: "prédictions enregistrées", settled: "matchs terminés", need: "Il faut au moins {n} matchs terminés avant d’afficher des chiffres fiables.", of: "sur", metric: "Mesure", model: "Nos prédictions", rand: "Au hasard", brier: "Brier (plus bas = mieux)", ll: "Log Loss (plus bas = mieux)", acc: "Taux de réussite", since: "depuis", note: "Le taux de réussite est une mesure grossière : l’app donne des probabilités, pas des certitudes." },
    es: { title: "Precisión en directo", intro: "Pronósticos registrados antes de los partidos y nunca editados, comparados con los resultados reales.", logged: "pronósticos registrados", settled: "partidos terminados", need: "Necesitamos al menos {n} partidos terminados antes de mostrar cifras fiables.", of: "de", metric: "Medida", model: "Nuestros pronósticos", rand: "Al azar", brier: "Brier (menos es mejor)", ll: "Log Loss (menos es mejor)", acc: "Aciertos", since: "desde", note: "El porcentaje de aciertos es una medida burda: la app da probabilidades, no certezas." },
    tr: { title: "Canlı doğruluk", intro: "Maçlardan önce kaydedilen ve hiç değiştirilmeyen tahminler, gerçek sonuçlarla karşılaştırıldı.", logged: "tahmin kaydedildi", settled: "maç bitti", need: "Güvenilir rakamlar göstermeden önce en az {n} biten maç gerekiyor.", of: "/", metric: "Ölçüt", model: "Tahminlerimiz", rand: "Rastgele tahmin", brier: "Brier (düşük iyidir)", ll: "Log Loss (düşük iyidir)", acc: "İsabet oranı", since: "başlangıç", note: "İsabet oranı kaba bir ölçüdür: uygulama olasılık verir, kesinlik değil." }
  };
  var CSS = [
    ".lv-c{margin-top:22px;padding:14px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--deep)}",
    ".lv-c h2{margin-top:0}",
    ".lv-n{display:flex;gap:18px;margin:10px 0}",
    ".lv-n div{flex:1;text-align:center}",
    ".lv-n b{display:block;font-size:24px;color:var(--green)}",
    ".lv-n span{font-size:12px;color:var(--mute)}",
    ".lv-bar{height:8px;border-radius:99px;background:var(--panel);overflow:hidden;margin:8px 0 4px}",
    ".lv-bar i{display:block;height:100%;background:var(--green)}"
  ].join("\n");
  var cache, loading, injected = false;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lang() { var l = "ar"; try { l = localStorage.getItem("smm.lang") || document.documentElement.lang || "ar"; } catch (e) { } return D[l] ? l : "ar"; }
  function pct(x) { return Math.round(x * 1000) / 10 + "%"; }

  function card(led) {
    var T = D[lang()], s = (led && led.summary) || {};
    var logged = s.logged || 0, settled = s.settled || 0;
    var first = "";
    var ps = (led && led.predictions) || {};
    Object.keys(ps).forEach(function (k) { var t = (ps[k].logged_at || "").slice(0, 10); if (t && (!first || t < first)) first = t; });
    var h = '<div class="lv-c" data-live="1"><h2>' + T.title + "</h2><p class=\"muted\">" + T.intro + "</p>" +
      '<div class="lv-n"><div><b>' + logged + "</b><span>" + T.logged + (first ? " · " + T.since + " <bdi dir=\"ltr\" style=\"white-space:nowrap\">" + esc(first) + "</bdi>" : "") + "</span></div><div><b>" + settled + "</b><span>" + T.settled + "</span></div></div>";
    if (settled < NEED || !s.final_all) {
      h += '<div class="lv-bar"><i style="width:' + Math.min(100, Math.round(settled * 100 / NEED)) + '%"></i></div><p class="cap">' + T.need.replace("{n}", NEED) + " <bdi dir=\"ltr\" style=\"white-space:nowrap\">" + settled + " / " + NEED + "</bdi></p>";
    } else {
      var f = s.final_all, u = s.baseline_uniform || { brier: 0.6667, log_loss: 1.0986 };
      h += '<table class="cmp"><tr><th>' + T.metric + "</th><th>" + T.model + "</th><th>" + T.rand + "</th></tr>" +
        "<tr><td>" + T.brier + "</td><td>" + f.brier + "</td><td>" + u.brier + "</td></tr>" +
        "<tr><td>" + T.ll + "</td><td>" + f.log_loss + "</td><td>" + u.log_loss + "</td></tr>" +
        "<tr><td>" + T.acc + "</td><td>" + pct(f.accuracy) + "</td><td>33.3%</td></tr></table>" +
        '<p class="cap">' + T.note + "</p>";
    }
    return h + "</div>";
  }

  function start() {
    var view = document.getElementById("view");
    if (!view) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var go = function () {
      if (location.hash !== "#/quality" || view.querySelector("[data-live]")) return;
      if (view.textContent.trim() === "…") return;
      var put = function () { if (location.hash === "#/quality" && !view.querySelector("[data-live]")) view.insertAdjacentHTML("beforeend", card(cache)); };
      if (cache !== undefined) { put(); return; }
      if (loading) return;
      loading = true;
      fetch("data/ledger.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) { cache = d || null; loading = false; put(); });
    };
    new MutationObserver(function () { window.requestAnimationFrame(go); }).observe(view, { childList: true });
    window.addEventListener("hashchange", function () { window.requestAnimationFrame(go); });
    go();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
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
