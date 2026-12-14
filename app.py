
import os
import sqlite3
import zipfile
import secrets
from pathlib import Path
from flask import Flask, render_template, request, redirect, session, flash
from werkzeug.utils import secure_filename

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
DATA_DIR.mkdir(exist_ok=True)
UPLOAD_DIR.mkdir(exist_ok=True)

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", secrets.token_hex(32))
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")

DB_PATH = DATA_DIR / "hostdesk.sqlite3"
MAX_UPLOAD = 100 * 1024 * 1024
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD

def db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with db() as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                source TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

init_db()

@app.route("/health")
def health():
    return {"status": "ok"}

@app.route("/", methods=["GET", "POST"])
def index():
    if not session.get("logged_in"):
        return redirect("/login")

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        source = request.form.get("source", "").strip()
        upload = request.files.get("project_zip")

        if not name:
            flash("نام پروژه را وارد کن.")
        elif source:
            if not source.startswith(("https://github.com/", "http://github.com/")):
                flash("لینک باید از GitHub باشد.")
            else:
                with db() as con:
                    con.execute(
                        "INSERT INTO projects (name, source) VALUES (?, ?)",
                        (name, source)
                    )
                flash("مخزن ثبت شد. هنوز به هاست متصل نشده است.")
        elif upload and upload.filename:
            if not upload.filename.lower().endswith(".zip"):
                flash("فقط فایل ZIP مجاز است.")
            else:
                safe_name = secure_filename(upload.filename)
                destination = UPLOAD_DIR / f"{secrets.token_hex(8)}_{safe_name}"
                try:
                    upload.save(destination)
                    with zipfile.ZipFile(destination) as archive:
                        if any(Path(item).is_absolute() or ".." in Path(item).parts
                               for item in archive.namelist()):
                            raise ValueError("مسیر نامعتبر داخل ZIP")
                        if len(archive.namelist()) > 5000:
                            raise ValueError("تعداد فایل‌ها بیش از حد مجاز است.")
                    with db() as con:
                        con.execute(
                            "INSERT INTO projects (name, source) VALUES (?, ?)",
                            (name, f"ZIP:{destination.name}")
                        )
                    flash("فایل ZIP ثبت شد.")
                except Exception:
                    destination.unlink(missing_ok=True)
                    flash("فایل ZIP معتبر نیست یا قابل پردازش نیست.")
        else:
            flash("لینک GitHub یا فایل ZIP را وارد کن.")

        return redirect("/")

    with db() as con:
        projects = con.execute(
            "SELECT * FROM projects ORDER BY id DESC"
        ).fetchall()
    return render_template("index.html", projects=projects)

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        if ADMIN_PASSWORD and secrets.compare_digest(
            request.form.get("password", ""), ADMIN_PASSWORD
        ):
            session["logged_in"] = True
            return redirect("/")
        flash("رمز ورود درست نیست یا در تنظیمات هاست ثبت نشده است.")
    return render_template("login.html")

@app.route("/logout")
def logout():
    session.clear()
    return redirect("/login")

@app.route("/delete/<int:project_id>", methods=["POST"])
def delete_project(project_id):
    if not session.get("logged_in"):
        return redirect("/login")
    with db() as con:
        con.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    flash("پروژه از فهرست حذف شد.")
    return redirect("/")

@app.errorhandler(413)
def too_large(error):
    return "حجم فایل بیشتر از 100 مگابایت است.", 413
