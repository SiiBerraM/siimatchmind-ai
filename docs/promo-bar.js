/* SiiMatchMind — شريط الإعلانات + لوحة تحكم المالك. خفيف: بلا مؤقتات دورية. */
(function () {
  "use strict";
  if (window.__SMM_PROMO2) return;
  window.__SMM_PROMO2 = true;

  var KEY = "SMM_PROMO_V2", PUB = "SMM_PROMO_PUB", OWN = "SMM_BERRA_ONLY_DEVICE_V1", CODE = "BERRA-2026";
  var PX = [10, 16, 22, 28, 36, 46, 58, 72, 90, 110];
  var LOGOS = [["", "— اختر شعاراً جاهزاً —"], ["icons/logo.jpg", "SiiMatchMind"], ["logos/ac-ifriquia-04.webp", "AC Ifriquia 04"], ["logos/nadi-al-raab.webp", "نادي الرعب"], ["icons/morocco.webp", "المغرب"], ["icons/sponsor-ma-a10.jpg", "الراعي"]];
  var DEF = { enabled: true, position: "top", langDir: "auto", speedLevel: 4, lightMode: "glow", lightColor: "#facc15",
    bgColor: "#0b1326", bgImage: "", bgOpacity: 0.35, textColor: "#fff3c4", fontSize: 15, badge: "", link: "",
    team1Logo: "icons/logo.jpg", team2Logo: "logos/nadi-al-raab.webp", videoUrl: "", minutes: 0, expireAt: 0, autoToday: false, items: [] };

  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function jset(k, v) { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function clamp(n, a, b) { n = Number(n); if (isNaN(n)) n = a; return Math.min(b, Math.max(a, n)); }
  function hex(v, f) { v = String(v || "").trim(); return /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : f; }
  function src(v) {
    v = String(v || "").trim();
    if (!v) return "";
    if (/^data:(image\/(png|jpe?g|webp|gif)|video\/(mp4|webm|ogg));base64,[A-Za-z0-9+\/=]+$/i.test(v)) return v;
    if (/^(javascript|vbscript|data|file):/i.test(v)) return "";
    return v;
  }
  function link(v) { v = String(v || "").trim(); return /^(https?:\/\/|\/|#)/i.test(v) ? v : ""; }
  function g(id) { return document.getElementById(id); }

  function norm(c) {
    var o = {}, k; c = c || {};
    for (k in DEF) o[k] = c[k] !== undefined ? c[k] : DEF[k];
    o.enabled = o.enabled !== false;
    o.position = ["top", "after-header", "bottom"].indexOf(o.position) >= 0 ? o.position : "top";
    o.langDir = ["auto", "rtl", "ltr"].indexOf(o.langDir) >= 0 ? o.langDir : "auto";
    o.lightMode = ["glow", "neon", "sweep", "pulse", "off"].indexOf(o.lightMode) >= 0 ? o.lightMode : "glow";
    o.lightColor = hex(o.lightColor, DEF.lightColor);
    o.textColor = hex(o.textColor, DEF.textColor);
    o.bgColor = hex(o.bgColor, DEF.bgColor);
    var lv = Number(c.speedLevel);
    if (!lv && c.speedSeconds) {
      var p = 784 / Number(c.speedSeconds), b = 1, d = 1e9;
      PX.forEach(function (x, i) { if (Math.abs(x - p) < d) { d = Math.abs(x - p); b = i + 1; } });
      lv = b;
    }
    o.speedLevel = Math.round(clamp(lv || DEF.speedLevel, 1, 10));
    o.fontSize = clamp(o.fontSize, 11, 28);
    o.bgOpacity = c.bgOpacity === undefined ? DEF.bgOpacity : clamp(c.bgOpacity, 0, 1);
    o.minutes = Math.max(0, Number(o.minutes) || 0);
    o.expireAt = Number(o.expireAt) || 0;
    o.autoToday = !!o.autoToday;
    o.items = (Array.isArray(o.items) ? o.items : []).map(function (i) {
      return typeof i === "string" ? { text: i, badge: "" } : { text: String((i && i.text) || ""), badge: String((i && i.badge) || "") };
    }).filter(function (i) { return i.text.trim(); });
    return o;
  }

  var CSS = [
    "#smmPromo{position:relative;display:flex;align-items:center;gap:8px;margin:8px 10px;padding:0 8px;border-radius:14px;border:1px solid var(--lc);background:var(--bg);color:var(--tc);overflow:hidden;direction:ltr;min-height:48px}",
    "#smmPromo .pbg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:var(--bo);pointer-events:none}",
    "#smmPromo .pv{position:relative;flex:1;min-width:0;overflow:hidden;white-space:nowrap;padding:10px 0}",
    "#smmPromo .pt{display:inline-flex;align-items:center;white-space:nowrap;will-change:transform;animation:smmPm var(--d,20s) linear infinite}",
    "#smmPromo.pr .pt{animation-direction:reverse}",
    "#smmPromo.pz .pt{animation-play-state:paused}",
    "#smmPromo .pi{padding:0 14px;font-weight:700;font-size:var(--fs);unicode-bidi:plaintext}",
    "#smmPromo .pb{background:var(--lc);color:#111;border-radius:99px;padding:2px 10px;font-size:12px;font-weight:800;margin:0 6px}",
    "#smmPromo .ps{font-style:normal;color:var(--lc)}",
    "#smmPromo img.pl{position:relative;width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid var(--lc);flex:none}",
    "#smmPromo .pvb{position:relative;flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--lc);background:#000;color:var(--lc)}",
    "#smmPromo.pl-glow{box-shadow:0 0 14px var(--lc)}",
    "#smmPromo.pl-neon{box-shadow:0 0 6px var(--lc),0 0 20px var(--lc),inset 0 0 8px var(--lc)}",
    "#smmPromo.pl-neon .pi{text-shadow:0 0 8px var(--lc)}",
    "#smmPromo.pl-pulse{animation:smmPp 2.2s ease-in-out infinite}",
    "#smmPromo.pl-sweep:after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent);animation:smmPs 3.4s linear infinite;pointer-events:none}",
    "@keyframes smmPm{from{transform:translateX(0)}to{transform:translateX(-50%)}}",
    "@keyframes smmPp{0%,100%{box-shadow:0 0 4px var(--lc)}50%{box-shadow:0 0 22px var(--lc)}}",
    "@keyframes smmPs{from{left:-45%}to{left:110%}}",
    "#smmOwnerTickerFab{position:fixed;right:12px;bottom:92px;z-index:9000;width:46px;height:46px;border-radius:50%;border:2px solid #f3d27a;background:linear-gradient(135deg,#facc15,#f59e0b);color:#111;font-size:22px;box-shadow:0 4px 14px rgba(0,0,0,.5)}",
    ".ppm{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:12px}",
    ".ppb2{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#101a30;border:1px solid #b8862b;border-radius:18px;padding:14px;color:#e8eefc;direction:rtl;font-family:inherit}",
    ".ppb2 h3{margin:0 0 10px;color:#facc15;font-size:17px}",
    ".ppg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}",
    ".ppf{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;min-width:0}",
    ".ppg .ppf{margin-bottom:0}",
    ".ppf label,.ppck{font-size:12.5px;color:#f3d27a}",
    ".ppb2 input[type=text],.ppb2 input[type=number],.ppb2 select,.ppb2 textarea{width:100%;box-sizing:border-box;background:#0b2a52;color:#fff;border:1px solid #1e3a66;border-radius:12px;padding:10px;font-size:14px;font-family:inherit}",
    ".ppb2 input[type=color]{width:100%;height:42px;background:#0b1326;border:1px solid #1e3a66;border-radius:12px;padding:3px}",
    ".ppb2 input[type=range]{width:100%}",
    ".ppck{display:flex;align-items:center;gap:8px;margin:6px 0 10px}",
    ".ppbtn,.ppfile{display:block;text-align:center;box-sizing:border-box;width:100%;padding:11px;border-radius:12px;border:1px dashed #b8862b;background:#16223d;color:#facc15;font-weight:700;font-size:13.5px;font-family:inherit;cursor:pointer}",
    ".ppbtn.main{border:0;background:linear-gradient(135deg,#facc15,#f59e0b);color:#111}",
    ".ppbtn.solid{border:1px solid #334766;color:#e8eefc}",
    ".ppnote{font-size:12px;color:#9fb0d0;margin:2px 0 8px}"
  ].join("\n");
  function addCss() { if (g("smmPromoCss")) return; var s = document.createElement("style"); s.id = "smmPromoCss"; s.textContent = CSS; document.head.appendChild(s); }

  var bar = null, tmr = 0, rsz = 0, cur = null;

  function anchor(el, pos) {
    var h = document.querySelector("header.top") || document.querySelector("header"), v = g("view");
    if (pos === "after-header" && h && h.parentNode) h.parentNode.insertBefore(el, h.nextSibling);
    else if (pos === "bottom" && v && v.parentNode) v.parentNode.insertBefore(el, v.nextSibling);
    else if (h && h.parentNode) h.parentNode.insertBefore(el, h);
    else document.body.insertBefore(el, document.body.firstChild);
  }
  function remove() { clearTimeout(tmr); if (bar && bar.parentNode) bar.parentNode.removeChild(bar); bar = null; }

  function playVideo(v) {
    var m = document.createElement("div");
    m.className = "ppm"; m.style.zIndex = "10001";
    m.innerHTML = '<div class="ppb2"><video controls autoplay playsinline style="width:100%;border-radius:10px"></video><button type="button" class="ppbtn solid" style="margin-top:8px">إغلاق</button></div>';
    m.querySelector("video").src = v;
    m.querySelector("button").onclick = function () { m.remove(); };
    document.body.appendChild(m);
  }

  function render(c) {
    remove(); cur = c;
    try {
      if (!c.enabled || !c.items.length) return;
      var left = c.expireAt ? c.expireAt - Date.now() : 0;
      if (c.expireAt && left <= 0) return;
      addCss();
      var all = c.items.map(function (i) { return i.text; }).join(" ");
      var rtl = c.langDir === "rtl" || (c.langDir === "auto" && /[\u0600-\u06FF]/.test(all));
      var b = document.createElement("div");
      b.id = "smmPromo";
      b.className = "pl-" + c.lightMode + (rtl ? " pr" : "");
      b.setAttribute("style", "--lc:" + c.lightColor + ";--bg:" + c.bgColor + ";--tc:" + c.textColor + ";--bo:" + c.bgOpacity + ";--fs:" + c.fontSize + "px");
      var l1 = src(c.team1Logo), l2 = src(c.team2Logo), bg = src(c.bgImage), vid = src(c.videoUrl);
      var half = c.items.map(function (i) {
        var bd = i.badge || c.badge;
        return (bd ? '<b class="pb">' + esc(bd) + "</b>" : "") + '<span class="pi">' + esc(i.text) + '</span><i class="ps">✦</i>';
      }).join("");
      b.innerHTML = (bg ? '<div class="pbg"></div>' : "") +
        (l2 ? '<img class="pl" alt="" src="' + esc(l2) + '" onerror="this.remove()">' : "") +
        '<div class="pv"><div class="pt"></div></div>' +
        (vid ? '<button type="button" class="pvb" aria-label="فيديو">▶</button>' : "") +
        (l1 ? '<img class="pl" alt="" src="' + esc(l1) + '" onerror="this.remove()">' : "");
      if (bg) b.querySelector(".pbg").style.backgroundImage = 'url("' + bg.replace(/"/g, "%22") + '")';
      anchor(b, c.position); bar = b;
      var pt = b.querySelector(".pt"), pv = b.querySelector(".pv");
      pt.innerHTML = half;
      var w = pt.scrollWidth || 300, vw = pv.clientWidth || 320, reps = Math.max(1, Math.ceil(vw / w));
      var one = new Array(reps + 1).join(half);
      pt.innerHTML = one + one;
      pt.style.setProperty("--d", Math.max(4, (w * reps) / PX[c.speedLevel - 1]).toFixed(1) + "s");
      b.addEventListener("pointerdown", function () { b.classList.add("pz"); });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { b.addEventListener(ev, function () { b.classList.remove("pz"); }); });
      b.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest(".pvb")) { playVideo(vid); return; }
        var lk = link(c.link); if (lk) window.open(lk, "_blank", "noopener");
      });
      if (left > 0 && left < 2147483000) tmr = setTimeout(remove, left);
    } catch (e) { remove(); }
  }
  window.addEventListener("resize", function () { clearTimeout(rsz); rsz = setTimeout(function () { if (cur && bar) render(cur); }, 300); });

  /* نتائج اليوم: تُجلب مرة واحدة عند الطلب فقط، بلا تكرار */
  function fmt(m) {
    if (!m || typeof m !== "object") return "";
    var h = m.home_name || m.home || "", a = m.away_name || m.away || "";
    if (!h || !a) return "";
    var hs = m.hg !== null && m.hg !== undefined && m.hg !== "" && m.ag !== null && m.ag !== undefined && m.ag !== "";
    var mid = hs ? m.hg + " - " + m.ag : (m.time || "اليوم");
    return String(h).trim() + " [" + String(mid).trim() + "] " + String(a).trim();
  }
  function todayLines(cb) {
    fetch("data/static.json").then(function (r) { return r.json(); }).then(function (d) {
      var n = new Date(), t = n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
      var m = (d && d.matches) || {};
      var res = Array.isArray(m.results) ? m.results.filter(function (x) { return x && x.date === t; }) : [];
      var td = Array.isArray(m.today) ? m.today : [];
      var seen = {}, out = [];
      (res.length ? res : td).forEach(function (x) { var s = fmt(x); if (s && !seen[s]) { seen[s] = 1; out.push(s); } });
      cb(out.slice(0, 25));
    }).catch(function () { cb([]); });
  }
  function idle(f) { (window.requestIdleCallback || function (h) { setTimeout(h, 2500); })(f); }
  function show(c) {
    render(c);
    if (c.autoToday) idle(function () {
      todayLines(function (lines) {
        if (!lines.length || g("smmPromoPanel")) return;
        var c2 = JSON.parse(JSON.stringify(c));
        c2.items = c.items.concat(lines.map(function (s) { return { text: s, badge: "" }; }));
        render(c2);
      });
    });
  }

  /* ---------- لوحة التحكم (تُبنى عند الفتح فقط) ---------- */
  function fld(id, label, inner) { return '<div class="ppf"><label for="' + id + '">' + label + "</label>" + inner + "</div>"; }
  function sel(id, opts) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("") + "</select>"; }
  function fileBtn(id, accept) { return '<label class="ppfile">اختيار من الجهاز<input type="file" hidden accept="' + accept + '" id="' + id + '"></label>'; }
  function logoField(n, label) {
    return fld("pp_t" + n, label, '<input type="text" id="pp_t' + n + '" placeholder="icons/logo.jpg">' + sel("pp_t" + n + "p", LOGOS) + fileBtn("pp_t" + n + "f", "image/*"));
  }

  function read(forSave) {
    var mins = Math.max(0, parseInt(g("pp_dur").value, 10) || 0);
    return {
      enabled: g("pp_en").checked, position: g("pp_pos").value, langDir: g("pp_dir").value,
      speedLevel: Number(g("pp_sp").value), lightMode: g("pp_lm").value, lightColor: g("pp_lc").value,
      textColor: g("pp_tc").value, bgColor: g("pp_bgc").value, bgOpacity: Number(g("pp_bo").value) / 100,
      fontSize: Number(g("pp_fs").value), badge: g("pp_badge").value.trim(), link: g("pp_link").value.trim(),
      team1Logo: g("pp_t1").value.trim(), team2Logo: g("pp_t2").value.trim(), bgImage: g("pp_bgi").value.trim(),
      videoUrl: g("pp_vid").value.trim(), autoToday: g("pp_auto").checked, minutes: mins,
      expireAt: forSave && mins > 0 ? Date.now() + mins * 60000 : 0,
      items: g("pp_text").value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean)
    };
  }
  function fill(c) {
    g("pp_en").checked = c.enabled; g("pp_pos").value = c.position; g("pp_dir").value = c.langDir;
    g("pp_sp").value = c.speedLevel; g("pp_spv").textContent = c.speedLevel;
    g("pp_lm").value = c.lightMode; g("pp_lc").value = c.lightColor; g("pp_tc").value = c.textColor; g("pp_bgc").value = c.bgColor;
    g("pp_bo").value = Math.round(c.bgOpacity * 100); g("pp_fs").value = c.fontSize;
    g("pp_badge").value = c.badge; g("pp_link").value = c.link;
    g("pp_t1").value = c.team1Logo; g("pp_t2").value = c.team2Logo; g("pp_bgi").value = c.bgImage; g("pp_vid").value = c.videoUrl;
    g("pp_auto").checked = c.autoToday; g("pp_dur").value = c.minutes || 0;
    g("pp_text").value = c.items.map(function (i) { return i.text; }).join("\n");
    var left = c.expireAt - Date.now();
    g("pp_left").textContent = left > 0 ? "ينتهي بعد " + Math.ceil(left / 60000) + " دقيقة تقريباً" : (c.minutes ? "انتهت المدة" : "الإعلان دائم");
  }
  function saved() { return norm(jget(KEY) || jget(PUB) || {}); }

  function openPanel() {
    try {
      if (g("smmPromoPanel")) return;
      addCss();
      var m = document.createElement("div");
      m.className = "ppm"; m.id = "smmPromoPanel";
      m.innerHTML = '<div class="ppb2" role="dialog" aria-modal="true">' +
        "<h3>تحكم الشريط الإعلاني</h3>" +
        '<label class="ppck"><input type="checkbox" id="pp_en"> تفعيل الشريط</label>' +
        fld("pp_text", "نصوص الإعلان (كل سطر رسالة. اتركه فارغاً لإخفاء الشريط)", '<textarea id="pp_text" rows="4"></textarea>') +
        '<div class="ppg">' + fld("pp_badge", "شارة (اختياري)", '<input type="text" id="pp_badge" placeholder="القمة">') + fld("pp_link", "رابط عند الضغط (اختياري)", '<input type="text" id="pp_link" placeholder="https://">') + "</div>" +
        '<div class="ppg">' + fld("pp_pos", "مكان الشريط", sel("pp_pos", [["top", "أعلى الصفحة"], ["after-header", "أسفل الرأس"], ["bottom", "أسفل المحتوى"]])) +
        fld("pp_dir", "اتجاه الحركة", sel("pp_dir", [["auto", "تلقائي حسب اللغة"], ["rtl", "عربي (من اليسار إلى اليمين)"], ["ltr", "لغة أخرى (من اليمين إلى اليسار)"]])) + "</div>" +
        '<div class="ppg">' + fld("pp_sp", 'سرعة النص (<span id="pp_spv"></span> من 10)', '<input type="range" id="pp_sp" min="1" max="10" step="1">') +
        fld("pp_dur", "مدة العرض بالدقائق (0 = دائم)", '<input type="number" id="pp_dur" min="0" max="525600" inputmode="numeric">') + "</div>" +
        '<div class="ppnote" id="pp_left"></div>' +
        '<div class="ppg">' + fld("pp_fs", "حجم الخط", '<input type="range" id="pp_fs" min="11" max="28" step="1">') + fld("pp_bo", "شفافية الخلفية", '<input type="range" id="pp_bo" min="0" max="100" step="5">') + "</div>" +
        '<div class="ppg">' + fld("pp_lm", "نوعية الضوء", sel("pp_lm", [["glow", "توهج ناعم (Glow)"], ["neon", "نيون مضيء (Neon)"], ["sweep", "شعاع متحرك (Sweep)"], ["pulse", "نبض ضوئي (Pulse)"], ["off", "إطفاء الضوء"]])) +
        fld("pp_lc", "لون الضوء", '<input type="color" id="pp_lc">') + fld("pp_tc", "لون النص", '<input type="color" id="pp_tc">') + fld("pp_bgc", "لون الخلفية", '<input type="color" id="pp_bgc">') + "</div>" +
        '<div class="ppg">' + logoField(1, "شعار الطرف الأيمن") + logoField(2, "شعار الطرف الأيسر") + "</div>" +
        fld("pp_bgi", "صورة الخلفية", '<input type="text" id="pp_bgi" placeholder="مسار أو صورة مرفوعة">' + fileBtn("pp_bgf", "image/*")) +
        fld("pp_vid", "فيديو الإعلان (اختياري)", '<input type="text" id="pp_vid" placeholder="رابط فيديو أو ملف قصير">' + fileBtn("pp_vidf", "video/*")) +
        '<label class="ppck"><input type="checkbox" id="pp_auto"> إضافة نتائج اليوم تلقائياً عند فتح التطبيق</label>' +
        '<button type="button" class="ppbtn" id="pp_fetch" style="margin-bottom:12px">سحب نتائج اليوم الآن إلى النص</button>' +
        '<div class="ppg"><button type="button" class="ppbtn main" id="pp_save">حفظ وعرض</button><button type="button" class="ppbtn solid" id="pp_hide">إخفاء الشريط</button>' +
        '<button type="button" class="ppbtn solid" id="pp_copy">نسخ JSON</button><button type="button" class="ppbtn solid" id="pp_reset">عودة للمنشور</button></div>' +
        '<button type="button" class="ppbtn solid" id="pp_close" style="margin-top:10px">إغلاق</button></div>';
      document.body.appendChild(m);
      fill(saved());

      var pvT = 0;
      function preview() { clearTimeout(pvT); pvT = setTimeout(function () { render(norm(read(false))); }, 180); }
      m.addEventListener("input", function (e) { if (e.target.id === "pp_sp") g("pp_spv").textContent = e.target.value; preview(); });
      m.addEventListener("change", preview);
      [1, 2].forEach(function (n) { g("pp_t" + n + "p").addEventListener("change", function () { if (this.value) { g("pp_t" + n).value = this.value; preview(); } }); });
      function pick(fid, tid, max) {
        g(fid).addEventListener("change", function () {
          var f = this.files && this.files[0], inp = this; if (!f) return;
          if (f.size > max) { alert("الملف كبير (الحد " + Math.round(max / 1024) + " كيلوبايت). ارفعه في مجلد المشروع واكتب مساره."); inp.value = ""; return; }
          var r = new FileReader();
          r.onload = function () { g(tid).value = r.result; preview(); };
          r.readAsDataURL(f);
        });
      }
      pick("pp_t1f", "pp_t1", 500000); pick("pp_t2f", "pp_t2", 500000); pick("pp_bgf", "pp_bgi", 600000); pick("pp_vidf", "pp_vid", 1500000);

      function closePanel() { m.remove(); show(saved()); }
      g("pp_close").onclick = closePanel;
      g("pp_save").onclick = function () {
        var c = norm(read(true));
        if (!jset(KEY, c)) { alert("مساحة التخزين ممتلئة. استخدم صوراً أصغر."); return; }
        m.remove(); show(c);
      };
      g("pp_hide").onclick = function () { var c = norm(read(true)); c.enabled = false; jset(KEY, c); m.remove(); render(c); };
      g("pp_reset").onclick = function () { try { localStorage.removeItem(KEY); } catch (e) {} fill(saved()); render(saved()); };
      g("pp_copy").onclick = function () {
        var txt = JSON.stringify(norm(read(true)), null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { alert("تم النسخ"); }, function () { prompt("انسخ:", txt); });
        else prompt("انسخ:", txt);
      };
      g("pp_fetch").onclick = function () {
        var b = this; b.textContent = "جارٍ السحب…";
        todayLines(function (lines) {
          b.textContent = "سحب نتائج اليوم الآن إلى النص";
          if (!lines.length) { alert("لا توجد مباريات اليوم في الملف."); return; }
          g("pp_text").value = lines.join("\n"); preview();
        });
      };
    } catch (e) {
      var old = g("smmPromoPanel"); if (old) old.remove();
      alert("تعذّر فتح اللوحة: " + e.message);
    }
  }
  window.SMM_OPEN_TICKER_EDITOR = openPanel;

  /* ---------- وضع المالك ---------- */
  function owner() {
    try {
      if (/berra-2026/i.test((location.hash || "") + (location.search || ""))) localStorage.setItem(OWN, CODE);
      return localStorage.getItem(OWN) === CODE;
    } catch (e) { return false; }
  }
  window.SMM_UNLOCK_BERRA_OWNER = function (code) {
    if (String(code || "").trim() !== CODE) return false;
    try { localStorage.setItem(OWN, CODE); } catch (e) {}
    makeFab(); return true;
  };
  window.SMM_LOCK_BERRA_OWNER = function () {
    try { localStorage.removeItem(OWN); } catch (e) {}
    var f = g("smmOwnerTickerFab"); if (f) f.remove();
  };
  function makeFab() {
    if (g("smmOwnerTickerFab")) return;
    addCss();
    var f = document.createElement("button");
    f.id = "smmOwnerTickerFab"; f.type = "button"; f.setAttribute("aria-label", "تحكم الشريط"); f.textContent = "🎛️";
    f.onclick = openPanel;
    document.body.appendChild(f);
  }

  function boot() {
    try {
      var c = norm(jget(KEY) || jget(PUB) || {});
      show(c);
      if (owner()) makeFab();
      fetch("data/ticker-ads.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j) return;
        var s = JSON.stringify(j);
        if (localStorage.getItem(PUB) === s) return;
        jset(PUB, s);
        if (!jget(KEY) && !g("smmPromoPanel")) show(norm(j));
      }).catch(function () {});
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
