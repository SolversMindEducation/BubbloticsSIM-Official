(function(){
 var R=document.getElementById('bbres');if(!R)return;function $(i){return document.getElementById(i)}
 /* the results board sits on the game itself, not over the whole page */
 var STG=document.getElementById('simstage2');if(STG)STG.appendChild(R);
 var TROPHY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v2h3v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 16.9V19h3v2H8v-2h3v-2.1A6 6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h3zM5 7v1a3 3 0 0 0 2 2.8V7zm14 0h-2v3.8A3 3 0 0 0 19 8z"/></svg>';
 var ROBOT='<svg viewBox="-15 -15 30 30" fill="currentColor"><rect x="-11" y="-8" width="22" height="17" rx="5"/><rect x="-14" y="-3" width="3" height="7" rx="1.5"/><rect x="11" y="-3" width="3" height="7" rx="1.5"/><rect x="-1" y="-12.5" width="2" height="5"/><circle cx="0" cy="-13" r="1.8"/><circle cx="-4.2" cy="-1.5" r="2" fill="#7d1011" class="eye"/><circle cx="4.2" cy="-1.5" r="2" fill="#7d1011" class="eye"/></svg>';
 function HIVE(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><polygon points="3,21 3,11 12,4 21,11 21,21"/><text x="12" y="18.3" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor" stroke="none" font-family="Roboto,Arial,sans-serif">'+n+'</text></svg>'}
 function team(el,n,card,rk){el.innerHTML='';if(!n){el.style.visibility='hidden';return}el.style.visibility='';el.innerHTML='<div class="num"><i>'+(card?'<b class="cd'+(card==='R'?' red':'')+'" title="'+(card==='R'?'Red':'Yellow')+' card"></b>':'')+'</i><span></span></div><div class="rk">'+(rk?rk.r+(rk.d>0?' <span style="color:#4ade80">\u2191</span>':rk.d<0?' <span style="color:#f87171">\u2193</span>':''):'&ndash;')+'</div>';el.querySelector('.num span').textContent=n}
 function rp(el,trophies,tips,swarm){var h='';for(var i=0;i<3;i++)h+='<span class="'+(i<trophies?'on':'')+'">'+TROPHY+'</span>';h+='<span class="'+(swarm?'on':'')+'">'+ROBOT+'</span><span class="'+(tips>=4?'on':'')+'">'+HIVE(1)+'</span><span class="'+(tips>=7?'on':'')+'">'+HIVE(2)+'</span>';el.innerHTML=h}
 function txt(id){var e=$(id);return e?e.textContent.trim():''}
 window.bbShowResults=function(d){
  var imgs=document.querySelectorAll('#sb2 svg image');if(imgs[0])$('rsL').src=imgs[0].getAttribute('href');if(imgs[1])$('rsR').src=imgs[1].getAttribute('href');
  var SL0=d.slots||{b:[],r:[]},CD0=d.cards||{},dqR=!window.bbQualDQ&&SL0.r.some(function(i){return CD0[i]==='R'}),dqB=!window.bbQualDQ&&SL0.b.some(function(i){return CD0[i]==='R'}),fR=dqR?0:d.red,fB=dqB?0:d.blue;
  /* a RED CARD disqualifies: the alliance's final score is 0 (its points still show in the table) and it gets no ranking points */
  $('rsRed').innerHTML=fR+(dqR?'<small class="dq">DISQUALIFIED</small>':'');$('rsBlue').innerHTML=fB+(dqB?'<small class="dq">DISQUALIFIED</small>':'');
  var br=d.br||{b:{leave:0,park:0,hive:d.blue,cell:0,flower:0,garden:0,foul:0},r:{leave:0,park:0,hive:d.red,cell:0,flower:0,garden:0,foul:0}},R2=br.r,B2=br.b;var rows=[['LEAVE &amp; PARK',R2.leave+R2.park,B2.leave+B2.park],['HIVE',R2.hive+R2.cell,B2.hive+B2.cell],['FLOWER',R2.flower,B2.flower],['GARDEN',R2.garden,B2.garden],['FOUL',R2.foul,B2.foul]];
  $('rsTbl').innerHTML=rows.map(function(r){return '<div><span>'+r[1]+'</span><em>'+r[0]+'</em><span>'+r[2]+'</span></div>'}).join('');
  var W='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v2h3v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 16.9V19h3v2H8v-2h3v-2.1A6 6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h3zM5 7v1a3 3 0 0 0 2 2.8V7zm14 0h-2v3.8A3 3 0 0 0 19 8z"/></svg>';
  var rw=fR>fB,bw=fB>fR,tie=!rw&&!bw;
  $('rsWinL').innerHTML=W+(tie?'TIE':'WINNER');$('rsWinR').innerHTML=W+(tie?'TIE':'WINNER');
  $('rsWinL').style.display=(rw||tie)?'':'none';$('rsWinR').style.display=(bw||tie)?'':'none';
  var SL=d.slots||{b:[],r:[]},CD=d.cards||{};var TN=d.tn||{r1:txt('sbteamR1'),r2:txt('sbteamR2'),b1:txt('sbteam'),b2:txt('sbteam2')};var RK=d.rk||{};team($('rsR1'),TN.r1,CD[SL.r[0]],RK.r1);team($('rsR2'),TN.r2,CD[SL.r[1]],RK.r2);team($('rsB1'),TN.b1,CD[SL.b[0]],RK.b1);team($('rsB2'),TN.b2,CD[SL.b[1]],RK.b2);
  var LG=(d.log||[]),NU=d.nums||{};$('rsPen').innerHTML=LG.length?LG.slice(-4).map(function(e){var who=(e.off==='b'?'Blue ':'Red ')+(NU[e.rid]||'');var what=e.card?'<span class="'+(e.card==='R'?'rr':'y')+'">'+(e.card==='R'?'RED':'YELLOW')+' CARD</span>':(e.w?'warning':'MAJOR FOUL +'+e.pts+' '+(e.off==='b'?'Red':'Blue'));return '<div><b>'+who+'</b> &middot; '+e.why.replace(/&/g,'&amp;').replace(/</g,'&lt;')+' &middot; '+what+'</div>'}).join('')+(LG.length>4?'<div>+'+(LG.length-4)+' more</div>':''):'No penalties';
  /* a win is 3 ranking points, a tie 1; SWARM (robot) is LEAVE + PARK of 16 or more; POLLINATOR 1 and 2 are 4 and 7 tips */
  rp($('rsRPr'),dqR?0:(rw?3:tie?1:0),dqR?0:d.rt,!dqR&&R2.leave+R2.park>=16);rp($('rsRPb'),dqB?0:(bw?3:tie?1:0),dqB?0:d.bt,!dqB&&B2.leave+B2.park>=16);
  $('rsRPb').querySelectorAll('.eye').forEach(function(e){e.setAttribute('fill','#01406a')});
  R.hidden=false;fit();try{$('rsAgain').focus({preventScroll:true})}catch(x){}};
 function fit(){var p=R.parentElement||document.body,W=p.clientWidth,H=p.clientHeight,w=Math.min(W,H*1322/667),bx=R.querySelector('.rsb');bx.style.setProperty('--w',w+'px');bx.style.setProperty('--h',(w*667/1322)+'px')}
 try{new ResizeObserver(function(){if(!R.hidden)fit()}).observe(STG||document.body)}catch(x){}addEventListener('resize',function(){if(!R.hidden)fit()});
 window.bbHideResults=function(){R.hidden=true};
 $('rsAgain').addEventListener('click',function(){R.hidden=true;if(window.bbResView){bbResView();return}if(window.bbTourRes&&bbTourRes())return;if(window.bbNetRes&&bbNetRes('again'))return;if(window.BBSIM)BBSIM.restart()});
 $('rsMenu').addEventListener('click',function(){R.hidden=true;if(window.bbResView){bbResView();return}if(window.bbTourRes&&bbTourRes())return;if(window.bbNetRes&&bbNetRes('menu'))return;var b=document.getElementById('simback');if(b)b.click()});
 addEventListener('keydown',function(e){if(R.hidden)return;if(window.BB_LBASK)return;/* typing a name for the leaderboard */if(window.bbResView&&(e.key==='Escape'||(window.bbIs?bbIs('res.again',e.code):e.key==='r'||e.key==='R')||e.key==='Enter')){e.preventDefault();e.stopImmediatePropagation();R.hidden=true;bbResView();return}if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();R.hidden=true;if(window.bbTourRes&&bbTourRes())return;if(window.bbNetRes&&bbNetRes('menu'))return;var b=document.getElementById('simback');if(b)b.click()}else if(window.bbIs?bbIs('res.again',e.code):(e.key==='r'||e.key==='R')){e.preventDefault();e.stopImmediatePropagation();R.hidden=true;if(window.bbTourRes&&bbTourRes())return;if(window.bbNetRes&&bbNetRes('again'))return;if(window.BBSIM)BBSIM.restart()}},true);
})();
