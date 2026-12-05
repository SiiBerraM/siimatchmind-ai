#!/usr/bin/env python3
"""MA-A10: اضافة فريق/نتيجة/مباراة بالاسم ثم نشر الموقع."""
import argparse, difflib, json, os, re, sqlite3, subprocess, sys
from datetime import datetime, timezone

B = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(B)
sys.path.insert(0, B)
import persist

CODE = "MA-A10"
LABEL = "البطولة المغربية - قسم الهواة الدرجة 10"
SEASON = "2026"
DB = os.path.join(B, "data", "smm.db")


def norm(s):
    return re.sub(r"[\s\-_.]+", "", str(s).casefold())


def slug(s):
    return re.sub(r"[^\w]+", "-", str(s).strip().casefold()).strip("-")


def ask(q):
    return input(q + " (y/n) ").strip().lower() in ("y", "yes", "ن", "نعم")


def find_team(con, name):
    rows = con.execute("select id,name,logo from teams where id like 'ma-a10:%'").fetchall()
    n = norm(name)
    for r in rows:
        if norm(r[1]) == n or norm(r[0].split(":", 1)[1]) == n:
            return r
    names = {norm(r[1]): r for r in rows}
    close = difflib.get_close_matches(n, list(names), n=1, cutoff=0.6)
    if close:
        r = names[close[0]]
        if ask("هل تقصد «%s»؟" % r[1]):
            return r
    if not ask("فريق جديد «%s» سيُضاف الى البطولة. متأكد؟" % name):
        sys.exit("تم الالغاء.")
    tid = "ma-a10:" + slug(name)
    if con.execute("select 1 from teams where id=?", (tid,)).fetchone():
        tid += "-2"
    con.execute("insert into teams(id,name,source,logo) values(?,?,?,?)", (tid, name.strip(), "manual-termux", None))
    print("  + فريق جديد:", name.strip(), "->", tid)
    return (tid, name.strip(), None)


def run(cmd, cwd):
    print("$", " ".join(cmd))
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    out = (p.stdout + p.stderr).strip().splitlines()
    print("\n".join(out[-6:]))
    return p.returncode


def save_match(a):
    con = sqlite3.connect(DB)
    h = find_team(con, a.home)
    v = find_team(con, a.away)
    if h[0] == v[0]:
        sys.exit("نفس الفريق مرتين.")
    played = a.cmd == "result"
    hg = int(a.hg) if played else None
    ag = int(a.ag) if played else None
    date = a.date or datetime.now().strftime("%Y-%m-%d")
    old = con.execute("select id,round,time from matches where league=? and date=? and home=? and away=?",
                      (CODE, date, h[0], v[0])).fetchone()
    rid = old[0] if old else "ma-a10-%s-%s-%s" % (date, h[0].split(":", 1)[1], v[0].split(":", 1)[1])
    rnd = a.round
    if rnd and str(rnd).isdigit():
        rnd = "الجولة " + str(rnd)
    rnd = rnd or (old[1] if old else None)
    tm = a.time or (old[2] if old and old[2] else "16:30")
    status = "played" if played else "scheduled"
    con.execute("insert or replace into matches(id,date,time,round,season,league,home,away,hg,ag,status,source) values(?,?,?,?,?,?,?,?,?,?,?,?)",
                (rid, date, tm, rnd, SEASON, CODE, h[0], v[0], hg, ag, status, "manual-termux"))
    con.commit()
    con.close()
    d = persist._read(CODE) or {"code": CODE, "kind": "manual-termux", "label": LABEL, "season": SEASON, "rows": []}
    row = {"id": rid, "date": date, "time": tm, "round": rnd, "season": SEASON, "league": CODE,
           "home": h[0], "away": v[0], "hg": hg, "ag": ag, "status": status,
           "_teams": [[h[0], h[1], h[2]], [v[0], v[1], v[2]]]}
    rows = [r for r in d.get("rows", []) if r.get("id") != rid] + [row]
    d["rows"] = sorted(rows, key=lambda r: (r.get("date") or "", r["id"]))
    d["refreshed"] = datetime.now(timezone.utc).isoformat()
    os.makedirs(persist.DIR, exist_ok=True)
    json.dump(d, open(persist._path(CODE), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("تم حفظ:", h[1], hg if played else "-", ":" if played else "ضد", ag if played else "", v[1], "|", date, tm, "|", rnd or "")


def add_team(a):
    league = a.league.strip()
    con = sqlite3.connect(DB)
    row = con.execute("select name from leagues where code=?", (league,)).fetchone()
    if not row:
        sys.exit("الدوري غير موجود: " + league)
    prefix = league.lower() + ":"
    n = norm(a.name)
    for r in con.execute("select id,name from teams where id like ?", (prefix + "%",)):
        if norm(r[1]) == n:
            sys.exit("الفريق موجود أصلاً: " + r[1])
    tid = prefix + slug(a.name)
    if con.execute("select 1 from teams where id=?", (tid,)).fetchone():
        tid += "-2"
    con.execute("insert into teams(id,name,source,logo) values(?,?,?,?)", (tid, a.name.strip(), "manual:" + league, a.logo))
    con.commit()
    con.close()
    d = persist._read(league) or {"code": league, "kind": "manual-termux", "label": row[0], "season": SEASON, "rows": []}
    d["extra_teams"] = [t for t in d.get("extra_teams", []) if t[0] != tid] + [[tid, a.name.strip(), a.logo]]
    d["refreshed"] = datetime.now(timezone.utc).isoformat()
    os.makedirs(persist.DIR, exist_ok=True)
    json.dump(d, open(persist._path(league), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("تمت إضافة الفريق:", a.name.strip(), "->", tid, "|", row[0])


def show():
    con = sqlite3.connect(DB)
    names = dict(con.execute("select id,name from teams").fetchall())
    for r in con.execute("select date,time,round,home,away,hg,ag,status from matches where league=? order by date", (CODE,)):
        sc = "%s-%s" % (r[5], r[6]) if r[7] == "played" else "vs"
        print(r[0], r[1], r[2] or "", names.get(r[3], r[3]), sc, names.get(r[4], r[4]))
    print("الفرق:", " | ".join(n for i, n in names.items() if i.startswith("ma-a10:")))


def main():
    p = argparse.ArgumentParser()
    s = p.add_subparsers(dest="cmd", required=True)
    r = s.add_parser("result"); r.add_argument("home"); r.add_argument("hg"); r.add_argument("ag"); r.add_argument("away")
    f = s.add_parser("fixture"); f.add_argument("home"); f.add_argument("away")
    s.add_parser("list")
    t = s.add_parser("team"); t.add_argument("name"); t.add_argument("--league", default=CODE); t.add_argument("--logo"); t.add_argument("--no-publish", action="store_true")
    for x in (r, f):
        x.add_argument("--date"); x.add_argument("--time"); x.add_argument("--round"); x.add_argument("--no-publish", action="store_true")
    a = p.parse_args()
    if a.cmd == "list":
        return show()
    if a.cmd == "team":
        add_team(a)
    else:
        save_match(a)
    if run([sys.executable, "build_static.py", "--standalone"], B) != 0:
        sys.exit("فشل بناء الموقع. لم يُنشر شيء.")
    if a.no_publish:
        return print("تم البناء محلياً بدون نشر.")
    run(["git", "add", "backend/leaguedata", "docs"], ROOT)
    run(["git", "commit", "-m", "manual update: " + a.cmd], ROOT)
    run(["git", "pull", "--rebase"], ROOT)
    if run(["git", "push"], ROOT) == 0:
        print("تم النشر. حدّث الموقع بعد دقيقة او دقيقتين.")
    else:
        print("لم يتم النشر. ارسل لي الناتج.")


main()
