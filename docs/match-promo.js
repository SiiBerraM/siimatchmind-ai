(function () {
  if (window.__SMM_MATCH_PROMO_LOADED__) return;
  window.__SMM_MATCH_PROMO_LOADED__ = true;

  var OVERRIDE_KEY = "SMM_TICKER_ADS_OVERRIDE";
  var DEFAULT_CONFIG = {
    enabled: true,
    position: "top",
    speedSeconds: 22,
    lightMode: "glow",
    lightColor: "#facc15",
    bgColor: "#0b1326",
    bgImage: "",
    bgFit: "cover",
    bgOpacity: 0.35,
    videoUrl: "",
    items: [
      {
        badge: "⚡ القمة",
        text: "AC Ifriquia 04 (السيد كاريمي) ضد نادي الرعب (السيد ناصر) • الثلاثاء، 1 ديسمبر • 16:30 • الجولة 2 • لعبوا بلا تهراس 😉😎 • برعاية مقهى☕  ناصر 🫖",
        logo: "logos/nadi-al-raab.webp",
        actionLabel: "التحليل",
        actionTab: "analysis"
      }
    ]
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
    "  height:46px;padding:0 10px;width:100%;box-sizing:border-box;",
    "  background-color:var(--smm-bg);",
    "  background-image:linear-gradient(90deg,rgba(8,14,28,0.88),var(--smm-light-soft) 50%,rgba(8,14,28,0.88));",
    "  border-bottom:1px solid var(--smm-light-soft);",
    "  backdrop-filter:blur(10px);overflow:hidden;direction:rtl;",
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
    ".smm-ticker-badge{",
    "  position:relative;z-index:2;flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;",
    "  padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;",
    "  background:var(--smm-light);color:#0f172a;white-space:nowrap;",
    "  box-shadow:0 0 12px var(--smm-light-soft);",
    "}",
    ".smm-ticker-viewport{",
    "  position:relative;z-index:2;flex:1 1 auto;height:100%;overflow:hidden;",
    "  display:flex;align-items:center;",
    "  mask-image:linear-gradient(90deg,transparent 0%,#000 4%,#000 96%,transparent 100%);",
    "  -webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 4%,#000 96%,transparent 100%);",
    "}",
    ".smm-ticker-track{",
    "  display:inline-flex;align-items:center;gap:32px;white-space:nowrap;",
    "  will-change:transform;animation:smmTickerScroll 22s linear infinite;",
    "}",
    ".smm-ticker-wrap:hover .smm-ticker-track{animation-play-state:paused;}",
    ".smm-ticker-seg{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;}",
    ".smm-ticker-seg img{",
    "  width:24px;height:24px;border-radius:50%;object-fit:cover;",
    "  border:1px solid var(--smm-light);background:#0f172a;flex:0 0 auto;",
    "}",
    ".smm-ticker-gold{color:#ffffff;text-shadow:0 1px 8px rgba(0,0,0,0.65);font-weight:800;}",
    ".smm-ticker-btn{",
    "  position:relative;z-index:2;flex:0 0 auto;border:0;border-radius:999px;height:30px;padding:0 12px;",
    "  font-size:11px;font-weight:800;cursor:pointer;",
    "  background:rgba(15,23,42,0.72);color:#ffffff;",
    "  border:1px solid var(--smm-light);white-space:nowrap;",
    "}",
    ".smm-vid-backdrop{",
    "  position:fixed;inset:0;z-index:10001;display:none;",
    "  align-items:center;justify-content:center;padding:16px;",
    "  background:rgba(2,6,23,0.85);backdrop-filter:blur(6px);direction:rtl;",
    "}",
    ".smm-vid-backdrop.open{display:flex;}",
    ".smm-vid-modal{",
    "  width:100%;max-width:480px;border-radius:20px;padding:16px;",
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
    "  width:100%;max-width:480px;max-height:90vh;overflow-y:auto;",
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
    "@keyframes smmTickerScroll{0%{transform:translateX(0);}100%{transform:translateX(-50%);}}",
    "@keyframes smmBeamSweep{0%{transform:translateX(-140%);}100%{transform:translateX(360%);}}",
    "@keyframes smmLightPulse{0%,100%{box-shadow:0 0 8px var(--smm-light-soft);}50%{box-shadow:0 0 22px var(--smm-light);}}",
    "@media (prefers-reduced-motion:reduce){",
    "  .smm-ticker-track,.smm-ticker-wrap.light-sweep::after,.smm-ticker-wrap.light-pulse{animation:none !important;}",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  var wrap = document.createElement("div");
  wrap.className = "smm-ticker-wrap pos-top light-glow";
  wrap.id = "smmMatchPromoTicker";
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-label", "شاشة الإعلانات الرسمية للتطبيق");
  document.body.insertBefore(wrap, document.body.firstChild);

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

  function renderConfig(cfg) {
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
    var first = validItems[0];
    var speed = (typeof currentConfig.speedSeconds === "number" && currentConfig.speedSeconds >= 8 && currentConfig.speedSeconds <= 90)
      ? currentConfig.speedSeconds
      : 22;
    var vidSrc = safeMediaSrc(currentConfig.videoUrl);

    var segments = validItems.map(function (it) {
      var logoUrl = safeMediaSrc(it.logo);
      var imgHtml = logoUrl
        ? '<img src="' + escHtml(logoUrl) + '" alt="" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'icons/logo.jpg\';}else{this.style.display=\'none\';}">'
        : "";
      return '<span class="smm-ticker-seg">' +
        imgHtml +
        '<span class="smm-ticker-gold">' + escHtml(String(it.text || "").trim()) + "</span>" +
        "</span>";
    }).join('<span class="smm-ticker-gold">•</span>');

    var btnLabel = escHtml(first.actionLabel || "التحليل");
    var targetTab = escHtml(first.actionTab || "analysis");
    var vidBtnHtml = vidSrc
      ? '<button type="button" class="smm-ticker-btn" id="smmTickerVideoBtn">▶ فيديو</button>'
      : "";

    wrap.innerHTML = [
      '<span class="smm-ticker-badge">' + escHtml(first.badge || "⚡ إعلان") + "</span>",
      '<div class="smm-ticker-viewport">',
      '<div class="smm-ticker-track" style="animation-duration:' + speed + 's;">',
      segments,
      segments,
      "</div>",
      "</div>",
      vidBtnHtml,
      '<button type="button" class="smm-ticker-btn" id="smmTickerOpenBtn" data-tab="' + targetTab + '">' + btnLabel + "</button>"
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

    var openBtn = document.getElementById("smmTickerOpenBtn");
    if (openBtn) {
      openBtn.addEventListener("click", function () {
        var tabName = openBtn.getAttribute("data-tab") || "analysis";
        if (typeof window.openTab === "function") {
          window.openTab(tabName);
        } else {
          var tab = document.querySelector('[data-tab="' + tabName + '"], #tab-' + tabName);
          if (tab) tab.click();
        }
      });
    }
  }

  var editorBackdrop = document.createElement("div");
  editorBackdrop.className = "smm-ed-backdrop";
  editorBackdrop.id = "smmTickerEditorModal";
  editorBackdrop.innerHTML = [
    '<div class="smm-ed-modal" role="dialog" aria-modal="true" aria-label="تحكم الإضاءة والخلفية والفيديو والإعلانات">',
    '<h3 class="smm-ed-title">تحكم الإضاءة والخلفية والفيديو والإعلانات</h3>',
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
    '<label class="smm-ed-label" for="smmEdLightMode">نوعية الضوء</label>',
    '<select id="smmEdLightMode" class="smm-ed-select">',
    '<option value="glow">توهج ناعم (Glow)</option>',
    '<option value="neon">نيون مضيء (Neon)</option>',
    '<option value="sweep">شعاع متحرك (Sweep)</option>',
    '<option value="pulse">نبض ضوئي (Pulse)</option>',
    '<option value="off">إطفاء الضوء</option>',
    "</select>",
    "</div>",
    "</div>",
    '<div class="smm-ed-row2">',
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdLightColor">لون الضوء</label>',
    '<input type="color" id="smmEdLightColor" class="smm-ed-color" value="#facc15">',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdBgColor">لون الخلفية</label>',
    '<input type="color" id="smmEdBgColor" class="smm-ed-color" value="#0b1326">',
    "</div>",
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdBadge">الشارة القصيرة</label>',
    '<input type="text" id="smmEdBadge" class="smm-ed-input" maxlength="32" placeholder="مثال: ⚡ القمة">',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdBgImage">صورة الخلفية أو مسارها</label>',
    '<input type="text" id="smmEdBgImage" class="smm-ed-input" placeholder="مسار صورة أو ارفع صورة من جهازك">',
    '<input type="file" id="smmEdFileInput" accept="image/*" style="display:none;">',
    '<button type="button" class="smm-ed-upload-btn" id="smmEdUploadBtn">تنزيل / اختيار صورة من الجهاز</button>',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdVideoUrl">فيديو الإعلان (رابط MP4/WebM أو ملف قصير)</label>',
    '<input type="text" id="smmEdVideoUrl" class="smm-ed-input" placeholder="رابط فيديو أو اختر مقطعاً من جهازك">',
    '<input type="file" id="smmEdVideoInput" accept="video/mp4,video/webm,video/*" style="display:none;">',
    '<button type="button" class="smm-ed-upload-btn" id="smmEdVideoUploadBtn">اختيار مقطع فيديو من الجهاز</button>',
    "</div>",
    '<div class="smm-ed-field">',
    '<label class="smm-ed-label" for="smmEdText">نص الإعلان (اتركه فارغاً لإخفاء الشريط)</label>',
    '<textarea id="smmEdText" class="smm-ed-textarea" placeholder="اكتب إعلانك هنا... أو اتركه فارغاً لإخفائه"></textarea>',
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
    var modeVal = normalizeLightMode((document.getElementById("smmEdLightMode").value || "glow").trim());
    var lightCol = safeHexColor(document.getElementById("smmEdLightColor").value, "#facc15");
    var bgCol = safeHexColor(document.getElementById("smmEdBgColor").value, "#0b1326");
    var bgImg = safeMediaSrc(document.getElementById("smmEdBgImage").value);
    var vidUrl = safeMediaSrc(document.getElementById("smmEdVideoUrl").value);
    var badgeVal = (document.getElementById("smmEdBadge").value || "").trim() || "⚡ إعلان";
    var textVal = forceHidden ? "" : (document.getElementById("smmEdText").value || "").trim();
    var hasText = textVal.length > 0;

    return {
      enabled: !forceHidden && hasText,
      position: posVal,
      speedSeconds: currentConfig.speedSeconds || 22,
      lightMode: modeVal,
      lightColor: lightCol,
      bgColor: bgCol,
      bgImage: bgImg,
      bgFit: currentConfig.bgFit || "cover",
      bgOpacity: typeof currentConfig.bgOpacity === "number" ? currentConfig.bgOpacity : 0.35,
      videoUrl: vidUrl,
      items: hasText ? [
        {
          badge: badgeVal,
          text: textVal,
          logo: first.logo || "logos/nadi-al-raab.webp",
          actionLabel: first.actionLabel || "التحليل",
          actionTab: first.actionTab || "analysis"
        }
      ] : []
    };
  }

  window.SMM_OPEN_TICKER_EDITOR = function () {
    var first = (Array.isArray(currentConfig.items) && currentConfig.items[0]) ? currentConfig.items[0] : {};
    document.getElementById("smmEdPos").value = normalizePos(currentConfig.position || "top");
    document.getElementById("smmEdLightMode").value = normalizeLightMode(currentConfig.lightMode || "glow");
    document.getElementById("smmEdLightColor").value = safeHexColor(currentConfig.lightColor, "#facc15");
    document.getElementById("smmEdBgColor").value = safeHexColor(currentConfig.bgColor, "#0b1326");
    document.getElementById("smmEdBgImage").value = currentConfig.bgImage || "";
    document.getElementById("smmEdVideoUrl").value = currentConfig.videoUrl || "";
    document.getElementById("smmEdBadge").value = first.badge || "⚡ القمة";
    document.getElementById("smmEdText").value = currentConfig.enabled === false ? "" : (first.text || "");
    editorBackdrop.classList.add("open");
  };

  document.getElementById("smmEdCloseBtn").addEventListener("click", function () {
    editorBackdrop.classList.remove("open");
  });

  document.getElementById("smmEdSaveBtn").addEventListener("click", function () {
    var nextCfg = buildConfigFromInputs(false);
    renderConfig(nextCfg);
    try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(nextCfg)); } catch (e) {}
    editorBackdrop.classList.remove("open");
  });

  document.getElementById("smmEdHideBtn").addEventListener("click", function () {
    var nextCfg = buildConfigFromInputs(true);
    renderConfig(nextCfg);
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
