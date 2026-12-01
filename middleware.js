/* DEV LOCK: this is a development build, so nobody can open any page, game file or API without signing in first.
   It runs on Vercel's servers (Routing Middleware) before anything is sent, so it can't be skipped from the browser.
   - There are two logins (ACCOUNTS). The dev team gets the live game. Beta testers get the frozen beta build in /beta/
     (every page they open is served from there; it only changes when the dev team updates that folder).
   - The usernames and passwords are not stored here, only a SHA-256 hash of each (cred). Signing in sets a cookie holding
     a token made from them; only the hash of that token (token) is stored, so the cookie can't be made from this file.
   - To turn the lock off for a deployment, set the environment variable DEV_LOCK=off in Vercel and redeploy.
   - To add or change a login, put its hashes here (see the comment at the bottom). */
const ACCOUNTS=[
  {who:'dev',cred:'58383265e57bc56d242b47bead8e7be1d346a87bdf4ad494ba80c595efcf9deb',token:'fa85677311a40b8799a6c4ecbae441c8daec15d02f67b1520300bf932712aea9'},
  {who:'beta tester',build:'/beta',cred:'b26eafc10633cfb38a1d7fe7dd84e21bc29589b973ddc6f2a94ecc819a2e008f',token:'f3a924b3105986b2a90cc430557ae84179cd79244ccf40bb572cdf2abca3da6e'}],
      COOKIE='bb_dev',LOGIN='/__devlogin';

export const config={matcher:'/:path*'};

async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function cookie(req,name){const m=(req.headers.get('cookie')||'').match(new RegExp('(?:^|;\\s*)'+name+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
const go=()=>new Response(null,{headers:{'x-middleware-next':'1'}});/* let the request through */
/* Into the Deep pass from a signed-in account (api/itd-pass.js): "role.expiry.userid.signature", signed with ITD_SECRET */
async function itdPass(req){const sec=process.env.ITD_SECRET||'',v=cookie(req,'bb_itd');if(!sec||!v)return null;const i=v.lastIndexOf('.');if(i<0)return null;const body=v.slice(0,i),sig=v.slice(i+1),pr=body.split('.');
 if(pr.length<3||+pr[1]<Date.now()/1000||(pr[0]!=='developer'&&pr[0]!=='beta'))return null;
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(sec),{name:'HMAC',hash:'SHA-256'},false,['sign']);const mac=[...new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(body)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 return mac===sig?pr[0]:null}
function safeNext(n){return typeof n==='string'&&n.startsWith('/')&&!n.startsWith('//')?n:'/'}

export default async function middleware(req){
 const url=new URL(req.url),lockAll=(process.env.DEV_LOCK||'').toLowerCase()!=='off',
  /* Into the Deep isn't released yet: even when the rest of the site is public, it needs a dev or beta tester login */
  itd=/^\/(beta\/)?itd(\/|$)/.test(url.pathname);
 if(!lockAll&&!itd&&!/^\/beta(\/|$)/.test(url.pathname)&&url.pathname!==LOGIN)return go();/* the beta tester build stays private too */
 if(url.pathname===LOGIN&&req.method==='POST'){
  let f;try{f=await req.formData()}catch(e){f=new FormData()}
  const u=String(f.get('u')||'').trim(),p=String(f.get('p')||''),next=safeNext(String(f.get('next')||'/'));
  const ch=await sha(u+':'+p);if(ACCOUNTS.some(a=>a.cred===ch)){const tok=await sha('bubblotics-dev-lock:'+u+':'+p);
   return new Response(null,{status:303,headers:{Location:next,'Set-Cookie':COOKIE+'='+tok+'; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax','Cache-Control':'no-store'}})}
  return page(next,true,/^\/(beta\/)?itd(\/|$)/.test(next))}
 if(itd){const role=await itdPass(req);if(role){/* developers: the live Into the Deep; beta testers: the beta build's */if(role==='beta'&&!url.pathname.startsWith('/beta/'))return new Response(null,{headers:{'x-middleware-rewrite':new URL('/beta'+url.pathname+url.search,req.url).toString()}});return go()}}
 const c=cookie(req,COOKIE);if(c){const th=await sha(c),a=ACCOUNTS.find(a=>a.token===th);if(a){
   /* beta testers: serve the page from their frozen build (the API is shared) */
   if(lockAll&&a.build&&!url.pathname.startsWith(a.build+'/')&&url.pathname!==a.build&&!url.pathname.startsWith('/api/'))return new Response(null,{headers:{'x-middleware-rewrite':new URL(a.build+url.pathname+url.search,req.url).toString()}});
   return go()}}
 if(url.pathname.startsWith('/api/'))return new Response(JSON.stringify({error:'locked'}),{status:401,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 return page(url.pathname+url.search,false,itd)}

function esc(t){return t.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function page(next,bad,itd){return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Bubblotics Sim · Dev build</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:radial-gradient(1200px 700px at 70% 20%,#16336b 0%,#0b1630 45%,#060b18 100%);color:#e8eefc;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.card{width:100%;max-width:380px;background:rgba(14,26,54,.82);border:1px solid rgba(120,170,255,.25);border-radius:18px;padding:28px 24px;box-shadow:0 20px 60px rgba(0,0,0,.45);backdrop-filter:blur(6px)}
.lock{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#1f6fd6;margin-bottom:14px}
h1{margin:0 0 4px;font-size:22px}p{margin:0 0 20px;color:#9fb3d9;font-size:14px}
label{display:block;font-size:13px;color:#b9c8e8;margin:12px 0 6px}
input{width:100%;padding:11px 12px;border-radius:10px;border:1px solid #2c4475;background:#0a1430;color:#fff;font-size:16px;outline:none}
input:focus{border-color:#4d9bff;box-shadow:0 0 0 3px rgba(77,155,255,.25)}
button{margin-top:20px;width:100%;padding:12px;border:0;border-radius:10px;background:#1f6fd6;color:#fff;font-weight:700;font-size:16px;cursor:pointer}
button:hover{background:#2b80ee}.err{margin-top:14px;color:#ff8a8a;font-size:14px;min-height:1em}
</style></head><body><form class="card" method="post" action="${LOGIN}">
<div class="lock"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
<h1>${itd?'Into the Deep':'Bubblotics Sim'}</h1><p>${itd?'Into the Deep isn&rsquo;t released yet. Sign in with a beta tester or developer login to play it.':'This is a development build. Sign in to play (dev team or beta tester).'}</p>
<input type="hidden" name="next" value="${esc(next)}">
<label for="u">Username</label><input id="u" name="u" autocomplete="username" autocapitalize="off" spellcheck="false" required autofocus>
<label for="p">Password</label><input id="p" name="p" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button><div class="err" role="alert">${bad?'Wrong username or password.':''}</div>
</form></body></html>`,{status:bad?401:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}

/* New login? Run this with node and paste the two values above:
   const c=require('crypto'),h=s=>c.createHash('sha256').update(s).digest('hex'),u='USER',p='PASS';
   console.log(h(u+':'+p), h(h('bubblotics-dev-lock:'+u+':'+p))) */
