/* INTO THE DEEP LEADERBOARD: one top-10 board ('itd:11329', team 11329 ICE Robotics) in the same Supabase table as BIOBUZZ's
   (set up with supabase/leaderboard.sql). Same rules: each name is on the board once with its best score, names are 1-20 letters,
   numbers, spaces, _ . or -, and rude names are refused (the same filter as js/leaderboard.js; the database checks it too).
   - itd/index.html: Main menu -> Leaderboard shows the board (the top 3 on a podium, then 4th to 10th).
   - itd/play.html: after a match, if the score makes the top 10, it asks for your name (play.js calls itdLbAfterMatch).
   Supabase comes from ../js/stats.js (window.bbSupabase). */
(function(){
 var BOARD='itd:11329',NAMEOK=/^[A-Za-z0-9 _.\-]{1,20}$/;
 function $(i){return document.getElementById(i)}
 function esc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function clean(n){return String(n||'').replace(/\s+/g,' ').trim()}
 function myName(){try{return localStorage.getItem('bb_lbname')||''}catch(x){return''}}
 function ord(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])}
 /* name filter: the same lists as js/leaderboard.js */
 var BADC=["fuck", "fuk", "phuck", "shit", "shyt", "cunt", "bitch", "bastard", "asshole", "arsehole", "nigger", "nigga", "nigg", "faggot", "retard", "whore", "slut", "penis", "vagina", "porn", "rapist", "pussy", "twat", "wank", "jizz", "boob", "dildo", "nazi", "hitler", "kkk", "kike", "tranny", "molest", "pedophile", "paedophile", "killyourself", "motherf", "bollock", "bellend", "piss", "milf", "hentai", "xxx", "cumshot", "blowjob", "handjob", "dickhead", "cocksuck", "titties", "schlong", "skank", "buttplug"],BADW=["ass", "arse", "anus", "dick", "cock", "cum", "tit", "tits", "sex", "rape", "fag", "fags", "spic", "chink", "coon", "dyke", "homo", "negro", "prick", "kys", "stfu", "wtf", "fck", "btch", "hoe", "hoes", "pedo", "nonce", "smd", "dumbass", "jackass"];
 function sq(t){return t.replace(/(.)\1+/g,'$1')}
 function badName(n){var s=String(n||'').toLowerCase().replace(/[0134578@$!|]/g,function(c){return'oieastbasii'.charAt('0134578@$!|'.indexOf(c))}),letters=s.replace(/[^a-z]/g,''),squ=sq(letters),words=s.replace(/[^a-z]+/g,' ').trim().split(' '),sw=words.map(sq);
  return BADC.some(function(w){return letters.indexOf(w)>=0||(sq(w).length>=4&&squ.indexOf(sq(w))>=0)})||BADW.some(function(w){return words.indexOf(w)>=0||(sq(w).length>=3&&sw.indexOf(sq(w))>=0)||letters===w})}
 function api(){if(!window.bbSupabase)return Promise.reject(new Error('setup'));return bbSupabase.then(function(c){return{base:c.url.replace(/\/+$/,'')+'/rest/v1',h:{apikey:c.key,Authorization:'Bearer '+c.key,'Content-Type':'application/json'}}},function(){throw new Error('setup')})}
 function top(){return api().then(function(A){return fetch(A.base+'/leaderboard?select=name,score,updated_at&board=eq.'+encodeURIComponent(BOARD)+'&order=score.desc,updated_at.asc&limit=15',{headers:A.h,cache:'no-store'})}).then(function(r){if(!r.ok)throw new Error(r.status===404?'setup':'load');return r.json()}).then(function(rows){return rows.filter(function(x){return !badName(x.name)}).slice(0,10)})}
 /* the signed-in player's access token from Supabase's saved session (sign in on the main menu, Account); '' for guests. Only signed-in players can save a score. */
 function tok(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){var j=JSON.parse(localStorage.getItem(k)),s=j&&(j.access_token?j:j.currentSession);if(s&&s.access_token&&(!s.expires_at||s.expires_at*1000>Date.now()+30000))return s.access_token}}}catch(x){}return ''}
 function submit(name,score){return api().then(function(A){var t=tok();if(!t)throw new Error('signin');var h={};for(var k in A.h)h[k]=A.h[k];h.Authorization='Bearer '+t;return fetch(A.base+'/rpc/submit_score',{method:'POST',headers:h,body:JSON.stringify({p_board:BOARD,p_name:name,p_score:score})})}).then(function(r){return r.json().catch(function(){return null}).then(function(j){if(!r.ok)throw new Error((j&&j.message)||'save');return Array.isArray(j)?j[0]:j})})}

 /* ---- the Leaderboard screen (itd/index.html) ---- */
 var scr=document.querySelector('[data-s="leaderboard"]'),req=0;
 function render(rows){var me=clean(myName()).toLowerCase(),P=$('lbPod'),L=$('lbRows');
  function card(i){var x=rows[i],cls='lbcard p'+(i+1)+(x&&clean(x.name).toLowerCase()===me?' me':'');return '<div class="'+cls+'"><span class="lbplace">'+(i+1)+'<sup>'+ord(i+1).slice(-2)+'</sup></span><b class="lbname">'+(x?esc(x.name):'—')+'</b><span class="lbscore">'+(x?x.score:'')+'</span></div>'}
  P.innerHTML=rows.length?card(1)+card(0)+card(2):'';/* 2nd, 1st, 3rd: 1st in the middle */
  L.innerHTML=rows.slice(3).map(function(x,k){return '<li'+(clean(x.name).toLowerCase()===me?' class="me"':'')+'><span class="n">'+(k+4)+'</span><span class="d">'+esc(x.name)+'</span><span class="s">'+x.score+'</span></li>'}).join('');
  $('lbCols').hidden=rows.length<4;$('lbNote').textContent=rows.length?'':'No scores yet. Play a match to be the first!'}
 function load(){if(!scr)return;var my=++req;$('lbNote').textContent='Loading…';
  top().then(function(rows){if(my===req)render(rows)},function(e){if(my!==req)return;$('lbPod').innerHTML='';$('lbRows').innerHTML='';$('lbCols').hidden=true;$('lbNote').textContent=e.message==='setup'?'The leaderboard isn’t set up yet.':'Couldn’t load the leaderboard. Check your connection and try again.'})}
 if(scr)new MutationObserver(function(){if(scr.classList.contains('on'))load()}).observe(scr,{attributes:true,attributeFilter:['class']});

 /* ---- after a match (itd/play.html): ask for a name when the score makes the top 10 ---- */
 var D=null,pend=null;
 function build(){if(D)return;D=document.createElement('div');D.id='lbAsk';D.className='lbask';D.hidden=true;D.setAttribute('role','dialog');D.setAttribute('aria-modal','true');D.setAttribute('aria-labelledby','lbAskT');
  D.innerHTML='<form class="lbaskbox" id="lbAskF" novalidate><p class="lbaskk">New high score</p><h3 id="lbAskT"><b id="lbAskS">0</b> points</h3><p class="lbasksub" id="lbAskSub"></p><label for="lbAskN">Your name on the leaderboard</label><input id="lbAskN" maxlength="20" autocomplete="nickname" spellcheck="false" placeholder="Name"><p class="lbaskerr" id="lbAskE" role="alert"></p><div class="lbaskbtns"><button type="button" id="lbAskSkip">Skip</button><button type="submit" id="lbAskOk">Save</button></div></form>';
  document.body.appendChild(D);var IN=$('lbAskN'),ER=$('lbAskE');
  $('lbAskF').addEventListener('submit',function(e){e.preventDefault();if(!pend)return;var n=clean(IN.value);
   if(!NAMEOK.test(n)){ER.textContent='Use 1 to 20 letters, numbers, spaces, _ . or -';IN.focus();return}
   if(badName(n)){ER.textContent='That name isn’t allowed. Please pick another one.';IN.focus();IN.select();return}
   var p=pend;$('lbAskOk').disabled=true;$('lbAskSkip').disabled=true;$('lbAskOk').textContent='Saving…';ER.textContent='';
   submit(n,p.score).then(function(r){try{localStorage.setItem('bb_lbname',n)}catch(x){}ER.textContent=r&&r.improved===false?'Saved. Your best on this board is still '+r.best+'.':'Saved!';$('lbAskOk').textContent='Saved';setTimeout(close,r&&r.improved===false?1800:700)},
    function(e){$('lbAskOk').disabled=false;$('lbAskSkip').disabled=false;$('lbAskOk').textContent='Save';ER.textContent=/taken/.test(e.message)?'That name belongs to another account. Please pick another one.':/signin|sign in/i.test(e.message)?'You need an account: sign in on the main menu (Account), then try again.':/names are/.test(e.message)?'Use 1 to 20 letters, numbers, spaces, _ . or -':/not allowed/.test(e.message)?'That name isn’t allowed. Please pick another one.':/unknown board/.test(e.message)?'The Into the Deep leaderboard isn’t set up yet.':'Couldn’t save. Check your connection and try again.'})});
  $('lbAskSkip').addEventListener('click',close);
  D.addEventListener('keydown',function(e){e.stopPropagation();/* typing a name must not drive the game (R restarts it) */if(e.key==='Escape'){e.preventDefault();close()}})}
 function close(){if(D)D.hidden=true;pend=null;var a=$('again');if(a)try{a.focus({preventScroll:true})}catch(x){}}
 function ask(score,rank){build();pend={score:score};$('lbAskS').textContent=score;$('lbAskSub').textContent=ord(rank)+' on Into the Deep · 11329 ICE Robotics';var IN=$('lbAskN');
  IN.value=badName(myName())?'':myName();$('lbAskE').textContent='';$('lbAskOk').disabled=false;$('lbAskSkip').disabled=false;$('lbAskOk').textContent='Save';D.hidden=false;setTimeout(function(){try{IN.focus();IN.select()}catch(x){}},30)}
 window.itdLbAfterMatch=function(score){score=Math.round(score);if(!(score>=1))return;
  top().then(function(rows){var me=clean(myName()).toLowerCase(),mine=null,others=rows.filter(function(x){if(me&&clean(x.name).toLowerCase()===me){mine=x;return false}return true});
   if(mine&&score<=mine.score)return;/* not better than your own best */
   if(others.length>=10&&score<=others[9].score)return;/* not in the top 10 */
   var rank=1+others.filter(function(x){return x.score>=score}).length;if(rank>10)return;ask(score,rank)}).catch(function(){})};
})();
