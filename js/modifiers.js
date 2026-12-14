/* MODIFIERS: change how a match plays. Match settings (and New lobby online) -> Modifiers.
   - Balls on the field: fewer or more yellow pollen than the real field has.
   - Penalties: off = no fouls, warnings or cards.
   - Modded robot: your own robot's drive speed (up to 1500 rpm), turn speed, fire rate (balls per second)
     and shoot-on-the-move % (how often a shot taken while moving still goes where it's aimed).
   The settings live in window.BB_MODS (sim.js reads them); a match with any modifier on doesn't go on the leaderboard.
   Saved in this browser (bb_mods). */
(function(){
 function $(i){return document.getElementById(i)}
 var DEF=(window.BBSIM&&BBSIM.modDefaults)?BBSIM.modDefaults():{pollen:60,turn:81,bots:[{drive:500,turn:81,bps:12.5,sotm:100},{drive:500,turn:81,bps:3.1,sotm:100},{drive:500,turn:81,bps:.8,sotm:40},{drive:500,turn:81,bps:57,sotm:100},{drive:500,turn:81,bps:40,sotm:100},{drive:500,turn:81,bps:3.7,sotm:100},{drive:500,turn:81,bps:5,sotm:100}]};
 var NAMES=['35858 Bubblebee','35857 Bubbleworks','118 Everybot','36077 Supernova','11329 ICE Robotics','22242 Murphy\u2019s Law','19705 Vespa','28333 Alpha Lab','22261 Hornet Blue','12808 RevAmped','39607 owobotics','19450 Splitbot'];
 /* each bar: label, unit, range and the step of one arrow click */
 var BARS={balls:{l:'Balls on the field',u:'pollen',min:0,max:Math.max(30,DEF.pollen*3),step:Math.max(1,Math.round(DEF.pollen/12)),dp:0},
  drive:{l:'Drive speed',u:'rpm',min:100,max:1500,step:25,dp:0},
  turn:{l:'Turn speed',u:'rpm',min:20,max:300,step:5,dp:0},
  bps:{l:'Fire rate',u:'bps',min:.5,max:60,step:.5,dp:1},
  sotm:{l:'Shoot on the move',u:'%',min:0,max:100,step:5,dp:0}};
 var M={balls:null,nopen:false,bot:false,brk:false,stats:{}};
 try{var sv=JSON.parse(localStorage.getItem('bb_mods')||'null');if(sv){M.balls=sv.balls==null?null:+sv.balls;M.nopen=!!sv.nopen;M.bot=!!sv.bot;M.brk=!!sv.brk;M.stats=sv.stats||{}}}catch(x){}
 window.BB_MODS=M;
 function robot(){var r=$('bbRobot');var v=r?+r.value:0;return v>=0&&v<=6?v:0}
 function stats(m){var d=DEF.bots[m],s=M.stats[m]||{};return{drive:s.drive!=null?s.drive:d.drive,turn:s.turn!=null?s.turn:d.turn,bps:s.bps!=null?s.bps:d.bps,sotm:s.sotm!=null?s.sotm:d.sotm}}
 /* M.full: the stats sim.js uses for the modded robot, complete for every robot (your changes over the normal stats) */
 function publish(){var st={};for(var m=0;m<7;m++)st[m]=stats(m);M.full=st}
 function ballsOn(){return M.balls!=null&&M.balls!==DEF.pollen}
 window.bbModsActive=function(){return ballsOn()||M.nopen||M.bot||M.brk};
 function summary(){var o=[];if(ballsOn())o.push(M.balls+' balls');if(M.nopen)o.push('no penalties');if(M.bot)o.push('modded robot');if(M.brk)o.push('breakdowns');return o.length?o.join(' · ')+' · not on the leaderboard':'Off'}
 function save(){publish();try{localStorage.setItem('bb_mods',JSON.stringify({balls:M.balls,nopen:M.nopen,bot:M.bot,brk:M.brk,stats:M.stats}))}catch(x){}[].slice.call(document.querySelectorAll('.bbModsSub')).forEach(function(e){e.textContent=summary()})}
 var scr=document.querySelector('[data-s="mods"]');
 function fmt(k,v){var b=BARS[k];return (b.dp?v.toFixed(b.dp):Math.round(v))+' '+b.u}
 function valOf(k){return k==='balls'?(M.balls==null?DEF.pollen:M.balls):stats(robot())[k]}
 function defOf(k){return k==='balls'?DEF.pollen:DEF.bots[robot()][k]}
 function setVal(k,v){var b=BARS[k];v=Math.max(b.min,Math.min(b.max,Math.round(v/b.step)*b.step));v=+v.toFixed(2);
  if(k==='balls')M.balls=v===DEF.pollen?null:v;else{var m=robot();M.stats[m]=M.stats[m]||{};M.stats[m][k]=v}save();drawBar(k)}
 function drawBar(k){var el=scr&&scr.querySelector('.mdbar[data-k="'+k+'"]');if(!el)return;var b=BARS[k],v=valOf(k),d=defOf(k),f=(v-b.min)/(b.max-b.min),fd=(d-b.min)/(b.max-b.min);
  if(!el.firstChild){el.innerHTML='<div class="mdbt"><span>'+b.l+'</span><b></b></div><div class="mdbr"><button type="button" class="mda" data-d="-1" aria-label="Less '+b.l.toLowerCase()+'">&lsaquo;</button><div class="mdtrack" role="slider" tabindex="0" aria-label="'+b.l+'"><i class="mdfill"></i><i class="mddef" title="Normal"></i></div><button type="button" class="mda" data-d="1" aria-label="More '+b.l.toLowerCase()+'">&rsaquo;</button></div>';
   var tr=el.querySelector('.mdtrack');
   function at(e){var r=tr.getBoundingClientRect();setVal(k,b.min+Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*(b.max-b.min))}
   tr.addEventListener('pointerdown',function(e){e.preventDefault();try{tr.setPointerCapture(e.pointerId)}catch(x){}tr.focus();at(e);function mv(ev){at(ev)}function up(){tr.removeEventListener('pointermove',mv);tr.removeEventListener('pointerup',up);tr.removeEventListener('pointercancel',up)}tr.addEventListener('pointermove',mv);tr.addEventListener('pointerup',up);tr.addEventListener('pointercancel',up)});
   tr.addEventListener('keydown',function(e){var s=e.key==='ArrowRight'||e.key==='ArrowUp'?1:e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:0;if(e.key==='Home'){setVal(k,b.min)}else if(e.key==='End'){setVal(k,b.max)}else if(s){setVal(k,valOf(k)+s*b.step)}else return;e.preventDefault();e.stopPropagation()});
   el.querySelectorAll('.mda').forEach(function(a){a.addEventListener('click',function(){setVal(k,valOf(k)+(+a.dataset.d)*b.step)})})}
  el.querySelector('.mdbt b').textContent=fmt(k,v);el.classList.toggle('up',v>d+1e-9);el.classList.toggle('down',v<d-1e-9);
  el.querySelector('.mdfill').style.width=(f*100)+'%';el.querySelector('.mddef').style.left=(fd*100)+'%';
  var tr2=el.querySelector('.mdtrack');tr2.setAttribute('aria-valuemin',b.min);tr2.setAttribute('aria-valuemax',b.max);tr2.setAttribute('aria-valuenow',v);tr2.setAttribute('aria-valuetext',fmt(k,v)+(Math.abs(v-d)<1e-9?' (normal)':', normal is '+fmt(k,d)))}
 function drawTog(){[].slice.call(scr.querySelectorAll('[data-mt]')).forEach(function(g){var on=!!M[g.dataset.mt];[].slice.call(g.children).forEach(function(b){b.classList.toggle('on',(b.dataset.v==='1')===on)})});$('mdStats').hidden=!M.bot}
 function draw(){if(!scr)return;$('mdBot').textContent=NAMES[robot()];drawTog();Object.keys(BARS).forEach(drawBar)}
 if(scr){
  scr.addEventListener('click',function(e){var b=e.target.closest('[data-mt] button');if(!b)return;M[b.parentNode.dataset.mt]=b.dataset.v==='1';save();draw()});
  $('mdRevert').addEventListener('click',function(){delete M.stats[robot()];save();draw()});
  $('mdOff').addEventListener('click',function(){M.balls=null;M.nopen=false;M.bot=false;M.brk=false;save();draw()});
  $('mdBack').addEventListener('click',function(){if(window.bbMenuBack)bbMenuBack()});
  new MutationObserver(function(){if(scr.classList.contains('on'))draw()}).observe(scr,{attributes:true,attributeFilter:['class']});
  var rs=$('bbRobot');if(rs)rs.addEventListener('change',function(){if(scr.classList.contains('on'))draw()})}
 save();
})();
