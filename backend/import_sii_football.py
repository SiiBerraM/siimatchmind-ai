"""استيراد بيانات Sii-Football إلى قاعدة SiiMatchMind
دون المساس ببقية البيانات أو إعدادات التطبيق. التشغيل من مجلد backend:
    python import_sii_football.py
"""
import json
import os
import re
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

import db

BASE_URLS = [
    "https://siiberram.github.io/Sii-Football/api/para/",
    "https://siiberram.github.io/Sii-Football/api/",
]

LOCAL_API_DIRS = []  # المصدر الوحيد: الرابط العام لـ Sii-Football

SOURCE = "sii-football"

CATEGORY_LABELS = {
    "amputee-football": "Amputee Football (WAFF)",
    "amputee": "Amputee Football (WAFF)",
    "blind-football": "Blind Football (IBSA)",
    "blind": "Blind Football (IBSA)",
    "cp-football": "CP Football (IFCPF)",
    "para": "Para / CP Football (IFCPF)",
    "deaf-football": "Deaf Football (ICSD / Deaflympics)",
    "deaf": "Deaf Football (ICSD / Deaflympics)",
    "powerchair-football": "Powerchair Football (FIPFA)",
    "powerchair": "Powerchair Football (FIPFA)",
    "short-stature-football": "Short Stature Football",
    "world-football": "World Football (Sii-Football)",
    "basketball": "Basketball (Sii-Football)",
    "motorsport": "Motorsport (Sii-Football)",
    "tennis": "Tennis (Sii-Football)",
    "volleyball": "Volleyball (Sii-Football)",
    "handball": "Handball (Sii-Football)",
    "multi-sport": "Multi-Sport (Sii-Football)",
}


def _slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s or "").lower()).strip("-") or "unknown"


def _label_for_category(cat):
    c = str(cat or "").strip().lower()
    if not c:
        return "Sii-Football Category"
    if c in CATEGORY_LABELS:
        return CATEGORY_LABELS[c]
    return " ".join(part.capitalize() for part in c.replace("-", " ").split())


def _get(filename):
    # أولوية القراءة من الملفات المحلية المحدّثة إن وُجدت، ثم الروابط البعيدة
    for api_dir in LOCAL_API_DIRS:
        local_path = os.path.join(api_dir, filename)
        if os.path.isfile(local_path):
            try:
                with open(local_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass

    last_err = None
    for base in BASE_URLS:
        url = base + filename
        try:
            req = Request(url, headers={"User-Agent": "SiiMatchMind/1.0"})
            with urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Failed to fetch {filename}: {last_err}")


def _parse_date(val):
    if not val:
        return datetime.now(timezone.utc)
    s = str(val).strip()
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception:
        return datetime.now(timezone.utc)


def build(matches_doc, leagues_doc=None, teams_doc=None):
    rows, teams, leagues = [], {}, {}
    all_matches = list((matches_doc or {}).get("matches") or [])

    for idx, m in enumerate(all_matches, start=1):
        cat = str(m.get("category") or m.get("sport") or "general").strip().lower()
        if str(m.get("match_id", "")).startswith("fd-"):
            continue
        dv = m.get("date_utc")
        if not dv or str(dv)[:4] not in ("2026", "2027"):
            continue

        raw_status = str(m.get("status") or "").strip().lower()
        if raw_status in ("finished", "played", "ft", "completed"):
            hg = m.get("home_score")
            ag = m.get("away_score")
            if hg is None or ag is None:
                continue
            status = "played"
        elif raw_status in ("scheduled", "upcoming", "fixture", "not_started", "ns"):
            hg = ag = None
            status = "scheduled"
        else:
            continue

        home_name = m["home_team"]["name"] if isinstance(m.get("home_team"), dict) else str(m.get("home_team") or "").strip()
        away_name = m["away_team"]["name"] if isinstance(m.get("away_team"), dict) else str(m.get("away_team") or "").strip()
        if not home_name or not away_name:
            continue

        d = _parse_date(m.get("date_utc") or m.get("date") or m.get("fetched_at"))
        sport_id = m.get("sport_id") or cat
        ns = cat if sport_id == "para-football" else sport_id
        code = "SF-" + _slug(m.get("competition_id") or sport_id)
        cname = m.get("competition_name") or _label_for_category(cat)
        sname = m.get("sport_name") or _label_for_category(sport_id)
        label = cname if sport_id == "football" else f"{sname} · {cname}"
        hid = f"sf:{_slug(ns)}:{_slug(home_name)}"
        aid = f"sf:{_slug(ns)}:{_slug(away_name)}"
        mid = "sf-" + _slug(m.get("match_id") or m.get("id") or f"{cat}-{idx}")

        rows.append({
            "id": mid,
            "date": d.date().isoformat(),
            "time": d.strftime("%H:%M"),
            "round": None,
            "season": str(d.year),
            "league": code,
            "home": hid,
            "away": aid,
            "hg": hg,
            "ag": ag,
            "status": status,
        })
        teams[hid] = home_name
        teams[aid] = away_name
        leagues.setdefault(code, label)

    return rows, teams, leagues


def save(rows, teams, leagues):
    with db.connect() as con:
        for r in rows:
            con.execute(
                "INSERT INTO matches(id,date,time,round,season,league,home,away,hg,ag,status,source) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) "
                "ON CONFLICT(id) DO UPDATE SET date=excluded.date,time=excluded.time,round=excluded.round,season=excluded.season,"
                "league=excluded.league,hg=excluded.hg,ag=excluded.ag,status=excluded.status",
                (r["id"], r["date"], r["time"], r["round"], r["season"], r["league"], r["home"], r["away"],
                 r["hg"], r["ag"], r["status"], SOURCE))
        for tid, name in teams.items():
            con.execute("INSERT INTO teams(id,name,source,logo) VALUES(?,?,?,NULL) "
                        "ON CONFLICT(id) DO UPDATE SET name=excluded.name", (tid, name, SOURCE))
        for code, name in leagues.items():
            con.execute("INSERT INTO leagues(code,name,source) VALUES(?,?,?) "
                        "ON CONFLICT(code) DO UPDATE SET name=excluded.name", (code, name, SOURCE))
        if leagues:
            codes = list(leagues)
            con.execute(f"DELETE FROM leagues WHERE source=? AND code NOT IN ({','.join('?' * len(codes))})", [SOURCE] + codes)
        if rows:
            ids = [r["id"] for r in rows]
            con.execute(f"DELETE FROM matches WHERE source=? AND id NOT IN ({','.join('?' * len(ids))})", [SOURCE] + ids)
        db.kv_set(con, "version", str(time.time_ns()))


MANUAL_INDEX = "https://siiberram.github.io/Sii-Football/api/manual/"


def import_manual():
    """يستورد الدوريات اليدوية (api/manual) إضافةً فقط: لا حذف ولا مساس ببقية البيانات."""
    try:
        idx = _fetch_json(MANUAL_INDEX + "index.json")
    except Exception as exc:
        print("manual: تعذر القراءة:", str(exc)[:80])
        return
    n_m = n_t = 0
    for ds in idx.get("datasets") or []:
        try:
            doc = _fetch_json(MANUAL_INDEX + str(ds["url"]).rsplit("/", 1)[-1])
            lg = doc["league"]
            code = lg.get("app_code") or "SF-" + _slug(lg["id"])
            season = str(lg.get("season") or "")[:4] or str(datetime.now(timezone.utc).year)
            pref = code.lower() + ":"
            tmap = {t["id"]: t for t in doc.get("teams") or []}
            with db.connect() as con:
                con.execute("INSERT INTO leagues(code,name,source) VALUES(?,?,?) ON CONFLICT(code) DO NOTHING",
                            (code, lg.get("name") or code, SOURCE + "-manual"))
                for tid, t in tmap.items():
                    con.execute("INSERT INTO teams(id,name,source,logo) VALUES(?,?,?,?) "
                                "ON CONFLICT(id) DO UPDATE SET name=excluded.name, logo=COALESCE(excluded.logo, teams.logo)",
                                (pref + tid, t.get("name") or tid, SOURCE + "-manual", t.get("logo")))
                    n_t += 1
                for m in doc.get("matches") or []:
                    st = "played" if m.get("status") == "played" and m.get("home_score") is not None else "scheduled"
                    con.execute(
                        "INSERT INTO matches(id,date,time,round,season,league,home,away,hg,ag,status,source) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) "
                        "ON CONFLICT(id) DO UPDATE SET date=excluded.date,time=excluded.time,round=excluded.round,season=excluded.season,"
                        "league=excluded.league,hg=excluded.hg,ag=excluded.ag,status=excluded.status",
                        (m["match_id"], m["date"], m.get("time") or "00:00", m.get("round"), season, code,
                         pref + m["home_team_id"], pref + m["away_team_id"],
                         m.get("home_score") if st == "played" else None,
                         m.get("away_score") if st == "played" else None, st, SOURCE + "-manual"))
                    n_m += 1
                db.kv_set(con, "version", str(time.time_ns()))
        except Exception as exc:
            print("manual: تخطي مجموعة:", str(exc)[:80])
    print(f"manual: {n_m} مباراة، {n_t} فريقًا.")


def _fetch_json(url):
    req = Request(url, headers={"User-Agent": "SiiMatchMind/1.0"})
    with urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def apply_logos(teams_doc):
    """يحفظ شعارات الفرق القادمة من Sii-Football (حقل logo) في قاعدة البيانات."""
    n = 0
    with db.connect() as con:
        for tm in ((teams_doc or {}).get("teams") or []):
            logo = str(tm.get("logo") or tm.get("logo_url") or tm.get("crest") or tm.get("badge") or "").strip()
            name = str(tm.get("name") or "").strip()
            if not name or not logo.startswith(("http://", "https://")):
                continue
            cat = str(tm.get("category") or tm.get("sport") or "general").strip().lower()
            tid = f"sf:{_slug(cat)}:{_slug(name)}"
            n += con.execute("UPDATE teams SET logo=? WHERE id=? AND source=?", (logo, tid, SOURCE)).rowcount
    print(f"شعارات الفرق المحدّثة: {n}")
    # other sources (e.g. highlightly): fill missing logos by exact normalized name
    import re, unicodedata
    def _n(x):
        x = unicodedata.normalize("NFKD", x or "").encode("ascii", "ignore").decode()
        return re.sub(r"[^a-z0-9]+", "", x.lower())
    by = {}
    for tm in ((teams_doc or {}).get("teams") or []):
        lg = str(tm.get("logo") or tm.get("badge") or "").strip()
        if lg.startswith(("http://", "https://")):
            by.setdefault(_n(tm.get("name")), lg)
    try:
        for k, v in ((_get("logos.json") or {}).get("teams") or {}).items():
            lg = str(v.get("badge") or v.get("logo") or "").strip()
            if lg.startswith(("http://", "https://")):
                by.setdefault(k.split("|", 1)[-1], lg)
    except Exception as e:
        print("logos.json skipped:", str(e)[:80])
    m = 0
    with db.connect() as con:
        for tid, name in con.execute("SELECT id, name FROM teams WHERE source!=? AND (logo IS NULL OR logo='' OR logo LIKE 'https://highlightly.net%')", (SOURCE,)).fetchall():
            lg = by.get(_n(name))
            if lg:
                m += con.execute("UPDATE teams SET logo=? WHERE id=?", (lg, tid)).rowcount
    print(f"شعارات المصادر الأخرى: {m}")


def main():
    matches_doc = _get("matches.json")
    leagues_doc = _get("leagues.json")
    try:
        teams_doc = _get("teams.json")
    except Exception:
        teams_doc = {}
    rows, teams, leagues = build(matches_doc, leagues_doc, teams_doc)
    if not rows and not teams and not leagues:
        print("لا توجد بيانات صالحة؛ لم يتغير شيء.")
        return
    save(rows, teams, leagues)
    try:
        apply_logos(teams_doc)
    except Exception as e:
        print("logos skipped:", str(e)[:80])
    print(f"تم: {len(rows)} مباراة، {len(teams)} فريقًا، {len(leagues)} بطولة (مصدر {SOURCE}).")
    import_manual()


if __name__ == "__main__":
    main()
