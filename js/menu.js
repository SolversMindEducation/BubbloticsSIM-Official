(function(){
 var M=document.getElementById('bbmenu');if(!M)return;
 function $(id){return document.getElementById(id)}
 var VMAX=0.052*500*2*Math.PI/60,OMAX=VMAX/(.1525+.169);
 var WALLZ=-1.587,XMIN=.22,XMAX=.98;
 var st={spot:2,play:'solo',inGame:false,setFrom:'main',screen:'main'};
 st.z=.6;try{var sv=JSON.parse(localStorage.getItem('bb_start3')||'null');if(sv&&typeof sv.x==='number')st.z=sv.x}catch(x){}

 /* ---------- screens and the selected item ---------- */
 function items(){return [].slice.call(M.querySelectorAll('.bbscr.on .bbitem'))}
 function select(el,focus){items().forEach(function(b){b.classList.toggle('sel',b===el)});if(el&&focus)try{el.focus({preventScroll:false})}catch(x){}}
 function show(name){st.screen=name;M.classList.toggle('cfgmode',name==='config');M.classList.toggle('setmode',name==='settings'||name==='leaderboard'||name==='mods'||name==='games'||name==='account'||name==='replays');M.classList.toggle('olmode',name==='obrowse'||name==='ocreate'||name==='olobby'||name==='otours'||name==='otour');hb(name);[].slice.call(M.querySelectorAll('.bbscr')).forEach(function(s){s.classList.toggle('on',s.getAttribute('data-s')===name)});select(items()[0],true);M.querySelector('.bbleft').scrollTop=0}
 M.addEventListener('mouseover',function(e){var b=e.target.closest('.bbitem');if(b&&!b.classList.contains('sel'))select(b,false)});
 M.addEventListener('focusin',function(e){var b=e.target.closest('.bbitem');if(b)select(b,false)});
 function open(name){M.hidden=false;window.BBMENU_OPEN=true;if(window.BBSIM){BBSIM.clearKeys();if(!window.BBNET_ON)BBSIM.pause(true)}show(name);viewer.start()}
 function close(){M.hidden=true;window.BBMENU_OPEN=false;viewer.stop();if(window.BBSIM)BBSIM.pause(false);var sg=$('simstage2');if(sg)try{sg.focus({preventScroll:true})}catch(x){}}

 /* ---------- starting-spot picker: forward is up the picture, right is right ---------- */
 /* the robot always starts with its back against the blue wall (the left edge of the map), facing across the field; drag it up and down along the wall. It cannot start on the flower that stands against that wall. (st.z here is the robot's position along that wall: the field's x) */
 /* the robot can start anywhere on the blue half with its back touching a wall: the blue wall (left), the far wall (top) or the near wall (right), facing into the field.
    It cannot start on a flower or in the loading zone. Saved as the field pose {x, z, psi}. */
 var BOT=$('bbbot'),FS=$('bbfield'),R0=21,OFF=0;/* OFF: extra turn of the robot in 90° steps (J and L), so the intake can face any way */
 function poseOf(w,s){/* w: 'L','T','R'; s: map coordinate along that wall */if(w==='L')return{w:w,X:R0,Y:s};if(w==='T')return{w:w,X:s,Y:R0};return{w:w,X:360-R0,Y:s}}
 function okPose(p){if(p.w==='T'){if(Math.abs(p.X-120)<R0+12)return false;if(p.X>241-R0-2&&p.X<299+R0+2)return false}if(p.w==='R'&&Math.abs(p.Y-120)<R0+12)return false;return true}
 function nearest(X,Y){var c=[poseOf('L',Math.max(R0,Math.min(180-R0,Y))),poseOf('T',Math.max(R0,Math.min(360-R0,X))),poseOf('R',Math.max(R0,Math.min(180-R0,Y)))];c.sort(function(a,b){return Math.hypot(a.X-X,a.Y-Y)-Math.hypot(b.X-X,b.Y-Y)});for(var i=0;i<c.length;i++)if(okPose(c[i]))return c[i];return null}
 function rotOf(p){return ((p.w==='L'?90:p.w==='T'?180:270)+OFF)%360}
 function toField(p){var psi=-rotOf(p)*Math.PI/180;return{x:Math.round((180-p.Y))/100,z:Math.round((p.X-180))/100,psi:psi,w:p.w}}
 function fromField(f){if(!f||typeof f.x!=='number')return poseOf('L',180-60);var w=f.w||(typeof f.z!=='number'||f.z<-1.5?'L':f.x>1.5?'T':'R'),X=180+(typeof f.z==='number'?f.z:-1.59)*100,Y=180-f.x*100;return w==='L'?poseOf('L',Y):w==='T'?poseOf('T',X):poseOf('R',Y)}
 function pname(p){var f=toField(p);return p.w==='L'?'blue wall, '+Math.round(f.x*100)+' cm from the middle line':p.w==='T'?'far wall, '+Math.abs(Math.round(f.z*100))+' cm '+(f.z<0?'toward the blue wall':'toward the red wall'):'red-side wall (blue half), '+Math.round(f.x*100)+' cm from the middle line'}
 var CUR=null;
 function setPose(p,save){if(!p)return;CUR=p;var rot=rotOf(p);BOT.setAttribute('transform','translate('+p.X+' '+p.Y+') rotate('+rot+')');var f=toField(p);st.z=f.x;BOT.setAttribute('aria-valuetext',pname(p));$('bbStartName').textContent=pname(p);if(save)try{localStorage.setItem('bb_start3',JSON.stringify({x:f.x,z:f.z,psi:f.psi,w:p.w,off:OFF}))}catch(x){}if(save&&window.bbFieldReset)bbFieldReset()}
 function setZ(z,save){setPose(poseOf('L',Math.max(R0,Math.min(180-R0,180-z*100))),save)}
 function mapAt(e){var p=FS.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(FS.getScreenCTM().inverse())}
 var dragging=false;
 FS.addEventListener('pointerdown',function(e){dragging=true;try{FS.setPointerCapture(e.pointerId)}catch(x){}var q=mapAt(e),p=nearest(q.x,q.y);if(p)setPose(p);try{BOT.focus({preventScroll:true})}catch(x){}e.preventDefault()});
 FS.addEventListener('pointermove',function(e){if(!dragging)return;var q=mapAt(e),p=nearest(q.x,q.y);if(p)setPose(p)});
 ['pointerup','pointercancel'].forEach(function(n){FS.addEventListener(n,function(){if(dragging){dragging=false;setPose(CUR,true)}})});
 BOT.addEventListener('keydown',function(e){if(window.BB_LBASK)return;/* typing a name for the leaderboard */var d=(e.key==='ArrowUp'||e.key==='ArrowRight')?1:(e.key==='ArrowDown'||e.key==='ArrowLeft')?-1:0;if(!d||!CUR)return;e.preventDefault();e.stopPropagation();var st2=(e.shiftKey?20:5),p=CUR.w==='T'?poseOf('T',Math.max(R0,Math.min(360-R0,CUR.X+d*st2))):poseOf(CUR.w,Math.max(R0,Math.min(180-R0,CUR.Y-d*st2)));if(okPose(p))setPose(p,true)});
 (function(){var f=null;try{f=JSON.parse(localStorage.getItem('bb_start3')||'null')}catch(x){}if(f&&typeof f.off==='number')OFF=((f.off%360)+360)%360;setPose(fromField(f)||poseOf('L',120))})();
 /* J and L turn the robot 90° left or right on its spot (it stays against the wall, it's square) */
 function turnBot(d){OFF=(OFF+d*90+360)%360;if(CUR)setPose(CUR,true)}
 document.addEventListener('keydown',function(e){if(M.hidden||st.screen!=='config'||/^(INPUT|SELECT|TEXTAREA)$/.test((e.target&&e.target.tagName)||''))return;var k=(e.key||'').toLowerCase();if(k==='j'){e.preventDefault();turnBot(-1)}else if(k==='l'){e.preventDefault();turnBot(1)}});
 var tL=$('bbTurnL'),tR=$('bbTurnR');if(tL)tL.addEventListener('click',function(){turnBot(-1)});if(tR)tR.addEventListener('click',function(){turnBot(1)});
 window.bbSetStartX=function(x){setZ(x,true)};
 /* the pre-match screen (events) uses the same snapping rules: the nearest legal spot against a wall for a click on the map, and saving it */
 window.bbSpawnAt=function(X,Y){var p=nearest(X,Y);return p?{X:p.X,Y:p.Y,rot:rotOf(p),name:pname(p)}:null};
 window.bbSpawnSet=function(X,Y){var p=nearest(X,Y);if(p)setPose(p,true);return !!p};
 window.bbSpawnNow=function(){return CUR?{X:CUR.X,Y:CUR.Y,rot:rotOf(CUR),name:pname(CUR)}:null};
 window.bbSpawnMap=function(){return FS?FS.innerHTML:''};
 /* every place that starts a match reads the saved pose from here */
 window.bbStartPose=function(){var f=null;try{f=JSON.parse(localStorage.getItem('bb_start3')||'null')}catch(x){}if(!f||typeof f.x!=='number')return{x:.6,z:-1.587,psi:-Math.PI/2};return{x:f.x,z:typeof f.z==='number'?f.z:-1.587,psi:typeof f.psi==='number'?f.psi:-Math.PI/2}};

 /* ---------- speeds, AI and graphics start from what the game remembers ---------- */
 var D=$('bbD'),T=$('bbT');
 function txt(){/* wheels top out at 500 rpm (104 mm mecanum, 2.72 m/s); turning is shown as how many turns a minute the robot makes */$('bbDV').textContent=Math.round(D.value/100*VMAX/(Math.PI*.104)*60)+' rpm ('+D.value+'%)';$('bbTV').textContent=Math.round(T.value/100*OMAX*57.2958/6)+' rpm ('+T.value+'%)'}
 if($('cfgD'))D.value=$('cfgD').value;if($('cfgT'))T.value=$('cfgT').value;txt();
 D.addEventListener('input',txt);T.addEventListener('input',txt);
 [D,T].forEach(function(r){r.addEventListener('change',function(){r.blur()})});
 $('bbSpeedReset').addEventListener('click',function(){D.value=T.value=100;txt()});
 function SLOTS_OK(v){return v==='2v0'||v==='1v1'||v==='1v2'||v==='2v1'||v==='2v2'}
 var cm=$('cfgMode');if(cm&&SLOTS_OK(cm.value))$('bbMode').value=cm.value;try{var lv0=+localStorage.getItem('bb_lvl');if(lv0>=1&&lv0<=100)$('bbLvl').value=lv0;$('bbLeg').checked=localStorage.getItem('bb_leg')==='1'}catch(x){}
 function lvlTxt(){var v=+$('bbLvl').value,d=v<20?'clumsy, lots of fouls':v<45?'beginner':v<70?'decent':v<90?'strong':'master';$('bbLvlV').textContent=$('bbLeg').checked?'1000 \u00b7 legend':v+' \u00b7 '+d;try{localStorage.setItem('bb_lvl',v);localStorage.setItem('bb_leg',$('bbLeg').checked?'1':'0')}catch(x){}}
 $('bbLvl').addEventListener('input',lvlTxt);$('bbLeg').addEventListener('change',lvlTxt);lvlTxt();
 [['bbLook','cfgLook'],['bbDet','cfgDet']].forEach(function(p){var a=$(p[0]),b=$(p[1]);if(!a||!b)return;a.value=b.value;a.addEventListener('change',function(){b.value=a.value;b.dispatchEvent(new Event('change'))})});
 var FCs=$('bbFC');if(window.BBSIM&&BBSIM.getFC)FCs.value=BBSIM.getFC()?'1':'0';FCs.addEventListener('change',function(){if(window.BBSIM)BBSIM.setFC(FCs.value==='1')});
 [0,1,2].forEach(function(i){var r=$('bbR'+i),o=$('bbR'+i+'V');if(!r||!window.BBSIM||!BBSIM.getRange)return;r.value=BBSIM.getRange()[i];function t(){o.textContent='within '+(+r.value).toFixed(1)+' m'}t();r.addEventListener('input',function(){t();BBSIM.setRange(i,r.value)});r.addEventListener('change',function(){r.blur()})});
 var BKs=$('bbBlk');if(BKs&&window.BBSIM&&BBSIM.getBlkH){BKs.value=String(BBSIM.getBlkH());BKs.addEventListener('change',function(){BBSIM.setBlkH(BKs.value==='1')})}
 function setSel(id,v,ev){var e=$(id);if(!e)return;e.value=v;e.dispatchEvent(new Event(ev))}
 function chip(){}
 $('bbMode').addEventListener('change',chip);
 var ROBOTS=[{n:'35858',name:'Bubblotics',sub:'FTC Team 35858'},{n:'35857',name:'Bubbleworks',sub:'FTC Team 35857'},{n:'118',name:'Everybot',sub:'FRC Team 118'},{n:'36077',name:'Supernova',sub:'FTC Team 36077'},{n:'11329',name:'ICE Robotics',sub:'FTC Team 11329'},{n:'22242',name:'Murphy\u2019s Law',sub:'Alpha Dogs Omega, FTC Team 22242'},{n:'19705',name:'Vespa',sub:'WXYZ, FTC Team 19705'},{n:'28333',name:'Alpha Lab',sub:'FTC Team 28333'},{n:'22261',name:'Hornet Blue',sub:'FTC Team 22261'},{n:'12808',name:'RevAmped',sub:'RevAmped Robotics, FTC Team 12808'},{n:'39607',name:'owobotics',sub:'FTC Team 39607'},{n:'19450',name:'Splitbot',sub:'FTC Team 19450'}];/* 19450 (11) is for developers and beta testers only: the carousel order (ORD) puts it last */
 var WANT11=false;/* a developer who last picked 19450 gets it back once their developer files load */
 st.model=0;try{var mv=localStorage.getItem('bb_model');if(mv==='1'||mv==='2'||mv==='3'||mv==='4'||mv==='5'||mv==='6'||mv==='7'||mv==='8')st.model=+mv;if(mv==='10'||mv==='9')st.model=+mv;if(mv==='11')WANT11=true}catch(x){}
 function ORD(){var o=[0,1,2,3,4,5,6,7,8,10,9];if(window.BB_DEV)o.push(11);return o}/* the robots players can pick, in carousel order: 19450 (11) only for developers and beta testers, and always last */
 function stepM(d,save){var O=ORD(),p=Math.max(0,O.indexOf(st.model));setModel(O[(p+d+O.length)%O.length],save)}
 function setModel(i,save){var O=ORD();if(O.indexOf(i)<0)i=0;st.model=i;CURM=st.model;var R=ROBOTS[st.model];$('bbNum').textContent=R.n;$('bbRName').textContent=R.name;$('bbRSub').textContent=R.sub;$('bbCount').textContent=(O.indexOf(st.model)+1)+'/'+O.length;var dts=$('bbDots');while(dts.children.length<ROBOTS.length){var nd=document.createElement('i');if(dts.children.length===ROBOTS.length-1)nd.setAttribute('data-dev','')/* the last dot is 19450's */;dts.appendChild(nd)}while(dts.children.length>ROBOTS.length)dts.removeChild(dts.lastChild);/* one dot per robot */[].slice.call(dts.children).forEach(function(d,j){d.classList.toggle('on',j===O.indexOf(st.model))});$('bbRobot').value=String(st.model);if(save)try{localStorage.setItem('bb_model',String(st.model))}catch(x){}}
 $('bbPrev').addEventListener('click',function(){stepM(-1,true)});$('bbNext').addEventListener('click',function(){stepM(1,true)});
 $('bbRobot').addEventListener('change',function(){setModel(+$('bbRobot').value,true)});
 setModel(st.model);
 window.addEventListener('bbdev',function(){if(window.BB_DEV&&WANT11){WANT11=false;setModel(11,false)}else setModel(st.model,false)});/* developer files loaded (or signed out): show or hide 19450 */
 /* SHOWCASE: on the main menu, after 15 s without any input the bubble slowly fades to the next robot. Only the picture changes:
    your chosen robot stays saved, and any click or key brings it straight back, so a match never starts with a robot you didn't pick */
 (function(){var last=Date.now(),away=false,FD=['bbstageGL','bbstage2D','bbstageFX','bbNum','bbRName','bbRSub'];
  function fade(fn){FD.forEach(function(id){var e=$(id);if(e){e.style.transition='opacity .8s ease';e.style.opacity='0'}});setTimeout(function(){fn();FD.forEach(function(id){var e=$(id);if(e)e.style.opacity='1'})},800)}
  function back(){if(!away)return;away=false;var sv=0;try{sv=+(localStorage.getItem('bb_model')||0)}catch(x){}setModel(sv,false)}
  ['pointerdown','keydown','wheel'].forEach(function(ev){addEventListener(ev,function(){last=Date.now();back()},true)});addEventListener('pointermove',function(){last=Date.now()},true);
  setInterval(function(){if(M.hidden||st.screen!=='main'||document.hidden){if(st.screen!=='main')back();last=Date.now();return}if(Date.now()-last<15000)return;last=Date.now();fade(function(){away=true;stepM(1,false)})},1000)})();
 /* which robot each AI drives, remembered per match type */
 var SLOTS={'2v0':['Partner'],'1v1':['Red 1'],'1v2':['Red 1','Red 2'],'2v1':['Partner','Red 1'],'2v2':['Partner','Red 1','Red 2'],'3v3':['Partner 1','Partner 2','Red 1','Red 2','Red 3']},AIM={};
 try{AIM=JSON.parse(localStorage.getItem('bb_aimodels')||'{}')||{}}catch(x){AIM={}}
 function aiBots(){var md=$('bbMode').value,box=$('bbAiBots'),L=SLOTS[md]||[];if(!AIM[md])AIM[md]=L.map(function(){return 0});box.innerHTML='';
  L.forEach(function(n,i){var id='bbAiBot'+i,row=document.createElement('div');row.className='bbrow';row.innerHTML='<label for="'+id+'"></label><select id="'+id+'"><option value="0">35858 Bubblebee</option><option value="1">35857 Bubbleworks</option><option value="2">118 Everybot</option><option value="3">36077 Supernova</option><option value="4">11329 ICE Robotics</option><option value="5">22242 Murphy\u2019s Law</option><option value="6">19705 Vespa</option><option value="7">28333 Alpha Lab</option><option value="8">22261 Hornet Blue</option><option value="9" data-dev>12808 RevAmped</option></select>';row.querySelector('label').textContent=n;var sl=row.querySelector('select');sl.value=String(AIM[md][i]||0);
   sl.addEventListener('change',function(){AIM[md][i]=+sl.value;try{localStorage.setItem('bb_aimodels',JSON.stringify(AIM))}catch(x){}});box.appendChild(row)})}
 $('bbMode').addEventListener('change',aiBots);aiBots();
 (function(){var t=document.getElementById("bbTeam");if(!t)return;try{t.value=localStorage.getItem("bb_team")==="r"?"r":"b"}catch(e){}t.addEventListener("change",function(){try{localStorage.setItem("bb_team",t.value)}catch(e){}})})();/* which alliance you play on */
 function startMatch(){if(window.BBSIM&&BBSIM.setTeam){var tmS=document.getElementById("bbTeam");BBSIM.setTeam(tmS&&tmS.value==="r"?"r":"b")}if(window.bbApplyAuto)bbApplyAuto(st.model);if(window.BBSIM&&BBSIM.setModel)BBSIM.setModel(st.model);if(window.BBSIM&&BBSIM.setAIModels){var md=$('bbMode').value,o={};o[md]=(AIM[md]||[]).slice();BBSIM.setAIModels(o)}
  if(window.BBSIM){var sp=bbStartPose();BBSIM.setStart(sp.x,sp.z,sp.psi)}
  setSel('cfgD',D.value,'input');setSel('cfgT',T.value,'input');
  var LV=$('bbLeg').checked?1000:+$('bbLvl').value;setSel('cfgDif',LV>=97?'impossible':LV>=70?'hard':LV>=35?'normal':'easy','change');if(window.BBSIM&&BBSIM.setAILevels){BBSIM.setLabels(null);BBSIM.setAINames(null);BBSIM.setAILevels([LV,LV,LV])}setSel('cfgMode',st.play==='solo'?'solo':$('bbMode').value,'change');
  window.BB_FORCEBRK=false;/* solo and AI matches: breakdowns only if the modifier is on */if(window.BBSIM)BBSIM.restart();window.BB_RANKED=true;/* a singleplayer match from the menu: its score can go on the leaderboard */st.inGame=true;chip();close()}

 /* ---------- navigation ---------- */
 M.addEventListener('click',function(e){var b=e.target.closest('[data-go]');if(b){if(b.getAttribute('data-go')==='settings')st.setFrom=b.getAttribute('data-from')||'main';if(b.getAttribute('data-go')==='mods')st.modFrom=b.getAttribute('data-from')||'config';show(b.getAttribute('data-go'));return}
  var t=e.target.closest('[data-play]');if(t){st.play=t.getAttribute('data-play');var ai=st.play==='ai';$('bbAiCard').hidden=!ai;$('bbcfgSub').textContent=ai?'Singleplayer, AI':'Singleplayer, solo';chip();show('config')}});
 $('bbSetBack').addEventListener('click',function(){show(st.setFrom)});
 $('bbStart').addEventListener('click',startMatch);
 $('bbResume').addEventListener('click',close);
 $('bbRestart').addEventListener('click',function(){if(window.BBSIM)BBSIM.restart();close()});
 $('bbQuit').addEventListener('click',function(){if(window.bbNetQuit&&bbNetQuit())return;st.inGame=false;show('main')});
 var sb=$('simback');if(sb)sb.addEventListener('click',function(){sb.blur();if(window.bbNetQuit&&bbNetQuit())return;st.inGame=false;open('main')});
 window.bbMenu={show:show,open:open,close:close,st:st};
 $('bbHeadBack').addEventListener('click',back);window.bbMenuBack=back;
 var mb=$('simmenu');if(mb)mb.addEventListener('click',function(){mb.blur();openPause()});
 function openPause(){try{if(document.fullscreenElement)document.exitFullscreen()}catch(x){}open('pause')}
 function hb(n){var b=$('bbHeadBack');if(!b)return;b.hidden=(n==='main'&&!st.inGame);b.innerHTML=n==='main'?'&larr; Back to match':(n==='pause'?'&larr; Back to match':'&larr; Back')}
 function back(){var c=st.screen;if(c==='pause')close();else if(c==='settings')show(st.setFrom);else if(c==='config')show('single');else if(c==='single'||c==='online'||c==='credits'||c==='leaderboard'||c==='games'||c==='replays'||c==='account')show(st.inGame&&c==='account'?'pause':'main');else if(c==='mods')show(st.modFrom||'config');else if(c==='ocreate'||c==='obrowse'||c==='otours')show('online');else if(c==='otour')show('otours');else if(c==='main'&&st.inGame)close()}
 addEventListener('keydown',function(e){if(window.BB_LBASK)return;/* typing a name for the leaderboard */
  if(M.hidden){if(e.key==='Escape'&&!document.fullscreenElement){e.preventDefault();openPause()}return}
  if(e.key==='Escape'){e.preventDefault();back();return}
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!(document.activeElement&&/^(SELECT|INPUT)$/.test(document.activeElement.tagName))&&document.activeElement!==$('bbbot')&&!/^(settings|leaderboard|mods|games)$/.test(st.screen)){e.preventDefault();stepM(e.key==='ArrowRight'?1:-1,true);return}
  if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
  var a=document.activeElement;if(a&&/^(SELECT|INPUT)$/.test(a.tagName))return;
  var L=items();if(!L.length)return;e.preventDefault();var i=L.indexOf(M.querySelector('.bbscr.on .bbitem.sel'));
  i=e.key==='ArrowDown'?(i+1)%L.length:(i-1+L.length)%L.length;select(L[i],true)});

 /* ---------- the robot on its turntable: the real CAD, drawn with WebGL ---------- */
 var CURM=st.model||0;
 var viewer=(function(){
  var cv=$('bbstageGL'),c2=$('bbstage2D'),x2=c2.getContext('2d'),c3=$('bbstageFX'),x3=c3.getContext('2d'),tt=0,gl=null,S=null,raf=0,ang=-0.9,drag=null,last=0,MV=null;
  /* if Chrome drops the 3D preview's graphics memory, let it come back and then rebuild the preview */cv.addEventListener('webglcontextlost',function(e){e.preventDefault();S=null;gl=null},false);cv.addEventListener('webglcontextrestored',function(){try{init()}catch(x){S=null}},false);
  function init(){var GLD=window.BBSIM&&BBSIM.gld;if(!GLD)return false;gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return false;
   var bin=atob(GLD.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;
   for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(mPl(0,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf],1));NV+=nv;NF+=nf;o+=8}
   var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;
   for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=[0,255,94,98][h[0]]||0;o+=6;vi++}}
   /* leave out the linear slides at the back corners (rails, carriages and their parts: in this preview they show up as long bars down the robot) */
   var SK=[],vb=0;for(k=0;k<ni;k++){var h3=H[k],x0=9,x1=-9,y0=9,y1=-9,az=9,z0=9,z1=-9;for(i=0;i<h3[4];i++){var vx=pos[(vb+i)*3],vy=pos[(vb+i)*3+1],vzs=pos[(vb+i)*3+2],vz=Math.abs(vzs);x0=Math.min(x0,vx);x1=Math.max(x1,vx);y0=Math.min(y0,vy);y1=Math.max(y1,vy);az=Math.min(az,vz);z0=Math.min(z0,vzs);z1=Math.max(z1,vzs)}SK.push((y1-y0>.2&&x0>-.185&&x1<-.15&&az>.165)||(y0>.3&&x0>-.21&&x1<-.135&&az>.14)||(y0>.3&&x0>-.125&&x1<-.035&&z0>-.095&&z1<.001)/* the dark plate standing up at the back of the shooter */);vb+=h3[4]}
   var fi=0,base=0;for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=SK[k]?0:base+dv.getUint16(o,true);o+=2}base+=h2[4]}
   var vs='#version 300 es\nprecision highp float;in vec3 aPos;in vec4 aCol;uniform mat4 uM;uniform float uDy,uTh;uniform vec2 uTC;out vec3 vW;out vec3 vC;void main(){vec3 p=aPos;if(aCol.a>.9){float ct=cos(uTh),st=sin(uTh),dx=p.x-uTC.x,dz=p.z-uTC.y;p.x=dx*ct-dz*st+uTC.x;p.z=dx*st+dz*ct+uTC.y;}p.y+=uDy*((aCol.a>.355&&aCol.a<.375)?.5:((aCol.a>.375&&aCol.a<.395)?1.:0.));vW=p;vC=aCol.rgb;gl_Position=uM*vec4(p,1.);}';
   var fs='#version 300 es\nprecision highp float;in vec3 vW;in vec3 vC;uniform vec3 uCam,uL;uniform float uGa;out vec4 o;'+
    /* same studio lighting as the robots in the match: key, cool fill, sky/floor ambient, glossy highlights and rim, contact shadow, ACES tone mapping */
    'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}'+
    'void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(uCam-vW);if(dot(n,V)<0.)n=-n;vec3 al=pow(pow(min(vC*1.75+.04,1.),vec3(1.12)),vec3(2.2));'+
    'vec3 L=normalize(uL),F=normalize(vec3(-L.x,.45,-L.z)),Hh=normalize(L+V);float nl=max(dot(n,L),0.),nf=max(dot(n,F),0.),nv=max(dot(n,V),0.),nh=max(dot(n,Hh),0.);'+
    'float ao=mix(.5,1.,smoothstep(0.,.16,vW.y))*mix(.8,1.,n.y*.5+.5);vec3 amb=mix(vec3(.10,.09,.11),vec3(.20,.22,.32),n.y*.5+.5)*ao;'+
    'float fr=.04+.96*pow(1.-nv,5.),sp=pow(nh,70.)*3.1*nl*.16*(1.+fr*3.);vec3 lc=al*(amb+vec3(1.,.95,.85)*nl*1.2*mix(.8,1.,ao)+vec3(.30,.36,.60)*nf*.25*ao)+sp*vec3(1.,.97,.92)+vec3(.45,.55,1.)*pow(1.-nv,3.)*.14*ao;'+
    'vec3 oc=pow(aces(lc*1.05),vec3(1./2.2));if(uGa>0.){float ga=uGa+(1.-uGa)*.75*pow(1.-nv,3.);oc=mix(oc,vec3(.72,.82,.92),.35);o=vec4(oc*ga,ga);return;}o=vec4(oc,1.);}';
   function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
   var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
   var vao=gl.createVertexArray();gl.bindVertexArray(vao);
   function buf(t,d){var b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW)}
   buf(gl.ARRAY_BUFFER,pos);var l1=gl.getAttribLocation(pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);
   buf(gl.ARRAY_BUFFER,col);var l2=gl.getAttribLocation(pr,'aCol');gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);
   buf(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bindVertexArray(null);
   S={c0:mid(pos,col,idx),pr:pr,vao:vao,n:NF*3,U:{M:gl.getUniformLocation(pr,'uM'),Dy:gl.getUniformLocation(pr,'uDy'),Th:gl.getUniformLocation(pr,'uTh'),TC:gl.getUniformLocation(pr,'uTC'),Cam:gl.getUniformLocation(pr,'uCam'),L:gl.getUniformLocation(pr,'uL')}};return true}
  /* small column-major matrix helpers */
  function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}function cr(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}function nz(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
  function mul(a,b){var o=new Float32Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
  function heal(t){/* Chrome can drop a canvas's graphics memory; a dropped canvas shows white with a sad-face icon. Swap in a fresh one if it hasn't come back within 1.5 s */[['c2'],['c3']].forEach(function(e){var el=e[0]==='c2'?c2:c3,cx=e[0]==='c2'?x2:x3;if(cx.isContextLost&&cx.isContextLost()){if(!el._lostAt)el._lostAt=t;else if(t-el._lostAt>1500){var n=el.cloneNode(false);n.width=el.width;n.height=el.height;el.parentNode.replaceChild(n,el);if(e[0]==='c2'){c2=n;x2=n.getContext('2d')}else{c3=n;x3=n.getContext('2d')}}}else el._lostAt=0});}
  var hT=0;function frame(t){raf=requestAnimationFrame(frame);if(t-hT>500){hT=t;try{heal(t)}catch(x){}}var dt=Math.min(.05,(t-(last||t))/1000);last=t;if(!drag)ang+=dt*.32;
   var W=cv.clientWidth,Hh=cv.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(!W||!Hh)return;
   if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=c2.width=c3.width=Math.round(W*dpr);cv.height=c2.height=c3.height=Math.round(Hh*dpr)}tt+=dt;
   if(S){if(!S.m)S.m=[{vao:S.vao,n:S.n,c:S.c0},undefined,undefined,undefined,undefined,undefined,undefined];if(S.m[CURM]===undefined)S.m[CURM]=buildM(CURM===2?BBSIM.gld3:CURM===3?BBSIM.gld4:CURM===4?BBSIM.gld5:CURM===5?BBSIM.gld6:CURM===6?BBSIM.gld7:CURM===7?BBSIM.gld8:CURM===8?BBSIM.gld9:CURM===9?BBSIM.gld10:CURM===10?BBSIM.gld11:CURM===11?BBSIM.gld12:BBSIM.gld2,CURM)}
   var MC=S&&S.m&&(S.m[CURM]||S.m[0]).c;/* spin around the model's own middle, so it stays centred in the bubble as it turns */
   var T=MC?[MC[0],MC[1],MC[2]]:CURM===2?[0,.27,0]:CURM?[0,.15,0]:[.075,.2,0],R=CURM===2?2.6:2.45,el=.36,eye=[T[0]+R*Math.cos(ang)*Math.cos(el),T[1]+R*Math.sin(el),T[2]+R*Math.sin(ang)*Math.cos(el)];
   var f=nz(sub(T,eye)),s=nz(cr(f,[0,1,0])),u=cr(s,f);
   var V=new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,eye),-dot(u,eye),dot(f,eye),1]);
   var asp=W/Hh,fov=26*Math.PI/180,fy=1/Math.tan(fov/2),n=.1,fa=20;if(asp<1.15)fy*=asp/1.15;var fx=fy/asp;
   var MN=document.getElementById('bbmenu'),LS=MN&&(MN.classList.contains('cfgmode')||MN.classList.contains('setmode'))?0:0;/* the robot and its bubble sit in the middle of their panel */
   var P=new Float32Array([fx,0,0,0,0,fy,0,0,LS,.02,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);MV=mul(P,V);
   /* the robot floats in a big soap bubble: a soft shadow on the floor, the bubble's body behind the robot, its shine in front */
   function pr(p){var q=[0,0,0,0];for(var r=0;r<4;r++)q[r]=MV[r]*p[0]+MV[4+r]*p[1]+MV[8+r]*p[2]+MV[12+r];return[(q[0]/q[3]*.5+.5)*c2.width,(.5-q[1]/q[3]*.5)*c2.height]}
   var bob=Math.sin(tt*1.3)*.012,BC=[T[0],(MC?T[1]:CURM===2?.3:CURM?.2:.27)+bob,T[2]],ctr=pr(BC),edge=pr([BC[0]+s[0]*.49,BC[1]+s[1]*.49,BC[2]+s[2]*.49]),BR=Math.hypot(edge[0]-ctr[0],edge[1]-ctr[1]),cx=ctr[0],cy=ctr[1];
   x2.clearRect(0,0,c2.width,c2.height);x3.clearRect(0,0,c3.width,c3.height);
   /* MATCH SETTINGS: the robot stands on the BIOBUZZ field (floor tiles, perimeter walls, the hive) instead of in the bubble */
   if(false&&M.classList.contains('cfgmode')&&window.BBSIM&&BBSIM.gameCanvas){var gc=BBSIM.gameCanvas();if(gc&&gc.width){var sEl=document.getElementById('bbStrip'),sH=sEl?sEl.offsetHeight*dpr:0,aH=Math.max(50,c2.height-sH),k=aH/gc.height,dw=gc.width*k,dh=gc.height*k;var bgg=x2.createLinearGradient(0,0,0,c2.height),gx=gc.getContext('2d'),ct='#272a4c',cb='#1b1e36';try{var p1=gx.getImageData(2,2,1,1).data,p2=gx.getImageData(2,Math.floor(gc.height*.45),1,1).data;ct='rgb('+p1[0]+','+p1[1]+','+p1[2]+')';cb='rgb('+p2[0]+','+p2[1]+','+p2[2]+')'}catch(x){}bgg.addColorStop(0,ct);bgg.addColorStop(.6,cb);bgg.addColorStop(1,cb);/* the sides use the game's own sky colours */x2.fillStyle=bgg;x2.fillRect(0,0,c2.width,c2.height);/* the whole picture from the in-game third-person camera: just the field and your robot (the game leaves out the AI robots, labels and on-screen text for this picture) */var sx=gc.width*.13,sw=gc.width*.74,sy=gc.height*.08,sh=gc.height*.92,k2=Math.min(aH/sh,c2.width/sw),dw2=sw*k2,dh2=sh*k2;x2.drawImage(gc,sx,sy,sw,sh,(c2.width-dw2)/2,aH-dh2,dw2,dh2);var ex=(c2.width-dw2)/2,fw=Math.min(120*dpr,dw2*.2);if(ex>1){[[ex,ex+fw],[ex+dw2,ex+dw2-fw]].forEach(function(e){var g=x2.createLinearGradient(e[0],0,e[1],0);g.addColorStop(0,cb);g.addColorStop(1,'rgba(0,0,0,0)');x2.fillStyle=g;x2.fillRect(Math.min(e[0],e[1])-1,0,fw+2,aH)})}/* soft edges so the picture blends into the sides */}}
   else if(false){var RX=0,RZ=-1.2;function fp(x,y,z){var v=[z-RZ,y,-(x-RX)],q=[0,0,0,0];for(var r=0;r<4;r++)q[r]=MV[r]*v[0]+MV[4+r]*v[1]+MV[8+r]*v[2]+MV[12+r];if(q[3]<.15)return null;return[(q[0]/q[3]*.5+.5)*c2.width,(.5-q[1]/q[3]*.5)*c2.height]}
    function poly(pts,fill,stroke,lw){var P=[];for(var i=0;i<pts.length;i++){var p=fp(pts[i][0],pts[i][1],pts[i][2]);if(!p)return;P.push(p)}x2.beginPath();P.forEach(function(p,i){i?x2.lineTo(p[0],p[1]):x2.moveTo(p[0],p[1])});x2.closePath();if(fill){x2.fillStyle=fill;x2.fill()}if(stroke){x2.strokeStyle=stroke;x2.lineWidth=(lw||1)*dpr;x2.stroke()}}
    function line(a,b,col,lw){var p=fp(a[0],a[1],a[2]),q=fp(b[0],b[1],b[2]);if(!p||!q)return;x2.strokeStyle=col;x2.lineWidth=(lw||1)*dpr;x2.beginPath();x2.moveTo(p[0],p[1]);x2.lineTo(q[0],q[1]);x2.stroke()}
    var bg=x2.createLinearGradient(0,0,0,c2.height);bg.addColorStop(0,'#0b1428');bg.addColorStop(1,'#1a2235');x2.fillStyle=bg;x2.fillRect(0,0,c2.width,c2.height);
    var sp0=fp(RX,0,RZ);if(sp0){var shd=x2.createRadialGradient(sp0[0],sp0[1],0,sp0[0],sp0[1],90*dpr);shd.addColorStop(0,'rgba(0,0,0,.45)');shd.addColorStop(1,'rgba(0,0,0,0)');x2.fillStyle=shd;x2.beginPath();x2.ellipse(sp0[0],sp0[1],95*dpr,38*dpr,0,0,6.2832);x2.fill()}}
   else{
   x2.beginPath();for(var i=0;i<=48;i++){var a=i/48*6.2832,p=pr([T[0]+.42*Math.cos(a),0,T[2]+.42*Math.sin(a)]);i?x2.lineTo(p[0],p[1]):x2.moveTo(p[0],p[1])}x2.closePath();
   var sh=x2.createRadialGradient(cx,pr([T[0],0,T[2]])[1],0,cx,pr([T[0],0,T[2]])[1],BR*.9);sh.addColorStop(0,'rgba(0,8,24,.55)');sh.addColorStop(1,'rgba(0,8,24,0)');x2.fillStyle=sh;x2.fill();
   var g=x2.createRadialGradient(cx-BR*.25,cy-BR*.3,BR*.1,cx,cy,BR);g.addColorStop(0,'rgba(140,215,255,.03)');g.addColorStop(.75,'rgba(111,211,255,.07)');g.addColorStop(1,'rgba(150,225,255,.22)');
   x2.fillStyle=g;x2.beginPath();x2.arc(cx,cy,BR,0,6.2832);x2.fill();
   x3.save();x3.lineWidth=1.6*dpr;x3.strokeStyle='rgba(170,230,255,.55)';x3.beginPath();x3.arc(cx,cy,BR,0,6.2832);x3.stroke();
   /* a little rainbow film on the lower right edge, and the window reflections at the top left */
   var ir=x3.createLinearGradient(cx+BR*.2,cy-BR*.2,cx+BR*.4,cy+BR);ir.addColorStop(0,'rgba(255,140,220,0)');ir.addColorStop(.4,'rgba(255,140,220,.45)');ir.addColorStop(.7,'rgba(120,255,220,.4)');ir.addColorStop(1,'rgba(120,180,255,0)');
   x3.strokeStyle=ir;x3.lineWidth=5*dpr;x3.beginPath();x3.arc(cx,cy,BR-4*dpr,-.2,1.7);x3.stroke();
   /* three small bubbles drifting beside it */
   [[.92,-.55,.09,0],[1.08,-.2,.05,1.7],[-1.02,.35,.06,3.1]].forEach(function(m){var r=BR*m[2],x=cx+BR*m[0]+Math.sin(tt*.8+m[3])*6*dpr,y=cy+BR*m[1]+Math.cos(tt*1.1+m[3])*8*dpr;x3.fillStyle='rgba(111,211,255,.08)';x3.strokeStyle='rgba(170,230,255,.6)';x3.lineWidth=1.3*dpr;x3.beginPath();x3.arc(x,y,r,0,6.2832);x3.fill();x3.stroke()});
   x3.restore();
   }
   if(!S)return;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(S.pr);
   gl.uniformMatrix4fv(S.U.M,false,MV);gl.uniform1f(S.U.Dy,-.38);gl.uniform3f(S.U.Cam,eye[0],eye[1],eye[2]);
   var L=nz([u[0]*.8-s[0]*.45-f[0]*.5,u[1]*.8-s[1]*.45-f[1]*.5,u[2]*.8-s[2]*.45-f[2]*.5]);gl.uniform3f(S.U.L,L[0],L[1],L[2]);
   if(false){if(FMESH===undefined)FMESH=buildField();if(FMESH){gl.uniform1f(S.U.Dy,0);gl.uniform1f(S.U.Th,0);gl.uniform2f(S.U.TC,0,0);gl.bindVertexArray(FMESH.vao);gl.drawElements(gl.TRIANGLES,FMESH.n,gl.UNSIGNED_INT,0);gl.bindVertexArray(null);gl.uniform1f(S.U.Dy,-.38)}}
   var MM=S.m[CURM]||S.m[0];gl.uniform1f(S.U.Dy,MM===S.m[0]?-.38:0);gl.uniform1f(S.U.Th,MM===S.m[0]?0:Math.sin(tt*.6)*1.4+.6632-(CURM===3?-.98:CURM===5?.6632:0));/* 22242: the front turret swings +-80 degrees from its CAD pose *//* 35858: turret stays put in the preview (some of its parts aren't tagged as turret, so swinging it pulled the model apart) */var TCm=(window.BBSIM&&BBSIM.tc)?BBSIM.tc(MM===S.m[0]?0:CURM):[-.0165,0];gl.uniform2f(S.U.TC,TCm[0],TCm[1])/* each robot's own turret centre from the game (19450 and 12808 used to swing round the wrong point) */;gl.bindVertexArray(MM.vao);var gU=gl.getUniformLocation(S.pr,'uGa');gl.uniform1f(gU,0);if(MM.gl!=null){gl.drawElements(gl.TRIANGLES,MM.gl,gl.UNSIGNED_INT,0);/* then the clear polycarbonate plates, see-through */gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(gU,.2);gl.drawElements(gl.TRIANGLES,MM.n-MM.gl,gl.UNSIGNED_INT,MM.gl*4);gl.uniform1f(gU,0);gl.depthMask(true);gl.disable(gl.BLEND)}else gl.drawElements(gl.TRIANGLES,MM.n,gl.UNSIGNED_INT,0);gl.bindVertexArray(null)}
  /* THE FIELD FROM THE CAD: the same oriented boxes the game draws, but only the ones in the corner around your starting spot (the rest is never seen here), plus that corner's floor tiles. Field (x,z) maps to this view as robot-forward = +x. */
  var FMESH;
  function buildField(){try{if(!window.BBSIM||!BBSIM.field)return null;var F=BBSIM.field(),FB=F.FB,FC=F.FC,RX=.6,RZ=-1.587;try{var sv=JSON.parse(localStorage.getItem('bb_start3')||'null');if(sv&&typeof sv.x==='number')RX=sv.x}catch(x){}
   function inC(x,z){return x>RX-1.1&&x<1.95&&z>-1.95&&z<RZ+1.9}
   var P=[],C=[],I=[],nv=0;function V(x,y,z,r,g,b){P.push(z-RZ,y,-(x-RX));C.push(r,g,b,0);return nv++}
   function box(cx,cy,cz,ax,r,g,b){var k=[];for(var i=0;i<8;i++){var sx=i&1?1:-1,sy=i&2?1:-1,sz=i&4?1:-1;k.push(V(cx+sx*ax[0][0]+sy*ax[1][0]+sz*ax[2][0],cy+sx*ax[0][1]+sy*ax[1][1]+sz*ax[2][1],cz+sx*ax[0][2]+sy*ax[1][2]+sz*ax[2][2],r,g,b))}
    [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].forEach(function(q){I.push(k[q[0]],k[q[1]],k[q[2]],k[q[0]],k[q[2]],k[q[3]])})}
   var tone=function(v){return Math.min(255,Math.round(v/1.25+12))};
   for(var i=0;i<F.NB;i++){var o=i*12,cx=FB[o],cy=FB[o+1],cz=FB[o+2];if(!inC(cx,cz))continue;if(cz<-1.7&&Math.abs(cx-RX)<.9&&cy<.45)continue;/* the wall panel right behind the robot would hide it from this camera */var ax=[[FB[o+3],FB[o+4],FB[o+5]],[FB[o+6],FB[o+7],FB[o+8]],[FB[o+9],FB[o+10],FB[o+11]]];
    var big=Math.max(Math.hypot(ax[0][0],ax[0][2]),Math.hypot(ax[1][0],ax[1][2]),Math.hypot(ax[2][0],ax[2][2]));if(big>2.5)continue;var tall=Math.max(Math.abs(ax[0][1]),Math.abs(ax[1][1]),Math.abs(ax[2][1]));if(cy<.03&&tall<.03&&big>.25)continue;/* the field's own floor mat: drawn as tiles instead */
    var cr0=FC[i*3],cg0=FC[i*3+1],cb0=FC[i*3+2];if(cr0+cg0+cb0<160&&cy>.03&&cy<.6&&(Math.abs(cx)>1.6||Math.abs(cz)>1.6)){cr0=130;cg0=150;cb0=175}/* dark perimeter panels read as the clear polycarbonate walls */box(cx,cy,cz,ax,tone(cr0),tone(cg0),tone(cb0))}
   for(var tx=0;tx<6;tx++)for(var tz=0;tz<6;tz++){var x0=-1.8+tx*.6+.3,z0=-1.8+tz*.6+.3;if(!inC(x0,z0)&&!inC(x0-.3,z0-.3)&&!inC(x0+.3,z0+.3))continue;var gv=(tx+tz)%2?60:66;box(x0,-.012,z0,[[.298,0,0],[0,.008,0],[0,0,.298]],gv,gv+2,gv+6)}
   var vao=gl.createVertexArray();gl.bindVertexArray(vao);function bf(t,d){var b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW)}
   bf(gl.ARRAY_BUFFER,new Float32Array(P));var l1=gl.getAttribLocation(S.pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);
   bf(gl.ARRAY_BUFFER,new Uint8Array(C));var l2=gl.getAttribLocation(S.pr,'aCol');gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);
   bf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I));gl.bindVertexArray(null);return{vao:vao,n:I.length}}catch(e){return null}}
  window.bbFieldReset=function(){FMESH=undefined};
  /* the middle of a model: the box around every vertex it draws (the lift parts that are lowered in the preview are left out) */
  function mid(pos,col,idx){var x0=9,x1=-9,y0=9,y1=-9,z0=9,z1=-9,seen=new Uint8Array(pos.length/3);for(var i=0;i<idx.length;i++){var v=idx[i];if(seen[v])continue;seen[v]=1;var a=col[v*4+3];if(a===94||a===98)continue;var x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
   return x1<x0?null:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2]}
  function mPl(m,k,h,a){var f=window.BBSIM&&BBSIM.plt;if(f&&f(m,k)){h[a]=30;h[a+1]=84;h[a+2]=220}return h}/* number plates: blue in the menu (your alliance colour) */function buildM(GX,M){try{var bin=atob(GX.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(mPl(M,k,[u8[o+1],u8[o+2],u8[o+3],nv,nf,u8[o]],0));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[3];i++){pos[vi*3]=dv.getInt16(o,true)/GX.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GX.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GX.q;col[vi*4]=h[0];col[vi*4+1]=h[1];col[vi*4+2]=h[2];col[vi*4+3]=h[5]===1?255:h[5];o+=6;vi++}}var fi=0,base=0,gfi=null;for(k=0;k<ni;k++){if(GX.glass>0&&k===GX.glass)gfi=fi;var h2=H[k];for(i=0;i<h2[4]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[3]}var vao=gl.createVertexArray();gl.bindVertexArray(vao);function bf(t,d){var b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW)}bf(gl.ARRAY_BUFFER,pos);var l1=gl.getAttribLocation(S.pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);bf(gl.ARRAY_BUFFER,col);var l2=gl.getAttribLocation(S.pr,'aCol');gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);bf(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bindVertexArray(null);return{vao:vao,n:NF*3,gl:gfi,c:mid(pos,col,idx)}}catch(e){return null}}
  cv.addEventListener('pointerdown',function(e){drag={x:e.clientX,a:ang};try{cv.setPointerCapture(e.pointerId)}catch(x){}});
  cv.addEventListener('pointermove',function(e){if(drag)ang=drag.a+(e.clientX-drag.x)*.01});
  ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drag=null})});
  var tried=false;
  return{start:function(){if(!tried){tried=true;try{init()}catch(x){S=null;try{console.warn('Robot preview needs WebGL2:',x&&x.message)}catch(y){}}}if(!raf){last=0;raf=requestAnimationFrame(frame)}},stop:function(){if(raf)cancelAnimationFrame(raf);raf=0}};
 })();


 open('main');
 /* a link can open the menu on another screen, e.g. ?go=games (from the Into the Deep menu) */
 try{var GO=new URLSearchParams(location.search).get('go');if(GO&&M.querySelector('.bbscr[data-s="'+GO.replace(/[^a-z]/g,'')+'"]'))show(GO)}catch(x){}
})();
