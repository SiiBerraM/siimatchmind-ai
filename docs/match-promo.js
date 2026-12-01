(function () {
  if (window.__SMM_MATCH_PROMO_LOADED__) return;
  window.__SMM_MATCH_PROMO_LOADED__ = true;

  var SHOW_EVERY_MS = 60000;
  var VISIBLE_FOR_MS = 18000;
  var FIRST_DELAY_MS = 2500;

  var style = document.createElement("style");
  style.id = "smm-match-promo-ticker-style";
  style.textContent = [
    ".smm-ticker-wrap{",
    "  position:fixed;top:10px;left:10px;right:10px;z-index:9999;",
    "  display:none;align-items:center;gap:8px;",
    "  height:48px;padding:0 10px 0 8px;border-radius:999px;",
    "  background:linear-gradient(90deg,rgba(9,16,32,0.95),rgba(21,36,66,0.95) 50%,rgba(9,16,32,0.95));",
    "  border:1px solid rgba(250,204,21,0.45);",
    "  box-shadow:0 10px 28px rgba(0,0,0,0.42),0 0 0 1px rgba(255,255,255,0.06) inset;",
    "  backdrop-filter:blur(12px);overflow:hidden;direction:rtl;",
    "  font-family:inherit;color:#f8fafc;",
    "}",
    ".smm-ticker-wrap.open{display:flex;animation:smmTickerSlideIn .38s cubic-bezier(.22,1,.36,1) both;}",
    ".smm-ticker-badge{",
    "  flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;",
    "  padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;",
    "  background:linear-gradient(135deg,#facc15,#f59e0b);color:#0f172a;white-space:nowrap;",
    "}",
    ".smm-ticker-viewport{",
    "  position:relative;flex:1 1 auto;height:100%;overflow:hidden;",
    "  display:flex;align-items:center;",
    "  mask-image:linear-gradient(90deg,transparent 0%,#000 5%,#000 95%,transparent 100%);",
    "  -webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 5%,#000 95%,transparent 100%);",
    "}",
    ".smm-ticker-track{",
    "  display:inline-flex;align-items:center;gap:28px;white-space:nowrap;",
    "  will-change:transform;animation:smmTickerScroll 19s linear infinite;",
    "}",
    ".smm-ticker-wrap:hover .smm-ticker-track{animation-play-state:paused;}",
    ".smm-ticker-seg{",
    "  display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;",
    "}",
    ".smm-ticker-seg img{",
    "  width:24px;height:24px;border-radius:50%;object-fit:cover;",
    "  border:1px solid rgba(250,204,21,0.55);background:#0f172a;flex:0 0 auto;",
    "}",
    ".smm-ticker-gold{color:#fde047;font-weight:800;}",
    ".smm-ticker-soft{color:#cbd5e1;font-weight:600;}",
    ".smm-ticker-sep{color:rgba(250,204,21,0.65);font-weight:900;}",
    ".smm-ticker-btn{",
    "  flex:0 0 auto;border:0;border-radius:999px;height:30px;padding:0 11px;",
    "  font-size:11px;font-weight:800;cursor:pointer;",
    "  background:rgba(250,204,21,0.16);color:#fde68a;",
    "  border:1px solid rgba(250,204,21,0.35);white-space:nowrap;",
    "}",
    ".smm-ticker-close{",
    "  flex:0 0 auto;width:28px;height:28px;border-radius:50%;border:0;",
    "  background:rgba(255,255,255,0.08);color:#e2e8f0;",
    "  font-size:15px;line-height:1;cursor:pointer;display:grid;place-items:center;",
    "}",
    "@keyframes smmTickerSlideIn{",
    "  0%{opacity:0;transform:translateY(-14px) scale(.98);}",
    "  100%{opacity:1;transform:translateY(0) scale(1);}",
    "}",
    "@keyframes smmTickerScroll{",
    "  0%{transform:translateX(0);}",
    "  100%{transform:translateX(-50%);}",
    "}",
    "@media (prefers-reduced-motion:reduce){",
    "  .smm-ticker-wrap.open,.smm-ticker-track{animation:none !important;}",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  var wrap = document.createElement("div");
  wrap.className = "smm-ticker-wrap";
  wrap.id = "smmMatchPromoTicker";
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-label", "شاشة عرض مباراة AC Ifriquia 04 ضد نادي الرعب");

  var segmentHtml = [
    '<span class="smm-ticker-seg">',
    '<span class="smm-ticker-gold">AC Ifriquia 04</span>',
    '<span class="smm-ticker-soft">(السيد كاريمي)</span>',
    '<span class="smm-ticker-sep">ضد</span>',
    '<img src="logos/nadi-al-raab.webp" alt="نادي الرعب" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'icons/logo.jpg\';}else{this.style.display=\'none\';}">',
    '<span class="smm-ticker-gold">نادي الرعب</span>',
    '<span class="smm-ticker-soft">(السيد ناصر)</span>',
    '<span class="smm-ticker-sep">•</span>',
    '<span class="smm-ticker-soft">الثلاثاء، 1 ديسمبر • 16:30 • الجولة 2</span>',
    '<span class="smm-ticker-sep">•</span>',
    '<span class="smm-ticker-gold">لعبوا بلا تهراس 😉😎</span>',
    '<span class="smm-ticker-sep">•</span>',
    '<span class="smm-ticker-gold">برعاية مقهى☕  ناصر 🫖</span>',
    '</span>'
  ].join("");

  wrap.innerHTML = [
    '<span class="smm-ticker-badge">⚡ شاشة القمة</span>',
    '<div class="smm-ticker-viewport">',
    '<div class="smm-ticker-track">',
    segmentHtml,
    segmentHtml,
    '</div>',
    '</div>',
    '<button type="button" class="smm-ticker-btn" id="smmTickerOpenBtn">التحليل</button>',
    '<button type="button" class="smm-ticker-close" id="smmTickerCloseBtn" aria-label="إغلاق">×</button>'
  ].join("");

  document.body.appendChild(wrap);

  var hideTimer = null;

  function hideTicker() {
    wrap.classList.remove("open");
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  function showTicker() {
    wrap.classList.add("open");
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(hideTicker, VISIBLE_FOR_MS);
  }

  var closeBtn = document.getElementById("smmTickerCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", hideTicker);

  var openBtn = document.getElementById("smmTickerOpenBtn");
  if (openBtn) {
    openBtn.addEventListener("click", function () {
      hideTicker();
      if (typeof window.openTab === "function") {
        window.openTab("analysis");
      } else {
        var tab = document.querySelector('[data-tab="analysis"], #tab-analysis');
        if (tab) tab.click();
      }
    });
  }

  setTimeout(function () {
    showTicker();
    setInterval(showTicker, SHOW_EVERY_MS);
  }, FIRST_DELAY_MS);
})();
