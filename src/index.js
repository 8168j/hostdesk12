function json(data, status = 200) {
  return Response.json(data, { status });
}

function page() {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HostDesk</title>
<style>
body{background:#101827;color:#fff;font-family:tahoma;margin:0;padding:25px}
main{max-width:750px;margin:40px auto;background:#1e293b;padding:25px;border-radius:16px}
input,button{padding:13px;border-radius:8px;border:0;margin:6px;max-width:100%}
input{background:#334155;color:white}
button{background:#2563eb;color:white;cursor:pointer}
.item{background:#334155;padding:12px;margin:10px 0;border-radius:8px}
</style>
</head>
<body>
<main>
<h1>HostDesk</h1>
<p>پنل مدیریت پروژه‌ها</p>
<section id="login">
<h3>ورود مدیر</h3>
<input id="password" type="password" placeholder="رمز مدیر">
<button onclick="login()">ورود</button>
</section>
<section id="panel" hidden>
<h3>افزودن پروژه</h3>
<input id="name" placeholder="نام پروژه">
<input id="url" placeholder="آدرس GitHub">
<button onclick="add()">ثبت پروژه</button>
<h3>پروژه‌های من</h3>
<div id="projects"></div>
<button onclick="logout()">خروج</button>
</section>
</main>
<script>
let token = "";
async function api(path, method="GET", body=null){
 const r=await fetch(path,{
  method,
  headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
  body:body?JSON.stringify(body):null
 });
 const d=await r.json();
 if(!r.ok) throw new Error(d.error||"خطا");
 return d;
}
async function login(){
 try{
  const r=await fetch("/api/login",{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify({password:document.getElementById("password").value})
  });
  const d=await r.json();
  if(!r.ok) throw new Error(d.error);
  token=d.token;
  document.getElementById("login").hidden=true;
  document.getElementById("panel").hidden=false;
  await load();
 }catch(e){alert(e.message)}
}
async function load(){
 const d=await api("/api/projects");
 document.getElementById("projects").innerHTML="";
 for(const p of d.projects){
  const el=document.createElement("div");
  el.className="item";
  el.textContent=p.name+" — "+p.status;
  document.getElementById("projects").appendChild(el);
 }
}
async function add(){
 try{
  await api("/api/projects","POST",{
   name:document.getElementById("name").value,
   url:document.getElementById("url").value
  });
  document.getElementById("name").value="";
  document.getElementById("url").value="";
  await load();
 }catch(e){alert(e.message)}
}
function logout(){
 token="";
 document.getElementById("panel").hidden=true;
 document.getElementById("login").hidden=false;
}
</script>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({ status: "ok", project: "HostDesk" });
    }

    if (url.pathname === "/api/login" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      if (!env.ADMIN_PASSWORD || body.password !== env.ADMIN_PASSWORD) {
        return json({ error: "رمز عبور اشتباه است" }, 401);
      }
      return json({ token: env.ADMIN_PASSWORD });
    }

    if (url.pathname.startsWith("/api/")) {
      const auth = request.headers.get("Authorization");
      if (auth !== "Bearer " + env.ADMIN_PASSWORD || !env.ADMIN_PASSWORD) {
        return json({ error: "دسترسی غیرمجاز" }, 401);
      }

      if (url.pathname === "/api/projects" && request.method === "GET") {
        const result = await env.DB.prepare(
          "SELECT id, name, source_url, status, created_at FROM projects ORDER BY id DESC"
        ).all();
        return json({ projects: result.results });
      }

      if (url.pathname === "/api/projects" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        if (!body.name || !body.url) {
          return json({ error: "نام و آدرس پروژه الزامی است" }, 400);
        }

        await env.DB.prepare(
          "INSERT INTO projects (name, source_type, source_url, status) VALUES (?, ?, ?, ?)"
        ).bind(body.name, "github", body.url, "registered").run();

        return json({ success: true });
      }

      return json({ error: "مسیر پیدا نشد" }, 404);
    }

    return new Response(page(), {
      headers: { "Content-Type": "text/html; charset=UTF-8" }
    });
  }
};
