"""يبني صفحات ثابتة قابلة للفهرسة لكل دوري + صفحة فهرس + sitemap.xml من docs/data/static.json.
لا يغيّر التطبيق نفسه. التشغيل: python backend/build_seo.py"""
import html
import json
import os
import re
from datetime import datetime, timezone

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs")
SITE = "https://siiberram.github.io/siimatchmind-ai"
E = lambda s: html.escape(str(s if s is not None else ""), quote=True)
ld = lambda o: json.dumps(o, ensure_ascii=False).replace("</", "<\\/")

D = json.load(open(os.path.join(R, "data", "static.json"), encoding="utf-8"))
AR = json.load(open(os.path.join(R, "locales", "ar.json"), encoding="utf-8"))
T = json.load(open(os.path.join(R, "locales", "teams.json"), encoding="utf-8"))
SUF = re.compile(r"^(.+?) (Women|U17|U20|U21|U23)$")


def team(n):
    if n in T:
        return T[n].get("ar") or n
    m = SUF.match(n or "")
    if m and m.group(1) in T:
        b, k = T[m.group(1)].get("ar") or m.group(1), m.group(2)
        return b + " (سيدات)" if k == "Women" else b + " تحت " + k[1:]
    return n


def lname(l):
    return AR.get("league." + l["code"]) or l["name"]


CSS = ("body{font-family:system-ui,Segoe UI,Tahoma,sans-serif;background:#0b1220;color:#e2e8f0;margin:0;line-height:1.7}"
       "main{max-width:860px;margin:0 auto;padding:20px 16px}a{color:#facc15}h1{font-size:1.5rem}h2{font-size:1.15rem;margin-top:28px}"
       "table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #1e293b;text-align:right}"
       ".btn{display:inline-block;background:#0070ba;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700}"
       ".muted{color:#94a3b8;font-size:.9rem}")


def page(title, desc, canonical, body, extra=""):
    return ("<!doctype html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
            "<title>%s</title><meta name=\"description\" content=\"%s\"><link rel=\"canonical\" href=\"%s\">"
            "<meta property=\"og:title\" content=\"%s\"><meta property=\"og:description\" content=\"%s\">"
            "<meta property=\"og:url\" content=\"%s\"><meta property=\"og:type\" content=\"website\">"
            "<style>%s</style>%s</head><body><main>%s"
            "<p><a class=\"btn\" href=\"%s/\">افتح تطبيق SiiMatchMind</a></p>"
            "<p class=\"muted\">SiiMatchMind® — تحليل مباريات كرة القدم بالذكاء الاصطناعي، متكامل مع Sii-Football®.</p>"
            "</main></body></html>") % (E(title), E(desc), E(canonical), E(title), E(desc), E(canonical), CSS, extra, body, SITE)


def rows(ms, score):
    out = ["<table><tr><th>التاريخ</th><th>المباراة</th><th>%s</th></tr>" % ("النتيجة" if score else "الوقت")]
    for m in ms:
        a = "%s - %s" % (m["hg"], m["ag"]) if score and m.get("hg") is not None else (m.get("time") or "")
        out.append("<tr><td>%s</td><td>%s ضد %s</td><td>%s</td></tr>" % (E(m["date"]), E(team(m["home_name"])), E(team(m["away_name"])), E(a)))
    return "".join(out) + "</table>"


os.makedirs(os.path.join(R, "seo", "league"), exist_ok=True)
for f in os.listdir(os.path.join(R, "seo", "league")):
    if f.endswith(".html"):
        os.remove(os.path.join(R, "seo", "league", f))

urls, items = [SITE + "/", SITE + "/seo/"], []
byl = D.get("matches_by_league", {})
for l in sorted(D["leagues"], key=lambda x: -x.get("matches", 0)):
    code = l["code"]
    slug = re.sub(r"[^a-z0-9]+", "-", code.lower()).strip("-")
    mb = byl.get(code) or {}
    up = sorted((mb.get("today") or []) + (mb.get("upcoming") or []), key=lambda m: (m["date"], m.get("time") or ""))[:20]
    rs = (mb.get("results") or [])[:15]
    if not up and not rs:
        continue
    name = lname(l)
    url = "%s/seo/league/%s.html" % (SITE, slug)
    title = "%s — جدول المباريات والنتائج والتوقعات | SiiMatchMind" % name
    desc = "جدول مباريات ونتائج وتحليل بالذكاء الاصطناعي عن %s، موسم %s (الفرق: %d، المباريات: %d)." % (name, l.get("season") or "", l.get("teams", 0), l.get("matches", 0))
    body = "<h1>%s</h1><p>%s</p>" % (E(name), E(desc))
    if up:
        body += "<h2>المباريات القادمة</h2>" + rows(up, False)
    if rs:
        body += "<h2>آخر النتائج</h2>" + rows(rs, True)
    body += "<p><a href=\"%s/seo/\">كل البطولات</a></p>" % SITE
    ev = [{"@type": "SportsEvent", "name": "%s ضد %s" % (team(m["home_name"]), team(m["away_name"])), "startDate": m["date"],
           "eventStatus": "https://schema.org/EventScheduled", "sport": "Football",
           "homeTeam": {"@type": "SportsTeam", "name": team(m["home_name"])}, "awayTeam": {"@type": "SportsTeam", "name": team(m["away_name"])},
           "location": {"@type": "Place", "name": name}, "organizer": {"@type": "Organization", "name": name}} for m in up]
    extra = "<script type=\"application/ld+json\">%s</script>" % ld(ev) if ev else ""
    open(os.path.join(R, "seo", "league", slug + ".html"), "w", encoding="utf-8").write(page(title, desc, url, body, extra))
    urls.append(url)
    items.append((name, url, l.get("matches", 0)))

body = "<h1>بطولات ومباريات كرة القدم — SiiMatchMind</h1><p>تحليل وتوقعات بالذكاء الاصطناعي لبطولات العالم والعرب وكرة القدم لذوي الإعاقة (المكفوفين، بتر الأطراف، الشلل الدماغي).</p><ul>"
body += "".join("<li><a href=\"%s\">%s</a> <span class=\"muted\">(%d مباراة)</span></li>" % (E(u), E(n), c) for n, u, c in items) + "</ul>"
open(os.path.join(R, "seo", "index.html"), "w", encoding="utf-8").write(
    page("بطولات ومباريات كرة القدم والتحليل بالذكاء الاصطناعي | SiiMatchMind", "قائمة بطولات كرة القدم ونتائجها وجداولها وتوقعاتها بالذكاء الاصطناعي على SiiMatchMind.", SITE + "/seo/", body))

now = datetime.now(timezone.utc).strftime("%Y-%m-%d")
sm = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n"
for i, u in enumerate(urls):
    sm += "  <url><loc>%s</loc><lastmod>%s</lastmod><changefreq>daily</changefreq><priority>%s</priority></url>\n" % (u, now, "1.0" if i == 0 else "0.7")
open(os.path.join(R, "sitemap.xml"), "w", encoding="utf-8").write(sm + "</urlset>\n")
print("SEO: %d league pages + hub + sitemap (%d urls)" % (len(items), len(urls)))
