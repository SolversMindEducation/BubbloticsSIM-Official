/* ROBOT CARDS: wherever you choose a robot (match settings, events, season, online lobbies and events), the choice is a row of robot cards instead of a drop-down */
(function(){var RB=[['35858','Bubblebee','Bubblotics \u00b7 FTC'],['35857','Bubbleworks','FTC'],['118','Everybot','Robonauts \u00b7 FRC'],['36077','Supernova','FTC'],['11329','ICE Robotics','FTC'],['22242','Murphy\u2019s Law','Alpha Dogs Omega \u00b7 FTC'],['19705','Vespa','WXYZ \u00b7 FTC'],['28333','Alpha Lab','FTC'],['22261','Hornet Blue','FTC'],['12808','RevAmped','RevAmped Robotics \u00b7 FTC'],['39607','owobotics','FTC'],['19450','Splitbot','FTC']];
 /* PACKS: robots come in packs. You pick a pack first (its card has room for a cover image), then a robot from it; "Packs" goes back */
 var PACKS=[{n:'Canadian Pack',r:[5,1,0,3,7]},{n:'Indiana Pack',r:[4]},{n:'Chinese Pack',r:[6]},{n:'Texas Pack',r:[2,10]},{n:'New Jersey Pack',r:[8]},{n:'Oregon Pack',r:[9]},{n:'Australia Pack',r:[11],dev:1}];/* Oregon Pack (12808) is developer-only: hidden unless a developer is signed in, and only where the list offers it (not online) */
 function packOf(v){for(var k=0;k<PACKS.length;k++)if(PACKS[k].r.indexOf(+v)>=0)return k;return 0}
 function build(sel,box){if(box.dataset.pack==null)box.dataset.pack='';draw(sel,box)}
 function draw(sel,box){box.innerHTML='';var pk=box.dataset.pack;box.classList.toggle('packs',pk==='');if(box.closest&&box.closest('#bbStrip')){var mn=document.getElementById('bbmenu');if(mn)mn.classList.toggle('packpick',pk==='')}/* while choosing a pack, match settings step aside and the packs get the whole width */
  if(pk===''){PACKS.forEach(function(P,k){if(P.dev&&!sel.querySelector('option[value="'+P.r[0]+'"]'))return;var c=document.createElement('button');c.type='button';c.className='rpack';c.dataset.k=String(k);if(P.dev)c.setAttribute('data-dev','');
    c.innerHTML='<span class="rpimg" aria-hidden="true"></span><b>'+P.n+'</b><small>'+P.r.map(function(i){return RB[i][0]}).join(' · ')+'</small><em>'+P.r.length+' robot'+(P.r.length>1?'s':'')+'</em>';
    c.setAttribute('aria-label',P.n+': '+P.r.map(function(i){return RB[i][0]+' '+RB[i][1]}).join(', '));
    c.addEventListener('click',function(){box.dataset.pack=String(k);draw(sel,box)});box.appendChild(c)});sync(sel,box);return}
  var P=PACKS[+pk],h=document.createElement('div');h.className='rphead';h.innerHTML='<button type="button" class="rpback">‹ Packs</button><span>'+P.n+'</span>';
  h.firstChild.addEventListener('click',function(){box.dataset.pack='';draw(sel,box)});box.appendChild(h);
  P.r.forEach(function(i){var r=RB[i],b=document.createElement('button');b.type='button';b.className='rcard';b.dataset.v=String(i);b.innerHTML='<b>'+r[0]+'</b>'+r[1]+'<small>'+r[2]+'</small>';b.setAttribute('aria-label',r[0]+' '+r[1]);
   b.addEventListener('click',function(){if(sel.disabled)return;sel.value=String(i);sel.dispatchEvent(new Event('change',{bubbles:true}));sync(sel,box)});box.appendChild(b)});sync(sel,box)}
 function sync(sel,box){var cur=packOf(sel.value);[].slice.call(box.querySelectorAll('.rcard')).forEach(function(b){b.classList.toggle('on',b.dataset.v===String(sel.value));b.disabled=!!sel.disabled});
  [].slice.call(box.querySelectorAll('.rpack')).forEach(function(c){c.classList.toggle('on',+c.dataset.k===cur)})}/* the pack holding your robot is highlighted */
 var IDS=['esRobot','snRob','ocRobot','olRobot','otRobot'];
 function scan(){var mb=document.querySelector('.rcards[data-sel="bbRobot"]'),ms=document.getElementById('bbRobot');if(mb&&ms){if(!mb.children.length)build(ms,mb);else sync(ms,mb)}
  IDS.forEach(function(id){var s=document.getElementById(id);if(!s)return;var row=s.closest('label,.bbrow')||s.parentNode;if(!s._strip){var st=document.createElement('div');st.className='rstrip';st.innerHTML='<div class="rsh"><span class="rlab">Your robot</span></div><div class="rcards"></div>';row.parentNode.insertBefore(st,row.nextSibling);row.style.display='none';s._strip=st.lastChild;build(s,s._strip)}else sync(s,s._strip)})}
 setInterval(function(){scan();var s=document.getElementById('bbStrip'),mn=document.getElementById('bbmenu');if(s&&mn&&mn.classList.contains('cfgmode')&&s.offsetHeight)mn.style.setProperty('--stripH',s.offsetHeight+'px')},400);scan();
 /* match settings: camera and spawnpoint */
 var cam=document.getElementById('bbCamSel');if(cam){try{cam.value=localStorage.getItem('bb_cam')||'0'}catch(x){}cam.addEventListener('change',function(){try{localStorage.setItem('bb_cam',cam.value)}catch(x){}})}
 var sp=document.getElementById('bbSpawnBtn'),cf=document.getElementById('bbCfg');if(sp&&cf)sp.addEventListener('click',function(){var on=cf.classList.toggle('showmap');sp.classList.toggle('on',on);sp.textContent=on?'Done':'Customize';if(!on&&window.bbFieldReset)bbFieldReset()});
 var MN=document.getElementById('bbmenu'),pvKey='';function pvSync(force){if(!window.BBSIM||!BBSIM.preview)return;var rs=document.getElementById('bbRobot'),mdl=rs?+rs.value||0:0,sx=.6;try{var sv=JSON.parse(localStorage.getItem('bb_start3')||'null');if(sv&&typeof sv.x==='number')sx=sv.x}catch(x){}var cv2=cam?+cam.value||0:0,key=mdl+':'+sx+':'+cv2;
   if(force||key!==pvKey){pvKey=key;BBSIM.setModel(mdl);if(BBSIM.setTeam)BBSIM.setTeam('b');BBSIM.setStart(sx,-1.587,-Math.PI/2);window.BB_RANKED=false;BBSIM.restart();BBSIM.cam(cv2)}BBSIM.preview(1,0)}
 /* (the live game picture is no longer used here: the Match Settings view shows the robot in its bubble) */
 var stb=document.getElementById('bbStart');if(stb)stb.addEventListener('click',function(){setTimeout(function(){if(window.BBSIM&&BBSIM.cam&&cam)BBSIM.cam(+cam.value||0)},300)});
})();
