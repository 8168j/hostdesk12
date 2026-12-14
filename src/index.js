const J={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
const out=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:J});
const PAGE='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HostDesk</title><style>body{margin:0;padding:16px;background:#0b1020;color:#e8edff;font:15px Tahoma,Arial}main{max-width:900px;margin:auto}.card{background:#151d32;border:1px solid #293653;border-radius:14px;padding:16px;margin:12px 0}h1{color:#8ab4ff}input,button,select{width:100%;padding:12px;margin:6px 0;border-radius:8px;font:inherit}input,select{background:#0b1020;color:white;border:1px solid #405174}button{background:#3478f6;color:white;border:0;font-weight:bold}.project{background:#0d162a;border:1px solid #344462;padding:12px;border-radius:9px;margin:10px 0;overflow-wrap:anywhere}.row{display:flex;gap:6px;flex-wrap:wrap}.row>*{flex:1;min-width:100px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#0b1628;padding:12px;border-radius:8px}small{color:#9eaccb}#app{display:none}</style><main><h1>HostDesk</h1><p>پنل مدیریت پروژه‌ها · Cloudflare + D1</p><section id="login" class="card"><h3>ورود مدیر</h3><input id="pw" type="password" placeholder="رمز مدیر"><button onclick="login()">ورود</button><p id="msg"></p></section><section id="app"><div class="card"><b>آمار پروژه‌ها</b><p id="stats">...</p></div><div class="card"><h3>افزودن مخزن GitHub</h3><input id="name" placeholder="نام پروژه"><input id="url" placeholder="https://github.com/owner/repository"><button onclick="add()">ثبت پروژه</button><p id="addmsg"></p></div><div class="card"><h3>پروژه‌ها</h3><button onclick="load()">بروزرسانی</button><button onclick="exportProjects()">خروجی JSON</button><input id="search" placeholder="جست‌وجو در نام یا لینک پروژه" oninput="load()"><select id="statusFilter" onchange="load()"><option value="">همه وضعیت‌ها</option><option value="pending">در انتظار</option><option value="analyzed">تحلیل‌شده</option><option value="failed">ناموفق</option></select><select id="sortOrder" onchange="load()"><option value="new">جدیدترین</option><option value="old">قدیمی‌ترین</option><option value="name">نام پروژه</option></select><div id="projects"></div></div><div class="card"><h3>گزارش تحلیل</h3><div id="report">برای تحلیل یک پروژه دکمه تحلیل را بزن.</div><div class="row"><button onclick="copyReport()">کپی گزارش</button><button onclick="downloadReport()">دانلود فایل گزارش</button></div><small id="reportMsg"></small></div><div class="card"><h3>تاریخچه انتشار</h3><div id="deployments">هنوز سابقه‌ای ثبت نشده است.</div></div><div class="card"><h3>فعالیت‌های اخیر</h3><div id="logs"></div></div><div class="card"><b>محدودیت‌ها</b><p>تحلیل مخزن عمومی و ذخیره اطلاعات در D1 فعال است. این پنل کد پروژه‌ها را اجرا نمی‌کند. Python و Docker روی Worker معمولی اجرا نمی‌شوند. ZIP و R2 در این نسخه فعال نیستند.</p></div><button onclick="logout()">خروج</button></section><script>let token="";const $=x=>document.getElementById(x);
async function api(p,m="GET",b){
 const r=await fetch(p,{method:m,headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:b?JSON.stringify(b):undefined});
 const d=await r.json();if(!r.ok)throw Error(d.error||"خطا");return d
}
async function login(){
 try{
  const r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("pw").value})});
  const d=await r.json();if(!r.ok)throw Error(d.error);
  token=d.token;$("login").style.display="none";$("app").style.display="block";await load()
 }catch(e){$("msg").textContent=e.message}
}
function logout(){token="";$("app").style.display="none";$("login").style.display="block";$("pw").value=""}
async function add(){
 try{await api("/api/projects","POST",{name:$("name").value,url:$("url").value});$("addmsg").textContent="ثبت شد";await load()}
 catch(e){$("addmsg").textContent=e.message}
}
async function analyze(id){
 $("report").textContent="در حال تحلیل...";
 try{
  const d=await api("/api/analyze","POST",{project_id:id});
  const p=document.createElement("pre");p.textContent=d.report;$("report").replaceChildren(p);await load()
 }catch(e){$("report").textContent=e.message}
}
async function status(id,s){
 try{await api("/api/projects/"+id,"PATCH",{status:s});await load()}
 catch(e){alert(e.message)}
}
async function del(id){
 if(!confirm("حذف شود؟"))return;
 try{await api("/api/projects/"+id,"DELETE");await load()}
 catch(e){alert(e.message)}
}
function reportText(){
 const p=$("report").querySelector("pre");
 return p?p.textContent:$("report").textContent||""
}
async function copyReport(){
 const t=reportText();
 try{await navigator.clipboard.writeText(t);$("reportMsg").textContent="گزارش کپی شد"}
 catch{$("reportMsg").textContent="کپی خودکار در این مرورگر در دسترس نیست"}
}
function downloadReport(){
 const t=reportText(),blob=new Blob([t],{type:"text/plain;charset=utf-8"});
 const a=document.createElement("a"),u=URL.createObjectURL(blob);
 a.href=u;a.download="hostdesk-report.txt";a.click();URL.revokeObjectURL(u);
 $("reportMsg").textContent="فایل گزارش آماده شد"
}
async function exportProjects(){
 try{
  const d=await api("/api/projects");
  const blob=new Blob([JSON.stringify(d.projects,null,2)],{type:"application/json;charset=utf-8"});
  const u=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=u;a.download="hostdesk-projects.json";a.click();URL.revokeObjectURL(u)
 }catch(e){alert(e.message)}
}
async function load(){
 try{
  const [d,s,l,h]=await Promise.all([api("/api/projects"),api("/api/stats"),api("/api/logs"),api("/api/deployments")]);
  $("stats").textContent="کل: "+s.total+" | در انتظار: "+s.pending+" | تحلیل‌شده: "+s.analyzed;
  $("projects").innerHTML="";
  d.projects.filter(x=>(!$("search").value||((x.name+" "+x.source_url).toLowerCase().includes($("search").value.toLowerCase())))&&(!$("statusFilter").value||x.status===$("statusFilter").value)).sort((a,b)=>$("sortOrder").value==="name"?a.name.localeCompare(b.name,"fa"):$("sortOrder").value==="old"?a.id-b.id:b.id-a.id).forEach(x=>{
   const el=document.createElement("div");el.className="project";
   const b=document.createElement("b");b.textContent=x.name;
   const p=document.createElement("p");p.textContent=x.source_url;
   const k=document.createElement("small");
   const score=x.report&&x.report.includes("امتیاز آمادگی اولیه: ")?x.report.split("امتیاز آمادگی اولیه: ")[1].split("/")[0]:"";
   k.textContent=(x.detected_type||"تحلیل نشده")+" · "+x.status+(score?" · آمادگی "+score+"/100":"");
   const row=document.createElement("div");row.className="row";
   const a=document.createElement("button");a.textContent="تحلیل";a.onclick=()=>analyze(x.id);
   const saved=document.createElement("button");saved.textContent="گزارش ذخیره‌شده";saved.disabled=false;
   saved.onclick=()=>{const p=document.createElement("pre");p.textContent=x.report||"گزارشی برای این پروژه ذخیره نشده است";$("report").replaceChildren(p)};
   const sel=document.createElement("select");
   [["pending","در انتظار"],["analyzed","تحلیل‌شده"],["failed","ناموفق"]].forEach(([v,t])=>{
    const o=document.createElement("option");o.value=v;o.textContent=t;o.selected=x.status===v;sel.append(o)
   });
   sel.onchange=()=>status(x.id,sel.value);
   const edit=document.createElement("button");edit.textContent="ویرایش نام";
   edit.onclick=async()=>{
    const n=prompt("نام جدید پروژه",x.name);if(n===null||!n.trim())return;
    try{await api("/api/projects/"+x.id,"PATCH",{name:n.trim()});await load()}
    catch(e){alert(e.message)}
   };
   const z=document.createElement("button");z.textContent="حذف";z.onclick=()=>del(x.id);
   row.append(a,saved,edit,sel,z);el.append(b,p,k,row);$("projects").append(el)
  });
  const latest=d.projects.find(x=>x.report);
  if(latest){const p=document.createElement("pre");p.textContent=latest.report;$("report").replaceChildren(p)}
  else{$("report").textContent="هنوز گزارشی ذخیره نشده است. برای تحلیل، دکمه تحلیل را بزن."}
  $("deployments").innerHTML="";
  if(!h.deployments.length){$("deployments").textContent="هنوز سابقه انتشار ثبت نشده است."}
  else h.deployments.forEach(x=>{
   const p=document.createElement("p");p.textContent=x.created_at+" · "+x.provider+" · "+x.status+" · "+(x.deployment_url||x.message||"");$("deployments").append(p)
  });
  $("logs").innerHTML="";
  l.logs.forEach(x=>{
   const p=document.createElement("p");p.textContent=x.created_at+" · "+x.action+" · "+(x.details||"");$("logs").append(p)
  })
 }catch(e){$("projects").textContent=e.message}
}
load();
</script></main></html>';
function repoOf(s){
 try{
  const u=new URL(s),p=u.pathname.split("/").filter(Boolean);
  if(u.protocol!=="https:"||u.hostname!=="github.com"||p.length<2)return null;
  return {owner:p[0],repo:p[1].replace(/\.git$/i,""),url:"https://github.com/"+p[0]+"/"+p[1].replace(/\.git$/i,"")}
 }catch{return null}
}
async function hash(s){return new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))}
async function eq(a,b){
 const [x,y]=await Promise.all([hash(a),hash(b)]);let z=0;
 for(let i=0;i<x.length;i++)z|=x[i]^y[i];
 return z===0
}
function b64(a){
 let s="";for(const x of a)s+=String.fromCharCode(x);
 return btoa(s).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")
}
async function makeToken(secret){
 const p="hd:"+String(Date.now()+28800000);
 const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const v=await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(p));
 return p+"."+b64(new Uint8Array(v))
}
async function checkToken(secret,t){
 if(!t||!t.includes("."))return false;
 const i=t.lastIndexOf("."),p=t.slice(0,i),sig=t.slice(i+1),e=Number(p.split(":")[1]);
 if(!p.startsWith("hd:")||e<Date.now()||e>Date.now()+28860000)return false;
 const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const v=await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(p));
 return eq(sig,b64(new Uint8Array(v)))
}
async function activity(env,a,d){
 await env.DB.prepare("INSERT INTO activity_logs(action,details) VALUES(?,?)").bind(a,String(d||"").slice(0,800)).run()
   }async function analyze(url){
  const repo=repoOf(url);if(!repo)throw Error("لینک GitHub معتبر نیست");
  const base="https://api.github.com/repos/"+repo.owner+"/"+repo.repo,h={"Accept":"application/vnd.github+json","User-Agent":"HostDesk"};
  const [r,l]=await Promise.all([fetch(base,{headers:h}),fetch(base+"/languages",{headers:h})]);
  if(r.status===404)throw Error("مخزن پیدا نشد یا عمومی نیست");if(r.status===403)throw Error("سهمیه GitHub تمام شده؛ بعداً دوباره تلاش کن");if(!r.ok)throw Error("GitHub: "+r.status);
  const m=await r.json(),langs=l.ok?await l.json():{},branch=m.default_branch||"main",tr=await fetch(base+"/git/trees/"+encodeURIComponent(branch)+"?recursive=1",{headers:h});
  if(!tr.ok)throw Error("خواندن فایل‌های مخزن ناموفق بود");
  const tree=await tr.json(),files=(tree.tree||[]).filter(x=>x.type==="blob").map(x=>x.path),low=files.map(x=>x.toLowerCase()),has=(...x)=>x.some(v=>low.includes(v.toLowerCase()));
  let pkg={},readme="";
  if(has("package.json")){try{const q=await fetch("https://raw.githubusercontent.com/"+repo.owner+"/"+repo.repo+"/"+encodeURIComponent(branch)+"/package.json");if(q.ok)pkg=await q.json()}catch{}}
  const readmePath=files.find(x=>{const n=x.split("/").pop().toLowerCase();return n==="readme"||n.startsWith("readme.")});
  if(readmePath){try{const q=await fetch("https://raw.githubusercontent.com/"+repo.owner+"/"+repo.repo+"/"+encodeURIComponent(branch)+"/"+readmePath.split("/").map(encodeURIComponent).join("/"));if(q.ok)readme=(await q.text()).slice(0,900)}catch{}}
  const worker=has("wrangler.toml","wrangler.json","wrangler.jsonc"),vite=has("vite.config.js","vite.config.ts","vite.config.mjs"),next=has("next.config.js","next.config.mjs","next.config.ts"),astro=has("astro.config.mjs","astro.config.ts","astro.config.js"),nuxt=has("nuxt.config.ts","nuxt.config.js"),py=has("requirements.txt","pyproject.toml","Pipfile"),docker=has("Dockerfile","dockerfile","compose.yaml","docker-compose.yml"),staticSite=has("index.html","public/index.html","dist/index.html"),django=has("manage.py");
  const lock=has("pnpm-lock.yaml")?"pnpm":has("yarn.lock")?"yarn":has("package-lock.json")?"npm":has("bun.lockb","bun.lock")?"bun":"نامشخص";
  const deps=Object.assign({},pkg.dependencies||{},pkg.devDependencies||{}),frameworks=["react","vue","svelte","@angular/core","next","astro","nuxt","express","hono","@remix-run/react"].filter(x=>deps[x]).map(x=>x==="@angular/core"?"Angular":x==="@remix-run/react"?"Remix":x);
  const workflows=files.filter(x=>x.toLowerCase().startsWith(".github/workflows/")),envExamples=files.filter(x=>[".env.example",".env.sample",".env.template","example.env"].includes(x.split("/").pop().toLowerCase()));
  const workspaceFiles=files.filter(x=>["pnpm-workspace.yaml","lerna.json","nx.json","turbo.json"].includes(x.split("/").pop().toLowerCase()));
  const workspaces=pkg.workspaces?(Array.isArray(pkg.workspaces)?pkg.workspaces:(pkg.workspaces.packages||[])):[];
  const monorepo=workspaceFiles.length>0||workspaces.length>0;
  const scripts=pkg.scripts||{},nodeEngine=pkg.engines?.node||"مشخص نشده";
  const hasEnvFile=files.some(x=>x.split("/").some(v=>v===".env"||(v.startsWith(".env.")&&![".env.example",".env.sample",".env.template"].includes(v))));
  const tests=files.some(x=>{const v=x.toLowerCase();return v.includes("/tests/")||v.includes("/test/")||v.includes("/__tests__/")||v.startsWith("tests/")||v.startsWith("test/")})||Object.keys(pkg.scripts||{}).some(x=>x==="test"||x.startsWith("test:"));
  const license=m.license?.spdx_id||"مشخص نشده",hasReadme=!!readmePath,hasCI=workflows.length>0,hasLicense=license!=="NOASSERTION"&&license!=="مشخص نشده";
  let type="نامشخص",runtime="نیازمند بررسی",host="نیازمند بررسی",warnings=[],steps=[];
  if(worker){type="Cloudflare Worker";runtime="JavaScript/TypeScript";host="Cloudflare Workers";steps=["تنظیمات Wrangler و entry point را بررسی کن","Bindingها و متغیرهای محیطی را تنظیم کن","در محیط آزمایشی تست و سپس منتشر کن"]}
  else if(next){type="Next.js";runtime="Node.js یا adapter";host="Workers با adapter سازگار، پس از بررسی";warnings.push("همه قابلیت‌های Next.js در Workers پشتیبانی نمی‌شوند")}
  else if(vite||astro||nuxt||staticSite){type=vite?"Vite":astro?"Astro":nuxt?"Nuxt":"سایت استاتیک";runtime="Node.js برای build؛ فایل استاتیک برای اجرا";host="Cloudflare Pages یا Workers Static Assets";steps=["فرمان build و پوشه خروجی را از تنظیمات پروژه تأیید کن","متغیرهای محیطی موردنیاز را تعریف کن","ابتدا Preview را آزمایش کن"]}
  else if(py){type=django?"Python/Django":"Python";runtime="Python";host="میزبان دارای اجرای Python";warnings.push("Worker معمولی Python را مستقیم اجرا نمی‌کند")}
  else if(docker){type="Docker";runtime="Container";host="میزبان دارای Docker";warnings.push("Workers محیط اجرای عمومی Docker نیست")}
  else if(pkg){type="Node.js";runtime="Node.js";host="بسته به اسکریپت‌ها و سرور پروژه"}
  if(hasEnvFile)warnings.push("فایل .env غیرنمونه در مخزن دیده شد؛ مقادیر محرمانه را عمومی نکن و هر کلید افشاشده را تعویض کن");
  if(tree.truncated)warnings.push("فهرست فایل‌ها ناقص است؛ امتیاز آمادگی ممکن است دقیق نباشد");
  if(monorepo)warnings.push("ساختار چندبسته‌ای/Monorepo شناسایی شد؛ ریشه برنامه و مسیر build هر package را جداگانه بررسی کن");
  if(pkg.engines?.node)steps.push("نسخه Node.js موردنیاز را با محیط میزبان تطبیق بده: "+pkg.engines.node);
  if(!hasReadme)warnings.push("README پیدا نشد؛ روش نصب و اجرا برای بازبینی انسانی مبهم است");
  if(!hasLicense)warnings.push("مجوز مشخصی شناسایی نشد؛ پیش از استفاده یا بازنشر مجوز را بررسی کن");
  if(!hasCI)warnings.push("GitHub Actions workflow پیدا نشد؛ build/test خودکار مشخص نیست");
  const score=(hasReadme?20:0)+(hasLicense?15:0)+(hasCI?15:0)+(tests?15:0)+((lock!=="نامشخص"||!pkg)?10:0)+((pkg.scripts?.build||worker||staticSite)?15:0)+(envExamples.length?10:0);
  const level=score>=80?"آمادگی اولیه خوب":score>=55?"نیازمند چند بررسی":"اطلاعات کافی برای انتشار مطمئن نیست";
  const report=["گزارش HostDesk","مخزن: "+m.full_name,"شاخه: "+branch,"ستاره‌ها: "+m.stargazers_count,"زبان‌ها: "+Object.entries(langs).map(([k,v])=>k+" "+v+" bytes").join(", "),"نوع: "+type,"Runtime: "+runtime,"میزبان پیشنهادی: "+host,"Frameworkها: "+(frameworks.join(", ")||"از package.json تشخیص داده نشد"),"مدیر بسته: "+lock,"Build: "+(scripts.build||"نامشخص"),"Start: "+(scripts.start||"نامشخص"),"Dev: "+(scripts.dev||"نامشخص"),"Test: "+(scripts.test||"نامشخص"),"Lint: "+(scripts.lint||"نامشخص"),"Node.js version: "+nodeEngine,"Monorepo: "+(monorepo?"احتمالاً بله · "+[...workspaceFiles,...workspaces].join(", "):"نشانه‌ای پیدا نشد"),"مجوز: "+license,"README: "+(hasReadme?readmePath:"پیدا نشد"),"خلاصه README: "+(readme.slice(0,450)||"در دسترس نیست"),"CI workflows: "+(workflows.join(", ")||"پیدا نشد"),"فایل‌های نمونه محیط: "+(envExamples.join(", ")||"پیدا نشد"),"آزمون‌ها: "+(tests?"نشانه‌هایی از تست وجود دارد":"پوشه یا فرمان تست پیدا نشد"),"امتیاز آمادگی اولیه: "+score+"/100 · "+level,"تعداد فایل‌ها: "+files.length,"مراحل پیشنهادی: "+(steps.join("؛ ")||"نیازمند بررسی دستی تنظیمات اجرا"),"هشدارها: "+(warnings.join("؛ ")||"مورد مشخصی شناسایی نشد"),"این امتیاز بررسی ایستا و مقدماتی است؛ تضمین سازگاری یا انتشار نیست. پروژه اجرا نشده است."].join(String.fromCharCode(10,10));
  return {type,runtime,host,report,readiness_score:score,readiness_level:level};
}
export default {async fetch(req,env){const u=new URL(req.url),p=u.pathname,m=req.method;if(p==="/health"){try{await env.DB.prepare("SELECT 1").first();return out({status:"ok",database:"connected"})}catch{return out({status:"error"},503)}}if(p==="/"&&m==="GET")return new Response(PAGE,{headers:{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'","Cache-Control":"no-store"}});if(p==="/api/login"&&m==="POST"){try{const b=await req.json();if(!env.ADMIN_PASSWORD)return out({error:"ADMIN_PASSWORD تنظیم نشده"},500);if(!(await eq(String(b.password||""),env.ADMIN_PASSWORD)))return out({error:"رمز اشتباه است"},401);return out({token:await makeToken(env.ADMIN_PASSWORD)})}catch{return out({error:"درخواست نامعتبر"},400)}}const auth=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");if(!env.ADMIN_PASSWORD||!(await checkToken(env.ADMIN_PASSWORD,auth)))return out({error:"نشست معتبر نیست؛ دوباره وارد شو"},401);if(p==="/api/stats"&&m==="GET"){const x=await env.DB.prepare("SELECT COUNT(*) total,SUM(status='pending') pending,SUM(status='analyzed') analyzed FROM projects").first();return out({total:x?.total||0,pending:x?.pending||0,analyzed:x?.analyzed||0})}if(p==="/api/projects"&&m==="GET"){const x=await env.DB.prepare("SELECT p.*,a.detected_type,a.runtime,a.recommended_host,a.report,a.analyzed_at FROM projects p LEFT JOIN project_analysis a ON a.project_id=p.id ORDER BY p.id DESC").all();return out({projects:x.results||[]})}if(p==="/api/projects"&&m==="POST"){try{const b=await req.json(),n=String(b.name||"").trim(),r=repoOf(String(b.url||""));if(!n||n.length>100||!r)return out({error:"نام و لینک معتبر GitHub لازم است"},400);if(await env.DB.prepare("SELECT id FROM projects WHERE source_url=?").bind(r.url).first())return out({error:"این مخزن قبلاً ثبت شده"},409);await env.DB.prepare("INSERT INTO projects(name,source_type,source_url,status) VALUES(?,?,?,?)").bind(n,"github",r.url,"pending").run();await activity(env,"ثبت پروژه",n);return out({success:true},201)}catch(e){return out({error:e.message},500)}}const pm=p.match(/^\/api\/projects\/(\d+)$/);if(pm&&m==="PATCH"){const b=await req.json();if(b.name!==undefined){const n=String(b.name||"").trim();if(!n||n.length>100)return out({error:"نام پروژه باید بین ۱ تا ۱۰۰ نویسه باشد"},400);const r=await env.DB.prepare("UPDATE projects SET name=? WHERE id=?").bind(n,Number(pm[1])).run();if(!r.meta?.changes)return out({error:"پروژه پیدا نشد"},404);await activity(env,"ویرایش نام پروژه","#"+pm[1]+" "+n);return out({success:true})}const s=String(b.status||"");if(!["pending","analyzed","failed"].includes(s))return out({error:"وضعیت نامعتبر؛ انتشار خودکار هنوز فعال نیست"},400);const r=await env.DB.prepare("UPDATE projects SET status=? WHERE id=?").bind(s,Number(pm[1])).run();if(!r.meta?.changes)return out({error:"پروژه پیدا نشد"},404);await activity(env,"تغییر وضعیت","#"+pm[1]+" "+s);return out({success:true})}if(pm&&m==="DELETE"){await env.DB.prepare("DELETE FROM projects WHERE id=?").bind(Number(pm[1])).run();await activity(env,"حذف پروژه","#"+pm[1]);return out({success:true})}if(p==="/api/deployments"&&m==="GET"){const x=await env.DB.prepare("SELECT id,project_id,provider,status,deployment_url,message,created_at FROM deployment_logs ORDER BY id DESC LIMIT 50").all();return out({deployments:x.results||[]})}if(p==="/api/logs"&&m==="GET"){const x=await env.DB.prepare("SELECT id,action,details,created_at FROM activity_logs ORDER BY id DESC LIMIT 25").all();return out({logs:x.results||[]})}if(p==="/api/analyze"&&m==="POST"){try{const b=await req.json(),id=Number(b.project_id||0);let url=b.url||"";if(id){const x=await env.DB.prepare("SELECT source_url FROM projects WHERE id=?").bind(id).first();if(!x)return out({error:"پروژه پیدا نشد"},404);url=x.source_url}const a=await analyze(url);if(id){await env.DB.prepare("INSERT INTO project_analysis(project_id,detected_type,runtime,recommended_host,report) VALUES(?,?,?,?,?) ON CONFLICT(project_id) DO UPDATE SET detected_type=excluded.detected_type,runtime=excluded.runtime,recommended_host=excluded.recommended_host,report=excluded.report,analyzed_at=CURRENT_TIMESTAMP").bind(id,a.type,a.runtime,a.host,a.report).run();await env.DB.prepare("UPDATE projects SET status='analyzed' WHERE id=?").bind(id).run()}await activity(env,"تحلیل مخزن",url+" / "+a.type);return out({success:true,...a})}catch(e){return out({error:e.message},400)}}return out({error:"مسیر پیدا نشد"},404)}};
