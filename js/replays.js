/* REPLAYS: every finished match is saved in this browser (IndexedDB, newest 40 kept). The Replays screen lists them;
   Watch plays one back in the game (free camera, pause, speed, scrub), Video records the replay to a video file,
   File downloads it as a .bbreplay you can send to someone, and "Open a replay file" loads one. */
(function(){
 var M=document.getElementById('bbmenu');if(!M||!window.BBSIM||!BBSIM.replay)return;function $(i){return document.getElementById(i)}
 var KEEP=40,NAMES=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'],RN={35858:'Bubblebee',35857:'Bubbleworks',118:'Everybot',36077:'Supernova',11329:'ICE',22242:'Murphy’s Law',19705:'Vespa',28333:'Alpha Lab',22261:'Hornet Blue',12808:'RevAmped',39607:'owobotics',19450:'Splitbot'};
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 /* ---------- storage ---------- */
 var dbp=null;function db(){if(dbp)return dbp;dbp=new Promise(function(ok,no){try{var r=indexedDB.open('bb-replays',1);r.onupgradeneeded=function(){var d=r.result;if(!d.objectStoreNames.contains('rp')){var s=d.createObjectStore('rp',{keyPath:'id'});s.createIndex('at','at')}};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}catch(e){no(e)}});return dbp}
 function tx(mode,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction('rp',mode),s=t.objectStore('rp'),out;var r=fn(s);if(r)r.onsuccess=function(){out=r.result};t.oncomplete=function(){ok(out)};t.onerror=function(){no(t.error)}})})}
 function all(){return tx('readonly',function(s){return s.getAll()}).then(function(L){return(L||[]).sort(function(a,b){return b.at-a.at})})}
 function get(id){return tx('readonly',function(s){return s.get(id)})}
 function put(r){return tx('readwrite',function(s){return s.put(r)}).then(trim)}
 function del(id){return tx('readwrite',function(s){return s.delete(id)})}
 function trim(){return all().then(function(L){var old=L.slice(KEEP);if(old.length)return tx('readwrite',function(s){old.forEach(function(r){s.delete(r.id)})})})}
 /* ---------- summary of a replay (shown in the list, stored next to the frames) ---------- */
 function summary(F,extra){var last=F[F.length-1].s,k=null;for(var i=F.length-1;i>=0;i--)if(F[i].s.nums){k=F[i].s;break}var nums=(k&&k.nums)||['','','',''],R=F[0].s.R,bots={b:[],r:[]};
  R.forEach(function(q){(bots[q[12]==='r'?'r':'b']).push(NAMES[q[11]||0])});var sb=last.sb||{};
  return Object.assign({blue:Math.round(extra&&extra.blue!=null?extra.blue:sb.blue||0),red:Math.round(extra&&extra.red!=null?extra.red:sb.red||0),bt:nums.slice(0,2).filter(Boolean),rt:nums.slice(2,4).filter(Boolean),bots:bots,dur:+(F[F.length-1].t-F[0].t).toFixed(1)},extra||{})}
 function kindNow(host){var ev=$('bbev'),sn=$('bbsn');if(window.BBNET_ON||host)return'multiplayer';if(sn&&!sn.hidden)return'season';if(ev&&!ev.hidden)return'event';return'singleplayer'}
 addEventListener('bb-replay',function(e){var d=e.detail||{};if(!d.frames||!d.frames.length)return;var mode=($('cfgMode')||{}).value||'solo',evn=null,ev=$('bbev');if(ev&&!ev.hidden)evn=(($('evTitle')||{}).textContent||'').slice(0,60);
  var r={id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),v:1,frames:d.frames};r.sum=summary(d.frames,{kind:kindNow(d.host),mode:mode,event:evn,blue:d.blue,red:d.red});
  put(r).then(function(){if(st.screen==='replays')draw()}).catch(function(){})});
 window.bbPlayerName=function(){try{var a=document.querySelector('#bbAcct.in b');if(a&&a.textContent)return a.textContent.slice(0,16).toUpperCase()}catch(x){}return'PLAYER'};
 /* ---------- the Replays screen ---------- */
 var st=window.bbMenu?bbMenu.st:{},box=$('rpBody'),MSG='';
 function when(t){try{return new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}catch(x){return''}}
 function mmss(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
 var KL={singleplayer:'Singleplayer',multiplayer:'Multiplayer',event:'Event',season:'Season'};
 function row(r){var S=r.sum||{},won=S.blue>S.red?'b':S.red>S.blue?'r':'';
  var tm=function(L,bots){return (L&&L.length?L:bots||[]).map(function(n){return '<span title="'+esc(RN[n]||'')+'">'+esc(n)+'</span>'}).join('')};
  return '<div class="rprow"><div class="rpinfo"><div class="rpmeta"><span class="rpkind '+esc(S.kind||'')+'">'+esc(KL[S.kind]||'Match')+'</span>'+(S.kind==='singleplayer'&&S.mode?'<span class="rpmode">'+esc(S.mode)+'</span>':'')+(S.event?'<span class="rpmode">'+esc(S.event)+'</span>':'')+'<span class="rpwhen">'+esc(when(r.at))+'</span></div>'+
   '<div class="rpscore"><span class="rpteams b">'+tm(S.bt,S.bots&&S.bots.b)+'</span><b class="b'+(won==='b'?' win':'')+'">'+(S.blue|0)+'</b><i>–</i><b class="r'+(won==='r'?' win':'')+'">'+(S.red|0)+'</b><span class="rpteams r">'+(S.bots&&S.bots.r&&S.bots.r.length?tm(S.rt,S.bots.r):'<em>No robots</em>')+'</span></div></div>'+
   '<div class="rpbtns"><button type="button" class="rpbtn pri" data-rpw="'+r.id+'">Watch replay</button><button type="button" class="rpbtn" data-rpv="'+r.id+'">Video</button><button type="button" class="rpbtn" data-rpf="'+r.id+'">File</button><button type="button" class="rpx" data-rpd="'+r.id+'" aria-label="Delete this replay">✕</button></div></div>'}
 function draw(){if(!box)return;all().then(function(L){var h='<div class="rpwrap"><div class="rphead"><div><p class="bbeyebrow">Your matches</p><h2 class="bbtitle">Replays</h2></div><label class="rpbtn rpopen">Open a replay file<input type="file" id="rpFile" accept=".bbreplay,.json,application/json,application/gzip" hidden></label></div>'+
   (MSG?'<p class="rpnote">'+esc(MSG)+'</p>':'')+'<div class="rplist">'+(L.map(row).join('')||'<div class="rpempty"><b>No replays yet</b><span>Finish a match and it shows up here. The last '+KEEP+' are kept in this browser.</span></div>')+'</div>'+
   '<div class="bblist rpback"><button type="button" class="bbitem" data-go="main">Back</button></div></div>';box.innerHTML=h;bind()}).catch(function(){box.innerHTML='<div class="rpwrap"><h2 class="bbtitle">Replays</h2><p class="rpnote">Replays need browser storage, which is turned off here (private window?).</p><div class="bblist rpback"><button type="button" class="bbitem" data-go="main">Back</button></div></div>';bind()})}
 function bind(){[].slice.call(box.querySelectorAll('[data-go]')).forEach(function(b){b.addEventListener('click',function(){bbMenu.show(b.dataset.go)})});
  [].slice.call(box.querySelectorAll('[data-rpw]')).forEach(function(b){b.addEventListener('click',function(){get(b.dataset.rpw).then(function(r){if(r)watch(r,false)})})});
  [].slice.call(box.querySelectorAll('[data-rpv]')).forEach(function(b){b.addEventListener('click',function(){get(b.dataset.rpv).then(function(r){if(r)watch(r,true)})})});
  [].slice.call(box.querySelectorAll('[data-rpf]')).forEach(function(b){b.addEventListener('click',function(){get(b.dataset.rpf).then(saveFile)})});
  [].slice.call(box.querySelectorAll('[data-rpd]')).forEach(function(b){b.addEventListener('click',function(){if(b.dataset.sure){del(b.dataset.rpd).then(draw)}else{b.dataset.sure=1;b.textContent='Delete?';b.classList.add('sure');setTimeout(function(){if(b.isConnected){delete b.dataset.sure;b.textContent='✕';b.classList.remove('sure')}},2500)}})});
  var f=$('rpFile');if(f)f.addEventListener('change',function(){var x=f.files&&f.files[0];if(x)openFile(x)})}
 /* ---------- files ---------- */
 function dl(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000)}
 function fname(r,ext){var d=new Date(r.at),p=function(n){return('0'+n).slice(-2)};return 'bubblotics-replay-'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+ext}
 function saveFile(r){if(!r)return;var json=JSON.stringify({bubblotics:'replay',v:1,at:r.at,sum:r.sum,frames:r.frames});
  if(window.CompressionStream){new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).blob().then(function(b){dl(b,fname(r,'.bbreplay'))})}else dl(new Blob([json],{type:'application/json'}),fname(r,'.json'))}
 function openFile(file){file.arrayBuffer().then(function(buf){var u=new Uint8Array(buf);if(u[0]===0x1f&&u[1]===0x8b){if(!window.DecompressionStream)throw new Error('This browser can’t open compressed replays.');return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}return new TextDecoder().decode(u)})
  .then(function(t){var o=JSON.parse(t);if(!o||o.bubblotics!=='replay'||!Array.isArray(o.frames)||!o.frames.length||!o.frames[0].s||!o.frames[0].s.R)throw new Error('That isn’t a Bubblotics Sim replay.');
   var r={id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:+o.at||Date.now(),v:1,frames:o.frames,sum:o.sum||summary(o.frames,{kind:'singleplayer'})};return put(r).then(function(){MSG='Replay added.';draw()})})
  .catch(function(e){MSG=(e&&e.message&&e.message.length<90)?e.message:'Could not open that file.';draw()})}
 /* ---------- watching: the bar at the bottom of the game ---------- */
 var bar=null,tick=0,REC=null;
 function mkBar(){if(bar)return bar;var stg=$('simstage2');bar=document.createElement('div');bar.id='rpbar';bar.hidden=true;
  bar.innerHTML='<button type="button" class="rpb" id="rpPlay" aria-label="Play or pause">❚❚</button><span class="rpt" id="rpT">0:00</span><input type="range" id="rpSeek" min="0" max="1000" value="0" aria-label="Replay position"><span class="rpt" id="rpD">2:33</span>'+
   '<div class="rpspd" id="rpSpd">'+[.25,.5,1,2,4].map(function(v){return '<button type="button" data-s="'+v+'"'+(v===1?' class="on"':'')+'>'+v+'×</button>'}).join('')+'</div><button type="button" class="rpb wide" id="rpExit">Exit replay</button>'+
   '<div class="rphint">Free camera: <b>W A S D</b> move · <b>E</b>/<b>Q</b> up/down · drag to look · <b>C</b> overhead view · <b>Space</b> pause</div><div class="rprec" id="rpRec" hidden><i></i><span>Recording video…</span><button type="button" id="rpRecX">Cancel</button></div>';
  stg.appendChild(bar);
  $('rpPlay').addEventListener('click',function(){var s=BBSIM.replay.state();BBSIM.replay.play(!s.play)});
  $('rpSeek').addEventListener('input',function(){var s=BBSIM.replay.state();if(!s.on)return;BBSIM.replay.seek(s.t0+(s.t1-s.t0)*(+this.value/1000))});
  [].slice.call(bar.querySelectorAll('#rpSpd button')).forEach(function(b){b.addEventListener('click',function(){BBSIM.replay.speed(+b.dataset.s);[].slice.call(bar.querySelectorAll('#rpSpd button')).forEach(function(x){x.classList.toggle('on',x===b)})})});
  $('rpExit').addEventListener('click',exit);$('rpRecX').addEventListener('click',function(){stopRec(false)});
  addEventListener('keydown',function(e){if(!BBSIM.replay.state().on||window.BBMENU_OPEN)return;if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();var s=BBSIM.replay.state();BBSIM.replay.play(!s.play)}},true);
  return bar}
 function upd(){var s=BBSIM.replay.state();if(!s.on){tick=0;return}tick=requestAnimationFrame(upd);var b=mkBar(),span=Math.max(.1,s.t1-s.t0);$('rpPlay').textContent=s.play?'❚❚':'▶';$('rpT').textContent=mmss(s.t-s.t0);$('rpD').textContent=mmss(span);
  var sk=$('rpSeek');if(document.activeElement!==sk)sk.value=Math.round((s.t-s.t0)/span*1000);if(REC&&!s.play&&s.t>=s.t1-.05)stopRec(true)}
 function watch(r,video){BBSIM.replay.start(r);var b=mkBar();b.hidden=false;b.classList.toggle('vid',!!video);[].slice.call(b.querySelectorAll('#rpSpd button')).forEach(function(x){x.classList.toggle('on',x.dataset.s==='1')});
  window.BB_REPLAY=true;bbMenu.st.inGame=true;bbMenu.close();cancelAnimationFrame(tick);tick=requestAnimationFrame(upd);if(video)setTimeout(startRec,400)}
 function exit(){stopRec(false);BBSIM.replay.stop();window.BB_REPLAY=false;if(bar)bar.hidden=true;bbMenu.st.inGame=false;bbMenu.open('replays');draw()}
 /* leaving from the pause menu ("Main menu") ends the replay; "Restart match" starts it again from the beginning */
 var q0=window.bbNetQuit;window.bbNetQuit=function(){if(BBSIM.replay.state().on){stopRec(false);BBSIM.replay.stop();window.BB_REPLAY=false;if(bar)bar.hidden=true;return false}return q0?q0():false};
 var rs=$('bbRestart');if(rs)rs.addEventListener('click',function(e){var s=BBSIM.replay.state();if(!s.on)return;e.stopImmediatePropagation();BBSIM.replay.seek(s.t0);BBSIM.replay.play(true);bbMenu.close()},true);
 /* ---------- Video: play the replay once at normal speed and record the picture with the score on it ---------- */
 function startRec(){var src=BBSIM.replay.canvas();if(!src||!src.captureStream||!window.MediaRecorder){MSG='This browser can’t record video. Try Chrome or Edge.';exit();return}
  var cv=document.createElement('canvas'),cx=cv.getContext('2d'),types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'],ty=types.filter(function(t){return MediaRecorder.isTypeSupported(t)})[0]||'';
  var s0=BBSIM.replay.state();BBSIM.replay.speed(1);BBSIM.replay.seek(s0.t0);BBSIM.replay.play(true);
  cv.width=src.width&~1;cv.height=src.height&~1;var stream=cv.captureStream(30),chunks=[],mr;try{mr=new MediaRecorder(stream,ty?{mimeType:ty,videoBitsPerSecond:8e6}:{videoBitsPerSecond:8e6})}catch(e){MSG='Could not start the video recorder.';exit();return}
  mr.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};REC={mr:mr,cv:cv,keep:false,chunks:chunks,ty:mr.mimeType||ty,raf:0};mr.start(1000);$('rpRec').hidden=false;bar.classList.add('recording');
  (function paint(){if(!REC)return;REC.raf=requestAnimationFrame(paint);if(cv.width!==(src.width&~1)||cv.height!==(src.height&~1))return;cx.drawImage(src,0,0);scoreStrip(cx,cv.width,cv.height)})();
  mr.onstop=function(){var R=REC;REC=null;$('rpRec').hidden=true;bar.classList.remove('recording');if(!R||!R.keep)return;var ext=/mp4/.test(R.ty)?'.mp4':'.webm';dl(new Blob(R.chunks,{type:R.ty||'video/webm'}),'bubblotics-match'+ext);exit()}}
 function stopRec(keep){if(!REC)return;REC.keep=keep;cancelAnimationFrame(REC.raf);try{REC.mr.stop()}catch(e){REC=null}}
 /* the score bar drawn onto the video (the in-game scoreboard is a page element, so it isn't in the game picture) */
 function scoreStrip(cx,w,h){var s=window.BBSIM&&BBSIM.net&&BBSIM.net.state?BBSIM.net.state():{},b=+(($('sb2')||document).querySelector('[data-sb="sbBlue"]')||{}).textContent||0,r=+(($('sb2')||document).querySelector('[data-sb="sbRed"]')||{}).textContent||0,tl=(($('sb2')||document).querySelector('[data-sb="sbTime"]')||{}).textContent||'';
  var k=Math.max(.6,w/1600),W=520*k,H=64*k,x=(w-W)/2,y=18*k;cx.save();cx.fillStyle='rgba(8,14,32,.82)';rr(cx,x,y,W,H,14*k);cx.fill();cx.fillStyle='#2368c0';rr(cx,x,y,W*.38,H,14*k);cx.fill();cx.fillStyle='#c0303a';rr(cx,x+W*.62,y,W*.38,H,14*k);cx.fill();
  cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.font='700 '+Math.round(36*k)+'px Orbitron,system-ui,sans-serif';cx.fillText(String(b),x+W*.19,y+H/2+2*k);cx.fillText(String(r),x+W*.81,y+H/2+2*k);cx.font='700 '+Math.round(28*k)+'px Orbitron,system-ui,sans-serif';cx.fillText(tl,x+W/2,y+H/2+2*k);
  cx.font='600 '+Math.round(14*k)+'px Nunito,system-ui,sans-serif';cx.fillStyle='rgba(255,255,255,.75)';cx.textAlign='right';cx.fillText('Bubblotics Sim replay',w-16*k,h-16*k);cx.restore()}
 function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
 /* redraw the list whenever the screen opens */
 var scr=document.querySelector('.bbscr[data-s="replays"]');if(scr&&window.MutationObserver)new MutationObserver(function(){if(scr.classList.contains('on')&&!scr.dataset.on){scr.dataset.on=1;draw()}else if(!scr.classList.contains('on')){delete scr.dataset.on;MSG=''}}).observe(scr,{attributes:true,attributeFilter:['class']});
 window.bbReplays={draw:draw,all:all,watch:function(id){return get(id).then(function(r){if(r)watch(r,false)})}};draw();
})();
