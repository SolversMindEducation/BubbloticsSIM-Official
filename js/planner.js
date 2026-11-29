/* AUTONOMOUS PLANNER (PathPlanner-style): the same top-down field as the Spawnpoint map (blue wall on the left, your half at the top), 100 px per metre.
   Map X = 180 + field z, map Y = 180 - field x. After you add or move points, a quick simulation of the robot driving the plan plays. */
(function(){var O=document.getElementById('bbap');if(!O)return;function $(i){return document.getElementById(i)}var SV=$('apSvg'),NS='http://www.w3.org/2000/svg';
 var ACT=[['none','Drive through'],['intake','Intake on the way'],['shoot','Shoot'],['ramp_down','Ramp / bar down'],['ramp_up','Ramp / bar up'],['lift_up','Lift up (35858)'],['lift_down','Lift down (35858)'],['flower','Flower mode on/off (118)'],['drop','Drop into flower (118)'],['wait','Wait']];
 var DEFT={none:0,intake:.5,shoot:'until empty',ramp_down:.6,ramp_up:.4,lift_up:.4,lift_down:.4,flower:.2,drop:3,wait:1},ATIME={shoot:1.6,intake:.5,ramp_down:.6,ramp_up:.4,lift_up:.4,lift_down:.4,flower:.2,drop:3,wait:1};
 var SHORT={none:'',intake:'IN',shoot:'SHOOT',ramp_down:'RAMP\u2193',ramp_up:'RAMP\u2191',lift_up:'LIFT\u2191',lift_down:'LIFT\u2193',flower:'FLOWER',drop:'DROP',wait:'WAIT'};
 var ACTN={intake:'Intake',shoot:'Shoot',ramp_down:'Ramp down',ramp_up:'Ramp up',lift_up:'Lift up',lift_down:'Lift down',flower:'Flower mode',drop:'Drop in flower',wait:'Wait'};
 var RN=['35858 Bubblebee','35857 Bubbleworks','118 Everybot','36077 Supernova','11329 ICE Robotics','22242 Omega','19705 Plan B'],SPD=[1,.55,.6,1.1,.7,.53,.9];
 var model=0,plan=null,sel=-1,drag=null,BG='';
 function key(m){return 'bb_auto_'+m}
 /* LIBRARY: every auto you make, for any robot, with a name. One per robot is "in use" (copied to bb_auto_<robot>, which matches run). */
 var LIB=[],CUR=null,LF='all';
 function libLoad(){try{LIB=JSON.parse(localStorage.getItem('bb_autolib')||'[]')}catch(x){LIB=[]}if(!Array.isArray(LIB))LIB=[];
  if(!LIB.length){[0,1,2,3].forEach(function(mm){var p=null;try{p=JSON.parse(localStorage.getItem('bb_auto_'+mm)||'null')}catch(x){}if(p&&p.pts&&p.pts.length)LIB.push({id:'a'+Date.now()+mm,name:'My auto',model:mm,use:!!p.enabled,upd:Date.now(),plan:p})});libSave()}}
 function libSave(){try{localStorage.setItem('bb_autolib',JSON.stringify(LIB))}catch(x){}}
 function syncUse(mm){var u=LIB.filter(function(e){return e.model===mm&&e.use})[0];try{if(u){var p=JSON.parse(JSON.stringify(u.plan));p.enabled=true;localStorage.setItem('bb_auto_'+mm,JSON.stringify(p))}else localStorage.setItem('bb_auto_'+mm,JSON.stringify({enabled:false,pts:[]}))}catch(x){}}
 function norm(p){p=p||{enabled:false,pts:[]};if(!p.pts)p.pts=[];p.pts.forEach(function(q){if(!q.acts){q.acts=q.a&&q.a!=='none'?[{a:q.a,t:q.t}]:[]}delete q.t;q.a=q.acts[0]?q.acts[0].a:'none'});return p}
 var RNS=['35858','35857','118','36077','11329','22242','19705'];
 function miniSvg(e){var P=pose(),s='<svg viewBox="-6 -6 372 372" aria-hidden="true">'+bg()+'<rect x="0" y="0" width="360" height="360" fill="rgba(10,14,24,.35)"/>',pts=[[P.x,P.z]].concat((e.plan.pts||[]).map(function(p){return[p.x,p.z]})),d='';pts.forEach(function(p,i){d+=(i?'L':'M')+MX(p[1]).toFixed(1)+' '+MY(p[0]).toFixed(1)});
  if(pts.length>1)s+='<path d="'+d+'" fill="none" stroke="#e8eaee" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';s+='<circle cx="'+MX(pts[0][1])+'" cy="'+MY(pts[0][0])+'" r="7" fill="#5aa9ff"/>';if(pts.length>1){var L=pts[pts.length-1];s+='<circle cx="'+MX(L[1])+'" cy="'+MY(L[0])+'" r="7" fill="#8fd8ff"/>'}return s+'</svg>'}
 function libDraw(){var G=document.getElementById('libGrid'),q=(document.getElementById('libSearch').value||'').toLowerCase(),so=document.getElementById('libSort').value;
  var L=LIB.filter(function(e){return (LF==='all'||String(e.model)===LF)&&(!q||e.name.toLowerCase().indexOf(q)>=0)});
  L.sort(function(a,b){return so==='name'?a.name.localeCompare(b.name):so==='robot'?(a.model-b.model)||a.name.localeCompare(b.name):(b.upd-a.upd)});
  G.innerHTML=L.length?'':'<div class="empty">No autos'+(LF!=='all'?' for '+RNS[+LF]:'')+' yet. Press <b>+ New auto</b> to make one.</div>';
  L.forEach(function(e){var c=document.createElement('div');c.className='card'+(e.use?' use':'');var n=(e.plan.pts||[]).length;
   c.innerHTML='<div class="ch"><b></b><small>'+RNS[e.model]+'</small>'+(e.use?'<span class="tag">IN USE</span>':'')+'</div><div class="cv">'+miniSvg(e)+'</div><div class="cf"><button type="button" data-a="use">'+(e.use?'Stop using':'Use in matches')+'</button><button type="button" data-a="ren">Rename</button><button type="button" data-a="dup">Duplicate</button><button type="button" data-a="del">Delete</button><span class="cm">'+n+' point'+(n===1?'':'s')+'</span></div>';
   c.querySelector('.ch b').textContent=e.name;
   c.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');if(!b){editAuto(e);return}ev.stopPropagation();var a=b.dataset.a;
    if(a==='use'){var on=!e.use;LIB.forEach(function(x){if(x.model===e.model)x.use=false});e.use=on;libSave();syncUse(e.model);window.bbApplyAuto(e.model)}
    else if(a==='ren'){var nm=prompt('Name this auto',e.name);if(nm&&nm.trim()){e.name=nm.trim().slice(0,40);e.upd=Date.now();libSave()}}
    else if(a==='dup'){LIB.push({id:'a'+Date.now(),name:e.name+' copy',model:e.model,use:false,upd:Date.now(),plan:JSON.parse(JSON.stringify(e.plan))});libSave()}
    else if(a==='del'){if(confirm('Delete "'+e.name+'"?')){LIB=LIB.filter(function(x){return x!==e});libSave();syncUse(e.model)}}
    libDraw()});G.appendChild(c)})}
 function openLib(){libLoad();var LB=document.getElementById('bblib');LB.hidden=false;var rs=document.getElementById('bbRobot');LF=rs?String(+rs.value||0):'all';[].slice.call(document.querySelectorAll('#libFilter button')).forEach(function(b){b.classList.toggle('on',b.dataset.f===LF)});libDraw()}
 function editAuto(e){CUR=e;document.getElementById('bblib').hidden=true;model=e.model;plan=norm(e.plan);e.plan=plan;sel=-1;$('apName').value=e.name;$('apRobot').textContent=RNS[e.model]+' \u00b7 '+['Bubblebee','Bubbleworks','Everybot','Supernova'][e.model];$('apOn').checked=!!e.use;O.hidden=false;SIM.t=0;SIM.TL=null;draw();list();upd();if(plan.pts.length)play(true)}

 function load(m){var p=null;try{p=JSON.parse(localStorage.getItem(key(m))||'null')}catch(x){}if(!p||!p.pts)p={enabled:false,pts:[]};p.pts.forEach(function(q){if(!q.acts){q.acts=q.a&&q.a!=='none'?[{a:q.a,t:q.t}]:[]}delete q.t;q.a=q.acts[0]?q.acts[0].a:'none'});return p}
 function acts(p){return p&&p.acts||[]}function hasA(p,a){return acts(p).some(function(o){return o.a===a})}
 function save(){plan.pts.forEach(function(q){q.a=q.acts&&q.acts[0]?q.acts[0].a:'none'});if(CUR){CUR.plan=plan;CUR.upd=Date.now();libSave();if(CUR.use)syncUse(CUR.model)}else{try{localStorage.setItem(key(model),JSON.stringify(plan))}catch(x){}}upd()}
 function pose(){return window.bbStartPose?bbStartPose():{x:.6,z:-1.587,psi:-Math.PI/2}}
 function MX(z){return 180+z*100}function MY(x){return 180-x*100}function zOf(X){return (X-180)/100}function xOf(Y){return (180-Y)/100}
 function clampPt(x,z){x=Math.max(-1.55,Math.min(1.55,x));z=Math.max(-1.55,Math.min(1.55,z));if(Math.abs(x)<.92&&Math.abs(z)<.82){var ex=.92-Math.abs(x),ez=.82-Math.abs(z);if(ex<ez)x=(x<0?-1:1)*.92;else z=(z<0?-1:1)*.82}return[Math.round(x*100)/100,Math.round(z*100)/100]}
 function el(t,a,txt){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e}
 function bg(){if(BG)return BG;var F=document.getElementById('bbfield');if(!F)return '';BG=[].slice.call(F.children).filter(function(n){return n.id!=='bbbot'&&!(n.classList&&n.classList.contains('bbtrack'))}).map(function(n){return n.outerHTML}).join('');return BG}
 /* the robot: the same square as on the Spawnpoint map, with a dot on the side its intake faces (light blue) */
 var RC='#8fd8ff';
 function robot(X,Y,psi,ghost,opt){opt=opt||{};var g=el('g',{transform:'translate('+X+' '+Y+') rotate('+(-psi*180/Math.PI)+')','pointer-events':opt.handle!=null?'auto':'none',opacity:ghost?.5:1});
  g.appendChild(el('rect',{x:-21,y:-21,width:42,height:42,rx:3,fill:opt.fill||'rgba(143,216,255,.12)',stroke:opt.col||RC,'stroke-width':opt.sw||2.4,'stroke-dasharray':opt.dash||'','pointer-events':'none'}));
  var d=el('circle',{cx:0,cy:-21,r:opt.handle!=null?5.5:4.2,fill:opt.col||RC,stroke:'#0a1222','stroke-width':1.2});if(opt.handle!=null){d.setAttribute('class','hd');d.setAttribute('data-h',opt.handle);d.style.cursor='grab'}g.appendChild(d);return g}
 /* the timeline the simulation follows: drive each leg (turning to face it), then do the point's action */
 function timeline(){var P=pose(),pts=[[P.x,P.z]].concat(plan.pts.map(function(p){return[p.x,p.z]})),T=[],t=0,v=2.72*SPD[model]*.62,psi=P.psi;
  for(var k=1;k<pts.length;k++){var a=pts[k-1],b=pts[k],d=Math.hypot(b[0]-a[0],b[1]-a[1]),stopA=k===1||acts(plan.pts[k-2]).length>0,stopB=k===pts.length-1||acts(plan.pts[k-1]).length>0,dt=d/(v*(plan.pts[k-1].spd>0?plan.pts[k-1].spd:1))*(1+(stopA?.18:0)+(stopB?.18:0)),hp=headAt(k-1);
   T.push({k:'move',t0:t,t1:t+dt,a:a,b:b,p0:psi,p1:hp,i:k-1,sa:stopA,sb:stopB});t+=dt;psi=hp;acts(plan.pts[k-1]).forEach(function(o,j){var at=(o.t!=null&&o.t!=='')?+o.t:(ATIME[o.a]||0);if(at>0){T.push({k:'act',t0:t,t1:t+at,at:b,psi:psi,a:o.a,i:k-1,j:j,n:acts(plan.pts[k-1]).length});t+=at}})}
  return{T:T,dur:t,P:P}}
 /* the heading the robot should have at point i: the one set by dragging its dot, or else the direction it drives into that point (forward = (cos psi, -sin psi) in field x,z) */
 function headAt(i){var p=plan.pts[i];if(p.h!=null)return p.h;var P=pose(),a=i?[plan.pts[i-1].x,plan.pts[i-1].z]:[P.x,P.z];if(Math.hypot(p.x-a[0],p.z-a[1])<.05)return i?headAt(i-1):P.psi;return Math.atan2(-(p.z-a[1]),p.x-a[0])}
 /* FILLETS: at a point the robot drives straight through, the corner is rounded off (a small curve up to 20 cm each side), so the path and the robot flow smoothly */
 function allPts(){var P=pose();return[[P.x,P.z]].concat(plan.pts.map(function(p){return[p.x,p.z]}))}
 function fil(Q,i){if(i<=0||i>=Q.length-1||acts(plan.pts[i-1]).length)return null;var A=Q[i-1],P=Q[i],B=Q[i+1],l1=Math.hypot(P[0]-A[0],P[1]-A[1]),l2=Math.hypot(B[0]-P[0],B[1]-P[1]);if(l1<.02||l2<.02)return null;var r=Math.min(.2,l1/2,l2/2);return{p0:[P[0]+(A[0]-P[0])/l1*r,P[1]+(A[1]-P[1])/l1*r],c:P,p1:[P[0]+(B[0]-P[0])/l2*r,P[1]+(B[1]-P[1])/l2*r]}}
 function bz(f,t){var u=1-t;return[u*u*f.p0[0]+2*u*t*f.c[0]+t*t*f.p1[0],u*u*f.p0[1]+2*u*t*f.c[1]+t*t*f.p1[1]]}
 /* the points along leg k (from point k-1 to point k), including half of each rounded corner at its ends */
 function legPts(Q,k){var S=[],fa=fil(Q,k-1),fb=fil(Q,k),i;if(fa)for(i=0;i<=5;i++)S.push(bz(fa,.5+i*.1));else S.push(Q[k-1]);if(fb)for(i=0;i<=5;i++)S.push(bz(fb,i*.1));else S.push(Q[k]);return S}
 function alongPts(S,f){var L=[0],i;for(i=1;i<S.length;i++)L.push(L[i-1]+Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]));var tot=L[L.length-1]||1,want=f*tot;for(i=1;i<S.length;i++)if(L[i]>=want){var g=(want-L[i-1])/((L[i]-L[i-1])||1);return[S[i-1][0]+(S[i][0]-S[i-1][0])*g,S[i-1][1]+(S[i][1]-S[i-1][1])*g]}return S[S.length-1]}
 function wa(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a}
 function stateAt(TL,t){var P=TL.P;if(!TL.T.length)return{x:P.x,z:P.z,psi:P.psi,lab:''};for(var i=0;i<TL.T.length;i++){var s=TL.T[i];if(t<=s.t1){if(s.k==='act')return{x:s.at[0],z:s.at[1],psi:s.psi,lab:(s.n>1?(s.j+1)+'/'+s.n+' ':'')+(SHORT[s.a]||s.a)+' '+(s.t1-t).toFixed(1)+'s',i:s.i};var f=(t-s.t0)/(s.t1-s.t0),mf=s.sa&&s.sb?f*f*(3-2*f):s.sa?f*f*(2-f)*1/1:s.sb?1-(1-f)*(1-f)*(1+f)/1:f;mf=Math.max(0,Math.min(1,mf));var tf=f;/* smooth: ease in only after a stop, ease out only into a stop, straight through otherwise */var QQ=allPts(),pp=alongPts(legPts(QQ,s.i+1),mf);return{x:pp[0],z:pp[1],psi:s.p0+wa(s.p1-s.p0)*tf,lab:hasA(plan.pts[s.i],'intake')?'IN':'',i:s.i}}}var L=TL.T[TL.T.length-1];return{x:(L.b||L.at)[0],z:(L.b||L.at)[1],psi:L.p1!=null?L.p1:L.psi,lab:''}}
 var SIM={t:0,play:false,raf:0,last:0,TL:null};
 function chip(p){var A=acts(p);if(!A.length)return '';return A.map(function(o){return SHORT[o.a]||o.a}).join(' \u203a ')}
 function draw(){SIM.TL=timeline();if(SIM.t>SIM.TL.dur)SIM.t=SIM.TL.dur;SV.innerHTML=bg();var g=SV,P=pose();g.appendChild(el('rect',{x:0,y:0,width:360,height:360,fill:'rgba(10,14,24,.35)','pointer-events':'none'}));/* dim the field a little so the plan stands out */
  if(sel>=0&&plan.pts[sel]&&hasA(plan.pts[sel],'shoot')){var R=1.9;try{R=BBSIM.getRange()[model]}catch(x){}var cp=el('clipPath',{id:'apClip'});cp.appendChild(el('rect',{x:0,y:0,width:360,height:360}));g.appendChild(cp);g.appendChild(el('circle',{cx:MX(-.37),cy:MY(.324),r:R*100,fill:'none',stroke:'rgba(111,211,255,.35)','stroke-width':1,'stroke-dasharray':'4 4','clip-path':'url(#apClip)'}))}
  var pts=[[P.x,P.z]].concat(plan.pts.map(function(p){return[p.x,p.z]}));
  for(var k=1;k<pts.length;k++){var ins=hasA(plan.pts[k-1],'intake'),S=legPts(pts,k),dd='';S.forEach(function(q,i){dd+=(i?'L':'M')+MX(q[1]).toFixed(1)+' '+MY(q[0]).toFixed(1)});g.appendChild(el('path',{d:dd,fill:'none',stroke:ins?'#5aa9ff':'rgba(232,234,238,.85)','stroke-width':ins?2.4:1.6,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':plan.pts[k-1].spd>0&&plan.pts[k-1].spd<1?'6 4':''}));var spk=plan.pts[k-1].spd;if(spk>0&&spk<1){var mq=alongPts(S,.5),lb=Math.round(spk*100)+'%';g.appendChild(el('rect',{x:MX(mq[1])-14,y:MY(mq[0])-7,width:28,height:13,rx:6.5,fill:'#1e2128',stroke:'#5aa9ff','stroke-width':1}));g.appendChild(el('text',{x:MX(mq[1]),y:MY(mq[0])+3,'text-anchor':'middle','font-size':8,'font-weight':800,fill:'#cfe7ff'},lb))}}
  g.appendChild(robot(MX(P.z),MY(P.x),P.psi,true));
  if(sel>=0&&plan.pts[sel]){var sp=plan.pts[sel];g.appendChild(robot(MX(sp.z),MY(sp.x),headAt(sel),false,{handle:sel,fill:'rgba(143,216,255,.08)',col:'#c9ecff',sw:1.8,dash:sp.h==null?'4 3':''}))}
  plan.pts.forEach(function(p,i){var X=MX(p.z),Y=MY(p.x),wg=el('g',{class:'wp','data-i':i,transform:'translate('+X+' '+Y+')'});
   if(p.h!=null&&i!==sel){var h=p.h;wg.appendChild(el('line',{x1:0,y1:0,x2:-Math.sin(h)*14,y2:-Math.cos(h)*14,stroke:'#8fd8ff','stroke-width':2,'stroke-linecap':'round'}))}
   wg.appendChild(el('circle',{r:7,fill:i===sel?'#8fd8ff':'#2a2c33',stroke:i===sel?'#fff':'rgba(232,234,238,.85)','stroke-width':1.6}));wg.appendChild(el('text',{y:3,'text-anchor':'middle','font-size':8,'font-weight':800,fill:i===sel?'#0a1222':'#fff'},String(i+1)));
   var c=chip(p);if(c){var tw=c.length*4.7+8;wg.appendChild(el('rect',{x:-tw/2,y:9,width:tw,height:12,rx:6,fill:i===sel?'#2f7fd0':'rgba(30,33,40,.9)',stroke:hasA(p,'shoot')?'#8fd8ff':'rgba(232,234,238,.25)','stroke-width':1}));wg.appendChild(el('text',{x:0,y:17.5,'text-anchor':'middle','font-size':7.2,'font-weight':800,fill:'#e8eaee'},c))}
   g.appendChild(wg)});
  var simG=el('g',{id:'apSimG'});g.appendChild(simG);simDraw()}
 function simDraw(){var g=document.getElementById('apSimG');if(!g)return;g.innerHTML='';if(!SIM.TL)SIM.TL=timeline();var s=stateAt(SIM.TL,SIM.t),show=SIM.play||(SIM.t>0&&SIM.t<SIM.TL.dur-.01);if(show)g.appendChild(robot(MX(s.z),MY(s.x),s.psi,false,{fill:'rgba(143,216,255,.25)'}));if(show&&s.lab){var tw=s.lab.length*5.8+10;g.appendChild(el('rect',{x:MX(s.z)-tw/2,y:MY(s.x)-40,width:tw,height:15,rx:4,fill:'#2f7fd0'}));g.appendChild(el('text',{x:MX(s.z),y:MY(s.x)-29,'text-anchor':'middle','font-size':9,'font-weight':800,fill:'#fff'},s.lab))}
  $('apTime').textContent=SIM.t.toFixed(1)+' / '+SIM.TL.dur.toFixed(1)+' s';$('apScrub').value=SIM.TL.dur?Math.round(SIM.t/SIM.TL.dur*1000):0;$('apPlay').innerHTML=SIM.play?'&#10074;&#10074;':'&#9654;'}
 function tick(ts){if(!SIM.play)return;var dt=SIM.last?(ts-SIM.last)/1000:0;SIM.last=ts;SIM.t+=dt*2;/* plays at 2x */if(SIM.t>=SIM.TL.dur){SIM.t=SIM.TL.dur;SIM.play=false}simDraw();if(SIM.play)SIM.raf=requestAnimationFrame(tick)}
 function play(from0){SIM.TL=timeline();if(from0||SIM.t>=SIM.TL.dur)SIM.t=0;SIM.play=true;SIM.last=0;cancelAnimationFrame(SIM.raf);SIM.raf=requestAnimationFrame(tick);simDraw()}
 function stop(){SIM.play=false;cancelAnimationFrame(SIM.raf);simDraw()}
 $('apPlay').addEventListener('click',function(){if(SIM.play)stop();else play(false)});$('apRestart').addEventListener('click',function(){play(true)});
 $('apScrub').addEventListener('input',function(){stop();SIM.TL=timeline();SIM.t=$('apScrub').value/1000*SIM.TL.dur;simDraw()});
 function list(){var L=$('apList');L.innerHTML='';$('apN').textContent=plan.pts.length;if(!plan.pts.length){L.innerHTML='<li style="display:block;color:#9aa0ad">No points yet. Click the field to add the first one.</li>';return}
  plan.pts.forEach(function(p,i){var li=document.createElement('li');li.className='wpr'+(i===sel?' sel':'');var A=acts(p);
   li.innerHTML='<div class="wh"><b>'+(i+1)+'</b><span class="sum">'+(A.length?A.map(function(o){return (ACTN[o.a]||o.a)}).join(' \u2192 '):'<i>just drive here</i>')+'</span><span class="ac"><button type="button" data-u title="Earlier">\u2191</button><button type="button" data-d title="Later">\u2193</button><button type="button" data-x title="Delete point">\u2715</button></span></div>';
   if(i===sel){var box=document.createElement('div');box.className='steps';
    A.forEach(function(o,j){var r=document.createElement('div');r.className='st';r.innerHTML='<span class="sn">'+(j+1)+'</span><select></select><input type="number" min="0" max="15" step="0.1" title="Seconds (empty = normal time)"><small class="sec">s</small><button type="button" data-su title="Earlier">\u2191</button><button type="button" data-sd title="Later">\u2193</button><button type="button" data-sx title="Remove">\u2715</button>';
     var s=r.querySelector('select');ACT.forEach(function(a){if(a[0]==='none')return;var op=document.createElement('option');op.value=a[0];op.textContent=a[1];s.appendChild(op)});s.value=o.a;s.addEventListener('change',function(){o.a=s.value;save();draw();list();play(true)});
     var n=r.querySelector('input');n.value=(o.t!=null&&o.t!=='')?o.t:'';n.placeholder=o.a==='shoot'?'auto':String(DEFT[o.a]);n.addEventListener('change',function(){if(n.value==='')delete o.t;else o.t=Math.max(0,Math.min(15,Math.round(+n.value*10)/10));save();draw();play(true)});
     r.querySelector('[data-su]').addEventListener('click',function(){if(j>0){A.splice(j-1,0,A.splice(j,1)[0]);save();draw();list();play(true)}});
     r.querySelector('[data-sd]').addEventListener('click',function(){if(j<A.length-1){A.splice(j+1,0,A.splice(j,1)[0]);save();draw();list();play(true)}});
     r.querySelector('[data-sx]').addEventListener('click',function(){A.splice(j,1);save();draw();list();play(true)});box.appendChild(r)});
    var spr=document.createElement('div');spr.className='spr';var sv=Math.round((p.spd>0?p.spd:1)*100);spr.innerHTML='<span>Speed driving here</span><input type="range" min="20" max="100" step="5" value="'+sv+'" aria-label="Speed driving to this point"><b>'+sv+'%</b>';var sr=spr.querySelector('input'),sb2=spr.querySelector('b');sr.addEventListener('input',function(){sb2.textContent=sr.value+'%'});sr.addEventListener('change',function(){var v2=+sr.value/100;if(v2>=1)delete p.spd;else p.spd=v2;save();draw();play(true)});box.appendChild(spr);
    var add=document.createElement('div');add.className='addr';add.innerHTML='<select><option value="">+ Add action\u2026</option></select>'+(p.h!=null?'<button type="button" data-hr title="Face the way it drives">Reset facing</button>':'')+'<small class="sec">'+(p.h!=null?'facing '+Math.round(((-p.h*180/Math.PI)%360+360)%360)+'\u00b0':'faces the way it drives (drag the dot on the field to turn)')+'</small>';
    var as=add.querySelector('select');ACT.forEach(function(a){if(a[0]==='none')return;var op=document.createElement('option');op.value=a[0];op.textContent=a[1];as.appendChild(op)});as.addEventListener('change',function(){if(!as.value)return;p.acts=A;A.push({a:as.value});save();draw();list();play(true)});
    var hr=add.querySelector('[data-hr]');if(hr)hr.addEventListener('click',function(){delete p.h;save();draw();list();play(true)});
    box.appendChild(add);li.appendChild(box)}
   li.querySelector('[data-u]').addEventListener('click',function(){if(i>0){plan.pts.splice(i-1,0,plan.pts.splice(i,1)[0]);sel=i-1;save();draw();list();play(true)}});
   li.querySelector('[data-d]').addEventListener('click',function(){if(i<plan.pts.length-1){plan.pts.splice(i+1,0,plan.pts.splice(i,1)[0]);sel=i+1;save();draw();list();play(true)}});
   li.querySelector('[data-x]').addEventListener('click',function(){plan.pts.splice(i,1);sel=-1;save();draw();list();play(true)});
   li.querySelector('.wh').addEventListener('click',function(e){if(e.target.closest('button'))return;sel=sel===i?-1:i;draw();list()});L.appendChild(li)})}
 function upd(){var TL=timeline(),t=TL.dur,e=$('apEst');e.textContent='\u2248'+t.toFixed(1)+' s'+(t>30?' \u2014 too long for AUTO':'');e.className='chip'+(t>30?' bad':'');
  var P=pose();$('apStartN').textContent=Math.round(P.psi*-180/Math.PI+360)%360+'\u00b0';$('apStartTxt').textContent='Starts where you put it in Match Settings \u2192 Spawnpoint ('+(document.getElementById('bbStartName')?document.getElementById('bbStartName').textContent:'')+'). Change it there.';
  var sub=document.getElementById('bbAutoSub');if(sub)sub.textContent=plan.enabled&&plan.pts.length?'On: '+plan.pts.length+' point'+(plan.pts.length>1?'s':'')+', about '+t.toFixed(0)+' s.':'Draw a path for the first 30 seconds.'}
 function ptFrom(e){var p=SV.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(SV.getScreenCTM().inverse())}
 SV.addEventListener('pointerdown',function(e){var q=ptFrom(e),t=e.target.closest('.wp');try{SV.setPointerCapture(e.pointerId)}catch(x){}stop();
  var hd=e.target.closest('.hd');if(hd){sel=+hd.dataset.h;drag={h:sel};draw();list();return}
  if(t&&t.dataset.i!=null){sel=+t.dataset.i;drag={i:sel};draw();list();return}
  var c=clampPt(xOf(q.y),zOf(q.x));plan.pts.push({x:c[0],z:c[1],a:'none',acts:[]});sel=plan.pts.length-1;drag={i:sel};if(!plan.enabled&&plan.pts.length===1){plan.enabled=true;$('apOn').checked=true}save();draw();list()});
 SV.addEventListener('pointermove',function(e){if(!drag)return;var q=ptFrom(e);if(drag.h!=null){var ph=plan.pts[drag.h],dX=q.x-MX(ph.z),dY=q.y-MY(ph.x);if(Math.hypot(dX,dY)>4){var h=Math.atan2(-dX,-dY);if(!e.shiftKey)h=Math.round(h/(Math.PI/36))*(Math.PI/36);/* 5° steps; hold Shift for free */ph.h=Math.round(h*1000)/1000}SIM.TL=null;draw();return}var c=clampPt(xOf(q.y),zOf(q.x)),p=plan.pts[drag.i];p.x=c[0];p.z=c[1];SIM.TL=null;draw()});
 ['pointerup','pointercancel'].forEach(function(n){SV.addEventListener(n,function(){if(drag){save();list();play(true)}drag=null})});
 $('apOn').addEventListener('change',function(){if(!CUR){plan.enabled=$('apOn').checked;save();return}var on=$('apOn').checked;LIB.forEach(function(x){if(x.model===CUR.model)x.use=false});CUR.use=on;plan.enabled=on;libSave();syncUse(CUR.model)});
 $('apName').addEventListener('input',function(){if(CUR){CUR.name=$('apName').value.trim()||'Untitled auto';CUR.upd=Date.now();libSave()}});
 $('apUndo').addEventListener('click',function(){plan.pts.pop();sel=-1;save();draw();list();play(true)});
 $('apClear').addEventListener('click',function(){plan.pts=[];sel=-1;SIM.t=0;SIM.TL=null;stop();save();draw();list()});
 function close(){stop();O.hidden=true;window.bbApplyAuto(model);openLib()}
 function closeLib(){document.getElementById('bblib').hidden=true;[0,1,2,3].forEach(function(mm){window.bbApplyAuto&&window.bbApplyAuto(mm)});var rs=document.getElementById('bbRobot');window.bbApplyAuto(rs?(+rs.value||0):0);var b=document.getElementById('bbAutoBtn');if(b)try{b.focus()}catch(x){}}
 $('apDone').addEventListener('click',close);$('apBack').addEventListener('click',close);
 addEventListener('keydown',function(e){if(O.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}if(e.key===' '&&!/^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName)){e.preventDefault();if(SIM.play)stop();else play(false)}if((e.key==='Delete'||e.key==='Backspace')&&sel>=0&&!/^(INPUT|SELECT)$/.test(e.target.tagName)){plan.pts.splice(sel,1);sel=-1;save();draw();list();e.preventDefault()}if(!/^(INPUT|SELECT)$/.test(e.target.tagName))e.stopImmediatePropagation()},true);
 window.bbApplyAuto=function(m){var p=load(m);if(window.BBSIM&&BBSIM.setAuto)BBSIM.setAuto(p.enabled&&p.pts.length?p:null)};
 function openP(){var sel0=document.getElementById('bbRobot');model=sel0?(+sel0.value||0):0;plan=load(model);sel=-1;$('apRobot').textContent=RN[model]+' \u00b7 each robot has its own plan';$('apOn').checked=!!plan.enabled;O.hidden=false;SIM.t=0;SIM.TL=null;draw();list();upd();if(plan.pts.length)play(true)}
 var bt=document.getElementById('bbAutoBtn');if(bt)bt.addEventListener('click',openLib);
 document.getElementById('libBack').addEventListener('click',closeLib);
 document.getElementById('libNew').addEventListener('click',function(){var mm=LF==='all'?(function(){var rs=document.getElementById('bbRobot');return rs?(+rs.value||0):0})():+LF,n=LIB.filter(function(x){return x.model===mm}).length+1,e={id:'a'+Date.now(),name:'Auto '+n,model:mm,use:!LIB.some(function(x){return x.model===mm&&x.use}),upd:Date.now(),plan:{enabled:true,pts:[]}};LIB.push(e);libSave();if(e.use)syncUse(mm);editAuto(e)});
 [].slice.call(document.querySelectorAll('#libFilter button')).forEach(function(b){b.addEventListener('click',function(){LF=b.dataset.f;[].slice.call(document.querySelectorAll('#libFilter button')).forEach(function(x){x.classList.toggle('on',x===b)});libDraw()})});
 document.getElementById('libSearch').addEventListener('input',libDraw);document.getElementById('libSort').addEventListener('change',libDraw);
 addEventListener('keydown',function(e){var LB=document.getElementById('bblib');if(LB.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeLib()}else if(!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))e.stopImmediatePropagation()},true);
 var rs=document.getElementById('bbRobot');if(rs)rs.addEventListener('change',function(){model=+rs.value||0;plan=load(model);upd()});
 model=rs?(+rs.value||0):0;plan=load(model);upd();
})();
