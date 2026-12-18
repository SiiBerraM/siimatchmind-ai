/* SiiMatchMind — توقّع النتائج 1×2: مجاني، بالنقاط فقط، بلا أي مبلغ أو جائزة نقدية. */
(function () {
  "use strict";
  var SB = "https://gbvcmlfgoeptaqetsbwg.supabase.co", KEY = "sb_publishable_tnRZW4FwUATCGCg0mX0I-Q_2w0h_S8Y", SK = "smm.sb.session";
  var TX = {
    ar: {
      title: "توقّع النتائج",
      sub: "مجاني تماماً وبالنقاط فقط، بلا أي مبلغ أو جائزة نقدية. اختر 1 (صاحب الأرض) أو × (تعادل) أو 2 (الضيف) قبل إغلاق المباراة. كل توقع صحيح = 3 نقاط.",
      signin: "دخول", signup: "حساب جديد", email: "البريد الإلكتروني", pass: "كلمة السر (8 أحرف على الأقل)",
      go_in: "دخول", go_up: "إنشاء الحساب", out: "خروج", nickq: "اختر اسماً يظهر في الترتيب (2 إلى 20 حرفاً)", save: "حفظ",
      open: "مباريات مفتوحة للتوقع", none: "لا توجد مباريات مفتوحة الآن.", mine: "نقاطك", board: "الترتيب", noboard: "لا يوجد ترتيب بعد.",
      locked: "مغلقة", res: "النتيجة", closes: "يُغلق", ok: "تم حفظ توقعك ✓", closed: "أُغلق التوقع لهذه المباراة.",
      mail: "تم إنشاء الحساب. أكّد بريدك الإلكتروني ثم ادخل.", loading: "جارٍ التحميل…", recent: "مباريات مغلقة أو منتهية",
      pts: "نقطة", mymatches: "مبارياتي (توقعاتي)", pickhint: "اختر دورياً أو اكتب اسم فريق لتظهر مبارياته.", allleagues: "اختر الدوري…", search: "ابحث باسم الفريق", err: "تعذّر الاتصال", need_login: "سجّل الدخول أولاً.", need_nick: "اختر اسماً أولاً.", taken: "هذا الاسم مستعمل.",
      bad_in: "أدخل بريداً صحيحاً وكلمة سر من 8 أحرف على الأقل.", bad_nick: "الاسم من 2 إلى 20 حرفاً."
    },
    en: {
      title: "Predict the results",
      sub: "Completely free and points only, no money or cash prizes. Pick 1 (home), X (draw) or 2 (away) before the match locks. Each correct pick = 3 points.",
      signin: "Sign in", signup: "New account", email: "Email", pass: "Password (8+ characters)",
      go_in: "Sign in", go_up: "Create account", out: "Sign out", nickq: "Choose a name for the leaderboard (2 to 20 characters)", save: "Save",
      open: "Open matches", none: "No open matches right now.", mine: "Your points", board: "Leaderboard", noboard: "No ranking yet.",
      locked: "Locked", res: "Result", closes: "Locks", ok: "Prediction saved ✓", closed: "Predictions for this match are closed.",
      mail: "Account created. Confirm your email, then sign in.", loading: "Loading…", recent: "Locked or finished matches",
      pts: "pts", mymatches: "My matches", pickhint: "Pick a league or type a team name to see its matches.", allleagues: "Choose a league…", search: "Search by team name", err: "Connection failed", need_login: "Sign in first.", need_nick: "Choose a name first.", taken: "That name is taken.",
      bad_in: "Enter a valid email and a password of 8+ characters.", bad_nick: "Name must be 2 to 20 characters."
    }
  };
  function isAr() { var l = "ar"; try { l = localStorage.getItem("smm.lang") || document.documentElement.lang || "ar"; } catch (e) { } return String(l).slice(0, 2) === "ar"; }
  function T(k) { return (TX[isAr() ? "ar" : "en"][k]) || k; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function getS() { try { return JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) { return null; } }
  function setS(s) { try { if (s) localStorage.setItem(SK, JSON.stringify(s)); else localStorage.removeItem(SK); } catch (e) { } }
  function pack(j) {
    return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600) - 30,
      user: { id: j.user && j.user.id, email: j.user && j.user.email } };
  }
  function auth(path, body, q) {
    return fetch(SB + "/auth/v1/" + path + (q || ""), { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error(j.msg || j.error_description || j.message || ("HTTP " + r.status));
          return j;
        });
      });
  }
  function token() {
    var s = getS();
    if (!s) return Promise.resolve(null);
    if (s.expires_at > Date.now() / 1000) return Promise.resolve(s.access_token);
    return auth("token", { refresh_token: s.refresh_token }, "?grant_type=refresh_token")
      .then(function (j) { var n = pack(j); setS(n); return n.access_token; })
      .catch(function () { setS(null); return null; });
  }
  function rest(path, opt) {
    opt = opt || {};
    return token().then(function (t) {
      var h = Object.assign({ apikey: KEY, Authorization: "Bearer " + (t || KEY) }, opt.headers || {});
      if (opt.body && !h["Content-Type"]) h["Content-Type"] = "application/json";
      return fetch(SB + "/rest/v1/" + path, { method: opt.method || "GET", headers: h, body: opt.body });
    }).then(function (r) {
      return r.text().then(function (x) {
        var j = null; try { j = x ? JSON.parse(x) : null; } catch (e) { }
        if (!r.ok) throw new Error((j && (j.message || j.hint)) || ("HTTP " + r.status));
        return j;
      });
    });
  }

  var S = { stats: null, app: null, lg: "", q: "", team: "", view: null, fix: [], preds: {}, nick: "", board: [], mode: "in", msg: "", bad: false, loading: false };

  var CSS = ".pd{padding:4px 2px}.pd h2{margin:6px 0}.pd h3{margin:16px 0 6px;font-size:15px}.pd-n{font-size:13px;color:var(--mute,#9fb0d0);margin:0 0 10px}" +
    ".pd-msg{padding:8px 10px;border-radius:10px;background:rgba(18,166,105,.15);font-size:13px;margin:8px 0}.pd-msg.bad{background:rgba(248,113,113,.15)}" +
    ".pd-f{display:grid;gap:8px;margin:10px 0}.pd-f select,.pd-f input{padding:10px;border-radius:10px;border:1px solid var(--line,#1e3a66);background:rgba(255,255,255,.04);color:inherit;font-size:15px;font-family:inherit}" +
    ".pd-tabs{display:flex;gap:8px}.pd-tabs button,.pd-go{padding:10px;border-radius:10px;border:1px solid var(--line,#1e3a66);background:transparent;color:inherit;font-family:inherit;font-weight:700;flex:1}" +
    ".pd-tabs .on,.pd-go{background:var(--green,#12a669);color:#042;border-color:transparent}" +
    ".pd-me{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;font-size:14px}" +
    ".pd-lnk{background:none;border:0;color:var(--mute,#9fb0d0);text-decoration:underline;font-family:inherit}" +
    ".pd-m{border:1px solid var(--line,#1e3a66);border-radius:14px;padding:10px;margin:8px 0;background:rgba(255,255,255,.03)}" +
    ".pd-t{display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:700}.pd-t i{font-style:normal;color:var(--mute,#9fb0d0);font-size:12px}" +
    ".pd-k{font-size:12px;color:var(--mute,#9fb0d0);margin-top:4px}" +
    ".pd-r{display:flex;gap:8px;margin-top:8px}.pd-b{flex:1;padding:10px 0;border-radius:10px;border:1px solid var(--line,#1e3a66);background:transparent;color:inherit;font-size:17px;font-weight:800;font-family:inherit}" +
    ".pd-b.on{background:var(--green,#12a669);color:#042;border-color:transparent}.pd-b.win{outline:2px solid #facc15}.pd-b:disabled{opacity:.6}" +
    ".pd-cab{margin:8px 0;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#1e3a66);background:rgba(255,255,255,.04)}.pd-ch{font-weight:800;margin-bottom:6px}.pd-shelf{display:flex;gap:10px;justify-content:space-between;margin:6px 0}.pd-md{display:flex;flex-direction:column;align-items:center;font-size:26px;opacity:.25;filter:grayscale(1)}.pd-md i{font-style:normal;font-size:11px;color:var(--mute,#9fb0d0)}.pd-md.on{opacity:1;filter:none}" +
    ".pd-app{margin:8px 0;padding:10px 12px;border-radius:12px;border:1px solid #b8862b;background:rgba(250,204,21,.08);font-size:13.5px}" +
    ".pd-chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.pd-chip{padding:8px 12px;border-radius:99px;border:1px solid var(--line,#1e3a66);background:transparent;color:inherit;font-family:inherit;font-size:13px}" +
    ".pd-lb{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line,#1e3a66);font-size:14px}";
  function addCss() { if (document.getElementById("smmPdCss")) return; var s = document.createElement("style"); s.id = "smmPdCss"; s.textContent = CSS; document.head.appendChild(s); }

  function fmap() { var m = {}; S.fix.forEach(function (f) { m[f.match_id] = f; }); return m; }
  function points() {
    var m = fmap(), n = 0;
    Object.keys(S.preds).forEach(function (id) { var f = m[id]; if (f && f.result && f.result === S.preds[id]) n += 3; });
    return n;
  }
  function okCount() {
    var m = fmap(), ok = 0, n = 0;
    Object.keys(S.preds).forEach(function (id) { var f = m[id]; if (f && f.result) { n++; if (f.result === S.preds[id]) ok++; } });
    return { ok: ok, n: n };
  }
  function card(f) {
    var open = new Date(f.kickoff).getTime() > Date.now(), mine = S.preds[f.match_id];
    var when = new Date(f.kickoff).toLocaleString(isAr() ? "ar" : "en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    var btns = ["1", "X", "2"].map(function (v) {
      var cls = "pd-b" + (mine === v ? " on" : "") + (!open && f.result === v ? " win" : "");
      return '<button type="button" class="' + cls + '" data-pd="pick" data-m="' + esc(f.match_id) + '" data-v="' + v + '"' + (open ? "" : " disabled") + ">" + (v === "X" ? "×" : v) + "</button>";
    }).join("");
    var tail = open ? T("closes") + ": " + when : (f.result ? T("res") + ": " + (f.result === "X" ? "×" : f.result) + (mine ? (mine === f.result ? " ✓" : " ✗") : "") : T("locked"));
    return '<div class="pd-m"><div class="pd-t"><span>' + esc(f.home) + "</span><i>vs</i><span>" + esc(f.away) + "</span></div>" +
      '<div class="pd-k">' + esc(tail) + (f.league ? " · " + esc(f.league) : "") + '</div><div class="pd-r">' + btns + "</div>" + (open && mine ? '<button type="button" class="pd-lnk" data-pd="del" data-m="' + esc(f.match_id) + '">✕ ' + (isAr() ? "إزالة المباراة" : "Remove") + "</button>" : "") + "</div>";
  }
  function lgName(c) { var L = (window.SMM_STATIC && window.SMM_STATIC.leagues) || []; for (var i = 0; i < L.length; i++) if (L[i].code === c) return L[i].name || c; return c; }
  function filterHtml() {
    var seen = {}, codes = [];
    S.fix.forEach(function (f) { if (f.league && !seen[f.league]) { seen[f.league] = 1; codes.push(f.league); } });
    codes.sort(function (a, b) { return String(lgName(a)).localeCompare(String(lgName(b))); });
    return '<div class="pd-f"><select id="pd_lg"><option value="">' + T("allleagues") + "</option>" + codes.map(function (c) { return '<option value="' + esc(c) + '"' + (S.lg === c ? " selected" : "") + ">" + esc(lgName(c)) + "</option>"; }).join("") + '</select><input id="pd_q" type="search" value="' + esc(S.q) + '" placeholder="' + T("search") + '"></div>';
  }
  function teamsOf(pred) {
    var set = {};
    S.fix.forEach(function (f) { if (pred(f)) { set[f.home] = 1; set[f.away] = 1; } });
    return Object.keys(set).filter(Boolean).sort(function (a, b) { return String(a).localeCompare(String(b)); });
  }
  function chips(list) {
    return '<div class="pd-chips">' + list.slice(0, 80).map(function (t) { return '<button type="button" class="pd-chip" data-pd="team" data-t="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") + "</div>";
  }
  function listHtml() {
    var now = Date.now(), q = (S.q || "").trim().toLowerCase(), lg = S.lg || "", h = "";
    var mine = S.fix.filter(function (f) { return S.preds[f.match_id]; });
    if (mine.length) h += "<h3>" + T("mymatches") + "</h3>" + mine.map(card).join("");
    if (S.team) {
      var ms = S.fix.filter(function (f) { return (f.home === S.team || f.away === S.team) && !S.preds[f.match_id]; });
      var open = ms.filter(function (f) { return new Date(f.kickoff).getTime() > now; });
      var done = ms.filter(function (f) { return new Date(f.kickoff).getTime() <= now; }).reverse().slice(0, 5);
      h += "<h3>" + esc(S.team) + ' <button type="button" class="pd-lnk" data-pd="noteam">✕</button></h3>';
      h += open.length ? open.map(card).join("") : '<p class="pd-n">' + T("none") + "</p>";
      if (done.length) h += "<h3>" + T("recent") + "</h3>" + done.map(card).join("");
      return h;
    }
    if (q) {
      var mm = S.fix.filter(function (f) { return !S.preds[f.match_id] && (String(f.home).toLowerCase().indexOf(q) >= 0 || String(f.away).toLowerCase().indexOf(q) >= 0); });
      var op = mm.filter(function (f) { return new Date(f.kickoff).getTime() > now; });
      var dn = mm.filter(function (f) { return new Date(f.kickoff).getTime() <= now; }).reverse().slice(0, 5);
      h += op.length ? op.map(card).join("") : '<p class="pd-n">' + T("none") + "</p>";
      if (dn.length) h += "<h3>" + T("recent") + "</h3>" + dn.map(card).join("");
      return h;
    }
    if (lg) return h + chips(teamsOf(function (f) { return f.league === lg; }));
    return h + '<p class="pd-n">' + T("pickhint") + "</p>";
  }
  function refresh() { var l = document.getElementById("pd_list"); if (l) l.innerHTML = listHtml(); }
  function onInput(e) {
    var t = e.target;
    if (!t || !t.id) return;
    if (t.id === "pd_q") { S.q = t.value; S.team = ""; }
    else if (t.id === "pd_lg") { S.lg = t.value; S.team = ""; }
    else return;
    refresh();
  }

  var MEDALS = [[5, "🥉", "مبتدئ", "Rookie"], [15, "🥈", "محترف", "Pro"], [30, "🥇", "خبير", "Expert"], [50, "🏆", "كأس التوقعات", "Prediction Cup"], [100, "👑", "أسطورة", "Legend"]];
  function cabinetHtml() {
    if (!getS() || !S.nick || !S.stats) return "";
    var st = S.stats, next = MEDALS.filter(function (m) { return st.ok < m[0]; })[0];
    var shelf = MEDALS.map(function (m) { return '<span class="pd-md' + (st.ok >= m[0] ? " on" : "") + '" title="' + esc(isAr() ? m[2] : m[3]) + '">' + m[1] + "<i>" + m[0] + "</i></span>"; }).join("");
    return '<div class="pd-cab"><div class="pd-ch">🏆 ' + (isAr() ? "خزانتي" : "My cabinet") + '</div><div class="pd-shelf">' + shelf + '</div><div class="pd-k">✓ ' + st.ok + "/" + st.n + " · " + (st.ok * 3) + " " + T("pts") + " · 🔥 " + st.streak + (next ? " · " + (isAr() ? "الميدالية القادمة بعد " : "next medal in ") + (next[0] - st.ok) : "") + "</div></div>";
  }
  function loadStats() {
    if (!getS()) return;
    rest("rpc/smm_my_stats", { method: "POST", body: "{}" }).then(function (r) {
      var x = r && r[0]; if (!x) return;
      S.stats = { ok: x.correct || 0, n: x.total || 0, streak: x.best_streak || 0 };
      paint();
    }).catch(function () { });
  }
  function appHtml() {
    var a = S.app; if (!a) return "";
    return '<div class="pd-app">🤖 ' + (isAr() ? "توقعات التطبيق" : "App predictions") + ": <b>" + a.ok + "</b> " + (isAr() ? "صحيحة من" : "correct out of") + " <b>" + a.n + "</b> (" + a.pct + "%) · " + (isAr() ? "بانتظار النتائج: " : "pending: ") + a.pend + "</div>";
  }
  function loadApp() {
    fetch("data/ledger.json").then(function (r) { return r.json(); }).then(function (d) {
      var P = (d && d.predictions) || {}, ok = 0, n = 0, pend = 0;
      Object.keys(P).forEach(function (k) {
        var p = P[k], f = p && p.final;
        if (!f || f.length !== 3) return;
        if (!p.result || p.result.outcome == null) { pend++; return; }
        n++;
        if (f.indexOf(Math.max(f[0], f[1], f[2])) === Number(p.result.outcome)) ok++;
      });
      S.app = { ok: ok, n: n, pend: pend, pct: n ? (ok * 100 / n).toFixed(1) : "0" };
      var e = document.getElementById("pd_app"); if (e) e.innerHTML = appHtml();
    }).catch(function () { });
  }

  function paint() {
    var v = S.view; if (!v) return;
    var h = '<div class="pd"><h2>' + T("title") + '</h2><p class="pd-n">' + T("sub") + "</p>" + '<div id="pd_app">' + appHtml() + "</div>";
    if (S.msg) h += '<p class="pd-msg' + (S.bad ? " bad" : "") + '">' + esc(S.msg) + "</p>";
    var sess = getS();
    if (!sess) {
      h += '<div class="pd-tabs"><button type="button" data-pd="mode" data-v="in"' + (S.mode === "in" ? ' class="on"' : "") + ">" + T("signin") + '</button><button type="button" data-pd="mode" data-v="up"' + (S.mode === "up" ? ' class="on"' : "") + ">" + T("signup") + "</button></div>" +
        '<div class="pd-f"><input id="pd_email" type="email" autocomplete="email" placeholder="' + T("email") + '"><input id="pd_pass" type="password" autocomplete="' + (S.mode === "up" ? "new-password" : "current-password") + '" placeholder="' + T("pass") + '">' +
        '<button type="button" class="pd-go" data-pd="auth">' + (S.mode === "up" ? T("go_up") : T("go_in")) + "</button></div>";
    } else if (!S.nick) {
      h += '<div class="pd-f"><input id="pd_nick" type="text" maxlength="20" placeholder="' + T("nickq") + '"><button type="button" class="pd-go" data-pd="nick">' + T("save") + "</button></div>";
    } else {
      h += '<div class="pd-me"><span><b>' + esc(S.nick) + "</b>" + (S.badge ? " " + esc(S.badge) : "") + " · " + T("mine") + ": " + (S.vip ? "∞" : points()) + " " + T("pts") + (S.tro ? " " + new Array(S.tro + 1).join("🏆") : "") + " · ✓ " + (S.vip && S.app ? S.app.ok + "/" + S.app.n : okCount().ok + "/" + okCount().n) + '</span><button type="button" class="pd-lnk" data-pd="out">' + T("out") + "</button></div>";
    }
    h += cabinetHtml();
    if (S.loading) h += '<p class="pd-n">' + T("loading") + "</p>";
    h += filterHtml() + '<div id="pd_list">' + listHtml() + "</div>";
    h += "<h3>" + T("board") + "</h3>" + (S.board.length ? S.board.map(function (r, i) {
      return '<div class="pd-lb"><span>' + (i + 1) + ". " + esc(r.nick) + (r.badge ? " " + esc(r.badge) : "") + (r.trophies ? " " + new Array(Math.min(r.trophies, 10) + 1).join("🏆") : "") + "</span><span>" + (r.vip ? "∞" : r.points) + " " + T("pts") + (r.vip ? (S.app ? " (✓ " + S.app.ok + "/" + S.app.n + ")" : "") : " (" + r.correct + "/" + r.total + ")") + "</span></div>";
    }).join("") : '<p class="pd-n">' + T("noboard") + "</p>");
    v.innerHTML = h + "</div>";
  }

  function load() {
    S.loading = true; paint();
    var since = new Date(Date.now() - 3 * 864e5).toISOString();
    var ps = [rest("smm_fixtures?select=match_id,league,home,away,kickoff,result&kickoff=gte." + encodeURIComponent(since) + "&order=kickoff.asc&limit=300"),
      rest("rpc/smm_leaderboard", { method: "POST", body: "{}" }).catch(function () { return []; })];
    var sess = getS();
    if (sess && sess.user) { ps.push(rest("smm_predictions?select=match_id,pick")); ps.push(rest("smm_profiles?select=nick,badge,trophies,vip&user_id=eq." + encodeURIComponent(sess.user.id))); }
    return Promise.all(ps).then(function (r) {
      S.fix = r[0] || []; S.board = r[1] || []; S.preds = {};
      (r[2] || []).forEach(function (p) { S.preds[p.match_id] = p.pick; });
      S.nick = r[3] && r[3][0] ? r[3][0].nick : ""; S.badge = r[3] && r[3][0] && r[3][0].badge ? r[3][0].badge : ""; S.vip = !!(r[3] && r[3][0] && r[3][0].vip); S.tro = r[3] && r[3][0] ? (r[3][0].trophies || 0) : 0;
      S.loading = false; paint();
    }).catch(function (e) { S.loading = false; S.msg = T("err") + ": " + e.message; S.bad = true; paint(); });
  }
  function say(m, bad) { S.msg = m; S.bad = !!bad; paint(); }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }

  function doAuth() {
    var em = val("pd_email"), pw = val("pd_pass");
    if (!/^\S+@\S+\.\S+$/.test(em) || pw.length < 8) { say(T("bad_in"), true); return; }
    var p = S.mode === "up" ? auth("signup", { email: em, password: pw }) : auth("token", { email: em, password: pw }, "?grant_type=password");
    p.then(function (j) {
      if (j.access_token) { setS(pack(j)); S.msg = ""; return load().then(loadStats); }
      say(T("mail"), false);
    }).catch(function (e) { say(e.message, true); });
  }
  function doNick() {
    var n = val("pd_nick"), s = getS();
    if (n.length < 2 || n.length > 20) { say(T("bad_nick"), true); return; }
    rest("smm_profiles", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: s.user.id, nick: n }) })
      .then(function () { S.nick = n; S.msg = ""; return load().then(loadStats); })
      .catch(function (e) { say(/duplicate|unique/i.test(e.message) ? T("taken") : e.message, true); });
  }
  function doPick(id, v) {
    var s = getS();
    if (!s) { say(T("need_login"), true); return; }
    if (!S.nick) { say(T("need_nick"), true); return; }
    if (S.preds[id] === v) { doDel(id); return; }
    rest("smm_predictions?on_conflict=user_id,match_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify([{ user_id: s.user.id, match_id: id, pick: v }]) })
      .then(function () { S.preds[id] = v; say(T("ok"), false); })
      .catch(function () { S.msg = T("closed"); S.bad = true; load(); });
  }
  function doDel(id) {
    var s = getS();
    if (!s) { say(T("need_login"), true); return; }
    rest("smm_predictions?user_id=eq." + encodeURIComponent(s.user.id) + "&match_id=eq." + encodeURIComponent(id), { method: "DELETE", headers: { Prefer: "return=minimal" } })
      .then(function () { delete S.preds[id]; paint(); })
      .catch(function () { S.msg = T("closed"); S.bad = true; load(); });
  }
  function onClick(e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-pd]") : null;
    if (!el) return;
    var a = el.getAttribute("data-pd");
    if (a === "mode") { S.mode = el.getAttribute("data-v"); S.msg = ""; paint(); }
    else if (a === "auth") doAuth();
    else if (a === "nick") doNick();
    else if (a === "out") { setS(null); S.nick = ""; S.stats = null; S.preds = {}; S.msg = ""; paint(); }
    else if (a === "team") { S.team = el.getAttribute("data-t"); S.q = ""; var qi = document.getElementById("pd_q"); if (qi) qi.value = ""; refresh(); }
    else if (a === "noteam") { S.team = ""; refresh(); }
    else if (a === "del") doDel(el.getAttribute("data-m"));
    else if (a === "pick") doPick(el.getAttribute("data-m"), el.getAttribute("data-v"));
  }

  window.smmPredictPage = function (view) {
    S.view = view; S.msg = ""; view.onclick = onClick; view.oninput = onInput; view.onchange = onInput;
    addCss(); load(); loadApp(); loadStats();
  };
})();
