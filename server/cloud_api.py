#!/usr/bin/env python3
"""
Dungeon Runner 3D — Cloud Save & Leaderboard API
Zero-dependency Python stdlib (http.server + sqlite3) for 24/7 hosting on namu-serveris.
Run: python server.py (listens on 127.0.0.1:8788)
"""
import hashlib
import json
import re
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "dungeon.db"
PORT = 8788
NICK_RE = re.compile(r"^[A-Za-z0-9_\-ĄČĘĖĮŠŲŪŽąčęėįšųūž ]{2,16}$")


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


def sanitize_save(save: dict) -> tuple[dict, int, int, int]:
    if not isinstance(save, dict):
        save = {}
    unlocked = max(1, min(10, int(save.get("unlocked", 1) or 1)))
    gold = max(0, min(9999999, int(save.get("gold", 0) or 0)))
    raw_best = save.get("best") if isinstance(save.get("best"), dict) else {}
    best = {}
    total_score = 0
    for k, v in raw_best.items():
        if isinstance(k, str) and len(k) <= 24:
            iv = max(0, min(9999999, int(v or 0)))
            best[k] = iv
            total_score += iv
    raw_meta = save.get("meta") if isinstance(save.get("meta"), dict) else {}
    meta = {}
    for mk in ("hp", "dmg", "magnet", "crit"):
        meta[mk] = max(0, min(25, int(raw_meta.get(mk, 0) or 0)))
    clean = {"unlocked": unlocked, "gold": gold, "best": best, "meta": meta}
    return clean, unlocked, total_score, gold


def merge_saves(a: dict, b: dict) -> dict:
    sa, _, _, _ = sanitize_save(a)
    sb, _, _, _ = sanitize_save(b)
    best = dict(sa["best"])
    for k, v in sb["best"].items():
        best[k] = max(best.get(k, 0), v)
    meta = {k: max(sa["meta"][k], sb["meta"][k]) for k in ("hp", "dmg", "magnet", "crit")}
    return {
        "unlocked": max(sa["unlocked"], sb["unlocked"]),
        "gold": max(sa["gold"], sb["gold"]),
        "best": best,
        "meta": meta,
    }


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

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
        ph = hash_pin(nick_key, pin)
        now = time.time()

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
                    return self._send(200, {"ok": True, "created": True, "nick": nick, "is_dev": bool(is_dev), "save": clean})
                if row[1] != ph:
                    return self._send(403, {"error": "Wrong PIN for this nickname"})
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
            clean, ch, tot, gold = sanitize_save(raw_save)
            with sqlite3.connect(DB_PATH) as con:
                row = con.execute("SELECT pin_hash FROM players WHERE nick_key = ?", (nick_key,)).fetchone()
                if row is None:
                    return self._send(404, {"error": "Account not found"})
                if row[0] != ph:
                    return self._send(403, {"error": "Wrong PIN"})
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
