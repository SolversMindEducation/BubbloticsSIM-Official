(function(){var box=document.getElementById('bbpen');if(!box)return;var st=document.getElementById('simstage2');if(st)st.appendChild(box);
 /* a banner over the game for every penalty call: MAJOR FOUL (orange), YELLOW CARD, RED CARD, or a warning; up to three at a time */
 window.bbPenalty=function(p){var tag=p.k==='F'?'MAJOR FOUL':p.k==='Y'?'YELLOW CARD':p.k==='R'?'RED CARD':'WARNING',al=p.team==='b'?'Blue':'Red',other=p.team==='b'?'Red':'Blue';
  var el=document.createElement('div');el.className='bbpn '+p.k;el.innerHTML='<span class="tag"></span><span class="txt"><b></b><span></span></span>';
  el.querySelector('.tag').innerHTML=tag.replace(' ','<br>');el.querySelector('.txt b').textContent=al+(p.num?' '+p.num:'')+' \u00b7 '+String(p.why||'').replace(/^G\d+\s*/,function(m){return m});
  el.querySelector('.txt span').textContent=p.k==='F'?('+'+(p.pts||20)+' points to '+other):p.k==='R'?'Alliance disqualified from the match':p.k==='Y'?'A second yellow card becomes a red card':'Next time it will be a penalty';
  el.querySelector('.txt b').style.color=p.team==='b'?'#8fc1ff':'#ff9a9a';
  box.appendChild(el);while(box.children.length>3)box.removeChild(box.firstChild);
  setTimeout(function(){el.classList.add('out');setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el)},360)},p.k==='R'?5000:3800)};
})();
