/* ROBOT CARDS: wherever you choose a robot (match settings, events, season, online lobbies and events), the choice is a row of robot cards instead of a drop-down */
(function(){var RB=[['35858','Bubblebee','Bubblotics \u00b7 FTC'],['35857','Bubbleworks','FTC'],['118','Everybot','Robonauts \u00b7 FRC'],['36077','Supernova','FTC'],['11329','ICE Robotics','FTC'],['22242','Omega','Alpha Dogs \u00b7 FTC'],['19705','Plan B','WXYZ \u00b7 FTC']];
 function build(sel,box){box.innerHTML='';RB.forEach(function(r,i){var b=document.createElement('button');b.type='button';b.className='rcard';b.dataset.v=String(i);b.innerHTML='<b>'+r[0]+'</b>'+r[1]+'<small>'+r[2]+'</small>';b.setAttribute('aria-label',r[0]+' '+r[1]);
   b.addEventListener('click',function(){if(sel.disabled)return;sel.value=String(i);sel.dispatchEvent(new Event('change',{bubbles:true}));sync(sel,box)});box.appendChild(b)});sync(sel,box)}
 function sync(sel,box){[].slice.call(box.children).forEach(function(b){b.classList.toggle('on',b.dataset.v===String(sel.value));b.disabled=!!sel.disabled})}
 var IDS=['esRobot','snRob','ocRobot','olRobot','otRobot'];
 function scan(){var mb=document.querySelector('.rcards[data-sel="bbRobot"]'),ms=document.getElementById('bbRobot');if(mb&&ms){if(!mb.children.length)build(ms,mb);else sync(ms,mb)}
  IDS.forEach(function(id){var s=document.getElementById(id);if(!s)return;var row=s.closest('label,.bbrow')||s.parentNode;if(!s._strip){var st=document.createElement('div');st.className='rstrip';st.innerHTML='<div class="rsh"><span class="rlab">Your robot</span></div><div class="rcards"></div>';row.parentNode.insertBefore(st,row.nextSibling);row.style.display='none';s._strip=st.lastChild;build(s,s._strip)}else sync(s,s._strip)})}
 setInterval(function(){scan();var s=document.getElementById('bbStrip'),mn=document.getElementById('bbmenu');if(s&&mn&&mn.classList.contains('cfgmode')&&s.offsetHeight)mn.style.setProperty('--stripH',s.offsetHeight+'px')},400);scan();
 /* match settings: camera and spawnpoint */
 var cam=document.getElementById('bbCamSel');if(cam){try{cam.value=localStorage.getItem('bb_cam')||'0'}catch(x){}cam.addEventListener('change',function(){try{localStorage.setItem('bb_cam',cam.value)}catch(x){}})}
 var sp=document.getElementById('bbSpawnBtn'),cf=document.getElementById('bbCfg');if(sp&&cf)sp.addEventListener('click',function(){var on=cf.classList.toggle('showmap');sp.classList.toggle('on',on);sp.textContent=on?'Done':'Customize';if(!on&&window.bbFieldReset)bbFieldReset()});
 var MN=document.getElementById('bbmenu'),pvKey='';function pvSync(force){if(!window.BBSIM||!BBSIM.preview)return;var rs=document.getElementById('bbRobot'),mdl=rs?+rs.value||0:0,sx=.6;try{var sv=JSON.parse(localStorage.getItem('bb_start3')||'null');if(sv&&typeof sv.x==='number')sx=sv.x}catch(x){}var cv2=cam?+cam.value||0:0,key=mdl+':'+sx+':'+cv2;
   if(force||key!==pvKey){pvKey=key;BBSIM.setModel(mdl);BBSIM.setStart(sx,-1.587,-Math.PI/2);window.BB_RANKED=false;BBSIM.restart();BBSIM.cam(cv2)}BBSIM.preview(1,0)}
 /* (the live game picture is no longer used here: the Match Settings view shows the robot in its bubble) */
 var stb=document.getElementById('bbStart');if(stb)stb.addEventListener('click',function(){setTimeout(function(){if(window.BBSIM&&BBSIM.cam&&cam)BBSIM.cam(+cam.value||0)},300)});
})();
