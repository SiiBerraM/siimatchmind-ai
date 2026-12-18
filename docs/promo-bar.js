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
        '<button type="button" class="ppbtn" id="pp_league" style="margin-top:10px">إدارة الدوري والنتائج</button>' +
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
      g("pp_league").onclick = openLeague;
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
  
  /* SMM_LEAGUE_ADMIN_V1 — إدارة الدوري والنتائج: تحفظ في GitHub ثم تُشغّل بناء الموقع */
  var GH = { repo: "SiiBerraM/siimatchmind-ai", branch: "main", wf: "update.yml" }, LG = null;
  function ghTok() { try { return localStorage.getItem("SMM_GH_TOKEN") || ""; } catch (e) { return ""; } }
  function b64dec(s) { var b = atob(String(s).replace(/\s/g, "")), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new TextDecoder().decode(a); }
  function b64enc(s) { var a = new TextEncoder().encode(s), b = ""; for (var i = 0; i < a.length; i += 8192) b += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(b); }
  function gh(path, opt) {
    opt = opt || {};
    opt.headers = Object.assign({ Accept: "application/vnd.github+json", Authorization: "Bearer " + ghTok(), "X-GitHub-Api-Version": "2022-11-28" }, opt.headers || {});
    return fetch("https://api.github.com/repos/" + GH.repo + path, opt);
  }
  function lgMsg(t, bad) { var e = g("lg_msg"); if (e) { e.textContent = t; e.style.color = bad ? "#ffb4b4" : "#9fe3b0"; } }
  function lgNm(s) { return String(s || "").replace(/[\s\-_.]+/g, "").toLowerCase(); }
  function lgSg(s) { return String(s || "").trim().toLowerCase().replace(/[^\w\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, ""); }
  function lgTail(id) { return String(id).split(":").slice(1).join(":"); }
  function lgClone(o) { return JSON.parse(JSON.stringify(o)); }
  function lgTeams(d) {
    var m = {};
    (d.extra_teams || []).forEach(function (t) { m[t[0]] = [t[0], t[1], t[2] || null]; });
    (d.rows || []).forEach(function (r) { (r._teams || []).forEach(function (t) { if (!m[t[0]]) m[t[0]] = [t[0], t[1], t[2] || null]; }); });
    return m;
  }
  function lgFind(d, name) {
    name = String(name || "").trim();
    if (!name) { lgMsg("اكتب اسم الفريق", true); return null; }
    var all = lgTeams(d), n = lgNm(name), k;
    for (k in all) if (lgNm(all[k][1]) === n || lgNm(lgTail(k)) === n) return all[k];
    if (!confirm("فريق جديد «" + name + "» سيُضاف الى الدوري. متأكد؟")) return null;
    var id = d.code.toLowerCase() + ":" + lgSg(name);
    while (all[id]) id += "-2";
    var t = [id, name, null];
    d.extra_teams = d.extra_teams || [];
    d.extra_teams.push(t);
    return t;
  }
  function lgRender() {
    if (!LG || !g("lg_tl")) return;
    var d = LG.data, T = lgTeams(d), ids = Object.keys(T);
    g("lg_tl").innerHTML = ids.map(function (i) { return '<option value="' + esc(T[i][1]) + '">'; }).join("");
    var rows = d.rows.slice().sort(function (a, b) { return (b.date || "").localeCompare(a.date || "") || b.id.localeCompare(a.id); });
    g("lg_ml").innerHTML = rows.map(function (r) {
      var h = T[r.home] ? T[r.home][1] : r.home, a = T[r.away] ? T[r.away][1] : r.away;
      var sc = r.status === "played" ? r.hg + " - " + r.ag : "ضد";
      return '<div class="lgi"><span>' + esc((r.date || "") + " " + (r.time || "") + " · " + h + " " + sc + " " + a) + '</span><button type="button" class="lgx" data-act="dm" data-id="' + esc(r.id) + '">إلغاء</button></div>';
    }).join("") || '<div class="ppnote">لا توجد مباريات.</div>';
    g("lg_tml").innerHTML = ids.map(function (i) {
      return '<div class="lgi"><span>' + esc(T[i][1]) + '</span><button type="button" class="lgx" data-act="dt" data-id="' + esc(i) + '">حذف</button></div>';
    }).join("") || '<div class="ppnote">لا توجد فرق.</div>';
  }
  function lgLoad() {
    if (!ghTok()) { lgMsg("احفظ المفتاح أولاً", true); return; }
    var code = (g("lg_code").value || "MA-A10").trim();
    lgMsg("جارٍ التحميل…");
    gh("/contents/backend/leaguedata/" + encodeURIComponent(code) + ".json?ref=" + GH.branch + "&t=" + Date.now()).then(function (r) {
      if (r.status === 404) throw new Error("الدوري غير موجود: " + code);
      if (r.status === 401 || r.status === 403) throw new Error("المفتاح غير صالح أو بلا صلاحيات");
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      if (!j.content) throw new Error("الملف كبير جداً");
      var d = JSON.parse(b64dec(j.content));
      d.rows = d.rows || [];
      d.code = d.code || code;
      LG = { code: code, sha: j.sha, data: d };
      lgMsg("تم تحميل «" + (d.label || code) + "»");
      lgRender();
    }).catch(function (e) { lgMsg(e.message, true); });
  }
  function lgPublish() {
    if (!ghTok()) { lgMsg("احفظ المفتاح أولاً", true); return Promise.resolve(); }
    lgMsg("جارٍ تشغيل بناء الموقع…");
    return gh("/actions/workflows/" + GH.wf + "/dispatches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: GH.branch }) }).then(function (r) {
      if (r.status === 204) lgMsg("بدأ بناء الموقع. يظهر التغيير بعد نحو 5 دقائق.");
      else lgMsg("تعذّر تشغيل البناء (HTTP " + r.status + "). تأكد من صلاحية Actions للمفتاح.", true);
    }).catch(function (e) { lgMsg(e.message, true); });
  }
  function lgSave(d, m) {
    lgMsg("جارٍ الحفظ…");
    return gh("/contents/backend/leaguedata/" + encodeURIComponent(LG.code) + ".json", { method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: m, content: b64enc(JSON.stringify(d)), sha: LG.sha, branch: GH.branch }) }).then(function (r) {
      if (r.status === 409 || r.status === 422) throw new Error("تعارض في الحفظ. اضغط «تحميل الدوري» ثم أعد المحاولة.");
      if (r.status === 401 || r.status === 403 || r.status === 404) throw new Error("لا صلاحية للكتابة. تحقق من المفتاح (Contents: Read and write).");
      if (!r.ok) throw new Error("فشل الحفظ HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      LG.sha = j.content.sha; LG.data = d; lgRender();
      if (g("lg_auto") && g("lg_auto").checked) return lgPublish();
      lgMsg("تم الحفظ. اضغط «نشر الآن» لتحديث الموقع.");
    }).catch(function (e) { lgMsg(e.message, true); });
  }
  function lgAddTeam() {
    if (!LG) { lgMsg("حمّل الدوري أولاً", true); return; }
    var d = lgClone(LG.data), name = g("lg_tn").value.trim(), logo = g("lg_tlg").value.trim() || null;
    if (!name) { lgMsg("اكتب اسم الفريق", true); return; }
    if (logo && /^data:/i.test(logo)) { lgMsg("الشعار يكون مساراً أو رابطاً فقط", true); return; }
    var all = lgTeams(d), n = lgNm(name), k;
    for (k in all) if (lgNm(all[k][1]) === n) { lgMsg("الفريق موجود أصلاً: " + all[k][1], true); return; }
    var id = d.code.toLowerCase() + ":" + lgSg(name);
    while (all[id]) id += "-2";
    d.extra_teams = (d.extra_teams || []).concat([[id, name, logo]]);
    lgSave(d, "team: add " + name).then(function () { g("lg_tn").value = ""; g("lg_tlg").value = ""; });
  }
  function lgAddMatch() {
    if (!LG) { lgMsg("حمّل الدوري أولاً", true); return; }
    var d = lgClone(LG.data), h = lgFind(d, g("lg_h").value), a = h && lgFind(d, g("lg_a").value);
    if (!h || !a) return;
    if (h[0] === a[0]) { lgMsg("نفس الفريق مرتين", true); return; }
    var hg = g("lg_hg").value.trim(), ag = g("lg_ag").value.trim(), played = hg !== "" && ag !== "";
    if ((hg !== "" || ag !== "") && !played) { lgMsg("اكتب نتيجة الفريقين معاً، أو اتركهما فارغين لمباراة قادمة", true); return; }
    var date = g("lg_d").value, tm = g("lg_t").value || "16:30", rnd = g("lg_r").value.trim();
    if (!date) { lgMsg("اختر التاريخ", true); return; }
    if (/^\d+$/.test(rnd)) rnd = "الجولة " + rnd;
    var old = d.rows.filter(function (r) { return r.date === date && r.home === h[0] && r.away === a[0]; })[0];
    var row = { id: old ? old.id : d.code.toLowerCase() + "-" + date + "-" + lgTail(h[0]) + "-" + lgTail(a[0]), date: date, time: tm,
      round: rnd || (old && old.round) || null, season: String(d.season || "2026"), league: d.code, home: h[0], away: a[0],
      hg: played ? parseInt(hg, 10) : null, ag: played ? parseInt(ag, 10) : null, status: played ? "played" : "scheduled",
      _teams: [[h[0], h[1], h[2] || null], [a[0], a[1], a[2] || null]] };
    d.rows = d.rows.filter(function (r) { return r.id !== row.id; }).concat([row]);
    d.rows.sort(function (x, y) { return (x.date || "").localeCompare(y.date || "") || x.id.localeCompare(y.id); });
    lgSave(d, "match: " + h[1] + " vs " + a[1] + " " + date).then(function () { g("lg_hg").value = ""; g("lg_ag").value = ""; });
  }
  function lgAct(act, id) {
    if (!LG) return;
    var d = lgClone(LG.data);
    d.extra_teams = d.extra_teams || [];
    function keep(t) { if (!d.extra_teams.some(function (x) { return x[0] === t[0]; })) d.extra_teams.push([t[0], t[1], t[2] || null]); }
    if (act === "dm") {
      var r = d.rows.filter(function (x) { return x.id === id; })[0];
      if (!r || !confirm("إلغاء هذه المباراة؟")) return;
      (r._teams || []).forEach(keep);
      d.rows = d.rows.filter(function (x) { return x.id !== id; });
      lgSave(d, "match: cancel " + id);
    } else if (act === "dt") {
      var cnt = d.rows.filter(function (x) { return x.home === id || x.away === id; }).length;
      if (!confirm("حذف هذا الفريق" + (cnt ? " مع " + cnt + " مباراة له" : "") + "؟")) return;
      d.rows.forEach(function (x) { if (x.home === id || x.away === id) (x._teams || []).forEach(function (t) { if (t[0] !== id) keep(t); }); });
      d.rows = d.rows.filter(function (x) { return x.home !== id && x.away !== id; });
      d.extra_teams = d.extra_teams.filter(function (t) { return t[0] !== id; });
      lgSave(d, "team: remove " + id);
    }
  }
  function openLeague() {
    try {
      if (g("smmLeaguePanel")) return;
      if (!g("smmLeagueCss")) {
        var st = document.createElement("style"); st.id = "smmLeagueCss";
        st.textContent = ".lgi{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #1e3a66;font-size:13px}.lgx{flex:none;border:1px solid #7a2d2d;background:#2a1212;color:#ffb4b4;border-radius:10px;padding:5px 10px;font-family:inherit}.lgl{max-height:190px;overflow:auto;margin-bottom:10px}.ppb2 input[type=date],.ppb2 input[type=time]{width:100%;box-sizing:border-box;background:#0b2a52;color:#fff;border:1px solid #1e3a66;border-radius:12px;padding:10px;font-size:14px;font-family:inherit}";
        document.head.appendChild(st);
      }
      var m = document.createElement("div");
      m.className = "ppm"; m.id = "smmLeaguePanel"; m.style.zIndex = "10002";
      m.innerHTML = '<div class="ppb2" role="dialog" aria-modal="true"><h3>إدارة الدوري والنتائج</h3>' +
        fld("lg_tok", "مفتاح GitHub (يُحفظ في هذا الهاتف فقط)", '<input type="password" id="lg_tok" autocomplete="off" placeholder="github_pat_…"><div class="ppg" style="margin-top:6px"><button type="button" class="ppbtn" id="lg_toks">حفظ المفتاح</button><button type="button" class="ppbtn solid" id="lg_tokx">حذف المفتاح</button></div>') +
        fld("lg_code", "رمز الدوري", '<input type="text" id="lg_code" value="MA-A10"><button type="button" class="ppbtn" id="lg_load" style="margin-top:6px">تحميل الدوري</button>') +
        '<div class="ppnote" id="lg_msg"></div>' +
        '<h3 style="font-size:15px">إضافة فريق</h3>' +
        '<div class="ppg">' + fld("lg_tn", "اسم الفريق", '<input type="text" id="lg_tn">') + fld("lg_tlg", "شعار (اختياري)", '<input type="text" id="lg_tlg" placeholder="logos/team.webp">') + "</div>" +
        '<button type="button" class="ppbtn main" id="lg_addt" style="margin-bottom:12px">إضافة الفريق للدوري</button>' +
        '<h3 style="font-size:15px">إضافة نتيجة أو مباراة</h3><datalist id="lg_tl"></datalist>' +
        '<div class="ppg">' + fld("lg_h", "الفريق (صاحب الأرض)", '<input type="text" id="lg_h" list="lg_tl">') + fld("lg_a", "الفريق المضاد", '<input type="text" id="lg_a" list="lg_tl">') + "</div>" +
        '<div class="ppg">' + fld("lg_hg", "أهداف الأول", '<input type="number" id="lg_hg" min="0" inputmode="numeric">') + fld("lg_ag", "أهداف المضاد", '<input type="number" id="lg_ag" min="0" inputmode="numeric">') + "</div>" +
        '<div class="ppnote">اترك الأهداف فارغة لتسجيل مباراة قادمة.</div>' +
        '<div class="ppg">' + fld("lg_d", "التاريخ", '<input type="date" id="lg_d">') + fld("lg_t", "الوقت", '<input type="time" id="lg_t" value="16:30">') + "</div>" +
        fld("lg_r", "الجولة (اختياري، رقم أو نص)", '<input type="text" id="lg_r">') +
        '<button type="button" class="ppbtn main" id="lg_addm" style="margin-bottom:12px">حفظ المباراة</button>' +
        '<h3 style="font-size:15px">المباريات (للإلغاء)</h3><div class="lgl" id="lg_ml"></div>' +
        '<h3 style="font-size:15px">الفرق (للحذف)</h3><div class="lgl" id="lg_tml"></div>' +
        '<label class="ppck"><input type="checkbox" id="lg_auto" checked> نشر الموقع تلقائياً بعد كل تعديل</label>' +
        '<div class="ppg"><button type="button" class="ppbtn main" id="lg_pub">نشر الآن</button><button type="button" class="ppbtn solid" id="lg_close">إغلاق</button></div></div>';
      document.body.appendChild(m);
      var n = new Date();
      g("lg_d").value = n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
      g("lg_toks").onclick = function () {
        var v = g("lg_tok").value.trim();
        if (!v) { lgMsg("اكتب المفتاح", true); return; }
        try { localStorage.setItem("SMM_GH_TOKEN", v); } catch (e) {}
        g("lg_tok").value = ""; lgLoad();
      };
      g("lg_tokx").onclick = function () { try { localStorage.removeItem("SMM_GH_TOKEN"); } catch (e) {} LG = null; lgMsg("تم حذف المفتاح من هذا الهاتف."); };
      g("lg_load").onclick = lgLoad; g("lg_addt").onclick = lgAddTeam; g("lg_addm").onclick = lgAddMatch; g("lg_pub").onclick = lgPublish;
      g("lg_close").onclick = function () { m.remove(); };
      m.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-act]"); if (b) lgAct(b.getAttribute("data-act"), b.getAttribute("data-id")); });
      if (ghTok()) { g("lg_tok").placeholder = "المفتاح محفوظ ✓"; lgLoad(); } else lgMsg("أدخل المفتاح أولاً.");
    } catch (e) {
      var o = g("smmLeaguePanel"); if (o) o.remove();
      alert("تعذّر فتح إدارة الدوري: " + e.message);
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
