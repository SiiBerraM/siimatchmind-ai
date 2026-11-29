import json, os, re, sqlite3, sys
from datetime import datetime

LG_CODE = "MA-A10"
HOME_TEAM_ID = "ma-a10:najm-ifriquia-04"
HOME_TEAM_NAME = "النجم افريقيا04"

def slug(s):
    s = re.sub(r"[^\w\u0600-\u06FF-]+", "-", str(s or "").strip().lower()).strip("-")
    return s or "opponent"

def main():
    if len(sys.argv) < 3:
        print("الاستخدام: python3 scripts/add_najm_match.py \"اسم الخصم\" \"5-0\" [التاريخ] [الساعة] [الجولة] [الهدافون]")
        sys.exit(1)

    opp_name = sys.argv[1].strip()
    score_arg = sys.argv[2].strip()
    date_str = sys.argv[3].strip() if len(sys.argv) > 3 and sys.argv[3].strip() else datetime.now().date().isoformat()
    time_str = sys.argv[4].strip() if len(sys.argv) > 4 and sys.argv[4].strip() else "15:00"
    rnd_str = sys.argv[5].strip() if len(sys.argv) > 5 and sys.argv[5].strip() else None
    notes_str = sys.argv[6].strip() if len(sys.argv) > 6 and sys.argv[6].strip() else ""

    opp_id = f"ma-a10:{slug(opp_name)}"

    if score_arg.lower() in ("vs", "ns", "scheduled", "-"):
        hg, ag, status = None, None, "scheduled"
    else:
        parts = re.split(r"[-–:/]", score_arg)
        hg, ag = int(parts[0].strip()), int(parts[1].strip())
        status = "played"

    con = sqlite3.connect("backend/data/smm.db")
    cur = con.cursor()
    cur.execute("INSERT OR IGNORE INTO teams(id, name, source, logo) VALUES(?, ?, ?, ?)", (HOME_TEAM_ID, HOME_TEAM_NAME, "manual-termux", None))
    cur.execute("INSERT OR IGNORE INTO teams(id, name, source, logo) VALUES(?, ?, ?, ?)", (opp_id, opp_name, "manual-termux", None))

    mid = f"ma-a10-{date_str}-{slug(opp_name)}"
    m_cols = [r[1] for r in cur.execute("PRAGMA table_info(matches)").fetchall()]
    payload = {
        "id": mid,
        "date": date_str,
        "time": time_str,
        "round": rnd_str,
        "season": date_str[:4],
        "league": LG_CODE,
        "home": HOME_TEAM_ID,
        "away": opp_id,
        "hg": hg,
        "ag": ag,
        "status": status,
        "source": "manual-termux",
    }
    cols = [c for c in m_cols if c in payload]
    cur.execute(f"INSERT OR REPLACE INTO matches({','.join(cols)}) VALUES({','.join('?' for _ in cols)})", [payload[c] for c in cols])

    m_count = cur.execute("SELECT COUNT(*) FROM matches WHERE league = ?", (LG_CODE,)).fetchone()[0]
    t_count = cur.execute("SELECT COUNT(*) FROM teams WHERE id LIKE 'ma-a10:%'").fetchone()[0]
    l_cols = [r[1] for r in cur.execute("PRAGMA table_info(leagues)").fetchall()]
    upd = {k: v for k, v in [("matches", m_count), ("teams", t_count)] if k in l_cols}
    if upd:
        cur.execute(f"UPDATE leagues SET {', '.join(f'{k} = ?' for k in upd)} WHERE code = ?", [*upd.values(), LG_CODE])

    rows = cur.execute("""
        SELECT id, date, time, round, season, league, home, away, hg, ag, status
        FROM matches WHERE league = ? ORDER BY date DESC, id DESC
    """, (LG_CODE,)).fetchall()
    con.commit()
    con.close()

    st_path = "docs/data/static.json"
    st = json.load(open(st_path, encoding="utf-8", errors="ignore"))

    tms = st.get("teams") or []
    t_ids = {t.get("id") for t in tms if isinstance(t, dict)}
    for tid, tname in [(HOME_TEAM_ID, HOME_TEAM_NAME), (opp_id, opp_name)]:
        if tid not in t_ids:
            tms.append({"id": tid, "name": tname, "logo": None, "league": LG_CODE})
            t_ids.add(tid)
    st["teams"] = tms

    m_by_lg = st.get("matches_by_league") or {}
    m_by_lg[LG_CODE] = [
        {
            "id": r[0], "date": r[1], "time": r[2], "round": r[3],
            "season": r[4], "league": r[5], "home": r[6], "away": r[7],
            "hg": r[8], "ag": r[9], "status": r[10]
        } for r in rows
    ]
    st["matches_by_league"] = m_by_lg

    for lg in (st.get("leagues") or []):
        if lg.get("code") == LG_CODE:
            lg["matches"] = m_count
            lg["teams"] = t_count

    with open(st_path, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=2)

    if notes_str:
        os.makedirs("docs/data/analyses", exist_ok=True)
        a_path = os.path.join("docs/data/analyses", f"{mid}.json")
        with open(a_path, "w", encoding="utf-8") as af:
            json.dump({
                "match_id": mid,
                "league": LG_CODE,
                "date": date_str,
                "home": HOME_TEAM_NAME,
                "away": opp_name,
                "score": f"{hg}-{ag}" if hg is not None else "vs",
                "scorers_and_notes": notes_str,
            }, af, ensure_ascii=False, indent=2)

    print(f"تم حفظ المباراة بنجاح: {HOME_TEAM_NAME} {score_arg} {opp_name} ({date_str}) | إجمالي مباريات {LG_CODE}: {m_count}")

if __name__ == "__main__":
    main()
