"""Local journal database. Bind address is loopback only, so photos stay on this computer."""
import base64
import binascii
import json
import re
import sqlite3
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
PHOTOS = DATA / "photos"
DB_PATH = DATA / "journal.sqlite"
HOST = "127.0.0.1"
PORT = 8787
MAX_BODY = 40 * 1024 * 1024
MAX_PHOTO = 8 * 1024 * 1024
ID_RE = re.compile(r"^[0-9a-fA-F-]{36}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
KINDS = {"measure", "photo", "both"}
POSES = {"front", "side", "back", "up", "other"}

SEED = [
    ("2026-09-28", "measure", "Первый обмер. Фото в этот день нет.",
     {"chest": 92, "bicepR": 29, "bicepL": 28, "waist": 80, "thighL": 53.5, "thighR": 53, "glutes": 95}),
    ("2026-10-19", "photo", "Съёмка около 12:45. Ленты в этот день нет.", {}),
    ("2026-10-27", "measure", "Обмер через 8 дней после съёмки 19 октября.",
     {"chest": 93, "bicepR": 30, "bicepL": 29.5, "waist": 79, "thighR": 54, "thighL": 53.5, "glutes": 94}),
    ("2026-11-14", "photo", "Съёмка около 10:46. Ленты в этот день нет.", {}),
    ("2026-11-20", "measure", "Записан только живот.", {"belly": 85}),
    ("2026-11-29", "both", "Съёмка около 10:58 и обмер в тот же день.",
     {"glutes": 95, "chest": 94, "belly": 85, "bicepL": 31.5, "bicepR": 31, "thighL": 54, "thighR": 54, "waist": 79}),
]


def connect():
    DATA.mkdir(exist_ok=True)
    PHOTOS.mkdir(exist_ok=True)
    conn = sqlite3.connect(DB_PATH, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """CREATE TABLE IF NOT EXISTS entries (
            date TEXT PRIMARY KEY,
            kind TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            values_json TEXT NOT NULL,
            photos_json TEXT NOT NULL
        )"""
    )
    conn.execute(
        """CREATE TABLE IF NOT EXISTS meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )"""
    )
    row = conn.execute("SELECT value FROM meta WHERE key = 'initialized'").fetchone()
    if row is None:
        conn.execute("BEGIN")
        try:
            for date, kind, note, values in SEED:
                conn.execute(
                    "INSERT INTO entries(date, kind, note, values_json, photos_json) VALUES (?, ?, ?, ?, '[]')",
                    (date, kind, note, json.dumps(values, ensure_ascii=False)),
                )
            conn.execute(
                "INSERT INTO meta(key, value) VALUES ('initialized', ?)",
                (datetime.now(timezone.utc).isoformat(),),
            )
            conn.execute("COMMIT")
        except Exception:
            conn.execute("ROLLBACK")
            raise
    return conn


def read_journal():
    conn = connect()
    try:
        return journal_payload(conn)
    finally:
        conn.close()


def journal_payload(conn):
    saved = conn.execute("SELECT value FROM meta WHERE key = 'savedAt'").fetchone()
    entries = []
    for row in conn.execute("SELECT date, kind, note, values_json, photos_json FROM entries ORDER BY date"):
        entries.append({
            "date": row["date"],
            "kind": row["kind"],
            "note": row["note"],
            "values": json.loads(row["values_json"]),
            "photos": json.loads(row["photos_json"]),
        })
    return {
        "savedAt": saved["value"] if saved else None,
        "dataDir": str(DATA),
        "entries": entries,
    }


def store_photo(photo):
    photo_id = str(photo.get("id") or "")
    if not ID_RE.match(photo_id):
        return None
    pose = photo.get("pose") if photo.get("pose") in POSES else "other"
    name = str(photo.get("name") or "")[:200]
    data_url = photo.get("dataUrl")
    path = PHOTOS / f"{photo_id}.jpg"
    if isinstance(data_url, str) and data_url.startswith("data:image/"):
        header, _, encoded = data_url.partition(",")
        if "base64" not in header or not encoded:
            return None
        raw = base64.b64decode(encoded, validate=True)
        if not raw or len(raw) > MAX_PHOTO:
            return None
        path.write_bytes(raw)
    elif not path.is_file():
        return None
    return {"id": photo_id, "pose": pose, "name": name, "url": f"/media/{photo_id}.jpg"}


def replace_journal(payload):
    if not isinstance(payload, dict) or not isinstance(payload.get("entries"), list):
        raise ValueError("format")
    cleaned = []
    kept = set()
    for entry in payload["entries"]:
        if not isinstance(entry, dict):
            raise ValueError("entry")
        date = str(entry.get("date") or "")
        if not DATE_RE.match(date):
            raise ValueError("date")
        kind = entry.get("kind") if entry.get("kind") in KINDS else "measure"
        note = str(entry.get("note") or "")[:4000]
        values = entry.get("values") if isinstance(entry.get("values"), dict) else {}
        numbers = {}
        for key, value in values.items():
            if isinstance(key, str) and isinstance(value, (int, float)) and not isinstance(value, bool):
                numbers[key[:40]] = value
        photos = []
        for photo in entry.get("photos") or []:
            if not isinstance(photo, dict):
                continue
            stored = store_photo(photo)
            if stored:
                photos.append(stored)
                kept.add(stored["id"])
        cleaned.append((date, kind, note, json.dumps(numbers, ensure_ascii=False), json.dumps(photos, ensure_ascii=False)))
    conn = connect()
    try:
        conn.execute("BEGIN")
        conn.execute("DELETE FROM entries")
        conn.executemany(
            "INSERT INTO entries(date, kind, note, values_json, photos_json) VALUES (?, ?, ?, ?, ?)",
            cleaned,
        )
        conn.execute(
            "INSERT INTO meta(key, value) VALUES ('savedAt', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (datetime.now(timezone.utc).isoformat(),),
        )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
    for path in PHOTOS.glob("*.jpg"):
        if path.stem not in kept:
            path.unlink(missing_ok=True)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/journal":
            self.send_json(read_journal())
            return
        if path.startswith("/media/"):
            self.send_media(path)
            return
        if path == "/data" or path.startswith("/data/"):
            self.send_error(404)
            return
        super().do_GET()

    def do_PUT(self):
        if urlparse(self.path).path != "/api/journal":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            self.send_error(413)
            return
        raw = self.rfile.read(length)
        try:
            replace_journal(json.loads(raw.decode("utf-8")))
        except (ValueError, json.JSONDecodeError, binascii.Error):
            self.send_error(400)
            return
        self.send_json(read_journal())

    def send_json(self, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_media(self, path):
        name = path[len("/media/"):]
        if not name.endswith(".jpg"):
            self.send_error(404)
            return
        photo_id = name[:-4]
        if not ID_RE.match(photo_id):
            self.send_error(404)
            return
        file_path = PHOTOS / f"{photo_id}.jpg"
        if not file_path.is_file():
            self.send_error(404)
            return
        data = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def main():
    connect().close()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Журнал: http://{HOST}:{PORT}/")
    print(f"База: {DB_PATH}")
    print(f"Фото: {PHOTOS}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == "__main__":
    main()
