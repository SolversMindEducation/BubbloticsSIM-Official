/* VISIBILITY TESTS: fixed scenes that check what can and can't be seen (balls behind the fence, behind the ramp
   boards, inside robots, the menu bubble...). Each scene is built the same way every run (the clock and the random
   numbers are fixed), then checked two ways:
     - probes: points on specific balls that must be visible (their colour shows) or hidden (it doesn't)
     - a picture of the scene compared with the saved one in baselines/ (a few percent of pixels may differ)
   Run from the repo root:
     node tools/vis-tests/run.js            run every scene
     node tools/vis-tests/run.js fence      run the scenes whose name has "fence" in it
     node tools/vis-tests/run.js --update   save new baseline pictures (after checking the change is right)
   Needs Playwright with Chromium (require('playwright')). The results go in tools/vis-tests/out/ (report.html). */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),BASE=path.join(__dirname,'baselines'),OUT=path.join(__dirname,'out');
const args=process.argv.slice(2),UPDATE=args.includes('--update'),ONLY=args.filter(a=>!a.startsWith('--'));
const W=960,H=540,DIFF_TOL=32,MAX_DIFF=.02;/* a pixel differs when a colour channel moves by more than 32; a scene fails past 2% of pixels */

/* ---------- the game, served from disk (no web server needed) ---------- */
const TYPES={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.woff2':'font/woff2','.glb':'model/gltf-binary'};
async function serve(p){await p.route('http://bbsim.test/**',r=>{let u=new URL(r.request().url()).pathname;if(u.endsWith('/'))u+='index.html';const f=path.join(ROOT,decodeURIComponent(u));
 if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});r.fulfill({status:200,contentType:TYPES[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await p.route(/^https?:\/\/(?!bbsim\.test)/,r=>r.abort())}/* nothing from the internet: fonts, accounts and the version check are left out */

/* fixed random numbers and a clock that only moves when the test steps it */
function fixedWorld(model){localStorage.setItem('bb_vis',JSON.stringify({intro:0,cd:0,ql:'1'}));localStorage.setItem('bb_model',String(model));
 let s=12345;Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 let VT=1000,Q=[];performance.now=()=>VT;Date.now=(n=>()=>n+VT)(Date.UTC(2026,11,1));
 window.requestAnimationFrame=cb=>{Q.push(cb);return Q.length};window.cancelAnimationFrame=()=>{};
 window.__step=(n,ms)=>{for(let i=0;i<n;i++){VT+=ms||16;const q=Q;Q=[];q.forEach(cb=>{try{cb(VT)}catch(e){console.error(e)}})}}}

async function boot(b,model){const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await serve(p);await p.addInitScript(fixedWorld,model);await p.goto('http://bbsim.test/index.html');await p.waitForFunction(()=>window.bbMenu&&window.BBSIM,null,{timeout:30000,polling:100});
 const step=async n=>{await p.evaluate(n=>window.__step(n),n||1)};await step(3);return{p,errs,step}}
async function match(ctx){const {p,step}=ctx;await p.evaluate(()=>{bbMenu.st.play='ai';const m=document.getElementById('cfgMode');m.value='solo';m.dispatchEvent(new Event('change'));document.getElementById('bbStart').click()});
 await p.waitForTimeout(300);await step(6);await p.evaluate(()=>{BBSIM.setT(.05);BBSIM.photo.hud(false)});await step(2)}
async function cam(ctx,eye,at){for(let i=0;i<2;i++){await ctx.p.evaluate(c=>BBSIM.photo.cam(c[0],c[1]),[eye,at]);await ctx.step(3)}}

/* ---------- probes: is a ball's colour showing where the ball is? ---------- */
const COL={r:c=>c[0]>120&&c[0]>c[1]*2.2&&c[0]>c[2]*2.2,b:c=>c[2]>110&&c[2]>c[0]*1.8&&c[2]>c[1]*1.3,y:c=>c[0]>150&&c[1]>130&&c[2]<c[1]*.6};
async function probe(ctx,ball,b){/* samples a ring of points inside the ball's outline; returns the share that is ball-coloured */
 const P=await ctx.p.evaluate(b=>{const a=BBSIM.test.proj(b[0],b[1],b[2]),r=Math.max(...[[b[4],0,0],[0,b[4],0],[0,0,b[4]]].map(d=>{const e=BBSIM.test.proj(b[0]+d[0],b[1]+d[1],b[2]+d[2]);return Math.hypot(e[0]-a[0],e[1]-a[1])}));return[a[0],a[1],r,a[2]]},ball);
 if(P[3]<=0)return{share:0,off:true};const pts=[];for(const f of [0,.35,.6])for(let k=0;k<(f?12:1);k++){const t=k/12*Math.PI*2;pts.push([Math.round(P[0]+Math.cos(t)*P[2]*f),Math.round(P[1]+Math.sin(t)*P[2]*f)])}
 const ok=pts.filter(q=>q[0]>=0&&q[1]>=0&&q[0]<W&&q[1]<H);if(!ok.length)return{share:0,off:true};
 const C=await sample(b,'shot',ok),n=C.filter(c=>COL[ball[3]](c)).length;return{share:n/ok.length,at:[Math.round(P[0]),Math.round(P[1])],r:Math.round(P[2])}}

/* ---------- pictures (decoded and compared in a helper page, so only small results come back) ---------- */
let LAB=null;async function lab(b){if(!LAB){LAB=await b.newPage();await LAB.evaluate(()=>{window.IM={}})}return LAB}
async function load(b,key,png){const p=await lab(b);await p.evaluate(async([k,d])=>{const im=await createImageBitmap(await (await fetch(d)).blob()),c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);IM[k]=x.getImageData(0,0,im.width,im.height)},[key,'data:image/png;base64,'+png.toString('base64')])}
async function sample(b,key,pts){const p=await lab(b);return p.evaluate(([k,P])=>{const I=IM[k];return P.map(q=>{const i=(q[1]*I.width+q[0])*4;return[I.data[i],I.data[i+1],I.data[i+2]]})},[key,pts])}
async function diff(b,ka,kb){/* the share of pixels that differ, and a picture of where (red) */
 const p=await lab(b);const r=await p.evaluate(async([ka,kb,T])=>{const A=IM[ka],B=IM[kb];if(A.width!==B.width||A.height!==B.height)return{share:1,png:null};const c=new OffscreenCanvas(A.width,A.height),x=c.getContext('2d'),d=x.createImageData(A.width,A.height),a=A.data,bb=B.data,o=d.data;let n=0;
  for(let i=0;i<a.length;i+=4){const m=Math.max(Math.abs(a[i]-bb[i]),Math.abs(a[i+1]-bb[i+1]),Math.abs(a[i+2]-bb[i+2]));if(m>T){n++;o[i]=255;o[i+1]=0;o[i+2]=0}else{o[i]=o[i+1]=o[i+2]=(a[i]+a[i+1]+a[i+2])/9}o[i+3]=255}
  x.putImageData(d,0,0);const bl=await c.convertToBlob(),u=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return{share:n/(a.length/4),png:btoa(s)}},[ka,kb,DIFF_TOL]);
 return{share:r.share,png:r.png?Buffer.from(r.png,'base64'):null}}

/* ---------- the scenes ---------- */
const near=(B,x,z)=>B.reduce((a,b,i)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(B[a].x-x,B[a].z-z)?i:a,0);
const SCENES=[
 {name:'fence-balls-red',why:'balls against the fence are in front of its bottom rail (v3.14)',model:0,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,.8,-1.2,0));await cam(ctx,[-1.484,.16,.25],[-1.734,.03,0]);
   return ctx.p.evaluate(()=>BBSIM.balls().filter(b=>b.c==='r'&&Math.abs(b.x+1.734)<.01&&Math.abs(b.z)<.2).map(b=>[b.x,b.y,b.z,'r',b.r]))},
  expect:'visible'},
 {name:'fence-balls-blue',why:'the same on the other side of the field',model:0,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,.8,-1.2,0));await cam(ctx,[1.482,.16,-.25],[1.732,.03,0]);
   return ctx.p.evaluate(()=>BBSIM.balls().filter(b=>b.c==='b'&&Math.abs(b.x-1.732)<.01&&Math.abs(b.z)<.2).map(b=>[b.x,b.y,b.z,'b',b.r]))},
  expect:'visible'},
 {name:'ramp-board-hides',why:'the nectar in the hive is hidden behind the solid yellow ramp board when seen from below (v3.16)',model:0,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,.8,-1.2,0));await cam(ctx,[-.3,.55,.35],[0,1.05,.1]);
   return ctx.p.evaluate(()=>BBSIM.balls().filter(b=>b.c==='b'&&b.y>.5&&Math.hypot(b.x,b.z)<.6).map(b=>[b.x,b.y,b.z,'b',b.r]))},
  expect:'hidden'},
 {name:'ramp-board-control',why:'balls held above the ramp board in the same view are seen (checks the probes themselves)',model:0,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,.8,-1.2,0));const L=[[-.1,1.06,.05],[-.02,1.06,.12],[.06,1.06,.19]];
   const put=()=>ctx.p.evaluate(L=>{const B=BBSIM.balls();L.forEach((q,k)=>{const x=B[k];x.x=q[0];x.y=q[1];x.z=q[2];x.vx=x.vy=x.vz=0;x.c='r';x.r=.046})},L);
   for(let i=0;i<2;i++){await put();await ctx.p.evaluate(()=>BBSIM.photo.cam([-.3,.55,.35],[0,1.05,.1]));await ctx.step(3)}await put();await ctx.step(1);
   return ctx.p.evaluate(L=>{const B=BBSIM.balls();return L.map((q,k)=>[B[k].x,B[k].y,B[k].z,'r',B[k].r])},L)},
  expect:'visible'},
 {name:'hive-balls-from-above',why:'nectar sitting in the hives is seen from above: the board it rests on does not hide it (v3.19)',model:0,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,-.9,-1.3,0));await cam(ctx,[.35,2.4,.02],[.33,1.21,-.29]);
   return ctx.p.evaluate(()=>BBSIM.balls().filter(b=>b.c!=='y'&&b.y>1&&b.x>0&&Math.hypot(b.x,b.z)<.7).map(b=>[b.x,b.y,b.z,b.c,b.r]))},
  expect:'visible'},
 {name:'robot-22261-arm-whole',why:"22261's raised blue bar is drawn whole, not cut off at the top of its draw box (v3.20)",model:8,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,0,0,0));await cam(ctx,[-.75,.6,.25],[.2,.25,0])}},
 {name:'held-balls-side-22242',why:"22242's side plates hide the balls inside it",model:5,
  async run(ctx){await ctx.p.evaluate(()=>{BBSIM.photo.place(0,0,0,0);BBSIM.photo.load(0,4,'b')});await cam(ctx,[.05,.28,.85],[0,.15,0])}},
 {name:'held-balls-side-35858',why:"35858's frame hides the balls inside it",model:0,
  async run(ctx){await ctx.p.evaluate(()=>{BBSIM.photo.place(0,0,0,0);BBSIM.photo.load(0,4,'b')});await cam(ctx,[.05,.28,.85],[0,.15,0])}},
 {name:'robot-behind-fence',why:'from outside the field the fence covers the robot and the balls in it (v3.14)',model:0,
  async run(ctx){await ctx.p.evaluate(()=>{BBSIM.photo.place(0,-1.55,0,3.1416);BBSIM.photo.load(0,4,'b')});await cam(ctx,[-2.3,.36,.05],[-1.55,.26,0])}},
 {name:'near-wall-floor',why:'the floor and field stay drawn with the camera right next to them (v3.8)',model:0,
  async run(ctx){await ctx.p.evaluate(()=>BBSIM.photo.place(0,.8,-1.2,0));await cam(ctx,[-1.75,.05,-.9],[-1.2,.02,-.3])}},
 {name:'menu-bubble',why:'the robot bar is one thin row and the bubble sits above it without touching (v3.15)',model:6,menu:true,
  async run(ctx){const {p,step}=ctx;await p.evaluate(()=>{bbMenu.st.play='ai';const m=document.getElementById('cfgMode');m.value='solo';m.dispatchEvent(new Event('change'));bbMenu.show('config')});
   await p.waitForTimeout(300);await step(3);await p.evaluate(()=>{const k=[...document.querySelectorAll('#bbStrip .rpack')];if(k.length)k[0].click()});await p.waitForTimeout(500);await step(4);
   return p.evaluate(()=>{const s=document.getElementById('bbStrip').getBoundingClientRect(),c=document.getElementById('bbstageGL').getBoundingClientRect(),
    fail=[];if(s.height>110)fail.push('robot bar is '+Math.round(s.height)+' px tall (more than 110)');if(c.bottom>s.top+1)fail.push('the bubble area runs '+Math.round(c.bottom-s.top)+' px into the robot bar');return fail})}},
];

/* ---------- run ---------- */
(async()=>{fs.mkdirSync(BASE,{recursive:true});fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const R=[];let bad=0;
 for(const S of SCENES.filter(s=>!ONLY.length||ONLY.some(o=>s.name.includes(o)))){const t0=Date.now(),res={name:S.name,why:S.why,fails:[],notes:[]};
  let ctx;const T=(m)=>{if(process.env.VT_TIME)console.log('   ',m,((Date.now()-t0)/1000).toFixed(1))};try{ctx=await boot(b,S.model);T('boot');if(!S.menu)await match(ctx);T('match');const got=await S.run(ctx);T('run');await ctx.step(2);
   const png=await ctx.p.screenshot();T('shot');fs.writeFileSync(path.join(OUT,S.name+'.png'),png);await load(b,'shot',png);
   if(S.menu){(got||[]).forEach(f=>res.fails.push(f))}
   else if(S.expect){if(!got||!got.length)res.fails.push('no balls found for this scene (the field layout changed?)');
    for(const ball of got||[]){const r=await probe(ctx,ball,b);const what=ball[3]+' ball at '+ball.slice(0,3).map(v=>v.toFixed(2)).join(',');
     if(r.off){res.fails.push(what+' is off screen');continue}res.notes.push(what+': '+Math.round(r.share*100)+'% of its colour shows (screen '+r.at+', r '+r.r+')');
     if(S.expect==='visible'&&r.share<.4)res.fails.push(what+' should be seen, but only '+Math.round(r.share*100)+'% of it shows');
     if(S.expect==='hidden'&&r.share>.15)res.fails.push(what+' should be hidden, but '+Math.round(r.share*100)+'% of it shows')}}
   const bp=path.join(BASE,S.name+'.png');
   if(UPDATE){fs.writeFileSync(bp,png);res.notes.push('baseline saved')}
   else if(!fs.existsSync(bp))res.fails.push('no baseline picture yet: run with --update once the scene looks right');
   else{await load(b,'base',fs.readFileSync(bp));const d=await diff(b,'shot','base');if(d.png)fs.writeFileSync(path.join(OUT,S.name+'.diff.png'),d.png);res.diff=d.share;
    res.notes.push((d.share*100).toFixed(2)+'% of pixels differ from the baseline');if(d.share>MAX_DIFF)res.fails.push('the picture changed: '+(d.share*100).toFixed(1)+'% of pixels differ from the baseline (see '+S.name+'.diff.png)')}
   ctx.errs.forEach(e=>res.fails.push('page error: '+e))}
  catch(e){res.fails.push('crashed: '+e.message.split('\n')[0])}finally{if(ctx)await ctx.p.close()}
  res.ms=Date.now()-t0;R.push(res);if(res.fails.length)bad++;
  console.log((res.fails.length?'FAIL ':'ok   ')+S.name+'  ('+(res.ms/1000).toFixed(1)+' s)');res.fails.forEach(f=>console.log('       - '+f))}
 await b.close();
 const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 fs.writeFileSync(path.join(OUT,'report.html'),'<!doctype html><meta charset="utf-8"><title>Visibility tests</title><style>body{font:14px system-ui;background:#0b1220;color:#e6edf7;margin:24px}h2{margin:28px 0 4px}.ok{color:#5fd38d}.bad{color:#ff6b6b}img{width:480px;margin-right:8px;border:1px solid #2a3a5a}li{margin:2px 0}small{color:#93a7cc}</style><h1>Visibility tests: '+(R.length-bad)+' of '+R.length+' passed</h1>'+
  R.map(r=>'<h2 class="'+(r.fails.length?'bad':'ok')+'">'+(r.fails.length?'FAIL':'ok')+' · '+esc(r.name)+'</h2><small>'+esc(r.why)+'</small><ul>'+r.fails.map(f=>'<li class="bad">'+esc(f)+'</li>').join('')+r.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul><img src="'+r.name+'.png">'+(fs.existsSync(path.join(OUT,r.name+'.diff.png'))?'<img src="'+r.name+'.diff.png">':'')).join(''));
 console.log('\n'+(R.length-bad)+' of '+R.length+' passed. Report: '+path.relative(ROOT,path.join(OUT,'report.html')));process.exit(bad?1:0)})();
