(function(){
  function cleanName(raw){
    if(!raw) return "";
    let s = String(raw).replace(/\s+/g, " ").trim();
    // إزالة تكرار الكلمات المتجاورة مثل "نيوكاسل ني يونايتد" أو تكرار الكلمة نفسها
    s = s.replace(/\b(\S+)\s+\1\b/gi, "$1");
    // تنظيف أقواس مقطوعة مثل "و(" أو "ب("
    s = s.replace(/[\(\[][^\)\]]{1,2}$/g, "").trim();
    return s;
  }

  function fixNames(){
    document.querySelectorAll("b, .name, .team-name, [data-team-name]").forEach(function(el){
      if(el.children.length === 0 && el.textContent){
        const fixed = cleanName(el.textContent);
        if(fixed && fixed !== el.textContent.trim()){
          el.textContent = fixed;
        }
      }
    });
  }

  function mountPitch(){
    const host = document.getElementById("app") || document.querySelector("main") || document.body;
    if(!host || document.getElementById("smmPitchWrap")) return;

    const wrap = document.createElement("div");
    wrap.id = "smmPitchWrap";
    wrap.className = "smm-pitch-wrap";
    wrap.innerHTML = '<div class="smm-pitch" id="smmPitch"><div class="smm-goal-l"></div><div class="smm-goal-r"></div><div class="smm-ball" id="smmBall"></div></div>';
    host.insertBefore(wrap, host.firstChild);

    const pitch = document.getElementById("smmPitch");
    const ball = document.getElementById("smmBall");
    let w = pitch.clientWidth || 320;
    let h = pitch.clientHeight || 92;
    let x = w * 0.5, y = h * 0.5;
    let vx = 1.6, vy = 0.7;
    let dragging = false;

    function syncSize(){
      w = pitch.clientWidth || 320;
      h = pitch.clientHeight || 92;
      x = Math.min(Math.max(12, x), w - 12);
      y = Math.min(Math.max(12, y), h - 12);
    }
    window.addEventListener("resize", syncSize);

    function kickFrom(clientX, clientY){
      const r = pitch.getBoundingClientRect();
      const tx = Math.min(Math.max(10, clientX - r.left), r.width - 10);
      const ty = Math.min(Math.max(10, clientY - r.top), r.height - 10);
      const dx = tx - x;
      const dy = ty - y;
      x = tx; y = ty;
      vx = (dx || (Math.random() > 0.5 ? 2 : -2)) * 0.35;
      vy = (dy || (Math.random() > 0.5 ? 1.2 : -1.2)) * 0.35;
      const speed = Math.hypot(vx, vy);
      if(speed < 1.8){
        const ang = Math.atan2(vy || 0.4, vx || 1.5);
        vx = Math.cos(ang) * 2.2;
        vy = Math.sin(ang) * 2.2;
      }
    }

    pitch.addEventListener("pointerdown", function(e){
      dragging = true;
      kickFrom(e.clientX, e.clientY);
    });
    window.addEventListener("pointermove", function(e){
      if(!dragging) return;
      kickFrom(e.clientX, e.clientY);
    });
    window.addEventListener("pointerup", function(){
      dragging = false;
    });

    function step(){
      if(!dragging){
        x += vx;
        y += vy;
        if(x <= 10){ x = 10; vx = Math.abs(vx); }
        if(x >= w - 10){ x = w - 10; vx = -Math.abs(vx); }
        if(y <= 10){ y = 10; vy = Math.abs(vy); }
        if(y >= h - 10){ y = h - 10; vy = -Math.abs(vy); }
        // حركة انسيابية مستمرة بين المرميين
        if(Math.abs(vx) < 1.1) vx = vx >= 0 ? 1.4 : -1.4;
      }
      ball.style.left = x + "px";
      ball.style.top = y + "px";
      requestAnimationFrame(step);
    }
    step();
  }

  function run(){
    mountPitch();
    fixNames();
  }

  document.addEventListener("DOMContentLoaded", run);
  window.addEventListener("hashchange", function(){ setTimeout(run, 80); });
  const obs = new MutationObserver(function(){ fixNames(); });
  obs.observe(document.documentElement, { childList:true, subtree:true });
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
