/* ACCESS: the game is open to everyone. Only two places are kept private, and they use game accounts (not passwords):
   - /itd/   Into the Deep (not released yet): developers get the live one, beta testers the beta build's copy.
   - /beta/  the frozen beta tester build: beta testers and developers.
   - /dev/   game files for robots still in development: developers only, except the ones listed in BETADEV, which beta testers
             can load too (12808 RevAmped). Everyone else gets a plain 404,
             so the files can't be found or downloaded. The game loads them itself once a developer has signed in (js/account.js).
   Signing in on the Account screen and pressing "Open Into the Deep" or "Open beta build" calls api/itd-pass.js, which
   checks the account's role with Supabase and sets a signed cookie (bb_itd). This runs on Vercel's servers before any
   file is sent, so it can't be skipped from the browser. Needs ITD_SECRET (and the Supabase keys) set on Vercel. */
export const config={matcher:['/itd/:path*','/itd','/beta/:path*','/beta','/dev/:path*','/dev']};

function cookie(req,name){const m=(req.headers.get('cookie')||'').match(new RegExp('(?:^|;\\s*)'+name+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
const go=()=>new Response(null,{headers:{'x-middleware-next':'1'}});/* let the request through */
/* pass from a signed-in account (api/itd-pass.js): "role.expiry.userid.signature", signed with ITD_SECRET */
async function pass(req){const sec=process.env.ITD_SECRET||'',v=cookie(req,'bb_itd');if(!sec||!v)return null;const i=v.lastIndexOf('.');if(i<0)return null;const body=v.slice(0,i),sig=v.slice(i+1),pr=body.split('.');
 if(pr.length<3||+pr[1]<Date.now()/1000||(pr[0]!=='developer'&&pr[0]!=='beta'))return null;
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(sec),{name:'HMAC',hash:'SHA-256'},false,['sign']);const mac=[...new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(body)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 return mac===sig?pr[0]:null}

const BETADEV=['/dev/robot-12808.js'];/* dev files released to beta testers; keep js/account.js's DEVF in step */

export default async function middleware(req){
 const url=new URL(req.url),p=url.pathname,itd=/^\/(beta\/)?itd(\/|$)/.test(p),role=await pass(req);
 if(role==='developer')return go();
 if(role==='beta'&&BETADEV.indexOf(p)>=0)return go();
 if(/^\/dev(\/|$)/.test(p))return new Response('Not found',{status:404,headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}});/* developer-only files: not even a sign-in page */
 if(role==='beta'){if(itd&&!p.startsWith('/beta/'))return new Response(null,{headers:{'x-middleware-rewrite':new URL('/beta'+p+url.search,req.url).toString()}});return go()}
 return page(itd)}

function page(itd){return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Bubblotics Sim · ${itd?'Into the Deep':'Beta build'}</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:radial-gradient(1200px 700px at 70% 20%,#16336b 0%,#0b1630 45%,#060b18 100%);color:#e8eefc;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.card{width:100%;max-width:400px;background:rgba(14,26,54,.82);border:1px solid rgba(120,170,255,.25);border-radius:18px;padding:28px 24px;box-shadow:0 20px 60px rgba(0,0,0,.45)}
.lock{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:#1f6fd6;margin-bottom:14px}
h1{margin:0 0 6px;font-size:22px}p{margin:0 0 20px;color:#9fb3d9;font-size:15px}
a{display:block;text-align:center;padding:12px;border-radius:10px;background:#1f6fd6;color:#fff;font-weight:700;text-decoration:none}a:hover{background:#2b80ee}
a.sec{margin-top:10px;background:transparent;border:1px solid #2c4475;color:#cfe0ff}
</style></head><body><div class="card"><div class="lock"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
<h1>${itd?'Into the Deep':'Beta build'}</h1><p>${itd?'Into the Deep isn&rsquo;t released yet. It&rsquo;s open to beta testers and developers.':'The beta build is for beta testers and developers.'} Sign in on the Account screen, then press <b>${itd?'Open Into the Deep':'Open beta build'}</b>.</p>
<a href="/#account">Go to my account</a><a class="sec" href="/">Back to the game</a></div></body></html>`,{status:403,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}
