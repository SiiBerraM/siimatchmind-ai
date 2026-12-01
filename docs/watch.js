/* SiiMatchMind — صفحة «أين تشاهد» (#/watch): القنوات الرسمية الناقلة فقط. لا يبثّ التطبيق أي مباراة. */
(function () {
  "use strict";
  var D = {
    ar: { title: "أين تشاهد", sub: "القنوات الرسمية الناقلة. التطبيق لا يبثّ أي مباراة.", cur: "البطولة المختارة", others: "بطولات أخرى", none: "لم نضف القناة الناقلة لهذه البطولة بعد.", open: "فتح الموقع الرسمي", free: "مجاني", paid: "مدفوع", hl: "ملخصات رسمية", note: "تختلف القنوات الناقلة حسب بلدك وقد تتغير. تحقّق دائمًا من القناة الرسمية.", upd: "آخر تحديث" },
    en: { title: "Where to watch", sub: "Official broadcasters only. This app does not stream any match.", cur: "Selected league", others: "Other leagues", none: "We haven’t added the broadcaster for this league yet.", open: "Open official site", free: "Free", paid: "Paid", hl: "Official highlights", note: "Broadcasters vary by country and may change. Always check the official channel.", upd: "Last update" },
    fr: { title: "Où regarder", sub: "Diffuseurs officiels uniquement. L’app ne diffuse aucun match.", cur: "Championnat choisi", others: "Autres championnats", none: "Le diffuseur de ce championnat n’a pas encore été ajouté.", open: "Ouvrir le site officiel", free: "Gratuit", paid: "Payant", hl: "Résumés officiels", note: "Les diffuseurs varient selon le pays et peuvent changer. Vérifiez toujours la chaîne officielle.", upd: "Dernière mise à jour" },
    es: { title: "Dónde ver", sub: "Solo emisoras oficiales. La app no retransmite ningún partido.", cur: "Liga elegida", others: "Otras ligas", none: "Aún no hemos añadido la emisora de esta liga.", open: "Abrir sitio oficial", free: "Gratis", paid: "De pago", hl: "Resúmenes oficiales", note: "Las emisoras varían según el país y pueden cambiar. Consulta siempre el canal oficial.", upd: "Última actualización" },
    tr: { title: "Nereden izlenir", sub: "Yalnızca resmî yayıncılar. Uygulama hiçbir maçı yayınlamaz.", cur: "Seçili lig", others: "Diğer ligler", none: "Bu ligin yayıncısı henüz eklenmedi.", open: "Resmî siteyi aç", free: "Ücretsiz", paid: "Ücretli", hl: "Resmî özetler", note: "Yayıncılar ülkeye göre değişir ve değişebilir. Her zaman resmî kanalı kontrol edin.", upd: "Son güncelleme" }
  };
  var CSS = [
    ".wt-c{background:var(--deep);border:1px solid var(--line);border-radius:var(--r-md);padding:14px;margin:8px 0}",
    ".wt-c b{display:block;font-size:16px}",
    ".wt-c small{display:block;color:var(--mute);font-size:12px;margin-top:2px}",
    ".wt-c p{font-size:13px;color:var(--mute);margin-top:6px}",
    ".wt-t{display:inline-block;margin-inline-start:8px;padding:1px 9px;border-radius:99px;font-size:11px;font-weight:600;background:rgba(30,212,138,.15);color:var(--green);vertical-align:middle}",
    ".wt-t.p{background:rgba(242,185,75,.15);color:var(--amber)}",
    ".wt-a{display:inline-block;margin-top:10px;padding:7px 16px;border-radius:99px;background:var(--green);color:#042;font-weight:600;font-size:13px}"
  ].join("\n");
  var injected = false;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lang() { var l = "ar"; try { l = localStorage.getItem("smm.lang") || document.documentElement.lang || "ar"; } catch (e) { } return D[l] ? l : "ar"; }
  function safeUrl(u) { u = String(u == null ? "" : u).trim(); return /^https?:\/\//i.test(u) ? u : ""; }
  function card(b, T) {
    var tag = b.free === true ? '<span class="wt-t">' + T.free + "</span>" : (b.free === false ? '<span class="wt-t p">' + T.paid + "</span>" : "");
    var link = safeUrl(b.link);
    return '<div class="wt-c"><b>' + esc(b.name) + tag + "</b>" + (b.owner ? "<small>" + esc(b.owner) + "</small>" : "") + (b.note ? "<p>" + esc(b.note) + "</p>" : "") +
      (link ? '<a class="wt-a" href="' + esc(link) + '" target="_blank" rel="noopener">' + T.open + "</a>" : "") + "</div>";
  }
  function block(code, e, T) {
    var list = (e && e.broadcasters) || [];
    return "<h2>" + esc(e && e.name ? e.name : code) + (e && e.region ? ' <span class="muted">· ' + esc(e.region) + "</span>" : "") + "</h2>" +
      (list.length ? list.map(function (b) { return card(b, T); }).join("") : '<p class="muted">' + T.none + "</p>");
  }
  window.smmWatch = async function (view) {
    var T = D[lang()];
    if (!injected) { var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); injected = true; }
    var cfg = { leagues: {}, highlights: [] };
    try { var r = await fetch("data/watch.json", { cache: "no-cache" }); if (r.ok) cfg = await r.json(); } catch (e) { }
    var cur = ""; try { cur = localStorage.getItem("smm.league") || ""; } catch (e) { }
    var L = cfg.leagues || {}, h = "<h1>" + T.title + '</h1><p class="muted">' + T.sub + "</p>";
    var curE = L[cur];
    if (curE) h += "<h2>" + T.cur + "</h2>" + block(cur, curE, T).replace(/^<h2>[\s\S]*?<\/h2>/, "<h2>" + esc(curE.name || cur) + "</h2>");
    var rest = Object.keys(L).filter(function (k) { return k !== cur && (L[k].broadcasters || []).length; });
    if (rest.length) h += "<h2>" + T.others + "</h2>" + rest.map(function (k) { return block(k, L[k], T); }).join("");
    if (!curE && !rest.length) h += '<p class="empty">' + T.none + "</p>";
    var hl = (cfg.highlights || []).filter(function (x) { return safeUrl(x.link); });
    if (hl.length) h += "<h2>" + T.hl + "</h2>" + hl.map(function (x) { return card({ name: x.name, note: x.note, link: x.link }, T); }).join("");
    h += '<p class="cap">' + T.note + (cfg.updated ? " · " + T.upd + ": " + esc(cfg.updated) : "") + "</p>";
    view.innerHTML = h;
  };
  if (location.hash === "#/watch") window.dispatchEvent(new Event("hashchange"));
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
