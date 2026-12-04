(function () {
  "use strict";
  const view = document.getElementById("view");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- الترجمة ----------
  // لإضافة لغة: انسخ locales/en.json إلى locales/xx.json وترجمه، ثم أضف اللغة إلى locales/languages.json
  let LANGS = [], DICT = {}, EN = {}, lang = "ar";
  const jget = async p => (await fetch(p)).json();
  async function loadLocale(code) {
    if (window.SMM_LOCALES && window.SMM_LOCALES[code]) return window.SMM_LOCALES[code];
    return jget("locales/" + code + ".json");
  }
  function t(key, params) {
    let s = DICT[key] != null ? DICT[key] : (EN[key] != null ? EN[key] : key);
    if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => params[k] != null ? params[k] : m);
    return s;
  }
  const loc = () => lang === "ar" ? "ar-u-nu-latn" : lang;
  const pct = x => (x * 100).toFixed(1).replace(/\.0$/, "") + "%";
  const fmtDate = s => new Date(s + "T12:00:00").toLocaleDateString(loc(), { weekday: "short", day: "numeric", month: "short" });
  const errText = e => e && e.code ? t("err." + e.code, e.params) : (e && e.message) || t("err.generic");

  // ---------- الشعارات: صورة، وإن فشلت أو غابت فحرف بديل ----------
  const initials = n => (String(n || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("") || "?").toUpperCase();
  window.__smmPh = el => {
    const s = document.createElement("span");
    s.className = "crest ph"; s.style.cssText = el.style.cssText; s.textContent = initials(el.dataset.n);
    el.replaceWith(s);
  };
  function crest(name, logo, size) {
    const st = size ? ` style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px"` : "";
    if (!logo) return `<span class="crest ph"${st}>${esc(initials(name))}</span>`;
    return `<img class="crest"${st} src="${esc(logo)}" alt="" width="24" height="24" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-n="${esc(name)}" onerror="__smmPh(this)">`;
  }

  // ---------- المظهر ----------
  function applyTheme(th) {
    document.documentElement.dataset.theme = th;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = th === "light" ? "#f2f6fb" : "#071a33";
    try { localStorage.setItem("smm.theme", th); } catch (e) { }
  }
  function initTheme() {
    let th = null; try { th = localStorage.getItem("smm.theme"); } catch (e) { }
    if (!th) th = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    applyTheme(th);
    document.getElementById("themeBtn").onclick = () => applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  }

  // ---------- البيانات: خادم إن وُجد وإلا الملف الثابت ----------
  const SMM_ENGINE_URL = null;
async function smmPredictMatch(homeObj, awayObj) {
  if (!homeObj || !awayObj) return null;
  if (window.SiiMatchMindEngine && typeof window.SiiMatchMindEngine.predictMatch === "function") {
    return window.SiiMatchMindEngine.predictMatch(homeObj, awayObj);
  }
  return null;
}
function smmSubmitFeedback(payload) {
  if (!payload) return null;
  if (window.SiiMatchMindEngine && typeof window.SiiMatchMindEngine.submitFeedback === "function") {
    return window.SiiMatchMindEngine.submitFeedback(payload);
  }
  return null;
}
window.SMM_ENGINE_URL = SMM_ENGINE_URL;
window.smmPredictMatch = smmPredictMatch;
window.smmSubmitFeedback = smmSubmitFeedback;

let mode = "static", ST = null, TEAMS = [], META = null, TOKEN = null, USER = null, LEAGUES = [], LEAGUE = null;
  try { TOKEN = localStorage.getItem("smm.token"); } catch (e) { }

  async function detect() {
    if (location.protocol.indexOf("http") === 0 && !window.SMM_STATIC && !location.hostname.endsWith("github.io")) {
      try {
        const c = new AbortController(), tm = setTimeout(() => c.abort(), 2000);
        const r = await fetch("/api/health", { signal: c.signal });
        clearTimeout(tm);
        if (r.ok) { mode = "api"; return; }
      } catch (e) { /* وضع ثابت */ }
    }
    ST = window.SMM_STATIC || {
      meta: {},
      teams: [],
      leagues: [],
      standings: {},
      matches: {},
      matches_by_league: {},
      team_detail: {},
      analyses: {},
      quality: {}
    };
    if (!window.SMM_STATIC) {
      await jget("data/static.json").then(function (d) {
        if (d && typeof d === "object") {
          ST = Object.assign({}, ST, d);
          window.SMM_STATIC = ST;
          try { window.dispatchEvent(new CustomEvent("smm:static-ready", { detail: ST })); } catch (e) {}
        }
      }).catch(function () {});
    }
  }

  async function call(method, path, body) {
    const h = {};
    if (body) h["Content-Type"] = "application/json";
    if (TOKEN) h["Authorization"] = "Bearer " + TOKEN;
    const r = await fetch(path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await r.json(); } catch (e) { }
    if (!r.ok) throw (data && data.error) ? data.error : { code: "generic" };
    return data;
  }
  const get = p => call("GET", p);
  const lq = () => LEAGUE ? "league=" + encodeURIComponent(LEAGUE) : "";

  const api = {
    meta: async () => mode === "api" ? get("/api/meta") : ST.meta,
    leagues: async () => mode === "api" ? get("/api/leagues") : (ST.leagues || []),
    teams: async () => mode === "api" ? get("/api/teams") : ST.teams,
    matches: async k => {
      if (mode === "api") return get("/api/matches?kind=" + k + (LEAGUE ? "&" + lq() : ""));
      const baseList = ST.matches[k] || [];
      if (!LEAGUE) return (!baseList.length && k === "upcoming") ? buildWeeklyUpcoming(null, null) : baseList;
      if (ST._mblLoaded) {
        return (((ST.matches_by_league && ST.matches_by_league[LEAGUE]) || {})[k] || baseList.filter(m => m.league === LEAGUE));
      }
      const fastList = baseList.filter(m => m.league === LEAGUE);
      if (fastList.length) return fastList;
      ST.matches_by_league = await jget("data/matches_by_league.json").catch(() => ({}));
      ST._mblLoaded = true;
      const loadedList = (((ST.matches_by_league && ST.matches_by_league[LEAGUE]) || {})[k] || []);
      if (!loadedList.length && k === "upcoming") return buildWeeklyUpcoming(LEAGUE, null);
      return loadedList;
    },
    team: async id => {
      if (mode === "api") return get("/api/teams/" + encodeURIComponent(id));
      if (!ST._tdLoaded) {
        ST.team_detail = await jget("data/team_detail.json").catch(() => ({}));
        ST._tdLoaded = true;
      }
      return ST.team_detail[id] || Promise.reject({ code: "not_found" });
    },
    quality: async () => mode === "api" ? get("/api/quality" + (LEAGUE ? "?" + lq() : "")) : ST.quality,
    standings: async () => mode === "api" ? get("/api/standings" + (LEAGUE ? "?" + lq() : "")) : ((ST.standings || {})[LEAGUE] || Object.values(ST.standings || {})[0] || { rows: [] }),
    analyze: async (h, a, mid) => {
      if (mode === "api") return get("/api/analyze?home=" + encodeURIComponent(h) + "&away=" + encodeURIComponent(a) + "&n=10" + (mid ? "&match_id=" + encodeURIComponent(mid) : ""));
      const k = h + "|" + a;
      if (ST.analyses[k]) return ST.analyses[k];
      if (h === a) throw { code: "same_team" };
      const th = (ST.teams || []).find(x => x.id === h), ta = (ST.teams || []).find(x => x.id === a);
      if (!th || !ta) throw { code: "not_found" };
      if (th.league !== ta.league) throw { code: "different_leagues" };
      window.SMM_PACKS = window.SMM_PACKS || {};
      if (!window.SMM_PACKS[th.league]) {
        window.SMM_PACKS[th.league] = jget("data/analyses/" + th.league + ".json").catch(() => ({}));
      }
      const pack = await window.SMM_PACKS[th.league];
      if (pack && typeof pack === "object") window.SMM_PACKS[th.league] = pack;
      let r = pack && pack[k];
      if (!r && mid) {
        const mdoc = await jget("data/analyses/" + encodeURIComponent(mid) + ".json").catch(() => null);
        if (mdoc && mdoc.prediction) r = Object.assign({}, mdoc, { __fromMatchId: true });
      }
      if (!r) throw { code: "not_found" };
      return r;
    }
  };

  // ---------- ترجمة أسماء الفرق (القاموس: locales/teams.json؛ الاسم غير المعروف يبقى كما هو) ----------
  let TNAMES = {};
  const TSUF = /^(.+?) (Women|U17|U20|U21|U23)$/, TKEYS = new Set(["name", "home_name", "away_name", "opponent_name", "team", "a", "b"]);
  function tn(name) {
    if (lang === "en" || typeof name !== "string") return name;
    const e = TNAMES[name];
    if (e) return e[lang] || name;
    const m = TSUF.exec(name), be = m && TNAMES[m[1]];
    if (!be) return name;
    const b = be[lang] || m[1], k = m[2], w = k === "Women", n = k.slice(1);
    if (lang === "ar") return w ? b + " (سيدات)" : b + " تحت " + n;
    if (lang === "fr") return b + (w ? " Féminin" : " " + k);
    if (lang === "es") return b + (w ? " Femenino" : " Sub-" + n);
    return b + (w ? " Kadın" : " " + k);
  }
  function trDeep(o) {
    if (lang === "en" || !o || typeof o !== "object") return o;
    if (Array.isArray(o)) return o.map(trDeep);
    const r = {};
    for (const k in o) {
      const v = o[k];
      if (typeof v === "string" && TKEYS.has(k)) { r[k] = tn(v); if (k === "name" && r[k] !== v) r._en = v; }
      else r[k] = trDeep(v);
    }
    return r;
  }
  ["teams", "matches", "team", "standings", "analyze"].forEach(k => { const f = api[k]; api[k] = async (...a) => trDeep(await f(...a)); });

  // ---------- المفضلة والسجل والفرق المتابَعة: على الخادم إن سُجّل الدخول وإلا على الجهاز ----------
  const store = {
    read(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } },
    write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  const logged = () => mode === "api" && !!USER;
  const favs = {
    async list() { return logged() ? get("/api/favorites") : store.read("smm.fav"); },
    async toggle(h, a) {
      const cur = await favs.list();
      const has = cur.some(x => x.home === h && x.away === a);
      if (logged()) return has ? call("DELETE", `/api/favorites?home=${h}&away=${a}`) : call("POST", "/api/favorites", { home: h, away: a });
      store.write("smm.fav", has ? cur.filter(x => !(x.home === h && x.away === a)) : [{ home: h, away: a }].concat(cur));
    }
  };
  const follows = {
    async list() { return logged() ? get("/api/fav-teams") : store.read("smm.follow"); },
    async toggle(id) {
      const cur = await follows.list(), has = cur.includes(id);
      if (logged()) return has ? call("DELETE", "/api/fav-teams?team=" + encodeURIComponent(id)) : call("POST", "/api/fav-teams", { team: id });
      store.write("smm.follow", has ? cur.filter(x => x !== id) : [id].concat(cur));
    }
  };
  const hist = {
    async list() { return logged() ? get("/api/history") : store.read("smm.hist"); },
    push(r) {
      if (logged()) return;           // الخادم يسجّل السجل تلقائيًا للمستخدم المسجَّل
      const p = r.prediction.percent;
      const h = store.read("smm.hist").filter(x => !(x.home === r.home.id && x.away === r.away.id));
      h.unshift({ home: r.home.id, away: r.away.id, t: new Date().toISOString().slice(0, 10), p: [p.home, p.draw, p.away] });
      store.write("smm.hist", h.slice(0, 30));
    },
    clear() { store.write("smm.hist", []); }
  };
  const tinfo = id => TEAMS.find(x => x.id === id) || { name: id, logo: null };
  const tname = id => tinfo(id).name;
  const teamsOf = () => LEAGUE ? TEAMS.filter(x => x.league === LEAGUE) : TEAMS;

  // ---------- البطولات: أسماء مترجمة ومرتبة أبجديًا ----------
  const lname = l => DICT["league." + l.code] || EN["league." + l.code] || l.name;
  function fillLeagueSel() {
    const ls = document.getElementById("leagueSel");
    if (!ls) return;
    LEAGUES.sort((a, b) => lname(a).localeCompare(lname(b), lang));
    const SETS = { wom: new Set(["hl38228","hl121626","hl55248","hl70566","hl119073","hl216938","hl595633"]), yth: new Set(["hl12698","hl758174","hl775194","hl630524","hl960712","hl598186"]), nm: new Set(["hlnatM"]), ny: new Set(["hlnatU23","hlnatU20","hlnatU17"]), nw: new Set(["hlnatW"]), pa: new Set(["hlpara"]) };
    const GLS = {
      ar: ["دوريات الرجال", "دوريات السيدات", "دوريات الشباب", "منتخبات الرجال", "منتخبات الشباب", "منتخبات السيدات", "كرة القدم للمعاقين"],
      en: ["Men's leagues", "Women's leagues", "Youth leagues", "National teams (men)", "National youth teams", "National teams (women)", "Para football (disability)"],
      fr: ["Championnats masculins", "Championnats féminins", "Championnats de jeunes", "Équipes nationales (hommes)", "Sélections de jeunes", "Équipes nationales (femmes)", "Football handisport"],
      es: ["Ligas masculinas", "Ligas femeninas", "Ligas juveniles", "Selecciones (hombres)", "Selecciones juveniles", "Selecciones (mujeres)", "Fútbol adaptado"],
      tr: ["Erkek ligleri", "Kadın ligleri", "Gençlik ligleri", "Milli takımlar (erkek)", "Gençlik milli takımları", "Milli takımlar (kadın)", "Engelli futbolu"]
    };
    const GL = GLS[lang] || GLS.en;
    const grp = l => SETS.wom.has(l.code) ? 1 : SETS.yth.has(l.code) ? 2 : SETS.nm.has(l.code) ? 3 : SETS.ny.has(l.code) ? 4 : SETS.nw.has(l.code) ? 5 : SETS.pa.has(l.code) || String(l.code).startsWith("SF-") ? 6 : 0;
    const opt = l => `<option value="${esc(l.code)}">${esc(lname(l))}</option>`;
    ls.innerHTML = GL.map((label, i) => { const g = LEAGUES.filter(l => grp(l) === i); return g.length ? `<optgroup label="${label}">${g.map(opt).join("")}</optgroup>` : ""; }).join("");
    ls.value = LEAGUE || ""; ls.hidden = LEAGUES.length < 2;
    ls.setAttribute("aria-label", t("league.label"));
  }

  async function setLang(code) {
    if (!LANGS.some(l => l.code === code)) code = "ar";
    const info = LANGS.find(l => l.code === code);
    DICT = await loadLocale(code);
    lang = code;
    document.documentElement.lang = code;
    document.documentElement.dir = info.dir || "ltr";
    try { localStorage.setItem("smm.lang", code); } catch (e) { }
    document.title = t("app.title");
    document.querySelectorAll(".bar a").forEach(a => a.querySelector("span").textContent = t("nav." + a.dataset.tab));
    document.getElementById("langSel").setAttribute("aria-label", t("lang.label"));
    document.getElementById("themeBtn").setAttribute("aria-label", t("theme.label"));

    if (!document.getElementById("smmSportsHubStyle")) {
      const stEl = document.createElement("style");
      stEl.id = "smmSportsHubStyle";
      stEl.textContent = `
/* SiiMatchMind Sports Files & Icons Hub */
.smm-hub-wrap { display: grid; gap: 14px; margin-top: 8px; }
.smm-hub-breadcrumb { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.smm-hub-chip {
  border: 1px solid var(--line, rgba(255,255,255,0.16));
  background: var(--deep, #0b1220);
  color: inherit;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.smm-hub-chip.active {
  background: var(--green, #22c55e);
  color: var(--night, #061018);
  border-color: transparent;
}
.smm-folder-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(165px, 1fr));
  gap: 10px;
}
.smm-folder-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  padding: 13px;
  border-radius: 12px;
  border: 1px solid var(--line, rgba(255,255,255,0.15));
  background: linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015));
  text-align: start;
  cursor: pointer;
  color: inherit;
}
.smm-folder-card:hover {
  border-color: var(--green, #22c55e);
}
.smm-folder-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.smm-folder-icon {
  font-size: 24px;
  line-height: 1;
}
.smm-gender-badges {
  display: inline-flex;
  gap: 4px;
  font-size: 12px;
}
.smm-folder-title {
  font-weight: 700;
  font-size: 14px;
  line-height: 1.35;
}
.smm-folder-sub {
  font-size: 11.5px;
  opacity: 0.78;
}
`;
      document.head.appendChild(stEl);
    }
    if (code === "ar") {
      const navMap = { home: "الرئيسية", leagues: "رياضات", standings: "الترتيب", analyze: "التحليل", teams: "الفرق", saved: "المحفوظات" };
      document.querySelectorAll(".bar a").forEach(a => {
        const sp = a.querySelector("span");
        if (sp && navMap[a.dataset.tab]) sp.textContent = navMap[a.dataset.tab];
      });
    }

        fillLeagueSel();
    paintBanner();
  }

  // ---------- مكوّنات العرض ----------
  function paintBanner() {
    const badge = document.getElementById("demoBadge"), note = document.getElementById("demoNote");
    if (!META) return;
    if (META.kind === "demo") {
      badge.hidden = false; badge.textContent = t("badge.demo");
      note.hidden = false; note.textContent = t("note.demo") + (mode === "api" ? "" : " • " + t("note.static"));
      return;
    }
    badge.hidden = true;
    const cur = LEAGUES.find(l => l.code === LEAGUE);
    const arch = cur && cur.source === "api-football" && !cur.current;       // أرشيف: لا مباريات حالية في الخطة المجانية
    let txt = t(arch ? "note.archive" : "note.real", { league: cur ? lname(cur) : (META.league || ""), season: (cur && cur.season) || META.season || "" });
    if (META.updated_at) {
      const d = new Date(META.updated_at);
      if (!isNaN(d)) txt += " • " + t("updated", { when: d.toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) });
    }
    note.hidden = false; note.textContent = txt;
  }

  function matchCard(m) {
    const played = m.status === "played";
    const mid = played ? `${m.hg} - ${m.ag}` : (m.status === "today" ? (m.time || t("match.today")) : t("match.vs"));
    const tag = m.status === "today" ? t("match.today") : fmtDate(m.date);
    return `<a class="match" href="#/analyze/${esc(m.home)}/${esc(m.away)}/${esc(m.id)}">
      <div class="meta"><span>${tag}${m.status === "scheduled" && m.time ? " • " + esc(m.time) : ""}</span><span>${m.round ? t("match.round", { n: m.round }) : ""}</span></div>
      <div class="row"><div class="tn">${crest(m.home_name, m.home_logo || tinfo(m.home).logo)}<span>${esc(m.home_name)}</span></div><div class="vs ${played ? "" : "pending"}">${mid}</div><div class="tn">${crest(m.away_name, m.away_logo || tinfo(m.away).logo)}<span>${esc(m.away_name)}</span></div></div></a>`;
  }
  const formRow = list => `<div class="form">${list.map(r => `<i class="${r.result}" title="${esc(tname(r.opponent))} ${r.gf}-${r.ga}">${t("res." + r.result)}</i>`).join("")}</div>`;
  const resultsList = list => list.map(r => `<div class="res"><span class="muted">${fmtDate(r.date)}</span><span>${r.venue === "home" ? t("res.home_vs") : t("res.away_at")} ${crest(r.opponent_name || tname(r.opponent), r.opponent_logo || tinfo(r.opponent).logo, 20)}${esc(r.opponent_name || tname(r.opponent))}</span><b>${r.gf} - ${r.ga}</b></div>`).join("");
  const cell = v => v === null || v === undefined ? "—" : v;
  const list = items => `<ul class="plain">${items.map(x => `<li>${x}</li>`).join("")}</ul>`;
  const reasonText = (prefix, r) => t(prefix + r.k, r);
  const skel = () => '<div class="sk"></div>'.repeat(4);

  const TARGET_SCHED_TEAMS = [
    { id: "ma-a10:najm-ifriquia-04", name: "AC Ifriquia 04", logo: "https://siiberram.github.io/Sii-Football/assets/logos/morocco-amateur-d10/ac-ifriquia-04.webp", league: "MA-A10" },
    { id: "ma-a10:nadi-al-raab", name: "نادي الرعب", logo: "https://siiberram.github.io/Sii-Football/assets/logos/morocco-amateur-d10/nadi-al-raab.webp", league: "MA-A10" }
  ];

  function buildWeeklyUpcoming(leagueFilter, teamFilter) {
    const out = [];
    const now = new Date();
    const targetDays = new Set([2, 5]); // Tuesday, Friday
    for (let offset = 0; offset <= 21; offset++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      if (!targetDays.has(dt.getDay())) continue;
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const dd = String(dt.getDate()).padStart(2, "0");
      const isoDate = `${yyyy}-${mm}-${dd}`;
      for (const tm of TARGET_SCHED_TEAMS) {
        if (leagueFilter && tm.league !== leagueFilter) continue;
        if (teamFilter && tm.id !== teamFilter) continue;
        out.push({
          id: `sched-${tm.id}-${isoDate}`,
          home: tm.id,
          away: "tbd",
          home_name: tm.name,
          away_name: lang === "en" ? "Scheduled Opponent" : "منافس مقرر",
          home_logo: tm.logo,
          away_logo: "",
          league: tm.league,
          date: isoDate,
          time: "16:30",
          status: "scheduled",
          round: lang === "en" ? "Weekly (16:30 Morocco)" : "جدولة أسبوعية (16:30 المغرب)"
        });
      }
    }
    return out;
  }

  // ---------- الصفحات ----------
  async function myTeamsBlock() {
    let ids = await follows.list();
    if (LEAGUE) ids = ids.filter(id => { const tm = (TEAMS || []).find(x => x.id === id); return tm ? tm.league === LEAGUE : String(id).toLowerCase().startsWith(String(LEAGUE).toLowerCase() + ":"); });
    ids = ids.slice(0, 8);
    if (!ids.length) return "";
    const found = [];
    for (const id of ids) { try { const d = await api.team(id); if (d.upcoming && d.upcoming[0] && (!LEAGUE || d.upcoming[0].league === LEAGUE)) found.push(d.upcoming[0]); } catch (e) { } }
    const seen = new Set(), uniq = found.filter(m => !seen.has(m.id) && seen.add(m.id));
    uniq.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    return uniq.length ? `<h2>${t("follow.my_matches")}</h2>${uniq.slice(0, 5).map(matchCard).join("")}<h2>${t("home.title")}</h2>` : "";
  }

  const MORE = { ar: "عرض المزيد", en: "Show more", fr: "Voir plus", es: "Ver más", tr: "Daha fazla" };
  const moreLbl = () => { let l = "ar"; try { l = localStorage.getItem("smm.lang") || document.documentElement.lang || "ar"; } catch (e) { } return MORE[l] || MORE.ar; };
  async function pageHome(kind) {
    let items;
    if (!kind) {                       // الافتراضي: أول قسم فيه مباريات (اليوم ثم القادمة ثم النتائج)
      for (const k of ["today", "upcoming", "results"]) { items = await api.matches(k); if (items.length) { kind = k; break; } }
      if (!kind) { kind = "today"; items = []; }
    } else items = await api.matches(kind);
    const mine = await myTeamsBlock();
    view.innerHTML = `${mine || `<h1>${t("home.title")}</h1>`}
      <div class="seg" role="tablist">${["today", "upcoming", "results"].map(k => `<button type="button" role="tab" aria-selected="${k === kind}" data-k="${k}" class="${k === kind ? "on" : ""}">${t("home." + k)}</button>`).join("")}</div>
      ${items.length ? items.slice(0, 12).map(matchCard).join("") + (items.length > 12 ? `<button class="more" id="moreBtn" type="button">${moreLbl()} (${items.length - 12})</button>` : "") : `<p class="empty">${t("home.empty")}</p>`}
      <p class="muted">${t("home.hint")}</p>`;
    view.querySelectorAll(".seg button").forEach(b => b.onclick = () => pageHome(b.dataset.k));
    const mb = view.querySelector("#moreBtn"); if (mb) mb.onclick = () => { mb.insertAdjacentHTML("beforebegin", items.slice(12).map(matchCard).join("")); mb.remove(); };
  }

  async function pageStandings() {
    const s = await api.standings();
    const rows = s.rows || [];
    const cur = LEAGUES.find(l => l.code === LEAGUE);
    view.innerHTML = `<h1>${t("stand.title")}</h1><p class="muted">${cur ? esc(lname(cur)) : ""}</p>` + (rows.length ? `
      <div class="tblw"><table class="std"><tr><th>#</th><th>${t("stand.team")}</th><th>${t("stand.p")}</th><th>${t("stand.w")}</th><th>${t("stand.d")}</th><th>${t("stand.l")}</th><th>${t("stand.gd")}</th><th>${t("stand.pts")}</th></tr>
      ${rows.map(r => `<tr data-id="${esc(r.team)}"><td class="pos">${r.pos}</td><td class="tm"><div class="tmc">${crest(r.name, r.logo, 24)}<div style="min-width:0"><b>${esc(r.name)}</b><div class="dots">${r.form.map(f => `<i class="${f}"></i>`).join("")}</div></div></div></td>
        <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td dir="ltr">${r.gd > 0 ? "+" + r.gd : r.gd}</td><td class="pts">${r.pts}</td></tr>`).join("")}</table></div>
      <p class="cap">${t("stand.note")}</p>` : `<p class="empty">${t("stand.empty")}</p>`);
    view.querySelectorAll("tr[data-id]").forEach(tr => tr.onclick = () => { location.hash = "#/team/" + tr.dataset.id; });
  }

  const teamOptions = sel => `<option value="">${t("analyze.pick")}</option>` + teamsOf().slice().sort((a, b) => a.name.localeCompare(b.name, lang))
    .map(x => `<option value="${esc(x.id)}" ${x.id === sel ? "selected" : ""}>${esc(x.name)}</option>`).join("");

  function pageAnalyzeForm(h, a, msg) {
    view.innerHTML = `<h1>${t("analyze.title")}</h1>
      <div class="pick">
        <div><label for="selH">${t("analyze.home_label")}</label><select id="selH">${teamOptions(h)}</select></div>
        <div><label for="selA">${t("analyze.away_label")}</label><select id="selA">${teamOptions(a)}</select></div>
        <button type="button" class="btn" id="go">${t("analyze.go")}</button>
        ${msg ? `<p class="err">${esc(msg)}</p>` : ""}
      </div>`;
    document.getElementById("go").onclick = () => {
      const hv = document.getElementById("selH").value, av = document.getElementById("selA").value;
      if (!hv || !av) return pageAnalyzeForm(hv, av, t("analyze.err_pick"));
      if (hv === av) return pageAnalyzeForm(hv, av, t("err.same_team"));
      location.hash = `#/analyze/${hv}/${av}`;
    };
  }

  function matrixTable(r) {
    const m = r.prediction.score_matrix, best = r.prediction.most_likely_score;
    let max = 0; m.forEach(row => row.forEach(v => { if (v > max) max = v; }));
    let h = `<table class="mx" aria-label="${t("an.matrix")}"><tr><th></th>${[0, 1, 2, 3, 4, 5].map(j => `<th>${j}</th>`).join("")}</tr>`;
    m.forEach((row, i) => {
      h += `<tr><th>${i}</th>` + row.map((v, j) => `<td class="${i === best.home && j === best.away ? "best" : ""}" style="background:rgba(30,212,138,${(0.08 + 0.8 * v / max).toFixed(2)})">${(v * 100).toFixed(0)}</td>`).join("") + "</tr>";
    });
    return h + `</table><p class="cap">${t("an.matrix_cap", { home: esc(r.home.name), away: esc(r.away.name) })}</p>`;
  }

  function statsTable(r) {
    const s = r.stats;
    const row = (label, k, suf) => `<tr><td>${label}</td><td>${s.home ? cell(s.home[k]) + (s.home[k] != null ? suf : "") : "—"}</td><td>${s.away ? cell(s.away[k]) + (s.away[k] != null ? suf : "") : "—"}</td></tr>`;
    return `<table class="cmp"><tr><th></th><th>${esc(r.home.name)}</th><th>${esc(r.away.name)}</th></tr>
      ${row(t("stat.possession"), "possession", "%")}${row(t("stat.shots"), "shots", "")}${row(t("stat.shots_on"), "shots_on", "")}${row(t("stat.corners"), "corners", "")}</table>
      <p class="cap">${t("stat.cap")}</p>`;
  }

  function contextBlock(r) {
    const c = r.context; if (!c) return "";
    const inj = (c.injuries || []).map(i => `<li>${esc(tname(i.team))}: ${esc(i.player || "?")}${i.reason ? " — " + esc(i.reason) : ""}</li>`).join("");
    const lu = Object.keys(c.lineups || {}).map(id => `<li>${esc(tname(id))} ${c.lineups[id].formation ? "(" + esc(c.lineups[id].formation) + ")" : ""}: ${esc((c.lineups[id].start || []).join("، "))}</li>`).join("");
    return `<h2>${t("an.availability")}</h2>
      ${inj ? `<p class="muted">${t("an.injuries")}</p><ul class="plain">${inj}</ul>` : ""}
      ${lu ? `<p class="muted">${t("an.lineups")}</p><ul class="plain">${lu}</ul>` : ""}
      <p class="cap">${t("an.availability_cap")}</p>`;
  }

  async function shareAnalysis(r) {
    const p = r.prediction.percent;
    const text = t("share.text", { home: r.home.name, away: r.away.name, h: p.home, d: p.draw, a: p.away });
    try { if (navigator.share) { await navigator.share({ title: "SiiMatchMind AI", text, url: location.href }); return; } }
    catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text + " " + location.href); alert(t("share.copied")); }
    catch (e) { prompt("", text + " " + location.href); }
  }

  async function pageAnalysis(h, a, mid) {
    let r;
    try { r = await api.analyze(h, a, mid); } catch (e) { return pageAnalyzeForm(h, a, errText(e)); }
    hist.push(r);
    const isF = (await favs.list()).some(x => x.home === h && x.away === a);
    const p = r.prediction, pc = p.percent, c = r.confidence, ms = p.most_likely_score;
    const fs = r.form_summary, vs = r.venue_split, hh = r.head_to_head, mt = r.match;
    const lvl = { low: 0, mid: 1, good: 2 }[c.level];
    const matchId = mid || (mt && mt.id) || "";
    let matchNote = (r && r.scorers_and_notes) ? String(r.scorers_and_notes) : "";
    if (!matchNote && matchId && /^[A-Za-z0-9_\u0600-\u06FF-]{1,120}$/.test(String(matchId)) && !(r && r.__fromMatchId)) {
      try {
        const an = await jget("data/analyses/" + encodeURIComponent(matchId) + ".json");
        if (an && an.scorers_and_notes) matchNote = String(an.scorers_and_notes);
      } catch (_) {}
    }
    const scorersHtml = matchNote ? `<h2>${lang === "en" ? "Scorers & Match Notes" : "الهدافون وملاحظات المباراة"}</h2><div class="card"><p>${esc(matchNote)}</p></div>` : "";
    const hl = r.home.logo || tinfo(h).logo, al = r.away.logo || tinfo(a).logo;
    const info = mt ? (mt.status === "played"
      ? `<div class="score-big">${mt.hg} - ${mt.ag}</div><div style="text-align:center"><span class="pill">${t("an.actual")}</span></div>`
      : `<div style="text-align:center"><span class="pill">${t("an.kickoff", { t: esc(fmtDate(mt.date) + (mt.time ? " " + mt.time : "")) })}</span></div>`) : "";
    view.innerHTML = `
      <div class="hero">
        <div class="names"><div class="side">${crest(r.home.name, hl, 48)}<b>${esc(r.home.name)}</b><small>${t("an.host")}</small></div><div class="side">${crest(r.away.name, al, 48)}<b>${esc(r.away.name)}</b><small>${t("an.guest")}</small></div></div>
        ${info}
        ${scorersHtml}
        ${window.smmCongrats ? window.smmCongrats(r) : ""}
        <div class="strip" role="img" aria-label="${esc(r.home.name)} ${pc.home}% / ${t("an.draw")} ${pc.draw}% / ${esc(r.away.name)} ${pc.away}%">
          <div class="h" style="flex-basis:${pc.home}%">${pc.home}%</div>
          <div class="d" style="flex-basis:${pc.draw}%">${pc.draw}%</div>
          <div class="a" style="flex-basis:${pc.away}%">${pc.away}%</div></div>
        <div class="legend"><span>${t("an.win", { team: esc(r.home.name) })}</span><span>${t("an.draw")}</span><span>${t("an.win", { team: esc(r.away.name) })}</span></div>
        <div class="kpis">
          <div class="kpi"><b>${ms.home} - ${ms.away}</b><span>${t("an.likely", { p: pct(ms.p) })}</span></div>
          <div class="kpi"><b>${p.expected_goals.home} - ${p.expected_goals.away}</b><span>${t("an.xg")}</span></div>
          <div class="kpi"><b>${pct(p.p_over25)}</b><span>${t("an.over25")}</span></div>
          <div class="kpi"><b>${pct(p.p_btts)}</b><span>${t("an.btts")}</span></div>
        </div>
      </div>
      <div class="row3" style="margin-top:12px">
        <button type="button" class="btn ghost" id="fav">${isF ? t("an.unfav") : t("an.fav")}</button>
        <button type="button" class="btn ghost" id="share">${t("share.btn")}</button>
        <a class="btn ghost" href="#/analyze">${t("an.another")}</a></div>

      <h2>${t("an.confidence")} <span class="chip c${lvl}">${t("level." + c.level)}</span></h2>
      ${c.reasons.length ? list(c.reasons.map(x => esc(reasonText("conf.", x)))) : `<p class="muted">${t("conf.none")}</p>`}

      <h2>${t("an.why")}</h2>${list(r.reasons.map(x => esc(reasonText("reason.", x))))}
      <h2>${t("an.matrix")}</h2>${matrixTable(r)}
      ${window.smmMarkets ? window.smmMarkets(r) : ""}

      <h2>${t("an.form", { n: r.form.home.length })}</h2>
      <div>${esc(r.home.name)}${formRow(r.form.home)}</div>
      <div style="margin-top:8px">${esc(r.away.name)}${formRow(r.form.away)}</div>
      <p class="cap">${t("an.form_cap")}</p>

      <h2>${t("an.attdef")}</h2>
      <table class="cmp"><tr><th></th><th>${esc(r.home.name)}</th><th>${esc(r.away.name)}</th></tr>
        <tr><td>${t("an.gf")}</td><td>${cell(fs.home.avg_gf)}</td><td>${cell(fs.away.avg_gf)}</td></tr>
        <tr><td>${t("an.ga")}</td><td>${cell(fs.home.avg_ga)}</td><td>${cell(fs.away.avg_ga)}</td></tr>
        <tr><td>${t("an.cs")}</td><td>${fs.home.clean_sheets}</td><td>${fs.away.clean_sheets}</td></tr>
        <tr><td>${t("an.fts")}</td><td>${fs.home.failed_to_score}</td><td>${fs.away.failed_to_score}</td></tr>
        <tr><td>${t("an.at_home")}</td><td>${vs.home_at_home.w}-${vs.home_at_home.d}-${vs.home_at_home.l}</td><td>—</td></tr>
        <tr><td>${t("an.away_away")}</td><td>—</td><td>${vs.away_away.w}-${vs.away_away.d}-${vs.away_away.l}</td></tr></table>

      ${r.stats ? `<h2>${t("stat.title")}</h2>${statsTable(r)}` : ""}

      <h2>${t("an.h2h")}</h2>
      ${hh.count ? `<p class="muted">${t("an.h2h_sum", { n: hh.count, a: esc(r.home.name), wa: hh.wins_a, d: hh.draws, b: esc(r.away.name), wb: hh.wins_b })}</p>` +
        hh.matches.map(m => `<div class="res"><span class="muted">${fmtDate(m.date)}</span><span>${esc(tname(m.home))} ${t("res.home_vs")} ${esc(tname(m.away))}</span><b>${m.hg} - ${m.ag}</b></div>`).join("")
        : `<p class="muted">${t("an.h2h_none")}</p>`}
      <p class="cap">${t("an.h2h_cap")}</p>
      ${contextBlock(r)}
      <h2>${t("an.missing")}</h2>${list(r.missing_data.map(x => esc(reasonText("missing.", x))))}
      <p class="disc">${t("disclaimer")}${r.data_kind === "demo" ? " " + t("disclaimer.demo") : ""}</p>`;
    document.getElementById("fav").onclick = async () => { await favs.toggle(h, a); pageAnalysis(h, a, mid); };
    document.getElementById("share").onclick = () => shareAnalysis(r);
  }

  async function pageTeams(q) {
    q = (q || "").trim();
    const items = q ? teamsOf().filter(x => (x.name + " " + (x._en || "")).toLowerCase().indexOf(q.toLowerCase()) >= 0) : teamsOf();
    view.innerHTML = `<h1>${t("teams.title")}</h1><input type="search" id="q" placeholder="${t("teams.search")}" value="${esc(q)}" aria-label="${t("teams.search")}">
      <div id="tl">${items.length ? items.map(x => `<a class="tl" href="#/team/${esc(x.id)}"><span class="nm">${crest(x.name, x.logo)}<span>${esc(x.name)}</span></span><span class="muted">${t("teams.view")}</span></a>`).join("") : `<p class="empty">${t("teams.none")}</p>`}</div>`;
    const inp = document.getElementById("q");
    inp.oninput = () => { const v = inp.value; pageTeams(v).then(() => { const n = document.getElementById("q"); n.focus(); n.setSelectionRange(v.length, v.length); }); };
  }

  async function pageTeam(id) {
    let d;
    try { d = await api.team(id); } catch (e) { view.innerHTML = `<p class="err">${esc(errText(e))}</p>`; return; }
    const s = d.summary, st = d.strength, on = (await follows.list()).includes(id);
    const info = tinfo(id) || {};
    const ws = (d.team && d.team.weekly_schedule) || info.weekly_schedule || null;
    const wsHtml = ws ? `<div class="card" style="padding:10px 12px;margin:10px 0"><b>${esc(lang === "en" ? (ws.label_en || "Weekly schedule") : "الجدولة الأسبوعية الثابتة")}</b><div class="cap" style="margin-top:4px">${esc(lang === "en" ? (ws.label_en || "") : (ws.label_ar || ""))}</div></div>` : "";
    const sr = d.stats ? `<h2>${t("stat.title")}</h2><table class="cmp"><tr><td>${t("stat.possession")}</td><td>${cell(d.stats.possession)}%</td></tr><tr><td>${t("stat.shots")}</td><td>${cell(d.stats.shots)}</td></tr><tr><td>${t("stat.shots_on")}</td><td>${cell(d.stats.shots_on)}</td></tr><tr><td>${t("stat.corners")}</td><td>${cell(d.stats.corners)}</td></tr></table><p class="cap">${t("stat.cap")}</p>` : `<p class="cap">${t("stat.none")}</p>`;
    view.innerHTML = `<div class="team-head">${crest(d.team.name, d.team.logo || info.logo, 52)}<h1>${esc(d.team.name)}</h1><button type="button" class="star ${on ? "on" : ""}" id="fol">${on ? "★ " + t("follow.unfollow") : "☆ " + t("follow.follow")}</button></div>
      ${wsHtml}
      <table class="cmp"><tr><th></th><th>${t("team.last10")}</th><th>${t("team.home")}</th><th>${t("team.away")}</th></tr>
        <tr><td>${t("team.wdl")}</td><td>${s.w}-${s.d}-${s.l}</td><td>${d.home.w}-${d.home.d}-${d.home.l}</td><td>${d.away.w}-${d.away.d}-${d.away.l}</td></tr>
        <tr><td>${t("an.gf")}</td><td>${cell(s.avg_gf)}</td><td>${cell(d.home.avg_gf)}</td><td>${cell(d.away.avg_gf)}</td></tr>
        <tr><td>${t("an.ga")}</td><td>${cell(s.avg_ga)}</td><td>${cell(d.home.avg_ga)}</td><td>${cell(d.away.avg_ga)}</td></tr></table>
      <p class="cap">${t("team.strength", { att: st.attack.toFixed(2), def: st.defense.toFixed(2) })}</p>
      <h2>${t("team.results")}</h2>${formRow(d.last_results)}${resultsList(d.last_results)}
      <h2>${t("team.upcoming")}</h2>${(d.upcoming && d.upcoming.length ? d.upcoming : buildWeeklyUpcoming(null, id)).length ? (d.upcoming && d.upcoming.length ? d.upcoming : buildWeeklyUpcoming(null, id)).map(matchCard).join("") : `<p class="muted">${t("team.no_upcoming")}</p>`}
      ${sr}`;
    document.getElementById("fol").onclick = async () => { await follows.toggle(id); pageTeam(id); };
  }

  async function accountBlock() {
    if (mode !== "api") return `<p class="cap">${t("acct.needs_server")}</p>`;
    if (USER) return `<div class="tl"><span>${esc(USER.email)}</span><button type="button" class="btn ghost" id="logout" style="width:auto;padding:6px 14px">${t("acct.logout")}</button></div>
      <button type="button" class="btn ghost" id="delacct" style="margin-top:10px;color:var(--red)">${t("acct.delete")}</button>`;
    return `<div class="pick"><p class="muted">${t("acct.intro")}</p>
      <input type="email" id="em" placeholder="${t("acct.email")}" autocomplete="email" aria-label="${t("acct.email")}">
      <input type="password" id="pw" placeholder="${t("acct.password")}" autocomplete="current-password" aria-label="${t("acct.password")}">
      <div class="row2"><button type="button" class="btn" id="login">${t("acct.login")}</button><button type="button" class="btn ghost" id="register">${t("acct.register")}</button></div>
      <p class="err" id="acctErr"></p></div>`;
  }

  async function authDo(kind) {
    const email = document.getElementById("em").value, password = document.getElementById("pw").value;
    try {
      const r = await call("POST", "/api/auth/" + kind, { email, password });
      TOKEN = r.token; USER = r.user;
      try { localStorage.setItem("smm.token", TOKEN); } catch (e) { }
      await call("POST", "/api/sync", { favorites: store.read("smm.fav"), history: store.read("smm.hist"), teams: store.read("smm.follow") });   // ينقل ما حُفظ على الجهاز
      pageSaved();
    } catch (e) { document.getElementById("acctErr").textContent = errText(e); }
  }

  async function pageSaved() {
    const f = await favs.list(), h = await hist.list(), fl = await follows.list();
    const link = x => `<a class="tl" href="#/analyze/${esc(x.home)}/${esc(x.away)}"><span class="nm">${crest(tname(x.home), tinfo(x.home).logo, 22)}${crest(tname(x.away), tinfo(x.away).logo, 22)}<span>${esc(tname(x.home))} ${t("res.home_vs")} ${esc(tname(x.away))}</span></span><span class="muted">${x.p ? x.p.join("/") + "% • " + x.t : t("saved.analysis")}</span></a>`;
    const tl = id => `<a class="tl" href="#/team/${esc(id)}"><span class="nm">${crest(tname(id), tinfo(id).logo, 24)}<span>${esc(tname(id))}</span></span><span class="muted">★</span></a>`;
    view.innerHTML = `<h1>${t("saved.title")}</h1>
      <h2>${t("acct.title")}</h2>${await accountBlock()}
      ${fl.length ? `<h2>${t("follow.unfollow")}</h2>${fl.map(tl).join("")}` : ""}
      <h2>${t("saved.fav")}</h2>${f.length ? f.map(link).join("") : `<p class="muted">${t("saved.fav_empty")}</p>`}
      <h2>${t("saved.hist")}</h2>
      ${h.length ? h.map(link).join("") + (logged() ? "" : `<button type="button" class="btn ghost" id="clr" style="margin-top:12px">${t("saved.clear")}</button>`) : `<p class="muted">${t("saved.hist_empty")}</p>`}
      <p class="cap">${logged() ? t("saved.cap_server") : t("saved.cap_local")}</p>
      <a class="tl" href="#/quality" style="margin-top:14px"><span>${t("saved.quality")}</span><span class="muted">›</span></a>
      <a class="tl" href="#/press"><span>${t("saved.press")}</span><span class="muted">›</span></a>
      <a class="tl" href="#/about"><span>${t("saved.about")}</span><span class="muted">›</span></a>
      <p class="cap"><a href="/privacy.html" target="_blank" rel="noopener">${t("legal.privacy")}</a> • <a href="/terms.html" target="_blank" rel="noopener">${t("legal.terms")}</a></p>`;
    const g = id => document.getElementById(id);
    if (g("delacct")) g("delacct").onclick = async () => {
      const pw = prompt(t("acct.delete_prompt"));
      if (!pw) return;
      try {
        await call("POST", "/api/auth/delete", { password: pw });
        TOKEN = null; USER = null; try { localStorage.removeItem("smm.token"); } catch (e) { }
        alert(t("acct.deleted")); pageSaved();
      } catch (e) { alert(errText(e)); }
    };
    if (g("clr")) g("clr").onclick = () => { hist.clear(); pageSaved(); };
    if (g("login")) { g("login").onclick = () => authDo("login"); g("register").onclick = () => authDo("register"); }
    if (g("logout")) g("logout").onclick = async () => {
      try { await call("POST", "/api/auth/logout", {}); } catch (e) { }
      TOKEN = null; USER = null; try { localStorage.removeItem("smm.token"); } catch (e) { }
      pageSaved();
    };
  }

  async function pageQuality() {
    let q = null;
    try { q = await api.quality(); } catch (e) { q = null; }
    if (!q || typeof q !== "object") {
      q = { available: false, reason: "يُستكمل التقييم التفصيلي للبطولة عند توفر عينة اختبار رجعي كافية، بينما يستمر التتبع الفعلي من المباريات والأرشيف." };
    }
    let led = null;
    try { const r = await fetch("data/ledger.json", { cache: "no-cache" }); if (r.ok) led = await r.json(); } catch (e) { }
    if (!led && typeof window !== "undefined" && window.__LEDGER_DATA__) led = window.__LEDGER_DATA__;
    const sm = (led && led.summary) || null;
    const baseU = (sm && sm.baseline_uniform) || { brier: 0.6667, log_loss: 1.0986 };
    const fmtAcc = v => (typeof v === "number" ? pct(v) : "-");
    const fmtVal = v => (typeof v === "number" ? v.toFixed(4) : "-");
    const metricRows = sm ? [
      { key: "final_all", label: "النموذج النهائي الكلي (final_all)", obj: sm.final_all },
      { key: "model_all", label: "النموذج الإحصائي الكلي (model_all)", obj: sm.model_all },
      { key: "final_with_market", label: "النهائي مع السوق (final_with_market)", obj: sm.final_with_market },
      { key: "market_only", label: "السوق فقط (market_only)", obj: sm.market_only }
    ].filter(x => x.obj) : [];

    const breakdownHtml = metricRows.length ? `<section class="card" style="margin-top:16px;border:1px solid rgba(56,189,248,0.45)">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <h2 style="margin:0">عداد السجل الفعلي (ledger.json)</h2>
        <span style="font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,0.14);font-weight:700">تتبع مباشر</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:12px 0 14px">
        <div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);text-align:center">
          <div style="font-size:26px;font-weight:800;line-height:1.1">${sm.settled ?? 0}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">مباراة منتهية</div>
        </div>
        <div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);text-align:center">
          <div style="font-size:26px;font-weight:800;line-height:1.1">${sm.logged ?? 0}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">توقع مسجّل</div>
        </div>
        <div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);text-align:center">
          <div style="font-size:26px;font-weight:800;line-height:1.1">${sm.pending ?? 0}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">مباراة معلّقة</div>
        </div>
        <div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);text-align:center">
          <div style="font-size:22px;font-weight:800;line-height:1.1">${fmtAcc(sm.final_all && sm.final_all.accuracy)}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">دقة النموذج النهائي</div>
        </div>
      </div>
      <h2>تفصيل مقاييس السجل (ledger.json)</h2>
      <p class="muted">مقارنة الأداء الفعلي للمباريات المنتهية (<b>${sm.settled || 0}</b> من أصل <b>${sm.logged || 0}</b>) مقابل خط الأساس الموحد (Brier: <b>${baseU.brier}</b> · Log Loss: <b>${baseU.log_loss}</b>).</p>
      <table class="cmp">
        <tr><th>المؤشر</th><th>العينة</th><th>Brier</th><th>Log Loss</th><th>الدقة</th></tr>
        ${metricRows.map(r => `<tr><td>${r.label}</td><td>${r.obj.n ?? "-"}</td><td>${fmtVal(r.obj.brier)}</td><td>${fmtVal(r.obj.log_loss)}</td><td>${fmtAcc(r.obj.accuracy)}</td></tr>`).join("")}
      </table>
    </section>` : "";

    const tuningHtml = `<section class="card" style="margin-top:16px">
      <h2>ضبط المعاملات وقراءة نتائج tune_model.py</h2>
      <p class="muted">يختبر <code>tune_model.py</code> مجموعات المعاملات على الأرشيف والمباريات المنتهية لاختيار التوليفة الأقل خطأً دون المساس بالتوقعات المسجّلة مسبقاً.</p>
      <ul class="muted">
        <li><b>half_life (عمر النصف الزمني):</b> يحدد سرعة تلاشي وزن المباريات الأقدم؛ قيمة أصغر تجعل النموذج أسرع استجابةً للشكل الحديث، وقيمة أكبر تمنح استقراراً أطول عبر الموسم.</li>
        <li><b>k (معامل الحساسية / الانحدار):</b> يتحكم في حدة تحويل الفارق إلى احتمالات؛ رفع <code>k</code> يزيد ثقة الترجيح عند وضوح الفوارق، وخفضه يجعل الاحتمالات أكثر تحفظاً لتفادي الثقة الزائدة.</li>
        <li><b>قراءة النتائج:</b> ابحث عن انخفاض <b>Brier</b> و<b>Log Loss</b> مع الحفاظ على <b>Accuracy</b> مستقرة أو أعلى، وتأكد أن التحسن لا يأتي على حساب المعايرة (تطابق الاحتمالات المتوقعة مع النسب الفعلية).</li>
      </ul>
    </section>`;

    const learnHtml = `<section class="card" style="margin-top:16px">
      <h2>التعلّم من الأرشيف والمباريات</h2>
      <p class="muted">يعتمد التعلّم على سجل التوقعات قبل المباريات (<code>ledger.json</code>) ومطابقة النتائج الفعلية لتقييم المعايرة وضبط معاملات النموذج (<code>half_life</code> و<code>k</code>) دون تعديل التوقعات السابقة.</p>
      ${sm ? `<p class="cap">السجل الحالي: <b>${sm.logged || 0}</b> توقع مسجّل · <b>${sm.settled || 0}</b> مباراة منتهية · <b>${sm.pending || 0}</b> معلّقة.</p>` : ""}
    </section>`;

    if (!q.available) {
      view.innerHTML = `<h1>${t("q.title")}</h1>
        <p class="empty">${t("q.unavailable")}</p>
        <p class="cap">${esc(q.reason || "يُستكمل التقييم التفصيلي للبطولة عند توفر عينة اختبار رجعي كافية، بينما يستمر التتبع الفعلي من المباريات والأرشيف.")}</p>
        ${breakdownHtml}
        ${tuningHtml}
        ${learnHtml}`;
      return;
    }

    const better = q.model && q.baseline ? (q.model.brier < q.baseline.brier) : false;
    view.innerHTML = `<h1>${t("q.title")}</h1>
      <p class="muted">${q.data_kind === "demo" ? t("q.note_demo") : t("q.note_real")}</p>
      <h2>${t("q.tested", { n: q.tested_matches })}</h2>
      <table class="cmp"><tr><th></th><th>${t("q.model")}</th><th>${t("q.baseline")}</th></tr>
      <tr><td>${t("q.brier")}</td><td>${q.model.brier}</td><td>${q.baseline.brier}</td></tr>
      <tr><td>${t("q.logloss")}</td><td>${q.model.log_loss}</td><td>${q.baseline.log_loss}</td></tr>
      <tr><td>${t("q.acc")}</td><td>${pct(q.model.accuracy)}</td><td>${pct(q.baseline.accuracy)}</td></tr></table>
      <p class="cap">${t("q.explain", { u: q.uniform_brier })} ${better ? t("q.better") : t("q.notbetter")}</p>
      <h2>${t("q.calib")}</h2>
      <table class="cmp"><tr><th>${t("q.range")}</th><th>${t("q.count")}</th><th>${t("q.pred")}</th><th>${t("q.obs")}</th></tr>
      ${q.calibration.map(b => `<tr><td>${b.range}</td><td>${b.count}</td><td>${pct(b.predicted)}</td><td>${pct(b.observed)}</td></tr>`).join("")}</table>
      <p class="cap">${t("q.calib_cap", { e: pct(q.calibration_error) })}</p>
      ${breakdownHtml}
      ${tuningHtml}
      ${learnHtml}`;
  }

  // ---------- الصحافة ومن نحن ----------
  async function pagePress() {
    let d = { items: [] };
    try { const r = await fetch("data/news.json", { cache: "no-cache" }); if (r.ok) d = await r.json(); } catch (e) { }
    let cur = "ar"; try { cur = localStorage.getItem("smm.lang") || document.documentElement.lang || "ar"; } catch (e) { }
    const all = (d.items || []).filter(x => /^https?:\/\//.test(x.link || ""));
    const when = x => { const dt = new Date(x.date); return isNaN(dt) ? "" : " • " + dt.toLocaleDateString(cur); };
    const row = x => `<a class="tl" href="${esc(x.link)}" target="_blank" rel="noopener"><span class="nm"><span>${x.pred ? "⭐ " : ""}${esc(x.title)}</span></span><span class="muted">${esc(x.source)}${when(x)}</span></a>`;
    const byPred = (a, b) => (b.pred ? 1 : 0) - (a.pred ? 1 : 0);
    const mine = all.filter(x => x.lang === cur).sort(byPred);
    const others = all.filter(x => x.lang !== cur).sort(byPred).slice(0, 30);
    view.innerHTML = `<h1>${t("press.title")}</h1>
      <p class="cap">${t("press.note")}</p>
      <h2>${t("press.mine")}</h2>${mine.length ? mine.map(row).join("") : `<p class="muted">${t("press.empty")}</p>`}
      ${others.length ? `<h2>${t("press.other")}</h2>${others.map(row).join("")}` : ""}`;
  }

  async function pageAbout() {
    view.innerHTML = `<h1>${t("about.title")}</h1>
      <img class="about-img" src="icons/about.jpg" alt="P.F.I Berra VIP" width="420" height="554" loading="lazy" decoding="async">
      <h2>${t("about.hello")}</h2>
      <p>${t("about.p1")}</p><p>${t("about.p2")}</p><p>${t("about.p3")}</p>
      <p><b>${t("about.sign")}</b></p>
      <h2>${t("about.disc_title")}</h2><p class="cap">${t("about.disc")}</p>`;
  }

  // ---------- التوجيه ----------
  const routes = [
    [/^#\/analyze\/([\w-]+)\/([\w-]+)(?:\/([\w-]+))?$/, "analyze", m => pageAnalysis(m[1], m[2], m[3])],
    [/^#\/analyze$/, "analyze", () => pageAnalyzeForm()],
    [/^#\/team\/([\w-]+)$/, "teams", m => pageTeam(m[1])],
    [/^#\/teams$/, "teams", () => pageTeams()],
    [/^#\/leagues$/, "leagues", () => { if (typeof renderSportsHub === "function") { try { renderSportsHub(view, { sport: "", section: "", country: "" }); } catch (err) { view.innerHTML = "<div class=\"card\" style=\"padding:14px\">⚠️ " + String(err && err.message || err) + "</div>"; } } if (typeof window.SMM_RENDER_LEAGUES === "function") { window.SMM_RENDER_LEAGUES(); } }],
        [/^#\/standings$/, "standings", () => pageStandings()],
    [/^#\/saved$/, "saved", () => pageSaved()],
    [/^#\/quality$/, "saved", () => pageQuality()],
    [/^#\/press$/, "saved", () => pagePress()],
    [/^#\/news$/, "saved", () => (window.smmNews || (() => {}))(view, api)],
    [/^#\/watch$/, "saved", () => (window.smmWatch || (() => {}))(view, api)],
    [/^#\/pronostics$/, "pronostics", () => { if (window.smmPronostics) window.smmPronostics(view, api); }],
    [/^#\/my-team$/, "my-team", () => { if (window.smmMyTeam) window.smmMyTeam(view, api); }],
    [/^#\/today$/, "home", () => (window.smmToday || (() => {}))(view)],
    [/^#\/about$/, "saved", () => pageAbout()],
    [/^#?\/?$/, "home", () => pageHome()]
  ];

  async function route() {
    const hash = location.hash || "#/";
    for (const [re, tab, fn] of routes) {
      const m = hash.match(re);
      if (m) {
        document.querySelectorAll(".bar a").forEach(a => a.classList.toggle("on", a.dataset.tab === tab));
        view.innerHTML = skel();
        try { await fn(m); } catch (e) { view.innerHTML = `<p class="err">${esc(errText(e))}</p>`; }
        window.scrollTo(0, 0);
        return;
      }
    }
    location.hash = "#/";
  }

  function pickLang() {
    let saved = null; try { saved = localStorage.getItem("smm.lang"); } catch (e) { }
    if (saved && LANGS.some(l => l.code === saved)) return saved;
    const nav = (navigator.language || "ar").slice(0, 2).toLowerCase();
    return LANGS.some(l => l.code === nav) ? nav : "ar";
  }

  async function init() {
    try {
      initTheme();
      LANGS = window.SMM_LANGS || await jget("locales/languages.json");
      EN = window.SMM_LOCALES ? window.SMM_LOCALES.en : await jget("locales/en.json");
      const sel = document.getElementById("langSel");
      sel.innerHTML = LANGS.map(l => `<option value="${l.code}">${esc(l.name)}</option>`).join("");
      lang = pickLang(); sel.value = lang;
      await setLang(lang);
      sel.onchange = async () => { await setLang(sel.value); TEAMS = await api.teams(); route(); };
      await detect();
      try { TNAMES = window.SMM_TEAMS || await jget("locales/teams.json"); } catch (e) { }
      TEAMS = await api.teams();
      META = await api.meta();
      LEAGUES = await api.leagues();
      window.LEAGUES = LEAGUES;
      let savedL = null; try { savedL = localStorage.getItem("smm.league"); } catch (e) { }
      LEAGUE = LEAGUES.some(l => l.code === savedL) ? savedL : null;
      fillLeagueSel();
      if (!LEAGUE && LEAGUES[0]) LEAGUE = LEAGUES[0].code;       // أول بطولة بعد الترتيب الأبجدي
      window.LEAGUE = LEAGUE;
      const ls = document.getElementById("leagueSel"); ls.value = LEAGUE || "";
      ls.onchange = async () => { LEAGUE = ls.value; window.LEAGUE = LEAGUE; window.SMM_LEAGUE = LEAGUE; try { localStorage.setItem("smm.league", LEAGUE); } catch (e) { } TEAMS = await api.teams(); paintBanner(); if (location.hash && location.hash !== "#/") location.hash = "#/"; else route(); };
      if (mode === "api" && TOKEN) {
        try { USER = (await get("/api/me")).user; } catch (e) { TOKEN = null; try { localStorage.removeItem("smm.token"); } catch (x) { } }
      }
      paintBanner();
      window.addEventListener("hashchange", route);
      await route();
      if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
    } catch (e) {
      view.innerHTML = `<p class="err">${esc(DICT["err.load"] || "تعذّر تحميل البيانات / Could not load data")}<br><small>${esc(e && (e.message || e.code) || "")}</small></p>`;
    }
  }
  init();
})();


/* ===== قوائم مخصصة (بطولات + لغة) ===== */
(function () {
  function enhance(id) {
    var sel = document.getElementById(id);
    if (!sel || sel.dataset.dd) return;
    sel.dataset.dd = "1";
    var wrap = document.createElement("div"); wrap.className = "dd";
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "ddbtn";
    var panel = document.createElement("div"); panel.className = "ddpanel"; panel.hidden = true;
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(btn); document.body.appendChild(panel); wrap.appendChild(sel);
    sel.classList.add("ddnative");
    function label() {
      var o = sel.options[sel.selectedIndex], t = o ? o.textContent : "";
      if (btn.dataset.t !== t) {
        btn.dataset.t = t;
        btn.innerHTML = '<span class="ddtx"></span><span class="ddar">▾</span>';
        btn.firstChild.textContent = t;
      }
      wrap.hidden = sel.hidden;
    }
    function close() { panel.hidden = true; btn.classList.remove("open"); document.documentElement.classList.remove("ddlock"); }
    function build() {
      panel.innerHTML = "";
      var cur = sel.value;
      function item(o) {
        var b = document.createElement("button"); b.type = "button";
        b.className = "dditem" + (o.value === cur ? " on" : "");
        b.textContent = o.textContent;
        b.onclick = function () { sel.value = o.value; sel.dispatchEvent(new Event("change")); close(); label(); };
        return b;
      }
      Array.prototype.forEach.call(sel.children, function (c) {
        if (c.tagName === "OPTGROUP") {
          var h = document.createElement("div"); h.className = "ddgrp"; h.textContent = c.label;
          panel.appendChild(h);
          Array.prototype.forEach.call(c.children, function (o) { panel.appendChild(item(o)); });
        } else panel.appendChild(item(c));
      });
      label();
    }
    btn.onclick = function (e) {
      e.stopPropagation();
      if (panel.hidden) {
        build(); var r = btn.getBoundingClientRect(); panel.style.top = (r.bottom + 8) + "px"; panel.style.maxHeight = (window.innerHeight - r.bottom - 90) + "px"; panel.hidden = false; btn.classList.add("open"); document.documentElement.classList.add("ddlock");
        var on = panel.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
      } else close();
    };
    document.addEventListener("click", function (e) { if (!wrap.contains(e.target) && !panel.contains(e.target)) close(); }); window.addEventListener("resize", close);
    new MutationObserver(build).observe(sel, { childList: true, subtree: true });
    new MutationObserver(label).observe(sel, { attributes: true, attributeFilter: ["hidden"] });
    setInterval(label, 600);
    build();
  }
  function init() { enhance("leagueSel"); enhance("langSel"); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* ===== SiiMatchMind Leagues Hub & World Cup (Hardened) ===== */
(function () {
  const CATS = [
    { key: "men", ico: "⚽", ar: "دوري الرجال", en: "Men's Leagues", img: "icons/leagues/men.webp" },
    { key: "women", ico: "👩", ar: "دوري السيدات", en: "Women's Leagues", img: "icons/leagues/women.webp" },
    { key: "para", ico: "♿", ar: "دوري المعاقين", en: "Para Football", img: "icons/leagues/para.webp" },
    { key: "youth", ico: "🌟", ar: "دوري الشباب", en: "Youth Leagues", img: "icons/leagues/youth.webp" },
    { key: "wc", ico: "🏆", ar: "كأس العالم", en: "World Cup", img: "icons/leagues/wc.webp" },
    { key: "other", ico: "🏅", ar: "رياضات أخرى", en: "Other Sports", img: "icons/leagues/other.webp" }
  ];
  const ALLOWED_CATS = new Set(CATS.map(c => c.key));
  const escSafe = (v) => (typeof esc === "function" ? esc(String(v ?? "")) : String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])));
  const validCode = (c) => /^[A-Za-z0-9_.-]{1,64}$/.test(String(c || ""));

  const COUNTRY_FLAGS = [
    { keys: ["morocco", "botola", "ma-a10", "maroc"], cc: "ma", flag: "🇲🇦", ar: "المغرب", en: "Morocco" },
    { keys: ["egypt"], cc: "eg", flag: "🇪🇬", ar: "مصر", en: "Egypt" },
    { keys: ["saudi", "roshn"], cc: "sa", flag: "🇸🇦", ar: "السعودية", en: "Saudi Arabia" },
    { keys: ["tunisia"], cc: "tn", flag: "🇹🇳", ar: "تونس", en: "Tunisia" },
    { keys: ["qatar"], cc: "qa", flag: "🇶🇦", ar: "قطر", en: "Qatar" },
    { keys: ["united arab emirates", "uae"], cc: "ae", flag: "🇦🇪", ar: "الإمارات", en: "UAE" },
    { keys: ["iraq"], cc: "iq", flag: "🇮🇶", ar: "العراق", en: "Iraq" },
    { keys: ["kuwait"], cc: "kw", flag: "🇰🇼", ar: "الكويت", en: "Kuwait" },
    { keys: ["bahrain"], cc: "bh", flag: "🇧🇭", ar: "البحرين", en: "Bahrain" },
    { keys: ["oman"], cc: "om", flag: "🇴🇲", ar: "عُمان", en: "Oman" },
    { keys: ["lebanon"], cc: "lb", flag: "🇱🇧", ar: "لبنان", en: "Lebanon" },
    { keys: ["sudan"], cc: "sd", flag: "🇸🇩", ar: "السودان", en: "Sudan" },
    { keys: ["libya"], cc: "ly", flag: "🇱🇾", ar: "ليبيا", en: "Libya" },
    { keys: ["mauritania"], cc: "mr", flag: "🇲🇷", ar: "موريتانيا", en: "Mauritania" },
    { keys: ["spain", "laliga", "la liga", "segunda", "asobal", "hl343", "\bpd\b"], cc: "es", flag: "🇪🇸", ar: "إسبانيا", en: "Spain" },
    { keys: ["england", "championship", "hl352", "\bpl\b", "\belc\b", "fa women"], cc: "gb-eng", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", ar: "إنجلترا", en: "England" },
    { keys: ["united kingdom", "britain", "wbbl", "elite league"], cc: "gb", flag: "🇬🇧", ar: "بريطانيا", en: "United Kingdom" },
    { keys: ["italy", "serie a", "serie b", "superlega", "hl344", "\bsa\b"], cc: "it", flag: "🇮🇹", ar: "إيطاليا", en: "Italy" },
    { keys: ["germany", "bundesliga", "hl345", "\bbl1\b", "\bdel\b"], cc: "de", flag: "🇩🇪", ar: "ألمانيا", en: "Germany" },
    { keys: ["france", "ligue 1", "ligue 2", "coupe de france", "starligue", "top 14", "hl346", "\bfl1\b"], cc: "fr", flag: "🇫🇷", ar: "فرنسا", en: "France" },
    { keys: ["portugal", "primeira", "liga portugal", "proliga", "\bppl\b"], cc: "pt", flag: "🇵🇹", ar: "البرتغال", en: "Portugal" },
    { keys: ["netherlands", "eredivisie", "eerste divisie", "\bded\b"], cc: "nl", flag: "🇳🇱", ar: "هولندا", en: "Netherlands" },
    { keys: ["brazil", "brasileir", "carioca", "pernambucano", "paraense", "superliga", "\bbsa\b"], cc: "br", flag: "🇧🇷", ar: "البرازيل", en: "Brazil" },
    { keys: ["argentina", "liga profesional", "primera c", "torneo federal"], cc: "ar", flag: "🇦🇷", ar: "الأرجنتين", en: "Argentina" },
    { keys: ["turkey", "sper lig", "super lig", "1. lig", "kbsl", "efeler", "sultanlar"], cc: "tr", flag: "🇹🇷", ar: "تركيا", en: "Turkey" },
    { keys: ["usa", "nba", "nhl", "ncaa", "ahl", "echl", "ushl"], cc: "us", flag: "🇺🇸", ar: "أمريكا", en: "USA" },
    { keys: ["canada", "ohl", "whl", "qmjhl", "lnah"], cc: "ca", flag: "🇨🇦", ar: "كندا", en: "Canada" },
    { keys: ["mexico", "liga mx"], cc: "mx", flag: "🇲🇽", ar: "المكسيك", en: "Mexico" },
    { keys: ["russia", "khl", "vhl", "mhl"], cc: "ru", flag: "🇷🇺", ar: "روسيا", en: "Russia" },
    { keys: ["ukraine"], cc: "ua", flag: "🇺🇦", ar: "أوكرانيا", en: "Ukraine" },
    { keys: ["poland", "ekstraklasa", "plusliga", "tauron"], cc: "pl", flag: "🇵🇱", ar: "بولندا", en: "Poland" },
    { keys: ["belgium", "jupiler", "challenger pro"], cc: "be", flag: "🇧🇪", ar: "بلجيكا", en: "Belgium" },
    { keys: ["switzerland", "super league"], cc: "ch", flag: "🇨🇭", ar: "سويسرا", en: "Switzerland" },
    { keys: ["austria"], cc: "at", flag: "🇦🇹", ar: "النمسا", en: "Austria" },
    { keys: ["greece"], cc: "gr", flag: "🇬🇷", ar: "اليونان", en: "Greece" },
    { keys: ["scotland", "premiership"], cc: "gb-sct", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", ar: "اسكتلندا", en: "Scotland" },
    { keys: ["sweden", "allsvenskan", "sdhl", "elitserien", "handbollsligan"], cc: "se", flag: "🇸🇪", ar: "السويد", en: "Sweden" },
    { keys: ["norway", "eliteserien", "rema 1000"], cc: "no", flag: "🇳🇴", ar: "النرويج", en: "Norway" },
    { keys: ["denmark", "superliga", "metal ligaen", "volleyligaen"], cc: "dk", flag: "🇩🇰", ar: "الدنمارك", en: "Denmark" },
    { keys: ["finland", "liiga", "korisliiga", "mestaruusliiga"], cc: "fi", flag: "🇫🇮", ar: "فنلندا", en: "Finland" },
    { keys: ["czech"], cc: "cz", flag: "🇨🇿", ar: "التشيك", en: "Czech Republic" },
    { keys: ["croatia", "hnl"], cc: "hr", flag: "🇭🇷", ar: "كرواتيا", en: "Croatia" },
    { keys: ["serbia"], cc: "rs", flag: "🇷🇸", ar: "صربيا", en: "Serbia" },
    { keys: ["romania"], cc: "ro", flag: "🇷🇴", ar: "رومانيا", en: "Romania" },
    { keys: ["hungary"], cc: "hu", flag: "🇭🇺", ar: "المجر", en: "Hungary" },
    { keys: ["bulgaria"], cc: "bg", flag: "🇧🇬", ar: "بلغاريا", en: "Bulgaria" },
    { keys: ["slovakia"], cc: "sk", flag: "🇸🇰", ar: "سلوفاكيا", en: "Slovakia" },
    { keys: ["slovenia"], cc: "si", flag: "🇸🇮", ar: "سلوفينيا", en: "Slovenia" },
    { keys: ["japan", "sv league"], cc: "jp", flag: "🇯🇵", ar: "اليابان", en: "Japan" },
    { keys: ["south korea", "wkbl"], cc: "kr", flag: "🇰🇷", ar: "كوريا الجنوبية", en: "South Korea" },
    { keys: ["china", "wcba", "cvl"], cc: "cn", flag: "🇨🇳", ar: "الصين", en: "China" },
    { keys: ["australia", "wnbl"], cc: "au", flag: "🇦🇺", ar: "أستراليا", en: "Australia" },
    { keys: ["new zealand", "tauihi"], cc: "nz", flag: "🇳🇿", ar: "نيوزيلندا", en: "New Zealand" },
    { keys: ["india", "i-league", "indian super"], cc: "in", flag: "🇮🇳", ar: "الهند", en: "India" },
    { keys: ["indonesia", "liga 1", "liga 2"], cc: "id", flag: "🇮🇩", ar: "إندونيسيا", en: "Indonesia" },
    { keys: ["thailand", "thai league"], cc: "th", flag: "🇹🇭", ar: "تايلاند", en: "Thailand" },
    { keys: ["malaysia"], cc: "my", flag: "🇲🇾", ar: "ماليزيا", en: "Malaysia" },
    { keys: ["singapore"], cc: "sg", flag: "🇸🇬", ar: "سنغافورة", en: "Singapore" },
    { keys: ["uzbekistan"], cc: "uz", flag: "🇺🇿", ar: "أوزبكستان", en: "Uzbekistan" },
    { keys: ["kazakhstan"], cc: "kz", flag: "🇰🇿", ar: "كازاخستان", en: "Kazakhstan" },
    { keys: ["south africa"], cc: "za", flag: "🇿🇦", ar: "جنوب أفريقيا", en: "South Africa" },
    { keys: ["nigeria", "npfl"], cc: "ng", flag: "🇳🇬", ar: "نيجيريا", en: "Nigeria" },
    { keys: ["ghana"], cc: "gh", flag: "🇬🇭", ar: "غانا", en: "Ghana" },
    { keys: ["ivory coast"], cc: "ci", flag: "🇨🇮", ar: "ساحل العاج", en: "Ivory Coast" },
    { keys: ["cameroon"], cc: "cm", flag: "🇨🇲", ar: "الكاميرون", en: "Cameroon" },
    { keys: ["kenya"], cc: "ke", flag: "🇰🇪", ar: "كينيا", en: "Kenya" },
    { keys: ["tanzania"], cc: "tz", flag: "🇹🇿", ar: "تنزانيا", en: "Tanzania" },
    { keys: ["zambia"], cc: "zm", flag: "🇿🇲", ar: "زامبيا", en: "Zambia" },
    { keys: ["angola", "girabola"], cc: "ao", flag: "🇦🇴", ar: "أنغولا", en: "Angola" },
    { keys: ["ethiopia"], cc: "et", flag: "🇪🇹", ar: "إثيوبيا", en: "Ethiopia" },
    { keys: ["colombia"], cc: "co", flag: "🇨🇴", ar: "كولومبيا", en: "Colombia" },
    { keys: ["chile"], cc: "cl", flag: "🇨🇱", ar: "تشيلي", en: "Chile" },
    { keys: ["peru"], cc: "pe", flag: "🇵🇪", ar: "بيرو", en: "Peru" },
    { keys: ["paraguay"], cc: "py", flag: "🇵🇾", ar: "باراغواي", en: "Paraguay" },
    { keys: ["bolivia"], cc: "bo", flag: "🇧🇴", ar: "بوليفيا", en: "Bolivia" },
    { keys: ["venezuela"], cc: "ve", flag: "🇻🇪", ar: "فنزويلا", en: "Venezuela" },
    { keys: ["costa rica"], cc: "cr", flag: "🇨🇷", ar: "كوستاريكا", en: "Costa Rica" },
    { keys: ["jamaica"], cc: "jm", flag: "🇯🇲", ar: "جامايكا", en: "Jamaica" },
    { keys: ["andorra"], cc: "ad", flag: "🇦🇩", ar: "أندورا", en: "Andorra" },
    { keys: ["azerbaijan"], cc: "az", flag: "🇦🇿", ar: "أذربيجان", en: "Azerbaijan" },
    { keys: ["bosnia"], cc: "ba", flag: "🇧🇦", ar: "البوسنة والهرسك", en: "Bosnia & Herzegovina" },
    { keys: ["lithuania"], cc: "lt", flag: "🇱🇹", ar: "ليتوانيا", en: "Lithuania" },
    { keys: ["belarus"], cc: "by", flag: "🇧🇾", ar: "بيلاروسيا", en: "Belarus" },
    { keys: ["montenegro"], cc: "me", flag: "🇲🇪", ar: "الجبل الأسود", en: "Montenegro" },
    { keys: ["albania"], cc: "al", flag: "🇦🇱", ar: "ألبانيا", en: "Albania" },
    { keys: ["san marino"], cc: "sm", flag: "🇸🇲", ar: "سان مارينو", en: "San Marino" },
    { keys: ["malta"], cc: "mt", flag: "🇲🇹", ar: "مالطا", en: "Malta" },
    { keys: ["benin"], cc: "bj", flag: "🇧🇯", ar: "بنين", en: "Benin" },
    { keys: ["cyprus"], cc: "cy", flag: "🇨🇾", ar: "قبرص", en: "Cyprus" },
    { keys: ["latvia"], cc: "lv", flag: "🇱🇻", ar: "لاتفيا", en: "Latvia" },
    { keys: ["dominican"], cc: "do", flag: "🇩🇴", ar: "الدومينيكان", en: "Dominican Republic" }
  ];

  function detectCountry(l) {
    const hay = (String((l && l.code) || "") + " " + String((l && l.name) || "") + " " + String((l && l.country) || "")).toLowerCase();
    for (let i = 0; i < COUNTRY_FLAGS.length; i++) {
      const entry = COUNTRY_FLAGS[i];
      const matched = entry.keys.some(k => {
        if (k.startsWith("\\b")) {
          const cleanPat = k.slice(2, -2);
          return new RegExp("\\b" + cleanPat + "\\b", "i").test(hay);
        }
        return hay.includes(k);
      });
      if (matched) return entry;
    }
    return null;
  }

  function classifyLeague(l) {
    const code = String((l && l.code) || "");
    const name = String((l && l.name) || "").toLowerCase();
    const hay = (code + " " + name).toLowerCase();
    if (/\b(para[- ]?football|blind|amputee|cp[- ]?football|deaf|short[- ]?stature|powerchair|ibsa)\b|hlpara/i.test(hay)) return "para";
    if (code === "WC" || /\b(world[- ]?cup|fiba.*world cup|waff world cup)\b/i.test(hay)) return "wc";
    if (/(basketball|volleyball|handball|hockey|rugby|motorsport|formula-1|tennis|athletics|multi-sport|multi sport)/i.test(hay)) return "other";
    if (["hl12698","hl758174","hl775194","hl630524","hl960712","hl598186","hlnatU23","hlnatU20","hlnatU17"].includes(code) || /\bu(17|19|20|21|23)\b|youth|junior/i.test(hay)) return "youth";
    if (["hl38228","hl121626","hl55248","hl70566","hl119073","hl216938","hl595633","hlnatW"].includes(code) || /women|feminine|femenina|frauen|wsl|nwsl/i.test(hay)) return "women";
    return "men";
  }

  function selectLeagueCode(code) {
    if (!validCode(code)) return;
    const all = (Array.isArray(window.LEAGUES) && window.LEAGUES.length) ? window.LEAGUES : (Array.isArray(LEAGUES) ? LEAGUES : []);
    if (all.length && !all.some(l => l.code === code)) return;
    const ls = document.getElementById("leagueSel");
    if (ls && Array.from(ls.options).some(o => o.value === code)) {
      ls.value = code;
      ls.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      try { localStorage.setItem("smm.league", code); } catch (e) {}
      location.hash = "#/";
    }
  }

  function ensureHubStyles() {
    if (document.getElementById("smmCatDrillStyle")) return;
    const st = document.createElement("style");
    st.id = "smmCatDrillStyle";
    st.textContent = `
.smm-hub { display: grid; gap: 16px; padding: 6px 0 18px; }
.smm-hub-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.smm-hub-title { margin: 0; font-size: 1.22rem; font-weight: 800; }
.smm-hub-back {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 9px 15px; border-radius: 12px; cursor: pointer;
  border: 1px solid var(--line, rgba(255,255,255,0.18));
  background: var(--deep, #0b1220); color: inherit;
  font-size: 0.92rem; font-weight: 700;
}
.smm-hub-back:hover { border-color: var(--green, #22c55e); }
.smm-hub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(158px, 1fr));
  gap: 12px;
}
.smm-cat-card, .smm-lg-card {
  position: relative; overflow: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; min-height: 152px; padding: 14px 10px;
  border-radius: 16px; text-align: center; cursor: pointer; color: inherit;
  border: 1px solid var(--line, rgba(255,255,255,0.16));
  background: linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02));
  transition: transform 0.16s ease, border-color 0.16s ease;
}
.smm-cat-card:hover, .smm-lg-card:hover {
  transform: translateY(-2px);
  border-color: var(--green, #22c55e);
}
.smm-cat-thumb {
  width: 74px; height: 74px; border-radius: 14px; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.12);
}
.smm-cat-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.smm-lg-thumb {
  width: 68px; height: 68px; border-radius: 14px; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.14);
  padding: 4px;
}
.smm-lg-thumb img { width: 100%; height: 100%; object-fit: contain; border-radius: 10px; display: block; }
.smm-lg-thumb img.is-flag { object-fit: cover; }
.smm-cat-name, .smm-lg-name {
  font-size: 0.94rem; font-weight: 800; line-height: 1.32;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.smm-cat-cnt, .smm-lg-meta {
  font-size: 0.78rem; opacity: 0.82; font-weight: 600;
}
`;
    document.head.appendChild(st);
  }

  function renderLeaguesHub(activeCat, activeCountryKey) {
    const view = document.getElementById("view");
    if (!view) return;
    ensureHubStyles();
    const all = (Array.isArray(window.LEAGUES) && window.LEAGUES.length) ? window.LEAGUES : (Array.isArray(LEAGUES) ? LEAGUES : []);
    const isAr = (document.documentElement.lang || "ar").startsWith("ar");
    const grouped = { men: [], women: [], para: [], youth: [], wc: [], other: [] };
    all.forEach(l => {
      const k = classifyLeague(l);
      if (grouped[k]) grouped[k].push(l);
    });

    const chosenCat = ALLOWED_CATS.has(activeCat) ? activeCat : null;

    if (!chosenCat) {
      const titleText = escSafe(isAr ? "الأقسام والفروع الرياضية" : "Sports Categories & Leagues");
      const catsHtml = CATS.map(c => {
        const label = escSafe(isAr ? c.ar : c.en);
        const cnt = (grouped[c.key] || []).length;
        return '<button type="button" class="smm-cat-card" data-cat="' + c.key + '">' +
          '<div class="smm-cat-thumb"><img src="' + escSafe(c.img) + '" alt="' + label + '" loading="lazy" decoding="async" onerror="this.style.display=\'none\';this.parentNode.textContent=\'' + c.ico + '\'"></div>' +
          '<span class="smm-cat-name">' + label + '</span>' +
          '<span class="smm-cat-cnt">' + cnt + ' ' + escSafe(isAr ? "بطولة / دوري" : "competitions") + '</span>' +
          '</button>';
      }).join("");

      view.innerHTML = '<section class="smm-hub"><div class="smm-hub-head"><h2 class="smm-hub-title">' + titleText + '</h2></div><div class="smm-hub-grid">' + catsHtml + '</div></section>';
      view.querySelectorAll(".smm-cat-card").forEach(btn => {
        btn.addEventListener("click", () => {
          const k = btn.dataset.cat;
          if (ALLOWED_CATS.has(k)) renderLeaguesHub(k, null);
        });
      });
      return;
    }

    const catObj = CATS.find(c => c.key === chosenCat) || CATS[0];
    const items = grouped[chosenCat] || [];
    const catLabel = escSafe(isAr ? catObj.ar : catObj.en);

    const countryBuckets = new Map();
    items.forEach(l => {
      const rawCode = validCode(l && l.code) ? l.code : "";
      if (!rawCode) return;
      const cInfo = detectCountry(l);
      const cKey = cInfo ? cInfo.cc : "__intl__";
      if (!countryBuckets.has(cKey)) {
        countryBuckets.set(cKey, {
          key: cKey,
          cc: cInfo ? cInfo.cc : "",
          flag: cInfo ? cInfo.flag : "🌍",
          name: cInfo ? (isAr ? cInfo.ar : cInfo.en) : (isAr ? "بطولات دولية ومتنوعة" : "International & Other"),
          leagues: [],
          matches: 0
        });
      }
      const b = countryBuckets.get(cKey);
      b.leagues.push(l);
      if (typeof l.matches === "number" && Number.isFinite(l.matches)) {
        b.matches += Math.max(0, Math.floor(l.matches));
      }
    });

    const bucketList = Array.from(countryBuckets.values()).sort((a, b) => {
      if (a.key === "ma") return -1;
      if (b.key === "ma") return 1;
      if (a.key === "__intl__") return 1;
      if (b.key === "__intl__") return -1;
      return b.leagues.length - a.leagues.length || a.name.localeCompare(b.name);
    });

    const selectedBucket = activeCountryKey ? countryBuckets.get(activeCountryKey) : null;

    if (!selectedBucket) {
      const backLabel = escSafe(isAr ? "← العودة للأقسام الستة" : "← Back to 6 Categories");
      const countryCardsHtml = bucketList.length ? bucketList.map(b => {
        const flagUrl = b.cc ? ("https://flagcdn.com/w160/" + b.cc + ".png") : "";
        const imgSrc = flagUrl || catObj.img;
        const cntText = b.leagues.length + " " + escSafe(isAr ? "بطولة/دوري" : "leagues");
        const mText = b.matches > 0 ? (" • " + b.matches + " " + escSafe(isAr ? "مباراة" : "matches")) : "";
        return '<button type="button" class="smm-lg-card" data-ckey="' + escSafe(b.key) + '">' +
          '<div class="smm-lg-thumb"><img src="' + escSafe(imgSrc) + '" data-catimg="' + escSafe(catObj.img) + '" alt="' + escSafe(b.name) + '" class="' + (flagUrl ? "is-flag" : "") + '" loading="lazy" decoding="async"></div>' +
          '<span class="smm-lg-name">' + b.flag + ' ' + escSafe(b.name) + '</span>' +
          '<span class="smm-lg-meta">' + cntText + mText + '</span>' +
          '</button>';
      }).join("") : ('<p class="empty">' + escSafe(isAr ? "لا توجد بطولات حالياً في هذا القسم." : "No competitions in this category.") + '</p>');

      view.innerHTML = '<section class="smm-hub"><div class="smm-hub-head"><button type="button" class="smm-hub-back" id="smmHubBackBtn">' + backLabel + '</button><h2 class="smm-hub-title">' + catObj.ico + ' ' + catLabel + ' (' + bucketList.length + ' ' + escSafe(isAr ? "بلد/قسم" : "groups") + ')</h2></div><div class="smm-hub-grid">' + countryCardsHtml + '</div></section>';

      view.querySelectorAll(".smm-lg-thumb img").forEach(img => {
        img.addEventListener("error", function onFlagErr() {
          if (this.dataset.catimg && this.src !== this.dataset.catimg) {
            this.classList.remove("is-flag");
            this.src = this.dataset.catimg;
          } else {
            this.removeEventListener("error", onFlagErr);
          }
        });
      });

      const backBtn = document.getElementById("smmHubBackBtn");
      if (backBtn) backBtn.addEventListener("click", () => renderLeaguesHub(null, null));

      view.querySelectorAll(".smm-lg-card").forEach(btn => {
        btn.addEventListener("click", () => renderLeaguesHub(chosenCat, btn.dataset.ckey));
      });
      return;
    }

    const backToCountriesLabel = escSafe(isAr ? "← العودة إلى البلدان" : "← Back to Countries");
    const cardsHtml = selectedBucket.leagues.map(l => {
      const rawCode = validCode(l && l.code) ? l.code : "";
      if (!rawCode) return "";
      const disp = escSafe((typeof lname === "function") ? lname(l) : (l.name || rawCode));
      const officialLogo = (l.logo || l.emblem || l.icon || "").trim();
      const customLocalWebp = "icons/leagues/items/" + encodeURIComponent(rawCode) + ".webp";
      const customLocalPng = "icons/leagues/items/" + encodeURIComponent(rawCode) + ".png";
      const flagUrl = selectedBucket.cc ? ("https://flagcdn.com/w160/" + selectedBucket.cc + ".png") : "";
      const fallbackImg = catObj.img;
      const primarySrc = officialLogo || customLocalWebp;
      const mCnt = (typeof l.matches === "number" && Number.isFinite(l.matches)) ? (Math.max(0, Math.floor(l.matches)) + " " + escSafe(isAr ? "مباراة" : "matches")) : "";

      return '<button type="button" class="smm-lg-card" data-code="' + escSafe(rawCode) + '">' +
        '<div class="smm-lg-thumb"><img src="' + escSafe(primarySrc) + '" data-png="' + escSafe(customLocalPng) + '" data-flag="' + escSafe(flagUrl) + '" data-catimg="' + escSafe(fallbackImg) + '" data-step="0" alt="' + disp + '" loading="lazy" decoding="async"></div>' +
        '<span class="smm-lg-name">' + disp + '</span>' +
        (mCnt ? '<span class="smm-lg-meta">' + mCnt + '</span>' : '') +
        '</button>';
    }).join("");

    view.innerHTML = '<section class="smm-hub"><div class="smm-hub-head"><button type="button" class="smm-hub-back" id="smmCountryBackBtn">' + backToCountriesLabel + '</button><h2 class="smm-hub-title">' + selectedBucket.flag + ' ' + escSafe(selectedBucket.name) + ' • ' + catLabel + ' (' + selectedBucket.leagues.length + ')</h2></div><div class="smm-hub-grid">' + cardsHtml + '</div></section>';

    view.querySelectorAll(".smm-lg-thumb img").forEach(img => {
      img.addEventListener("error", function onImgErr() {
        const step = Number(this.dataset.step || "0");
        if (step === 0 && this.dataset.png) {
          this.dataset.step = "1";
          this.src = this.dataset.png;
        } else if (step <= 1 && this.dataset.flag) {
          this.dataset.step = "2";
          this.classList.add("is-flag");
          this.src = this.dataset.flag;
        } else if (step <= 2 && this.dataset.catimg) {
          this.dataset.step = "3";
          this.src = this.dataset.catimg;
        } else {
          this.removeEventListener("error", onImgErr);
        }
      });
    });

    const cBackBtn = document.getElementById("smmCountryBackBtn");
    if (cBackBtn) cBackBtn.addEventListener("click", () => renderLeaguesHub(chosenCat, null));

    view.querySelectorAll(".smm-lg-card").forEach(btn => {
      btn.addEventListener("click", () => selectLeagueCode(btn.dataset.code));
    });
  }

  window.SMM_RENDER_LEAGUES = renderLeaguesHub;

  function hookHub() {
    const wcBtn = document.getElementById("wcQuickBtn");
    if (wcBtn && !wcBtn.dataset.bound) {
      wcBtn.dataset.bound = "1";
      wcBtn.addEventListener("click", () => {
        location.hash = "#/leagues";
        renderLeaguesHub("wc");
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookHub);
  } else {
    hookHub();
  }
})();

/* SiiMatchMind Sports Hierarchy Renderer */
function renderSportsHub(container, stateObj) {
  if (!container) return;
  let curLang = "ar";
  try { if (typeof lang === "string" && lang) curLang = lang; } catch (e) {}
  if (!curLang) {
    try { curLang = localStorage.getItem("smm.lang") || document.documentElement.lang || "ar"; } catch (e) { curLang = "ar"; }
  }
  const isAr = curLang === "ar";
  const st = stateObj || { sport: "", section: "", country: "", category: "all" };
  const allLeagues = (typeof LEAGUES !== "undefined" && Array.isArray(LEAGUES)) ? LEAGUES : [];

  const otherSports = [
    { id: "basketball", icon: "🏀", name: isAr ? "كرة السلة" : "Basketball", sub: isAr ? "ملف وأيقونة مستقلة لكرة السلة" : "Dedicated basketball file & icon" },
    { id: "volleyball", icon: "🏐", name: isAr ? "الكرة الطائرة" : "Volleyball", sub: isAr ? "ملف وأيقونة مستقلة للكرة الطائرة" : "Dedicated volleyball file & icon" },
    { id: "handball", icon: "🤾", name: isAr ? "كرة اليد" : "Handball", sub: isAr ? "ملف وأيقونة مستقلة لكرة اليد" : "Dedicated handball file & icon" },
    { id: "tennis", icon: "🎾", name: isAr ? "التنس" : "Tennis", sub: isAr ? "ملف وأيقونة مستقلة للتنس" : "Dedicated tennis file & icon" },
    { id: "hockey", icon: "🏒", name: isAr ? "الهوكي" : "Hockey", sub: isAr ? "ملف وأيقونة مستقلة للهوكي" : "Dedicated hockey file & icon" }
  ];

  const countryBuckets = [
    { key: "england", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", label: isAr ? "إنجلترا" : "England", matchers: ["eng", "premier", "epl", "england", "championship", "hl352"] },
    { key: "spain", flag: "🇪🇸", label: isAr ? "إسبانيا" : "Spain", matchers: ["esp", "laliga", "spain", "segunda", "hl343"] },
    { key: "italy", flag: "🇮🇹", label: isAr ? "إيطاليا" : "Italy", matchers: ["ita", "serie", "italy", "hl344"] },
    { key: "germany", flag: "🇩🇪", label: isAr ? "ألمانيا" : "Germany", matchers: ["ger", "bundesliga", "germany", "hl345"] },
    { key: "france", flag: "🇫🇷", label: isAr ? "فرنسا" : "France", matchers: ["fra", "ligue", "france", "hl346"] },
    { key: "morocco", flag: "🇲🇦", label: isAr ? "المغرب" : "Morocco", matchers: ["mar", "botola", "morocco"] },
    { key: "saudi", flag: "🇸🇦", label: isAr ? "السعودية" : "Saudi Arabia", matchers: ["sau", "saudi", "roshn"] },
    { key: "egypt", flag: "🇪🇬", label: isAr ? "مصر" : "Egypt", matchers: ["egy", "egypt"] },
    { key: "other", flag: "🌐", label: isAr ? "باقي الدول والمنتخبات" : "Other Countries & National", matchers: [] }
  ];

  const chips = [
    { label: isAr ? "رياضات" : "Sports", s: { sport: "", section: "", country: "", category: "all" }, active: !st.sport },
    ...(st.sport === "football" ? [{ label: isAr ? "⚽ كرة القدم (رجال • نساء)" : "⚽ Football (Men • Women)", s: { sport: "football", section: "", country: "", category: "all" }, active: st.sport === "football" && !st.section }] : []),
    ...(st.sport === "football" && st.section ? [{
      label: st.section === "worldcup" ? (isAr ? "🏆 بطولة العالم" : "🏆 World Cup") : (isAr ? "🌍 الدوريات العالمية" : "🌍 World Leagues"),
      s: { sport: "football", section: st.section, country: "", category: "all" },
      active: !!st.section && !st.country
    }] : []),
    ...(st.country ? [{ label: "🏳️ " + st.country, s: st, active: true }] : [])
  ];

  let bodyHtml = `<div class="smm-hub-breadcrumb">` +
    chips.map(c => `<button type="button" class="smm-hub-chip ${c.active ? "active" : ""}" data-nav='${esc(JSON.stringify(c.s))}'>${esc(c.label)}</button>`).join("") +
    `</div>`;

  if (!st.sport) {
    bodyHtml += `<div class="smm-folder-grid">
      <button type="button" class="smm-folder-card" data-nav='{"sport":"football","section":"","country":"","category":"all"}'>
        <div class="smm-folder-top">
          <span class="smm-folder-icon">⚽</span>
          <span class="smm-gender-badges">${isAr ? "👨 الرجال • 👩 النساء" : "👨 Men • 👩 Women"}</span>
        </div>
        <div>
          <div class="smm-folder-title">${esc(isAr ? "كرة القدم" : "Football")}</div>
          <div class="smm-folder-sub">${esc(isAr ? "بطولة العالم • الدوريات العالمية • رجال ونساء" : "World Cup • World Leagues • Men & Women")}</div>
        </div>
      </button>` +
      otherSports.map(sp => `
      <button type="button" class="smm-folder-card" data-nav='${esc(JSON.stringify({ sport: sp.id, section: "", country: "", category: "all" }))}'>
        <div class="smm-folder-top">
          <span class="smm-folder-icon">${sp.icon}</span>
        </div>
        <div>
          <div class="smm-folder-title">${esc(sp.name)}</div>
          <div class="smm-folder-sub">${esc(sp.sub)}</div>
        </div>
      </button>`).join("") +
    `</div>`;
  } else if (st.sport === "football" && !st.section) {
    bodyHtml += `<div class="smm-folder-grid">
      <button type="button" class="smm-folder-card" data-nav='{"sport":"football","section":"worldcup","country":"","category":"all"}'>
        <div class="smm-folder-top">
          <span class="smm-folder-icon">🏆</span>
          <span class="smm-gender-badges">${isAr ? "👨 الرجال • 👩 النساء" : "👨 Men • 👩 Women"}</span>
        </div>
        <div>
          <div class="smm-folder-title">${esc(isAr ? "بطولة العالم" : "World Cup")}</div>
          <div class="smm-folder-sub">${esc(isAr ? "ملف وأيقونة مستقلة لبطولات العالم والمنتخبات" : "Dedicated World Cup & national file")}</div>
        </div>
      </button>
      <button type="button" class="smm-folder-card" data-nav='{"sport":"football","section":"world_leagues","country":"","category":"all"}'>
        <div class="smm-folder-top">
          <span class="smm-folder-icon">🌍</span>
          <span class="smm-gender-badges">${isAr ? "👨 الرجال • 👩 النساء" : "👨 Men • 👩 Women"}</span>
        </div>
        <div>
          <div class="smm-folder-title">${esc(isAr ? "الدوريات العالمية" : "World Leagues")}</div>
          <div class="smm-folder-sub">${esc(isAr ? "كل دولة في ملف وأيقونة مستقلة لاختيار دوريها" : "Each country in its own folder & icon")}</div>
        </div>
      </button>
    </div>`;
  } else if (st.sport === "football" && st.section === "worldcup") {
    const wcList = allLeagues.filter(l => /world|cup|nat|wc|waff|ibsa|fipfa|ifcpf/i.test(String(l.code || "") + " " + String(l.name || "") + " " + lname(l)));
    const items = wcList.length ? wcList : allLeagues;
    bodyHtml += `<div class="card" style="padding:12px">
      <div style="font-weight:700;margin-bottom:8px">${esc(isAr ? "🏆 بطولة العالم — الرجال والنساء والمنتخبات" : "🏆 World Cup — Men, Women & National")}</div>
      <div class="smm-folder-grid">` +
      items.map(l => `<button type="button" class="smm-folder-card" data-pick-league="${esc(l.code)}">
        <div class="smm-folder-top"><span class="smm-folder-icon">🏅</span><span class="smm-gender-badges">${isAr ? "👨 👩" : "M/W"}</span></div>
        <div class="smm-folder-title">${esc(lname(l))}</div>
      </button>`).join("") +
      `</div></div>`;
  } else if (st.sport === "football" && st.section === "world_leagues" && !st.country) {
    bodyHtml += `<div class="smm-folder-grid">` +
      countryBuckets.map(cb => `<button type="button" class="smm-folder-card" data-nav='${esc(JSON.stringify({ sport: "football", section: "world_leagues", country: cb.label, category: "all" }))}'>
        <div class="smm-folder-top"><span class="smm-folder-icon">${cb.flag}</span><span class="smm-gender-badges">${isAr ? "👨 👩" : "M/W"}</span></div>
        <div>
          <div class="smm-folder-title">${esc(cb.label)}</div>
          <div class="smm-folder-sub">${esc(isAr ? "فتح ملف الدولة لعرض الدوري الخاص بها" : "Open country folder & league")}</div>
        </div>
      </button>`).join("") +
    `</div>`;
  } else if (st.sport === "football" && st.section === "world_leagues" && st.country) {
    const bucket = countryBuckets.find(b => b.label === st.country);
    let matched = [];
    if (bucket && bucket.matchers.length) {
      matched = allLeagues.filter(l => {
        const hay = (String(l.code || "") + " " + String(l.name || "") + " " + lname(l)).toLowerCase();
        return bucket.matchers.some(m => hay.indexOf(m) !== -1);
      });
    }
    if (!matched.length) matched = allLeagues;
    bodyHtml += `<div class="card" style="padding:12px">
      <div style="font-weight:700;margin-bottom:8px">${esc((isAr ? "الدوري الخاص بدولة: " : "League for: ") + st.country + (isAr ? " (الرجال • النساء • الفرق)" : " (Men • Women • Teams)"))}</div>
      <div class="smm-folder-grid">` +
      matched.map(l => `<button type="button" class="smm-folder-card" data-pick-league="${esc(l.code)}">
        <div class="smm-folder-top"><span class="smm-folder-icon">⚽</span><span class="smm-gender-badges">${isAr ? "👨 👩" : "M/W"}</span></div>
        <div class="smm-folder-title">${esc(lname(l))}</div>
      </button>`).join("") +
      `</div></div>`;
  } else {
    const spObj = otherSports.find(x => x.id === st.sport) || { icon: "🏅", name: st.sport };
    const sportLeagues = allLeagues.filter(l => String(l.code || "").toLowerCase().indexOf(st.sport) !== -1);
    bodyHtml += `<div class="card" style="padding:14px">
      <div style="font-size:18px;font-weight:700;margin-bottom:6px">${spObj.icon} ${esc(spObj.name)}</div>
      <p class="note" style="margin-bottom:10px">${esc(isAr ? "ملف رياضي مستقل بأيقونته الخاصة دون المساس بكرة القدم أو بيانات Sii-Football." : "Dedicated sport file with its own icon, separate from football and Sii-Football data.")}</p>` +
      (sportLeagues.length ? `<div class="smm-folder-grid">` + sportLeagues.map(l => `<button type="button" class="smm-folder-card" data-pick-league="${esc(l.code)}"><div class="smm-folder-top"><span class="smm-folder-icon">${spObj.icon}</span></div><div class="smm-folder-title">${esc(lname(l))}</div></button>`).join("") + `</div>` : "") +
    `</div>`;
  }

  container.innerHTML = `<div class="smm-hub-wrap">${bodyHtml}</div>`;
  container.querySelectorAll("[data-nav]").forEach(btn => {
    btn.onclick = () => {
      try {
        const next = JSON.parse(btn.getAttribute("data-nav"));
        renderSportsHub(container, next);
      } catch (e) {}
    };
  });
  container.querySelectorAll("[data-pick-league]").forEach(btn => {
    btn.onclick = async () => {
      const code = btn.getAttribute("data-pick-league");
      if (!code) return;
      LEAGUE = code;
      try { localStorage.setItem("smm.league", code); } catch (e) {}
      const ls = document.getElementById("leagueSel");
      if (ls) ls.value = code;
      if (typeof paintBanner === "function") await paintBanner();
      location.hash = "#/standings";
    };
  });
}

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
