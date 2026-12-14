/* EVENTS (singleplayer): a full BIOBUZZ event against AI teams, run the way the manual describes (section 13):
   6 qualification matches each, ranked by RANKING SCORE (average RP) then average score without fouls, average TIPS and average AUTO points;
   the top teams become ALLIANCE leads and each picks one partner (2, 4, 6 or 8 alliances by team count), then a double elimination playoff.
   Your matches are played for real in the sim; every AI-only match is simulated from the teams' skill levels and robots. */
(function(){var O=document.getElementById('bbev');if(!O)return;function $(i){return document.getElementById(i)}
 var RN=['35858 Bubblebee','35857 Bubbleworks','118 Everybot','36077 Supernova','11329 ICE Robotics','22242 Murphy\u2019s Law','19705 Vespa','28333 Alpha Lab','22261 Hornet Blue','12808 RevAmped','39607 owobotics','19450 Splitbot'],MF=[1,.86,.9,1.1,.95,.95,1.05,1.05,.95,1.1,1.05,1.05]/* how strong each robot is in simulated matches (35858, 35857, 118, 36077, 11329, 22242, 19705, 28333, 22261, 39607) */,E=null,tab='rank';
 var BAG=[];function deal(){if(!BAG.length){BAG=RN.map(function(_,i){return i}).filter(function(i){return i!==11});/* 19450 (developer and beta only) is never dealt to AI teams */for(var i=BAG.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=BAG[i];BAG[i]=BAG[j];BAG[j]=t}}return BAG.pop()}/* robots for AI teams are dealt from a shuffled deck of all seven, so every robot appears about equally often (counts never differ by more than one per deck) */
 window.bbSetTitle=function(t){['sbQT','rsQT'].forEach(function(i){var e=document.getElementById(i);if(e)e.textContent=t})};
 var ADJ=['Buzzing','Golden','Hex','Pollen','Turbo','Iron','Quantum','Rapid','Electric','Hyper','Cosmic','Wild','Brave','Nectar','Clever','Lucky','Atomic','Silver','Neon','Rocket'],NOUN=['Bees','Bots','Hornets','Drones','Gears','Wasps','Titans','Knights','Comets','Falcons','Rovers','Sparks','Engineers','Hive','Stingers','Owls','Pistons','Circuits','Builders','Makers'];
 var HEADLESS=false,VIEW=null;
 /* SEASON EPA, MATCH BY MATCH: in a season event, every match result updates the teams' season EPA as soon as it is in (not only when the event ends) */
 function epaSync(){if(!E||E.season==null||!window.bbSeasonMatch)return;var D=E.epaDone=E.epaDone||{};evMatches(E).forEach(function(m){if(D[m.k])return;D[m.k]=1;bbSeasonMatch(m,E.name)})}
 function save(){epaSync();if(HEADLESS||VIEW)return;try{localStorage.setItem('bb_event',JSON.stringify(E))}catch(x){}}
 function load(){try{var e=JSON.parse(localStorage.getItem('bb_event')||'null');if(e&&e.teams)return e}catch(x){}return null}
 function rnd(a,b){return a+Math.random()*(b-a)}function pick(a){return a[Math.floor(Math.random()*a.length)]}
 function team(id){return E.teams[id]}function tn(id){var t=team(id);return t?t.num:'?'}
 function lvTag(t){return '<span class="lvl'+(t.lvl>=1000?' leg':'')+'">'+t.lvl+'</span>'}
 /* ---------- setup ---------- */
 function setup(){E=null;O.hidden=false;$('evTitle').textContent='New event';$('evPhase').textContent='';$('evTabs').style.display='none';$('evMain').textContent='Start event';
  var F=window.BBFTC;if(F){FT_setup();return}
  var RD=window.bbRealData?bbRealData():null,opts=RD?RD.events.map(function(e,i){return '<option value="'+i+'">'+e[0]+' ('+e[1]+')</option>'}).join('')+'<option value="prov">Ontario Provincial Championship (Feb 20\u201321)</option>':'';
  var b=$('evBody');b.innerHTML='<div class="setup">'+(RD?'<label>Event<select id="esEv">'+opts+'<option value="custom">Custom event (made-up teams)</option></select><span></span></label>':'')+'<label id="esNameRow">Event name<input type="text" id="esName" maxlength="40" value="Bubblotics BIOBUZZ Qualifier"><span></span></label>'+
   '<label>AI teams<input type="range" id="esN" min="10" max="60" step="1" value="23"><b id="esNV"></b></label>'+
   '<label>Average AI level<input type="range" id="esAvg" min="5" max="95" step="1" value="50"><b id="esAvgV"></b></label>'+
   '<label>Your robot<select id="esRobot">'+RN.map(function(n,i){return '<option value="'+i+'"'+(i===11?' data-dev':'')+'>'+n+'</option>'}).join('')+'</select><span></span></label>'+
   '<label>Your team number<input type="text" id="esNum" maxlength="6" value="35858"><span></span></label>'+
   '<label style="grid-template-columns:170px 1fr"><span>Legend team</span><span><input type="checkbox" id="esLeg" checked> include one level 1000 team (perfect driving, blocks everything)</span></label>'+
   '<p class="note">Pick a real 2026\u201327 Ontario qualifier and you play it with the real Ontario teams from near that event (or the strongest teams, for Provincials). Team strength is estimated from experience, shifted by the average level you pick. You play 6 qualification matches (2 vs 2, partners and opponents change every match). After qualifications the top teams pick their alliance partners, then the alliances play a double elimination playoff.</p></div>';
  try{$('esRobot').value=localStorage.getItem('bb_model')||'0'}catch(x){}
  if($('esEv')){var sw=function(){var c=$('esEv').value==='custom';$('esNameRow').style.display=c?'':'none';$('esN').value=c?23:($('esEv').value==='prov'?35:Math.min(27,+$('esN').value||20));$('esN').dispatchEvent(new Event('input'))};$('esEv').addEventListener('change',sw);sw()}
  function u(){$('esNV').textContent=$('esN').value+' teams';$('esAvgV').textContent=$('esAvg').value}['esN','esAvg'].forEach(function(i){$(i).addEventListener('input',u)});u()}
 /* ---------- REAL EVENTS, WORLDWIDE (js/data/ftc-season.js): pick a region, then any of its real events; you play it with the teams really registered there ---------- */
 var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];function fdate(iso){var p=(iso||'').split('-');return p.length===3?MON[+p[1]-1]+' '+(+p[2]):''}
 var TYN={Q:'Qualifier',L:'League tournament',S:'Super-qualifier',C:'Championship',W:'FIRST Championship'};
 function ftRegions(){var F=window.BBFTC,has={};F.ev.forEach(function(e){if(e[2]!=='W')has[e[3]]=1});return F.regions.filter(function(r){return has[r[0]]})}
 function ftHome(num){var F=window.BBFTC,n=+num,c={},best='CAON',bn=0;F.ev.forEach(function(e){if(e[2]!=='W'&&e[6].indexOf(n)>=0)c[e[3]]=(c[e[3]]||0)+1});Object.keys(c).forEach(function(k){if(c[k]>bn){bn=c[k];best=k}});return best}
 function ftLvl(rookie,avg){var yrs=(BBFTC.season+1)-(rookie||BBFTC.season),base=yrs>=7?72:yrs>=5?63:yrs>=3?53:yrs>=2?45:36;return Math.round(Math.max(5,Math.min(98,base+rnd(-14,14)+(avg-50)*.6)))}
 function FT_setup(){var F=window.BBFTC,RS=ftRegions();
  $('evBody').innerHTML='<div class="setup"><div class="sgrid"><div class="scol"><h3>Event</h3>'+
   '<label>Region<select id="esRg">'+RS.map(function(r){return '<option value="'+r[0]+'">'+r[1]+'</option>'}).join('')+'<option value="W">FIRST Championship (Worlds)</option></select><span></span></label>'+
   '<label>Event<select id="esEv"></select><span></span></label>'+
   '<label id="esNameRow">Event name<input type="text" id="esName" maxlength="40" value="Bubblotics BIOBUZZ Qualifier"><span></span></label>'+
   '<div class="card" id="esInfo"></div>'+
   '<label>AI teams<input type="range" id="esN" min="10" max="60" step="1" value="23"><b id="esNV"></b></label>'+
   '<label>Average AI level<input type="range" id="esAvg" min="5" max="95" step="1" value="50"><b id="esAvgV"></b></label>'+
   '<label style="grid-template-columns:170px 1fr"><span>Legend team</span><span><input type="checkbox" id="esLeg" checked> include one level 1000 team (perfect driving, blocks everything)</span></label></div>'+
   '<div class="scol"><h3>Your team</h3><label>Team number<input type="text" id="esNum" maxlength="6" value="35858"><span></span></label>'+
   '<label>Your robot<select id="esRobot">'+RN.map(function(n,i){return '<option value="'+i+'"'+(i===11?' data-dev':'')+'>'+n+'</option>'}).join('')+'</select><span></span></label></div></div>'+
   '<p class="note">Every real '+F.season+'–'+String(F.season+1).slice(2)+' FTC event in the world (from FIRST’s event data via FTCScout, '+F.fetched+'). You play it with the teams really registered there; if its team list isn’t published yet (championships are filled by advancement), it is filled with teams from that region, strongest first for a championship. Team strength is estimated from experience, shifted by the average level. Or pick <b>Custom event</b> for made-up teams. You play 6 qualification matches (2 vs 2), then alliance selection and playoffs.</p></div>';
  function evs(){var rc=$('esRg').value;return F.ev.filter(function(e){return rc==='W'?e[2]==='W':(e[3]===rc&&e[2]!=='W')})}
  function fillEv(){var L=evs();$('esEv').innerHTML=L.map(function(e){return '<option value="'+e[0]+'">'+fdate(e[4])+' · '+e[1]+(e[6].length?' ('+e[6].length+' teams)':'')+'</option>'}).join('')+'<option value="custom">Custom event (made-up teams)</option>';info()}
  function info(){var c=$('esEv').value==='custom',e=F.ev.filter(function(x){return x[0]===$('esEv').value})[0];$('esNameRow').style.display=c?'':'none';$('esInfo').style.display=c||!e?'none':'';
   if(e){var real=e[6].length>=8;$('esN').value=real?Math.min(60,Math.max(10,e[6].filter(function(n){return String(n)!==$('esNum').value}).length)):($('esN').value>=10?$('esN').value:23);$('esN').disabled=real;
    $('esInfo').innerHTML='<h3>'+e[1]+'</h3><div class="kv"><div><small>Date</small><b>'+fdate(e[4])+'</b></div><div><small>Type</small><b>'+TYN[e[2]]+'</b></div><div><small>Where</small><b>'+(e[5]||'–')+'</b></div><div><small>Teams registered</small><b>'+e[6].length+'</b></div></div>'+(e[6].indexOf(+$('esNum').value)>=0?'<p class="note" style="margin:8px 0 0">Your team is registered for this event.</p>':'')}else $('esN').disabled=false;
   $('esN').dispatchEvent(new Event('input'))}
  $('esRg').value=ftHome('35858');$('esRg').addEventListener('change',fillEv);$('esEv').addEventListener('change',info);$('esNum').addEventListener('change',function(){var h=ftHome($('esNum').value.replace(/\D/g,''));if(RS.some(function(r){return r[0]===h}))$('esRg').value=h;fillEv()});
  function u(){$('esNV').textContent=$('esN').value+' teams'+($('esN').disabled?' (registered)':'');$('esAvgV').textContent=$('esAvg').value}['esN','esAvg'].forEach(function(i){$(i).addEventListener('input',u)});
  try{$('esRobot').value=localStorage.getItem('bb_model')||'0'}catch(x){}fillEv();u()}
 function FT_create(){var F=window.BBFTC,code=$('esEv').value,e=F.ev.filter(function(x){return x[0]===code})[0],avg=+$('esAvg').value,me=($('esNum').value.replace(/\D/g,'')||'35858'),n=+$('esN').value,used={};used[me]=1;
  var nums=e[6].map(String).filter(function(x){return x!==me});nums.forEach(function(x){used[x]=1});
  if(nums.length<8){/* team list not published yet: teams from the same region (strongest first for a championship; anyone, for Worlds) */
   var pool={};Object.keys(F.t).forEach(function(t){if(!used[t]&&(e[2]==='W'?F.t[t][6]:F.t[t][5]===e[3]))pool[t]=1});/* the district's real teams (for Worlds: anyone registered this season) */var P=Object.keys(pool).map(function(t){var r=F.t[t];return{t:t,lv:ftLvl(r?r[4]:F.season,avg),k:Math.random()}});
   P.sort(function(a,b){return e[2]==='C'?(b.lv-a.lv):(a.k-b.k)});P.slice(0,Math.max(0,n-nums.length)).forEach(function(p){nums.push(p.t)})}
  BAG=[];var T=[{id:0,num:me,name:'Your team',lvl:'you',model:+$('esRobot').value,me:1}];nums.forEach(function(x,i){var r=F.t[x]||['Team '+x,'','','',F.season];T.push({id:i+1,num:x,name:r[0],lvl:ftLvl(r[4],avg),model:deal()})});
  if($('esLeg').checked&&T.length>1){var lg=1+Math.floor(Math.random()*(T.length-1));T[lg].lvl=1000}
  E={name:e[1],teams:T,phase:'qual',quals:sched(T.length),q:0,alli:[],sel:null,po:null,champ:null,dmg:null};save();hub()}
 /* real event: the real Ontario teams near that qualifier (or the strongest ones for Provincials), with strength estimated from how long each team has competed */
 function createReal(){var RD=bbRealData(),ev=$('esEv').value,n=+$('esN').value,avg=+$('esAvg').value,me=($('esNum').value.replace(/\D/g,'')||'35858'),prov=ev==='prov',ei=prov?-1:+ev;
  var pool=RD.roster.filter(function(r){return String(r[0])!==me}).map(function(r){var yrs=2027-r[3],base=yrs>=7?72:yrs>=5?63:yrs>=3?53:yrs>=2?45:36;return{r:r,lv:Math.round(Math.max(5,Math.min(98,base+rnd(-14,14)+(avg-50)*.6))),near:!prov&&RD.near[RD.areaOf(r[2])].indexOf(ei)>=0,k:Math.random()}});
  pool.sort(function(a,b){return prov?(b.lv-a.lv):((b.near-a.near)||(a.k-b.k))});var pickd=pool.slice(0,n);
  BAG=[];var T=[{id:0,num:me,name:'Your team',lvl:'you',model:+$('esRobot').value,me:1}];pickd.forEach(function(p,i){T.push({id:i+1,num:String(p.r[0]),name:p.r[1],lvl:p.lv,model:deal()})});
  if($('esLeg').checked){var lg=1+Math.floor(Math.random()*n);T[lg].lvl=1000}
  E={name:prov?'Ontario Provincial Championship':RD.events[ei][0],teams:T,phase:'qual',quals:sched(T.length),q:0,alli:[],sel:null,po:null,champ:null};save();hub()}
 function create(){if($('esEv')&&$('esEv').value!=='custom'&&window.BBFTC&&$('esRg')){FT_create();return}if($('esEv')&&$('esEv').value!=='custom'&&window.bbRealData){createReal();return}var n=+$('esN').value,avg=+$('esAvg').value,me=($('esNum').value.replace(/\D/g,'')||'35858'),used={};used[me]=1;
  BAG=[];var T=[{id:0,num:me,name:'Your team',lvl:'you',model:+$('esRobot').value,me:1}];
  for(var i=1;i<=n;i++){var num;do{num=String(Math.floor(rnd(1000,40000)))}while(used[num]);used[num]=1;var lv=Math.round(Math.max(1,Math.min(100,avg+(Math.random()+Math.random()+Math.random()-1.5)*42)));T.push({id:i,num:num,name:pick(ADJ)+' '+pick(NOUN),lvl:lv,model:deal()})}
  if($('esLeg').checked){var lg=1+Math.floor(Math.random()*n);T[lg].lvl=1000;T[lg].name='The Legends'}
  E={name:$('esName').value.trim()||'Event',teams:T,phase:'qual',quals:sched(T.length),q:0,alli:[],sel:null,po:null,champ:null};save();hub()}
 /* qualification schedule: 6 rounds; in every round each team plays once, shuffled into 2v2 matches; spare spots are filled by SURROGATE teams (their result does not count for them) */
 function sched(N){var M=[],ids=[];for(var i=0;i<N;i++)ids.push(i);for(var r=0;r<6;r++){var s=ids.slice().sort(function(){return Math.random()-.5}),need=Math.ceil(N/4)*4-N,ex=[];
   var others=s.filter(function(x){return x!==0});for(var k=0;k<need;k++)ex.push(others[k%others.length]);var all=s.concat(ex),sur={};ex.forEach(function(x,k){sur[s.length+k]=1});
   for(var j=0;j<all.length;j+=4){var g=all.slice(j,j+4),sg=[j,j+1,j+2,j+3].map(function(q){return !!sur[q]});M.push({n:M.length+1,red:[g[0],g[1]],blue:[g[2],g[3]],sur:{r:[sg[0],sg[1]],b:[sg[2],sg[3]]},res:null})}}return M}
 /* ---------- match simulation for AI-only matches: built from each robot's skill, its robot, and the other alliance's defence ---------- */
 function pw(t){return t.lvl>=1000?1.8:t.lvl/100}
 function pois(l){var L=Math.exp(-l),k=0,p=1;do{k++;p*=Math.random()}while(p>L&&k<40);return k-1}
 function simAll(a,b){var A=a.map(team),Bt=b.map(team),def=function(X){var m=0;X.forEach(function(t){var p=pw(t);m=Math.max(m,t.lvl>=1000?.42:p>=.85?.12*p:p>=.6?.05:0)});return m};
  function side(X,Y){var O=0,EM=(E&&E.mods)||{},bx=EM.brk||1;X.forEach(function(t){var r=Math.random(),bk=r<.045*bx?.85:r<.0495*bx?.6:r<.05*bx?.3:1;/* breakdowns: 5% (90% minor, 9% medium, 1% major) */if(Math.random()<.154)bk*=.92;/* brownouts */O+=Math.pow(Math.min(pw(t),1.8),1.2)*MF[t.model||0]*bk});if(EM.balls)O*=1+.35*(EM.balls-1);if(EM.trio)O*=1.45;if(EM.nec)O*=1+.08*(EM.nec-1);/* more balls, robots or nectar: more scoring */var tips=pois(Math.max(.05,(O*5.5+.5)*(1-def(Y))*rnd(.8,1.2))),
   leave=0,ap=0,tp=0,fouls=0,auto=0;X.forEach(function(t){var p=Math.min(pw(t),1);if(Math.random()<.55+.45*p)leave+=3;if(Math.random()<.15+.6*p)ap+=5;if(Math.random()<.2+.75*p)tp+=5;fouls+=(t.lvl>=1000||EM.nopen)?0:pois(Math.pow(1-p,2)*1.3)});
   var atips=0;for(var i=0;i<tips;i++)if(Math.random()<.12)atips++;var cell=Math.min(6,pois(.6+O*.8)),garden=0;for(var g=0;g<4;g++)if(Math.random()<.72)garden++;var fl=0;X.forEach(function(t){if(t.model===2&&pw(t)>.5&&Math.random()<.35)fl+=5+2*Math.floor(rnd(2,6))});
   var MU=EM.mult||{};if(MU.flower&&!fl&&Math.random()<.5)fl=5+2*Math.floor(rnd(1,4));/* every robot can fill flowers when they're worth this much */fl*=MU.flower||1;var hv=(tips*20+cell*2)*(MU.hive||1);return{tips:tips,leave:leave,park:(ap+tp)*(MU.park||1),hive:hv,cellP:cell*2,flower:fl,garden:garden*(MU.garden||1),fouls:fouls,auto:leave+ap+atips*20,ap:ap}}
  var R=side(A,Bt),Bb=side(Bt,A);function tot(S,O2){return S.leave+S.park+S.hive+S.flower+S.garden+O2.fouls*20}
  var blk={};function bl(t){var p=pw(t);return t.lvl>=1000?4.5:p>=.85?1.4*p:p>=.6?.45:p>=.35?.15:.03}a.forEach(function(id){blk[id]=pois(bl(team(id)))});b.forEach(function(id){blk[id]=pois(bl(team(id)))});
  return{red:tot(R,Bb),blue:tot(Bb,R),rs:R,bs:Bb,blk:blk}}
 var RLIM=null;
 function rankMap(lim){RLIM=lim==null?null:lim;var R=ranks(),o={};R.forEach(function(x,i){o[x.id]=i+1});RLIM=null;return o}
 function rkInfo(tid,b,a){if(tid==null||a[tid]==null)return null;return{r:a[tid],d:(b[tid]||a[tid])-a[tid]}}
 function rp(my,op,S){var r=my>op?3:my===op?1:0;if(S.leave+S.park>=16)r++;if(S.tips>=4)r++;if(S.tips>=7)r++;return r}
 function record(m,res){m.res=res;save()}
 function simQ(m){var x=simAll(m.red,m.blue),bd=function(S,O2){return{leave:S.leave,park:S.park,hive:S.tips*20,cell:S.cellP,flower:S.flower,garden:S.garden,foul:O2.fouls*20}};record(m,{brk:{r:bd(x.rs,x.bs),b:bd(x.bs,x.rs),rt:x.rs.tips,bt:x.bs.tips},blk:x.blk,red:x.red,blue:x.blue,R:{nf:x.red-x.bs.fouls*20,tips:x.rs.tips,auto:x.rs.auto,end:x.rs.park-x.rs.ap,rp:rp(x.red,x.blue,x.rs)},B:{nf:x.blue-x.rs.fouls*20,tips:x.bs.tips,auto:x.bs.auto,end:x.bs.park-x.bs.ap,rp:rp(x.blue,x.red,x.bs)}})}
 /* ---------- rankings (Table 13-1) ---------- */
 function ranks(){var S={};E.teams.forEach(function(t){S[t.id]={id:t.id,rp:0,n:0,w:0,l:0,t:0,nf:0,hi:0,tips:0,auto:0,end:0,blk:0}});
  E.quals.forEach(function(m,qi){if(!m.res||(RLIM!=null&&qi>RLIM))return;[['red','R','r','blue'],['blue','B','b','red']].forEach(function(s){var me=m.res[s[1]],my=m.res[s[0]],op=m.res[s[3]];m[s[0]].forEach(function(id,k){if(m.sur[s[2]][k])return;var x=S[id];x.blk+=(m.res.blk&&m.res.blk[id])||0;x.n++;if(m.dq&&m.dq.indexOf(id)>=0){x.l++;x.dq=(x.dq||0)+1;return}x.rp+=me.rp;if(my>op)x.w++;else if(my<op)x.l++;else x.t++;x.nf+=me.nf;x.hi=Math.max(x.hi,my);x.tips+=me.tips;x.auto+=me.auto;x.end+=me.end})})});
  var L=Object.keys(S).map(function(k){var x=S[k],n=Math.max(1,x.n);x.rs=x.rp/n;x.anf=x.nf/n;x.atips=x.tips/n;x.aauto=x.auto/n;x.aend=x.end/n;x.rnd=Math.random();return x});
  L.sort(function(a,b){return (b.rs-a.rs)||(b.anf-a.anf)||(b.atips-a.atips)||(b.aauto-a.aauto)||(a.id-b.id)});return L}
 /* ---------- alliance selection (13.7.1) ---------- */
 function nAlli(){var n=E.teams.length;return n<=10?2:n<=20?4:n<=40?6:8}
 function startSel(){var R=ranks();E.phase='sel';E.sel={order:R.map(function(x){return x.id}),alli:[],taken:{},declined:{},turn:0,log:[]};var k=nAlli();for(var i=0;i<k;i++){E.sel.alli.push({cap:null,pick:null})}fillCaps();save();tab='alli';hub()}
 function avail(){var S=E.sel;return S.order.filter(function(id){return !S.taken[id]})}
 function fillCaps(){var S=E.sel,a=S.alli[S.turn];if(a&&a.cap==null){var f=avail()[0];if(f!=null){a.cap=f;S.taken[f]=1;S.log.push(tn(f)+' is the Alliance '+(S.turn+1)+' captain')}}}
 function value(id){var R=E._rk||ranks(),x=R.filter(function(q){return q.id===id})[0],t=team(id);return (x?x.anf+x.rs*12+x.atips*6:0)+(t.me?0:Math.min(pw(t),1.6)*30)+rnd(-8,8)}
 /* a team invited by another alliance may decline, like in real FTC: a highly ranked team that would otherwise captain its own alliance
    sometimes says no. Once it declines it can't be picked by anyone, but it can still be a captain. You decide for yourself. */
 function wouldDecline(id){var S=E.sel,t=team(id);if(t.me)return false;var av=avail().filter(function(x){return !S.declined[x]}),pos=av.indexOf(id),left=S.alli.length-S.turn-1;return pos>=0&&pos<left&&pos<3&&Math.random()<.3}
 function capPick(i,id){var S=E.sel,a=S.alli[i];a.pick=id;S.taken[id]=1;S.log.push(tn(a.cap)+' picked '+tn(id));
  S.turn=i+1;fillCaps();save()}
 function selStep(){var S=E.sel;if(S.turn>=S.alli.length){finishSel();return}var a=S.alli[S.turn];if(a.cap==null)fillCaps();if(a.cap==null){finishSel();return}if(team(a.cap).me){hub();return}
  var cand=avail().filter(function(id){return !S.declined[id]&&!S.alli.some(function(q,k){return k<S.turn?false:false})});E._rk=ranks();cand.sort(function(x,y){return value(y)-value(x)});var c=cand[0];if(c==null){S.turn++;selStep();return}if(!HEADLESS&&wouldDecline(c)){S.declined[c]=1;S.log.push(tn(c)+' declined '+tn(a.cap)+'\u2019s invitation');save();selStep();return}
  if(team(c).me){S.offer={i:S.turn,id:c};save();hub();return}capPick(S.turn,c);hub()}
 function finishSel(){var S=E.sel;E.alli=S.alli.map(function(a,i){return{seed:i+1,cap:a.cap,pick:a.pick}});E.phase='po';E.po=initPO(E.alli.length);save();tab='play';hub()}
 /* ---------- double elimination playoff (13.7.2): lose twice and you are out; finals best of 3 ---------- */
 /* THE FTC DOUBLE-ELIMINATION BRACKET (fixed, like the real one): matches feed winners (w) and losers (l) into later matches.
    The finals: the upper-bracket alliance has to be beaten twice, so it wins the event with one finals win; the lower-bracket alliance needs two. */
 var BRK={4:[[{id:1,br:'U',a:{s:1},b:{s:4}},{id:2,br:'U',a:{s:2},b:{s:3}}],[{id:3,br:'L',a:{l:1},b:{l:2}},{id:4,br:'U',a:{w:1},b:{w:2}}],[{id:5,br:'L',a:{l:4},b:{w:3}}]],
  8:[[{id:1,br:'U',a:{s:1},b:{s:8}},{id:2,br:'U',a:{s:4},b:{s:5}},{id:3,br:'U',a:{s:2},b:{s:7}},{id:4,br:'U',a:{s:3},b:{s:6}}],
   [{id:5,br:'L',a:{l:1},b:{l:2}},{id:6,br:'L',a:{l:3},b:{l:4}},{id:7,br:'U',a:{w:1},b:{w:2}},{id:8,br:'U',a:{w:3},b:{w:4}}],
   [{id:9,br:'L',a:{l:7},b:{w:6}},{id:10,br:'L',a:{l:8},b:{w:5}}],[{id:11,br:'U',a:{w:7},b:{w:8}},{id:12,br:'L',a:{w:10},b:{w:9}}],[{id:13,br:'L',a:{l:11},b:{w:12}}]]};
 var BFIN={4:{a:{w:4},b:{w:5}},8:{a:{w:11},b:{w:13}}};
 function bkey(k){return k<=2?2:k<=4?4:8}
 function initPO(k){return{v:2,k:k,ri:0,res:{},losses:{},rounds:[],cur:null,done:false,fin:null,elim:[]}}
 function bsrc(P,x){if(!x)return null;if(x.s)return x.s<=P.k?x.s:null;var r=P.res[x.w||x.l];if(!r)return undefined;return x.w?r.w:r.l}
 function finNeed(F,side){if(!F.up)return 2;return side===F.up?1:2}
 function finDone(F){return F.wa>=finNeed(F,F.a)||F.wb>=finNeed(F,F.b)}
 function poBuild2(){var P=E.po;if(P.cur||P.done)return;var bk=bkey(P.k),D=BRK[bk];
  if(bk===2||P.ri>=D.length){var up=bk===2?1:bsrc(P,BFIN[bk].a),lo=bk===2?2:bsrc(P,BFIN[bk].b);if(lo==null&&up!=null){E.champ=up;P.done=true;E.phase='done';save();return}if(up==null){E.champ=lo;P.done=true;E.phase='done';save();return}
   P.fin={a:Math.min(up,lo),b:Math.max(up,lo),up:bk===2?null:up,wa:0,wb:0,games:[]};P.cur={fin:1};save();return}
  var ms=D[P.ri].map(function(d){var a=bsrc(P,d.a),b=bsrc(P,d.b),br=d.br==='U'?'Upper':'Lower';if(a!=null&&b!=null)return{id:d.id,br:br,r:Math.min(a,b),b:Math.max(a,b)};return{id:d.id,br:br,bye:a!=null?a:b}});
  P.cur={ms:ms,n:P.ri+1};save()}
 function poAdvance2(){var P=E.po,c=P.cur;if(!c||c.fin)return;c.ms.forEach(function(m){if(m.bye!==undefined){P.res[m.id]={w:m.bye==null?null:m.bye,l:null};return}var w=m.res.w,l=m.res.l;P.res[m.id]={w:w,l:l};if(m.br==='Lower'){P.losses[l]=2;P.elim.push(l)}else P.losses[l]=1});
  P.rounds.push(c);P.ri++;P.cur=null;save()}
 function initPOold(k){var slots=k<=2?[1,2]:k<=4?[1,4,2,3]:[1,8,4,5,2,7,3,6];return{upper:slots.map(function(s){return s<=k?s:0}),lower:[],losses:{},rounds:[],cur:null,done:false,fin:null}}
 function poBuild(){var P=E.po;if(P.v===2){poBuild2();return}if(P.cur||P.done)return;var U=P.upper.slice(),L=P.lower.slice(),ms=[],Ua=U.filter(Boolean);
  if(E.alli.length===2||(Ua.length+L.length===2&&P.rounds.length>0)){var two=E.alli.length===2?[1,2]:Ua.concat(L);P.fin={a:Math.min(two[0],two[1]),b:Math.max(two[0],two[1]),wa:0,wb:0,games:[]};P.cur={fin:1};save();return}
  for(var i=0;i<U.length;i+=2){var x=U[i],y=U[i+1];if(x&&y)ms.push({br:'Upper',r:Math.min(x,y),b:Math.max(x,y)});else if(x||y)ms.push({br:'Upper',bye:x||y})}
  var Ls=L.slice();for(var j=0;j+1<Ls.length;j+=2)ms.push({br:'Lower',r:Math.min(Ls[j],Ls[j+1]),b:Math.max(Ls[j],Ls[j+1])});if(Ls.length%2)ms.push({br:'Lower',bye:Ls[Ls.length-1]});
  P.cur={ms:ms,n:P.rounds.length+1};save()}
 function poAdvance(){var P=E.po,c=P.cur;if(P.v===2){poAdvance2();return}if(c.fin){return}var NU=[],NL=[],drop=[];c.ms.forEach(function(m){if(m.bye){(m.br==='Upper'?NU:NL).push(m.bye);return}var w=m.res.w,l=m.res.l;if(m.br==='Upper'){NU.push(w);drop.push(l)}else{NL.push(w);P.losses[l]=2;(P.elim=P.elim||[]).push(l)}});
  drop.forEach(function(l){P.losses[l]=1});P.rounds.push(c);P.upper=NU;var LL=[];if(NL.length&&drop.length){for(var q=0;q<Math.max(NL.length,drop.length);q++){if(NL[q]!=null)LL.push(NL[q]);if(drop[q]!=null)LL.push(drop[q])}}else LL=NL.concat(drop);P.lower=LL;P.cur=null;save()}
 function alliT(seed){var a=E.alli[seed-1];return [a.cap,a.pick].filter(function(x){return x!=null})}
 function hasMe(seed){return alliT(seed).some(function(id){return team(id).me})}
 function simPO(r,b){var x;do{x=simAll(alliT(r),alliT(b))}while(x.red===x.blue);return{red:x.red,blue:x.blue,w:x.red>x.blue?r:b,l:x.red>x.blue?b:r}}
 /* ---------- your live match ---------- */
 var LIVE=null;
 /* ---------- PRE-MATCH (events and seasons, optional): before each of your matches, set your starting spot on the map and pick your auto,
    your AI partner's auto and its TeleOp role (or open the auto library to draw new ones). "Show before every match" turns it off. ---------- */
 var PM=null;function pmOn(){try{return localStorage.getItem('bb_prematch')!=='0'}catch(x){return true}}
 var SIMONE=false;/* set by "Simulate this match": the next match of yours is simulated instead of played */
 function simOne(info){var x;if(info.kind==='q'){var m=E.quals[info.i];if(!m.res)simQ(m);E.q=info.i+1}
  else if(info.kind==='po'){var P=E.po,mm=info.m;if(mm.fin){var F=P.fin;do{x=simPO(F.a,F.b)}while(x.red===x.blue);F.games.push({a:x.w===F.a?Math.max(x.red,x.blue):Math.min(x.red,x.blue),b:x.w===F.b?Math.max(x.red,x.blue):Math.min(x.red,x.blue)});if(x.w===F.a)F.wa++;else F.wb++;if(finDone(F)){P.done=true;E.champ=F.wa>=finNeed(F,F.a)?F.a:F.b;E.phase='done';P.cur=null}}else{do{x=simPO(mm.r,mm.b)}while(x.red===x.blue);mm.res=x}}
  save();hub()}
 function playLive(myT,opT,info){if(SIMONE&&info.kind!=='x'){SIMONE=false;simOne(info);return}SIMONE=false;if(info.kind!=='x'&&!info.pm&&!HEADLESS&&pmOn()&&window.bbSpawnAt){PM={myT:myT,opT:opT,info:info};pmDraw();return}playLive0(myT,opT,info)}
 function pmGo(){if(!PM)return;var x=PM;PM=null;x.info.pm=1;playLive0(x.myT,x.opT,x.info)}
 function pmDraw(){if(!PM||!E)return;var B=$('evBody'),me=PM.myT.filter(function(id){return team(id).me})[0],mt=team(me),pa=PM.myT.filter(function(id){return id!==me}),i=PM.info,
   ttl=i.kind==='q'?'Qualification '+(i.i+1):(i.m&&i.m.fin?'Finals':'Playoffs'),my=window.bbMyLib?bbMyLib(mt.model):[],pl=window.bbPartnerLib?bbPartnerLib():[],role='free';try{role=localStorage.getItem('bb_prole')||'free'}catch(x){}
  var opt=function(L){var u=L.filter(function(e){return e.use})[0];return '<option value="">No auto</option>'+L.map(function(e){return '<option value="'+e.id+'"'+(u===e?' selected':'')+'>'+String(e.name).replace(/</g,'&lt;')+' ('+((e.plan&&e.plan.pts)||[]).length+' pts)</option>'}).join('')};
  B.innerHTML='<div class="pm"><div class="pmh"><h3>Before '+ttl+'</h3><span class="note">'+[me].concat(pa).map(tn).join(' & ')+' <b>vs</b> '+PM.opT.map(tn).join(' & ')+'</span></div>'+
   '<div class="pmg"><div class="card"><h3>Starting spot</h3><p class="note" style="margin:0 0 8px">Click along a wall on your half (blue wall on the left). <span id="pmPos"></span></p><svg id="pmMap" viewBox="-6 -6 372 372"></svg></div>'+
   '<div class="card"><h3>Autonomous</h3><label class="pml">Your auto<select id="pmMine">'+opt(my)+'</select></label>'+
   (pa.length?'<label class="pml">'+tn(pa[0])+' (AI partner) auto<select id="pmPart">'+opt(pl)+'</select></label><label class="pml">Partner in TeleOp<select id="pmRole"><option value="free">Its own choice</option><option value="score">Score only</option><option value="defend">Defend</option></select></label>':'<p class="note">No partner this match.</p>')+
   '<div class="pmb"><button type="button" id="pmEdit">Draw / edit autos…</button></div>'+
   '<label class="pmc"><input type="checkbox" id="pmShow" checked> Show this before every match</label>'+
   '<button type="button" class="go pmgo" id="pmGo">Play match</button></div></div></div>';
  var SV=$('pmMap');SV.innerHTML=window.bbSpawnMap?bbSpawnMap():'';[].slice.call(SV.querySelectorAll('[id]')).forEach(function(n){n.removeAttribute('id')});var bot=SV.querySelector('.bbbot');if(bot)bot.removeAttribute('tabindex');
  function show(p){if(!p||!bot)return;bot.setAttribute('transform','translate('+p.X+' '+p.Y+') rotate('+p.rot+')');$('pmPos').textContent='Now: '+p.name+'.'}show(bbSpawnNow());
  var dn=false;function at(e){var q=SV.createSVGPoint();q.x=e.clientX;q.y=e.clientY;q=q.matrixTransform(SV.getScreenCTM().inverse());return q}
  SV.addEventListener('pointerdown',function(e){dn=true;try{SV.setPointerCapture(e.pointerId)}catch(x){}var q=at(e);show(bbSpawnAt(q.x,q.y));e.preventDefault()});
  SV.addEventListener('pointermove',function(e){if(!dn)return;var q=at(e);show(bbSpawnAt(q.x,q.y))});
  ['pointerup','pointercancel'].forEach(function(n){SV.addEventListener(n,function(e){if(!dn)return;dn=false;var q=at(e);bbSpawnSet(q.x,q.y);show(bbSpawnNow())})});
  $('pmMine').addEventListener('change',function(){bbUseAuto(this.value,false,mt.model)});
  if($('pmPart')){$('pmPart').addEventListener('change',function(){bbUseAuto(this.value,true)});$('pmRole').value=role;$('pmRole').addEventListener('change',function(){try{localStorage.setItem('bb_prole',this.value)}catch(x){}if(window.bbApplyPartner)bbApplyPartner()})}
  $('pmEdit').addEventListener('click',function(){if(window.bbOpenAutos)bbOpenAutos(function(){pmDraw()})});
  $('pmShow').addEventListener('change',function(){try{localStorage.setItem('bb_prematch',this.checked?'1':'0')}catch(x){}});
  $('pmGo').addEventListener('click',pmGo);
  var mb=$('evMain');if(mb){mb.textContent='Play match';mb.disabled=false}}
 /* OFF-SEASON MODIFIERS for a whole event (E.mods: balls = x times the normal pollen, nopen = no penalties, brk = x times the breakdown chance), applied only while its matches run */
 var MODKEEP=null;function evModsOn(m){evModsOff();if(!m)return;var M=window.BB_MODS||(window.BB_MODS={});MODKEEP={balls:M.balls,nopen:M.nopen,brkx:window.BB_BRKX,sm:window.BB_SMULT,nx:window.BB_NECX};if(m.mult)window.BB_SMULT=m.mult;if(m.nec)window.BB_NECX=m.nec;
  if(m.balls){var P=(window.BBSIM&&BBSIM.modDefaults)?BBSIM.modDefaults().pollen:60;M.balls=Math.round(P*m.balls)}if(m.nopen)M.nopen=true;if(m.brk)window.BB_BRKX=m.brk}
 function evModsOff(){if(!MODKEEP)return;var M=window.BB_MODS||{};M.balls=MODKEEP.balls;M.nopen=MODKEEP.nopen;window.BB_BRKX=MODKEEP.brkx;window.BB_SMULT=MODKEEP.sm;window.BB_NECX=MODKEEP.nx;MODKEEP=null}
 function playLive0(myT,opT,info){if(E&&E.mods&&E.mods.trio&&info.kind!=='x'&&myT.length===2&&opT.length===2){/* 3v3 off-season: a third robot joins each alliance (the next teams not in this match) */var used={};myT.concat(opT).forEach(function(i){used[i]=1});var free=E.teams.map(function(t){return t.id}).filter(function(i){return !used[i]}).sort(function(){return Math.random()-.5});if(free.length>=2){myT=myT.concat([free[0]]);opT=opT.concat([free[1]])}}window.bbQualDQ=info.kind==='q';var rb=document.getElementById('bbRestart');if(rb)rb.style.display='none';BBSIM.setNoRestart(true);
  var ttl=info.title?info.title:info.kind==='q'?'Qualification '+(info.i+1)+' of '+E.quals.length:(info.m&&info.m.fin?'Finals \u00b7 Match '+(E.po.fin.games.length+1):'Playoffs \u00b7 Round '+((E.po.rounds.length||0)+1)+' '+(info.m&&info.m.br||''));bbSetTitle(ttl);
  var CC={},sl0=[];var me=myT.filter(function(id){return team(id).me})[0],pa=myT.filter(function(id){return id!==me}),mt=team(me),models=[pa[0]!=null?team(pa[0]).model:0,opT[0]!=null?team(opT[0]).model:0,opT[1]!=null?team(opT[1]).model:0],lv=[pa[0]!=null?team(pa[0]).lvl:50,opT[0]!=null?team(opT[0]).lvl:50,opT[1]!=null?team(opT[1]).lvl:50];
  var mode=pa.length>1&&opT.length>2?'3v3':pa.length?(opT.length>1?'2v2':'2v1'):(opT.length>1?'1v2':opT.length?'1v1':'solo'),slots=mode==='3v3'?['b2','b3','r1','r2','r3']:mode==='2v2'?['b2','r1','r2']:mode==='2v1'?['b2','r1']:mode==='1v2'?['r1','r2']:mode==='solo'?[]:['r1'],ids={b2:pa[0],b3:pa[1],r1:opT[0],r2:opT[1],r3:opT[2]};
  LIVE=info;try{localStorage.setItem('bb_model',String(mt.model))}catch(x){}
  if(window.bbApplyAuto)bbApplyAuto(mt.model);BBSIM.setModel(mt.model);var o={};o[mode]=slots.map(function(s){return team(ids[s]).model});BBSIM.setAIModels(o);BBSIM.setAILevels(slots.map(function(s){return team(ids[s]).lvl}));BBSIM.setAINames(slots.map(function(s){return tn(ids[s])}));if(mt.yc)CC[0]='Y';slots.forEach(function(s,k){var t=team(ids[s]);if(t&&t.yc)CC[k+1]='Y'});BBSIM.setCarryCards(info.kind==='q'?CC:{});LIVE.ids=[me].concat(slots.map(function(s){return ids[s]}));LIVE.slots=slots;
  var cm=document.getElementById('cfgMode');cm.value=mode;cm.dispatchEvent(new Event('change'));BBSIM.setLabels({b1:mt.num,b2:ids.b2!=null?tn(ids.b2):'',r1:ids.r1!=null?tn(ids.r1):'',r2:ids.r2!=null?tn(ids.r2):''});
  var sp=window.bbStartPose?bbStartPose():{x:.6,z:-1.587,psi:-Math.PI/2};if(BBSIM.setTeam)BBSIM.setTeam("b");/* event matches put you on blue (the schedule swaps sides itself) */BBSIM.setStart(sp.x,sp.z,sp.psi);window.BB_RANKED=false;/* event matches are not on the leaderboard */window.BB_FORCEBRK=true;/* breakdowns and brownouts are always on at events */evModsOn(E&&E.mods);if(BBSIM.setCarryDmg)BBSIM.setCarryDmg(E.dmg||null);/* damage not repaired in the pits */BBSIM.restart();
  O.hidden=true;if(window.bbMenu){bbMenu.st.inGame=true;bbMenu.close()}}
 var origRes=window.bbShowResults;window.bbShowResults=function(d){if(LIVE&&LIVE.kind==='q'&&E&&E.quals[LIVE.i]){try{var mq=E.quals[LIVE.i],keep=mq.res,meRed=mq.red.some(function(id){return team(id).me}),br=d.br||{b:{},r:{}},S2=function(t,tips){var x=br[t]||{};return{leave:x.leave||0,park:x.park||0,tips:tips}};
   var my={nf:d.blue-(br.b.foul||0),tips:d.bt,auto:br.b.leave||0,end:br.b.park||0,rp:rp(d.blue,d.red,S2('b',d.bt))},op={nf:d.red-(br.r.foul||0),tips:d.rt,auto:br.r.leave||0,end:br.r.park||0,rp:rp(d.red,d.blue,S2('r',d.rt))};
   var bM=rankMap(LIVE.i-1);mq.res=meRed?{red:d.blue,blue:d.red,R:my,B:op}:{red:d.red,blue:d.blue,R:op,B:my};var aM=rankMap(LIVE.i);mq.res=keep;if(LIVE.i===0)bM={};
   var sl={b1:LIVE.ids[0]};(LIVE.slots||[]).forEach(function(s,k){sl[s]=LIVE.ids[k+1]});d.rk={b1:rkInfo(sl.b1,bM,aM),b2:rkInfo(sl.b2,bM,aM),r1:rkInfo(sl.r1,bM,aM),r2:rkInfo(sl.r2,bM,aM)}}catch(x){}}origRes(d);if(LIVE){LIVE.data=d;if(LIVE.kind!=='x'&&E&&BBSIM.dmgAfter){E.dmg=BBSIM.dmgAfter();E.pitN=0;save()}}};/* what's still broken when your match ends goes back to the pits with you */
 window.bbTourRes=function(){if(!LIVE)return false;evModsOff();var L=LIVE,d=L.data;LIVE=null;if(L.kind==='x'){BBSIM.setLabels(null);BBSIM.setAINames(null);BBSIM.setNoRestart(false);BBSIM.setCarryCards({});window.bbQualDQ=false;bbSetTitle('Practice match');var rb0=document.getElementById('bbRestart');if(rb0)rb0.style.display='';E=L.keepE;if(window.bbMenu)bbMenu.st.inGame=false;var sc=d?{my:d.blue,op:d.red}:{my:0,op:0};if(d&&d.cards&&Object.keys(d.cards).some(function(k){return d.cards[k]==='R'&&(d.slots.b||[]).indexOf(+k)>=0}))sc.my=0;L.cb(sc);return true}BBSIM.setLabels(null);BBSIM.setAINames(null);BBSIM.setNoRestart(false);BBSIM.setCarryCards({});window.bbQualDQ=false;bbSetTitle('Practice match');var rb=document.getElementById('bbRestart');if(rb)rb.style.display='';if(!d){O.hidden=false;hub();return true}
  var SL=d.slots||{b:[],r:[]},CD=d.cards||{},dqB=SL.b.some(function(i){return CD[i]==='R'}),dqR=SL.r.some(function(i){return CD[i]==='R'}),fb=dqB?0:d.blue,fr=dqR?0:d.red,br=d.br||{b:{},r:{}};
  function S(t,tips){var x=br[t]||{};return{leave:x.leave||0,park:x.park||0,tips:tips}}
  var CDs=d.cards||{},DQT={};if(L.ids)Object.keys(CDs).forEach(function(rid){var tid=L.ids[+rid];if(tid==null)return;var t=team(tid);if(CDs[rid]==='Y')t.yc=1;if(CDs[rid]==='R'){t.yc=1;DQT[tid]=1;t.rc=(t.rc||0)+1}});
  if(L.kind==='q'){var m=E.quals[L.i],meRed=m.red.some(function(id){return team(id).me}),my={nf:(fb-(br.b.foul||0)),tips:d.bt,auto:(br.b.leave||0),end:(br.b.park||0),rp:dqB?0:rp(fb,fr,S('b',d.bt))},op={nf:(fr-(br.r.foul||0)),tips:d.rt,auto:(br.r.leave||0),end:(br.r.park||0),rp:dqR?0:rp(fr,fb,S('r',d.rt))};
   fb=d.blue;fr=d.red;my.nf=fb-(br.b.foul||0);op.nf=fr-(br.r.foul||0);my.rp=rp(fb,fr,S('b',d.bt));op.rp=rp(fr,fb,S('r',d.rt));var blk={};if(d.blk&&L.ids)Object.keys(d.blk).forEach(function(rid){var tid=L.ids[+rid];if(tid!=null)blk[tid]=d.blk[rid]});var dd=JSON.parse(JSON.stringify(d)),bk={r:meRed?dd.br.b:dd.br.r,b:meRed?dd.br.r:dd.br.b,rt:meRed?d.bt:d.rt,bt:meRed?d.rt:d.bt,cards:{},sl:dd.slots};if(dd.cards&&L.ids)Object.keys(dd.cards).forEach(function(rid){var tid=L.ids[+rid];if(tid!=null)bk.cards[tid]=dd.cards[rid]});record(m,meRed?{brk:bk,blk:blk,red:fb,blue:fr,R:my,B:op}:{brk:bk,blk:blk,red:fr,blue:fb,R:op,B:my});m.dq=Object.keys(DQT).map(Number);E.q=L.i+1;save()}
  else if(L.kind==='po'){var P=E.po,mm=L.m,mine=L.mine;if(fb===fr){O.hidden=false;hub();alert('It was a tie, so the match is played again (playoff ties are replayed).');return true}
   var w=fb>fr?mine:L.opp,l=w===mine?L.opp:mine;if(mm.fin){var F=P.fin;F.games.push({a:F.a===mine?fb:fr,b:F.b===mine?fb:fr});if(w===F.a)F.wa++;else F.wb++;if(finDone(F)){P.done=true;E.champ=F.wa>=finNeed(F,F.a)?F.a:F.b;E.phase='done';P.cur=null}}
   else{mm.res={red:mine===mm.r?fb:fr,blue:mine===mm.b?fb:fr,w:w,l:l}}save()}
  O.hidden=false;if(window.bbMenu)bbMenu.st.inGame=false;hub();return true};
 /* ---------- the main button: always the next thing to do ---------- */
 function next(){if(VIEW){var v=VIEW;VIEW=null;E=v.keepE;O.hidden=true;v.back();return}if(!E){create();return}
  if(E.phase==='qual'){var i=E.q;while(i<E.quals.length&&!E.quals[i].red.concat(E.quals[i].blue).some(function(id){return team(id).me})){if(!E.quals[i].res)simQ(E.quals[i]);i++}
   if(i>=E.quals.length){E.quals.forEach(function(m){if(!m.res)simQ(m)});E.q=E.quals.length;save();startSel();return}
   for(var k=E.q;k<i;k++)if(!E.quals[k].res)simQ(E.quals[k]);E.q=i;save();var m=E.quals[i],red=m.red.some(function(id){return team(id).me});playLive(red?m.red:m.blue,red?m.blue:m.red,{kind:'q',i:i});return}
  if(E.phase==='sel'){selStep();return}
  if(E.phase==='po'){var P=E.po;poBuild();var c=P.cur;if(!c){hub();return}if(c.fin){var F=P.fin;if(hasMe(F.a)||hasMe(F.b)){var mine=hasMe(F.a)?F.a:F.b,opp=mine===F.a?F.b:F.a;playLive(alliT(mine),alliT(opp),{kind:'po',m:{fin:1},mine:mine,opp:opp});return}
     while(!finDone(F)){var x=simPO(F.a,F.b);F.games.push({a:x.w===F.a?Math.max(x.red,x.blue):Math.min(x.red,x.blue),b:x.w===F.b?Math.max(x.red,x.blue):Math.min(x.red,x.blue)});if(x.w===F.a)F.wa++;else F.wb++}P.done=true;E.champ=F.wa>=finNeed(F,F.a)?F.a:F.b;E.phase='done';P.cur=null;save();hub();return}
   var live=null;c.ms.forEach(function(m){if(m.bye!==undefined||m.res)return;if(hasMe(m.r)||hasMe(m.b)){live=m;return}m.res=simPO(m.r,m.b)});save();
   if(live){var mine2=hasMe(live.r)?live.r:live.b,opp2=mine2===live.r?live.b:live.r;playLive(alliT(mine2),alliT(opp2),{kind:'po',m:live,mine:mine2,opp:opp2});return}
   poAdvance();hub();return}
  if(E.phase==='done'){if(E.season!=null){var ev=E;localStorage.removeItem('bb_event');E=null;O.hidden=true;if(window.bbSeasonDone)bbSeasonDone(ev);return}localStorage.removeItem('bb_event');setup()}}
 /* ---------- pages ---------- */
 function hub(){hubBase();pitDraw();if(PM)pmDraw()}
 function hubBase(){if(HEADLESS)return;O.hidden=false;$('evSeason').hidden=!(E&&E.season!=null&&!VIEW);$('evTabs').style.display='';$('evTitle').textContent=E.name;if($('evSimRest'))$('evSimRest').hidden=!!VIEW||E.phase==='done';var ph=E.phase,b=$('evMain'),played=E.quals.filter(function(m){return m.res}).length;
  var myN=E.quals.filter(function(m){return m.red.concat(m.blue).some(function(id){return team(id).me})}),myDone=myN.filter(function(m){return m.res}).length;if($('evSimOne'))$('evSimOne').hidden=!!VIEW||!((ph==='qual'&&myDone<6)||ph==='po');
  $('evPhase').textContent=ph==='qual'?'Qualifications \u00b7 your matches '+myDone+'/6 \u00b7 '+played+'/'+E.quals.length+' played':ph==='sel'?'Alliance selection':ph==='po'?'Playoffs':'Event complete';
  b.disabled=false;if(VIEW){b.textContent='Back to the season'}else b.textContent=ph==='qual'?(myDone<6?'Play Q'+(nextMine()+1)+' (your match)':'Finish qualifications'):ph==='sel'?(E.sel.offer?'Waiting for you':(E.sel.turn<E.sel.alli.length&&team(E.sel.alli[E.sel.turn].cap).me?'Your pick':'Next pick')):ph==='po'?'Next playoff round':(E.season!=null?'Back to the season':'New event');
  if(!VIEW&&ph==='sel'&&(E.sel.offer||(E.sel.turn<E.sel.alli.length&&team(E.sel.alli[E.sel.turn].cap).me)))b.disabled=true;
  [].slice.call($('evTabs').children).forEach(function(t){t.classList.toggle('on',t.dataset.t===tab)});page()}
 function nextMine(){for(var i=E.q;i<E.quals.length;i++)if(E.quals[i].red.concat(E.quals[i].blue).some(function(id){return team(id).me}))return i;return E.quals.length-1}
 function page(){var b=$('evBody');if(tab==='pts'){b.innerHTML=pPts();return}if(tab==='rank'||tab==='match'||tab==='epa')b.innerHTML=pQual();else if(tab==='alli')b.innerHTML=pAlli2()+brkView(false);else b.innerHTML=(E.po&&!E.po.v)?pPlayOld():pPlay2();[].slice.call(b.querySelectorAll('[data-qf]')).forEach(function(x){x.addEventListener('click',function(){QF=x.dataset.qf;page()})});
  [].slice.call(b.querySelectorAll('[data-pick]')).forEach(function(x){x.addEventListener('click',function(){var id=+x.dataset.pick;if(wouldDecline(id)){E.sel.declined[id]=1;E.sel.log.push(tn(id)+' declined your invitation');save();hub();alert(tn(id)+' declined your invitation \u2014 they want to captain their own alliance. Pick another team.');return}capPick(E.sel.turn,id);hub()})});
  var ac=b.querySelector('[data-acc]'),dc=b.querySelector('[data-dec]');if(ac)ac.addEventListener('click',function(){var o=E.sel.offer;E.sel.offer=null;capPick(o.i,o.id);hub()});if(dc)dc.addEventListener('click',function(){var o=E.sel.offer;E.sel.offer=null;E.sel.declined[o.id]=1;E.sel.log.push('You declined '+tn(E.sel.alli[o.i].cap));save();selStep()})}
 function epaOf(t){return window.bbSeasonEPA&&t.rid!=null?bbSeasonEPA(t.rid):null}
 /* event EPA: the same expected-points idea, worked out from this event's qualification matches */
 /* EVENT EPA: worked out only from this event's own matches. Everyone starts at the event's average (half an alliance score) and moves after each match by how far the alliance beat or missed what its two EPAs predicted. Auto and endgame come from qualification matches; teleop is the rest. */
 function evEPAfull(){var Q=E.quals.filter(function(m){return m.res}),n=Math.max(1,Q.length*2),sT=0,sA=0,sE=0;Q.forEach(function(m){sT+=m.res.R.nf+m.res.B.nf;sA+=m.res.R.auto+m.res.B.auto;sE+=m.res.R.end+m.res.B.end});
  var e={};E.teams.forEach(function(t){e[t.id]={t:sT/n/2,a:sA/n/2,e:sE/n/2,n:0}});var M=[];Q.forEach(function(m){M.push([m.red,m.res.R.nf,m.res.R.auto,m.res.R.end]);M.push([m.blue,m.res.B.nf,m.res.B.auto,m.res.B.end])});
  if(E.po)E.po.rounds.forEach(function(rd){rd.ms.forEach(function(m){if(m.bye||!m.res)return;M.push([alliT(m.r),m.res.red,null,null]);M.push([alliT(m.b),m.res.blue,null,null])})});
  for(var pass=0;pass<2;pass++)M.forEach(function(s){var ids=s[0],pt=0,pa=0,pe=0;ids.forEach(function(id){pt+=e[id].t;pa+=e[id].a;pe+=e[id].e});var k=pass?.15:.35,c=Math.max(1,ids.length);ids.forEach(function(id){var x=e[id];x.t+=k*(s[1]-pt)/c;if(s[2]!=null){x.a+=k*(s[2]-pa)/c;x.e+=k*(s[3]-pe)/c}if(!pass)x.n++})});
  Object.keys(e).forEach(function(k){var x=e[k];x.te=x.t-x.a-x.e});return e}
 function evEPA(){var f=evEPAfull(),o={};Object.keys(f).forEach(function(k){o[k]=f[k].t});return o}
 function pEPA(){var f=evEPAfull(),R=ranks(),rk={};R.forEach(function(x,i){rk[x.id]={r:i+1,x:x}});var L=E.teams.slice().sort(function(a,b){return f[b.id].t-f[a.id].t});
  function pill(v){return '<span style="display:inline-block;min-width:44px;text-align:center;padding:3px 8px;border-radius:7px;background:#20406e;color:#cfe3ff;font-weight:700">'+v.toFixed(1)+'</span>'}
  var h='<table><thead><tr><th>EPA RANK</th><th>TEAM</th><th>EPA</th><th>AUTO EPA</th><th>TELEOP EPA</th><th>ENDGAME EPA</th><th>W-L-T</th><th>AVG SCORE</th><th>SHOTS BLOCKED</th><th>EVENT RANK</th><th>MATCHES</th></tr></thead><tbody>';
  L.forEach(function(t,i){var q=rk[t.id],x=q.x,v=f[t.id];h+='<tr'+(t.me?' class="me"':'')+'><td>'+(i+1)+'</td><td><span data-tp="'+t.id+'">'+t.num+' '+t.name+'</span></td><td>'+pill(v.t)+'</td><td>'+pill(v.a)+'</td><td>'+pill(v.te)+'</td><td>'+pill(v.e)+'</td><td>'+x.w+'-'+x.l+'-'+x.t+'</td><td>'+x.anf.toFixed(1)+'</td><td>'+x.blk+'</td><td>'+q.r+'</td><td>'+v.n+'</td></tr>'});
  return h+'</tbody></table><p class="note">EPA here counts only this event\'s matches (qualifications and playoffs). Everyone starts at the event average and moves after each match by how far their alliance beat or missed what its EPAs predicted.</p>'}

 function evProf(id){var t=team(id),R=ranks(),x=R.filter(function(q){return q.id===id})[0],rk=R.indexOf(x)+1,ep=evEPA()[id],sea=window.bbSeasonTeam&&t.rid!=null?bbSeasonTeam(t.rid):null,P=$('evProf');
  var ms=E.quals.filter(function(m){return m.red.indexOf(id)>=0||m.blue.indexOf(id)>=0});
  var h='<div class="pc"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><div><h3 style="margin:0;font:700 24px Orbitron,system-ui,sans-serif">'+t.num+' '+t.name+'</h3><span class="note">'+(t.me?'Your team':'Robot: '+RN[t.model]+' \u00b7 level '+t.lvl)+'</span></div><button type="button" id="evPX">Close</button></div>';
  h+='<div class="kv2"><div><small>Rank here</small><b>'+rk+' / '+E.teams.length+'</b></div><div><small>W-L-T</small><b>'+x.w+'-'+x.l+'-'+x.t+'</b></div><div><small>Wins</small><b>'+x.w+'</b></div><div><small>RS</small><b>'+x.rs.toFixed(2)+'</b></div><div><small>EPA</small><b>'+ep.toFixed(1)+'</b></div><div><small>Shots blocked</small><b>'+x.blk+'</b></div><div><small>Avg score</small><b>'+x.anf.toFixed(1)+'</b></div><div><small>High</small><b>'+x.hi+'</b></div><div><small>Avg tips</small><b>'+x.atips.toFixed(2)+'</b></div></div>';
  if(sea)h+='<h4 style="margin:14px 0 6px">Season</h4><div class="kv2"><div><small>Season record</small><b>'+sea.w+'-'+sea.l+'-'+sea.t+'</b></div><div><small>Season EPA</small><b>'+sea.epa.toFixed(1)+'</b></div><div><small>Event wins</small><b>'+sea.wins+'</b></div><div><small>Shots blocked</small><b>'+sea.blk+'</b></div><div><small>Banners</small><b>'+sea.ban+'</b></div></div>';
  h+='<h4 style="margin:14px 0 6px">Matches here</h4><table><tbody>'+ms.map(function(m){var red=m.red.indexOf(id)>=0,r=m.res,my=r?(red?r.red:r.blue):null,op=r?(red?r.blue:r.red):null,pa=(red?m.red:m.blue).filter(function(q){return q!==id}),oo=red?m.blue:m.red;return '<tr><td>Q'+m.n+'</td><td class="'+(red?'red':'blue')+'">'+(red?'Red':'Blue')+'</td><td style="text-align:left">with '+pa.map(tn).join(', ')+' vs '+oo.map(tn).join(', ')+'</td><td>'+(r?my+' \u2013 '+op:'')+'</td><td>'+(r?(my>op?'W':my<op?'L':'T'):'')+'</td><td>'+(r&&r.blk&&r.blk[id]?r.blk[id]+' blocked':'')+'</td></tr>'}).join('')+'</tbody></table></div>';
  P.innerHTML=h;P.hidden=false;$('evPX').addEventListener('click',function(){P.hidden=true})}
 /* ---------- event pages, new look ---------- */
 var QF='all';
 function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
 function tLabel(id,extra){var t=team(id);return '<span data-tp="'+id+'" class="tnm'+(t.me?' me':'')+'"><b>'+t.num+'</b> '+esc(t.name)+'</span>'+(extra||'')}
 function rpDots(S,tips,rp){var sw=S?(S.leave+S.park>=16):rp>=4,p1=tips>=4,p2=tips>=7;return '<span class="dots">'+[sw,p1,p2].map(function(o){return '<i'+(o?' class="on"':'')+'></i>'}).join('')+'</span>'}
 function pQual(){var Q=E.quals,pl=Q.filter(function(m){return m.res}).length,R=ranks(),EP=evEPA();
  var h='<div class="qv"><div><div class="qh"><h3>QUALIFICATIONS</h3><span>'+pl+' of '+Q.length+' played</span></div><div class="qbar"><i style="width:'+(Q.length?pl/Q.length*100:0)+'%"></i></div>';
  h+='<div class="seg">'+[['all','All'],['up','Upcoming'],['done','Played'],['mine','Mine']].map(function(x){return '<button type="button" data-qf="'+x[0]+'"'+(QF===x[0]?' class="on"':'')+'>'+x[1]+'</button>'}).join('')+'</div><div class="qlist">';
  Q.forEach(function(m,qi){var r=m.res,mine=m.red.concat(m.blue).some(function(id){return team(id).me});if(QF==='up'&&r||QF==='done'&&!r||QF==='mine'&&!mine)return;var k=r&&r.brk;
   function side(ids,sur,cls){return '<div class="qt '+cls+'">'+ids.map(function(id,i){var dq=m.dq&&m.dq.indexOf(id)>=0;return '<div class="'+(dq?'dq':'')+'">'+tLabel(id,(sur&&sur[i]?' <small class="sur">S</small>':'')+(dq?' <small class="dqt">DQ</small>':''))+'</div>'}).join('')+'</div>'}
   function sc(cls,v,o,S,tips,rp){return '<div class="qs '+cls+(r&&v>o?' win':'')+'">'+(r?'<b>'+v+'</b><small>'+rp+' RP '+rpDots(S,tips,rp)+'</small>':'<b class="tbd">\u2013</b>')+'</div>'}
   h+='<div class="qm'+(mine?' mine':'')+(r?' done':'')+'"'+(r?' data-qm="'+qi+'" title="Show the score breakdown"':'')+'><div class="qn">Q'+m.n+'</div>'+side(m.red,m.sur.r,'red')+sc('red',r?r.red:0,r?r.blue:0,k&&k.r,r?r.R.tips:0,r?r.R.rp:0)+sc('blue',r?r.blue:0,r?r.red:0,k&&k.b,r?r.B.tips:0,r?r.B.rp:0)+side(m.blue,m.sur.b,'blue')+'</div>'});
  h+='</div></div><div><div class="qh"><h3>RANKINGS</h3></div><table class="rk"><thead><tr><th>#</th><th>TEAM</th><th>RS</th><th>W-L-T</th><th>AVG</th><th>EPA</th><th>BLK</th><th>AUTO</th><th>END</th><th>PL</th></tr></thead><tbody>';
  R.forEach(function(x,i){var t=team(x.id);h+='<tr'+(t.me?' class="me"':'')+'><td>'+(i+1)+'</td><td>'+tLabel(x.id,t.rc?' <span class="cd r"></span>':t.yc?' <span class="cd y"></span>':'')+'</td><td class="rsv">'+x.rs.toFixed(2)+'</td><td>'+x.w+'-'+x.l+'-'+x.t+'</td><td>'+x.anf.toFixed(1)+'</td><td>'+EP[x.id].toFixed(1)+'</td><td>'+(x.blk||'-')+'</td><td>'+x.aauto.toFixed(1)+'</td><td>'+x.aend.toFixed(1)+'</td><td>'+x.n+'</td></tr>'});
  return h+'</tbody></table></div></div>'}
 function pAlli2(){var R=ranks(),rk={};R.forEach(function(x,i){rk[x.id]=x});if(!E.sel&&!E.alli.length){var k=nAlli(),h0='<div class="qh"><h3>ALLIANCE SELECTION</h3><span>starts after the last qualification match</span></div><div class="as"><div class="ag">';
   for(var a=0;a<k;a++)h0+='<div class="ac"><h4>ALLIANCE '+(a+1)+'</h4><div class="ar"><small>CAPTAIN</small><span class="aph">TBD</span></div><div class="ar"><small>PICK</small><span class="aph">TBD</span></div></div>';
   h0+='</div><div class="av"><div class="qh"><h3 style="font-size:15px">CURRENT RANKINGS</h3><span>'+R.length+'</span></div>';R.forEach(function(x,i){var t=team(x.id);h0+='<div class="ai'+(t.me?' me':'')+'"><span class="n">'+(i+1)+'</span>'+tLabel(x.id)+'<span class="rsv">'+x.rs.toFixed(2)+'</span></div>'});
   return h0+'</div></div><p class="note">'+k+' alliances of 2 teams. When qualifications end, the top-ranked team captains Alliance 1 and picks a partner; then the best-ranked team left captains the next alliance, and so on.</p>'}
  var S=E.sel||{alli:E.alli,turn:99,log:[],taken:{},declined:{}},mineTurn=E.phase==='sel'&&S.turn<S.alli.length&&S.alli[S.turn].cap!=null&&team(S.alli[S.turn].cap).me&&!S.offer;
  var h='<div class="qh"><h3>ALLIANCE SELECTION</h3>'+(E.phase==='sel'?'<span>'+(mineTurn?'Your pick: choose a partner from the list':S.turn<S.alli.length?'Alliance '+(S.turn+1)+' is picking':'')+'</span>':'')+'</div>';
  if(S.offer){var c=S.alli[S.offer.i].cap;h+='<div class="champ" style="font-size:16px">Alliance '+(S.offer.i+1)+' ('+tn(c)+' '+esc(team(c).name)+') invites you! <button type="button" class="go" data-acc>Accept</button> <button type="button" data-dec>Decline</button></div>'}
  h+='<div class="as"><div class="ag">';
  S.alli.forEach(function(a,i){function row(lb,id,ph){return '<div class="ar"><small>'+lb+'</small>'+(id!=null?tLabel(id):'<span class="aph">'+(ph||'')+'</span>')+'</div>'}h+='<div class="ac'+(i===S.turn&&E.phase==='sel'?' on':'')+'"><h4>ALLIANCE '+(i+1)+'</h4>'+row('CAPTAIN',a.cap)+row('PICK',a.pick,i===S.turn&&E.phase==='sel'?'choosing\u2026':'')+'</div>'});
  h+='</div><div class="av"><div class="qh"><h3 style="font-size:15px">AVAILABLE</h3><span>'+(E.phase==='sel'?R.filter(function(x){return !S.taken[x.id]}).length:0)+'</span></div>';
  if(E.phase==='sel')R.forEach(function(x,i){if(S.taken[x.id])return;var t=team(x.id),dec=S.declined[x.id];h+='<div class="ai'+(t.me?' me':'')+'"><span class="n">'+(i+1)+'</span>'+tLabel(x.id)+'<span class="rsv">'+x.rs.toFixed(2)+'</span>'+(mineTurn&&!dec?'<button type="button" data-pick="'+x.id+'">Pick</button>':dec?'<small class="aph">declined</small>':'')+'</div>'});
  else h+='<p class="note">Selection is finished.</p>';
  return h+'</div></div>'+(S.log&&S.log.length?'<p class="note">'+S.log.slice(-6).join(' \u00b7 ')+'</p>':'')}
 function skel(k){var slots=k<=2?[1,2]:k<=4?[1,4,2,3]:[1,8,4,5,2,7,3,6],U=slots.map(function(s){return s<=k?s:0}),L=[],rounds=[],n=0,g=0;
  if(k<=2)return{rounds:[],fin:{a:1,b:2}};
  while(g++<12){var Ua=U.filter(Boolean);if(rounds.length&&Ua.length+L.length===2)break;var ms=[],NU=[],NL=[],drop=[];
   for(var i=0;i<U.length;i+=2){var x=U[i],y=U[i+1];if(x&&y){var mm={br:'Upper',r:x,b:y,n:++n};ms.push(mm);NU.push('W'+mm.n);drop.push('L'+mm.n)}else if(x||y)NU.push(x||y)}
   for(var j=0;j+1<L.length;j+=2){var ml={br:'Lower',r:L[j],b:L[j+1],n:++n};ms.push(ml);NL.push('W'+ml.n)}if(L.length%2)NL.push(L[L.length-1]);
   rounds.push({ms:ms});U=NU;var LL=[];if(NL.length&&drop.length){for(var q=0;q<Math.max(NL.length,drop.length);q++){if(NL[q]!=null)LL.push(NL[q]);if(drop[q]!=null)LL.push(drop[q])}}else LL=NL.concat(drop);L=LL}
  var two=U.filter(Boolean).concat(L);return{rounds:rounds,fin:{a:two[0],b:two[1]}}}
 function skelHTML(k){var S=skel(k),W=180,H=52,GX=40,boxes=[],maxU=0,maxL=0;S.rounds.forEach(function(rd){maxU=Math.max(maxU,rd.ms.filter(function(m){return m.br==='Upper'}).length);maxL=Math.max(maxL,rd.ms.filter(function(m){return m.br==='Lower'}).length)});
  var slot=H+26,hU=Math.max(1,maxU)*slot,top=20,lTop=top+hU+30,hL=Math.max(0,maxL)*slot;
  S.rounds.forEach(function(rd,c){var U=rd.ms.filter(function(m){return m.br==='Upper'}),L=rd.ms.filter(function(m){return m.br==='Lower'});U.forEach(function(m,i){boxes.push({m:m,x:12+c*(W+GX),y:top+(i+.5)*hU/U.length-H/2,c:c})});L.forEach(function(m,i){boxes.push({m:m,x:12+c*(W+GX),y:lTop+(i+.5)*Math.max(hL,slot)/L.length-H/2,c:c})})});
  var fx=12+S.rounds.length*(W+GX),fy=S.rounds.length?(top+hU+lTop)/2-H/2:20,fw=W+60,totH=S.rounds.length?lTop+Math.max(hL,slot)+20:H+60,byN={};boxes.forEach(function(b){byN[b.m.n]=b});
  var lines='';function link(tok,x2,y2){if(typeof tok!=='string'||tok.charAt(0)!=='W')return;var p=byN[+tok.slice(1)];if(!p)return;var x1=p.x+W,y1=p.y+H/2,mx=x1+GX/2;lines+='<path d="M'+x1+' '+y1+'H'+mx+'V'+y2+'H'+x2+'"/>'}
  boxes.forEach(function(b){link(b.m.r,b.x,b.y+H*.25+4);link(b.m.b,b.x,b.y+H*.75+4)});link(S.fin.a,fx,fy+H*.25+4);link(S.fin.b,fx,fy+H*.75+4);
  function lab(tok){if(typeof tok==='number')return '<span class="sd">'+tok+'</span><span class="nm">Alliance '+tok+'</span>';var w=tok.charAt(0)==='W';return '<span class="sd"></span><span class="nm"><small style="font-size:11.5px">'+(w?'Winner':'Loser')+' of Match '+tok.slice(1)+'</small></span>'}
  function row(tok,cls,cols){var s='';for(var i=0;i<cols;i++)s+='<span class="sc '+cls+'"></span>';return '<div class="br '+cls+'">'+lab(tok)+s+'</div>'}
  var h='<div class="brk2" style="height:'+(totH+20)+'px;width:'+(fx+fw+20)+'px"><svg class="bl" width="'+(fx+fw+20)+'" height="'+(totH+20)+'">'+lines+'</svg>'+(S.rounds.length?'<div class="blab" style="top:0">UPPER BRACKET</div>'+(maxL?'<div class="blab" style="top:'+(lTop-22)+'px">LOWER BRACKET</div>':''):'');
  boxes.forEach(function(b){h+='<div class="bx" style="left:'+b.x+'px;top:'+b.y+'px;width:'+W+'px"><em>Match '+b.m.n+'</em>'+row(b.m.r,'red',1)+row(b.m.b,'blue',1)+'</div>'});
  h+='<div class="bx fin" style="left:'+fx+'px;top:'+fy+'px;width:'+fw+'px"><em>Finals \u00b7 best of 3</em>'+row(S.fin.a,'red',3)+row(S.fin.b,'blue',3)+'</div></div>';return '<div style="overflow:auto">'+h+'</div>'}
 function pPlay2(){return brkView(true)}
 /* the full bracket, from the start: seeds fill in during alliance selection, results as matches are played */
function pPlayOld(){if(!E.po)return '<div class="qh"><h3>PLAYOFFS</h3><span>'+nAlli()+' alliances \u00b7 starts after alliance selection</span></div>'+skelHTML(nAlli())+'<p class="note">Double elimination: an alliance is out after its second loss; the finals are best of 3. Seeds fill in when alliance selection is done.</p>';
  var P=E.po,rounds=P.rounds.concat(P.cur&&P.cur.ms?[P.cur]:[]),W=180,H=52,GX=40,boxes=[],n=0,maxU=0,maxL=0;
  rounds.forEach(function(rd){var u=rd.ms.filter(function(m){return !m.bye&&m.br==='Upper'}).length,l=rd.ms.filter(function(m){return !m.bye&&m.br==='Lower'}).length;maxU=Math.max(maxU,u);maxL=Math.max(maxL,l)});
  var slot=H+26,hU=Math.max(1,maxU)*slot,top=20,lTop=top+hU+30,hL=Math.max(0,maxL)*slot;
  rounds.forEach(function(rd,c){var U=rd.ms.filter(function(m){return !m.bye&&m.br==='Upper'}),L=rd.ms.filter(function(m){return !m.bye&&m.br==='Lower'});
   U.forEach(function(m,i){boxes.push({m:m,x:12+c*(W+GX),y:top+(i+.5)*hU/U.length-H/2,c:c,n:++n})});L.forEach(function(m,i){boxes.push({m:m,x:12+c*(W+GX),y:lTop+(i+.5)*Math.max(hL,slot)/L.length-H/2,c:c,n:++n})})});
  var fx=12+rounds.length*(W+GX),F=P.fin,totH=lTop+Math.max(hL,slot)+20,fy=(top+hU+lTop)/2-H/2,fw=W+60;
  function last(seed,before){for(var k=boxes.length-1;k>=0;k--){var b=boxes[k];if(b.c<before&&(b.m.r===seed||b.m.b===seed))return b}return null}
  var lines='';boxes.forEach(function(b){if(!b.c)return;[b.m.r,b.m.b].forEach(function(s,k){var p=last(s,b.c);if(!p||!p.m.res||p.m.res.w!==s)return;var x1=p.x+W,y1=p.y+H/2,x2=b.x,y2=b.y+(k?H*.75:H*.25)+4,mx=x1+GX/2;lines+='<path d="M'+x1+' '+y1+'H'+mx+'V'+y2+'H'+x2+'"/>'})});
  if(F)[F.a,F.b].forEach(function(s,k){var p=last(s,999);if(!p)return;var x1=p.x+W,y1=p.y+H/2,y2=fy+(k?H*.75:H*.25)+4,mx=fx-GX/2;lines+='<path d="M'+x1+' '+y1+'H'+mx+'V'+y2+'H'+fx+'"/>'});
  function row(seed,cls,scores,win,rowWin){var me=hasMe(seed);return '<div class="br '+cls+(rowWin?' w':'')+(me?' me':'')+'"><span class="sd">'+seed+'</span><span class="nm">Alliance '+seed+'<small>'+alliT(seed).map(tn).join(' ')+'</small></span>'+scores.map(function(s){return '<span class="sc '+cls+(s.w?' sw':'')+'">'+(s.v==null?'':s.v)+'</span>'}).join('')+'</div>'}
  var h='<div class="brk2" style="height:'+(totH+20)+'px;width:'+(fx+fw+20)+'px"><svg class="bl" width="'+(fx+fw+20)+'" height="'+(totH+20)+'">'+lines+'</svg>';
  if(maxL)h+='<div class="blab" style="top:'+(lTop-22)+'px">LOWER BRACKET</div>';h+='<div class="blab" style="top:0">UPPER BRACKET</div>';
  boxes.forEach(function(b){var m=b.m,r=m.res;h+='<div class="bx" style="left:'+b.x+'px;top:'+b.y+'px;width:'+W+'px"><em>Match '+b.n+'</em>'+row(m.r,'red',[{v:r?r.red:null,w:r&&r.red>r.blue}],0,r&&r.w===m.r)+row(m.b,'blue',[{v:r?r.blue:null,w:r&&r.blue>r.red}],0,r&&r.w===m.b)+'</div>'});
  if(F){var ga=F.games.map(function(g){return{v:g.a,w:g.a>g.b}}),gb=F.games.map(function(g){return{v:g.b,w:g.b>g.a}});if(!ga.length){ga=[{v:null}];gb=[{v:null}]}
   h+='<div class="bx fin" style="left:'+fx+'px;top:'+fy+'px;width:'+fw+'px"><em>Finals \u00b7 best of 3</em>'+row(F.a,'red',ga,0,E.champ===F.a)+row(F.b,'blue',gb,0,E.champ===F.b)+'</div>'}
  h+='</div>';var top2=E.champ?'<div class="champ">\ud83c\udfc6 Winners: Alliance '+E.champ+' \u00b7 '+alliT(E.champ).map(function(id){return tn(id)+' '+esc(team(id).name)}).join(' & ')+(hasMe(E.champ)?' \u2014 that\'s you!':'')+'</div>':'';
  return top2+'<div style="overflow:auto">'+h+'</div><p class="note">Winners move right in the upper bracket; a loss drops an alliance to the lower bracket, and a second loss knocks it out. Your alliance is highlighted.</p>'}
  function brkView(full){var k=E.alli.length||(E.sel?E.sel.alli.length:nAlli()),bk=bkey(k),D=BRK[bk]||[],P=E.po&&E.po.v===2?E.po:null,cur=P&&P.cur&&P.cur.ms?P.cur.ms:[],played={};
  if(P)P.rounds.forEach(function(rd){rd.ms.forEach(function(m){played[m.id]=m})});cur.forEach(function(m){if(!played[m.id])played[m.id]=m});
  function aT(seed){var A=E.alli.length?E.alli:(E.sel?E.sel.alli:[]),a=A[seed-1];return a?[a.cap,a.pick].filter(function(x){return x!=null}):[]}
  function lbl(x){if(x.s)return x.s<=k?'Alliance '+x.s:'bye';return (x.w?'Winner':'Loser')+' of M'+(x.w||x.l)}
  function seedOf(x){if(!P)return x.s&&x.s<=k?x.s:null;var v=bsrc(P,x);return v==null?null:v}
  function row(seed,ph,score,win,lose,side){if(seed==null)return '<div class="bxr tbd"><span class="sd">–</span><span class="nm">'+ph+'</span><span class="sc"></span></div>';var ts=aT(seed),me=ts.some(function(id){return team(id).me});
   return '<div class="bxr '+(side==='red'?'rd':'bu')+(win?' bw':'')+(lose?' bxl':'')+(me?' me':'')+'"><span class="sd">'+seed+'</span><span class="nm">'+(ts.length?ts.map(tn).join(' · '):'Alliance '+seed)+'</span><span class="sc">'+(score==null?'':score)+'</span></div>'}
  /* layout: every match at its place in the real FTC bracket; upper bracket on top, lower below, finals on the right, joined by lines
     (solid blue: the winner moves on; dashed gold: the loser drops to the lower bracket) */
  var W=180,GX=42,SL=104,HD=26,RH=34,BH=HD+2*RH,T0=40,POS={4:{1:[0,0],2:[1,0],4:[.5,0],3:[0,1],5:[0,1]},8:{1:[0,0],2:[1,0],3:[2,0],4:[3,0],7:[.5,0],8:[2.5,0],11:[1.5,0],5:[0,1],6:[1,1],9:[0,1],10:[1,1],12:[.5,1],13:[.5,1]}}[bk]||{},
   NU=bk===8?4:bk===4?2:0,NL=bk===8?2:bk===4?1:0,LB=T0+NU*SL+46,col={},box={};
  D.forEach(function(rd,ri){rd.forEach(function(d){col[d.id]=ri})});
  Object.keys(POS).forEach(function(id){var q=POS[id];box[id]={x:col[id]*(W+GX),y:(q[1]?LB:T0)+q[0]*SL}});
  var fin=bk===2?null:BFIN[bk],fx=D.length*(W+GX),fy=fin?(box[fin.a.w].y+box[fin.b.w].y)/2:T0,totW=fx+W+8,totH=Math.max(NL?LB+NL*SL:T0+BH+20,fy+BH+130);
  function rowY(id,ix){var b=id==='F'?{x:fx,y:fy}:box[id];return b.y+HD+RH*ix+RH/2}
  var paths='';function link(x,toId,ix){if(!x||x.s)return;var src=box[x.w||x.l];if(!src)return;var lose=!!x.l,done=P&&P.res[x.w||x.l],x1=src.x+W,y1=src.y+HD+RH,x2=(toId==='F'?fx:box[toId].x),y2=rowY(toId,ix),mx=x1+(lose?GX*.62:GX*.38);
   if(lose&&x2-x1>GX+5)mx=x1+GX*.62;if(!lose&&x2-x1>GX+5)mx=x2-GX*.5;
   var r=6,dy=y2>y1?1:-1,d=Math.abs(y2-y1)<2*r?'M'+x1+' '+y1+'H'+mx+'V'+y2+'H'+(x2-3):'M'+x1+' '+y1+'H'+(mx-r)+'Q'+mx+' '+y1+' '+mx+' '+(y1+dy*r)+'V'+(y2-dy*r)+'Q'+mx+' '+y2+' '+(mx+r)+' '+y2+'H'+(x2-3);
   paths+='<path class="'+(lose?'ln-l':'ln-w')+(done?' on':'')+'" d="'+d+'" marker-end="url(#'+(lose?'arL':'arW')+')"/>'}
  D.forEach(function(rd){rd.forEach(function(d){link(d.a,d.id,0);link(d.b,d.id,1)})});if(fin){link(fin.a,'F',0);link(fin.b,'F',1)}
  var h='<div class="bk"><div class="bkwrap" style="width:'+totW+'px;height:'+totH+'px">';
  for(var c=0;c<D.length;c++)h+='<div class="bkh" style="left:'+c*(W+GX)+'px;width:'+W+'px">Round '+(c+1)+'</div>';h+='<div class="bkh" style="left:'+fx+'px;width:'+W+'px">Finals</div>';
  if(NU){h+='<div class="bksec" style="top:'+(T0-16)+'px">UPPER BRACKET</div><div class="bkleg"><span class="lw"></span>advances <span class="ll"></span>drops</div>';h+='<div class="bkdiv" style="top:'+(LB-30)+'px"></div><div class="bksec lo" style="top:'+(LB-22)+'px">LOWER BRACKET</div>'}
  h+='<svg class="bkln" width="'+totW+'" height="'+totH+'"><defs><marker id="arW" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L6 3L0 6z" fill="#3d9bff"/></marker><marker id="arL" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L6 3L0 6z" fill="#e0a52a"/></marker></defs>'+paths+'</svg>';
  D.forEach(function(rd){rd.forEach(function(d){var b=box[d.id],m=played[d.id],r=m&&m.res,sa=seedOf(d.a),sb=seedOf(d.b),live=P&&cur.some(function(x){return x.id===d.id})&&!r,bye=m&&m.bye!==undefined;
    if(!m&&P&&((d.a.s&&!sa)||(d.b.s&&!sb)))bye=true;
    h+='<div class="bkm'+(live?' live':'')+(bye?' bye':'')+'" style="left:'+b.x+'px;top:'+b.y+'px;width:'+W+'px"><div class="bkt"><b>MATCH '+d.id+'</b><span>'+(bye?'bye':live?'up next':d.br==='U'?'upper':'lower')+'</span></div>';
    if(bye){var adv=m?m.bye:(sa||sb);h+=(adv==null?row(null,'—'):row(adv,'',null,true,false,'red'))+row(null,'bye')}
    else h+=row(r?m.r:sa,lbl(d.a),r?r.red:null,r&&r.w===m.r,r&&r.l===m.r,'red')+row(r?m.b:sb,lbl(d.b),r?r.blue:null,r&&r.w===m.b,r&&r.l===m.b,'blue');h+='</div>'})});
  /* the finals */var F=P&&P.fin,fa=F?F.a:null,fb=F?F.b:null;if(!F&&P&&fin){fa=seedOf(fin.a);fb=seedOf(fin.b)}else if(!F&&bk===2){fa=1;fb=2}
  var up=F?F.up:(bk===2?null:fa),need=function(s){return bk===2?2:(s===up?1:2)};
  h+='<div class="bkm fin'+(F&&!P.done?' live':'')+'" style="left:'+fx+'px;top:'+fy+'px;width:'+W+'px"><div class="bkt"><b>FINALS</b><span>'+(E.champ?'<em>champion</em>':bk===2?'best of 3':F&&!P.done?'up next':'')+'</span></div>';
  [[fa,F?F.wa:0],[fb,F?F.wb:0]].forEach(function(q,ix){var sd=q[0];if(sd==null){h+=row(null,bk===2?'Alliance '+(ix+1):ix?'Lower winner':'Upper winner');return}
   var ts=aT(sd),me=ts.some(function(id){return team(id).me}),won=E.champ===sd;h+='<div class="bxr '+(ix?'bu':'rd')+(won?' bw':'')+(E.champ&&!won?' bxl':'')+(me?' me':'')+'"><span class="sd">'+sd+'</span><span class="nm">'+(ts.length?ts.map(tn).join(' · '):'Alliance '+sd)+'</span><span class="fw">'+'●'.repeat(q[1])+'<i>'+'○'.repeat(Math.max(0,need(sd)-q[1]))+'</i></span><span class="sc">'+q[1]+'</span></div>'});
  h+='</div>';if(bk!==2)h+='<div class="bkrule" style="left:'+fx+'px;top:'+(fy-22)+'px;width:'+W+'px">Upper needs 1 win · lower needs 2</div>';if(E.champ)h+='<div class="bkchamp" style="left:'+fx+'px;top:'+(fy+BH+14)+'px;width:'+W+'px">🏆 Alliance '+E.champ+'<small>'+aT(E.champ).map(function(id){return tn(id)+' '+esc(team(id).name)}).join(' & ')+'</small></div>';
  h+='</div></div>';
  var note=full?'<p class="note">FTC double elimination: lose in the upper bracket and you drop to the lower bracket; lose in the lower bracket and you’re out. In the finals the upper-bracket alliance only has to win once; the lower-bracket alliance has to win twice. Your alliance is highlighted.</p>':'';
  return (full?'<div class="qh"><h3>PLAYOFFS</h3><span>'+k+' alliances · double elimination</span></div>':'<div class="qh" style="margin-top:20px"><h3 style="font-size:16px">PLAYOFF BRACKET</h3></div>')+h+note}
 function pRank(){var R=ranks(),EP=evEPA(),h='<table><thead><tr><th>RANK</th><th>TEAM</th><th>RS</th><th>W-L-T</th><th>AVG SCORE</th><th>EPA</th><th>AVG TIPS</th><th>BLOCKED</th><th>PLAYED</th></tr></thead><tbody>';
  R.forEach(function(x,i){var t=team(x.id);h+='<tr'+(t.me?' class="me"':'')+'><td>'+(i+1)+'</td><td><span data-tp="'+t.id+'">'+t.num+' '+t.name+'</span>'+(t.rc?' <span title="red card" style="display:inline-block;width:8px;height:11px;background:#ff3b3b;border-radius:2px"></span>':t.yc?' <span title="yellow card" style="display:inline-block;width:8px;height:11px;background:#ffd400;border-radius:2px"></span>':'')+'</td><td class="rs">'+x.rs.toFixed(2)+'</td><td>'+x.w+'-'+x.l+'-'+x.t+'</td><td>'+x.anf.toFixed(1)+'</td><td>'+EP[t.id].toFixed(1)+'</td><td>'+x.atips.toFixed(2)+'</td><td>'+x.blk+'</td><td>'+x.n+'</td></tr>'});
  return h+'</tbody></table><p class="note">Ranked by RS (average ranking points), then average score. EPA counts only this event. Click a team for its full profile.</p>'}
 function tl(ids,sur){return ids.map(function(id,k){var t=team(id);return '<span data-tp="'+id+'"'+(t.me?' style="color:#6fd3ff"':'')+'>'+t.num+(sur&&sur[k]?'*':'')+'</span>'}).join(' ')}
 function showBreak(qi){var m=E.quals[qi];if(!m||!m.res)return;var r=m.res,k=r.brk,Rb=document.getElementById('bbres');if(!Rb)return;
  var z={leave:0,park:0,hive:0,cell:0,flower:0,garden:0,foul:0},br=k?{r:k.r,b:k.b}:{r:z,b:z};if(!k){br={r:{leave:0,park:0,hive:r.red,cell:0,flower:0,garden:0,foul:0},b:{leave:0,park:0,hive:r.blue,cell:0,flower:0,garden:0,foul:0}}}
  var cards={},ids={r:[100,101],b:[102,103]};if(k&&k.cards)Object.keys(k.cards).forEach(function(tid){var t=+tid,pos=m.red.indexOf(t)>=0?ids.r[m.red.indexOf(t)]:m.blue.indexOf(t)>=0?ids.b[m.blue.indexOf(t)]:null;if(pos!=null)cards[pos]=k.cards[tid]});
  var D={red:r.red,blue:r.blue,rt:k?k.rt:(r.R?r.R.tips:0),bt:k?k.bt:(r.B?r.B.tips:0),br:br,cards:cards,slots:{r:ids.r,b:ids.b},nums:{},log:[],tn:{r1:tn(m.red[0]),r2:m.red[1]!=null?tn(m.red[1]):'',b1:tn(m.blue[0]),b2:m.blue[1]!=null?tn(m.blue[1]):''}};
  var bM=rankMap(qi-1),aM=rankMap(qi);if(qi===0)bM={};D.rk={r1:rkInfo(m.red[0],bM,aM),r2:rkInfo(m.red[1],bM,aM),b1:rkInfo(m.blue[0],bM,aM),b2:rkInfo(m.blue[1],bM,aM)};
  var home=Rb.parentNode;O.appendChild(Rb);Rb.style.zIndex='20';var oq=window.bbQualDQ;window.bbQualDQ=true;bbSetTitle('Qualification '+m.n+' of '+E.quals.length);window.bbShowResults(D);
  window.bbResView=function(){window.bbResView=null;Rb.hidden=true;Rb.style.zIndex='';home.appendChild(Rb);window.bbQualDQ=oq;bbSetTitle('Practice match')}}
 function pMatch(){var h='<table><thead><tr><th>MATCH</th><th>RED ALLIANCE</th><th></th><th style="text-align:left">BLUE ALLIANCE</th><th>RED SCORE</th><th>BLUE SCORE</th></tr></thead><tbody>';
  E.quals.forEach(function(m){var mine=m.red.concat(m.blue).some(function(id){return team(id).me}),r=m.res;h+='<tr'+(mine?' class="me"':'')+(r?' data-qm="'+(m.n-1)+'" style="cursor:pointer" title="Show the score breakdown"':'')+'><td>Q'+m.n+'</td><td class="red">'+tl(m.red,m.sur.r)+'</td><td>vs</td><td class="blue" style="text-align:left">'+tl(m.blue,m.sur.b)+'</td><td class="red'+(r&&r.red>r.blue?' win':'')+'">'+(r?r.red:'')+'</td><td class="blue'+(r&&r.blue>r.red?' win':'')+'">'+(r?r.blue:'')+'</td></tr>'});
  return h+'</tbody></table><p class="note">Click a match for its score breakdown. * surrogate (doesn\'t count for that team).</p>'}
 function pAlli(){if(!E.sel&&!E.alli.length)return '<p class="note">Alliance selection starts after the last qualification match. '+nAlli()+' alliances will be formed ('+E.teams.length+' teams, Table 13-2). The top-ranked teams are the ALLIANCE leads and each one picks one partner.</p>';
  var S=E.sel||{alli:E.alli,turn:99,log:[]},h='<div class="sel"><div><table class="alli"><thead><tr><th></th><th>CAPTAIN</th><th>PICK</th></tr></thead><tbody>';
  S.alli.forEach(function(a,i){h+='<tr'+(i===S.turn?' class="me"':'')+'><td>A'+(i+1)+'</td><td>'+(a.cap!=null?'<span data-tp="'+a.cap+'">'+tn(a.cap)+' '+team(a.cap).name+'</span>':'')+'</td><td>'+(a.pick!=null?'<span data-tp="'+a.pick+'">'+tn(a.pick)+' '+team(a.pick).name+'</span>':(i===S.turn?'choosing\u2026':''))+'</td></tr>'});h+='</tbody></table>';
  if(S.offer){var c=S.alli[S.offer.i].cap;h+='<div class="champ" style="font-size:16px">Alliance '+(S.offer.i+1)+' ('+tn(c)+' '+team(c).name+') invites you! <button type="button" class="go" data-acc>Accept</button> <button type="button" data-dec>Decline</button></div>'}
  h+='<p class="note">'+S.log.slice(-6).join(' \u00b7 ')+'</p></div><div>';
  if(E.phase==='sel'&&S.turn<S.alli.length&&team(S.alli[S.turn].cap).me&&!S.offer){var R=ranks();var se2=E.teams.some(function(t){return t.rid!=null})&&window.bbSeasonEPA;h+='<h3 style="margin:0 0 8px">Your pick: choose a partner</h3><table class="pickme"><thead><tr><th>RANK</th><th>TEAM</th><th>LEVEL</th>'+(se2?'<th>EPA</th>':'')+'<th>RS</th><th>AVG</th><th></th></tr></thead><tbody>';
   R.forEach(function(x,i){if(S.taken[x.id]||S.declined[x.id])return;var t=team(x.id);var e2=se2?epaOf(t):null;h+='<tr><td>'+(i+1)+'</td><td><span data-tp="'+t.id+'">'+t.num+' '+t.name+'</span></td><td>'+lvTag(t)+'</td>'+(se2?'<td>'+(e2?e2.t.toFixed(1):'')+'</td>':'')+'<td class="rs">'+x.rs.toFixed(2)+'</td><td>'+x.anf.toFixed(0)+'</td><td><button type="button" data-pick="'+x.id+'">Pick</button></td></tr>'});h+='</tbody></table>'}
  else h+='<p class="note">Alliance 1\'s captain (the top-ranked team) picks first. After each pick, the highest-ranked team that has not been picked becomes the next captain. A team that declines an invitation cannot be picked later, but can still become a captain. Press the button at the top for the next pick.</p>';
  return h+'</div></div>'}
 function sn(seed){return 'Alliance '+seed}
 function card(lb,r,b,res){function row(s,cl,sc){var me=hasMe(s);return '<div class="t '+cl+(res&&res.w===s?' w':'')+(me?' me':'')+'"><span>'+sn(s)+' <small style="color:#8590a6">'+alliT(s).map(function(q){return '<span data-tp="'+q+'">'+tn(q)+'</span>'}).join(' ')+'</small></span><span>'+(sc!=null?sc:'')+'</span></div>'}
  return '<div class="mc"><div class="lb">'+lb+'</div>'+row(r,'r',res?res.red:null)+row(b,'b',res?res.blue:null)+'</div>'}
 function pPlay(){if(!E.po)return '<p class="note">The playoffs start after alliance selection: a double elimination bracket where an alliance is out after its second loss. The finals are best of 3.</p>';
  var P=E.po,h='';if(E.champ)h+='<div class="champ">\ud83c\udfc6 Winners: '+sn(E.champ)+' \u00b7 '+alliT(E.champ).map(function(id){return tn(id)+' '+team(id).name}).join(' & ')+(hasMe(E.champ)?' \u2014 that\'s you!':'')+'</div>';
  h+='<div class="brk">';P.rounds.concat(P.cur&&P.cur.ms?[P.cur]:[]).forEach(function(rd,i){h+='<div class="col"><h4>Round '+(i+1)+'</h4>';rd.ms.forEach(function(m){if(m.bye){if(rd.ms.length>1&&!(m.br==='Upper'&&rd.ms.filter(function(q){return q.br==='Upper'}).length===1&&i>0))h+='<div class="mc"><div class="lb">'+m.br+' \u00b7 bye</div><div class="t">'+sn(m.bye)+'</div></div>'}else h+=card(m.br,m.r,m.b,m.res)});h+='</div>'});
  if(P.fin){var F=P.fin;h+='<div class="col"><h4>Finals \u00b7 best of 3</h4>';F.games.forEach(function(g,k){h+=card('Final '+(k+1),F.a,F.b,{red:g.a,blue:g.b,w:g.a>g.b?F.a:F.b})});h+='<div class="note">'+sn(F.a)+' '+F.wa+' \u2013 '+F.wb+' '+sn(F.b)+'</div></div>'}
  return h+'</div><p class="note">Upper bracket winners stay up; a loss drops an alliance to the lower bracket, and a loss there knocks it out. Your alliance is highlighted; your matches are played in the sim.</p>'}
 $('evSeason').addEventListener('click',function(){if(!E||E.season==null||!window.bbSeasonOpen)return;O.hidden=true;bbSeasonOpen(function(){hub()})});
 $('evBody').addEventListener('click',function(e){var t=e.target.closest('[data-tp]');if(t&&E){e.preventDefault();evProf(+t.dataset.tp);return}var q=e.target.closest('[data-qm]');if(q&&E)showBreak(+q.dataset.qm)});
 $('evTabs').addEventListener('click',function(e){var t=e.target.closest('[data-t]');if(!t||!E)return;tab=t.dataset.t;hub()});
 $('evMain').addEventListener('click',function(){if(PM){pmGo();return}next()});
 $('evBody').addEventListener('click',function(e){var b=e.target.closest('[data-pit]');if(b&&!b.disabled)pitDo(b.dataset.pit)});
 /* SIMULATE THE REST: everything left in the event (your matches too, alliance selection and playoffs) is simulated. While it runs your team is treated
    like any other team, at about the event's average strength, so the usual rules pick and accept alliances for it; every match still counts for season EPA. */
 /* SIMULATE THIS MATCH: your next match only is simulated (strengths and EPA like every other simulated match); everything else carries on as normal */
 (function(){var mb=$('evMain');if(!mb||$('evSimOne'))return;var sb=document.createElement('button');sb.type='button';sb.id='evSimOne';sb.textContent='Simulate this match';sb.hidden=true;mb.parentNode.insertBefore(sb,mb);
  sb.addEventListener('click',function(){if(!E||VIEW||E.phase==='done')return;if(PM){var x=PM;PM=null;var pm=document.getElementById('evPM');if(pm)pm.hidden=true;simOne(x.info);return}SIMONE=true;next();SIMONE=false})})();
 (function(){var mb=$('evMain');if(!mb||$('evSimRest'))return;var sb=document.createElement('button');sb.type='button';sb.id='evSimRest';sb.textContent='Simulate rest of event';sb.hidden=true;mb.parentNode.insertBefore(sb,mb);
  sb.addEventListener('click',function(){if(!E||VIEW||E.phase==='done')return;if(!confirm('Simulate the rest of '+E.name+'? Your remaining matches, alliance selection and playoffs will be simulated.'))return;simRest()})})();
 /* ---------- THE PITS: damage from your last match stays on the robot until you repair it, and the time before your next match decides how much you can fix.
    About 3.5 minutes per match before yours (two fields; 30 before the playoffs, 10 between playoff rounds). Quick fix (10 min): a part that stopped works again, badly.
    Full repair (30 min): good as new. One repair per break between matches. ---------- */
 var PARTN={intake:'Intake',transfer:'Transfer',drive:'Drivetrain',aim:'Turret tracking',shooter:'Shooter'};
 function dmgTxt(d){if(!d)return'';var n=d.sys==='aim'&&d.fixed?'Auto-align':PARTN[d.sys]||d.sys;if(d.dead)return n+' — not working';
  return n+' — '+(d.sys==='intake'?'weak (misses balls)':d.sys==='transfer'?'very slow feed':d.sys==='drive'?'very slow':d.sys==='shooter'?(d.v==='acc'?Math.round((d.acc||.5)*100)+'% less accurate':'shots fall short'):'damaged')}
 function pitTime(){if(E.phase==='qual'){var nm=-1;for(var i=0;i<E.quals.length;i++){var m=E.quals[i];if(!m.res&&m.red.concat(m.blue).some(function(id){return team(id).me})){nm=i;break}}if(nm>=0)return Math.round(E.quals.slice(0,nm).filter(function(m){return !m.res}).length*3.5+4);return 30}/* ~3.5 min per match still to play before yours (two fields) */if(E.phase==='sel')return 30;if(E.phase==='po')return 10;return 0}
 function pitDraw(){var B=$('evBody');if(!B||!E||VIEW||HEADLESS||!E.dmg||E.phase==='done')return;var d=E.dmg,t=pitTime(),used=E.pitN>0;
  var q=d.dead&&!used&&t>=10,f=!used&&t>=30,el=document.createElement('div');el.className='card pits';
  el.innerHTML='<h3>🔧 Pits</h3><div class="kv"><div><small>Damage</small><b>'+dmgTxt(d)+'</b></div><div><small>Time before your next match</small><b>'+t+' min</b></div></div>'+
   '<div class="pitb"><button type="button" data-pit="quick"'+(q?'':' disabled')+'>Quick fix · 10 min<small>'+(d.dead?'it works again, but badly':'only for a part that stopped')+'</small></button>'+
   '<button type="button" class="go" data-pit="full"'+(f?'':' disabled')+'>Full repair · 30 min<small>'+(t>=30?'good as new':'not enough time ('+t+' min)')+'</small></button></div>'+
   '<p class="note" style="margin:8px 0 0">'+(used?'You already worked on it since your last match.':'If you don’t repair it, your robot starts your next match with this damage.')+'</p>';
  B.insertBefore(el,B.firstChild)}
 function pitDo(k){var d=E.dmg;if(!d||E.pitN>0)return;var t=pitTime();if(k==='full'&&t>=30)E.dmg=null;else if(k==='quick'&&d.dead&&t>=10){d.dead=false;if(d.sys==='aim')E.dmg=null}else return;E.pitN=1;save();hub()}
 /* ADVANCEMENT POINTS, live: qualification points by rank, alliance points by selection, playoff points by finish, award points (given out at the end).
    The teams that would advance right now are highlighted (E.slots spots, skipping teams that have already advanced: E.advd) */
 function pPts(){var R=advCalc(E),L=E.teams.map(function(t){var r=R[t.id]||{qp:0,al:0,po:0,aw:0,total:0,rank:'–'};return{t:t,r:r}}),sel=E.phase!=='qual';
  L.sort(function(a,b){return (b.r.total-a.r.total)||(b.r.po-a.r.po)||(b.r.al-a.r.al)||(b.r.qp-a.r.qp)});var slots=E.slots!=null?E.slots:2,adv={},n=0,ad=E.advd||{};L.forEach(function(x){if(n<slots&&!ad[x.t.rid]){adv[x.t.id]=1;n++}});
  var mx=Math.max(1,L.reduce(function(m,x){return Math.max(m,x.r.total)},0));function bar(v,max,txt){var f=Math.max(0,Math.min(1,v/max));return '<td><div class="ptb"><i style="width:'+(f*100).toFixed(1)+'%"></i><span>'+txt+'</span></div></td>'}
  var h='<p class="note" style="margin-top:0">Advancement points, updated after every match. Qualification points come from rank, alliance points from selection, playoff points from how far the alliance goes, and award points at the end. Highlighted: the '+slots+' team'+(slots===1?'':'s')+' that would advance right now'+(Object.keys(ad).length?' (teams already qualified are skipped)':'')+'.</p><table class="pts"><thead><tr><th>#</th><th>TEAM</th><th>QUAL RANK</th><th>QUAL PTS</th><th>ALLIANCE PTS</th><th>PLAYOFF PTS</th><th>AWARD PTS</th><th>TOTAL</th></tr></thead><tbody>';
  L.forEach(function(x,i){var r=x.r,cls=(adv[x.t.id]?'adv':'')+(x.t.me?' me':'');h+='<tr'+(cls?' class="'+cls.trim()+'"':'')+'><td>'+(i+1)+'</td><td>'+x.t.num+' '+String(x.t.name).replace(/</g,'&lt;')+(ad[x.t.rid]?' <small class="note">already qualified</small>':'')+'</td><td>'+r.rank+'</td>'+bar(r.qp,16,r.qp)+bar(r.al,20,sel?(r.al||'—'):'—')+bar(r.po,40,r.po)+bar(r.aw,60,E.phase==='done'?r.aw:'—')+bar(r.total,mx,'<b>'+r.total+'</b>')+'</tr>'});
  return h+'</tbody></table>'}
 function simRest(){PM=null;var me=E.teams.filter(function(t){return t.me})[0],nums=E.teams.filter(function(t){return !t.me&&typeof t.lvl==='number'&&t.lvl<1000}).map(function(t){return t.lvl}),avg=nums.length?nums.reduce(function(a,b){return a+b},0)/nums.length:50;
  if(E.sel&&E.sel.offer){var o=E.sel.offer;E.sel.offer=null;capPick(o.i,o.id)}/* an alliance offer waiting for you is accepted */
  var kl=me?me.lvl:null;if(me){me.me=0;me.lvl=Math.round(avg)}HEADLESS=true;var g=0;try{while(E&&E.phase!=='done'&&g++<3000)next()}finally{HEADLESS=false;if(me){me.me=1;me.lvl=kl}}
  save();tab='rank';hub()}
 $('evQuit').addEventListener('click',function(){if(VIEW){next();return}O.hidden=true;if(window.bbMenu)bbMenu.show('main')});
 addEventListener('keydown',function(e){if(O.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!$('evProf').hidden){$('evProf').hidden=true;return}if(VIEW){next();return}O.hidden=true;if(window.bbMenu)bbMenu.show('main');return}if(!/^(INPUT|SELECT)$/.test(e.target.tagName))e.stopImmediatePropagation()},true);

 /* ---------- used by the season (district) mode ---------- */
 function evFrom(list,name){var T=list.map(function(t,i){return{id:i,rid:t.rid,num:t.num,name:t.name,lvl:t.lvl,model:t.model,me:t.me?1:0,judge:t.judge||50}});return{name:name,teams:T,phase:'qual',quals:sched(T.length),q:0,alli:[],sel:null,po:null,champ:null}}
 function inverf(x){x=Math.max(-.999999,Math.min(.999999,x));var a=.147,ln=Math.log(1-x*x),t=2/(Math.PI*a)+ln/2;return(x<0?-1:1)*Math.sqrt(Math.sqrt(t*t-ln/a)-t)}
 function qpts(R,N){return Math.max(2,Math.min(16,Math.ceil(inverf((N-2*R+2)/(1.07*N))*7/inverf(1/1.07)+9)))}
 /* advancement points, Table 4-1: qualification phase (16..2), ALLIANCE lead / draft order (21 minus the number), playoffs 40/20/10/5, judged awards (Inspire 60/30/15, others 12/6/3) */
 function advCalc(ev){var kE=E;E=ev;var R=ranks(),N=ev.teams.length,res={};
  R.forEach(function(x,i){res[x.id]={blk:x.blk,qp:qpts(i+1,N),al:0,po:0,aw:0,awards:[],rank:i+1,w:x.w,l:x.l,t:x.t,avg:x.anf,auto:x.aauto,rs:x.rs,hi:x.hi}});
  (ev.alli||[]).forEach(function(a,i){if(a.cap!=null)res[a.cap].al=20-i;if(a.pick!=null)res[a.pick].al=20-i});
  var P=ev.po;if(P&&P.fin&&ev.champ!=null){var champ=ev.champ,fin=champ===P.fin.a?P.fin.b:P.fin.a,el=(P.elim||[]).slice(),third=el[el.length-1],fourth=el[el.length-2];
   [[champ,40,'WINNER'],[fin,20,'FINALIST'],[third,10,null],[fourth,5,null]].forEach(function(q){if(q[0]==null||!ev.alli[q[0]-1])return;alliT(q[0]).forEach(function(id){res[id].po=q[1];if(q[2])res[id].awards.push(q[2])})})}
  var done=ev.phase==='done';if(!done){Object.keys(res).forEach(function(k){var r=res[k];r.total=r.qp+r.al+r.po});E=kE;return res}/* awards are only given out at the end */if(ev.awc){Object.keys(ev.awc).forEach(function(k){if(res[k]){res[k].aw=ev.awc[k].aw;res[k].awards=res[k].awards.concat(ev.awc[k].awards)}});Object.keys(res).forEach(function(k){var r=res[k];r.total=r.qp+r.al+r.po+r.aw});E=kE;return res}
  var AW=[['INSPIRE AWARD',60,30,15],['THINK AWARD',12,6,3],['CONNECT AWARD',12,6,3],['INNOVATE AWARD',12,6,3],['CONTROL AWARD',12,6,3],['MOTIVATE AWARD',12,6,3],['DESIGN AWARD',12,6,3]],got={};
  AW.forEach(function(a){var c=ev.teams.filter(function(t){return !got[t.id]}).map(function(t){return{id:t.id,s:(t.judge||50)+res[t.id].qp*1.6+res[t.id].po*.3+Math.random()*45}}).sort(function(p,q){return q.s-p.s});
   for(var pl=0;pl<3&&pl<c.length;pl++){var id=c[pl].id;got[id]=1;res[id].aw+=a[1+pl];res[id].awards.push(a[0]+(pl===1?' \u00b7 2ND':pl===2?' \u00b7 3RD':''))}});
  ev.awc={};Object.keys(res).forEach(function(k){var r=res[k];if(r.aw)ev.awc[k]={aw:r.aw,awards:r.awards.filter(function(a){return /AWARD/.test(a)})}});/* remembered, so every look at the results agrees */
  Object.keys(res).forEach(function(k){var r=res[k];r.total=r.qp+r.al+r.po+r.aw});E=kE;return res}
 function evMatches(ev){var out=[];ev.quals.forEach(function(m,qi){if(!m.res)return;out.push({k:'q'+qi,a:m.red.map(function(i){return ev.teams[i].rid}),b:m.blue.map(function(i){return ev.teams[i].rid}),sa:m.res.R.nf,sb:m.res.B.nf,aa:m.res.R.auto,ab:m.res.B.auto,ea:m.res.R.end,eb:m.res.B.end,ra:m.res.red,rb:m.res.blue})});
  var P=ev.po;if(P){var kE=E;E=ev;P.rounds.forEach(function(rd,ri){rd.ms.forEach(function(m,mi){if(m.bye||!m.res)return;out.push({k:'p'+ri+'-'+mi,a:alliT(m.r).map(function(i){return ev.teams[i].rid}),b:alliT(m.b).map(function(i){return ev.teams[i].rid}),sa:m.res.red,sb:m.res.blue,ra:m.res.red,rb:m.res.blue,po:1})})});E=kE}return out}
 window.bbEvt={view:function(ev,back){VIEW={keepE:E,back:back};E=ev;tab='rank';hub()},simPair:function(A,B){var kE=E;E=evFrom(A.concat(B),'x');var x;do{x=simAll(A.map(function(_,i){return i}),B.map(function(_,i){return A.length+i}))}while(x.red===x.blue&&Math.random()<.85);E=kE;return{a:x.red,b:x.blue}},
  liveMatch:function(A,B,title,cb){var kE=E;E=evFrom(A.concat(B),'x');playLive(A.map(function(_,i){return i}),B.map(function(_,i){return A.length+i}),{kind:'x',title:title,cb:cb,keepE:kE})},
  sim:function(list,name,mods){var ev=evFrom(list,name);if(mods)ev.mods=mods;var kE=E,kt=tab;HEADLESS=true;E=ev;var g=0;try{while(E.phase!=='done'&&g++<3000)next()}finally{ev=E;E=kE;tab=kt;HEADLESS=false}return ev},
  live:function(list,name,idx,mods,slots,advd){E=evFrom(list,name);E.season=idx;if(mods)E.mods=mods;if(slots!=null)E.slots=slots;if(advd)E.advd=advd;save();tab='rank';hub()},adv:advCalc,matches:evMatches,resume:function(){var e=load();if(e&&e.season!=null){E=e;hub();return true}return false}};
 var btn=document.getElementById('bbEvents');if(btn)btn.addEventListener('click',function(){E=load();if(E)hub();else setup()});
})();
