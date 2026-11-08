/* KEYBINDS: every keyboard action in the game can be moved to another key: click its key in Settings, then press the new key (Esc cancels).
   A rebound action only answers to its new key (its default keys stop doing it); the setting is saved.
   Actions come in groups. The game asks this file which keys belong to an action (bbCodes / bbIs / bbAct), so nothing else hard-codes a key. Esc is always the menu key. */
(function(){
 var G=[
  {id:'game',name:'Driving and robot',acts:[['w','Drive forward',['KeyW','ArrowUp']],['s','Drive back',['KeyS','ArrowDown']],['a','Strafe left',['KeyA','ArrowLeft']],['d','Strafe right',['KeyD','ArrowRight']],['j','Turn left',['KeyJ']],['l','Turn right',['KeyL']],['shift','Intake (hold)',['ShiftLeft','ShiftRight']],['f','Shoot (118: aim + throw)',['KeyF','Space']],['pass','Pass over the hive',['KeyK']],['q','Eject a ball',['KeyQ']],['t','Ramp (35858) / bar (118)',['KeyT']],['i','Lift (35858) / drop in flower (118)',['KeyI']],[';','Flower mode (118)',['Semicolon']],['c','Switch camera',['KeyC']],['r','Restart match',['KeyR']],['zin','Zoom in',['Equal','NumpadAdd']],['zout','Zoom out',['Minus','NumpadSubtract']]]},
  {id:'rec',name:'Recording camera',acts:[['rec.mode','Recording camera: free / orbit / off',['F8']],['rec.hud','Hide the HUD (while recording)',['KeyH']],['rec.slow','Slower time',['BracketLeft']],['rec.fast','Faster time',['BracketRight']],['rec.freeze','Freeze time',['KeyZ']],['rec.reset','Normal time, reset camera',['F9']]]},
  {id:'fc',name:'Free camera (spectating and recording)',acts:[['fc.fwd','Move forward',['KeyW']],['fc.back','Move back',['KeyS']],['fc.left','Move left',['KeyA']],['fc.right','Move right',['KeyD']],['fc.up','Move up',['KeyE','Space']],['fc.down','Move down',['KeyQ']],['fc.lookl','Look left',['ArrowLeft']],['fc.lookr','Look right',['ArrowRight']],['fc.looku','Look up',['ArrowUp']],['fc.lookd','Look down',['ArrowDown']],['fc.fast','Move faster (hold)',['ShiftLeft','ShiftRight']],['fc.slow','Move slower (hold, recording)',['ControlLeft','ControlRight']],['fc.toggle','Free camera on / off (spectating)',['KeyC']],['fc.reset','Reset free camera (spectating)',['KeyR']]]},
  {id:'res',name:'Results screen',acts:[['res.again','Play again',['KeyR']],['res.stats','Match stats',['KeyS']]]}];
 /* groups that are live at the same time: a key should not do two things at once inside these */
 var CLASH={game:['game','rec'],rec:['rec','game','fc'],fc:['fc','rec'],res:['res']};
 var DEF={},GRP={},NAME={};G.forEach(function(g){g.acts.forEach(function(a){DEF[a[0]]=a[2];GRP[a[0]]=g.id;NAME[a[0]]=a[1]})});
 var B={};try{B=JSON.parse(localStorage.getItem('bb_binds')||'{}')||{}}catch(x){B={}}for(var k0 in B)if(!DEF[k0])delete B[k0];
 function lab(c){if(!c)return'\u2014';var M={Space:'Space',ShiftLeft:'Shift',ShiftRight:'R-Shift',ControlLeft:'Ctrl',ControlRight:'R-Ctrl',AltLeft:'Alt',AltRight:'R-Alt',MetaLeft:'Cmd',MetaRight:'R-Cmd',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'\u2212',Equal:'+',Backquote:'`',ArrowUp:'\u2191',ArrowDown:'\u2193',ArrowLeft:'\u2190',ArrowRight:'\u2192',Enter:'Enter',Tab:'Tab',CapsLock:'Caps',Backspace:'Backspace',Delete:'Del',NumpadAdd:'Num +',NumpadSubtract:'Num \u2212',NumpadEnter:'Num Enter'};if(M[c])return M[c];if(/^Key/.test(c))return c.slice(3);if(/^Digit/.test(c))return c.slice(5);if(/^Numpad/.test(c))return'Num '+c.slice(6);return c}
 /* what the rest of the game uses */
 function codes(a){return B[a]?[B[a]]:(DEF[a]||[])}
 window.bbCodes=codes;
 window.bbIs=function(a,code){return codes(a).indexOf(code)>=0};
 window.bbAct=function(g,code){var gg=G.filter(function(x){return x.id===g})[0];if(!gg)return null;for(var i=0;i<gg.acts.length;i++)if(codes(gg.acts[i][0]).indexOf(code)>=0)return gg.acts[i][0];return null};
 window.bbLabel=function(a){return codes(a).map(lab).join('/')};
 window.bbBindCode=function(a){return codes(a)[0]};
 function gameOnly(){var o={};for(var k in B)if(GRP[k]==='game')o[k]=B[k];return o}
 function save(){if(window.BBSIM&&BBSIM.setBinds)BBSIM.setBinds(gameOnly(),DEF);try{localStorage.setItem('bb_binds',JSON.stringify(B))}catch(x){}legend()}
 /* the key legend under the game picture shows the keys as they are now */
 function legend(){var L=document.getElementById('keylegend2');if(!L)return;var items=[[['w','a','s','d'],'drive'],[['j','l'],'turn'],[['shift'],'intake'],[['t'],'ramp down / up'],[['i'],'lift up / down'],[['f'],'shoot'],[['q'],'eject a ball'],[['c'],'camera'],[['zout','zin'],'zoom'],[['r'],'restart']];
  L.innerHTML='';items.forEach(function(it){var sp=document.createElement('span');it[0].forEach(function(a){codes(a).slice(0,a==='f'?2:1).forEach(function(c){var kb=document.createElement('kbd');kb.textContent=lab(c);sp.appendChild(kb)})});sp.appendChild(document.createTextNode(it[1]));L.appendChild(sp)});
  var e=document.createElement('span');e.innerHTML='<kbd>Esc</kbd>menu';L.appendChild(e)}
 var UL=document.getElementById('bbKeys');
 if(!UL){save();return}
 var wait=null,note='';
 function draw(){UL.innerHTML='';G.forEach(function(g){var h=document.createElement('li');h.className='kgh';h.textContent=g.name;UL.appendChild(h);
   g.acts.forEach(function(a){var li=document.createElement('li'),cur=B[a[0]];if(cur)li.className='changed';li.appendChild(document.createTextNode(a[1]));var sp=document.createElement('span');
    (cur?[cur]:a[2]).forEach(function(c){var bt=document.createElement('button');bt.type='button';bt.className='kb'+(cur?' set':'');bt.textContent=lab(c);bt.title='Click, then press a new key (Esc cancels)';bt.setAttribute('aria-label',a[1]+': '+lab(c)+'. Click, then press a new key');bt.dataset.a=a[0];sp.appendChild(bt)});
    li.appendChild(sp);UL.appendChild(li)})});
  var li=document.createElement('li');li.innerHTML='Pause and menu<span><kbd>Esc</kbd></span>';UL.appendChild(li);
  var n=document.getElementById('bbKeyNote');if(!n){n=document.createElement('p');n.id='bbKeyNote';n.className='kbnote';n.setAttribute('role','status');UL.parentNode.appendChild(n)}n.textContent=note}
 UL.addEventListener('click',function(e){var bt=e.target.closest('button.kb');if(!bt)return;if(wait)wait.b.classList.remove('wait');wait={a:bt.dataset.a,b:bt};bt.classList.add('wait');bt.textContent='Press a key\u2026'});
 /* while waiting, the next key belongs to the binding, not to the menu or the game */
 addEventListener('keydown',function(e){if(!wait)return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'||!e.code){wait=null;note='';draw();return}
  var c=e.code,a=wait.a,cl=CLASH[GRP[a]]||[GRP[a]],other=[];
  for(var k in B)if(B[k]===c&&k!==a&&cl.indexOf(GRP[k])>=0)delete B[k];/* a key taken from another action's custom binding: that action goes back to its default keys */
  B[a]=c;for(var k2 in DEF)if(k2!==a&&cl.indexOf(GRP[k2])>=0&&codes(k2).indexOf(c)>=0)other.push(NAME[k2]);
  note=other.length?'Heads up: '+lab(c)+' is also '+other.join(', ')+'. Change that one too if you don\u2019t want both.':'';
  wait=null;save();draw()},true);
 document.getElementById('bbKeyReset').addEventListener('click',function(){B={};wait=null;note='';save();draw()});
 save();draw();
})();
