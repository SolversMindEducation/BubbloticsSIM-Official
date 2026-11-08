/* MATCH STATS screen on the results board: Stats (or S) shows every robot's numbers, Back (or S / Esc) returns to the score */
(function(){var R=document.getElementById('bbres'),P=document.getElementById('rsStatsP'),B=document.getElementById('rsStats');if(!R||!P||!B)return;var D=null;
 var orig=window.bbShowResults;window.bbShowResults=function(d){D=d;P.hidden=true;return orig.apply(this,arguments)};
 function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
 function row(s,me){var acc=s.shots?Math.round(s.made/s.shots*100)+'%':'\u2013';return '<tr class="'+(s.team==='r'?'red':'blue')+(me?' me':'')+'"><td>'+esc(s.name)+'</td><td>'+s.shots+'</td><td>'+s.made+'</td><td>'+acc+'</td><td>'+s.intakes+'</td><td>'+s.blk+'</td><td>'+s.dist.toFixed(1)+' m</td><td>'+s.def+' s</td><td>'+s.fouls+'</td></tr>'}
 function tot(L,team,tips){var t={shots:0,made:0,intakes:0,blk:0,dist:0,def:0,fouls:0};L.forEach(function(s){for(var k in t)t[k]+=s[k]});var acc=t.shots?Math.round(t.made/t.shots*100)+'%':'\u2013';return '<tr class="tot"><td>'+(team==='b'?'Blue':'Red')+' alliance \u00b7 '+tips+' hive tip'+(tips===1?'':'s')+'</td><td>'+t.shots+'</td><td>'+t.made+'</td><td>'+acc+'</td><td>'+t.intakes+'</td><td>'+t.blk+'</td><td>'+t.dist.toFixed(1)+' m</td><td>'+Math.round(t.def)+' s</td><td>'+t.fouls+'</td></tr>'}
 function show(){var L=(D&&D.stats)||[];var h='<button type="button" class="bk" id="rsStatsBack">Back to score</button><h3>Match stats</h3><p class="sub">Scored = shots that landed in a basket. Defending = time spent in the other alliance\u2019s half.</p>';
  if(!L.length)h+='<p class="sub">No stats for this match.</p>';
  else{h+='<table><thead><tr><th>ROBOT</th><th>SHOTS</th><th>SCORED</th><th>ACCURACY</th><th>PICKED UP</th><th>BLOCKS</th><th>DRIVEN</th><th>DEFENDING</th><th>FOULS</th></tr></thead><tbody>';
   ['b','r'].forEach(function(tm){var A=L.filter(function(s){return s.team===tm});if(!A.length)return;A.forEach(function(s){h+=row(s,s.id===0&&tm==='b')});h+=tot(A,tm,tm==='b'?(D.bt||0):(D.rt||0))});h+='</tbody></table>'}
  P.innerHTML=h;P.hidden=false;document.getElementById('rsStatsBack').addEventListener('click',function(){P.hidden=true})}
 B.addEventListener('click',function(){if(P.hidden)show();else P.hidden=true});
 addEventListener('keydown',function(e){if(R.hidden)return;if(window.BB_LBASK)return;/* typing a name for the leaderboard */if(window.bbIs?bbIs('res.stats',e.code):(e.key==='s'||e.key==='S')){e.preventDefault();e.stopImmediatePropagation();if(P.hidden)show();else P.hidden=true}else if(e.key==='Escape'&&!P.hidden){e.preventDefault();e.stopImmediatePropagation();P.hidden=true}},true);
})();
