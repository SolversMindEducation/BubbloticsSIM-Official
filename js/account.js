/* ACCOUNTS: sign in with Discord or Google (Supabase Auth), a profile page with your stats, and roles.
   - Every match you finish while signed in is saved (supabase/accounts.sql: match_stats); the profile is built from those.
   - Roles: player, beta (beta tester), developer. Developers can set or remove anyone's leaderboard score and change roles.
     Beta testers and developers can open Into the Deep (api/itd-pass.js gives the browser a signed pass the site checks).
   - Setup (once): run supabase/accounts.sql, turn on the Discord and Google providers in Supabase (Authentication ->
     Sign In / Providers), add this site's address to Authentication -> URL Configuration, and set ITD_SECRET on Vercel.
   Opened as a file (not from the website) there is no sign-in: the screen says so. */
(function(){
 var M=document.getElementById('bbmenu');if(!M)return;function $(i){return document.getElementById(i)}
 var ROB=[['35858','Bubblebee'],['35857','Bubbleworks'],['118','Everybot'],['36077','Supernova'],['11329','ICE'],['22242','Murphy’s Law'],['19705','Vespa'],['28333','Alpha Lab'],['22261','Hornet Blue'],['12808','RevAmped'],['39607','owobotics'],['19450','Splitbot']],RN={};ROB.forEach(function(r){RN[r[0]]=r[1]});
 var SB=null,USER=null,PROF=null,STATS=[],TAB='profile',STATE='loading',MSG='';
 /* DEVELOPER BUILD. Robots still in development (12808 RevAmped) live in /dev/, which the website only serves to developer accounts
    (middleware.js; everyone else gets a 404). Files marked beta:1 below are released to beta tester accounts too. When a developer signs in, get the signed pass cookie (api/itd-pass.js), then load the
    file; it calls bbDevReady, which shows everything marked data-dev (robot lists, the menu dot, the Oregon Pack). Players never see them. */
 var DEVF=[],devLoading=false;/* beta:1 = released to beta testers too (middleware.js BETADEV lets them load it) */
 window.bbDevReady=function(){window.BB_DEV=true;document.body.classList.add('bbdev');try{window.dispatchEvent(new Event('bbdev'))}catch(x){}};
 function devLoad(){if(devLoading||window.BB_DEV)return;devLoading=true;DEVF.filter(function(d){return PROF&&(PROF.role==='developer'||d.beta)}).forEach(function(d){var f=d.f,s=document.createElement('script');s.src=f+'?v='+(window.BB_VERSION||'');s.onerror=function(){devLoading=false};document.body.appendChild(s)})}
 function devUnlock(){if(!PROF||(PROF.role!=='developer'&&PROF.role!=='beta')||!SB)return;/* developers, and beta testers for the robots released to them */if(window.BB_DEV){document.body.classList.add('bbdev');return}
  if(location.protocol==='file:'){devLoad();return}
  SB.auth.getSession().then(function(r){var tok=r.data&&r.data.session?r.data.session.access_token:'';return fetch('/api/itd-pass',{method:'POST',headers:{Authorization:'Bearer '+tok}})}).then(function(r){if(r.ok)devLoad()}).catch(function(){})}
 function devLock(){document.body.classList.remove('bbdev');window.BB_DEV=false;try{window.dispatchEvent(new Event('bbdev'))}catch(x){}}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 var box=$('acBody'),hb=$('bbAcct');
 /* ---------- connecting ---------- */
 function start(){
  if(window.__acTest){SB=window.__acTest;SB.auth.getSession().then(function(r){USER=r.data.session?r.data.session.user:null;if(USER)loadMe();else{STATE='out';draw()}});return}/* screenshots and tests only */
  if(!/^https?:$/.test(location.protocol)){STATE='file';draw();return}
  if(!window.bbSupabase){STATE='nosetup';draw();return}
  window.bbSupabase.then(function(cfg){return loadLib().then(function(){
    SB=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
    SB.auth.onAuthStateChange(function(ev,s){var u=s?s.user:null;if((u&&u.id)!==(USER&&USER.id)){USER=u;PROF=null;STATS=[];if(USER)loadMe();else{STATE='out';draw()}}});
    return SB.auth.getSession().then(function(r){USER=r.data&&r.data.session?r.data.session.user:null;if(USER)loadMe();else{STATE='out';draw()}})})}).catch(function(){STATE='nosetup';draw()})}
 function loadLib(){if(window.supabase&&window.supabase.createClient)return Promise.resolve();return new Promise(function(ok,no){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
 function loadMe(){STATE='loading';draw();
  Promise.all([SB.from('profiles').select('*').eq('id',USER.id).maybeSingle(),SB.from('match_stats').select('kind,robot,score,opp,won,secs,event,played_at').eq('user_id',USER.id).order('played_at',{ascending:false}).limit(3000)])
   .then(function(r){PROF=r[0].data||{id:USER.id,name:'Player',role:'player',created_at:USER.created_at};STATS=r[1].data||[];STATE='in';draw();devUnlock()},function(){STATE='error';MSG='Could not load your account.';draw()})}
 /* ---------- signing in and out ---------- */
 function signIn(provider){if(!SB)return;MSG='';SB.auth.signInWithOAuth({provider:provider,options:{redirectTo:location.origin+location.pathname+'#account'}}).then(function(r){if(r.error){MSG=r.error.message;draw()}})}
 function signOut(){if(SB)SB.auth.signOut().then(function(){devLock();USER=null;PROF=null;STATS=[];STATE='out';TAB='profile';draw()})}
 /* ---------- after each match: save it ---------- */
 var orig=window.bbShowResults;if(orig)window.bbShowResults=function(d){var r=orig.apply(this,arguments);try{record(d)}catch(x){}return r};
 function record(d){if(!SB||!USER||!PROF||!d)return;var SL=d.slots||{b:[0],r:[]},team=(SL.r||[]).indexOf(0)>=0?'r':'b',me=Math.round(team==='r'?d.red:d.blue),op=Math.round(team==='r'?d.blue:d.red);
  var st=window.BBSIM&&BBSIM.net&&BBSIM.net.state?BBSIM.net.state():{},ev=$('bbev'),inEv=ev&&!ev.hidden,sn=$('bbsn'),inSn=sn&&!sn.hidden;
  var kind=st.host||st.view?'online':inSn?'season':inEv?'event':(($('cfgMode')||{}).value||'solo');if(['solo','2v0','1v1','1v2','2v1','2v2','online','event','season'].indexOf(kind)<0)kind='solo';
  if(st.spec)return;/* only watching */
  var robot=String((d.nums||{})[0]||'35858'),evn=inEv?(($('evTitle')||{}).textContent||'').slice(0,60):null,solo=kind==='solo'||kind==='2v0';
  var row={user_id:USER.id,kind:kind,robot:robot,score:Math.max(0,Math.min(5000,me||0)),opp:solo?0:Math.max(0,Math.min(5000,op||0)),won:solo?null:me>op,secs:150,event:evn};
  SB.from('match_stats').insert(row).then(function(r){if(!r.error){STATS.unshift(Object.assign({played_at:new Date().toISOString()},row));if(STATE==='in')draw()}})}
 /* ---------- numbers for the profile ---------- */
 function sums(){var S={n:STATS.length,secs:0,w:0,g:0,events:{},bots:{},best:{},kinds:{},on:{w:0,l:0},sum:0};
  STATS.forEach(function(m){S.secs+=m.secs||0;S.sum+=m.score;if(m.won!=null){S.g++;if(m.won)S.w++}if(m.event)S.events[m.event]=1;S.bots[m.robot]=(S.bots[m.robot]||0)+1;
   if(!S.best[m.robot]||m.score>S.best[m.robot].score)S.best[m.robot]=m;var k=m.kind==='online'?'online':(m.kind==='event'||m.kind==='season')?'event':'single';S.kinds[k]=(S.kinds[k]||0)+1;if(m.kind==='online'&&m.won!=null){if(m.won)S.on.w++;else S.on.l++}});
  var fav=Object.keys(S.bots).sort(function(a,b){return S.bots[b]-S.bots[a]})[0];S.fav=fav;var bb=Object.keys(S.best).map(function(k){return S.best[k]}).sort(function(a,b){return b.score-a.score});S.top=bb;return S}
 function when(s){try{return new Date(s).toLocaleDateString(undefined,{month:'long',year:'numeric'})}catch(x){return''}}
 /* ---------- drawing ---------- */
 var RL={developer:'Developer',beta:'Beta tester',player:'Player'};
 /* small role mark shown next to a name: a wrench for developers, a flask for beta testers */
 function badge(role,big){if(role!=='developer'&&role!=='beta')return'';var ic=role==='developer'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.7 19 13.6 9.9a6 6 0 0 0-7.9-7.7l3.9 3.9-2.8 2.8L2.9 5A6 6 0 0 0 10.6 13l9.1 9.1a1 1 0 0 0 1.4 0l1.6-1.6a1 1 0 0 0 0-1.4Z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 2h6v2h-1v5.2l5.6 9.7A2 2 0 0 1 17.9 22H6.1a2 2 0 0 1-1.7-3.1L10 9.2V4H9V2Zm-.6 13h7.2l-2.6-4.5V4h-2v6.5L8.4 15Z"/></svg>';
  return '<span class="acbadge '+role+(big?' big':'')+'" title="'+RL[role]+'">'+ic+(big?RL[role]:role==='developer'?'DEV':'BETA')+'</span>'}
 /* driver level: everything you play earns XP (more for wins and big scores) */
 function xpOf(){var x=0;STATS.forEach(function(m){x+=20+Math.min(60,Math.round((m.score||0)/5))+(m.won?30:0)});return x}
 function lvl(x){var L=1,need=100,acc=0;while(x>=acc+need){acc+=need;L++;need=Math.round(100+L*40)}return{L:L,cur:x-acc,need:need}}
 function avatar(p,cls){return '<div class="'+cls+'">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="" referrerpolicy="no-referrer">':'<span>'+esc((p.name||'?').charAt(0).toUpperCase())+'</span>')+'</div>'}
 function header(){var p=PROF||{},role=p.role||'player',lv=lvl(xpOf()),mr=p.main_robot&&RN[p.main_robot]?p.main_robot:null;
  return '<div class="achead role-'+role+'">'+avatar(p,'acav')+'<div class="acwho"><div class="acname"><h2>'+esc(p.name||'Player')+'</h2>'+badge(role,true)+'</div><div class="acbadges"><span class="aclvl">LVL '+lv.L+'</span>'+(p.team?'<span class="acchip">TEAM '+esc(p.team)+'</span>':'')+(mr?'<span class="acchip main">DRIVES '+mr+' · '+esc(RN[mr])+'</span>':'')+'<span class="acmut">Joined '+esc(when(p.created_at))+'</span></div>'+
   '<div class="acxp" title="'+lv.cur+' / '+lv.need+' XP to level '+(lv.L+1)+'"><i style="width:'+(lv.cur/lv.need*100).toFixed(1)+'%"></i></div><small class="acxpt">'+lv.cur+' / '+lv.need+' XP to level '+(lv.L+1)+'</small></div></div>'}
 /* achievements made for this sim */
 function achs(S){var streak=0,best=0;STATS.slice().reverse().forEach(function(m){if(m.won===true){streak++;best=Math.max(best,streak)}else if(m.won===false)streak=0});var hi=S.top[0]?S.top[0].score:0,nb=Object.keys(S.bots).length;
  return [['Rookie','Finish your first match',S.n>=1],['Triple-digit','Score 100 in one match',hi>=100],['High scorer','Score 250 in one match',hi>=250],['Full garage','Drive all '+ROB.length+' robots',nb>=ROB.length,nb+'/'+ROB.length],
   ['On a roll','Win 3 matches in a row',best>=3],['Online debut','Win an online match',S.on.w>=1],['Event regular','Play in 3 events',Object.keys(S.events).length>=3,Object.keys(S.events).length+'/3'],
   ['Grinder','Play 50 matches',S.n>=50,Math.min(S.n,50)+'/50'],['Team spirit','Add your team number',!!(PROF&&PROF.team)]]}
 function tabs(){var t=[['profile','Profile'],['stats','Stats']];if(PROF&&PROF.role==='developer'){t.push(['dev','Developer']);t.push(['ana','Analytics'])}t.push(['settings','Settings']);return '<div class="actabs" role="tablist">'+t.map(function(x){return '<button type="button" data-tab="'+x[0]+'" class="'+(TAB===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'}
 function form(){var L=STATS.slice(0,12);if(!L.length)return'';return '<h3 class="ach3">Recent matches</h3><div class="acform5">'+L.map(function(m){var c=m.won===true?'w':m.won===false?'l':'s';return '<div class="acfm '+c+'" title="'+esc(m.kind)+' · '+m.robot+' · '+m.score+(m.won!=null?' – '+m.opp:'')+'"><b>'+(c==='w'?'W':c==='l'?'L':m.score)+'</b><small>'+m.robot+'</small></div>'}).join('')+'</div>'}
 function tile(lab,big,small,cls){return '<div class="actile '+(cls||'')+'"><small>'+lab+'</small><b>'+big+'</b>'+(small?'<span>'+small+'</span>':'')+'</div>'}
 function pProfile(){var S=sums(),hrs=(S.secs/3600).toFixed(1),bt=S.top[0];
  var h='<div class="acgrid5">'+tile('Matches played',S.n,'every match, every mode')+tile('Hours played',hrs,'time in matches')+tile('Wins',S.w,S.g?Math.round(S.w/S.g*100)+'% of '+S.g+' against others':'no head-to-head yet')+tile('Favourite robot',S.fav||'–',S.fav?esc(RN[S.fav]||'')+' · '+S.bots[S.fav]+' matches':'play a match','fav')+tile('Best score',bt?bt.score:'–',bt?bt.robot+' · '+esc(RN[bt.robot]||''):'')+'</div>';
  h+='<h3 class="ach3">Events</h3><div class="acgrid3">'+tile('Events played',Object.keys(S.events).length)+tile('Online matches',S.kinds.online||0,(S.on.w+S.on.l)?S.on.w+'W '+S.on.l+'L':'')+tile('Avg score',S.n?(S.sum/S.n).toFixed(1):'–')+'</div>';
  h+=form();var A=achs(S),got=A.filter(function(a){return a[2]}).length;
  h+='<h3 class="ach3">Achievements · '+got+'/'+A.length+'</h3><div class="acach">'+A.map(function(a){return '<div class="acbadg'+(a[2]?' got':'')+'"><b>'+a[0]+'</b><small>'+a[1]+(a[3]&&!a[2]?' · '+a[3]:'')+'</small></div>'}).join('')+'</div>';
  if(PROF&&(PROF.role==='developer'||PROF.role==='beta'))h+='<div class="acrowb"><button type="button" class="acbtn pri" data-itd>Open Into the Deep'+(PROF.role==='beta'?' (beta)':'')+'</button><button type="button" class="acbtn" data-beta>Open beta build</button></div>';
  if(!S.n)h+='<p class="acnote">Play a match while you’re signed in and your stats start filling in here.</p>';return h}
 function pStats(){var S=sums(),mx=Math.max(1,Math.max.apply(null,Object.keys(S.bots).map(function(k){return S.bots[k]}).concat([1])));
  var h='<div class="accols"><div><h3 class="ach3">Matches</h3><div class="aclist">'+
   '<div class="acrow"><b>Singleplayer</b><span>matches played</span><em>'+(S.kinds.single||0)+'</em></div>'+
   '<div class="acrow"><b>Multiplayer</b><span>'+S.on.w+'W '+S.on.l+'L</span><em>'+(S.kinds.online||0)+'</em></div>'+
   '<div class="acrow"><b>Events &amp; seasons</b><span>'+Object.keys(S.events).length+' events</span><em>'+(S.kinds.event||0)+'</em></div>'+
   '<div class="acrow"><b>Highest score</b><span></span><em>'+(S.top[0]?S.top[0].score:0)+'</em></div></div>';
  h+='<h3 class="ach3">Robots you drive</h3><div class="aclist">'+(Object.keys(S.bots).sort(function(a,b){return S.bots[b]-S.bots[a]}).map(function(k){return '<div class="acbar"><div><b>'+k+'</b> '+esc(RN[k]||'')+'<span>'+S.bots[k]+' matches</span></div><i><u style="width:'+(S.bots[k]/mx*100).toFixed(1)+'%"></u></i></div>'}).join('')||'<p class="acnote">No matches yet.</p>')+'</div></div>';
  h+='<div><h3 class="ach3">Personal bests</h3><div class="aclist">'+(S.top.map(function(m,i){return '<div class="acpb"><span class="n">'+(i+1)+'</span><div><b>'+m.robot+' '+esc(RN[m.robot]||'')+'</b><small>'+esc(m.kind)+(m.event?' · '+esc(m.event):'')+'</small></div><em>'+m.score+'</em></div>'}).join('')||'<p class="acnote">Your best score with each robot shows up here.</p>')+'</div></div></div>';return h}
 var BOARDS=['solo','2v0'];
 function pDev(){var opts=[];BOARDS.forEach(function(m){ROB.forEach(function(r){opts.push(m+':'+r[0])})});opts.push('itd:11329');
  return '<div class="accols"><div><h3 class="ach3">Leaderboard scores</h3><div class="accard"><div class="acform"><label>Board<select id="acdB">'+opts.map(function(o){return '<option>'+o+'</option>'}).join('')+'</select></label><label>Name<input id="acdN" maxlength="16" placeholder="Player name"></label><label>Score<input id="acdS" type="number" min="0" max="5000"></label><button type="button" class="acbtn pri" id="acdSet">Set score</button></div><p class="acnote" id="acdMsg">Sets the score for that name on that board (adds it, or replaces their score).</p><div id="acdList" class="aclist"></div></div></div>'+
   '<div><h3 class="ach3">Beta testers &amp; developers</h3><div class="accard"><div id="acrTeam" class="aclist"><p class="acnote">Loading…</p></div></div><h3 class="ach3">Give someone beta</h3><div class="accard"><div class="acform"><label>Find a player by name<input id="acrQ" maxlength="24" placeholder="Their account name"></label><button type="button" class="acbtn" id="acrGo">Search</button></div><p class="acnote">They need to sign in once first so their account exists.</p><div id="acrList" class="aclist"></div></div>'+
   '<h3 class="ach3">Into the Deep</h3><button type="button" class="acbtn pri" data-itd>Open Into the Deep</button></div></div>'}
 /* ---------- ANALYTICS (developers): every account, every match recorded while signed in, and the all-time play counter ---------- */
 var ANA=null,ANAQ='',ANAS='n',ANAR=30;
 function allRows(q,cols,max){var out=[],step=1000;function page(from){return SB.from(q).select(cols).range(from,from+step-1).then(function(r){if(r.error)throw r.error;out=out.concat(r.data||[]);if((r.data||[]).length===step&&out.length<max)return page(from+step);return out})}return page(0)}
 function loadAna(){ANA={loading:true};Promise.all([allRows('profiles','id,name,team,role,created_at,main_robot',50000),allRows('match_stats','user_id,kind,robot,score,won,played_at',200000),SB.from('play_counts').select('name,value'),SB.from('play_days').select('day,games,players').order('day',{ascending:false}).limit(400).then(function(r){return r.error?[]:(r.data||[])},function(){return []})])
  .then(function(r){ANA={P:r[0],M:r[1],PD:r[3]||[],C:(r[2].data||[]).reduce(function(o,x){o[x.name]=x.value;return o},{}),at:new Date()};if(TAB==='ana')draw()},function(e){ANA={err:(e&&e.message)||'Could not load the analytics.'};if(TAB==='ana')draw()})}
 function modeOf(k){return k==='online'?'multi':(k==='event'||k==='season')?'event':'solo'}
 function bars(rows,mx){return rows.map(function(x){return '<div class="anbar"><span class="anl">'+x[0]+'</span><i><u style="width:'+(mx?x[1]/mx*100:0).toFixed(1)+'%"></u>'+(x[2]!=null?'<u class="m" style="width:'+(mx?x[2]/mx*100:0).toFixed(1)+'%"></u>':'')+'</i><b>'+x[1]+'</b></div>'}).join('')}
 /* PLAYS BY DAY: one bar per day (UTC) for the last ANAR days. Bars are all games (everyone, guests too, from play_days);
    the lighter bar inside is matches by signed-in accounts (from match_stats). Before play_days existed only the account bar has data. */
 function dayKey(t){return new Date(t).toISOString().slice(0,10)}
 function pDays(){var D=864e5,n=ANAR,end=Date.parse(dayKey(Date.now())),G={},A={},hasG=false;
  ANA.PD.forEach(function(x){G[x.day]=+x.games||0;hasG=true});ANA.M.forEach(function(m){var k=dayKey(Date.parse(m.played_at));A[k]=(A[k]||0)+1});
  var rows=[];for(var i=n-1;i>=0;i--){var k=dayKey(end-i*D);rows.push({k:k,g:G[k]||0,a:A[k]||0})}
  var mx=Math.max(1,Math.max.apply(null,rows.map(function(r){return Math.max(r.g,r.a)})));var st=Math.pow(10,Math.floor(Math.log10(mx))),nice=[1,2,5,10].map(function(f){return f*st}).filter(function(v){return v*4>=mx})[0]||st*10;var top=nice*Math.ceil(mx/nice);
  var W=640,H=210,L=38,B=26,T=8,pw=W-L-8,ph=H-B-T,bw=pw/n,sv='<svg class="andays" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Plays per day, last '+n+' days">';
  for(var y=0;y<=top;y+=nice){var yy=T+ph-y/top*ph;sv+='<line x1="'+L+'" x2="'+(W-8)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" class="g"/><text x="'+(L-6)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="end">'+y+'</text>'}
  var tot=0,totA=0,lstep=n<=7?1:n<=30?5:15;rows.forEach(function(r,i){var x=L+i*bw,gap=Math.min(4,bw*.2),w=bw-gap,hg=r.g/top*ph,ha=r.a/top*ph;tot+=r.g;totA+=r.a;var d=new Date(r.k+'T00:00:00Z'),lab=d.toLocaleDateString([], {month:'short',day:'numeric',timeZone:'UTC'});
   sv+='<g><title>'+lab+': '+(hasG?r.g+' games, ':'')+r.a+' account matches</title><rect x="'+x.toFixed(1)+'" y="'+T+'" width="'+bw.toFixed(1)+'" height="'+ph+'" class="h"/>'+(hasG&&r.g?'<rect x="'+(x+gap/2).toFixed(1)+'" y="'+(T+ph-hg).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+hg.toFixed(1)+'" rx="2" class="b"/>':'')+(r.a?'<rect x="'+(x+gap/2+w*.25).toFixed(1)+'" y="'+(T+ph-ha).toFixed(1)+'" width="'+(w*.5).toFixed(1)+'" height="'+ha.toFixed(1)+'" rx="1.5" class="m"/>':'')+'</g>';
   if((n-1-i)%lstep===0)sv+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle">'+lab+'</text>'});
  sv+='</svg>';var rb=[7,30,90].map(function(v){return '<button type="button" data-anday="'+v+'" class="'+(ANAR===v?'on':'')+'">'+v+' days</button>'}).join('');
  return '<h3 class="ach3">Plays by day <span class="anleg">'+(hasG?'<i></i>all games ':'')+'<i class="m"></i>account matches</span></h3><div class="accard"><div class="andayh"><span class="acmut">'+(hasG?tot+' games':'')+(hasG?' · ':'')+totA+' account matches in the last '+n+' days (UTC)</span><span class="anrng">'+rb+'</span></div>'+sv+(hasG?'':'<p class="acmut andaynote">Guest games get a date once the new play-counter SQL is run in Supabase; until then this shows matches by signed-in accounts only.</p>')+'</div>'}
 function pAna(){if(!ANA)loadAna();if(!ANA||ANA.loading)return '<p class="acnote">Loading analytics…</p>';if(ANA.err)return '<p class="acnote err">'+esc(ANA.err)+'</p><button type="button" class="acbtn" data-anr>Try again</button>';
  var P=ANA.P,M=ANA.M,now=Date.now(),D=864e5,U={};P.forEach(function(p){U[p.id]={p:p,n:0,solo:0,multi:0,event:0,bots:{},best:0,last:0}});
  var byBot={},mode={solo:0,multi:0,event:0},day=0,week=0;M.forEach(function(m){var t=Date.parse(m.played_at),md=modeOf(m.kind);mode[md]++;var b=byBot[m.robot]||(byBot[m.robot]={n:0,multi:0});b.n++;if(md==='multi')b.multi++;if(now-t<D)day++;if(now-t<7*D)week++;
   var u=U[m.user_id];if(u){u.n++;u[md]++;u.bots[m.robot]=(u.bots[m.robot]||0)+1;if(m.score>u.best)u.best=m.score;if(t>u.last)u.last=t}});
  var roles={player:0,beta:0,developer:0};P.forEach(function(p){roles[p.role]=(roles[p.role]||0)+1});var new7=P.filter(function(p){return now-Date.parse(p.created_at)<7*D}).length,active7=Object.keys(U).filter(function(k){return now-U[k].last<7*D}).length;
  var h='<div class="anhead"><span class="acmut">Updated '+ANA.at.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+'</span><button type="button" class="acbtn" data-anr>Refresh</button></div>';
  h+='<div class="acgrid5">'+tile('Accounts',P.length,new7+' new this week')+tile('Active this week',active7,'played a match')+tile('Matches (accounts)',M.length,day+' today · '+week+' this week')+tile('All games played',ANA.C.games!=null?ANA.C.games:'–','everyone, guests too')+tile('Players',ANA.C.players!=null?ANA.C.players:'–','browsers that played')+'</div>';
  h+=pDays();h+='<div class="accols"><div><h3 class="ach3">Solo or multiplayer</h3><div class="accard">'+bars([['Singleplayer',mode.solo],['Multiplayer',mode.multi],['Events & seasons',mode.event]],Math.max(1,mode.solo,mode.multi,mode.event))+'</div>'+
   '<h3 class="ach3">Roles</h3><div class="accard">'+bars([['Players',roles.player||0],['Beta testers',roles.beta||0],['Developers',roles.developer||0]],Math.max(1,P.length))+'</div></div>';
  var bl=ROB.map(function(r){var b=byBot[r[0]]||{n:0,multi:0};return[r[0]+' '+esc(r[1]),b.n,b.multi]}).sort(function(a,c){return c[1]-a[1]}),bm=Math.max(1,Math.max.apply(null,bl.map(function(x){return x[1]})));
  h+='<div><h3 class="ach3">Matches by robot <span class="anleg"><i></i>all <i class="m"></i>multiplayer</span></h3><div class="accard">'+bars(bl,bm)+'</div></div></div>';
  var L=Object.keys(U).map(function(k){return U[k]}),q=ANAQ.toLowerCase();if(q)L=L.filter(function(u){return (u.p.name||'').toLowerCase().indexOf(q)>=0||String(u.p.team||'').indexOf(q)>=0});
  var SK={n:function(a,b){return b.n-a.n},last:function(a,b){return b.last-a.last},joined:function(a,b){return Date.parse(b.p.created_at)-Date.parse(a.p.created_at)},best:function(a,b){return b.best-a.best},name:function(a,b){return (a.p.name||'').localeCompare(b.p.name||'')}};L.sort(SK[ANAS]||SK.n);
  var th=function(k,l){return '<th><button type="button" data-ans="'+k+'" class="'+(ANAS===k?'on':'')+'">'+l+'</button></th>'};
  h+='<h3 class="ach3">Accounts ('+L.length+(q?' found':'')+')</h3><div class="acform anq"><input id="anQ" placeholder="Search name or team" value="'+esc(ANAQ)+'"></div><div class="antw"><table class="antab"><thead><tr>'+th('name','Player')+'<th>Team</th>'+th('n','Matches')+'<th>Solo</th><th>Multi</th><th>Events</th><th>Favourite robot</th>'+th('best','Best')+th('last','Last played')+th('joined','Joined')+'</tr></thead><tbody>'+
   L.slice(0,300).map(function(u){var fav=Object.keys(u.bots).sort(function(a,b){return u.bots[b]-u.bots[a]})[0];return '<tr><td><b>'+esc(u.p.name)+'</b> '+badge(u.p.role)+'</td><td>'+esc(u.p.team||'')+'</td><td>'+u.n+'</td><td>'+u.solo+'</td><td>'+u.multi+'</td><td>'+u.event+'</td><td>'+(fav?fav+' '+esc(RN[fav]||''):'–')+'</td><td>'+(u.best||'–')+'</td><td>'+(u.last?new Date(u.last).toLocaleDateString():'–')+'</td><td>'+new Date(u.p.created_at).toLocaleDateString()+'</td></tr>'}).join('')+'</tbody></table></div>'+(L.length>300?'<p class="acnote">Showing the first 300. Search to narrow it down.</p>':'');
  return h}
 function pSettings(){var p=PROF||{};return '<div class="accard narrow"><div class="acform col"><label>Display name<input id="acsN" maxlength="24" value="'+esc(p.name||'')+'"></label><label>Team number<input id="acsT" maxlength="6" inputmode="numeric" value="'+esc(p.team||'')+'"></label><label>Main robot (shown on your card)<select id="acsR"><option value="">None</option>'+ROB.map(function(r){return '<option value="'+r[0]+'"'+(p.main_robot===r[0]?' selected':'')+'>'+r[0]+' · '+esc(r[1])+'</option>'}).join('')+'</select></label><button type="button" class="acbtn pri" id="acsSave">Save</button><p class="acnote" id="acsMsg"></p></div></div><button type="button" class="acbtn" id="acOut">Sign out</button>'}
 var LASTST=null;
 function draw(){if(STATE!==LASTST){LASTST=STATE;setTimeout(function(){try{window.dispatchEvent(new Event('bbacct'))}catch(x){}},0)}/* tells the leaderboard and Online that sign-in changed */if(!box)return;var h='<div class="acwrap">';
  if(STATE==='loading')h+='<h2 class="bbtitle">Account</h2><p class="acnote">Loading…</p>';
  else if(STATE==='file'||STATE==='nosetup'||STATE==='error')h+='<h2 class="bbtitle">Account</h2><div class="accard narrow"><p>'+(STATE==='file'?'Accounts work on the Bubblotics Sim website. Open the game from the site to sign in.':STATE==='error'?esc(MSG):'Accounts aren’t set up on this server yet.')+'</p></div>';
  else if(STATE==='out')h+='<h2 class="bbtitle">Account</h2><p class="acsub">Sign in to keep your stats, see your personal bests and get into events.</p><div class="acsign"><button type="button" class="acprov discord" data-prov="discord"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.6 19.6 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.8 19.8 0 0 0 6 3l1.3-2.1c-.7-.3-1.4-.6-2-1l.5-.4a14.1 14.1 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>Continue with Discord</button><button type="button" class="acprov google" data-prov="google"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9Z"/></svg>Continue with Google</button></div>'+(MSG?'<p class="acnote err">'+esc(MSG)+'</p>':'')+'<p class="acnote">Your Discord or Google name and picture are used for your profile; you can change the name in Settings.</p>';
  else{h+=header()+tabs()+'<div class="acpane">'+(TAB==='stats'?pStats():TAB==='dev'?pDev():TAB==='ana'?(PROF&&PROF.role==='developer'?pAna():pProfile()):TAB==='settings'?pSettings():pProfile())+'</div>'}
  h+='<div class="bblist acback"><button type="button" class="bbitem" data-go="main">Back</button></div></div>';box.innerHTML=h;bind();head()}
 function head(){if(!hb)return;if(STATE==='in'&&PROF){var p=PROF;hb.innerHTML=(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="" referrerpolicy="no-referrer">':'<span>'+esc((p.name||'?').charAt(0).toUpperCase())+'</span>')+'<b>'+esc(p.name)+'</b>'+badge(p.role);hb.classList.add('in')}else{hb.innerHTML='<b>Sign in</b>';hb.classList.remove('in')}hb.hidden=STATE==='file'}
 function bind(){[].slice.call(box.querySelectorAll('[data-prov]')).forEach(function(b){b.addEventListener('click',function(){signIn(b.dataset.prov)})});
  [].slice.call(box.querySelectorAll('[data-tab]')).forEach(function(b){b.addEventListener('click',function(){TAB=b.dataset.tab;draw()})});
  [].slice.call(box.querySelectorAll('[data-itd]')).forEach(function(b){b.addEventListener('click',function(){openItd()})});
  [].slice.call(box.querySelectorAll('[data-beta]')).forEach(function(b){b.addEventListener('click',function(){openItd('beta')})});
  var o=$('acOut');if(o)o.addEventListener('click',signOut);
  [].slice.call(box.querySelectorAll('[data-anr]')).forEach(function(b){b.addEventListener('click',function(){ANA=null;draw()})});
  [].slice.call(box.querySelectorAll('[data-anday]')).forEach(function(b){b.addEventListener('click',function(){ANAR=+b.dataset.anday;draw()})});
  [].slice.call(box.querySelectorAll('[data-ans]')).forEach(function(b){b.addEventListener('click',function(){ANAS=b.dataset.ans;draw()})});
  var aq=$('anQ');if(aq)aq.addEventListener('input',function(){ANAQ=aq.value;var pos=aq.selectionStart;draw();var n=$('anQ');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}});
  var sv=$('acsSave');if(sv)sv.addEventListener('click',function(){var n=$('acsN').value.trim(),t=$('acsT').value.trim();var mr=$('acsR').value;SB.from('profiles').update({name:n,team:t}).eq('id',USER.id).select().maybeSingle().then(function(r){if(r.error){$('acsMsg').textContent=r.error.message;return}PROF=r.data||PROF;
   SB.from('profiles').update({main_robot:mr||null}).eq('id',USER.id).select().maybeSingle().then(function(r2){if(r2.error)$('acsMsg').textContent='Saved (main robot needs the updated accounts.sql).';else{PROF=r2.data||PROF;$('acsMsg').textContent='Saved.'}head()})})});
  if(TAB==='dev'&&$('acdB')){var lb=function(){var b=$('acdB').value;SB.from('leaderboard').select('name,score').eq('board',b).order('score',{ascending:false}).limit(15).then(function(r){var L=$('acdList');if(!L)return;L.innerHTML=(r.data||[]).map(function(x,i){return '<div class="acpb"><span class="n">'+(i+1)+'</span><div><b>'+esc(x.name)+'</b></div><em>'+x.score+'</em><button type="button" class="acx" data-del="'+esc(x.name)+'" aria-label="Remove '+esc(x.name)+'">✕</button></div>'}).join('')||'<p class="acnote">Nobody on this board yet.</p>';
     [].slice.call(L.querySelectorAll('[data-del]')).forEach(function(d){d.addEventListener('click',function(){SB.rpc('dev_delete_score',{p_board:b,p_name:d.dataset.del}).then(function(x){$('acdMsg').textContent=x.error?x.error.message:'Removed '+d.dataset.del+'.';lb()})})})})};
   $('acdB').addEventListener('change',lb);lb();
   $('acdSet').addEventListener('click',function(){var b=$('acdB').value,n=$('acdN').value.trim(),s=+$('acdS').value;if(!n||!(s>=0)){$('acdMsg').textContent='Type a name and a score.';return}SB.rpc('dev_set_score',{p_board:b,p_name:n,p_score:Math.round(s)}).then(function(x){$('acdMsg').textContent=x.error?x.error.message:'Set '+n+' to '+Math.round(s)+' on '+b+'.';lb()})});
   var prow=function(x){var me=x.id===USER.id,b=x.role==='beta',d=x.role==='developer';return '<div class="acpb">'+avatar(x,'acmini')+'<div><b>'+esc(x.name)+' '+badge(x.role)+'</b><small>'+(x.team?'Team '+esc(x.team):'')+(me?' · you':'')+'</small></div>'+(me?'':d?'<button type="button" class="acbtn" data-set="player" data-id="'+x.id+'">Remove developer</button>':b?'<button type="button" class="acbtn" data-set="player" data-id="'+x.id+'">Remove beta</button>':'<button type="button" class="acbtn pri" data-set="beta" data-id="'+x.id+'">Give beta</button>')+'</div>'};
   var hook=function(L){[].slice.call(L.querySelectorAll('[data-set]')).forEach(function(bt){bt.addEventListener('click',function(){bt.disabled=true;SB.from('profiles').update({role:bt.dataset.set}).eq('id',bt.dataset.id).then(function(x){if(x.error){bt.textContent=x.error.message;return}team();var q=$('acrQ');if(q&&q.value.trim())$('acrGo').click()})})})};
   var team=function(){SB.from('profiles').select('id,name,team,role,avatar_url').in('role',['developer','beta']).order('role').limit(200).then(function(r){var L=$('acrTeam');if(!L)return;L.innerHTML=(r.data||[]).map(prow).join('')||'<p class="acnote">Nobody yet.</p>';hook(L)})};team();
   $('acrQ').addEventListener('keydown',function(e){if(e.key==='Enter')$('acrGo').click()});
   $('acrGo').addEventListener('click',function(){var q=$('acrQ').value.trim();if(!q)return;SB.from('profiles').select('id,name,team,role,avatar_url').ilike('name','%'+q.replace(/[%_]/g,'')+'%').limit(20).then(function(r){var L=$('acrList');L.innerHTML=(r.data||[]).map(prow).join('')||'<p class="acnote">No players found with that name.</p>';hook(L)})})}}
 /* ---------- Into the Deep: get a pass, then go ---------- */
 function openItd(to){if(!SB||!USER||!PROF||(PROF.role!=='developer'&&PROF.role!=='beta')){location.href=to==='beta'?'beta/':'itd/';return}
  SB.auth.getSession().then(function(r){var tok=r.data&&r.data.session?r.data.session.access_token:'';return fetch('/api/itd-pass'+(to==='beta'?'?to=beta':''),{method:'POST',headers:{Authorization:'Bearer '+tok}})}).then(function(r){return r.json().then(function(j){if(r.ok&&j.go)location.href=j.go;else{MSG=j.error||'Could not open that.';alert(MSG)}})}).catch(function(){location.href=to==='beta'?'beta/':'itd/'})}
 window.bbOpenItd=function(){openItd()};
 if(hb)hb.addEventListener('click',function(){if(window.bbMenu)bbMenu.show('account')});
 if(location.hash==='#account')setTimeout(function(){if(window.bbMenu)bbMenu.show('account');try{history.replaceState(null,'',location.pathname+location.search)}catch(x){}},300);
 window.bbAccount={state:function(){return{state:STATE,user:USER&&USER.id,role:PROF&&PROF.role,stats:STATS.length}},
  signedIn:function(){return !!USER},
  name:function(){return PROF&&PROF.name||''},
  /* the signed-in player's access token (refreshed by Supabase when needed), or '' for guests: the leaderboard and the lobby server check it */
  token:function(){if(!SB||!USER)return Promise.resolve('');return SB.auth.getSession().then(function(r){return r.data&&r.data.session?r.data.session.access_token:''},function(){return ''})},
  open:function(){if(window.bbMenu)bbMenu.open('account')}};
 draw();start();
})();
