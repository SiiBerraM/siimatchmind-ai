import json, os, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import provider

E = dict(os.environ)
p = os.path.expanduser("~/.smm_env")
if os.path.exists(p):
    for l in open(p):
        if "=" in l:
            k, v = l.strip().split("=", 1)
            E.setdefault(k, v)
if E.get("HIGHLIGHTLY_KEY"):
    os.environ.setdefault("HIGHLIGHTLY_KEY", E["HIGHLIGHTLY_KEY"])
URL, KEY = E["SMM_SB_URL"], E["SMM_SB_SECRET"]
MAXREQ = int(E.get("HL_MAX_REQ", "4"))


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
lo, hi = now - timedelta(hours=30), now - timedelta(hours=2, minutes=15)
rows = sb("GET", "smm_fixtures?select=match_id,league&result=is.null&match_id=like.hm*&kickoff=gte.%s&kickoff=lte.%s&order=kickoff.asc" % (iso(lo), iso(hi))) or []
try:
    wanted = {x["match_id"] for x in (sb("GET", "smm_predictions?select=match_id&limit=1000") or [])}
except Exception:
    wanted = set()
rows.sort(key=lambda r: (r["match_id"] not in wanted,))
print("highlightly pending:", len(rows), "| max requests this run:", MAXREQ)
if not rows:
    sys.exit(0)
client = provider.HighlightlyClient(reserve=60)
done = used = 0
for r in rows[:MAXREQ]:
    try:
        used += 1
        d = client.match_detail(r["match_id"][2:])
    except provider.BudgetExhausted as e:
        print("budget stop:", e)
        break
    except Exception as e:
        print("skip", r["match_id"], e)
        continue
    m = provider.map_hl_match(d, r["league"]) if d else None
    if not m or m["status"] != "played":
        continue
    hg, ag = int(m["hg"]), int(m["ag"])
    res = "1" if hg > ag else ("2" if hg < ag else "X")
    sb("PATCH", "smm_fixtures?match_id=eq." + urllib.parse.quote(r["match_id"]), {"result": res, "updated_at": now.isoformat()})
    done += 1
print("requests used:", used, "| remaining quota:", client.remaining, "| results updated:", done)
