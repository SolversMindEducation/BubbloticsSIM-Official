/* CONTROLLER (Gamepad API, standard Xbox / PlayStation layout).
   In a match: left stick drives (forward/back, strafe), right stick turns, RT/R2 intake, LT/L2 shoot, B/Circle eject, LB/L1 ramp (35858) or bar (118), RB/R1 lift (35858) or drop into flower (118),
   Y/Triangle flower mode (118), X/Square camera, D-pad up/down zoom, Back/Share restart, Start/Options pause menu.
   In the menus and on the results board: D-pad or left stick moves, A selects, B goes back, LB/RB or D-pad left/right change robot. */
(function(){
 var toast=document.getElementById('bbpad'),tt=0,prev={},held={},rep={},last=0,known={};
 function say(t){toast.textContent=t;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){toast.classList.remove('on')},2200)}
 addEventListener('gamepadconnected',function(e){known[e.gamepad.index]=1;say('\ud83c\udfae Controller connected: LT shoot, RT intake, Start menu')});
 addEventListener('gamepaddisconnected',function(){say('Controller disconnected')});
 var KC={t:'KeyT',i:'KeyI',';':'Semicolon',c:'KeyC',r:'KeyR',Escape:'Escape',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',Enter:'Enter','=':'Equal','-':'Minus'};
 var ACT={t:'t',i:'i',';':';',c:'c',r:'r','=':'zin','-':'zout'};function key(k){var cd=KC[k]||k;if(ACT[k]&&window.bbBindCode)cd=bbBindCode(ACT[k]);var o={key:k,code:cd,bubbles:true,cancelable:true};window.dispatchEvent(new KeyboardEvent('keydown',o));window.dispatchEvent(new KeyboardEvent('keyup',o))}
 function dz(v){return Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82}
 function menuOpen(){var M=document.getElementById('bbmenu'),R=document.getElementById('bbres');return (M&&!M.hidden)||(R&&!R.hidden)}
 var gpKeys=['w','s','a','d','j','l','shift','f','q'];
 function loop(t){requestAnimationFrame(loop);var pads=navigator.getGamepads?navigator.getGamepads():[],p=null;for(var i=0;i<pads.length;i++)if(pads[i]&&pads[i].connected){p=pads[i];break}
  var K=window.BBSIM&&BBSIM.pkeys?BBSIM.pkeys():null;
  if(!p){if(K&&held.any){gpKeys.forEach(function(k){if(held[k]){K[k]=0;held[k]=0}});held.any=0}return}
  var b=function(n){var x=p.buttons[n];return x?(x.value>.35||x.pressed):false},press=function(n){var on=b(n),was=prev[n];prev[n]=on;return on&&!was};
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
  var val={w:Math.max(0,-ly),s:Math.max(0,ly),d:Math.max(0,lx),a:Math.max(0,-lx),l:Math.max(0,rx),j:Math.max(0,-rx),shift:b(7)?1:0,f:b(6)?1:0,q:b(1)?1:0},any=false;
  gpKeys.forEach(function(k){var v=val[k];if(v>0){K[k]=v;held[k]=1;any=true}else if(held[k]){K[k]=0;held[k]=0}});held.any=any||gpKeys.some(function(k){return held[k]});
  /* the one-press actions go through the normal keyboard handling, so they behave exactly like the keys */
  if(any&&!last){var wc=window.bbBindCode?bbBindCode('w'):'KeyW';window.dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:wc,bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:wc,bubbles:true}));K.w=val.w}
  last=any;
  if(press(4))key('t');if(press(5))key('i');if(press(3))key(';');if(press(2))key('c');if(press(8))key('r');if(press(9))key('Escape');if(press(12))key('=');if(press(13))key('-');[0,1,6,7,14,15].forEach(press)}
 requestAnimationFrame(loop);
})();
