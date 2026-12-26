#!/usr/bin/env python3
"""
Dungeon Runner 3D — Cloud Save & Leaderboard API
Zero-dependency Python stdlib (http.server + sqlite3) for 24/7 hosting on namu-serveris.
Run: python cloud_api.py (listens on 127.0.0.1:8788)
"""
import hashlib
import json
import re
import sqlite3
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "dungeon.db"
PORT = 8788
NICK_RE = re.compile(r"^[A-Za-z0-9_\-ĄČĘĖĮŠŲŪŽąčęėįšųūž ]{2,16}$")

META_LIMITS = {
    "hp": 25,
    "dmg": 25,
    "magnet": 25,
    "crit": 25,
    "reroll": 3,
    "revive": 1,
    "startCard": 1,
    "greed": 5,
}
META_COSTS = {
    "hp": (20, 15),
    "dmg": (25, 20),
    "magnet": (15, 15),
    "crit": (30, 25),
    "reroll": (60, 60),
    "revive": (220, 0),
    "startCard": (180, 0),
    "greed": (50, 40),
}
VALID_WEAPONS = ("crossbow", "heavy_bow", "magic_staff", "boomerang")
WEAPON_BUY_COSTS = {
    "crossbow": 0,
    "heavy_bow": 120,
    "magic_staff": 200,
    "boomerang": 260,
}
WEAPON_UPGRADE_COSTS = (0, 80, 160, 280, 450)
WEAPON_MAX_LV = 5
STAT_KEYS = ("kills", "bossKills", "flawless", "synergies", "maxCrit")

# Rate limit failed PIN attempts: 8 failures per 300s per (client_ip, nick_key)
RATE_LIMIT_MAX = 8
RATE_LIMIT_WINDOW = 300.0
_FAIL_LOCK = threading.Lock()
_FAIL_LOG: dict[tuple[str, str], list[float]] = {}

# Anti-tamper per-request jump caps for non-dev /save calls
MAX_GOLD_JUMP = 2500
MAX_CHAPTER_JUMP = 1
MAX_LEVEL_JUMP = 5


def _safe_int(val, default=0, lo=0, hi=9999999) -> int:
    try:
        iv = int(val)
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, iv))


def _safe_float(val, default=0.0, lo=0.0, hi=36000.0) -> float:
    try:
        fv = float(val)
    except (TypeError, ValueError):
        return default
    if fv != fv:  # NaN guard
        return default
    return max(lo, min(hi, round(fv, 2)))


def _sanitize_rush(raw) -> dict:
    if not isinstance(raw, dict):
        raw = {}
    return {
        "bosses": _safe_int(raw.get("bosses", 0), 0, 0, 20),
        "score": _safe_int(raw.get("score", 0), 0, 0, 9999999),
        "bestTime": _safe_float(raw.get("bestTime", 0), 0.0, 0.0, 36000.0),
        "clears": _safe_int(raw.get("clears", 0), 0, 0, 99999),
    }


def _merge_rush(a: dict, b: dict) -> dict:
    ra = _sanitize_rush(a)
    rb = _sanitize_rush(b)
    ta = ra["bestTime"] if ra["bestTime"] > 0 else 0.0
    tb = rb["bestTime"] if rb["bestTime"] > 0 else 0.0
    best_time = min(ta, tb) if (ta and tb) else (ta or tb)
    return {
        "bosses": max(ra["bosses"], rb["bosses"]),
        "score": max(ra["score"], rb["score"]),
        "bestTime": best_time,
        "clears": max(ra["clears"], rb["clears"]),
    }


def init_db():
    with sqlite3.connect(DB_PATH) as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS players (
                nick_key TEXT PRIMARY KEY,
                nick TEXT NOT NULL,
                pin_hash TEXT NOT NULL,
                save_json TEXT NOT NULL,
                max_chapter INTEGER NOT NULL DEFAULT 1,
                total_score INTEGER NOT NULL DEFAULT 0,
                gold INTEGER NOT NULL DEFAULT 0,
                is_dev INTEGER NOT NULL DEFAULT 0,
                updated_at REAL NOT NULL
            )
        """)
        cols = [r[1] for r in con.execute("PRAGMA table_info(players)").fetchall()]
        if "is_dev" not in cols:
            con.execute("ALTER TABLE players ADD COLUMN is_dev INTEGER NOT NULL DEFAULT 0")
        con.execute("UPDATE players SET is_dev = 1 WHERE nick_key = 'romsas'")
        con.commit()


def hash_pin(nick_key: str, pin: str) -> str:
    return hashlib.sha256(f"dr3d:{nick_key}:{pin}".encode("utf-8")).hexdigest()


def progression_spend_score(save: dict) -> int:
    """Estimate total gold spent on meta upgrades, weapons, and weapon levels."""
    spent = 0
    meta = save.get("meta") if isinstance(save.get("meta"), dict) else {}
    for mk, (base, step) in META_COSTS.items():
        lv = _safe_int(meta.get(mk, 0), 0, 0, META_LIMITS[mk])
        for i in range(lv):
            spent += base + i * step
    weapons = save.get("weapons") if isinstance(save.get("weapons"), list) else []
    for wid in set(weapons):
        spent += WEAPON_BUY_COSTS.get(wid, 0)
    w_levels = save.get("weaponLevels") if isinstance(save.get("weaponLevels"), dict) else {}
    for wid in VALID_WEAPONS:
        lv = _safe_int(w_levels.get(wid, 1), 1, 1, WEAPON_MAX_LV)
        for i in range(1, lv):
            spent += WEAPON_UPGRADE_COSTS[i]
    return spent


def sanitize_save(save: dict) -> tuple[dict, int, int, int]:
    if not isinstance(save, dict):
        save = {}
    unlocked = _safe_int(save.get("unlocked", 1), 1, 1, 10)
    gold = _safe_int(save.get("gold", 0), 0, 0, 9999999)

    raw_best = save.get("best") if isinstance(save.get("best"), dict) else {}
    best = {}
    total_score = 0
    for k, v in raw_best.items():
        if isinstance(k, str) and len(k) <= 24:
            iv = _safe_int(v, 0, 0, 9999999)
            best[k] = iv
            total_score += iv

    raw_meta = save.get("meta") if isinstance(save.get("meta"), dict) else {}
    meta = {mk: _safe_int(raw_meta.get(mk, 0), 0, 0, max_lv) for mk, max_lv in META_LIMITS.items()}

    raw_weapons = save.get("weapons") if isinstance(save.get("weapons"), list) else []
    weapons = []
    for wid in raw_weapons:
        if isinstance(wid, str) and wid in VALID_WEAPONS and wid not in weapons:
            weapons.append(wid)
    if "crossbow" not in weapons:
        weapons.insert(0, "crossbow")

    weapon = save.get("weapon") if isinstance(save.get("weapon"), str) else "crossbow"
    if weapon not in weapons:
        weapon = "crossbow"

    raw_wl = save.get("weaponLevels") if isinstance(save.get("weaponLevels"), dict) else {}
    weapon_levels = {
        wid: _safe_int(raw_wl.get(wid, 1), 1, 1, WEAPON_MAX_LV)
        for wid in VALID_WEAPONS
    }

    raw_endless = save.get("bestEndless") if isinstance(save.get("bestEndless"), dict) else {}
    best_endless = {
        "room": _safe_int(raw_endless.get("room", 0), 0, 0, 9999),
        "score": _safe_int(raw_endless.get("score", 0), 0, 0, 9999999),
    }

    best_boss_rush = _sanitize_rush(save.get("bestBossRush"))
    best_boss_rush2 = _sanitize_rush(save.get("bestBossRush2"))

    raw_stats = save.get("stats") if isinstance(save.get("stats"), dict) else {}
    stats = {sk: _safe_int(raw_stats.get(sk, 0), 0, 0, 99999999) for sk in STAT_KEYS}

    raw_ach = save.get("claimedAch") if isinstance(save.get("claimedAch"), list) else []
    claimed_ach = []
    for aid in raw_ach[:64]:
        if isinstance(aid, str) and 1 <= len(aid) <= 32 and aid not in claimed_ach:
            claimed_ach.append(aid)

    clean = {
        "unlocked": unlocked,
        "gold": gold,
        "best": best,
        "meta": meta,
        "weapon": weapon,
        "weapons": weapons,
        "weaponLevels": weapon_levels,
        "bestEndless": best_endless,
        "bestBossRush": best_boss_rush,
        "bestBossRush2": best_boss_rush2,
        "stats": stats,
        "claimedAch": claimed_ach,
    }
    return clean, unlocked, total_score, gold


def merge_saves(a: dict, b: dict) -> dict:
    sa, _, _, _ = sanitize_save(a)
    sb, _, _, _ = sanitize_save(b)

    best = dict(sa["best"])
    for k, v in sb["best"].items():
        best[k] = max(best.get(k, 0), v)

    meta = {k: max(sa["meta"][k], sb["meta"][k]) for k in META_LIMITS}
    weapons = list(sa["weapons"])
    for wid in sb["weapons"]:
        if wid not in weapons:
            weapons.append(wid)
    weapon_levels = {k: max(sa["weaponLevels"][k], sb["weaponLevels"][k]) for k in VALID_WEAPONS}
    weapon = sb["weapon"] if sb["weapon"] in weapons else (sa["weapon"] if sa["weapon"] in weapons else "crossbow")

    # Anti-duplication: if one save spent strictly more gold on upgrades/weapons, keep its gold.
    spend_a = progression_spend_score(sa)
    spend_b = progression_spend_score(sb)
    if spend_a > spend_b:
        gold = sa["gold"]
    elif spend_b > spend_a:
        gold = sb["gold"]
    else:
        gold = max(sa["gold"], sb["gold"])

    best_endless = {
        "room": max(sa["bestEndless"]["room"], sb["bestEndless"]["room"]),
        "score": max(sa["bestEndless"]["score"], sb["bestEndless"]["score"]),
    }
    stats = {k: max(sa["stats"][k], sb["stats"][k]) for k in STAT_KEYS}
    claimed_ach = list(sa["claimedAch"])
    for aid in sb["claimedAch"]:
        if aid not in claimed_ach:
            claimed_ach.append(aid)

    return {
        "unlocked": max(sa["unlocked"], sb["unlocked"]),
        "gold": gold,
        "best": best,
        "meta": meta,
        "weapon": weapon,
        "weapons": weapons,
        "weaponLevels": weapon_levels,
        "bestEndless": best_endless,
        "bestBossRush": _merge_rush(sa["bestBossRush"], sb["bestBossRush"]),
        "bestBossRush2": _merge_rush(sa["bestBossRush2"], sb["bestBossRush2"]),
        "stats": stats,
        "claimedAch": claimed_ach,
    }


def apply_save_anti_tamper(prev_save: dict, next_save: dict, is_dev: bool) -> tuple[dict, int, int, int]:
    """Clamp suspicious single-request progression jumps for non-dev accounts."""
    clean_prev, _, _, _ = sanitize_save(prev_save)
    clean_next, _, _, _ = sanitize_save(next_save)
    if is_dev:
        return sanitize_save(clean_next)

    clamped = dict(clean_next)
    clamped["unlocked"] = min(clean_next["unlocked"], clean_prev["unlocked"] + MAX_CHAPTER_JUMP)
    clamped["gold"] = min(clean_next["gold"], clean_prev["gold"] + MAX_GOLD_JUMP)
    clamped["meta"] = {
        mk: min(clean_next["meta"][mk], clean_prev["meta"][mk] + MAX_LEVEL_JUMP)
        for mk in META_LIMITS
    }
    clamped["weaponLevels"] = {
        wid: min(clean_next["weaponLevels"][wid], clean_prev["weaponLevels"][wid] + MAX_LEVEL_JUMP)
        for wid in VALID_WEAPONS
    }
    return sanitize_save(clamped)


def is_rate_limited(client_ip: str, nick_key: str, now: float) -> bool:
    key = (client_ip, nick_key)
    with _FAIL_LOCK:
        hits = [ts for ts in _FAIL_LOG.get(key, []) if now - ts < RATE_LIMIT_WINDOW]
        if hits:
            _FAIL_LOG[key] = hits
        else:
            _FAIL_LOG.pop(key, None)
        return len(hits) >= RATE_LIMIT_MAX


def record_pin_failure(client_ip: str, nick_key: str, now: float):
    key = (client_ip, nick_key)
    with _FAIL_LOCK:
        hits = [ts for ts in _FAIL_LOG.get(key, []) if now - ts < RATE_LIMIT_WINDOW]
        hits.append(now)
        _FAIL_LOG[key] = hits


def clear_pin_failures(client_ip: str, nick_key: str):
    with _FAIL_LOCK:
        _FAIL_LOG.pop((client_ip, nick_key), None)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _client_ip(self) -> str:
        fwd = self.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if fwd:
            return fwd
        return self.client_address[0] if self.client_address else "unknown"

    def _send(self, code: int, data: dict):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(200, {"ok": True})

    def _path(self) -> str:
        p = self.path.split("?", 1)[0].rstrip("/")
        if p.startswith("/dungeon"):
            p = p[len("/dungeon"):]
        return p or "/"

    def _read_json(self) -> dict:
        ln = int(self.headers.get("Content-Length", "0") or 0)
        if ln <= 0 or ln > 65536:
            return {}
        return json.loads(self.rfile.read(ln).decode("utf-8"))

    def do_GET(self):
        path = self._path()
        if path in ("/", "/health"):
            return self._send(200, {"ok": True, "service": "dungeon-runner-cloud"})
        if path == "/leaderboard":
            with sqlite3.connect(DB_PATH) as con:
                rows = con.execute(
                    "SELECT nick, max_chapter, total_score, gold FROM players "
                    "ORDER BY max_chapter DESC, total_score DESC LIMIT 15"
                ).fetchall()
            board = [
                {"nick": r[0], "max_chapter": r[1], "total_score": r[2], "gold": r[3]}
                for r in rows
            ]
            return self._send(200, {"ok": True, "leaderboard": board})
        return self._send(404, {"error": "Not found"})

    def do_POST(self):
        path = self._path()
        try:
            data = self._read_json()
        except Exception:
            return self._send(400, {"error": "Invalid JSON"})

        nick = str(data.get("nick") or "").strip()
        pin = str(data.get("pin") or "").strip()
        if not NICK_RE.match(nick):
            return self._send(400, {"error": "Nickname must be 2-16 letters/digits"})
        if len(pin) < 4 or len(pin) > 12:
            return self._send(400, {"error": "PIN must be 4-12 characters"})

        nick_key = nick.lower()
        client_ip = self._client_ip()
        now = time.time()
        if is_rate_limited(client_ip, nick_key, now):
            return self._send(429, {"error": "Too many failed PIN attempts. Try again later."})

        ph = hash_pin(nick_key, pin)

        if path == "/login":
            local_save = data.get("save") or {}
            with sqlite3.connect(DB_PATH) as con:
                row = con.execute(
                    "SELECT nick, pin_hash, save_json, is_dev FROM players WHERE nick_key = ?",
                    (nick_key,),
                ).fetchone()
                if row is None:
                    clean, ch, tot, gold = sanitize_save(local_save)
                    is_dev = 1 if nick_key == "romsas" else 0
                    con.execute(
                        "INSERT INTO players (nick_key, nick, pin_hash, save_json, max_chapter, total_score, gold, is_dev, updated_at) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        (nick_key, nick, ph, json.dumps(clean), ch, tot, gold, is_dev, now),
                    )
                    con.commit()
                    clear_pin_failures(client_ip, nick_key)
                    return self._send(200, {"ok": True, "created": True, "nick": nick, "is_dev": bool(is_dev), "save": clean})
                if row[1] != ph:
                    record_pin_failure(client_ip, nick_key, now)
                    return self._send(403, {"error": "Wrong PIN for this nickname"})
                clear_pin_failures(client_ip, nick_key)
                cloud_save = json.loads(row[2])
                is_dev = 1 if (row[3] or nick_key == "romsas") else 0
                merged = merge_saves(cloud_save, local_save)
                clean, ch, tot, gold = sanitize_save(merged)
                con.execute(
                    "UPDATE players SET save_json=?, max_chapter=?, total_score=?, gold=?, is_dev=?, updated_at=? WHERE nick_key=?",
                    (json.dumps(clean), ch, tot, gold, is_dev, now, nick_key),
                )
                con.commit()
                return self._send(200, {"ok": True, "created": False, "nick": row[0], "is_dev": bool(is_dev), "save": clean})

        if path == "/save":
            raw_save = data.get("save") or {}
            with sqlite3.connect(DB_PATH) as con:
                row = con.execute(
                    "SELECT pin_hash, save_json, is_dev FROM players WHERE nick_key = ?",
                    (nick_key,),
                ).fetchone()
                if row is None:
                    return self._send(404, {"error": "Account not found"})
                if row[0] != ph:
                    record_pin_failure(client_ip, nick_key, now)
                    return self._send(403, {"error": "Wrong PIN"})
                clear_pin_failures(client_ip, nick_key)
                prev_save = json.loads(row[1]) if row[1] else {}
                is_dev = bool(row[2] or nick_key == "romsas")
                clean, ch, tot, gold = apply_save_anti_tamper(prev_save, raw_save, is_dev)
                con.execute(
                    "UPDATE players SET save_json=?, max_chapter=?, total_score=?, gold=?, updated_at=? WHERE nick_key=?",
                    (json.dumps(clean), ch, tot, gold, now, nick_key),
                )
                con.commit()
            return self._send(200, {"ok": True, "saved": True})

        return self._send(404, {"error": "Not found"})


if __name__ == "__main__":
    init_db()
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Dungeon Runner Cloud API listening on http://127.0.0.1:{PORT}")
    srv.serve_forever()
