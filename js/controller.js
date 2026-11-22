/* CONTROLLER (Gamepad API, standard Xbox / PlayStation layout).
   In a match: left stick drives (forward/back, strafe), right stick turns. Every button action can be moved to another button in
   Settings > Controller (click it, then press the controller button; saved as bb_padbinds). Defaults: LT/L2 intake, RT/R2 shoot,
   B/Circle eject, LB/L1 ramp (35858) or bar (118), RB/R1 lift (35858) or drop into flower (118), Y/Triangle flower mode (118),
   X/Square camera, D-pad up/down zoom, Back/Share restart, Start/Options pause menu.
   In the menus and on the results board: D-pad or left stick moves, A selects, B goes back, LB/RB or D-pad left/right change robot. */
(function(){
 var toast=document.getElementById('bbpad'),tt=0,prev={},held={},rep={},last=0,known={};
 function say(t){toast.textContent=t;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){toast.classList.remove('on')},2200)}
 addEventListener('gamepadconnected',function(e){known[e.gamepad.index]=1;say('\ud83c\udfae Controller connected: LT intake, RT shoot, Start menu')});
 addEventListener('gamepaddisconnected',function(){say('Controller disconnected')});
 var KC={t:'KeyT',i:'KeyI',';':'Semicolon',c:'KeyC',r:'KeyR',Escape:'Escape',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',Enter:'Enter','=':'Equal','-':'Minus'};
 var ACT={t:'t',i:'i',';':';',c:'c',r:'r','=':'zin','-':'zout',pass:'pass'};function key(k){var cd=KC[k]||k;if(ACT[k]&&window.bbBindCode)cd=bbBindCode(ACT[k]);var o={key:k,code:cd,bubbles:true,cancelable:true};window.dispatchEvent(new KeyboardEvent('keydown',o));window.dispatchEvent(new KeyboardEvent('keyup',o))}
 function dz(v){return Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82}
 function menuOpen(){var M=document.getElementById('bbmenu'),R=document.getElementById('bbres');return (M&&!M.hidden)||(R&&!R.hidden)}
 var gpKeys=['w','s','a','d','j','l','shift','f','q','pass'];
 /* BUTTON BINDS: which controller button does each action. Hold actions (intake, shoot, eject, pass) act while the button is held;
    the others act once per press, through the same keyboard handling as their keys. Binding a button that another action uses swaps them. */
 var PACT=[['shift','Intake (hold)',6,1],['f','Shoot (hold)',7,1],['q','Eject a ball (hold)',1,1],['pass','Pass over the hive (hold)',-1,1],['t','Ramp (35858) / bar (118)',4],['i','Lift (35858) / drop in flower (118)',5],[';','Flower mode (118)',3],['c','Switch camera',2],['=','Zoom in',12],['-','Zoom out',13],['r','Restart match',8],['Escape','Pause menu',9]];
 var BN=['A','B','X','Y','LB','RB','LT','RT','Back','Start','L-stick press','R-stick press','D-pad \u2191','D-pad \u2193','D-pad \u2190','D-pad \u2192','Home'];
 var PB={};try{PB=JSON.parse(localStorage.getItem('bb_padbinds')||'{}')||{}}catch(x){PB={}}
 function pbtn(a){if(PB[a]!=null)return PB[a];for(var i=0;i<PACT.length;i++)if(PACT[i][0]===a)return PACT[i][2];return -1}
 function blab(n){return n<0?'\u2014':BN[n]||('Button '+n)}
 var PWAIT=null,PNOTE='',PUL=document.getElementById('bbPadBinds');
 function pdraw(){if(!PUL)return;var h='<li class="kgh">Sticks</li><li>Drive<span><kbd>Left stick</kbd></span></li><li>Turn<span><kbd>Right stick</kbd></span></li><li class="kgh">Buttons</li>';
  PACT.forEach(function(r){var c=PB[r[0]]!=null;h+='<li'+(c?' class="changed"':'')+'>'+r[1]+'<span><button type="button" class="kb'+(c?' set':'')+(PWAIT===r[0]?' wait':'')+'" data-pa="'+r[0]+'" aria-label="'+r[1]+': '+blab(pbtn(r[0]))+'. Click, then press a controller button">'+(PWAIT===r[0]?'Press a button\u2026':blab(pbtn(r[0])))+'</button></span></li>'});
  PUL.innerHTML=h;var n=document.getElementById('bbPadNote');if(n)n.textContent=PNOTE}
 function pset(a,n){var old=pbtn(a),other=null;PACT.forEach(function(r){if(r[0]!==a&&pbtn(r[0])===n)other=r[0]});
  var def=function(x){for(var i=0;i<PACT.length;i++)if(PACT[i][0]===x)return PACT[i][2];return -1};
  if(n===def(a))delete PB[a];else PB[a]=n;if(other){if(old===def(other))delete PB[other];else PB[other]=old;PNOTE=blab(n)+' was '+PACT.filter(function(r){return r[0]===other})[0][1].toLowerCase()+': swapped, that is now '+blab(old)+'.'}else PNOTE='';
  try{localStorage.setItem('bb_padbinds',JSON.stringify(PB))}catch(x){}}
 if(PUL){PUL.addEventListener('click',function(e){var b=e.target.closest('[data-pa]');if(!b)return;e.stopPropagation();PWAIT=PWAIT===b.dataset.pa?null:b.dataset.pa;PWAIT_T=performance.now();PNOTE=PWAIT?'Press the controller button for it (Esc cancels).':'';pdraw()});
  var rs=document.getElementById('bbPadReset');if(rs)rs.addEventListener('click',function(){PB={};PWAIT=null;PNOTE='Controller buttons reset to the defaults.';try{localStorage.removeItem('bb_padbinds')}catch(x){}pdraw()});
  addEventListener('keydown',function(e){if(PWAIT&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();PWAIT=null;PNOTE='';pdraw()}},true);pdraw()}
 var PWAIT_T=0;
 function loop(t){requestAnimationFrame(loop);var pads=navigator.getGamepads?navigator.getGamepads():[],p=null;for(var i=0;i<pads.length;i++)if(pads[i]&&pads[i].connected){p=pads[i];break}
  var K=window.BBSIM&&BBSIM.pkeys?BBSIM.pkeys():null;
  if(!p){if(K&&held.any){gpKeys.forEach(function(k){if(held[k]){K[k]=0;held[k]=0}});held.any=0}return}
  var b=function(n){var x=p.buttons[n];return x?(x.value>.35||x.pressed):false},press=function(n){var on=b(n),was=prev[n];prev[n]=on;return on&&!was};
  if(PWAIT){/* waiting for a button to bind: the first new press (after letting go of everything) is it */
   for(var n=0;n<p.buttons.length;n++){if(b(n)&&!prev[n]&&t-PWAIT_T>150){pset(PWAIT,n);PWAIT=null;pdraw()}prev[n]=b(n)}if(t-PWAIT_T>8000){PWAIT=null;PNOTE='No button pressed. Click to try again.';pdraw()}return}
  var lx=dz(p.axes[0]||0),ly=dz(p.axes[1]||0),rx=dz(p.axes[2]||0);
  if(menuOpen()){
   if(K&&held.any){gpKeys.forEach(function(k){if(held[k]){K[k]=0;held[k]=0}});held.any=0}
   /* stick and d-pad move through the menu, repeating while held */
   var dir=b(12)||ly<-.6?'ArrowUp':b(13)||ly>.6?'ArrowDown':b(14)||lx<-.7?'ArrowLeft':b(15)||lx>.7?'ArrowRight':null;
   if(dir){if(rep.d!==dir){rep.d=dir;rep.t=t+380;key(dir)}else if(t>rep.t){rep.t=t+140;key(dir)}}else rep.d=null;
   if(press(0)){var a=document.activeElement;if(a&&a!==document.body&&a.click)a.click();else key('Enter')}
   if(press(1)||press(9))key('Escape');
   if(press(4))key('ArrowLeft');if(press(5))key('ArrowRight');
   [2,3,6,7,8].forEach(press);return}
  if(!K)return;
  /* driving and the held buttons go straight into the robot's controls (analog sticks give analog speed) */
  var hb=function(a){var n=pbtn(a);return n>=0&&b(n)?1:0},val={w:Math.max(0,-ly),s:Math.max(0,ly),d:Math.max(0,lx),a:Math.max(0,-lx),l:Math.max(0,rx),j:Math.max(0,-rx),shift:hb('shift'),f:hb('f'),q:hb('q'),pass:hb('pass')},any=false;
  gpKeys.forEach(function(k){var v=val[k];if(v>0){K[k]=v;held[k]=1;any=true}else if(held[k]){K[k]=0;held[k]=0}});held.any=any||gpKeys.some(function(k){return held[k]});
  /* the one-press actions go through the normal keyboard handling, so they behave exactly like the keys */
  if(any&&!last){var wc=window.bbBindCode?bbBindCode('w'):'KeyW';window.dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:wc,bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:wc,bubbles:true}));K.w=val.w}
  last=any;
  /* one-press actions on their bound buttons; every other button's state is still tracked so a later press is seen as new */
  var done={};PACT.forEach(function(r){if(r[3])return;var n=pbtn(r[0]);if(n<0)return;done[n]=1;if(press(n))key(r[0])});for(var n2=0;n2<p.buttons.length;n2++)if(!done[n2])press(n2)}
 requestAnimationFrame(loop);
})();
