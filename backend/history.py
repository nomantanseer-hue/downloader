import os
import sqlite3
from datetime import datetime
from pathlib import Path
import threading

VOLUME_DIR = os.environ.get("RAILWAY_VOLUME_MOUNT_PATH")
DATA_DIR = Path(VOLUME_DIR) if VOLUME_DIR else Path(__file__).parent
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_FILE = Path(os.environ.get("DATABASE_PATH", str(DATA_DIR / "downloads.db")))
DB_FILE.parent.mkdir(parents=True, exist_ok=True)

DEFAULT_DOWNLOAD_DIR = os.environ.get("DOWNLOAD_DIR")
if not DEFAULT_DOWNLOAD_DIR:
    DEFAULT_DOWNLOAD_DIR = str(DATA_DIR / "downloads") if VOLUME_DIR else str(Path.home() / "Downloads" / "Multidownloader")
db_lock = threading.Lock()

def get_db_connection():
    conn = sqlite3.connect(str(DB_FILE), timeout=15.0)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Create downloads table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS downloads (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT,
                thumbnail TEXT,
                channel TEXT,
                duration INTEGER,
                format_id TEXT,
                format_name TEXT,
                filepath TEXT,
                filesize INTEGER DEFAULT 0,
                status TEXT NOT NULL,
                error TEXT,
                created_at TEXT NOT NULL,
                completed_at TEXT
            )
        """)
        
        # Create settings table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """)
        
        # Create users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                email TEXT PRIMARY KEY,
                password TEXT NOT NULL
            )
        """)
        
        conn.commit()
        
        # Set default settings individually if not exists
        defaults = {
            "download_dir": DEFAULT_DOWNLOAD_DIR,
            "max_concurrent": "3",
            "max_download_speed": "0",
            "password": "nebula123",
            "pexels_api_key": "",
            "pixabay_api_key": "",
            "openrouter_api_key": "",
            "unsplash_api_key": ""
        }
        for k, v in defaults.items():
            cursor.execute("SELECT COUNT(*) FROM settings WHERE key = ?", (k,))
            if cursor.fetchone()[0] == 0:
                cursor.execute("INSERT INTO settings (key, value) VALUES (?, ?)", (k, v))
        conn.commit()
            
        conn.close()

# History CRUD
def add_download(download_id, url, title=None, thumbnail=None, channel=None, duration=None, format_id=None, format_name=None, status="downloading"):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        created_at = datetime.now().isoformat()
        cursor.execute("""
            INSERT INTO downloads (id, url, title, thumbnail, channel, duration, format_id, format_name, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (download_id, url, title, thumbnail, channel, duration, format_id, format_name, status, created_at))
        conn.commit()
        conn.close()

def update_download_status(download_id, status, filepath=None, filesize=0, error=None):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        completed_at = datetime.now().isoformat() if status in ["completed", "failed", "cancelled"] else None
        
        if filepath is not None:
            cursor.execute("""
                UPDATE downloads 
                SET status = ?, filepath = ?, filesize = ?, error = ?, completed_at = COALESCE(?, completed_at)
                WHERE id = ?
            """, (status, filepath, filesize, error, completed_at, download_id))
        else:
            cursor.execute("""
                UPDATE downloads 
                SET status = ?, error = ?, completed_at = COALESCE(?, completed_at)
                WHERE id = ?
            """, (status, error, completed_at, download_id))
            
        conn.commit()
        conn.close()

def get_all_downloads():
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM downloads ORDER BY created_at DESC")
        rows = cursor.fetchall()
        downloads = [dict(row) for row in rows]
        conn.close()
        return downloads

def delete_download(download_id):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM downloads WHERE id = ?", (download_id,))
        conn.commit()
        conn.close()

# Settings CRUD
def get_settings():
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT key, value FROM settings")
        rows = cursor.fetchall()
        settings = {row["key"]: row["value"] for row in rows}
        conn.close()
        return settings

def update_setting(key, value):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (key, str(value)))
        conn.commit()
        conn.close()

def get_download_by_id(download_id):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM downloads WHERE id = ?", (download_id,))
        row = cursor.fetchone()
        res = dict(row) if row else None
        conn.close()
        return res

def add_user(email, password):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("INSERT OR REPLACE INTO users (email, password) VALUES (?, ?)", (email.lower().strip(), password.strip()))
        conn.commit()
        conn.close()

def verify_user(email, password):
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email = ? AND password = ?", (email.lower().strip(), password.strip()))
        row = cursor.fetchone()
        conn.close()
        return row is not None

def get_all_users():
    with db_lock:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT email, password FROM users")
        rows = cursor.fetchall()
        users = [dict(row) for row in rows]
        conn.close()
        return users
