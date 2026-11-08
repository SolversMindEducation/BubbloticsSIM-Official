/* KEYBINDS: every game action can be moved to another key. A rebound action only answers to its new key (its default keys, arrows included, stop doing it); the setting is saved */
(function(){var UL=document.getElementById('bbKeys');if(!UL)return;
 var A=[['w','Drive forward',['KeyW','ArrowUp']],['s','Drive back',['KeyS','ArrowDown']],['a','Strafe left',['KeyA','ArrowLeft']],['d','Strafe right',['KeyD','ArrowRight']],['j','Turn left',['KeyJ']],['l','Turn right',['KeyL']],['shift','Intake (hold)',['ShiftLeft','ShiftRight']],['f','Shoot (118: aim + throw)',['KeyF','Space']],['pass','Pass over the hive',['KeyK']],['q','Eject a ball',['KeyQ']],['t','Ramp (35858) / bar (118)',['KeyT']],['i','Lift (35858) / drop in flower (118)',['KeyI']],[';','Flower mode (118)',['Semicolon']],['c','Switch camera',['KeyC']],['r','Restart match',['KeyR']],['zin','Zoom in',['Equal','NumpadAdd']],['zout','Zoom out',['Minus','NumpadSubtract']]];
 var DEF={};A.forEach(function(a){DEF[a[0]]=a[2]});var B={};try{B=JSON.parse(localStorage.getItem('bb_binds')||'{}')||{}}catch(x){B={}}
 function lab(c){if(!c)return'—';var M={Space:'Space',ShiftLeft:'Shift',ShiftRight:'R-Shift',ControlLeft:'Ctrl',ControlRight:'R-Ctrl',AltLeft:'Alt',AltRight:'R-Alt',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'\u2212',Equal:'+',Backquote:'`',ArrowUp:'\u2191',ArrowDown:'\u2193',ArrowLeft:'\u2190',ArrowRight:'\u2192',Enter:'Enter',Tab:'Tab',CapsLock:'Caps',NumpadAdd:'Num +',NumpadSubtract:'Num \u2212'};if(M[c])return M[c];if(/^Key/.test(c))return c.slice(3);if(/^Digit/.test(c))return c.slice(5);if(/^Numpad/.test(c))return'Num '+c.slice(6);return c}
 function apply(){if(window.BBSIM&&BBSIM.setBinds)BBSIM.setBinds(B,DEF);try{localStorage.setItem('bb_binds',JSON.stringify(B))}catch(x){}}
 var wait=null;
 function draw(){UL.innerHTML='';A.forEach(function(a){var li=document.createElement('li'),cur=B[a[0]];li.appendChild(document.createTextNode(a[1]));var sp=document.createElement('span');
   if(cur){var bt=document.createElement('button');bt.type='button';bt.className='kb set';bt.textContent=lab(cur);bt.title='Click, then press a new key';bt.dataset.a=a[0];sp.appendChild(bt)}
   else a[2].forEach(function(c,k){var bt=document.createElement('button');bt.type='button';bt.className='kb';bt.textContent=lab(c);bt.title='Click, then press a new key';bt.dataset.a=a[0];sp.appendChild(bt)});
   li.appendChild(sp);UL.appendChild(li)});
  var li=document.createElement('li');li.innerHTML='Pause and menu<span><kbd>Esc</kbd></span>';UL.appendChild(li)}
 UL.addEventListener('click',function(e){var bt=e.target.closest('button.kb');if(!bt)return;if(wait)wait.b.classList.remove('wait');wait={a:bt.dataset.a,b:bt};bt.classList.add('wait');bt.textContent='Press a key\u2026'});
 /* while waiting, the next key belongs to the binding, not to the menu or the game */
 addEventListener('keydown',function(e){if(!wait)return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'||!e.code){wait=null;draw();return}
  var c=e.code;for(var k in B)if(B[k]===c&&k!==wait.a)delete B[k];B[wait.a]=c;wait=null;apply();draw();var nb=UL.querySelector('button.kb.set');},true);
 document.getElementById('bbKeyReset').addEventListener('click',function(){B={};wait=null;apply();draw()});
 window.bbBindCode=function(a){return B[a]||(DEF[a]||[])[0]};
 apply();draw();
})();
