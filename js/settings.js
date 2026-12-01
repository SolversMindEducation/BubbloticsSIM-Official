/* SETTINGS: tabs and the visual options (saved in bb_vis) */
(function(){var S=document.querySelector('[data-s="settings"]');if(!S)return;function $(i){return document.getElementById(i)}
 [].slice.call(S.querySelectorAll('.stabs button')).forEach(function(b){b.addEventListener('click',function(){[].slice.call(S.querySelectorAll('.stabs button')).forEach(function(x){x.classList.toggle('on',x===b)});[].slice.call(S.querySelectorAll('.stp')).forEach(function(p){p.classList.toggle('on',p.dataset.p===b.dataset.st)})})});
 var V={full:0,res:'0',fps:0,ql:'a',cam:'0',nobg:0,nosb:0,noclock:0,look:'0',ain:0,ash:0,afl:0,shade:0,slt:1,f3d:0,cd:1,intro:1};try{var sv=JSON.parse(localStorage.getItem('bb_vis')||'null');if(sv)for(var k in sv)V[k]=sv[k]}catch(x){}
 try{V.cam=localStorage.getItem('bb_cam')||V.cam;var lk=$('bbLook');if(lk)V.look=lk.value}catch(x){}
 var FPS=[0,30,60,90,120,144,240],FPSN=['Monitor','30','60','90','120','144','240'];
 function apply(save){window.BB_AS={ain:!!+V.ain,ash:!!+V.ash,afl:!!+V.afl};window.BB_NOCD=!+V.cd;window.BB_NOINTRO=!+V.intro;window.BB_SHADE=!!+V.shade;window.BB_SLT=!!+V.slt;window.BB_FIELD3D=!!+V.f3d;document.body.classList.toggle('bb-shade',window.BB_SHADE);window.BB_RES=+V.res||0;window.BB_FPS=V.fps||0;window.BB_QL=V.ql==='a'?null:+V.ql;window.BB_NOBG=!!+V.nobg;document.body.classList.toggle('bb-nosb',!!+V.nosb);document.body.classList.toggle('bb-noclock',!!+V.noclock);
  try{localStorage.setItem('bb_cam',V.cam);var cs=$('bbCamSel');if(cs)cs.value=V.cam}catch(x){}var lk=$('bbLook');if(lk&&lk.value!==V.look){lk.value=V.look;lk.dispatchEvent(new Event('change'))}
  if(save){try{localStorage.setItem('bb_vis',JSON.stringify(V))}catch(x){}window.dispatchEvent(new Event('resize'))}draw()}
 function draw(){[].slice.call(S.querySelectorAll('[data-seg]')).forEach(function(g){[].slice.call(g.children).forEach(function(b){b.classList.toggle('on',String(V[g.dataset.seg])===b.dataset.v)})});
  [].slice.call(S.querySelectorAll('[data-tog]')).forEach(function(g){var on=g.dataset.tog==='full'?!!document.fullscreenElement:!!+V[g.dataset.tog];[].slice.call(g.children).forEach(function(b){b.classList.toggle('on',(b.dataset.v==='1')===on)})});
  var st=S.querySelector('[data-step="fps"] b');if(st)st.textContent=FPSN[Math.max(0,FPS.indexOf(V.fps))]}
 S.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var g=b.parentNode;
  if(g.dataset.seg){V[g.dataset.seg]=b.dataset.v;apply(true)}
  else if(g.dataset.tog){if(g.dataset.tog==='full'){if(b.dataset.v==='1'&&!document.fullscreenElement)document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(function(){});else if(b.dataset.v==='0'&&document.fullscreenElement)document.exitFullscreen();setTimeout(draw,300)}else{V[g.dataset.tog]=+b.dataset.v;apply(true)}}
  else if(g.dataset.step){var i=Math.max(0,FPS.indexOf(V.fps))+(+b.dataset.d);i=(i+FPS.length)%FPS.length;V.fps=FPS[i];apply(true)}});
 document.addEventListener('fullscreenchange',draw);apply(false);
})();
