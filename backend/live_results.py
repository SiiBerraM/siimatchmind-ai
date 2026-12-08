import inspect, json, os, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import provider

FD = {"PL", "ELC", "BL1", "SA", "PD", "FL1", "DED", "PPL", "BSA", "CL", "EC", "WC"}
E = dict(os.environ)
p = os.path.expanduser("~/.smm_env")
if os.path.exists(p):
    for l in open(p):
        if "=" in l:
            k, v = l.strip().split("=", 1)
            E.setdefault(k, v)
if E.get("FOOTBALL_DATA_KEY"):
    os.environ.setdefault("FOOTBALL_DATA_KEY", E["FOOTBALL_DATA_KEY"])
URL, KEY = E["SMM_SB_URL"], E["SMM_SB_SECRET"]


def sb(method, path, body=None):
    req = urllib.request.Request(URL + "/rest/v1/" + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"apikey": KEY, "Authorization": "Bearer " + KEY,
                                          "Content-Type": "application/json", "Prefer": "return=minimal"})
    with urllib.request.urlopen(req, timeout=30) as r:
        t = r.read().decode()
    return json.loads(t) if t else None


def iso(dt):
    return urllib.parse.quote(dt.isoformat().replace("+00:00", "Z"))


now = datetime.now(timezone.utc)
lo, hi = now - timedelta(hours=16), now - timedelta(hours=5, minutes=30)
pend = sb("GET", "smm_fixtures?select=match_id,league&result=is.null&kickoff=gte.%s&kickoff=lte.%s" % (iso(lo), iso(hi))) or []
comps = sorted({x["league"] for x in pend if x["league"] in FD})
other = sorted({x["league"] for x in pend if x["league"] not in FD})
print("pending:", len(pend), "| football-data:", comps, "| other leagues (twice daily):", other)
if not comps:
    sys.exit(0)
ids = {x["match_id"] for x in pend}
cls = next(c for c in vars(provider).values() if inspect.isclass(c) and "FOOTBALL_DATA_KEY" in inspect.getsource(c))
client = cls()
done = 0
for c in comps:
    try:
        data = client.matches(c)
    except Exception as e:
        print("skip", c, e)
        continue
    for m in data.get("matches", []):
        r = provider.map_fd_match(m, c)
        if not r or r["status"] != "played" or r["id"] not in ids:
            continue
        hg, ag = int(r["hg"]), int(r["ag"])
        res = "1" if hg > ag else ("2" if hg < ag else "X")
        sb("PATCH", "smm_fixtures?match_id=eq." + urllib.parse.quote(r["id"]), {"result": res, "updated_at": now.isoformat()})
        done += 1
print("results updated:", done)
