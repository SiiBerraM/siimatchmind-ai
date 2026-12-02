(function () {
  if (window.__SMM_MATCH_PROMO_LOADED__) return;
  window.__SMM_MATCH_PROMO_LOADED__ = true;

  var OVERRIDE_KEY = "SMM_TICKER_ADS_OVERRIDE";
  var OWNER_KEY = "SMM_OWNER_MODE";

  var DEFAULT_CONFIG = {
    enabled: true,
    position: "top",
    langDir: "auto",
    speedSeconds: 28,
    gapSeconds: 4.5,
    lightMode: "glow",
    lightColor: "#facc15",
    bgColor: "#0b1326",
    bgImage: "",
    bgFit: "cover",
    bgOpacity: 0.35,
    videoUrl: "",
    team1Logo: "icons/logo.jpg",
    team2Logo: "logos/nadi-al-raab.webp",
    items: [
      {
        badge: "القمة",
        text: "AC Ifriquia 04 (السيد كاريمي) ضد نادي الرعب (السيد ناصر) • الثلاثاء، 1 ديسمبر • 16:30 • الجولة 2 • لعبوا بلا تهراس 😉😎 • برعاية مقهى☕  ناصر 🫖"
      }
    ]
  };

  var DEVICE_TOKEN_KEY = "SMM_BERRA_DEVICE_TOKEN";
  var EXPECTED_TOKEN = "BERRA_OWNER_LOCK_V1";

  function isOwnerAllowed() {
    try {
      var tok = localStorage.getItem(DEVICE_TOKEN_KEY);
      if (tok === EXPECTED_TOKEN) return true;
    } catch (e) {}
    return false;
  }

  window.SMM_UNLOCK_BERRA_OWNER = function (code) {
    if (String(code || "").trim() === "BERRA-2026") {
      try {
        localStorage.setItem(DEVICE_TOKEN_KEY, EXPECTED_TOKEN);
        localStorage.setItem(OWNER_KEY, "1");
      } catch (e) {}
      var fab = document.getElementById("smmOwnerTickerFab");
      if (fab) fab.classList.add("visible");
      return true;
    }
    return false;
  };

  window.SMM_LOCK_BERRA_OWNER = function () {
    try {
      localStorage.removeItem(DEVICE_TOKEN_KEY);
      localStorage.removeItem(OWNER_KEY);
    } catch (e) {}
    var fab = document.getElementById("smmOwnerTickerFab");
    if (fab) fab.classList.remove("visible");
  };

  function escHtml(v) {
    return String(v || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function safeHexColor(val, fallback) {
    var s = String(val || "").trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
    return fallback;
  }

  function safeMediaSrc(src) {
    var s = String(src || "").trim();
    if (!s) return "";
    if (/^data:(image\/(png|jpeg|jpg|webp|gif)|video\/(mp4|webm|ogg));base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    if (/^(javascript:|vbscript:|data:)/i.test(s)) return "";
    return s;
  }

  function normalizePos(pos) {
    if (pos === "bottom" || pos === "after-header" || pos === "top") return pos;
    return "top";
  }

  function normalizeLightMode(mode) {
    var allowed = ["glow", "neon", "sweep", "pulse", "off"];
    return allowed.indexOf(mode) !== -1 ? mode : "glow";
  }

  function detectDirection(langDir, text) {
    if (langDir === "rtl" || langDir === "ltr") return langDir;
    var sample = String(text || "");
    return /[\u0600-\u06FF]/.test(sample) ? "rtl" : "ltr";
  }

  function hexToRgba(hex, alpha) {
    var clean = safeHexColor(hex, "#facc15").replace("#", "");
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return "rgba(250,204,21," + alpha + ")";
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  var style = document.createElement("style");
  style.id = "smm-match-promo-ticker-style";
  style.textContent = [
    ".smm-ticker-wrap{",
    "  --smm-light:#facc15;",
    "  --smm-light-soft:rgba(250,204,21,0.28);",
    "  --smm-bg:#0b1326;",
    "  --smm-bg-img:none;",
    "  --smm-bg-fit:cover;",
    "  --smm-bg-op:0.35;",
    "  position:relative;display:none;align-items:center;gap:8px;",
    "  height:48px;padding:0 10px;width:100%;box-sizing:border-box;",
    "  background-color:var(--smm-bg);",
    "  background-image:linear-gradient(90deg,rgba(8,14,28,0.88),var(--smm-light-soft) 50%,rgba(8,14,28,0.88));",
    "  border-bottom:1px solid var(--smm-light-soft);",
    "  backdrop-filter:blur(10px);overflow: hidden;",
    "  font-family:inherit;color:#f8fafc;transition:box-shadow .25s ease,border-color .25s ease;",
    "}",
    ".smm-ticker-wrap::before{",
    "  content:\"\";position:absolute;inset:0;pointer-events:none;z-index:0;",
    "  background-image:var(--smm-bg-img);",
    "  background-position:center;background-repeat:no-repeat;",
    "  background-size:var(--smm-bg-fit);opacity:var(--smm-bg-op);",
    "}",
    ".smm-ticker-wrap.light-glow{box-shadow:0 4px 20px var(--smm-light-soft),0 0 12px var(--smm-light-soft);border-color:var(--smm-light);}",
    ".smm-ticker-wrap.light-neon{box-shadow:0 0 16px var(--smm-light),0 0 30px var(--smm-light-soft) inset;border-color:var(--smm-light);}",
    ".smm-ticker-wrap.light-pulse{animation:smmLightPulse 2.4s ease-in-out infinite;border-color:var(--smm-light);}",
    ".smm-ticker-wrap.light-sweep::after{",
    "  content:\"\";position:absolute;top:0;bottom:0;width:36%;z-index:1;pointer-events:none;",
    "  background:linear-gradient(90deg,transparent,var(--smm-light-soft),transparent);",
    "  animation:smmBeamSweep 3.4s linear infinite;",
    "}",
    ".smm-ticker-wrap.light-off{box-shadow:none;}",
    ".smm-ticker-wrap.active{display:flex;}",
    ".smm-ticker-wrap.pos-top{position:sticky;top:0;left:0;right:0;z-index:990;}",
    ".smm-ticker-wrap.pos-after-header{position:relative;z-index:980;}",
    ".smm-ticker-wrap.pos-bottom{position:fixed;bottom:0;left:0;right:0;z-index:995;border-bottom:0;border-top:1px solid var(--smm-light-soft);}",
    ".smm-team-crest{",
    "  position:relative;z-index:2;flex:0 0 auto;",
    "  width:34px;height:34px;border-radius:50%;object-fit:cover;",
    "  border:2px solid var(--smm-light);background:#0f172a;",
    "  box-shadow:0 0 10px var(--smm-light-soft);",
    "}",
    ".smm-ticker-viewport{",
    "  position:relative;z-index:2;flex:1 1 auto;min-width: auto;height:100%;overflow: hidden;",
    "  display:flex;align-items:center;",
    "}",
    ".smm-ticker-track{",
    "  display:inline-flex;align-items:center;flex:0 0 auto;width:max-content;",
    "  white-space: nowrap;will-change:transform;direction:ltr;",
    "}",
    ".smm-ticker-unit{",
    "  display:inline-flex;align-items:center;flex:0 0 auto;",
    "  font-size:13px;font-weight:800;direction:rtl;",
    "}",
    ".smm-ticker-wrap.dir-ltr .smm-ticker-unit{direction:ltr;}",
    ".smm-ticker-gap{display:inline-block;flex:0 0 auto;}",
    ".smm-ticker-gold{color:#ffffff;text-shadow:0 1px 8px rgba(0,0,0,0.65);}",
    ".smm-ticker-ctrl-btn{",
    "  position:relative;z-index:2;flex:0 0 auto;width:32px;height:32px;border-radius:50%;",
    "  border:1px solid var(--smm-light);background:rgba(15,23,42,0.82);color:#fde047;",
    "  font-size:14px;cursor:pointer;display:grid;place-items:center;",
    "}",
    ".smm-owner-fab{",
    "  position:fixed;bottom:58px;left:14px;z-index:994;",
    "  width:46px;height:46px;border-radius:50%;display:none;",
    "  border:1px solid rgba(250,204,21,0.55);background:rgba(15,23,42,0.92);",
    "  color:#fde047;font-size:18px;box-shadow:0 8px 24px rgba(0,0,0,0.45);",
    "  cursor:pointer;place-items:center;",
    "}",
    ".smm-owner-fab.visible{display:grid;}",
    ".smm-vid-backdrop{",
    "  position:fixed;inset:0;z-index:10001;display:none;",
    "  align-items:center;justify-content:center;padding:16px;",
    "  background:rgba(2,6,23,0.85);backdrop-filter:blur(6px);direction:rtl;",
    "}",
    ".smm-vid-backdrop.open{display:flex;}",
    ".smm-vid-modal{",
    "  width:100%;max-width: none;border-radius:20px;padding:16px;",
    "  background:#0f172a;border:1px solid rgba(250,204,21,0.4);",
    "  color:#f8fafc;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;",
    "}",
    ".smm-vid-player{width:100%;max-height:280px;border-radius:14px;background:#000;}",
    ".smm-ed-backdrop{",
    "  position:fixed;inset:0;z-index:10000;display:none;",
    "  align-items:center;justify-content:center;padding:14px;",
    "  background:rgba(2,6,23,0.82);backdrop-filter:blur(6px);direction:rtl;",
    "}",
    ".smm-ed-backdrop.open{display:flex;}",
    ".smm-ed-modal{",
    "  width:100%;max-width: none;max-height:90vh;overflow-y:auto;",
    "  border-radius:20px;padding:18px;background:#0f172a;",
    "  border:1px solid rgba(250,204,21,0.35);color:#f8fafc;",
    "  box-shadow:0 24px 60px rgba(0,0,0,0.65);",
    "  display:flex;flex-direction:column;gap:14px;box-sizing:border-box;",
    "}",
    ".smm-ed-title{margin:0;font-size:16px;font-weight:800;color:#fde047;}",
    ".smm-ed-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px;}",
    ".smm-ed-field{display:flex;flex-direction:column;gap:6px;}",
    ".smm-ed-label{font-size:13px;font-weight:700;color:#e2e8f0;}",
    ".smm-ed-input,.smm-ed-select,.smm-ed-textarea{",
    "  width:100%;box-sizing:border-box;border-radius:12px;",
    "  border:1px solid rgba(148,163,184,0.35);background:#1e293b;color:#f8fafc;",
    "  font-family:inherit;font-size:14.5px;line-height:1.5;padding:11px 13px;",
    "}",
    ".smm-ed-input,.smm-ed-select{min-height:46px;}",
    ".smm-ed-color{",
    "  width:100%;min-height:46px;padding:4px;border-radius:12px;",
    "  border:1px solid rgba(148,163,184,0.35);background:#1e293b;cursor:pointer;box-sizing:border-box;",
    "}",
    ".smm-ed-textarea{min-height:92px;resize:vertical;}",
    ".smm-ed-upload-btn{",
    "  min-height:46px;padding:10px 14px;border-radius:12px;",
    "  background:#1e293b;color:#fde68a;border:1px dashed rgba(250,204,21,0.55);",
    "  font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;",
    "}",
    ".smm-ed-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px;}",
    ".smm-ed-btn{",
    "  min-height:46px;padding:10px 14px;border-radius:12px;border:0;",
    "  font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;",
    "}",
    ".smm-ed-save{background:linear-gradient(135deg,#facc15,#f59e0b);color:#0f172a;}",
    ".smm-ed-hide{background:#475569;color:#f8fafc;}",
    ".smm-ed-copy{background:#1e293b;color:#fde68a;border:1px solid rgba(250,204,21,0.35);}",
    ".smm-ed-close{background:#1e293b;color:#e2e8f0;border:1px solid rgba(148,163,184,0.3);}",
    "@keyframes smmBeamSweep{0%{transform:translateX(-140%);}100%{transform:translateX(360%);}}",
    "@keyframes smmLightPulse{0%,100%{box-shadow:0 0 8px var(--smm-light-soft);}50%{box-shadow:0 0 22px var(--smm-light);}}",
    "@media (prefers-reduced-motion:reduce){",
    "  .smm-ticker-wrap.light-sweep::after,.smm-ticker-wrap.light-pulse{animation:none !important;}",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  var wrap = document.createElement("div");
  wrap.className = "smm-ticker-wrap pos-top light-glow dir-rtl";
  wrap.id = "smmMatchPromoTicker";
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-label", "شاشة الإعلانات الرسمية للتطبيق");
  document.body.insertBefore(wrap, document.body.firstChild);

  var ownerFab = document.createElement("button");
  ownerFab.type = "button";
  ownerFab.className = "smm-owner-fab" + (isOwnerAllowed() ? " visible" : "");
  ownerFab.id = "smmOwnerTickerFab";
  ownerFab.setAttribute("aria-label", "التحكم في شاشة الإعلانات");
  ownerFab.title = "التحكم في شاشة الإعلانات";
  ownerFab.textContent = "⚙️";
  document.body.appendChild(ownerFab);

  var vidBackdrop = document.createElement("div");
  vidBackdrop.className = "smm-vid-backdrop";
  vidBackdrop.id = "smmTickerVideoModal";
  vidBackdrop.innerHTML = [
    '<div class="smm-vid-modal" role="dialog" aria-modal="true" aria-label="عرض فيديو الإعلان">',
    '<video id="smmVidPlayer" class="smm-vid-player" controls playsinline></video>',
    '<button type="button" class="smm-ed-btn smm-ed-close" id="smmVidCloseBtn">إغلاق الفيديو</button>',
    "</div>"
  ].join("");
  document.body.appendChild(vidBackdrop);

  function closeVideoModal() {
    var vp = document.getElementById("smmVidPlayer");
    if (vp) {
      vp.pause();
      vp.removeAttribute("src");
    }
    vidBackdrop.classList.remove("open");
  }

  document.getElementById("smmVidCloseBtn").addEventListener("click", closeVideoModal);

  var currentConfig = Object.assign({}, DEFAULT_CONFIG);
  var rafId = null;

  function stopScrollLoop(){
    if (typeof startScrollLoop === "function") { try { startScrollLoop(); } catch (e) {} }
  }

  function startScrollLoop(track, viewport, dir, speedSec, gapSec) {
    /* keep continuous scroll */
    if (!track || !viewport) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      track.style.transform = "translateX(0px)";
      return;
    }

    var paused = false;
    wrap.onmouseenter = function () { paused = true; };
    wrap.onmouseleave = function () { paused = false; };
    wrap.ontouchstart = function () { paused = true; };
    wrap.ontouchend = function () { paused = false; };

    var lastTime = null;
    var posX = 0;

    function measureAndReset() {
      var vw = viewport.clientWidth || 320;
      var tw = track.scrollWidth || 600;
      if (dir === "rtl") {
        posX = -tw;
      } else {
        posX = vw;
      }
      track.style.transform = "translateX(" + Math.round(posX) + "px)";
      return { vw: vw, tw: tw };
    }

    var dims = measureAndReset();
    var pxPerSec = Math.max(45, (dims.tw + dims.vw) / Math.max(8, speedSec));
    var gapPx = Math.max(140, Math.round(gapSec * pxPerSec));
    var gapEl = track.querySelector(".smm-ticker-gap");
    if (gapEl) gapEl.style.width = gapPx + "px";

    function step(now) {
      if (lastTime === null) lastTime = now;
      var dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      if (!paused) {
        var vw = viewport.clientWidth || dims.vw;
        var tw = track.scrollWidth || dims.tw;
        var stepPx = pxPerSec * dt;

        if (dir === "rtl") {
          posX += stepPx;
          if (posX > vw + gapPx) {
            posX = -tw - gapPx;
          }
        } else {
          posX -= stepPx;
          if (posX < -tw - gapPx) {
            posX = vw + gapPx;
          }
        }
        track.style.transform = "translateX(" + Math.round(posX) + "px)";
      }

      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
  }

  function placeTicker(pos) {
    var p = normalizePos(pos);
    wrap.classList.remove("pos-top", "pos-after-header", "pos-bottom");
    wrap.classList.add("pos-" + p);

    if (p === "after-header") {
      var hdr = document.querySelector("header, .topbar, .app-header, nav");
      if (hdr && hdr.parentNode) {
        if (hdr.nextSibling !== wrap) {
          hdr.parentNode.insertBefore(wrap, hdr.nextSibling);
        }
        return;
      }
    }
    if (document.body.firstChild !== wrap) {
      document.body.insertBefore(wrap, document.body.firstChild);
    }
  }

  function applyLightingAndBg(cfg) {
    var lMode = normalizeLightMode(cfg.lightMode);
    var lColor = safeHexColor(cfg.lightColor, "#facc15");
    var bgCol = safeHexColor(cfg.bgColor, "#0b1326");
    var bgSrc = safeMediaSrc(cfg.bgImage);
    var bgFit = cfg.bgFit === "contain" ? "contain" : "cover";
    var bgOp = (typeof cfg.bgOpacity === "number" && cfg.bgOpacity >= 0 && cfg.bgOpacity <= 1)
      ? cfg.bgOpacity
      : 0.35;

    wrap.style.setProperty("--smm-light", lColor);
    wrap.style.setProperty("--smm-light-soft", hexToRgba(lColor, 0.34));
    wrap.style.setProperty("--smm-bg", bgCol);
    wrap.style.setProperty("--smm-bg-fit", bgFit);
    wrap.style.setProperty("--smm-bg-op", String(bgOp));
    wrap.style.setProperty("--smm-bg-img", bgSrc ? ('url("' + bgSrc.replace(/"/g, "%22") + '")') : "none");

    wrap.classList.remove("light-glow", "light-neon", "light-sweep", "light-pulse", "light-off");
    wrap.classList.add("light-" + lMode);
  }

  function renderCrest(src, altText, idAttr) {
    var safe = safeMediaSrc(src) || "icons/logo.jpg";
    return '<img id="' + escHtml(idAttr) + '" class="smm-team-crest" src="' + escHtml(safe) + '" alt="' + escHtml(altText) + '" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'icons/logo.jpg\';}else{this.style.visibility=\'hidden\';}">';
  }

  function renderConfig(cfg) {
    /* keep continuous scroll */
    var data = (cfg && typeof cfg === "object") ? cfg : { enabled: false };
    currentConfig = Object.assign({}, DEFAULT_CONFIG, data);
    placeTicker(currentConfig.position);
    applyLightingAndBg(currentConfig);

    var rawList = Array.isArray(currentConfig.items) ? currentConfig.items : [];
    var validItems = rawList.filter(function (it) {
      return it && String(it.text || "").trim().length > 0;
    });

    if (currentConfig.enabled === false || validItems.length === 0) {
      wrap.classList.remove("active");
      wrap.innerHTML = "";
      return;
    }

    wrap.classList.add("active");
    var fullMessage = validItems.map(function (it) {
      return String(it.text || "").trim();
    }).join("   •   ");

    var dir = detectDirection(currentConfig.langDir, fullMessage);
    wrap.classList.remove("dir-rtl", "dir-ltr");
    wrap.classList.add("dir-" + dir);

    var baseSpeed = (typeof currentConfig.speedSeconds === "number" && currentConfig.speedSeconds >= 8 && currentConfig.speedSeconds <= 90)
      ? currentConfig.speedSeconds
      : 28;
    var gapSec = (typeof currentConfig.gapSeconds === "number" && currentConfig.gapSeconds >= 4 && currentConfig.gapSeconds <= 5)
      ? currentConfig.gapSeconds
      : 4.5;
    var vidSrc = safeMediaSrc(currentConfig.videoUrl);

    var vidBtnHtml = vidSrc
      ? '<button type="button" class="smm-ticker-ctrl-btn" id="smmTickerVideoBtn" title="تشغيل الفيديو" aria-label="تشغيل الفيديو">▶</button>'
      : "";

    var rightCrest = renderCrest(currentConfig.team1Logo, "الطرف الأول", "smmTeam1Crest");
    var leftCrest = renderCrest(currentConfig.team2Logo, "الطرف الثاني", "smmTeam2Crest");

    wrap.innerHTML = [
      rightCrest,
      '<div class="smm-ticker-viewport" id="smmTickerViewport">',
      '<div class="smm-ticker-track" id="smmTickerTrack">',
      '<span class="smm-ticker-unit"><span class="smm-ticker-gold">' + escHtml(fullMessage) + "</span></span>",
      '<span class="smm-ticker-gap"></span>',
      "</div>",
      "</div>",
      vidBtnHtml,
      leftCrest
    ].join("");

    var vBtn = document.getElementById("smmTickerVideoBtn");
    if (vBtn && vidSrc) {
      vBtn.addEventListener("click", function () {
        var vp = document.getElementById("smmVidPlayer");
        if (vp) {
          vp.src = vidSrc;
          vp.play().catch(function () {});
        }
        vidBackdrop.classList.add("open");
      });
    }

    var vpEl = document.getElementById("smmTickerViewport");
    var trEl = document.getElementById("smmTickerTrack");
    startScrollLoop(trEl, vpEl, dir, baseSpeed, gapSec);
  }

  var editorBackdrop = document.createElement("div");
  editorBackdrop.className = "smm-ed-backdrop";
  editorBackdrop.id = "smmTickerEditorModal";
  editorBackdrop.innerHTML = [
    '<div class="smm-ed-modal" role="dialog" aria-modal="true" aria-label="تحكم شاشة الإعلانات">',
    '<h3 class="smm-ed-title">تحكم شاشة الإعلانات والإضاءة والخلفية</h3>',
    '<div class="smm-ed-row2">',
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdPos">مكان الشريط</label>',
    '<select id="smmEdPos" class="smm-ed-select">',
    '<option value="top">أعلى الصفحة</option>',
    '<option value="after-header">أسفل الرأس</option>',
    '<option value="bottom">أسفل الشاشة</option>',
    "</select>",
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdLangDir">اتجاه الحركة</label>',
    '<select id="smmEdLangDir" class="smm-ed-select">',
    '<option value="auto">تلقائي حسب اللغة</option>',
    '<option value="rtl">عربي (يسار ← يمين)</option>',
    '<option value="ltr">لغة أخرى (يمين ← يسار)</option>',
    "</select>",
    "</div>",
    "</div>",
    '<div class="smm-ed-row2">',
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdLightMode">نوعية الضوء</label>',
    '<select id="smmEdLightMode" class="smm-ed-select">',
    '<option value="glow">توهج ناعم (Glow)</option>',
    '<option value="neon">نيون مضيء (Neon)</option>',
    '<option value="sweep">شعاع متحرك (Sweep)</option>',
    '<option value="pulse">نبض ضوئي (Pulse)</option>',
    '<option value="off">إطفاء الضوء</option>',
    "</select>",
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdLightColor">لون الضوء</label>',
    '<input type="color" id="smmEdLightColor" class="smm-ed-color" value="#facc15">',
    "</div>",
    "</div>",
    '<div class="smm-ed-row2">',
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdTeam1">شعار الطرف الأيمن</label>',
    '<input type="text" id="smmEdTeam1" class="smm-ed-input" placeholder="icons/logo.jpg"><select id="smmEdTeam1Pick" class="smm-ed-input" style="margin-top:6px"><option value="">-- اختر شعاراً جاهزاً --</option><option value="icons/logo.jpg">icons/logo.jpg</option><option value="logos/nadi-al-raab.webp">logos/nadi-al-raab.webp</option><option value="logos/ac-ifriquia-04.webp">logos/ac-ifriquia-04.webp</option></select>',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdTeam2">شعار الطرف الأيسر</label>',
    '<input type="text" id="smmEdTeam2" class="smm-ed-input" placeholder="logos/nadi-al-raab.webp"><select id="smmEdTeam2Pick" class="smm-ed-input" style="margin-top:6px"><option value="">-- اختر شعاراً جاهزاً --</option><option value="icons/logo.jpg">icons/logo.jpg</option><option value="logos/nadi-al-raab.webp">logos/nadi-al-raab.webp</option><option value="logos/ac-ifriquia-04.webp">logos/ac-ifriquia-04.webp</option></select>',
    "</div>",
    "</div>",
    '<div class="smm-ed-row2">',
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdBgColor">لون الخلفية</label>',
    '<input type="color" id="smmEdBgColor" class="smm-ed-color" value="#0b1326">',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdBgImage">صورة الخلفية</label>',
    '<input type="text" id="smmEdBgImage" class="smm-ed-input" placeholder="مسار أو صورة مرفوعة">',
    "</div>",
    "</div>",
    '<input type="file" id="smmEdFileInput" accept="image/*" style="display:none;">',
    '<button type="button" class="smm-ed-upload-btn" id="smmEdUploadBtn">تنزيل / اختيار صورة للخلفية</button>',
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdVideoUrl">فيديو الإعلان (اختياري)</label>',
    '<input type="text" id="smmEdVideoUrl" class="smm-ed-input" placeholder="رابط فيديو أو ملف قصير">',
    '<input type="file" id="smmEdVideoInput" accept="video/mp4,video/webm,video/*" style="display:none;">',
    '<button type="button" class="smm-ed-upload-btn" id="smmEdVideoUploadBtn">اختيار مقطع فيديو من الجهاز</button>',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdText">نص الإعلان (اتركه فارغاً لإخفاء الشريط)</label>',
    '<div class="smm-ed-field"><label class="smm-ed-label" for="smmEdJsonSrc">ملف JSON للمباريات والنتائج</label><div style="display:flex;gap:6px"><input type="text" id="smmEdJsonSrc" class="smm-ed-input" value="data/static.json" placeholder="data/static.json"><button type="button" id="smmEdFetchJsonBtn" class="smm-ed-btn" style="white-space: nowrap">سحب من JSON</button></div></div><textarea id="smmEdText" class="smm-ed-textarea" placeholder="اكتب إعلانك هنا... أو اتركه فارغاً لإخفائه"></textarea>',
    "</div>",
    '<div class="smm-ed-actions">',
    '<button type="button" class="smm-ed-btn smm-ed-save" id="smmEdSaveBtn">حفظ وعرض</button>',
    '<button type="button" class="smm-ed-btn smm-ed-hide" id="smmEdHideBtn">إخفاء الشريط</button>',
    '<button type="button" class="smm-ed-btn smm-ed-copy" id="smmEdCopyBtn">نسخ JSON</button>',
    '<button type="button" class="smm-ed-btn smm-ed-close" id="smmEdCloseBtn">إغلاق</button>',
    "</div>",
    "</div>"
  ].join("");
  document.body.appendChild(editorBackdrop);

  function compressImageFile(file, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var maxW = 800;
        var scale = img.width > maxW ? (maxW / img.width) : 1;
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  document.getElementById("smmEdUploadBtn").addEventListener("click", function () {
    var inp = document.getElementById("smmEdFileInput");
    if (inp) inp.click();
  });

  document.getElementById("smmEdFileInput").addEventListener("change", function (ev) {
    var file = ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    compressImageFile(file, function (dataUrl) {
      document.getElementById("smmEdBgImage").value = dataUrl;
    });
  });

  document.getElementById("smmEdVideoUploadBtn").addEventListener("click", function () {
    var vInp = document.getElementById("smmEdVideoInput");
    if (vInp) vInp.click();
  });

  document.getElementById("smmEdVideoInput").addEventListener("change", function (ev) {
    var file = ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      document.getElementById("smmEdVideoUrl").value = "";
      return;
    }
    var reader = new FileReader();
    reader.onload = function (rEv) {
      document.getElementById("smmEdVideoUrl").value = rEv.target.result || "";
    };
    reader.readAsDataURL(file);
  });

  function buildConfigFromInputs(forceHidden) {
    var first = (Array.isArray(currentConfig.items) && currentConfig.items[0]) ? currentConfig.items[0] : DEFAULT_CONFIG.items[0];
    var posVal = normalizePos((document.getElementById("smmEdPos").value || "top").trim());
    var dirVal = document.getElementById("smmEdLangDir").value || "auto";
    var modeVal = normalizeLightMode((document.getElementById("smmEdLightMode").value || "glow").trim());
    var lightCol = safeHexColor(document.getElementById("smmEdLightColor").value, "#facc15");
    var bgCol = safeHexColor(document.getElementById("smmEdBgColor").value, "#0b1326");
    var t1 = safeMediaSrc(document.getElementById("smmEdTeam1").value) || "icons/logo.jpg";
    var t2 = safeMediaSrc(document.getElementById("smmEdTeam2").value) || "logos/nadi-al-raab.webp";
    var bgImg = safeMediaSrc(document.getElementById("smmEdBgImage").value);
    var vidUrl = safeMediaSrc(document.getElementById("smmEdVideoUrl").value);
    var textVal = forceHidden ? "" : (document.getElementById("smmEdText").value || "").trim();
    var hasText = textVal.length > 0;

    return {
      enabled: !forceHidden && hasText,
      position: posVal,
      langDir: dirVal,
      speedSeconds: currentConfig.speedSeconds || 28,
      gapSeconds: currentConfig.gapSeconds || 4.5,
      lightMode: modeVal,
      lightColor: lightCol,
      bgColor: bgCol,
      bgImage: bgImg,
      bgFit: currentConfig.bgFit || "cover",
      bgOpacity: typeof currentConfig.bgOpacity === "number" ? currentConfig.bgOpacity : 0.35,
      videoUrl: vidUrl,
      team1Logo: t1,
      team2Logo: t2,
      items: hasText ? [
        {
          badge: first.badge || "القمة",
          text: textVal
        }
      ] : []
    };
  }

  window.SMM_OPEN_TICKER_EDITOR = function () {
    try { localStorage.setItem(OWNER_KEY, "1"); } catch (e) {}
    ownerFab.classList.add("visible");
    var first = (Array.isArray(currentConfig.items) && currentConfig.items[0]) ? currentConfig.items[0] : {};
    document.getElementById("smmEdPos").value = normalizePos(currentConfig.position || "top");
    document.getElementById("smmEdLangDir").value = currentConfig.langDir || "auto";
    document.getElementById("smmEdLightMode").value = normalizeLightMode(currentConfig.lightMode || "glow");
    document.getElementById("smmEdLightColor").value = safeHexColor(currentConfig.lightColor, "#facc15");
    document.getElementById("smmEdBgColor").value = safeHexColor(currentConfig.bgColor, "#0b1326");
    document.getElementById("smmEdTeam1").value = currentConfig.team1Logo || "icons/logo.jpg";
    document.getElementById("smmEdTeam2").value = currentConfig.team2Logo || "logos/nadi-al-raab.webp";
    document.getElementById("smmEdBgImage").value = currentConfig.bgImage || "";
    document.getElementById("smmEdVideoUrl").value = currentConfig.videoUrl || "";
    document.getElementById("smmEdText").value = currentConfig.enabled === false ? "" : (first.text || "");
    editorBackdrop.classList.add("open");
  };

  ownerFab.addEventListener("click", function () {
    window.SMM_OPEN_TICKER_EDITOR();
  });

  document.getElementById("smmEdCloseBtn").addEventListener("click", function () {
    editorBackdrop.classList.remove("open");
  });

  document.getElementById("smmEdSaveBtn").addEventListener("click", function () {
    var nextCfg = buildConfigFromInputs(false);
    renderConfig(nextCfg);
    if (typeof startScrollLoop === "function") { try { startScrollLoop(); } catch (e) {} }
    try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(nextCfg)); } catch (e) {}
    editorBackdrop.classList.remove("open");
  });

  document.getElementById("smmEdHideBtn").addEventListener("click", function () {
    var nextCfg = buildConfigFromInputs(true);
    renderConfig(nextCfg);
    if (typeof startScrollLoop === "function") { try { startScrollLoop(); } catch (e) {} }
    try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(nextCfg)); } catch (e) {}
    editorBackdrop.classList.remove("open");
  });

  document.getElementById("smmEdCopyBtn").addEventListener("click", function () {
    var jsonStr = JSON.stringify(buildConfigFromInputs(false), null, 2);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(jsonStr).catch(function () {});
    }
  });

  renderConfig(currentConfig);

  try {
    var localOverride = localStorage.getItem(OVERRIDE_KEY);
    if (localOverride) {
      renderConfig(JSON.parse(localOverride));
    }
  } catch (e) {}

  if (typeof fetch === "function") {
    fetch("data/ticker-ads.json", { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        if (json && typeof json === "object") {
          var hasLocal = false;
          try { hasLocal = !!localStorage.getItem(OVERRIDE_KEY); } catch (e) {}
          if (!hasLocal) renderConfig(json);
        }
      })
      .catch(function () {});
  }
})();

(function () {
  if (window.__SMM_SOUND_ENGINE_LOADED__) return;
  window.__SMM_SOUND_ENGINE_LOADED__ = true;

  var MUTE_KEY = "SMM_SOUND_MUTED";
  var audioEl = null;
  var soundMap = window.SMM_SOUND_MAP && typeof window.SMM_SOUND_MAP === "object" ? Object.assign({}, window.SMM_SOUND_MAP) : {};

  function isMuted() {
    try { return localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { return false; }
  }

  function safeAudioSrc(src) {
    var s = String(src || "").trim();
    if (!s) return "";
    if (/^data:audio\/(mpeg|mp3|wav|ogg|webm);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    if (/^(javascript:|vbscript:|data:)/i.test(s)) return "";
    return s;
  }

  function slugKey(v) {
    return String(v || "")
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "");
  }

  function resolveSoundForElement(el) {
    if (!el) return "";
    var direct = el.getAttribute("data-sound");
    if (direct) return direct;

    var candidates = [
      el.getAttribute("data-league"),
      el.getAttribute("data-country"),
      el.getAttribute("data-team"),
      el.getAttribute("data-id")
    ].filter(Boolean);

    for (var i = 0; i < candidates.length; i++) {
      var raw = String(candidates[i]).trim();
      var k = slugKey(raw);
      if (soundMap[raw]) return soundMap[raw];
      if (soundMap[k]) return soundMap[k];
      if (k) return "audio/" + k + ".mp3";
    }

    var labelText = String(el.getAttribute("aria-label") || el.textContent || "").trim();
    var textKey = slugKey(labelText);
    if (textKey && soundMap[textKey]) return soundMap[textKey];

    return "";
  }

  window.SMM_REGISTER_SOUNDS = function (mapObj) {
    if (!mapObj || typeof mapObj !== "object") return;
    Object.keys(mapObj).forEach(function (k) {
      soundMap[k] = mapObj[k];
      var sk = slugKey(k);
      if (sk) soundMap[sk] = mapObj[k];
    });
  };

  window.SMM_SET_SOUND_MUTED = function (muted) {
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
    if (muted && audioEl) {
      audioEl.pause();
    }
  };

  window.SMM_PLAY_SOUND = function (src, opts) {
    if (isMuted()) return;
    var safeSrc = safeAudioSrc(src);
    if (!safeSrc) return;
    var cfg = (opts && typeof opts === "object") ? opts : {};
    if (!audioEl) {
      audioEl = document.createElement("audio");
      audioEl.id = "smmSoundPlayer";
      audioEl.preload = "none";
      document.body.appendChild(audioEl);
    }
    try {
      audioEl.pause();
      audioEl.src = safeSrc;
      audioEl.volume = (typeof cfg.volume === "number" && cfg.volume >= 0 && cfg.volume <= 1) ? cfg.volume : 0.85;
      var p = audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    } catch (e) {}
  };

  if (typeof fetch === "function") {
    fetch("data/sounds.json", { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        if (json && typeof json === "object") {
          window.SMM_REGISTER_SOUNDS(json);
        }
      })
      .catch(function () {});
  }

  document.addEventListener("click", function (ev) {
    var target = ev.target && ev.target.closest
      ? ev.target.closest("[data-sound], [data-league], [data-country], [data-team], [data-id]")
      : null;
    if (!target) return;
    var chosen = resolveSoundForElement(target);
    if (chosen) {
      window.SMM_PLAY_SOUND(chosen);
    }
  }, true);
})();

// === BERRA_PHONE_OWNER_ONLY ===
(function(){
  var K="SMM_BERRA_ONLY_DEVICE_V1",C="BERRA-2026";
  function ok(){try{var h=location.hash||"",q=location.search||"";if(h.indexOf("berra-2026")!==-1||q.indexOf("BERRA-2026")!==-1){localStorage.setItem(K,C);sessionStorage.setItem(K,C);}return localStorage.getItem(K)===C||sessionStorage.getItem(K)===C;}catch(e){return false;}}
  function run(){var v=ok(),f=document.getElementById("smmOwnerTickerFab"),m=document.getElementById("smmTickerEditorModal");if(f){f.classList.toggle("visible",v);f.style.display=v?"":"none";}if(m&&!v){m.style.display="none";}}
  setInterval(run,400);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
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

(function attachSmmJsonAndCrestHelpers(){
  if (window.__SMM_JSON_CREST_HELPER_BOUND) return;
  window.__SMM_JSON_CREST_HELPER_BOUND = true;

  function bindCrestSelect(selectId, inputId) {
    var sel = document.getElementById(selectId);
    var inp = document.getElementById(inputId);
    if (!sel || !inp) return;
    sel.addEventListener("change", function () {
      if (sel.value) inp.value = sel.value;
    });
  }

  function extractMatchSummaries(raw) {
    var list = [];
    if (!raw) return list;
    if (Array.isArray(raw.matches)) list = list.concat(raw.matches);
    if (Array.isArray(raw.fixtures)) list = list.concat(raw.fixtures);
    if (raw.teams && typeof raw.teams === "object") {
      Object.keys(raw.teams).forEach(function (k) {
        var t = raw.teams[k];
        if (!t) return;
        if (Array.isArray(t.last_results)) {
          t.last_results.slice(0, 3).forEach(function (r) {
            var opp = r.opponent_name || r.opponent || "";
            var name = (t.team && t.team.name) || k;
            var g1 = (r.gf !== undefined && r.gf !== null) ? r.gf : "";
            var g2 = (r.ga !== undefined && r.ga !== null) ? r.ga : "";
            var sc = (g1 !== "" && g2 !== "") ? (g1 + "-" + g2) : (r.result || "نتيجة");
            if (name && opp) list.push(name + " [" + sc + "] " + opp);
          });
        }
        if (Array.isArray(t.upcoming)) {
          t.upcoming.slice(0, 2).forEach(function (u) {
            var h = u.home_name || u.home || "";
            var a = u.away_name || u.away || "";
            var sc = (u.hg !== null && u.hg !== undefined && u.ag !== null && u.ag !== undefined)
              ? (u.hg + "-" + u.ag)
              : (u.time || u.date || "VS");
            if (h && a) list.push(h + " [" + sc + "] " + a);
          });
        }
      });
    }
    if (raw.analyses && typeof raw.analyses === "object") {
      Object.keys(raw.analyses).slice(0, 12).forEach(function (k) {
        var item = raw.analyses[k];
        var h = item && item.home && item.home.name;
        var a = item && item.away && item.away.name;
        var mls = item && item.prediction && item.prediction.most_likely_score;
        var sc = (mls && mls.home !== undefined && mls.away !== undefined)
          ? (mls.home + "-" + mls.away)
          : "VS";
        if (h && a) list.push(h + " [" + sc + "] " + a);
      });
    }
    return Array.from(new Set(list)).slice(0, 20);
  }

  document.addEventListener("click", function (e) {
    if (!e.target || e.target.id !== "smmEdFetchJsonBtn") return;
    var srcInput = document.getElementById("smmEdJsonSrc");
    var txtArea = document.getElementById("smmEdText");
    var url = (srcInput && srcInput.value.trim()) || "data/static.json";
    fetch(url + (url.indexOf("?") === -1 ? "?t=" : "&t=") + Date.now(), { cache: "no-store" })
      .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(function (json) {
        var lines = extractMatchSummaries(json);
        if (txtArea && lines.length) {
          txtArea.value = lines.join(" • ");
        }
      })
      .catch(function (err) {
        console.warn("SMM JSON sync error:", err);
      });
  });

  document.addEventListener("DOMContentLoaded", function () {
    bindCrestSelect("smmEdTeam1Pick", "smmEdTeam1");
    bindCrestSelect("smmEdTeam2Pick", "smmEdTeam2");
  });
})();

(function(){
  if (window.__SMM_AUTO_JSON_SYNC_BOUND) return;
  window.__SMM_AUTO_JSON_SYNC_BOUND = true;
  function runAutoJsonSync() {
    var inp = document.getElementById("smmEdJsonSrc");
    var txt = document.getElementById("smmEdText");
    var url = (inp && inp.value && inp.value.trim()) || "data/static.json";
    if (!txt || (txt.value && txt.value.trim().length > 0)) return;
    fetch(url + (url.indexOf("?") === -1 ? "?t=" : "&t=") + Date.now(), { cache: "no-store" })
      .then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .then(function(data){
        var list = [];
        if (Array.isArray(data.matches)) list = list.concat(data.matches);
        if (Array.isArray(data.fixtures)) list = list.concat(data.fixtures);
        if (data.teams && typeof data.teams === "object") {
          Object.keys(data.teams).forEach(function(k){
            var t = data.teams[k];
            if (!t) return;
            if (Array.isArray(t.last_results)) {
              t.last_results.slice(0,2).forEach(function(r){
                var n = (t.team && t.team.name) || k;
                var o = r.opponent_name || r.opponent || "";
                var sc = (r.gf !== undefined && r.ga !== undefined) ? (r.gf + "-" + r.ga) : (r.result || "نتيجة");
                if (n && o) list.push(n + " [" + sc + "] " + o);
              });
            }
            if (Array.isArray(t.upcoming)) {
              t.upcoming.slice(0,1).forEach(function(u){
                var h = u.home_name || u.home || "";
                var a = u.away_name || u.away || "";
                var sc = (u.hg !== null && u.hg !== undefined && u.ag !== null && u.ag !== undefined) ? (u.hg + "-" + u.ag) : (u.time || "VS");
                if (h && a) list.push(h + " [" + sc + "] " + a);
              });
            }
          });
        }
        list = Array.from(new Set(list)).slice(0, 15);
        if (list.length) txt.value = list.join(" • ");
      })
      .catch(function(){});
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runAutoJsonSync);
  } else {
    runAutoJsonSync();
  }
})();

(function(){
  if (window.__SMM_LIVE_JSON_TICKER_BOUND) return;
  window.__SMM_LIVE_JSON_TICKER_BOUND = true;

  function normalizeJsonUrl(raw) {
    var val = (raw && String(raw).trim()) || "data/static.json";
    if (val.indexOf("docs/") === 0) val = val.slice(5);
    return val + (val.indexOf("?") === -1 ? "?t=" : "&t=") + Date.now();
  }

  function formatMatchItem(item) {
    if (!item || typeof item !== "object") return "";
    var home = item.home_name || item.home || item.homeTeam || item.team1 || (item.home_team && item.home_team.name) || "";
    var away = item.away_name || item.away || item.awayTeam || item.team2 || (item.away_team && item.away_team.name) || "";
    var hg = item.hg !== undefined ? item.hg : (item.home_goals !== undefined ? item.home_goals : (item.goals_home !== undefined ? item.goals_home : item.gf));
    var ag = item.ag !== undefined ? item.ag : (item.away_goals !== undefined ? item.away_goals : (item.goals_away !== undefined ? item.goals_away : item.ga));
    var status = item.status || item.state || item.time || item.date || "";

    if (home && away) {
      var mid = (hg !== null && hg !== undefined && hg !== "" && ag !== null && ag !== undefined && ag !== "")
        ? (hg + " - " + ag)
        : (status || "VS");
      return String(home).trim() + " (" + String(mid).trim() + ") " + String(away).trim();
    }
    return "";
  }

  function collectMatchesAndResults(data) {
    var lines = [];
    var firstPair = null;
    if (!data || typeof data !== "object") return { lines: lines, firstPair: firstPair };

    var arrays = ["matches", "results", "fixtures", "live_matches", "recent_matches", "upcoming_matches"];
    arrays.forEach(function(key){
      if (Array.isArray(data[key])) {
        data[key].forEach(function(m){
          var txt = formatMatchItem(m);
          if (txt) lines.push(txt);
          if (!firstPair && m && typeof m === "object") {
            var c1 = m.home_logo || m.home_crest || m.team1_logo || "";
            var c2 = m.away_logo || m.away_crest || m.team2_logo || "";
            if (c1 || c2) firstPair = { c1: c1, c2: c2 };
          }
        });
      }
    });

    if (data.teams && typeof data.teams === "object") {
      var teamEntries = Array.isArray(data.teams)
        ? data.teams.map(function(v, i){ return [String(i), v]; })
        : Object.keys(data.teams).map(function(k){ return [k, data.teams[k]]; });

      teamEntries.forEach(function(pair){
        var entry = pair[1];
        if (!entry || typeof entry !== "object") return;
        var tm = (entry.team && typeof entry.team === "object") ? entry.team : entry;
        var tName = tm.name || tm.team_name || tm.title || pair[0];

        if (Array.isArray(entry.last_results)) {
          entry.last_results.slice(0, 2).forEach(function(r){
            if (!r) return;
            var opp = r.opponent_name || r.opponent || r.away || r.home || "";
            var score = (r.gf !== undefined && r.ga !== undefined) ? (r.gf + "-" + r.ga) : (r.score || r.result || "");
            if (tName && opp) lines.push(String(tName).trim() + (score ? " [" + score + "] " : " vs ") + String(opp).trim());
          });
        }

        if (Array.isArray(entry.upcoming)) {
          entry.upcoming.slice(0, 1).forEach(function(u){
            if (!u) return;
            var h = u.home_name || u.home || tName || "";
            var a = u.away_name || u.away || u.opponent || "";
            var sc = (u.hg !== null && u.hg !== undefined && u.ag !== null && u.ag !== undefined)
              ? (u.hg + "-" + u.ag)
              : (u.time || u.date || "VS");
            if (h && a) lines.push(String(h).trim() + " (" + sc + ") " + String(a).trim());
          });
        }
      });
    }

    lines = Array.from(new Set(lines)).slice(0, 25);
    return { lines: lines, firstPair: firstPair };
  }

  function applyTickerText(newText) {
    var txtArea = document.getElementById("smmEdText");
    if (txtArea) {
      txtArea.value = newText;
      txtArea.dispatchEvent(new Event("input", { bubbles: true }));
      txtArea.dispatchEvent(new Event("change", { bubbles: true }));
    }
    var tickerTargets = document.querySelectorAll("[data-smm-ticker], .smm-ticker-text, .smm-promo-text, #smmTickerText");
    tickerTargets.forEach(function(el){
      el.textContent = newText;
    });
  }

  function syncTickerFromJson(forceOverwrite) {
    var srcInput = document.getElementById("smmEdJsonSrc");
    var txtArea = document.getElementById("smmEdText");
    if (!forceOverwrite && txtArea && txtArea.value && txtArea.value.trim().length > 0) return;

    var url = normalizeJsonUrl(srcInput && srcInput.value);
    fetch(url, { cache: "no-store" })
      .then(function(res){
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function(data){
        var resObj = collectMatchesAndResults(data);
        if (!resObj.lines.length) return;
        applyTickerText(resObj.lines.join("  •  "));

        if (resObj.firstPair) {
          var t1 = document.getElementById("smmEdTeam1");
          var t2 = document.getElementById("smmEdTeam2");
          if (t1 && resObj.firstPair.c1 && !t1.value) t1.value = resObj.firstPair.c1;
          if (t2 && resObj.firstPair.c2 && !t2.value) t2.value = resObj.firstPair.c2;
        }
      })
      .catch(function(err){
        console.warn("SMM live JSON sync failed:", err);
      });
  }

  document.addEventListener("click", function(e){
    if (e.target && e.target.id === "smmEdFetchJsonBtn") {
      e.preventDefault();
      syncTickerFromJson(true);
    }
  });

  document.addEventListener("change", function(e){
    if (e.target && e.target.id === "smmEdJsonSrc") {
      syncTickerFromJson(true);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function(){ syncTickerFromJson(false); });
  } else {
    syncTickerFromJson(false);
  }
})();


(function(){
  if (window.__SMM_ALL_APP_TEAMS_PICKER_BOUND) return;
  window.__SMM_ALL_APP_TEAMS_PICKER_BOUND = true;

  var LOGOS = ["logos/ac-ifriquia-04.webp","logos/nadi-al-raab.webp","icons/about.jpg","icons/icon-192.png","icons/icon-512-maskable.png","icons/icon-512.png","icons/leagues/men.png","icons/leagues/men.webp","icons/leagues/other.png","icons/leagues/other.webp","icons/leagues/para.png","icons/leagues/para.webp","icons/leagues/wc.png","icons/leagues/wc.webp","icons/leagues/women.png","icons/leagues/women.webp","icons/leagues/youth.png","icons/leagues/youth.webp","icons/logo.jpg","icons/morocco.webp","icons/sponsor-ma-a10.jpg"];

  function slugify(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function findLogoForTeam(name, rawLogo) {
    if (rawLogo && typeof rawLogo === "string") return rawLogo.trim();
    var sl = slugify(name);
    if (sl) {
      for (var i = 0; i < LOGOS.length; i++) {
        if (LOGOS[i].toLowerCase().indexOf(sl) !== -1) return LOGOS[i];
      }
    }
    return sl ? ("logos/" + sl + ".webp") : "icons/logo.jpg";
  }

  function collectTeamsFromAny(obj, out, depth) {
    if (!obj || depth > 4 || out.length >= 4000) return;
    if (Array.isArray(obj)) {
      obj.forEach(function(item){
        if (typeof item === "string" && item.trim()) {
          out.push({ name: item.trim(), logo: findLogoForTeam(item.trim(), "") });
        } else if (item && typeof item === "object") {
          var n = item.name || item.team_name || item.title || item.club || item.home_name || item.home || (item.team && item.team.name) || "";
          var l = item.logo || item.crest || item.badge || item.icon || item.image || (item.team && item.team.logo) || "";
          if (n && String(n).trim()) {
            out.push({ name: String(n).trim(), logo: findLogoForTeam(n, l) });
          }
          collectTeamsFromAny(item, out, depth + 1);
        }
      });
    } else if (typeof obj === "object") {
      Object.keys(obj).forEach(function(k){
        collectTeamsFromAny(obj[k], out, depth + 1);
      });
    }
  }

  function fillSelectWithTeams(sel, teams) {
    if (!sel) return;
    var currentVal = sel.value;
    var seen = Object.create(null);

    Array.prototype.forEach.call(sel.options, function(opt){
      if (opt.value) seen[opt.value] = true;
    });

    LOGOS.forEach(function(lg){
      if (!seen[lg]) {
        seen[lg] = true;
        var o = document.createElement("option");
        o.value = lg;
        o.textContent = "شعار متوفر: " + lg;
        sel.appendChild(o);
      }
    });

    teams.forEach(function(tm){
      var val = tm.logo;
      var label = tm.name + " (" + val + ")";
      var key = tm.name + "::" + val;
      if (!seen[key]) {
        seen[key] = true;
        var o = document.createElement("option");
        o.value = val;
        o.textContent = label;
        o.setAttribute("data-team-name", tm.name);
        sel.appendChild(o);
      }
    });

    if (currentVal) sel.value = currentVal;
  }

  function attachSelectSync(selectId, inputId) {
    var sel = document.getElementById(selectId);
    var inp = document.getElementById(inputId);
    if (!sel || !inp || sel.__smmBound) return;
    sel.__smmBound = true;
    sel.addEventListener("change", function(){
      if (!sel.value) return;
      inp.value = sel.value;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  function loadAllTeamsIntoSelectors() {
    var s1 = document.getElementById("smmEdTeam1Pick");
    var s2 = document.getElementById("smmEdTeam2Pick");
    if (!s1 && !s2) return;

    attachSelectSync("smmEdTeam1Pick", "smmEdTeam1");
    attachSelectSync("smmEdTeam2Pick", "smmEdTeam2");

    var srcInp = document.getElementById("smmEdJsonSrc");
    var raw = (srcInp && srcInp.value && srcInp.value.trim()) || "data/static.json";
    var url = raw.indexOf("docs/") === 0 ? raw.slice(5) : raw;
    url = url + (url.indexOf("?") === -1 ? "?t=" : "&t=") + Date.now();

    fetch(url, { cache: "no-store" })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(data){
        var list = [];
        collectTeamsFromAny(data, list, 0);
        fillSelectWithTeams(s1, list);
        fillSelectWithTeams(s2, list);
      })
      .catch(function(){
        fillSelectWithTeams(s1, []);
        fillSelectWithTeams(s2, []);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadAllTeamsIntoSelectors);
  } else {
    loadAllTeamsIntoSelectors();
  }
  setTimeout(loadAllTeamsIntoSelectors, 800);
})();










(function(){
  if (window.__SMM_AUTO_TODAY_MODE_BOUND) return;
  window.__SMM_AUTO_TODAY_MODE_BOUND = true;

  var STORAGE_KEY = "smm_ticker_auto_today_v1";

  function getTodayStr() {
    var now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  }

  function formatMatch(item) {
    if (!item || typeof item !== "object") return "";
    var home = item.home_name || item.home || "";
    var away = item.away_name || item.away || "";
    if (!home || !away) return "";
    var hasScore = item.hg !== null && item.hg !== undefined && item.hg !== "" &&
                   item.ag !== null && item.ag !== undefined && item.ag !== "";
    var mid = hasScore ? (item.hg + " - " + item.ag) : (item.time || "اليوم");
    return String(home).trim() + " [" + String(mid).trim() + "] " + String(away).trim();
  }

  function extractTodayLines(data) {
    if (!data || typeof data !== "object") return [];
    var todayStr = getTodayStr();
    var mObj = data.matches || {};
    var todayArr = Array.isArray(mObj.today) ? mObj.today : [];
    var resultsArr = Array.isArray(mObj.results) ? mObj.results : [];
    var todayResults = resultsArr.filter(function(r){ return r && r.date === todayStr; });
    var chosen = todayResults.length ? todayResults.map(formatMatch) : (todayArr.length ? todayArr.map(formatMatch) : resultsArr.slice(0, 15).map(formatMatch));
    return Array.from(new Set(chosen.filter(Boolean)));
  }

  function syncOverrideStorage(text, enableBanner) {
    var rawOv = null;
    try { rawOv = localStorage.getItem("SMM_TICKER_ADS_OVERRIDE"); } catch (e) {}
    var base = {};
    if (rawOv) {
      try { base = JSON.parse(rawOv) || {}; } catch (e) { base = {}; }
    }
    base.enabled = !!enableBanner;
    base.items = enableBanner && text ? [{ text: text }] : [];
    try { localStorage.setItem("SMM_TICKER_ADS_OVERRIDE", JSON.stringify(base)); } catch (e) {}
  }

  function applyTickerState(text, enableBanner) {
    syncOverrideStorage(text, enableBanner);

    var txtArea = document.getElementById("smmEdText");
    if (txtArea) {
      txtArea.value = enableBanner ? text : "";
      txtArea.dispatchEvent(new Event("input", { bubbles: true }));
      txtArea.dispatchEvent(new Event("change", { bubbles: true }));
    }

    var saveBtn = document.getElementById("smmEdSaveBtn");
    var hideBtn = document.getElementById("smmEdHideBtn");
    if (enableBanner && saveBtn) {
      saveBtn.click();
    } else if (!enableBanner && hideBtn) {
      hideBtn.click();
    }

    var wrap = document.getElementById("smmTickerWrap") || document.querySelector(".smm-ticker-wrap");
    if (wrap) {
      if (enableBanner && text) {
        wrap.classList.add("active");
        wrap.style.removeProperty("display");
      } else {
        wrap.classList.remove("active");
        wrap.style.display = "none";
      }
    }
  }

  function runAutoTodaySync() {
    var srcInp = document.getElementById("smmEdJsonSrc");
    var raw = (srcInp && srcInp.value && srcInp.value.trim()) || "data/static.json";
    var url = raw.indexOf("docs/") === 0 ? raw.slice(5) : raw;
    url = url + (url.indexOf("?") === -1 ? "?t=" : "&t=") + Date.now();

    fetch(url, { cache: "no-store" })
      .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function(data){
        var lines = extractTodayLines(data);
        if (lines.length) applyTickerState(lines.join("  •  "), true);
      })
      .catch(function(){});
  }

  function updateBtnState(btn, enabled) {
    if (!btn) return;
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    btn.textContent = enabled ? "إيقاف نتائج اليوم التلقائية" : "تشغيل نتائج اليوم تلقائياً";
    btn.style.background = enabled ? "#16a34a" : "";
    btn.style.color = enabled ? "#ffffff" : "";
  }

  function injectAutoTodayButton() {
    var fetchBtn = document.getElementById("smmEdFetchJsonBtn");
    if (!fetchBtn || document.getElementById("smmEdAutoTodayBtn")) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "smmEdAutoTodayBtn";
    btn.className = fetchBtn.className || "smm-ed-btn";
    btn.style.whiteSpace = "nowrap";

    var enabled = localStorage.getItem(STORAGE_KEY) === "1";
    updateBtnState(btn, enabled);

    btn.addEventListener("click", function(e){
      e.preventDefault();
      var nextState = localStorage.getItem(STORAGE_KEY) !== "1";
      localStorage.setItem(STORAGE_KEY, nextState ? "1" : "0");
      updateBtnState(btn, nextState);
      if (nextState) {
        runAutoTodaySync();
      } else {
        applyTickerState("", false);
      }
    });

    fetchBtn.parentElement.appendChild(btn);
    if (enabled) runAutoTodaySync();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectAutoTodayButton);
  } else {
    injectAutoTodayButton();
  }
  setTimeout(injectAutoTodayButton, 500);
  setInterval(function(){
    if (localStorage.getItem(STORAGE_KEY) === "1") runAutoTodaySync();
  }, 180000);
})();


(function(){
  if (window.__SMM_FORCE_LOOP_V5) return;
  window.__SMM_FORCE_LOOP_V5 = true;
  setInterval(function(){
    var wrap = document.getElementById("smmTickerWrap") || document.querySelector(".smm-ticker-wrap");
    var track = wrap && (wrap.querySelector(".smm-ticker-track") || wrap.querySelector(".smm-ticker-gold") || wrap.firstElementChild);
    if (!wrap) return;
    wrap.style.setProperty("display", "flex", "important");
    wrap.style.setProperty("visibility", "visible", "important");
    wrap.style.setProperty("opacity", "1", "important");
    if (track) {
      if (!track.dataset.origHtml && track.innerHTML.trim()) {
        track.dataset.origHtml = track.innerHTML;
      }
      if (track.dataset.origHtml && track.innerHTML.indexOf("smm-loop-dup") === -1) {
        track.innerHTML = track.dataset.origHtml + " <span class=\"smm-loop-dup\" style=\"margin-inline-start:3rem\">" + track.dataset.origHtml + "</span>";
      }
      track.style.setProperty("display", "inline-flex", "important");
      track.style.setProperty("white-space", "nowrap", "important");
      var w = track.scrollWidth / 2;
      if (w > 20) {
        var cur = parseFloat(track.dataset.pos || "0") || 0;
        cur += 0.25;
        if (cur >= w) cur = 0;
        track.dataset.pos = String(cur);
        track.style.transform = "translateX(" + (-cur) + "px)";
      }
    }
  }, 50);
})();


(function(){
  var now = new Date();
  var todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
  function fmtMatch(m) {
    if (!m || typeof m !== "object") return "";
    var h = m.home_name || m.home || "";
    var a = m.away_name || m.away || "";
    if (!h || !a) return "";
    var hasScore = m.hg !== null && m.hg !== undefined && m.hg !== "" && m.ag !== null && m.ag !== undefined && m.ag !== "";
    var mid = hasScore ? (m.hg + " - " + m.ag) : (m.time || "اليوم");
    return String(h).trim() + " [" + String(mid).trim() + "] " + String(a).trim();
  }
  async function refreshToday() {
    try {
      var res = await fetch("data/static.json?_=" + Date.now(), { cache: "no-store" });
      var data = await res.json();
      var matches = (data && data.matches) || {};
      var resList = Array.isArray(matches.results) ? matches.results.filter(function(x){ return x && x.date === todayStr; }) : [];
      var todList = Array.isArray(matches.today) ? matches.today : [];
      var raw = (resList.length ? resList : todList).map(fmtMatch).filter(Boolean);
      var lines = Array.from(new Set(raw));
      if (!lines.length) return;
      var text = lines.join("  •  ");
      localStorage.setItem("smm_ticker_auto_today_v1", "1");
      localStorage.setItem("SMM_TICKER_ADS_OVERRIDE", JSON.stringify({ enabled: true, items: lines, text: text, updatedAt: Date.now() }));
      var wrap = document.getElementById("smmTickerWrap") || document.querySelector(".smm-ticker-wrap");
      var target = wrap && (wrap.querySelector(".smm-ticker-gold") || wrap.querySelector(".smm-ticker-track") || wrap.firstElementChild);
      if (wrap) wrap.classList.add("active");
      if (target) {
        delete target.dataset.origHtml;
        target.textContent = text;
        target.dataset.origHtml = target.innerHTML;
      }
    } catch (e) {}
  }
  refreshToday();
  setInterval(refreshToday, 60000);
})();


(function(){
  if (window.__SMM_CFG_PATCH_V1) return;
  window.__SMM_CFG_PATCH_V1 = true;
  var now = new Date();
  var todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
  function fmtMatch(m) {
    if (!m || typeof m !== "object") return "";
    var h = m.home_name || m.home || "";
    var a = m.away_name || m.away || "";
    if (!h || !a) return "";
    var hasScore = m.hg !== null && m.hg !== undefined && m.hg !== "" && m.ag !== null && m.ag !== undefined && m.ag !== "";
    var mid = hasScore ? (m.hg + " - " + m.ag) : (m.time || "اليوم");
    return String(h).trim() + " [" + String(mid).trim() + "] " + String(a).trim();
  }
  async function syncTicker() {
    try {
      var res = await fetch("data/static.json?_=" + Date.now(), { cache: "no-store" });
      var data = await res.json();
      var matches = (data && data.matches) || {};
      var resList = Array.isArray(matches.results) ? matches.results.filter(function(x){ return x && x.date === todayStr; }) : [];
      var todList = Array.isArray(matches.today) ? matches.today : [];
      var lines = Array.from(new Set((resList.length ? resList : todList).map(fmtMatch).filter(Boolean)));
      if (!lines.length) return;
      var text = lines.join("  •  ");
      var cfg = {
        enabled: true,
        position: "top",
        langDir: "auto",
        speedSeconds: 24,
        gapSeconds: 4.5,
        lightMode: "pulse",
        lightColor: "#ff0000",
        bgColor: "#0b1326",
        bgImage: "",
        bgFit: "cover",
        bgOpacity: 0.35,
        videoUrl: "",
        team1Logo: "logos/botola-pro-morocco.webp",
        team2Logo: "logos/ac-ifriquia-04.webp",
        items: lines,
        text: text,
        updatedAt: Date.now()
      };
      localStorage.setItem("smm_ticker_auto_today_v1", "1");
      localStorage.setItem("SMM_TICKER_ADS_OVERRIDE", JSON.stringify(cfg));
      var wrap = document.getElementById("smmTickerWrap") || document.querySelector(".smm-ticker-wrap");
      var target = wrap && (wrap.querySelector(".smm-ticker-gold") || wrap.querySelector(".smm-ticker-track") || wrap.firstElementChild);
      if (wrap) {
        wrap.classList.add("active");
        wrap.style.setProperty("display", "flex", "important");
        wrap.style.setProperty("visibility", "visible", "important");
        wrap.style.setProperty("opacity", "1", "important");
      }
      if (target) {
        delete target.dataset.origHtml;
        delete target.dataset.pos;
        target.textContent = text;
        target.dataset.origHtml = target.innerHTML;
      }
    } catch (e) {}
  }
  syncTicker();
  setInterval(syncTicker, 60000);
})();


(function(){
  if (window.__SMM_SLOW_TICKER_V1) return;
  window.__SMM_SLOW_TICKER_V1 = true;
  var pos = 0;
  var lastTs = 0;
  var pxPerSec = 18;
  function step(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min((ts - lastTs) / 1000, 0.1);
    lastTs = ts;
    var wrap = document.getElementById("smmTickerWrap") || document.querySelector(".smm-ticker-wrap");
    var track = wrap && (wrap.querySelector(".smm-ticker-track") || wrap.querySelector(".smm-ticker-gold") || wrap.firstElementChild);
    if (wrap && track) {
      track.style.setProperty("animation", "none", "important");
      track.style.setProperty("transition", "none", "important");
      var w = track.scrollWidth / 2;
      if (w > 20) {
        pos += pxPerSec * dt;
        if (pos >= w) pos = 0;
        track.style.setProperty("transform", "translate3d(" + (-pos) + "px, 0, 0)", "important");
      }
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();
