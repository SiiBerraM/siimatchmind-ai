import json, os, sys, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env = dict(os.environ)
_p = os.path.expanduser("~/.smm_env")
if os.path.exists(_p):
    for _l in open(_p):
        if "=" in _l:
            _k, _v = _l.strip().split("=", 1)
            env.setdefault(_k, _v)
URL, KEY = env["SMM_SB_URL"], env["SMM_SB_SECRET"]
MARGIN = 4  # ساعات أمان قبل الموعد المعلن

d = json.load(open(os.path.join(ROOT, "docs/data/matches_by_league.json"), encoding="utf-8"))
now = datetime.now(timezone.utc)
lo, hi = now - timedelta(days=4), now + timedelta(days=14)
rows, seen = [], set()
for lg, groups in d.items():
    for k in ("today", "upcoming", "results"):
        for m in (groups.get(k) or []):
            mid, dt, tm = m.get("id"), m.get("date"), m.get("time")
            if not mid or not dt or not tm or mid in seen:
                continue
            try:
                ko = datetime.strptime(dt + " " + str(tm)[:5], "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc) - timedelta(hours=MARGIN)
            except ValueError:
                continue
            if not lo <= ko <= hi:
                continue
            res = None
            try:
                if m.get("status") == "played" and m.get("hg") is not None and m.get("ag") is not None:
                    hg, ag = int(m["hg"]), int(m["ag"])
                    res = "1" if hg > ag else ("2" if hg < ag else "X")
            except (TypeError, ValueError):
                res = None
            seen.add(mid)
            rows.append({"match_id": str(mid), "league": lg, "home": m.get("home_name") or m.get("home"),
                         "away": m.get("away_name") or m.get("away"), "kickoff": ko.isoformat(),
                         "result": res, "updated_at": now.isoformat()})

def post(batch):
    req = urllib.request.Request(URL + "/rest/v1/smm_fixtures?on_conflict=match_id", data=json.dumps(batch).encode(), method="POST",
        headers={"apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates,return=minimal"})
    try:
        urllib.request.urlopen(req, timeout=60)
    except urllib.error.HTTPError as e:
        sys.exit("HTTP %s: %s" % (e.code, e.read().decode()[:200]))

for r in rows:
    if r["result"] is None:
        del r["result"]
with_r = [r for r in rows if "result" in r]
without = [r for r in rows if "result" not in r]
for grp in (with_r, without):
    for i in range(0, len(grp), 200):
        post(grp[i:i + 200])
print("synced", len(rows), "matches;", len(with_r), "with result")
