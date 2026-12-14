
const cors = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: cors
  });
}

function page() {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HostDesk</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1020;color:#e8edff;font-family:Tahoma,Arial;padding:20px}
main{max-width:850px;margin:auto}
.card{background:#151d32;border:1px solid #293653;border-radius:14px;padding:18px;margin:15px 0}
h1{color:#8ab4ff}
input,button{width:100%;padding:13px;border-radius:9px;margin:7px 0;font-size:15px}
input{background:#0b1020;color:white;border:1px solid #405174}
button{background:#3478f6;color:white;border:0;font-weight:bold;cursor:pointer}
button:disabled{opacity:.5}
.secondary{background:#263653}
.project{background:#0d162a;border:1px solid #344462;padding:13px;border-radius:10px;margin:10px 0;overflow-wrap:anywhere}
small{color:#9eaccb}
#app{display:none}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#0b1020;padding:12px;border-radius:8px;line-height:1.9}
</style>
</head>
<body>
<main>
<h1>HostDesk</h1>
<p>داشبورد مدیریت و بررسی پروژه‌ها</p>

<section id="login" class="card">
<h3>ورود مدیر</h3>
<input id="password" type="password" placeholder="رمز مدیر">
<button onclick="login()">ورود</button>
<p id="loginMsg"></p>
</section>

<section id="app">
<div class="card">
<h3>افزودن پروژه</h3>
<input id="projectName" placeholder="نام پروژه">
<input id="projectUrl" placeholder="لینک مخزن GitHub">
<button onclick="addProject()">ثبت پروژه</button>
<p id="addMsg"></p>
</div>

<div class="card">
<h3>پروژه‌های ثبت‌شده</h3>
<button class="secondary" onclick="loadProjects()">بروزرسانی فهرست</button>
<div id="projects">در حال بارگذاری...</div>
</div>

<div class="card">
<h3>بررسی سازگاری با Cloudflare</h3>
<p><small>لینک مخزن عمومی GitHub را وارد کن تا ساختار و فایل‌های آن بررسی شوند.</small></p>
<input id="analyzeUrl" placeholder="https://github.com/owner/repository">
<button onclick="analyze()">شروع بررسی</button>
<div id="report"></div>
</div>
</section>
</main>

<script>
let token = "";

async function api(path, data) {
  const response = await fetch(path, {
    method: data ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + token
    },
    body: data ? JSON.stringify(data) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "خطا در ارتباط");
  return result;
}

async function login() {
  const password = document.getElementById("password").value;
  const msg = document.getElementById("loginMsg");
  msg.textContent = "در حال بررسی...";
  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({password})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "رمز اشتباه است");
    token = data.token;
    document.getElementById("login").style.display = "none";
    document.getElementById("app").style.display = "block";
    loadProjects();
  } catch (e) {
    msg.textContent = e.message;
  }
}

async function addProject() {
  const name = document.getElementById("projectName").value.trim();
  const url = document.getElementById("projectUrl").value.trim();
  const msg = document.getElementById("addMsg");
  if (!name || !url) {
    msg.textContent = "نام و لینک پروژه را وارد کن.";
    return;
  }
  try {
    await api("/api/projects", {name, url});
    msg.textContent = "پروژه ثبت شد.";
    document.getElementById("projectName").value = "";
    document.getElementById("projectUrl").value = "";
    loadProjects();
  } catch (e) {
    msg.textContent = e.message;
  }
}

async function loadProjects() {
  const box = document.getElementById("projects");
  box.textContent = "در حال بارگذاری...";
  try {
    const data = await api("/api/projects");
    if (!data.projects || data.projects.length === 0) {
      box.textContent = "هنوز پروژه‌ای ثبت نشده است.";
      return;
    }
    box.innerHTML = "";
    data.projects.forEach(function(p) {
      const item = document.createElement("div");
      item.className = "project";
      const title = document.createElement("b");
      title.textContent = p.name;
      const link = document.createElement("p");
      link.textContent = p.source_url || "بدون لینک";
      const status = document.createElement("small");
      status.textContent = "وضعیت: " + (p.status || "pending");
      item.append(title, link, status);
      box.appendChild(item);
    });
  } catch (e) {
    box.textContent = e.message;
  }
}

async function analyze() {
  const url = document.getElementById("analyzeUrl").value.trim();
  const box = document.getElementById("report");
  if (!url) {
    box.textContent = "لینک GitHub را وارد کن.";
    return;
  }
  box.textContent = "در حال بررسی فایل‌های مخزن...";
  try {
    const data = await api("/api/analyze", {url});
    const pre = document.createElement("pre");
    pre.textContent = data.report;
    box.replaceChildren(pre);
  } catch (e) {
    box.textContent = "خطا: " + e.message;
  }
}
</script>
</body>
</html>`;
}

function getGitHubRepo(input) {
  try {
    const url = new URL(input);
    if (url.hostname !== "github.com") return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    return {owner: parts[0], repo: parts[1].replace(/\\.git$/, "")};
  } catch {
    return null;
  }
}

async function analyzeRepo(input) {
  const repo = getGitHubRepo(input);
  if (!repo) throw new Error("لینک معتبر مخزن GitHub وارد نشده است.");

  const base = "https://api.github.com/repos/" +
    encodeURIComponent(repo.owner) + "/" +
    encodeURIComponent(repo.repo);

  const headers = {
    "Accept": "application/vnd.github+json",
    "User-Agent": "HostDesk"
  };

  const response = await fetch(base, {headers});
  if (!response.ok) {
    throw new Error("مخزن پیدا نشد یا عمومی نیست. کد پاسخ: " + response.status);
  }

  const info = await response.json();

  const languageResponse = await fetch(base + "/languages", {headers});
  const languages = languageResponse.ok
    ? await languageResponse.json()
    : {};

  const branch = info.default_branch || "main";
  const treeResponse = await fetch(
    base + "/git/trees/" + encodeURIComponent(branch) + "?recursive=1",
    {headers}
  );

  if (!treeResponse.ok) {
    throw new Error("خواندن فهرست فایل‌های مخزن ممکن نشد.");
  }

  const treeData = await treeResponse.json();
  const files = (treeData.tree || []).map(x => x.path);

  const has = function(name) {
    return files.some(x => x.toLowerCase() === name.toLowerCase());
  };

  const hasPrefix = function(prefix) {
    return files.some(x => x.toLowerCase().startsWith(prefix.toLowerCase()));
  };

  const findings = [];
  let recommendation = "نیازمند بررسی بیشتر";

  const workerConfig = has("wrangler.toml") ||
    has("wrangler.json") ||
    has("wrangler.jsonc");

  const staticSite = has("index.html") ||
    has("public/index.html") ||
    has("dist/index.html");

  const packageJson = has("package.json");
  const python = has("requirements.txt") || has("pyproject.toml");
  const docker = has("Dockerfile") || has("dockerfile");
  const next = has("next.config.js") ||
    has("next.config.mjs") ||
    has("next.config.ts");
  const vite = has("vite.config.js") ||
    has("vite.config.ts") ||
    has("vite.config.mjs");
  const astro = has("astro.config.mjs") ||
    has("astro.config.ts");

  if (workerConfig) {
    findings.push("فایل تنظیمات Wrangler پیدا شد.");
    recommendation = "احتمالاً مناسب Cloudflare Workers است؛ باید تنظیمات و کد بررسی شود.";
  }

  if (staticSite) {
    findings.push("فایل HTML برای سایت استاتیک پیدا شد.");
    if (!workerConfig) recommendation = "احتمالاً قابل انتشار با Cloudflare Pages یا Workers Static Assets است.";
  }

  if (packageJson) findings.push("پروژه دارای package.json است.");
  if (vite) findings.push("تنظیمات Vite پیدا شد.");
  if (astro) findings.push("تنظیمات Astro پیدا شد.");
  if (next) findings.push("تنظیمات Next.js پیدا شد؛ سازگاری آن به نسخه و امکانات استفاده‌شده بستگی دارد.");
  if (python) findings.push("فایل‌های Python پیدا شدند؛ اجرای مستقیم Python روی Worker معمولی ممکن نیست.");
  if (docker) findings.push("Dockerfile پیدا شد؛ Workers محیط اجرای عمومی Docker نیست.");

  if (!workerConfig && !staticSite && python) {
    recommendation = "برای اجرای این پروژه احتمالاً به میزبان Python جداگانه نیاز است.";
  }

  if (!files.length) findings.push("فهرست فایل‌ها خالی یا ناقص است.");

  const languageText = Object.keys(languages).length
    ? Object.entries(languages).map(x => x[0] + ": " + x[1] + " bytes").join("\\n")
    : "اطلاعات زبان‌ها موجود نیست.";

  return [
    "گزارش HostDesk",
    "----------------------",
    "مخزن: " + info.full_name,
    "شاخه اصلی: " + branch,
    "تعداد ستاره‌ها: " + info.stargazers_count,
    "زبان‌های مخزن:",
    languageText,
    "",
    "فایل‌های مهم:",
    findings.length ? findings.join("\\n") : "مورد مشخصی شناسایی نشد.",
    "",
    "پیشنهاد:",
    recommendation,
    "",
    "تعداد فایل‌های شناسایی‌شده: " + files.length,
    "",
    "توجه: این گزارش فقط تحلیل اولیه است و پروژه را اجرا یا منتشر نمی‌کند. برای اجرای واقعی باید روش استقرار متناسب با نوع پروژه تنظیم شود."
  ].join("\\n");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {headers: {
        ...cors,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }});
    }

    if (path === "/health") {
      return json({status: "ok", app: "HostDesk"});
    }

    if (path === "/" && request.method === "GET") {
      return new Response(page(), {
        headers: {"Content-Type": "text/html; charset=utf-8"}
      });
    }

    if (path === "/api/login" && request.method === "POST") {
      try {
        const body = await request.json();
        if (!env.ADMIN_PASSWORD) {
          return json({error: "رمز مدیر در تنظیمات Cloudflare تعریف نشده است."}, 500);
        }
        if (body.password !== env.ADMIN_PASSWORD) {
          return json({error: "رمز اشتباه است."}, 401);
        }
        return json({token: env.ADMIN_PASSWORD});
      } catch {
        return json({error: "درخواست نامعتبر است."}, 400);
      }
    }

    const authorization = request.headers.get("Authorization") || "";
    if (!env.ADMIN_PASSWORD ||
        authorization !== "Bearer " + env.ADMIN_PASSWORD) {
      return json({error: "دسترسی غیرمجاز است."}, 401);
    }

    if (path === "/api/projects" && request.method === "GET") {
      try {
        const result = await env.DB.prepare(
          "SELECT * FROM projects ORDER BY id DESC"
        ).all();
        return json({projects: result.results || []});
      } catch (e) {
        return json({error: "خطای دیتابیس: " + e.message}, 500);
      }
    }

    if (path === "/api/projects" && request.method === "POST") {
      try {
        const body = await request.json();
        const name = String(body.name || "").trim();
        const sourceUrl = String(body.url || "").trim();

        if (!name || !getGitHubRepo(sourceUrl)) {
          return json({error: "نام یا لینک GitHub معتبر نیست."}, 400);
        }

        await env.DB.prepare(
          "INSERT INTO projects (name, source_type, source_url, status) VALUES (?, ?, ?, ?)"
        ).bind(name, "github", sourceUrl, "pending").run();

        return json({success: true});
      } catch (e) {
        return json({error: "ثبت پروژه انجام نشد: " + e.message}, 500);
      }
    }

    if (path === "/api/analyze" && request.method === "POST") {
      try {
        const body = await request.json();
        const report = await analyzeRepo(String(body.url || ""));
        return json({success: true, report});
      } catch (e) {
        return json({error: e.message || "بررسی انجام نشد."}, 400);
      }
    }

    return json({error: "مسیر پیدا نشد."}, 404);
  }
};
