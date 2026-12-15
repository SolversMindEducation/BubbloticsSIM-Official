/* LEADERBOARD: the top 10 singleplayer scores for each match mode and robot, stored in Supabase (set it up once with supabase/leaderboard.sql).
   - Main menu -> Leaderboard shows a board: the top 3 on a podium, then 4th to 10th.
   - After a singleplayer match from the menu (not events, season or online), if your alliance's score makes the top 10
     of that mode and robot, you are asked for your name. Each name is on a board once, with its best score:
     a lower score never replaces a higher one (the database checks this too, in submit_score).
   - It uses the same Supabase connection as the play counter (window.bbSupabase from js/stats.js).
   - Only signed-in players can save a score (submit_score refuses guests). A guest who makes the top 10 is offered Sign in;
     the score waits in localStorage (bb_lbpend, for an hour) and the name box comes back once they are signed in. */
(function(){
 var MODES={solo:'Solo','2v0':'2v0 · you + 1 AI partner'},
     BOTS={'35858':'Bubblebee','35857':'Bubbleworks','118':'Everybot','36077':'Supernova','11329':'ICE Robotics','22242':'Murphy\u2019s Law','19705':'Vespa','28333':'Alpha Lab','22261':'Hornet Blue','12808':'RevAmped','39607':'owobotics','19450':'Splitbot'},NAMEOK=/^[A-Za-z0-9 _.\-]{1,20}$/;
 function $(i){return document.getElementById(i)}
 function esc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function clean(n){return String(n||'').replace(/\s+/g,' ').trim()}
 function myName(){try{return localStorage.getItem('bb_lbname')||''}catch(x){return''}}
 function ord(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])}

 /* NAME FILTER: the same check the database does (name_is_bad in supabase/leaderboard.sql), so a rude name is refused straight away
    and never shown even if one got onto the board. The database is what really enforces it. */
 var BADC=["fuck", "fuk", "phuck", "shit", "shyt", "cunt", "bitch", "bastard", "asshole", "arsehole", "nigger", "nigga", "nigg", "faggot", "retard", "whore", "slut", "penis", "vagina", "porn", "rapist", "pussy", "twat", "wank", "jizz", "boob", "dildo", "nazi", "hitler", "kkk", "kike", "tranny", "molest", "pedophile", "paedophile", "killyourself", "motherf", "bollock", "bellend", "piss", "milf", "hentai", "xxx", "cumshot", "blowjob", "handjob", "dickhead", "cocksuck", "titties", "schlong", "skank", "buttplug"],BADW=["ass", "arse", "anus", "dick", "cock", "cum", "tit", "tits", "sex", "rape", "fag", "fags", "spic", "chink", "coon", "dyke", "homo", "negro", "prick", "kys", "stfu", "wtf", "fck", "btch", "hoe", "hoes", "pedo", "nonce", "smd", "dumbass", "jackass"];
 function sq(t){return t.replace(/(.)\1+/g,'$1')}
 function badName(n){var s=String(n||'').toLowerCase().replace(/[0134578@$!|]/g,function(c){return'oieastbasii'.charAt('0134578@$!|'.indexOf(c))}),letters=s.replace(/[^a-z]/g,''),squ=sq(letters),words=s.replace(/[^a-z]+/g,' ').trim().split(' '),sw=words.map(sq);
  return BADC.some(function(w){return letters.indexOf(w)>=0||(sq(w).length>=4&&squ.indexOf(sq(w))>=0)})||BADW.some(function(w){return words.indexOf(w)>=0||(sq(w).length>=3&&sw.indexOf(sq(w))>=0)||letters===w})}

 /* ---- talking to Supabase ---- */
 function api(){if(!window.bbSupabase)return Promise.reject(new Error('setup'));return bbSupabase.then(function(c){return{base:c.url.replace(/\/+$/,'')+'/rest/v1',h:{apikey:c.key,Authorization:'Bearer '+c.key,'Content-Type':'application/json'}}},function(){throw new Error('setup')})}
 function top(board){return api().then(function(A){return fetch(A.base+'/leaderboard?select=name,score,updated_at&board=eq.'+encodeURIComponent(board)+'&order=score.desc,updated_at.asc&limit=15',{headers:A.h,cache:'no-store'})}).then(function(r){if(!r.ok)throw new Error(r.status===404?'setup':'load');return r.json()}).then(function(rows){return rows.filter(function(x){return !badName(x.name)}).slice(0,10)})}/* fetch a few extra so hiding a blocked name still leaves 10 */
 /* the signed-in player's access token: from the account (js/account.js), or straight from Supabase's saved session; '' for guests */
 function tok(){if(window.bbAccount&&bbAccount.token)return bbAccount.token();try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){var j=JSON.parse(localStorage.getItem(k)),s=j&&(j.access_token?j:j.currentSession);if(s&&s.access_token&&(!s.expires_at||s.expires_at*1000>Date.now()+30000))return Promise.resolve(s.access_token)}}}catch(x){}return Promise.resolve('')}
 function submit(board,name,score){return Promise.all([api(),tok()]).then(function(x){var A=x[0],t=x[1];if(!t)throw new Error('signin');var h={};for(var k in A.h)h[k]=A.h[k];h.Authorization='Bearer '+t;return fetch(A.base+'/rpc/submit_score',{method:'POST',headers:h,body:JSON.stringify({p_board:board,p_name:name,p_score:score})})}).then(function(r){return r.json().catch(function(){return null}).then(function(j){if(!r.ok)throw new Error((j&&j.message)||'save');return Array.isArray(j)?j[0]:j})})}

 /* ---- the Leaderboard screen ---- */
 var cur={m:'solo',r:'35858'};try{var sv=JSON.parse(localStorage.getItem('bb_lbview')||'null');if(sv&&MODES[sv.m]&&BOTS[sv.r])cur=sv}catch(x){}
 var scr=document.querySelector('[data-s="leaderboard"]'),req=0;
 function tabs(){[].slice.call(document.querySelectorAll('#lbModes button')).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===cur.m)});[].slice.call(document.querySelectorAll('#lbBots button')).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.r===cur.r)});
  $('lbTitle').textContent=MODES[cur.m];$('lbSub').textContent=cur.r+' '+BOTS[cur.r]}
 function render(rows){var me=clean(myName()).toLowerCase(),P=$('lbPod'),L=$('lbRows');
  function card(i){var x=rows[i],cls='lbcard p'+(i+1)+(x&&clean(x.name).toLowerCase()===me?' me':'');return '<div class="'+cls+'"><span class="lbplace">'+(i+1)+'<sup>'+ord(i+1).slice(-2)+'</sup></span><b class="lbname">'+(x?esc(x.name):'—')+'</b><span class="lbscore">'+(x?x.score:'')+'</span></div>'}
  P.innerHTML=rows.length?card(1)+card(0)+card(2):'';/* 2nd, 1st, 3rd: 1st in the middle */
  L.innerHTML=rows.slice(3).map(function(x,k){return '<li'+(clean(x.name).toLowerCase()===me?' class="me"':'')+'><span class="n">'+(k+4)+'</span><span class="d">'+esc(x.name)+'</span><span class="s">'+x.score+'</span></li>'}).join('');
  $('lbCols').hidden=rows.length<4;
  $('lbNote').textContent=rows.length?'':'No scores yet. Play a singleplayer match with '+cur.r+' in '+(cur.m==='solo'?'Solo':cur.m)+' to be the first!'}
 function load(){if(!scr)return;tabs();var my=++req;$('lbNote').textContent='Loading…';
  top(cur.m+':'+cur.r).then(function(rows){if(my===req)render(rows)},function(e){if(my!==req)return;$('lbPod').innerHTML='';$('lbRows').innerHTML='';$('lbCols').hidden=true;$('lbNote').textContent=e.message==='setup'?'The leaderboard isn’t set up yet.':'Couldn’t load the leaderboard. Check your connection and try again.'})}
 if(scr){
  $('lbModes').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;cur.m=b.dataset.m;save();load()});
  $('lbBots').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;cur.r=b.dataset.r;save();load()});
  new MutationObserver(function(){if(scr.classList.contains('on'))load()}).observe(scr,{attributes:true,attributeFilter:['class']})}
 function save(){try{localStorage.setItem('bb_lbview',JSON.stringify(cur))}catch(x){}}

 /* ---- after a match: ask for a name when the score makes the top 10 ---- */
 var D=$('lbAsk'),F=$('lbAskF'),IN=$('lbAskN'),ER=$('lbAskE'),pend=null;
 function closeAsk(){D.hidden=true;window.BB_LBASK=false;pend=null;var a=$('rsAgain');if(a&&!$('bbres').hidden)try{a.focus({preventScroll:true})}catch(x){}}
 function ask(board,score,rank){pend={board:board,score:score};$('lbAskS').textContent=score;var bd=board.split(':');$('lbAskSub').textContent=ord(rank)+' on '+(bd[0]==='solo'?'Solo':bd[0])+' · '+bd[1]+' '+BOTS[bd[1]];
  var guest=!signedIn();D.classList.toggle('guest',guest);var nm=myName()||(window.bbAccount&&bbAccount.name?bbAccount.name():'');IN.value=badName(nm)?'':nm;ER.textContent=guest?'You need an account to get your spot on the leaderboard.':'';$('lbAskOk').disabled=false;$('lbAskSkip').disabled=false;$('lbAskOk').textContent=guest?'Sign in to save':'Save';D.hidden=false;window.BB_LBASK=true;setTimeout(function(){try{(guest?$('lbAskOk'):IN).focus();if(!guest)IN.select()}catch(x){}},30)}
 function signedIn(){if(window.bbAccount&&bbAccount.signedIn)return bbAccount.signedIn();try{for(var i=0;i<localStorage.length;i++)if(/^sb-.*-auth-token$/.test(localStorage.key(i)))return true}catch(x){}return false}
 /* a guest's score waits here while they sign in (signing in can leave the page and come back) */
 function keepPend(p,rank){try{localStorage.setItem('bb_lbpend',JSON.stringify({board:p.board,score:p.score,rank:rank,at:Date.now()}))}catch(x){}}
 function takePend(){try{var p=JSON.parse(localStorage.getItem('bb_lbpend')||'null');localStorage.removeItem('bb_lbpend');return p&&Date.now()-p.at<36e5?p:null}catch(x){return null}}
 window.addEventListener('bbacct',function(){if(!D||!signedIn())return;var p=takePend();if(p)check(p.board,p.score)});
 if(D){
  F.addEventListener('submit',function(e){e.preventDefault();if(!pend)return;
   if(!signedIn()){var gp=pend;keepPend(gp,0);closeAsk();if(window.bbAccount&&bbAccount.open)bbAccount.open();else location.href='/#account';return}
   var n=clean(IN.value);
   if(!NAMEOK.test(n)){ER.textContent='Use 1 to 20 letters, numbers, spaces, _ . or -';IN.focus();return}
   if(badName(n)){ER.textContent='That name isn’t allowed. Please pick another one.';IN.focus();IN.select();return}
   var p=pend;$('lbAskOk').disabled=true;$('lbAskSkip').disabled=true;$('lbAskOk').textContent='Saving…';ER.textContent='';
   submit(p.board,n,p.score).then(function(r){try{localStorage.setItem('bb_lbname',n)}catch(x){}
     ER.textContent=r&&r.improved===false?'Saved. Your best on this board is still '+r.best+'.':'Saved!';$('lbAskOk').textContent='Saved';setTimeout(closeAsk,r&&r.improved===false?1800:700);var bd=p.board.split(':');if(scr&&bd[0]===cur.m&&bd[1]===cur.r&&scr.classList.contains('on'))load()},
    function(e){$('lbAskOk').disabled=false;$('lbAskSkip').disabled=false;$('lbAskOk').textContent='Save';ER.textContent=/taken/.test(e.message)?'That name belongs to another account. Please pick another one.':/signin|sign in/i.test(e.message)?'You need to be signed in to save your score.':/names are/.test(e.message)?'Use 1 to 20 letters, numbers, spaces, _ . or -':/not allowed/.test(e.message)?'That name isn’t allowed. Please pick another one.':'Couldn’t save. Check your connection and try again.'})});
  $('lbAskSkip').addEventListener('click',closeAsk);
  D.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Escape'){e.preventDefault();closeAsk()}})}
 function afterMatch(d){if(!D||!window.BB_RANKED||!d)return;if(window.bbModsActive&&bbModsActive())return;/* modifiers on: not on the leaderboard */
  var st=window.BBSIM&&BBSIM.net&&BBSIM.net.state?BBSIM.net.state():{};if(st.host||st.view||st.spec)return;/* online */
  var SL=d.slots||{b:[0],r:[]},team=(SL.r||[]).indexOf(0)>=0?'r':'b',CD=d.cards||{},dq=!window.bbQualDQ&&(SL[team]||[]).some(function(i){return CD[i]==='R'}),score=dq?0:Math.round(team==='r'?d.red:d.blue);
  if(!(score>=1))return;
  var mode=($('cfgMode')||{}).value||'solo',robot=String((d.nums||{})[0]||'35858');if(!MODES[mode]||!BOTS[robot])return;check(mode+':'+robot,score)}
 function check(board,score){
  top(board).then(function(rows){var me=clean(myName()).toLowerCase(),mine=null,others=rows.filter(function(x){if(me&&clean(x.name).toLowerCase()===me){mine=x;return false}return true});
   if(mine&&score<=mine.score)return;/* not better than your own best */
   if(others.length>=10&&score<=others[9].score)return;/* not in the top 10 */
   if(!mine&&rows.length>=10&&score<=rows[9].score)return;
   var rank=1+others.filter(function(x){return x.score>=score}).length;if(rank>10)return;
   ask(board,score,rank)}).catch(function(){})}
 var orig=window.bbShowResults;if(orig)window.bbShowResults=function(d){var r=orig.apply(this,arguments);try{afterMatch(d)}catch(x){}return r};
})();
