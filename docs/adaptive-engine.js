const DEFAULT_STATE = {
  samples: 0,
  rho: -0.08,
  home_bias: 1.04,
  brier_sum: 0.0,
};

const STORAGE_KEY = "siimatchmind_learning_state_v1";

function factorial(n) {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_STATE };
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (typeof parsed[k] === "number" && Number.isFinite(parsed[k])) {
        merged[k] = parsed[k];
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function formFactor(results = []) {
  if (!Array.isArray(results) || results.length === 0) return 1.0;
  const recent = results.slice(-6);
  let wSum = 0.0;
  let score = 0.0;

  recent.forEach((r, idx) => {
    const w = 0.5 + 0.1 * idx;
    wSum += w;
    const res = String(r?.result ?? "").toUpperCase();
    const pts = res === "W" ? 3.0 : res === "D" ? 1.0 : 0.0;
    const gf = Number(r?.gf ?? 0);
    const ga = Number(r?.ga ?? 0);
    const gd = clamp(
      Number.isFinite(gf) && Number.isFinite(ga) ? gf - ga : 0.0,
      -3.0,
      3.0
    );
    score += w * ((pts / 3.0) * 0.8 + ((gd + 3.0) / 6.0) * 0.2);
  });

  const denom = wSum || 1.0;
  return Number((0.84 + (score / denom) * 0.32).toFixed(4));
}

function expectedGoals(side, opp, isHome, homeBias) {
  const st = side?.strength || {};
  const opSt = opp?.strength || {};
  const att = Number(st.attack ?? 1.0);
  const opDef = Number(opSt.defense ?? 1.0);
  const venueData = isHome ? side?.home : side?.away;
  const fallbackAvg = (venueData || side?.summary || {}).avg_gf;
  const avgGf = Number(fallbackAvg ?? 1.25);
  const venueFactor = isHome ? homeBias : 2.0 - homeBias;

  const safeAtt = Number.isFinite(att) ? att : 1.0;
  const safeDef = Number.isFinite(opDef) ? opDef : 1.0;
  const safeAvg = Number.isFinite(avgGf) ? avgGf : 1.25;

  const base = safeAvg * safeAtt * safeDef * formFactor(side?.last_results) * venueFactor;
  return Number(clamp(base, 0.2, 4.5).toFixed(3));
}

function poisson(k, lam) {
  return (Math.exp(-lam) * Math.pow(lam, k)) / factorial(k);
}

function dcTau(i, j, lamH, lamA, rho) {
  if (i === 0 && j === 0) return Math.max(0.5, 1.0 - lamH * lamA * rho);
  if (i === 0 && j === 1) return Math.max(0.5, 1.0 + lamH * rho);
  if (i === 1 && j === 0) return Math.max(0.5, 1.0 + lamA * rho);
  if (i === 1 && j === 1) return Math.max(0.5, 1.0 - rho);
  return 1.0;
}

function predictMatch(home, away) {
  const st = loadState();
  const hx = expectedGoals(home, away, true, st.home_bias);
  const ax = expectedGoals(away, home, false, st.home_bias);

  let hp = 0.0;
  let dp = 0.0;
  let ap = 0.0;
  const maxG = 6;
  const matrix = [];
  let bestScore = "1-1";
  let bestP = -1.0;

  for (let i = 0; i <= maxG; i++) {
    const row = [];
    const pi = poisson(i, hx);
    for (let j = 0; j <= maxG; j++) {
      const p = pi * poisson(j, ax) * dcTau(i, j, hx, ax, st.rho);
      row.push(Number(p.toFixed(4)));
      if (p > bestP) {
        bestP = p;
        bestScore = `${i}-${j}`;
      }
      if (i > j) hp += p;
      else if (i === j) dp += p;
      else ap += p;
    }
    matrix.push(row);
  }

  const tot = hp + dp + ap || 1.0;
  const hPct = Number(((hp / tot) * 100).toFixed(1));
  const dPct = Number(((dp / tot) * 100).toFixed(1));
  const aPct = Number(Math.max(0.0, 100.0 - hPct - dPct).toFixed(1));
  const topProb = Math.max(hPct, dPct, aPct);
  const confidence = topProb >= 55 ? "high" : topProb >= 42 ? "medium" : "low";

  return {
    percent: { home: hPct, draw: dPct, away: aPct },
    home_win: hPct,
    draw: dPct,
    away_win: aPct,
    expected_goals: { home: hx, away: ax },
    most_likely_score: bestScore,
    confidence,
    score_matrix: matrix,
    learning_meta: {
      samples: st.samples,
      rho: Number(st.rho.toFixed(4)),
      home_bias: Number(st.home_bias.toFixed(4)),
    },
  };
}

function submitFeedback({
  home_goals,
  away_goals,
  predicted_home_prob,
  predicted_draw_prob,
  predicted_away_prob,
}) {
  const st = loadState();
  let ph = clamp(
    predicted_home_prob > 1 ? predicted_home_prob / 100.0 : predicted_home_prob,
    0.0,
    1.0
  );
  let pd = clamp(
    predicted_draw_prob > 1 ? predicted_draw_prob / 100.0 : predicted_draw_prob,
    0.0,
    1.0
  );
  let pa = clamp(
    predicted_away_prob > 1 ? predicted_away_prob / 100.0 : predicted_away_prob,
    0.0,
    1.0
  );

  const s = ph + pd + pa || 1.0;
  ph /= s;
  pd /= s;
  pa /= s;

  const actualH = home_goals > away_goals ? 1.0 : 0.0;
  const actualD = home_goals === away_goals ? 1.0 : 0.0;
  const actualA = away_goals > home_goals ? 1.0 : 0.0;

  const brier =
    (Math.pow(ph - actualH, 2) + Math.pow(pd - actualD, 2) + Math.pow(pa - actualA, 2)) / 3.0;

  const lr = 0.03;
  if (home_goals === away_goals && home_goals + away_goals <= 2) {
    st.rho = clamp(st.rho - lr * 0.2, -0.25, 0.05);
  } else {
    st.rho = clamp(st.rho + lr * 0.05, -0.25, 0.05);
  }

  const outcomeErr = actualH - actualA;
  const predErr = ph - pa;
  st.home_bias = clamp(st.home_bias + lr * 0.25 * (outcomeErr - predErr), 0.9, 1.2);

  st.samples += 1;
  st.brier_sum += brier;
  saveState(st);

  return {
    status: "learned",
    samples: st.samples,
    brier_score: Number(brier.toFixed(4)),
    rho: Number(st.rho.toFixed(4)),
    home_bias: Number(st.home_bias.toFixed(4)),
  };
}

window.SiiMatchMindEngine = {
  loadState,
  saveState,
  predictMatch,
  submitFeedback,
};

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
