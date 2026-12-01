/* SiiMatchMind — صفحة «فريقي المفضل» (#/my-team) + تحديات المستخدمين وحساب المالك Berra وقائمة المشتركين أونلاين + دعم hlpara و Sii-Football®. */
(function () {
  "use strict";
  var OWNER_NAME = "Berra";
  var OWNER_HASH = "4e5b439271749a381ec294367c4bff3aa801e1ef2365bc4847f2233f950b49c1", OWNER_OK = false;
  (function () {
    function sha(t) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }); }
    try {
      var u = new URL(location.href), k = u.searchParams.get("own");
      if (k) { try { localStorage.setItem("smm.ownerKey", k); } catch (e) { } u.searchParams.delete("own"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
      var s = ""; try { s = localStorage.getItem("smm.ownerKey") || ""; } catch (e) { }
      if (s && window.crypto && crypto.subtle) sha(s).then(function (x) {
        OWNER_OK = (x === OWNER_HASH);
        if (!OWNER_OK) { try { localStorage.removeItem("smm.ownerKey"); localStorage.removeItem("smm.ownerMode"); } catch (e) { } }
        else if (/^#\/my-team/.test(location.hash)) window.dispatchEvent(new Event("hashchange"));
      });
    } catch (e) { }
  })();
  var PAYPAL_DONATE_URL = "https://www.paypal.com/donate";
  var SII_FOOTBALL_URL = "https://siiberram.github.io/Sii-Football/";
  var PLATFORM_FEE_RATE = 0.10;
  var SUPABASE_URL = "https://gbvcmlfgoeptaqetsbwg.supabase.co";
  var SUPABASE_KEY = "Sb_publishable_tnRZW4FwUATCGCg0mX0I-Q_2w0h_S8Y";
  var CHALLENGES_ENDPOINT = SUPABASE_URL + "/rest/v1/challenges";
  
  function getSbCfg() {
    var cfg = window.SMM_SUPABASE || {};
    if (!cfg.url || !cfg.key) return null;
    return {
      url: String(cfg.url).replace(/\/+$/, ""),
      key: String(cfg.key),
      table: String(cfg.table || "challenges")
    };
  }
  function sbHeaders(cfg, extra) {
    var h = Object.assign({
      "apikey": cfg.key,
      "Authorization": "Bearer " + cfg.key,
      "Content-Type": "application/json"
    }, extra || {});
    return h;
  }
  function mapRowToChallenge(row) {
    if (!row) return null;
    if (row.payload && typeof row.payload === "object") {
      return Object.assign({}, row.payload, { id: row.payload.id || row.id });
    }
    return {
      id: row.id,
      match_label: row.match_label || "",
      status: row.status || "pending"
    };
  }
  function mapChallengeToRow(ch) {
    var label = ch.match_label || [ch.homeName, ch.awayName].filter(Boolean).join(" vs ") || ch.matchId || ch.id;
    return {
      id: String(ch.id),
      match_label: String(label).slice(0, 200),
      status: String(ch.status || (ch.opponentMatched ? "matched" : "pending")),
      payload: ch
    };
  }
  function sbUpsertChallenge(ch) {
    var cfg = getSbCfg();
    if (!cfg || !ch || !ch.id) return Promise.resolve(false);
    var endpoint = cfg.url + "/rest/v1/" + encodeURIComponent(cfg.table) + "?on_conflict=id";
    return fetch(endpoint, {
      method: "POST",
      headers: sbHeaders(cfg, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify([mapChallengeToRow(ch)])
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  function normalizeChallenge(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = String(raw.id || "").trim();
    if (!id) return null;
    var matchLabel = String(raw.matchLabel || raw.match_label || [raw.homeName, raw.awayName].filter(Boolean).join(" vs ") || raw.matchId || id).trim();
    var stakeNum = Number(raw.stake);
    return Object.assign({}, raw, {
      id: id,
      matchId: raw.matchId || raw.match_id || "",
      matchLabel: matchLabel,
      homeName: String(raw.homeName || raw.home_name || ""),
      awayName: String(raw.awayName || raw.away_name || ""),
      creatorName: String(raw.creatorName || raw.creator_name || "عضو"),
      creatorSide: raw.creatorSide === "away" ? "away" : "home",
      stake: Number.isFinite(stakeNum) && stakeNum > 0 ? stakeNum : 0,
      status: String(raw.status || (raw.opponentMatched ? "matched" : "pending")),
      opponentName: raw.opponentName || raw.opponent_name || "",
      opponentMatched: Boolean(raw.opponentMatched || raw.opponent_matched)
    });
  }
  function mergeChallenges(localList, remoteList) {
    var map = Object.create(null);
    var order = [];
    var lists = [Array.isArray(remoteList) ? remoteList : [], Array.isArray(localList) ? localList : []];
    for (var l = 0; l < lists.length; l++) {
      for (var i = 0; i < lists[l].length; i++) {
        var item = normalizeChallenge(lists[l][i]);
        if (!item) continue;
        if (!map[item.id]) {
          map[item.id] = item;
          order.push(item.id);
        } else {
          map[item.id] = normalizeChallenge(Object.assign({}, map[item.id], item));
        }
      }
    }
    return order.map(function (id) { return map[id]; });
  }
  function sbPullChallenges() {
    var cfg = getSbCfg();
    if (!cfg) return Promise.resolve(null);
    var endpoint = cfg.url + "/rest/v1/" + encodeURIComponent(cfg.table) + "?select=id,match_label,status,payload&limit=100";
    return fetch(endpoint, {
      method: "GET",
      headers: sbHeaders(cfg)
    }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (rows) {
      if (!Array.isArray(rows)) return null;
      return rows.map(mapRowToChallenge).map(normalizeChallenge).filter(Boolean);
    }).catch(function () { return null; });
  }
  var STORAGE_KEYS = {
    favTeam: "smm.favTeam",
    favLeague: "smm.favLeague",
    sub: "smm.challengeSub",
    onlineMembers: "smm.onlineSubscribers",
    challenges: "smm.userChallenges",
    ownerMode: "smm.ownerMode"
  };
  function getLang() {
    try {
      return (localStorage.getItem("smm.lang") || document.documentElement.lang || "ar").slice(0, 2);
    } catch (e) {
      return "ar";
    }
  }
  function getSelectedLeague() {
    try {
      var sel = document.getElementById("leagueSel");
      var v = (sel && sel.value) || localStorage.getItem("smm.league") || window.SMM_LEAGUE || "";
      v = String(v || "").trim();
      if (!v || v === "all" || v === "ALL" || v === "*") return "";
      return v;
    } catch (e) {
      return "";
    }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed != null ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }
  function emitState(extra) {
    try {
      window.dispatchEvent(new CustomEvent("smm:state-change", {
        detail: Object.assign({ league: getSelectedLeague(), source: "my-team" }, extra || {})
      }));
    } catch (e) {}
  }
  function sbHeaders(extra) {
    return Object.assign({
      "apikey": SUPABASE_KEY,
      "Authorization": "Bearer " + SUPABASE_KEY,
      "Content-Type": "application/json"
    }, extra || {});
  }
  function serializeChallengeRow(ch) {
    return {
      id: String(ch.id),
      creator_name: String(ch.creatorName || "User"),
      creator_payout: String((ch.creatorMethod || "PayPal") + (ch.creatorAccount ? (": " + ch.creatorAccount) : "")),
      match_label: String(ch.matchLabel || ""),
      team_pick: String(ch.creatorSide === "away" ? (ch.awayName || "Away") : (ch.homeName || "Home")),
      amount: String(ch.stake != null ? ch.stake : 1),
      opponent_name: ch.opponentName ? String(ch.opponentName) : null,
      opponent_payout: ch.opponentAccount
        ? String((ch.opponentMethod || "PayPal") + ": " + ch.opponentAccount)
        : (ch.opponentMethod || null),
      status: ch.opponentMatched ? "matched" : "open",
      updated_at: new Date().toISOString()
    };
  }
  function mergeRowIntoChallenge(row, existingList) {
    var prev = (existingList || []).find(function (item) { return String(item.id) === String(row.id); }) || {};
    var parts = String(row.match_label || "").split(" vs ");
    var homeName = prev.homeName || (parts[0] ? parts[0].trim() : "Home");
    var awayName = prev.awayName || (parts[1] ? parts[1].trim() : "Away");
    var creatorSide = prev.creatorSide || (row.team_pick === awayName ? "away" : "home");
    var stakeNum = Number(row.amount);
    var stake = Number.isFinite(stakeNum) && stakeNum > 0 ? stakeNum : (prev.stake || 1);
    var merged = Object.assign({}, prev, {
      id: String(row.id),
      matchId: prev.matchId || "",
      matchLabel: row.match_label || prev.matchLabel || (homeName + " vs " + awayName),
      homeName: homeName,
      awayName: awayName,
      creatorName: row.creator_name || prev.creatorName || "User",
      creatorMethod: prev.creatorMethod || "PayPal",
      creatorAccount: prev.creatorAccount || "",
      opponentName: row.opponent_name || prev.opponentName || "",
      opponentMethod: prev.opponentMethod || "PayPal",
      opponentAccount: prev.opponentAccount || "",
      opponentMatched: row.status === "matched" || !!prev.opponentMatched,
      creatorSide: creatorSide,
      stake: stake,
      feeRate: prev.feeRate != null ? prev.feeRate : PLATFORM_FEE_RATE,
      createdAt: row.created_at || prev.createdAt || new Date().toISOString()
    });
    if (!merged.inviteCode) {
      merged.inviteCode = makeChallengeCode(merged);
    }
    return merged;
  }
  function fetchChallengesFromSupabase() {
    return fetch(CHALLENGES_ENDPOINT + "?select=*&order=created_at.desc", {
      method: "GET",
      headers: sbHeaders(),
      cache: "no-store"
    })
      .then(function (res) {
        if (!res.ok) throw new Error("Supabase fetch failed: " + res.status);
        return res.json();
      })
      .then(function (rows) {
        if (!Array.isArray(rows)) return null;
        var localList = readJson(STORAGE_KEYS.challenges, []);
        var mapped = rows.map(function (r) { return mergeRowIntoChallenge(r, localList); });
        writeJson(STORAGE_KEYS.challenges, mapped);
        return mapped;
      })
      .catch(function () {
        return null;
      });
  }
  function upsertChallengeToSupabase(ch) {
    var payload = serializeChallengeRow(ch);
    return fetch(CHALLENGES_ENDPOINT + "?on_conflict=id", {
      method: "POST",
      headers: sbHeaders({ "Prefer": "resolution=merge-duplicates,return=representation" }),
      body: JSON.stringify(payload)
    }).catch(function () {
      return null;
    });
  }
  function upsertOnlineMember(subObj) {
    if (!subObj || !subObj.active) return;
    var members = readJson(STORAGE_KEYS.onlineMembers, []);
    var name = (subObj.memberName || "مشترك").trim();
    var method = subObj.payoutMethod || "PayPal";
    var account = (subObj.payoutAccount || "").trim();
    var key = (name + "|" + account).toLowerCase();
    var filtered = members.filter(function (m) {
      return ((String(m.name || "") + "|" + String(m.account || "")).toLowerCase()) !== key;
    });
    filtered.unshift({
      id: "SUB-" + key.replace(/[^a-z0-9\u0600-\u06ff]+/gi, "-").slice(0, 18),
      name: name,
      method: method,
      account: account,
      online: true,
      lastSeen: new Date().toISOString()
    });
    writeJson(STORAGE_KEYS.onlineMembers, filtered.slice(0, 50));
  }
  function buildTeamsMap(data) {
    var map = Object.create(null);
    var teams = data && data.teams;
    if (!teams) return map;
    function add(id, obj) {
      if (!id) return;
      var k = String(id).trim();
      if (!k) return;
      var name = typeof obj === "string" ? obj : (obj && (obj.name || obj.team_name || obj.title || obj.shortName)) || k;
      var logo = typeof obj === "object" && obj ? (obj.logo || obj.crest || obj.image || "") : "";
      map[k] = { id: k, name: name, logo: logo };
      var bare = k.replace(/^[ht]/i, "");
      if (bare && !map[bare]) map[bare] = { id: k, name: name, logo: logo };
    }
    if (Array.isArray(teams)) {
      teams.forEach(function (t) {
        if (t && typeof t === "object") add(t.id || t.team_id || t.code, t);
      });
    } else if (typeof teams === "object") {
      Object.keys(teams).forEach(function (k) { add(k, teams[k]); });
    }
    return map;
  }
  function resolveTeamName(rawId, fallback, teamsMap) {
    var k = rawId != null ? String(rawId).trim() : "";
    var fb = fallback != null ? String(fallback).trim() : "";
    var entry = (k && teamsMap[k]) || (fb && teamsMap[fb]) || null;
    if (entry && entry.name) return entry.name;
    return fb || k || "Team";
  }
  function collectMatches(data, teamsMap, leagueFilter) {
    var list = [];
    var seen = Object.create(null);
    function push(m, lg) {
      if (!m || typeof m !== "object") return;
      var leagueCode = String(lg || m.league || m.league_id || m.comp || "").trim();
      if (leagueFilter && leagueCode !== leagueFilter) return;
      var homeId = String(m.home_id || m.homeTeamId || m.home || "").trim();
      var awayId = String(m.away_id || m.awayTeamId || m.away || "").trim();
      var homeName = resolveTeamName(homeId, m.home_name || m.home, teamsMap);
      var awayName = resolveTeamName(awayId, m.away_name || m.away, teamsMap);
      var matchId = String(m.id || m.match_id || m.fixture_id || (homeId + "_vs_" + awayId + "_" + (m.date || "")));
      if (seen[matchId]) return;
      seen[matchId] = 1;
      var hg = (m.hg != null && m.hg !== "") ? Number(m.hg) : (m.home_goals != null ? Number(m.home_goals) : null);
      var ag = (m.ag != null && m.ag !== "") ? Number(m.ag) : (m.away_goals != null ? Number(m.away_goals) : null);
      list.push({
        id: matchId,
        league: leagueCode,
        date: String(m.date || m.utcDate || "").slice(0, 10),
        time: String(m.time || ""),
        homeId: homeId || homeName,
        awayId: awayId || awayName,
        homeName: homeName,
        awayName: awayName,
        hg: Number.isFinite(hg) ? hg : null,
        ag: Number.isFinite(ag) ? ag : null
      });
    }
    var mbl = (data && data.matches_by_league) || {};
    Object.keys(mbl).forEach(function (code) {
      var bucket = mbl[code];
      if (Array.isArray(bucket)) {
        bucket.forEach(function (m) { push(m, code); });
      } else if (bucket && typeof bucket === "object") {
        ["yesterday", "today", "tomorrow", "day_after", "upcoming", "results", "matches", "fixtures"].forEach(function (k) {
          if (Array.isArray(bucket[k])) bucket[k].forEach(function (m) { push(m, code); });
        });
      }
    });
    if (Array.isArray(data && data.matches)) {
      data.matches.forEach(function (m) { push(m, m.league || m.league_id || ""); });
    }
    return list.slice(0, 120);
  }
  function calcSettlement(stakeAmount, feeRate) {
    var stake = Math.max(0, Number(stakeAmount) || 0);
    var rate = Math.min(0.95, Math.max(0, Number(feeRate != null ? feeRate : PLATFORM_FEE_RATE) || 0));
    var totalPool = +(stake * 2).toFixed(2);
    var feeAmount = +(totalPool * rate).toFixed(2);
    var winnerPayout = +(totalPool - feeAmount).toFixed(2);
    var drawRefundEach = +((stake * (1 - rate))).toFixed(2);
    return {
      stake: stake,
      ratePercent: +(rate * 100).toFixed(1),
      totalPool: totalPool,
      feeAmount: feeAmount,
      winnerPayout: winnerPayout,
      drawRefundEach: drawRefundEach
    };
  }
  function evaluateChallenge(ch, matchObj) {
    if (!matchObj || matchObj.hg == null || matchObj.ag == null) {
      return { status: "pending", outcome: "pending", winnerSide: null };
    }
    var s = calcSettlement(ch.stake, ch.feeRate);
    if (matchObj.hg > matchObj.ag) {
      return {
        status: "settled",
        outcome: "home_win",
        winnerSide: "home",
        winnerName: ch.creatorSide === "home" ? ch.creatorName : (ch.opponentName || "الطرف الثاني"),
        payout: s.winnerPayout,
        fee: s.feeAmount
      };
    }
    if (matchObj.ag > matchObj.hg) {
      return {
        status: "settled",
        outcome: "away_win",
        winnerSide: "away",
        winnerName: ch.creatorSide === "away" ? ch.creatorName : (ch.opponentName || "الطرف الثاني"),
        payout: s.winnerPayout,
        fee: s.feeAmount
      };
    }
    return {
      status: "settled",
      outcome: "draw",
      winnerSide: null,
      refundEach: s.drawRefundEach,
      fee: s.feeAmount
    };
  }
  function makeChallengeCode(ch) {
    var payload = {
      id: ch.id,
      matchId: ch.matchId,
      matchLabel: ch.matchLabel,
      homeName: ch.homeName,
      awayName: ch.awayName,
      creatorSide: ch.creatorSide,
      stake: ch.stake,
      opponentName: ch.opponentName || "",
      owner: OWNER_NAME
    };
    try {
      return "SMM-" + btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).slice(0, 32);
    } catch (e) {
      return ch.id + "-" + ch.stake;
    }
  }
  function render(view) {
    if (!view) return;
    var isAr = getLang() === "ar";
    var leagueCode = getSelectedLeague();
    var favTeam = readJson(STORAGE_KEYS.favTeam, null);
    var sub = readJson(STORAGE_KEYS.sub, { active: false, memberName: "", payoutMethod: "PayPal", payoutAccount: "", plan: "monthly_symbolic" });
    if (sub && sub.active) upsertOnlineMember(sub);
    var onlineMembers = readJson(STORAGE_KEYS.onlineMembers, []);
    var challenges = readJson(STORAGE_KEYS.challenges, []);
    var ownerMode = OWNER_OK && !!readJson(STORAGE_KEYS.ownerMode, false);
    var isParaSelected = leagueCode.toLowerCase().indexOf("para") !== -1 || leagueCode === "hlpara" ||
      (favTeam && String(favTeam.league || "").toLowerCase().indexOf("para") !== -1);

    view.innerHTML = [
      '<div class="wrap">',
        '<div class="card" style="margin-bottom:12px;padding:14px">',
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">',
            '<b>⭐ ' + esc(isAr ? "فريقي المفضل" : "My Favorite Team") + '</b>',
            '<span style="font-size:12px;opacity:.85">' + esc(isAr ? ("المالك الرئيسي: " + OWNER_NAME) : ("Owner Account: " + OWNER_NAME)) + '</span>',
          '</div>',
          '<div id="favTeamBox" style="margin-top:8px">',
            (favTeam
              ? ('<div><b>' + esc(favTeam.name) + '</b>' + (favTeam.league ? (' <small style="opacity:.75">[' + esc(favTeam.league) + ']</small>') : '') + '</div>')
              : ('<p class="note" style="margin:4px 0 0">' + esc(isAr ? "لم تحدد فريقاً مفضلاً بعد. اختر فريقاً من قائمة الفرق أدناه." : "No favorite team selected yet. Pick one below.") + '</p>')
            ),
          '</div>',
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">',
            '<div style="display:flex;gap:6px;flex:1 1 100%;min-width:0;align-items:center">',
              '<span aria-hidden="true" style="padding:0 4px;font-size:15px">🔍</span>',
              '<input type="search" id="favTeamSearchInput" placeholder="' + esc(isAr ? "ابحث عن اسم الفريق أو الدوري..." : "Search team or league...") + '" autocomplete="off" style="flex:1;min-width:0;width:100%;padding:8px;border-radius:8px">',
              '<button type="button" id="clearFavTeamSearchBtn" class="btn" aria-label="' + esc(isAr ? "مسح البحث" : "Clear search") + '" title="' + esc(isAr ? "مسح البحث" : "Clear search") + '" style="padding:8px 10px">✕</button>',
            '</div>',
            '<select id="favTeamSelect" style="flex:1 1 100%;min-width:0;padding:8px;border-radius:8px">',
              '<option value="">' + esc(isAr ? "اختر فريقك المفضل..." : "Select favorite team...") + '</option>',
            '</select>',
            '<button type="button" id="saveFavTeamBtn" class="btn">' + esc(isAr ? "حفظ الفريق" : "Save Team") + '</button>',
            '<button type="button" id="toggleOwnerBtn" class="btn" style="opacity:.85' + (OWNER_OK ? '' : ';display:none') + '">' +
              esc(ownerMode ? (isAr ? "إخفاء لوحة المالك (Berra)" : "Hide Owner Panel") : (isAr ? "لوحة المالك (Berra)" : "Owner Panel (Berra)")) +
            '</button>',
          '</div>',
        '</div>',
        (isParaSelected
          ? (
              '<div class="card" style="margin-bottom:12px;padding:12px;border-color:rgba(250,204,21,.45)">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
                  '<b>♿ ' + esc(isAr ? "بطولات ذوي الهمم (Para Football)" : "Para Football Competitions") + '</b>' +
                  '<a class="btn" href="#/para" style="padding:6px 10px;font-size:12px">' +
                    esc(isAr ? "فتح بيانات وتفاصيل دوريات ذوي الهمم عبر Sii-Football®" : "Open Para Football data on Sii-Football®") +
                  '</a>' +
                '</div>' +
              '</div>'
            )
          : ''
        ),
        '<div class="card" style="margin-bottom:12px;padding:14px">',
          '<b>🎟️ ' + esc(isAr ? "الاشتراك الشهري الرمزي (بدون ربط بريد إلكتروني)" : "Symbolic Monthly Membership (No Email Required)") + '</b>',
          '<p class="note" style="margin:6px 0 10px">' +
            esc(isAr
              ? ("يُحفظ اشتراكك وبياناتك على هاتفك فقط. بعد التفعيل يظهر زر «تحدي المستخدمين» وقائمة المشتركين أونلاين؛ وتُوجَّه المدفوعات إلى حساب المالك (" + OWNER_NAME + ") عبر PayPal.")
              : ("Saved locally on your phone. Once active, User Challenges and the Online Subscribers list appear; payments go to owner " + OWNER_NAME + " via PayPal.")) +
          '</p>',
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">',
            '<input type="text" id="subMemberName" value="' + esc(sub.memberName || "") + '" placeholder="' + esc(isAr ? "اسمك أو لقبك في التحدي" : "Your display name / tag") + '" style="padding:8px;border-radius:8px">',
            '<select id="subPayoutMethod" style="padding:8px;border-radius:8px">',
              '<option value="PayPal"' + (sub.payoutMethod === "PayPal" ? " selected" : "") + '>PayPal</option>',
              '<option value="Bank Card"' + (sub.payoutMethod === "Bank Card" ? " selected" : "") + '>' + esc(isAr ? "بطاقة بنكية (Bank Card)" : "Bank Card") + '</option>',
            '</select>',
            '<input type="text" id="subPayoutAccount" value="' + esc(sub.payoutAccount || "") + '" placeholder="' + esc(isAr ? "حساب PayPal أو رقم/مرجع البطاقة" : "PayPal handle or card ref") + '" style="padding:8px;border-radius:8px">',
          '</div>',
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">',
            '<a class="btn" href="#/pay" style="padding:8px 12px">' +
              esc(isAr ? ("دفع الاشتراك الرمزي عبر PayPal (" + OWNER_NAME + ")") : ("Pay Symbolic Fee via PayPal (" + OWNER_NAME + ")")) +
            '</a>',
            '<button type="button" id="activateSubBtn" class="btn">' +
              esc(sub.active ? (isAr ? "تحديث بيانات الاشتراك النشط" : "Update Active Subscription") : (isAr ? "تفعيل الاشتراك الشهري الرمزي" : "Activate Symbolic Monthly Sub")) +
            '</button>',
            (sub.active
              ? ('<button type="button" id="deactivateSubBtn" class="btn" style="opacity:.75">' + esc(isAr ? "إلغاء التفعيل المحلي" : "Deactivate Local") + '</button>')
              : ''
            ),
          '</div>',
          '<p id="subStatusNote" class="note" style="margin:8px 0 0">' +
            (sub.active
              ? ('✅ ' + esc(isAr ? ("الاشتراك مفعل على هذا الهاتف باسم: " + (sub.memberName || "مستخدم") + " | الاستلام عبر: " + (sub.payoutMethod || "PayPal") + " (" + (sub.payoutAccount || "غير محدد") + ")") : ("Active locally for: " + (sub.memberName || "Member"))))
              : ('🔒 ' + esc(isAr ? "زر «تحدي المستخدمين» وقائمة المشتركين أونلاين مخفية حالياً حتى تفعيل الاشتراك الشهري الرمزي." : "User Challenges button and Online Subscribers list are hidden until subscription is activated."))) +
          '</p>',
        '</div>',
        '<div id="challengeGateArea">',
          (sub.active
            ? (
                '<div style="margin-bottom:12px">' +
                  '<button type="button" id="openChallengePanelBtn" class="btn" style="width:100%;padding:12px;font-weight:700;background:#16a34a;color:#fff">' +
                    '⚔️ ' + esc(isAr ? "تحدي المستخدمين (قائمة الأونلاين + مباراة + فريق + مطابقة المبلغ)" : "User Challenges (Online List + Match + Team + Equal Stake)") +
                  '</button>' +
                '</div>' +
                '<div id="challengePanel" class="card" style="margin-bottom:12px;padding:14px">' +
                  '<div style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,.12)">' +
                    '<b>🟢 ' + esc(isAr ? "المشتركون أونلاين (اختر شخصاً بالضغط على مؤشر/زر الاختيار)" : "Online Subscribers (Tap indicator/button to pick challenger)") + '</b>' +
                    '<div id="onlineMembersList" style="margin-top:8px;display:grid;gap:6px">' +
                      (onlineMembers.length
                        ? onlineMembers.map(function (m, idx) {
                            return (
                              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04);font-size:12px">' +
                                '<span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#22c55e;margin-inline-end:6px" title="Online"></span><b>' + esc(m.name || (isAr ? "مشترك" : "Member")) + '</b> <small style="opacity:.75">(' + esc(m.method || "PayPal") + ')</small></span>' +
                                '<button type="button" class="btn pickOnlineBtn" data-idx="' + idx + '" style="padding:5px 10px;font-size:11px">' +
                                  '📍 ' + esc(isAr ? "اختيار للتحدي" : "Select") +
                                '</button>' +
                              '</div>'
                            );
                          }).join("")
                        : ('<p class="note" style="margin:4px 0 0">' + esc(isAr ? "لا يوجد مشتركون أونلاين مسجلون بعد." : "No online subscribers yet.") + '</p>')
                      ) +
                    '</div>' +
                  '</div>' +
                  '<b>⚔️ ' + esc(isAr ? "إنشاء أو إرسال تحدٍ بالقيمة" : "Create & Send Challenge With Stake") + '</b>' +
                  '<p class="note" style="margin:6px 0 10px">' +
                    esc(isAr
                      ? ("اختر مباراة وفريقك، واكتب مبلغ التحدي (مثلاً 1). يجب أن يدخل الطرف الثاني نفس المبلغ بالضبط. نسبة التطبيق (" + (PLATFORM_FEE_RATE * 100) + "%) تُخصم آلياً من الفائز أو عند التعادل.")
                      : ("Pick a match and your team, then enter stake amount (e.g. 1). Opponent must match the exact same amount. App fee (" + (PLATFORM_FEE_RATE * 100) + "%) applies on win or draw.")) +
                  '</p>' +
                  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">' +
                    '<div style="display:flex;gap:6px;align-items:center;min-width:0;grid-column:1 / -1">' +
                      '<span aria-hidden="true" style="padding:0 2px;font-size:14px;flex:0 0 auto">🔍</span>' +
                      '<input type="search" id="chMatchSearchInput" placeholder="' + esc(isAr ? "ابحث عن مباراة أو فريق..." : "Search match or team...") + '" autocomplete="off" style="flex:1;min-width:0;width:100%;padding:8px;border-radius:8px">' +
                      '<button type="button" id="clearChMatchSearchBtn" class="btn" aria-label="' + esc(isAr ? "مسح بحث المباراة" : "Clear match search") + '" title="' + esc(isAr ? "مسح بحث المباراة" : "Clear match search") + '" style="padding:8px 10px;flex:0 0 auto">✕</button>' +
                    '</div>' +
                    '<select id="chMatchSelect" style="padding:8px;border-radius:8px;min-width:0;grid-column:1 / -1">' +
                      '<option value="">' + esc(isAr ? "اختر مباراة..." : "Select a match...") + '</option>' +
                    '</select>' +
                    '<select id="chSideSelect" style="padding:8px;border-radius:8px">' +
                      '<option value="home">' + esc(isAr ? "أختار الفريق الأول (Home)" : "Pick Home Team") + '</option>' +
                      '<option value="away">' + esc(isAr ? "أختار الفريق الثاني (Away)" : "Pick Away Team") + '</option>' +
                    '</select>' +
                    '<input type="number" id="chStakeInput" min="0.5" step="0.5" value="1" placeholder="' + esc(isAr ? "قيمة التحدي ($)" : "Stake amount ($)") + '" style="padding:8px;border-radius:8px">' +
                    '<input type="text" id="chOpponentName" placeholder="' + esc(isAr ? "اسم المتحدَّى من القائمة أو يدوياً" : "Selected or typed opponent") + '" style="padding:8px;border-radius:8px">' +
                  '</div>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center">' +
                    '<button type="button" id="toggleChallengeGuideBtn" class="btn" style="padding:6px 12px">' + esc(isAr ? "كيف يعمل التحدي؟" : "How Challenge Works?") + '</button>' +
                    '<button type="button" id="createChallengeBtn" class="btn">' + esc(isAr ? "إرسال/إنشاء التحدي وتوليد كود الدعوة" : "Send/Create Challenge & Code") + '</button>' +
                    '<a class="btn" href="#/pay" style="padding:8px 12px">' +
                      esc(isAr ? ("إرسال مبلغ التحدي إلى PayPal (" + OWNER_NAME + ")") : ("Send Stake to PayPal (" + OWNER_NAME + ")")) +
                    '</a>' +
                  '</div>' +
                  '<div id="challengeGuideBox" style="display:none;padding:10px 12px;margin-top:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.03)">' +
                    '<p style="margin:0 0 6px;font-weight:700">' + esc(isAr ? "خطوات التحدي بين الأصدقاء:" : "Steps to Challenge Friends:") + '</p>' +
                    '<ul style="margin:0;padding-inline-start:18px;line-height:1.6">' +
                      '<li>' + esc(isAr ? "1. ابحث عن المباراة أو الفريق عبر 🔎 واختر المباراة ثم حدّد فريقك (Home أو Away)." : "1. Search via 🔎, pick the match, and choose your side (Home or Away).") + '</li>' +
                      '<li>' + esc(isAr ? "2. اختر صديقك أو اكتب اسمه، ثم أدخل مبلغ التحدي (يجب أن يدخل الطرف الثاني نفس المبلغ بالضبط)." : "2. Pick or type your friend's name, then enter the stake (opponent must enter the exact same amount).") + '</li>' +
                      '<li>' + esc(isAr ? "3. أنشئ التحدي لتوليد كود الدعوة ومشاركته؛ وتُخصم نسبة التطبيق آلياً عند التسوية." : "3. Create the challenge to get and share the invite code; platform fee is deducted automatically on settlement.") + '</li>' +
                    '</ul>' +
                  '</div>' +
                  '<div id="challengeInviteBox" style="margin-top:10px"></div>' +
                  '<div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12)">' +
                    '<div style="font-size:12px;font-weight:700;margin-bottom:6px">' + esc(isAr ? "قبول تحدٍ من صديق (إلزام مطابقة المبلغ)" : "Accept Friend Challenge (Exact Stake Match Required)") + '</div>' +
                    '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                      '<input type="text" id="acceptChallengeId" placeholder="' + esc(isAr ? "معرّف التحدي (مثال: CH-...)" : "Challenge ID (e.g. CH-...)") + '" style="flex:1;min-width:150px;padding:8px;border-radius:8px">' +
                      '<input type="number" id="acceptStakeInput" min="0.5" step="0.5" placeholder="' + esc(isAr ? "أدخل نفس المبلغ بالضبط" : "Enter exact same amount") + '" style="width:170px;padding:8px;border-radius:8px">' +
                      '<input type="text" id="acceptOpponentName" placeholder="' + esc(isAr ? "اسمك كمتحدٍ ثانٍ" : "Your opponent name") + '" style="width:160px;padding:8px;border-radius:8px">' +
                      '<button type="button" id="acceptChallengeBtn" class="btn">' + esc(isAr ? "تأكيد ومطابقة المبلغ" : "Match & Join") + '</button>' +
                    '</div>' +
                    '<div id="acceptChallengeStatus" class="note" style="margin-top:6px"></div>' +
                  '</div>' +
                '</div>'
              )
            : ''
          ),
        '</div>',
        (ownerMode
          ? (
              '<div id="ownerSettlementPanel" class="card" style="margin-bottom:12px;padding:14px;border-color:rgba(56,189,248,.5)">' +
                '<b>👑 ' + esc(isAr ? ("لوحة المالك الرئيسية — " + OWNER_NAME) : ("Owner Settlement Console — " + OWNER_NAME)) + '</b>' +
                '<p class="note" style="margin:6px 0 10px">' +
                  esc(isAr
                    ? "تُعرض هنا التحديات المسجلة على الجهاز مع احتساب صافي المستحق للإرسال للفائز أو لكل طرف عند التعادل بعد خصم عمولة التطبيق."
                    : "Displays recorded challenges with net payout to winner or refund per side on draw after app fee deduction.") +
                '</p>' +
                '<div id="ownerSettlementList"></div>' +
              '</div>'
            )
          : ''
        ),
        '<div class="card" style="padding:14px">' +
          '<b>🏆 ' + esc(isAr ? "سجل التحديات الحالية والنتائج" : "Active & Settled Challenges") + '</b>' +
          '<div id="challengesList" style="margin-top:8px"></div>' +
        '</div>' +
      '</div>'
    ].join("");

    var fallbackTeams = [
      { id: "wydad", name: "الوداد الرياضي (Wydad AC)", league: "Botola Pro" },
      { id: "raja", name: "الرجاء الرياضي (Raja CA)", league: "Botola Pro" },
      { id: "far", name: "الجيش الملكي (AS FAR)", league: "Botola Pro" },
      { id: "rsb", name: "نهضة بركان (RS Berkane)", league: "Botola Pro" },
      { id: "real-madrid", name: "Real Madrid", league: "La Liga" },
      { id: "barcelona", name: "FC Barcelona", league: "La Liga" },
      { id: "man-city", name: "Manchester City", league: "Premier League" },
      { id: "arsenal", name: "Arsenal", league: "Premier League" }
    ];
    var fallbackMatches = [
      { id: "m-derby-botola", league: "Botola Pro", homeId: "wydad", awayId: "raja", homeName: "الوداد الرياضي (Wydad AC)", awayName: "الرجاء الرياضي (Raja CA)", date: "Today" },
      { id: "m-clasico", league: "La Liga", homeId: "real-madrid", awayId: "barcelona", homeName: "Real Madrid", awayName: "FC Barcelona", date: "Today" },
      { id: "m-epl", league: "Premier League", homeId: "man-city", awayId: "arsenal", homeName: "Manchester City", awayName: "Arsenal", date: "Upcoming" }
    ];

    var allTeams = fallbackTeams.slice();
    var allMatches = fallbackMatches.slice();

    function populateTeamsSelect(filterText) {
      var sel = view.querySelector("#favTeamSelect");
      if (!sel) return;
      var q = String(filterText || "").trim().toLowerCase();
      var lg = String(leagueCode || "").trim().toLowerCase();
      var byLeague = allTeams;
      if (lg && lg !== "all") {
        var matchedLg = allTeams.filter(function (t) {
          var tLg = String(t.league || "").toLowerCase();
          var tId = String(t.id || "").toLowerCase();
          return tLg.indexOf(lg) !== -1 || tId.indexOf(lg) !== -1;
        });
        if (matchedLg.length) byLeague = matchedLg;
      }
      var list = byLeague.filter(function (t) {
        if (!q) return true;
        return String(t.name || "").toLowerCase().indexOf(q) !== -1 || String(t.league || "").toLowerCase().indexOf(q) !== -1;
      });
      if (!list.length && q) {
        list = allTeams.filter(function (t) {
          return String(t.name || "").toLowerCase().indexOf(q) !== -1 || String(t.league || "").toLowerCase().indexOf(q) !== -1;
        });
      }
      if (!list.length) list = byLeague.length ? byLeague : allTeams;
      var currentVal = (favTeam && favTeam.id) || sel.value || "";
      var opts = ["<option value=\"\">" + esc(isAr ? "اختر فريقك المفضل..." : "Select favorite team...") + "</option>"];
      list.forEach(function (t) {
        var selected = currentVal && String(currentVal) === String(t.id) ? " selected" : "";
        opts.push("<option value=\"" + esc(t.id) + "\" data-name=\"" + esc(t.name) + "\" data-league=\"" + esc(t.league || "") + "\"" + selected + ">" + esc(t.name + (t.league ? (" (" + t.league + ")") : "")) + "</option>");
      });
      sel.innerHTML = opts.join("");
    }

    function populateMatchesSelect(filterText) {
      var sel = view.querySelector("#chMatchSelect");
      if (!sel) return;
      var q = String(filterText || "").trim().toLowerCase();
      var list = allMatches.filter(function (m) {
        if (!q) return true;
        var label = [m.homeName, m.awayName, m.league].filter(Boolean).join(" ").toLowerCase();
        return label.indexOf(q) !== -1;
      });
      var opts = ['<option value="">' + esc(isAr ? "اختر مباراة..." : "Select a match...") + '</option>'];
      list.forEach(function (m) {
        var label = (m.homeName || "Home") + " vs " + (m.awayName || "Away") + (m.league ? (" [" + m.league + "]") : "");
        opts.push('<option value="' + esc(m.id) + '" data-home="' + esc(m.homeName || "Home") + '" data-away="' + esc(m.awayName || "Away") + '" data-league="' + esc(m.league || "") + '">' + esc(label) + '</option>');
      });
      sel.innerHTML = opts.join("");
    }

    function applyDataSource(rawData) {
      if (!rawData || typeof rawData !== "object") return;
      var tMap = buildTeamsMap(rawData);
      var collected = collectMatches(rawData, tMap, "");
      if (collected && collected.length) {
        allMatches = collected;
        var seenTeams = Object.create(null);
        var extractedTeams = [];
        Object.keys(tMap).forEach(function (k) {
          var entry = tMap[k];
          if (!entry || !entry.name) return;
          var key = String(entry.name).toLowerCase();
          if (seenTeams[key]) return;
          seenTeams[key] = true;
          extractedTeams.push({ id: k, name: entry.name, league: entry.league || "" });
        });
        if (extractedTeams.length) allTeams = extractedTeams;
      }
      populateTeamsSelect((view.querySelector("#favTeamSearchInput") && view.querySelector("#favTeamSearchInput").value) || "");
      populateMatchesSelect((view.querySelector("#chMatchSearchInput") && view.querySelector("#chMatchSearchInput").value) || "");
    }

    function renderChallenges() {
      var listEl = view.querySelector("#challengesList");
      if (listEl) {
        challenges = readJson(STORAGE_KEYS.challenges, []);
        if (!challenges.length) {
          listEl.innerHTML = '<p class="note" style="margin:4px 0 0">' + esc(isAr ? "لا توجد تحديات مسجلة بعد." : "No challenges recorded yet.") + '</p>';
        } else {
          listEl.innerHTML = challenges.map(function (ch) {
            var sCalc = calcSettlement(ch.stake, ch.feeRate);
            var statusLabel = ch.status === "settled"
              ? (isAr ? "محسوم" : "Settled")
              : (ch.matched ? (isAr ? "متطابق وجاهز" : "Matched") : (isAr ? "بانتظار مطابقة المبلغ" : "Awaiting Match"));
            return (
              '<div style="padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);font-size:12px">' +
                '<div><b>' + esc(ch.matchLabel || ch.id) + '</b> — <span style="opacity:.8">' + esc(statusLabel) + '</span></div>' +
                '<div style="margin-top:4px;opacity:.9">' +
                  esc((isAr ? "الطرف الأول: " : "Creator: ") + (ch.creatorName || "-") + " (" + (ch.creatorSide || "home") + ") | " + (isAr ? "الطرف الثاني: " : "Opponent: ") + (ch.opponentName || "-") + " | " + (isAr ? "المبلغ: $" : "Stake: $") + ch.stake + " | " + (isAr ? "صافي الفائز: $" : "Net Win: $") + sCalc.winnerPayout) +
                '</div>' +
                '<div style="margin-top:4px;font-family:monospace;opacity:.85">ID: ' + esc(ch.id) + '</div>' +
              '</div>'
            );
          }).join("");
        }
      }

      var ownerBox = view.querySelector("#ownerSettlementList");
      if (ownerBox) {
        var settledList = (readJson(STORAGE_KEYS.challenges, []) || []);
        if (!settledList.length) {
          ownerBox.innerHTML = '<p class="note">' + esc(isAr ? "لا توجد تحديات للتسوية." : "No challenges to settle.") + '</p>';
        } else {
          ownerBox.innerHTML = settledList.map(function (ch) {
            var ev = evaluateChallenge(ch, null);
            return (
              '<div style="padding:8px 10px;margin-bottom:6px;border-radius:8px;background:rgba(56,189,248,.08);font-size:12px">' +
                '<b>' + esc(ch.id) + '</b>: ' + esc(ch.matchLabel || "") + ' — ' +
                esc((isAr ? "المبلغ: $" : "Stake: $") + ev.stake + " | " + (isAr ? "صافي الفائز: $" : "Winner Net: $") + ev.winnerPayout + " | " + (isAr ? "عمولة التطبيق: $" : "Fee: $") + ev.feeAmount) +
              '</div>'
            );
          }).join("");
        }
      }
    }

    populateTeamsSelect("");
    populateMatchesSelect("");
    renderChallenges();

    if (window.SMM_STATIC_DATA) {
      applyDataSource(window.SMM_STATIC_DATA);
    } else if (typeof fetch === "function") {
      fetch("./data/static.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d) applyDataSource(d);
      }).catch(function () {});
    }


    (function applyBalancedButtonSizing() {
      var btns = view.querySelectorAll("button.btn, a.btn");
      btns.forEach(function (el) {
        if (el.id === "clearFavTeamSearchBtn" || el.id === "clearChMatchSearchBtn") {
          el.style.setProperty("width", "36px", "important");
          el.style.setProperty("min-width", "36px", "important");
          el.style.setProperty("max-width", "36px", "important");
          el.style.setProperty("height", "36px", "important");
          el.style.setProperty("padding", "0", "important");
          el.style.setProperty("font-size", "13px", "important");
          el.style.setProperty("line-height", "1", "important");
          el.style.setProperty("flex", "0 0 36px", "important");
          el.style.setProperty("display", "inline-flex", "important");
          el.style.setProperty("align-items", "center", "important");
          el.style.setProperty("justify-content", "center", "important");
          return;
        }
        if (el.id === "openChallengePanelBtn") {
          el.style.setProperty("width", "auto", "important");
          el.style.setProperty("min-width", "200px", "important");
          el.style.setProperty("max-width", "100%", "important");
          el.style.setProperty("height", "auto", "important");
          el.style.setProperty("padding", "8px 14px", "important");
          el.style.setProperty("font-size", "13px", "important");
          el.style.setProperty("line-height", "1.35", "important");
          el.style.setProperty("display", "inline-flex", "important");
          el.style.setProperty("align-items", "center", "important");
          el.style.setProperty("justify-content", "center", "important");
          return;
        }
        el.style.setProperty("width", "auto", "important");
        el.style.setProperty("max-width", "100%", "important");
        el.style.setProperty("height", "auto", "important");
        el.style.setProperty("padding", "7px 12px", "important");
        el.style.setProperty("font-size", "13px", "important");
        el.style.setProperty("line-height", "1.35", "important");
        el.style.setProperty("white-space", "normal", "important");
        el.style.setProperty("text-align", "center", "important");
        if (el.tagName === "A") {
          el.style.setProperty("display", "inline-flex", "important");
          el.style.setProperty("align-items", "center", "important");
          el.style.setProperty("justify-content", "center", "important");
        }
      });
    })();

    var saveFavBtn = view.querySelector("#saveFavTeamBtn");
    var favSel = view.querySelector("#favTeamSelect");
    var searchInp = view.querySelector("#favTeamSearchInput");
    var clearSearchBtn = view.querySelector("#clearFavTeamSearchBtn");
    var toggleGuideBtn = view.querySelector("#toggleChallengeGuideBtn");
    var guideBox = view.querySelector("#challengeGuideBox");
    var toggleOwnerBtn = view.querySelector("#toggleOwnerBtn");
    var activateSubBtn = view.querySelector("#activateSubBtn");
    var deactivateSubBtn = view.querySelector("#deactivateSubBtn");
    var openChallengePanelBtn = view.querySelector("#openChallengePanelBtn");
    var challengePanel = view.querySelector("#challengePanel");
    var chMatchSearchInput = view.querySelector("#chMatchSearchInput");
    var clearChMatchSearchBtn = view.querySelector("#clearChMatchSearchBtn");
    var createChallengeBtn = view.querySelector("#createChallengeBtn");
    var acceptChallengeBtn = view.querySelector("#acceptChallengeBtn");

    if (searchInp) {
      searchInp.addEventListener("input", function () {
        populateTeamsSelect(searchInp.value);
      });
    }
    if (clearSearchBtn && searchInp) {
      clearSearchBtn.addEventListener("click", function () {
        searchInp.value = "";
        populateTeamsSelect("");
        searchInp.focus();
      });
    }
    if (chMatchSearchInput) {
      chMatchSearchInput.addEventListener("input", function () {
        populateMatchesSelect(chMatchSearchInput.value);
      });
    }
    if (clearChMatchSearchBtn && chMatchSearchInput) {
      clearChMatchSearchBtn.addEventListener("click", function () {
        chMatchSearchInput.value = "";
        populateMatchesSelect("");
        chMatchSearchInput.focus();
      });
    }
    if (openChallengePanelBtn && challengePanel) {
      openChallengePanelBtn.addEventListener("click", function () {
        challengePanel.style.display = (challengePanel.style.display === "none") ? "block" : "none";
      });
    }
    if (toggleGuideBtn && guideBox) {
      toggleGuideBtn.addEventListener("click", function () {
        guideBox.style.display = (guideBox.style.display === "none" || !guideBox.style.display) ? "block" : "none";
      });
    }
    if (saveFavBtn && favSel) {
      saveFavBtn.addEventListener("click", function () {
        var opt = favSel.options[favSel.selectedIndex];
        var val = favSel.value;
        if (!val) {
          localStorage.removeItem(STORAGE_KEYS.favTeam);
        } else {
          writeJson(STORAGE_KEYS.favTeam, {
            id: val,
            name: (opt && (opt.getAttribute("data-name") || opt.textContent)) || val,
            league: (opt && opt.getAttribute("data-league")) || ""
          });
        }
        emitState({ favTeamId: val });
        render(view);
      });
    }
    if (toggleOwnerBtn) {
      toggleOwnerBtn.addEventListener("click", function () {
        writeJson(STORAGE_KEYS.ownerMode, !ownerMode);
        render(view);
      });
    }
    if (activateSubBtn) {
      activateSubBtn.addEventListener("click", function () {
        var mName = (view.querySelector("#subMemberName") && view.querySelector("#subMemberName").value.trim()) || (isAr ? "مشترك" : "Member");
        var pMethod = (view.querySelector("#subPayoutMethod") && view.querySelector("#subPayoutMethod").value) || "PayPal";
        var pAcc = (view.querySelector("#subPayoutAccount") && view.querySelector("#subPayoutAccount").value.trim()) || "";
        var nextSub = {
          active: true,
          memberName: mName,
          payoutMethod: pMethod,
          payoutAccount: pAcc,
          plan: "monthly_symbolic",
          activatedAt: new Date().toISOString()
        };
        writeJson(STORAGE_KEYS.sub, nextSub);
        upsertOnlineMember(nextSub);
        emitState({ subscriptionActive: true });
        render(view);
      });
    }
    if (deactivateSubBtn) {
      deactivateSubBtn.addEventListener("click", function () {
        writeJson(STORAGE_KEYS.sub, {
          active: false,
          memberName: (view.querySelector("#subMemberName") && view.querySelector("#subMemberName").value.trim()) || "",
          payoutMethod: (view.querySelector("#subPayoutMethod") && view.querySelector("#subPayoutMethod").value) || "PayPal",
          payoutAccount: (view.querySelector("#subPayoutAccount") && view.querySelector("#subPayoutAccount").value.trim()) || "",
          plan: "monthly_symbolic"
        });
        emitState({ subscriptionActive: false });
        render(view);
      });
    }
    view.querySelectorAll(".pickOnlineBtn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-idx"));
        var chosen = onlineMembers[idx];
        var oppInput = view.querySelector("#chOpponentName");
        if (chosen && oppInput) {
          oppInput.value = chosen.name || "";
          oppInput.setAttribute("data-payout-method", chosen.method || "PayPal");
          oppInput.setAttribute("data-payout-account", chosen.account || "");
          oppInput.focus();
        }
      });
    });
    if (createChallengeBtn) {
      createChallengeBtn.addEventListener("click", function () {
        var mSel = view.querySelector("#chMatchSelect");
        var sideSel = view.querySelector("#chSideSelect");
        var stakeInp = view.querySelector("#chStakeInput");
        var oppInp = view.querySelector("#chOpponentName");
        var inviteBox = view.querySelector("#challengeInviteBox");
        var mOpt = mSel && mSel.options[mSel.selectedIndex];
        var matchId = (mSel && mSel.value) || "";
        var homeName = (mOpt && mOpt.getAttribute("data-home")) || "Home";
        var awayName = (mOpt && mOpt.getAttribute("data-away")) || "Away";
        var leagueLg = (mOpt && mOpt.getAttribute("data-league")) || leagueCode;
        var stakeVal = Number(stakeInp && stakeInp.value);
        if (!matchId || !Number.isFinite(stakeVal) || stakeVal < 0.5) {
          if (inviteBox) {
            inviteBox.innerHTML = '<p class="note" style="color:#f87171">' + esc(isAr ? "اختر مباراة وأدخل مبلغ تحدٍ صالح (0.5 أو أكثر)." : "Pick a match and enter a valid stake (>= 0.5).") + '</p>';
          }
          return;
        }
        var chId = "CH-" + Date.now().toString(36).toUpperCase();
        var chObj = normalizeChallenge({
          id: chId,
          matchId: matchId,
          matchLabel: homeName + " vs " + awayName,
          homeName: homeName,
          awayName: awayName,
          league: leagueLg,
          creatorName: sub.memberName || (isAr ? "مشترك" : "Member"),
          creatorSide: (sideSel && sideSel.value) || "home",
          creatorMethod: sub.payoutMethod || "PayPal",
          creatorAccount: sub.payoutAccount || "",
          opponentName: (oppInp && oppInp.value.trim()) || "",
          opponentMethod: (oppInp && oppInp.getAttribute("data-payout-method")) || "PayPal",
          opponentAccount: (oppInp && oppInp.getAttribute("data-payout-account")) || "",
          stake: stakeVal,
          feeRate: PLATFORM_FEE_RATE,
          status: "open",
          matched: false,
          createdAt: new Date().toISOString()
        });
        var curList = readJson(STORAGE_KEYS.challenges, []);
        curList.unshift(chObj);
        writeJson(STORAGE_KEYS.challenges, curList);
        if (typeof sbUpsertChallenge === "function") {
          try { sbUpsertChallenge(chObj); } catch (e) {}
        }
        var inviteCode = makeChallengeCode(chObj);
        if (inviteBox) {
          inviteBox.innerHTML =
            '<div style="padding:10px;border-radius:8px;border:1px solid rgba(34,197,94,.4);background:rgba(34,197,94,.08);font-size:12px">' +
              '<div><b>' + esc(isAr ? "تم إنشاء التحدي — كود الدعوة:" : "Challenge Created — Invite Code:") + '</b></div>' +
              '<div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap">' +
                '<input type="text" id="challengeInviteCode" readonly value="' + esc(chObj.id) + '" style="flex:1;min-width:140px;padding:6px 8px;border-radius:6px;font-family:monospace">' +
                '<button type="button" id="copyChallengeCodeBtn" class="btn" style="padding:6px 10px">' + esc(isAr ? "نسخ الكود" : "Copy Code") + '</button>' +
                '<span id="copyChallengeCodeStatus" class="note"></span>' +
              '</div>' +
              '<div class="note" style="margin-top:6px;word-break:break-all">Token: ' + esc(inviteCode) + '</div>' +
            '</div>';
        }
        renderChallenges();
      });
    }
    if (acceptChallengeBtn) {
      acceptChallengeBtn.addEventListener("click", function () {
        var idInp = view.querySelector("#acceptChallengeId");
        var stakeInp = view.querySelector("#acceptStakeInput");
        var nameInp = view.querySelector("#acceptOpponentName");
        var statusEl = view.querySelector("#acceptChallengeStatus");
        var targetId = String((idInp && idInp.value) || "").trim();
        var enteredStake = Number(stakeInp && stakeInp.value);
        var oppName = String((nameInp && nameInp.value) || sub.memberName || "").trim();
        var curList = readJson(STORAGE_KEYS.challenges, []);
        var idx = curList.findIndex(function (item) { return String(item.id) === targetId; });
        if (idx === -1) {
          if (statusEl) statusEl.textContent = isAr ? "لم يتم العثور على معرّف التحدي." : "Challenge ID not found.";
          return;
        }
        var target = curList[idx];
        if (!Number.isFinite(enteredStake) || Math.abs(enteredStake - Number(target.stake)) > 0.0001) {
          if (statusEl) statusEl.textContent = isAr ? ("يجب إدخال نفس مبلغ التحدي بالضبط ($" + target.stake + ").") : ("Must enter exact same stake ($" + target.stake + ").");
          return;
        }
        target.matched = true;
        target.status = "matched";
        target.opponentName = oppName || target.opponentName || (isAr ? "منافس" : "Challenger");
        target.opponentMethod = sub.payoutMethod || target.opponentMethod || "PayPal";
        target.opponentAccount = sub.payoutAccount || target.opponentAccount || "";
        curList[idx] = target;
        writeJson(STORAGE_KEYS.challenges, curList);
        if (typeof sbUpsertChallenge === "function") {
          try { sbUpsertChallenge(target); } catch (e) {}
        }
        if (statusEl) statusEl.textContent = isAr ? "تمت مطابقة المبلغ وتأكيد الانضمام للتحدي بنجاح." : "Stake matched and challenge joined.";
        renderChallenges();
      });
    }
  }
  view.addEventListener("click", function (ev) {
  var btn = ev.target && ev.target.closest && ev.target.closest("#copyChallengeCodeBtn");
  if (!btn) return;
  var codeEl = view.querySelector("#challengeInviteCode");
  var statusEl = view.querySelector("#copyChallengeCodeStatus");
  var text = (codeEl && (codeEl.value || codeEl.textContent) || "").trim();
  if (!text) return;
  var done = function () { if (statusEl) statusEl.textContent = "تم النسخ ✓"; };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(function () { done(); });
  } else {
    done();
  }
});
window.smmMyTeam = function (view) {
    render(view);
  };
  window.addEventListener("smm:state-change", function (ev) {
    var detail = (ev && ev.detail) || {};
    if (detail.source === "my-team") return;
    if ((location.hash || "#/") === "#/my-team") {
      render(document.getElementById("view"));
    }
  });
  if (location.hash === "#/my-team") window.dispatchEvent(new Event("hashchange"));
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
