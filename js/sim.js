/* keybinds: a key is checked against what the player bound (js/keybinds.js), never a fixed letter. kbIs: is this key bound to the action; kbHeld: is any key of the action held (S: keys held, by code) */
function kbIs(a,c){return window.bbIs?bbIs(a,c):false}function kbHeld(a,S){var c=window.bbCodes?bbCodes(a):[];for(var i=0;i<c.length;i++)if(S[c[i]])return 1;return 0}
function simInit(CFG){
 var stage=document.getElementById(CFG.stage);if(!stage)return;
 var robot=stage.querySelector('.sim-robot'),drive=stage.querySelector('.sim-drive'),body=stage.querySelector('.sim-body'),wcv=stage.querySelector('.sim-wheels'),back=stage.querySelector('.sim-floor'),fx=stage.querySelector('.sim-fx'),bkv=stage.querySelector('.sim-bk'),bc=back.getContext('2d'),c=fx.getContext('2d'),wc=wcv.getContext('2d'),kc=bkv.getContext('2d'),topv=stage.querySelector('.sim-top'),tc=topv.getContext('2d'),pad=document.getElementById(CFG.pad);
 var play=document.getElementById(CFG.play),bar=stage.querySelector('.sim-bar i'),cap=stage.querySelector('.sim-cap'),cN=cap.querySelector('.sim-n'),cT=cap.querySelector('.sim-t'),cD=cap.querySelector('.sim-d');
 var chips=[].slice.call(document.querySelectorAll(CFG.chips)),dT=document.querySelector(CFG.desc+' .simdesc-t'),dP=document.querySelector(CFG.desc+' .simdesc-p');
 var WSH=[].slice.call(document.querySelectorAll('.sim-sheet')).sort(function(a,b){return a.dataset.k-b.dataset.k});
 function $i(id){return document.getElementById(id)}
 var G=document.querySelector('#robot .g');if(!G)return;
 function mk(src,cls){var i=document.createElement('img');i.src=src;i.alt='';i.className=cls;robot.appendChild(i);return i}
 var OV={};if(CFG.main){mk(G.src,'sim-g');['drivetrain','intake','turret','shooter','lift','brake'].forEach(function(k){var e=document.querySelector('#robot .ov[data-k="'+k+'"]');if(e)OV[k]=mk(e.src,'sim-ov')})}
 /* two cameras: the full-robot picture (MC) and the close-up on the chassis (ZC) */
 var MC={cp:[1.63635,1.78251,2.13783],f:[-0.50644,-0.46947,-0.72327],r:[0.81915,0,-0.57358],u:[-0.26928,0.88295,-0.38457],fp:6173.465,W:3200,H:2400};
 var ZC={cp:[0.70113,0.63091,0.90208],f:[-0.50644,-0.46947,-0.72327],r:[0.81915,0.00000,-0.57358],u:[-0.26928,0.88295,-0.38457],fp:2700.891,W:1400,H:1050};
 function PJ(C,x,y,z){var q=[x-C.cp[0],y-C.cp[1],z-C.cp[2]],d=q[0]*C.f[0]+q[1]*C.f[1]+q[2]*C.f[2],a=q[0]*C.r[0]+q[1]*C.r[1]+q[2]*C.r[2],b=q[0]*C.u[0]+q[1]*C.u[1]+q[2]*C.u[2];return[(a/d*C.fp+C.W/2)/C.W,(-b/d*C.fp+C.H/2)/C.H]}
 function P(x,y,z){return PJ(MC,x,y,z)}
 var SPR=326,ZCEN=[[647.77, 327.63], [203.26, 578.58], [1163.66, 475.68], [773.58, 798.01]],RAD=0.052,REF=[0.07,0.045,0];
 var W0=P(.74,.04,0),W1=P(.31,.07,0),W2=P(.20,.10,0),W3=P(.12,.14,0),W4=P(.05,.22,0),W5=P(.0488,.27,0),W6=P(.17,.30,0),W7=P(.62,.46,0),WC=P(.38,.64,0),L0=P(-.04,.12,-.14),L1=P(-.04,.78,-.14);
 var BR=[P(.08,.12,.2),P(.08,.12,-.2)],TUR=[.0488,.27,0],MZ=[.17,.30,0];
 /* what each button demonstrates */
 var DEMOS={
  drive:{n:'Drive',dur:7.4,view:'zoom',t:'Drive',d:'Four mecanum wheels let the robot drive forward and strafe sideways. Driving forward, all four wheels turn the same way. Strafing, the two diagonal pairs turn opposite ways.'},
  brake:{n:'Brake',dur:9.6,view:'brake',t:'Brake',d:'A servo turns a cam that pushes the pin on the beam down. The beam drops its 48-tooth gear between the two drive gears and jams them, so the drivetrain cannot be moved.'},
  intake:{n:'Intake',dur:6.4,view:'side',t:'Intake',d:'Side view. The six intake rollers turn clockwise and pull the game element under them and up the ramp. The two transfer rollers turn counter-clockwise and lift it up and out.'},
  turret:{n:'Turret',dur:10,view:'side',t:'Turret',d:'The turret and the shooter on it turn a full 360 degrees on the ring, and the energy chain folds around the ring to follow. The motor turns the big ring gear through two reduction gears.'},
  shooter:{n:'Shooter',dur:9.0,view:'side',t:'Shooter',d:'Side view, on the field. The two shooter wheels spin up and lob four game elements one after another into the slot under the top frame of the hive.'},
  hood:{n:'Hood',dur:10.2,view:'side',t:'Hood',d:'The cyan rails and the shooter stay still. A servo turns a gear that climbs a curved rack, and the aluminium plate it is on swings up and down about the flywheel axle, carrying the roller round the flywheel to change the hood angle.'},
  lift:{n:'Lift',dur:12.6,view:'side',t:'Lift',d:'The lift raises a clear plate about 20 cm. Here the Studica starter bot shoots at the hive from the wall: with the lift down its shot flies over our robot, and with the lift up the plate catches every shot.'},
  keys:{n:'Drive it',dur:1e9,view:'top',t:'Drive it yourself',d:'Third person. W and S drive forward and back, A and D strafe left and right, J and L turn, T lowers and raises the ramp (drive it into a flower and the balls go into the intake), I raises and lowers the lift, and the Restart button (or R) starts again (the Configure tab under the game sets how fast it drives and turns) with 4 pollen in the intake and 3 big blue balls in the hive. Each wheel turns at the speed the mecanum math says it should, and you can push the game pieces around.'}};
 var HOLD=.9,cur='drive',td=0,playing=true,last=0,vis=true,QL=0,fe=16.7,qlt=0,w=0,h=0,dpr=1,dtg=.016,manual=false,focus='',zb=0,shot=null,acc={i:0,t:0,f:0,tu:0},V={drive:0,brake:0,intake:0,transfer:0,fly:0,turret:0,shooter:55,lift:0},ovState={},capKey='';
 var MAPS=(function(){var A=[-0.083,0.045,-0.169],B=[0.222,0.045,0.168],ma=P(A[0],A[1],A[2]),mb=P(B[0],B[1],B[2]),za=PJ(ZC,A[0],A[1],A[2]),zb=PJ(ZC,B[0],B[1],B[2]);return{ma:ma,mb:mb,za:za,zb:zb}})();
 function size(){var SBH=(CFG.camBtn&&document.getElementById('sb2'))?document.getElementById('sb2').offsetHeight:0;if(window.BB_FULL)SBH=0;/* full-screen layout: the game uses the whole window and the scoreboard floats over the top *//* the game picture keeps its 4:3 shape: the stage is made as much taller as the scoreboard is (in full screen it simply fills the screen) */ if(SBH&&document.fullscreenElement!==stage){var want=Math.round(stage.clientWidth*.75+SBH);if(Math.abs(stage.clientHeight-want)>1)stage.style.height=want+'px'}stage.style.setProperty('--sbh',SBH+'px');w=stage.clientWidth;h=stage.clientHeight-SBH;dpr=window.BB_RES?Math.min(3,(devicePixelRatio||1)*window.BB_RES):Math.min(devicePixelRatio||1,2);/* render resolution from Settings */[back,fx,wcv,bkv,topv].forEach(function(cv){cv.width=w*dpr;cv.height=h*dpr});[bc,c,wc,kc,tc].forEach(function(x){x.setTransform(dpr,0,0,dpr,0,0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high'})}
 function line(cx,a,b,col){cx.strokeStyle=col;cx.beginPath();cx.moveTo(a[0]*w,a[1]*h);cx.lineTo(b[0]*w,b[1]*h);cx.stroke()}
 function floor(Cm,al){bc.lineWidth=1;var col='rgba(139,123,255,'+(.14*al)+')';
  for(var i=-6;i<=14;i++){var x=i*.1;line(bc,PJ(Cm,x,0,-.6),PJ(Cm,x,0,.6),col)}
  for(var j=-6;j<=6;j++){var z=j*.1;line(bc,PJ(Cm,-.6,0,z),PJ(Cm,1.4,0,z),col)}}
 function ease(x){x=Math.max(0,Math.min(1,x));return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
 function sm(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function lerp(a,b,x){return[a[0]+(b[0]-a[0])*x,a[1]+(b[1]-a[1])*x]}
 function bez(a,b,cc,x){var m=1-x;return[m*m*a[0]+2*m*x*b[0]+x*x*cc[0],m*m*a[1]+2*m*x*b[1]+x*x*cc[1]]}
 function ball(p,a){var r=.0135*w,im=$i('ball_p0');c.save();c.globalAlpha=a==null?1:a;if(im&&im.complete){c.shadowColor='rgba(255,210,70,.55)';c.shadowBlur=r*1.2;c.drawImage(im,p[0]*w-r,p[1]*h-r,2*r,2*r)}else{var g=c.createRadialGradient(p[0]*w-r*.35,p[1]*h-r*.4,r*.1,p[0]*w,p[1]*h,r);g.addColorStop(0,'#fff3a8');g.addColorStop(1,'#f2b705');c.fillStyle=g;c.shadowColor='rgba(255,210,70,.7)';c.shadowBlur=r*1.4;c.beginPath();c.arc(p[0]*w,p[1]*h,r,0,6.2832);c.fill()}c.restore()}
 function ring(p,rx,ry,col,rot,al){c.save();c.globalAlpha=al==null?1:al;c.strokeStyle=col;c.lineWidth=2;c.setLineDash([9,7]);c.lineDashOffset=-rot*40;c.beginPath();c.ellipse(p[0]*w,p[1]*h,rx*w,ry*w,0,0,6.2832);c.stroke();c.restore()}
 function arrow(a,b,col,al){c.save();c.globalAlpha=al==null?1:al;c.strokeStyle=col;c.fillStyle=col;c.lineWidth=2.5;c.beginPath();c.moveTo(a[0]*w,a[1]*h);c.lineTo(b[0]*w,b[1]*h);c.stroke();var ang=Math.atan2((b[1]-a[1])*h,(b[0]-a[0])*w);c.beginPath();c.moveTo(b[0]*w,b[1]*h);c.lineTo(b[0]*w-11*Math.cos(ang-.45),b[1]*h-11*Math.sin(ang-.45));c.lineTo(b[0]*w-11*Math.cos(ang+.45),b[1]*h-11*Math.sin(ang+.45));c.closePath();c.fill();c.restore()}
 function target(flash,al){var p=W7;c.save();c.globalAlpha=al==null?1:al;c.strokeStyle=flash>0?'#8cff9e':'rgba(255,255,255,.55)';c.lineWidth=flash>0?3:2;c.shadowColor='#8cff9e';c.shadowBlur=flash>0?18*flash:0;c.beginPath();c.ellipse(p[0]*w,p[1]*h,.05*w,.026*w,0,0,6.2832);c.stroke();c.shadowBlur=0;c.fillStyle='rgba(255,255,255,.5)';c.font='600 '+Math.max(10,w*.014)+'px ui-monospace,monospace';c.textAlign='center';c.restore()}
 /* the four wheels, drawn from the real CAD at the right turn angle (blending the two nearest of 36 frames) */
 function wheels(angles,dx,dy){wc.clearRect(0,0,w,h);var sc=w/ZC.W;
  for(var k=0;k<4;k++){var im=WSH[k];if(!im||!im.complete)continue;var fi=(((angles[k]%360)+360)%360)/10,i0=Math.floor(fi)%36,i1=(i0+1)%36,fr=fi-Math.floor(fi),cx=ZCEN[k][0]*sc+dx*w,cy=ZCEN[k][1]*sc+dy*h,ds=SPR*sc;
   [[i0,1],[i1,fr]].forEach(function(q){if(q[1]<=0)return;wc.globalAlpha=q[1];wc.drawImage(im,(q[0]%6)*SPR,Math.floor(q[0]/6)*SPR,SPR,SPR,cx-ds/2,cy-ds/2,ds,ds)});wc.globalAlpha=1}}
 function setCap(n,t,d){/* the step captions on the pictures are switched off */}
 function view(v){ /* which layers are visible */
  drive.style.opacity=v==='zoom'?1:0;robot.style.opacity=v==='full'?1:0;bkv.style.opacity=(v==='brake'||v==='side')?1:0;topv.style.opacity=v==='top'?1:0;pad.classList.toggle('on',v==='top');
  if(v!=='zoom')drive.style.transform='none'}
 /* ---------- Drive: forward, then strafe. Wheel turn follows the real roller directions in the CAD ---------- */
 var RAT=[1,-1,-1,1]; /* strafe ratio per wheel (rear z-, rear z+, front z-, front z+) */
 function driveDemo(t){
  view('zoom');bc.clearRect(0,0,w,h);floor(ZC,1);
  var F0=-0.22,Z0=0.10,seg=[.5,2.7,3.2,5.4,6.0]; /* hold, forward, pause, strafe, hold */
  var dx=F0,dz=Z0,mode='';
  if(t<seg[0]){mode='ready'}
  else if(t<seg[1]){var q=ease((t-seg[0])/(seg[1]-seg[0]));dx=F0*(1-q);mode='fwd'}
  else if(t<seg[2]){dx=0;mode='pause'}
  else if(t<seg[3]){var q2=ease((t-seg[2])/(seg[3]-seg[2]));dx=0;dz=Z0-.2*q2;mode='strafe'}
  else{dx=0;dz=Z0-.2;mode='end'}
  var Dx=dx-F0,Dz=dz-Z0;
  var o0=PJ(ZC,REF[0],REF[1],REF[2]),o1=PJ(ZC,REF[0]+dx,REF[1],REF[2]+dz),ox=o1[0]-o0[0],oy=o1[1]-o0[1];
  body.style.transform='translate('+(ox*w)+'px,'+(oy*h)+'px)';
  var ang=[];for(var k=0;k<4;k++)ang.push(-((Dx+RAT[k]*Dz)/RAD)*57.29578);
  wheels(ang,ox,oy);
  c.clearRect(0,0,w,h);
  if(mode==='fwd'||mode==='pause'||mode==='ready'){setCap('Forward','Driving forward','All four wheels turn the same way.')}
  if(mode==='strafe'||mode==='end'){setCap('Sideways','Strafing','Diagonal wheel pairs turn opposite ways, and the rollers let the robot slide sideways.')}
  bar.style.width=(t/DEMOS.drive.dur*100)+'%'}
 /* ---------- Brake: cam -> pin -> beam -> 48T gear drops between the drive gears and jams them ---------- */
 var BK={S:220,PXM:4499.61,front:{x0:286,piv:[587.31,321.36],bg:[585.59,554.92],dl:[470.5,747.7],dr:[700.6,747.6]},side:{x0:350,piv:[665.33,318.45]}};
 var PSI0=18.4,PSIS=14.2,DMAX=7.0e-3,PSI_END=152.3,STOP={l:1.0,r:4.75},PUSH=[0.0,0.01,0.02,0.02,0.02,0.03,0.03,0.03,0.03,0.02,0.02,0.01,0.01,0.02,0.02,0.03,0.03,0.03,0.03,0.03,0.03,0.03,0.02,0.02,0.01,0.02,0.03,0.03,0.03,0.04,0.04,0.04,0.03,0.03,0.03,0.02,0.02,0.02,0.03,0.03,0.04,0.04,0.04,0.04,0.04,0.04,0.03,0.03,0.02,0.03,0.03,0.04,0.04,0.04,0.04,0.04,0.04,0.04,0.03,0.03,0.02,0.03,0.03,0.04,0.04,0.04,0.04,0.04,0.04,0.04,0.03,0.03,0.02,0.03,0.03,0.04,0.04,0.04,0.04,0.18,0.33,0.49,0.64,0.79,0.94,1.09,1.25,1.41,1.56,1.71,1.86,2.01,2.16,2.3,2.44,2.58,2.72,2.87,3.01,3.16,3.3,3.44,3.57,3.71,3.84,3.97,4.1,4.22,4.35,4.48,4.6,4.73,4.85,4.97,5.09,5.2,5.32,5.43,5.53,5.63,5.74,5.84,5.95,6.05,6.15,6.25,6.34,6.43,6.52,6.6,6.68,6.76,6.83,6.91,6.99,7.07,7.14,7.2,7.27,7.33,7.39,7.44,7.49,7.54,7.59,7.64,7.68,7.73,7.77,7.81,7.84,7.87,7.89,7.92,7.94,7.95,7.96,7.98,8.0,8.01,8.02,8.02];
 function pushOf(psi){var f=(psi-PSI0),i=Math.max(0,Math.min(PUSH.length-2,Math.floor(f))),fr=Math.max(0,Math.min(1,f-i));return(PUSH[i]+(PUSH[i+1]-PUSH[i])*fr)*1e-3}
 var bkst={thL:0,thR:0,locked:false,tl:0,tr:0,phase:0,lastT:0,jit:0};
 function brakeDemo(t){
  view('brake');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);
  var dt=Math.max(0,Math.min(.05,t-bkst.lastT));if(t<bkst.lastT)dt=0;bkst.lastT=t;
  /* timeline */
  var T1=1.7,T2=4.6,T3=5.0,T4=8.7;var psi=PSI0,dlt=0,om=3.9; /* rad/s */
  if(t<T1){psi=PSI0}
  else if(t<T2){var q=ease((t-T1)/(T2-T1));psi=PSI0+(PSI_END-PSI0)*q}
  else if(t<T4){psi=PSI_END}
  else{var r=sm((t-T4)/(9.6-T4));psi=PSI_END-(PSI_END-PSI0)*r}
  dlt=Math.min(DMAX,pushOf(psi));
  /* the drive gears spin until the brake gear reaches them (starts to bite at 5.2 mm, fully meshed at 7.0 mm) */
  var bite=sm((dlt*1000-5.85)/1.15),spin=t<T4?(1-bite):(t<T4+.6?0:sm((t-T4-.6)/.7));
  if(t<.05){bkst.locked=false}
  if(!bkst.locked&&bite>=.999&&t<T4){bkst.locked=true;
   var al=function(th,st){return Math.ceil((th-st)/6)*6+st};bkst.tl=al(bkst.thL,STOP.l);bkst.tr=al(bkst.thR,STOP.r);bkst.jit=1}
  if(bkst.locked&&t>=T4+.3){bkst.locked=false}
  var degs=om*57.29578*spin*dt;
  if(bkst.locked){var kk=1-Math.exp(-dt*14);bkst.thL+=(bkst.tl-bkst.thL)*kk;bkst.thR+=(bkst.tr-bkst.thR)*kk;bkst.jit=Math.max(0,bkst.jit-dt*1.8)}
  else{bkst.thL+=degs;bkst.thR+=degs}
  var tw=bkst.locked?Math.sin(t*60)*bkst.jit*.7+Math.sin(t*3.2)*.0:0;
  /* panels: side view on the left, front view on the right */
  var sp=h/900,cw=600*sp,imgs=['bkg','bks','bkm','bkb','bkdl','bkdr','bkc','skg','sks','skm','skb','skd','skc'].reduce(function(o,k){o[k]=$i(k);return o},{});
  function layer(im,x0,px0,dy){if(!im||!im.complete)return;kc.drawImage(im,x0,0,600,900,px0,dy*sp,cw,h)}
  function rot(im,x0,px0,cx,cy,th){if(!im||!im.complete)return;kc.save();kc.beginPath();kc.rect(px0,0,cw,h);kc.clip();kc.translate(px0+(cx-x0)*sp,cy*sp);kc.rotate(th*Math.PI/180);kc.translate(-(px0+(cx-x0)*sp),-cy*sp);kc.drawImage(im,x0,0,600,900,px0,0,cw,h);kc.restore()}
  function cam(im,pv,x0,px0){if(!im||!im.complete)return;var f=Math.max(0,Math.min(11,(psi-PSI0)/PSIS)),i0=Math.floor(f),i1=Math.min(11,i0+1),fr=f-i0,S=BK.S;
   [[i0,1],[i1,fr]].forEach(function(q){if(q[1]<=0)return;kc.globalAlpha=q[1];kc.drawImage(im,(q[0]%4)*S,Math.floor(q[0]/4)*S,S,S,px0+(pv[0]-S/2-x0)*sp,(pv[1]-S/2)*sp,S*sp,S*sp)});kc.globalAlpha=1}
  kc.clearRect(0,0,w,h);var dpx=dlt*BK.PXM;
  /* side view (left) */
  var pxS=0;layer(imgs.skg,BK.side.x0,pxS,0);layer(imgs.skd,BK.side.x0,pxS,0);layer(imgs.sks,BK.side.x0,pxS,0);layer(imgs.skm,BK.side.x0,pxS,dpx);layer(imgs.skb,BK.side.x0,pxS,dpx);cam(imgs.skc,BK.side.piv,BK.side.x0,pxS);
  /* front view (right) */
  var pxF=w/2,F=BK.front;layer(imgs.bkg,F.x0,pxF,0);rot(imgs.bkdl,F.x0,pxF,F.dl[0],F.dl[1],bkst.thL+tw);rot(imgs.bkdr,F.x0,pxF,F.dr[0],F.dr[1],bkst.thR-tw);layer(imgs.bks,F.x0,pxF,0);layer(imgs.bkm,F.x0,pxF,dpx);layer(imgs.bkb,F.x0,pxF,dpx);cam(imgs.bkc,F.piv,F.x0,pxF);
  /* divider, labels */
  kc.fillStyle='rgba(139,123,255,.25)';kc.fillRect(w/2-.5,10,1,h-20);
  kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('SIDE VIEW',14,24);kc.fillText('FRONT VIEW',w/2+14,24);
  function tag(txt,x,y,col){kc.save();kc.fillStyle=col||'#c9c5ff';kc.font='600 '+Math.max(10,w*.013)+'px ui-monospace,monospace';;kc.restore()}
  tag('CAM',(BK.side.piv[0]-BK.side.x0)*sp+34*sp,(BK.side.piv[1]-52)*sp);tag('PIN',(BK.side.piv[0]-BK.side.x0)*sp+70*sp,(BK.side.piv[1]+60)*sp);
  tag('48T GEAR',pxF+(F.bg[0]-F.x0)*sp+52*sp,(F.bg[1]+dpx)*sp+4);tag('DRIVE GEARS',pxF+(F.dl[0]-F.x0)*sp-80*sp,(F.dl[1]+110)*sp);
  var contactY=(F.bg[1]+dpx+0)*sp;
  if(bkst.locked||(t>=T3&&t<T4+.3)){var pu=.5+.5*Math.sin(t*6);[F.dl,F.dr].forEach(function(g){var mx=pxF+((F.bg[0]+g[0])/2-F.x0)*sp,my=((F.bg[1]+g[1])/2+dpx*.55)*sp;kc.save();kc.globalAlpha=.55+.35*pu;kc.fillStyle='rgba(255,90,90,.9)';kc.shadowColor='#ff5a5a';kc.shadowBlur=18;kc.beginPath();kc.arc(mx,my,7*sp+2,0,6.2832);kc.fill();kc.restore()});
   kc.save();kc.fillStyle='#ff8a7a';kc.font='700 '+Math.max(12,w*.022)+'px ui-monospace,monospace';kc.textAlign='center';kc.globalAlpha=.9;kc.restore()}
  /* captions follow the timeline */
  if(t<T1)setCap('Step 1','Drive gears turning','The drive gears turn freely, so the robot can move.');
  else if(t<T2)setCap('Step 2','Servo turns the cam','The cam presses down on the pin, and the beam with the 48-tooth gear slides down.');
  else if(t<T4)setCap('Step 3','Gears jammed','The 48-tooth gear is meshed with both drive gears, so neither can turn. The drivetrain cannot be moved.');
  else setCap('Step 4','Releasing','The servo turns the cam back and the gear lifts away.');
  bar.style.width=(t/DEMOS.brake.dur*100)+'%'}
  /* ---------- Drive it yourself: third person, chase camera. W/S forward and back, A/D strafe, J/L turn, R resets ---------- */
 var FLD=BBD.FLD;
var FMESH=BBD.FMESH;
 var CHS=[{cp:[-1.01845, 0.71019, -0.39616],f:[0.83727, -0.45399, 0.30474],r:[-0.34202, 0.0, 0.93969],u:[0.42661, 0.89101, 0.15527],SW:148,SH:174,C:[[559.37, 734.12], [954.94, 653.57]]},{cp:[1.15845, 0.71019, -0.39616],f:[-0.83727, -0.45399, 0.30474],r:[-0.34202, 0.0, -0.93969],u:[-0.42661, 0.89101, 0.15527],SW:148,SH:174,C:[[840.98, 733.41], [445.65, 652.97]]},{cp:[0.0, 5.4, -4.2],f:[0.0, -0.75926, 0.65079],r:[-1.0, 0.0, 0.0],u:[0.0, 0.65079, 0.75926],SW:0,SH:0,C:[[0,0],[0,0]]}],CAMI=0,KZS=[.34,.34,1.1],CH={cp:[0,0,0],f:[0,0,1],r:[1,0,0],u:[0,1,0],fp:1524.711,W:1400,H:1050};
 var KS={x:-1.2,z:0,psi:0,vx:0,vz:0,om:0,ang:[0,0,0,0],spd:[0,0,0,0]},WPOS=[[-.1525,-.169],[-.1525,.168],[.1525,-.169],[.1525,.168]],WMAXR=500*2*Math.PI/60,VMAX=0.052*WMAXR,OMAX=0.052*WMAXR/(.1525+.169),CX0=.0695,LIM=1.42,BALLS=[];
 var TP={W:CH.W,H:CH.H,SW:0,SH:0,C:[]},KEYS={w:0,a:0,s:0,d:0,j:0,l:0,shift:0,q:0,f:0},LDIR=[-.3,.88,-.36],LL=Math.hypot(LDIR[0],LDIR[1],LDIR[2]);LDIR=LDIR.map(function(v){return v/LL});var SLD=(function(){var v=[.38,.74,-.56],l=Math.hypot(v[0],v[1],v[2]);return v.map(function(x){return x/l})})();/* the light the shadows fall from: lower and to the side, so shadows show from the driving cameras */ /* the camera can sit behind the robot or in front of it, looking back at it: switch with the button or the C key */ function zoomBy(f){KZ=Math.max(CAMI===2?(DRV?.22:.6):.13,Math.min(CAMI===2?2:.9,KZ*f))} /* DRIVER POV: standing at your alliance's driver station behind the wall, eyes at about 1.55 m, turning to follow your robot (it's the overhead camera's code with a moving eye-line) */ var DRV=false,DRVT=null,KZD=.4;function camNext(){if(CAMI===2&&!DRV){KZS[2]=KZ;DRV=true;KZ=KZD;DRVT=null}else if(CAMI===2&&DRV){KZD=KZ;DRV=false;KZ=KZS[2];setCam(0)}else setCam(CAMI+1)}
 function driverCam(){var blue=!(ROB0&&ROB0.team==='r'),ey=blue?[2.45,1.1,-.6]:[-2.45,1.1,.6],tx=KS.x*.7,tz=KS.z*.7;/* aim a little past the robot toward the middle, so you see where it's going */if(!DRVT)DRVT=[tx,.12,tz];DRVT[0]+=(tx-DRVT[0])*.18;DRVT[2]+=(tz-DRVT[2])*.18;var f=[DRVT[0]-ey[0],DRVT[1]-ey[1],DRVT[2]-ey[2]],fl=Math.hypot(f[0],f[1],f[2]);f=[f[0]/fl,f[1]/fl,f[2]/fl];var r=[f[1]*0-f[2]*1,f[2]*0-f[0]*0,f[0]*1-f[1]*0],rl=Math.hypot(r[0],r[1],r[2])||1;r=[r[0]/rl,r[1]/rl,r[2]/rl];var u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];CH.cp=ey;CH.f=f;CH.r=r;CH.u=u}
 function setCam(i){if(DRV&&CAMI===2)KZD=KZ;DRV=false;KZS[CAMI]=KZ;CAMI=i;KZ=KZS[i];var c=CHS[i];CH.cp=c.cp;CH.f=c.f;CH.r=c.r;CH.u=c.u;TP.SW=c.SW;TP.SH=c.SH;TP.C=c.C} setCam(0);
 /* the real field, loaded as ~3000 oriented boxes (every part over 5 cm) plus the 40 pollen and 16 nectar pieces from the CAD */
 var FB=(function(){var bin=atob(FLD.b),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);var v=new Int16Array(u.buffer),o=new Float32Array(v.length);for(var j=0;j<v.length;j++)o[j]=v[j]/FLD.scale;return o})();
 var FC=(function(){var bin=atob(FLD.c),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u})();
 var NB=FLD.n,BH=new Float32Array(NB*3),BU=new Float32Array(NB*9),BXK=new Float32Array(NB),SORT=[],CDEP=new Float32Array(NB+400);
 (function(){for(var i=0;i<NB;i++){var o=i*12;for(var k=0;k<3;k++){var ax=FB[o+3+k*3],ay=FB[o+4+k*3],az=FB[o+5+k*3],L=Math.hypot(ax,ay,az)||1e-9;BH[i*3+k]=L;BU[i*9+k*3]=ax/L;BU[i*9+k*3+1]=ay/L;BU[i*9+k*3+2]=az/L}for(var k2=0;k2<3;k2++){if(BH[i*3+k2]>1e-5)continue;var a1=(k2+1)%3,a2=(k2+2)%3,u1=[BU[i*9+a1*3],BU[i*9+a1*3+1],BU[i*9+a1*3+2]],u2=[BU[i*9+a2*3],BU[i*9+a2*3+1],BU[i*9+a2*3+2]],cx3=u1[1]*u2[2]-u1[2]*u2[1],cy3=u1[2]*u2[0]-u1[0]*u2[2],cz3=u1[0]*u2[1]-u1[1]*u2[0],cl=Math.hypot(cx3,cy3,cz3)||1;BU[i*9+k2*3]=cx3/cl;BU[i*9+k2*3+1]=cy3/cl;BU[i*9+k2*3+2]=cz3/cl;BH[i*3+k2]=.0005}/* flat CAD parts (like the barrier's clear panels) have no thickness: give them a facing so they get drawn */BXK[i]=Math.max(BH[i*3],BH[i*3+1],BH[i*3+2])}})();
 /* the robot's collisions with the field: every field part is cut at the robot's height and its footprint is tested against the robot's outline */
 var FCOL=(function(){
  /* the robot is not one box: it is only 11 to 19 cm tall over its front 10 cm (the intake) and up to 80 cm at the back. So every field part is cut twice,
     low (3 to 18 cm: the whole robot is in the way) and high (18 to 75 cm: only the tall back part of the robot is in the way), and each cut is tested against the robot's outline at that height. */
  var LV=[{ylo:.03,yhi:.18,X0:-.215,X1:.255,polys:[],grid:[]},{ylo:.18,yhi:.75,X0:-.215,X1:.165,polys:[],grid:[]}],cell=.4,GN=12,GO=-GN*cell/2;
  LV.forEach(function(L){for(var g=0;g<GN*GN;g++)L.grid.push([])});
  function hull(pts){pts.sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});var lo=[],up=[];function cr(o,a,b){return(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])}
   for(var i=0;i<pts.length;i++){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],pts[i])<=0)lo.pop();lo.push(pts[i])}
   for(var j=pts.length-1;j>=0;j--){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],pts[j])<=0)up.pop();up.push(pts[j])}
   lo.pop();up.pop();return lo.concat(up)}
  for(var i=0;i<NB;i++){var o=i*12,C=[],cx=FB[o],cy=FB[o+1],cz=FB[o+2];
   for(var m=0;m<8;m++){var sx=(m&1)?1:-1,sy=(m&2)?1:-1,sz=(m&4)?1:-1;C.push([cx+sx*FB[o+3]+sy*FB[o+6]+sz*FB[o+9],cy+sx*FB[o+4]+sy*FB[o+7]+sz*FB[o+10],cz+sx*FB[o+5]+sy*FB[o+8]+sz*FB[o+11]])}
   var ymin=1e9,ymax=-1e9;C.forEach(function(p){if(p[1]<ymin)ymin=p[1];if(p[1]>ymax)ymax=p[1]});
   LV.forEach(function(L){
    if(ymax<L.ylo||ymin>L.yhi)return;
    var pts=[];C.forEach(function(p){if(p[1]>=L.ylo&&p[1]<=L.yhi)pts.push([p[0],p[2]])});
    for(var m1=0;m1<8;m1++)for(var bb=1;bb<8;bb<<=1){if(m1&bb)continue;var A=C[m1],B=C[m1|bb];[L.ylo,L.yhi].forEach(function(yy){if((A[1]-yy)*(B[1]-yy)<0){var t=(yy-A[1])/(B[1]-A[1]);pts.push([A[0]+t*(B[0]-A[0]),A[2]+t*(B[2]-A[2])])}})}
    if(pts.length<3)return;var H=hull(pts);if(H.length<3)return;
    var mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;H.forEach(function(p){if(p[0]<mnx)mnx=p[0];if(p[0]>mxx)mxx=p[0];if(p[1]<mnz)mnz=p[1];if(p[1]>mxz)mxz=p[1]});
    if((mxx-mnx)*(mxz-mnz)>.8&&Math.min(mxx-mnx,mxz-mnz)>.5)return;
    var id=L.polys.length;L.polys.push(H);
    var gx0=Math.max(0,Math.floor((mnx-GO)/cell)),gx1=Math.min(GN-1,Math.floor((mxx-GO)/cell)),gz0=Math.max(0,Math.floor((mnz-GO)/cell)),gz1=Math.min(GN-1,Math.floor((mxz-GO)/cell));
    for(var gx=gx0;gx<=gx1;gx++)for(var gz=gz0;gz<=gz1;gz++)L.grid[gx*GN+gz].push(id)})}
  var Z0=-.215,Z1=.215;
  function collide(cs,sn){
   var hits=0;
   for(var pass=0;pass<3;pass++){var moved=false;
    for(var lv=0;lv<LV.length;lv++){if(lv===1)continue;/* every robot collides with the field the same way: with the parts near the floor (up to 18 cm) */var L=LV[lv],X0=L.X0,X1=L.X1+(lv===0&&mdl()===9?.012:0)/* 12808's front plate reaches 26.2 cm: stop it at the wall instead of letting it sink in */,polys=L.polys,grid=L.grid;
     var gx0=Math.max(0,Math.floor((KS.x-.55-GO)/cell)),gx1=Math.min(GN-1,Math.floor((KS.x+.55-GO)/cell)),gz0=Math.max(0,Math.floor((KS.z-.55-GO)/cell)),gz1=Math.min(GN-1,Math.floor((KS.z+.55-GO)/cell)),seen={};
     for(var gx=gx0;gx<=gx1;gx++)for(var gz=gz0;gz<=gz1;gz++){var LL=grid[gx*GN+gz];for(var q=0;q<LL.length;q++){var id=LL[q];if(seen[id])continue;seen[id]=1;
      var H=polys[id],P=[];for(var k=0;k<H.length;k++){var dx=H[k][0]-KS.x,dz=H[k][1]-KS.z;P.push([dx*cs-dz*sn,dx*sn+dz*cs])}
      var best=1e9,bax=0,baz=0,sep=false;
      var axes=[[1,0],[0,1]];for(k=0;k<P.length;k++){var a=P[k],b=P[(k+1)%P.length],ex=b[0]-a[0],ez=b[1]-a[1],ln=Math.hypot(ex,ez);if(ln<1e-9)continue;axes.push([-ez/ln,ex/ln])}
      for(var ai=0;ai<axes.length&&!sep;ai++){var ax=axes[ai][0],az=axes[ai][1];
       var r0=1e9,r1=-1e9;[[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]].forEach(function(c){var d=c[0]*ax+c[1]*az;if(d<r0)r0=d;if(d>r1)r1=d});
       var p0=1e9,p1=-1e9;for(var kk=0;kk<P.length;kk++){var d2=P[kk][0]*ax+P[kk][1]*az;if(d2<p0)p0=d2;if(d2>p1)p1=d2}
       var ov=Math.min(r1,p1)-Math.max(r0,p0);if(ov<=0){sep=true;break}
       if(ov<best){best=ov;var rc=(r0+r1)/2,pc=(p0+p1)/2,sg=rc>=pc?1:-1;bax=ax*sg;baz=az*sg}}
      if(sep)continue;
      var nxw=bax*cs+baz*sn,nzw=-bax*sn+baz*cs;KS.x+=nxw*best;KS.z+=nzw*best;moved=true;hits++;
      var vw=[KS.vx*cs+KS.vz*sn,-KS.vx*sn+KS.vz*cs],into=vw[0]*nxw+vw[1]*nzw;if(into<0){vw[0]-=into*nxw;vw[1]-=into*nzw;KS.vx=vw[0]*cs-vw[1]*sn;KS.vz=vw[0]*sn+vw[1]*cs}}}}
    if(!moved)break}
   return hits}
  return{collide:collide,count:LV[0].polys.length+LV[1].polys.length}})();
 /* THE INTAKE (measured from your CAD, in the robot's own frame: x forward, y up). The front roller is a row of 48 mm wheels with its axis at x=0.2235, height 0.093.
    Behind it a ramp of wheels rises at 28 degrees toward the back. With SHIFT held the wheels spin up; a ball that touches the roller is lifted over it, carried up the ramp by the wheels' surface speed, and goes inside. */
 var IN={sp:0,ang:0,stored:[],CAP:[],SL:[],MAX:4,qd:0,full:0},IRX=.2235,IRY=.093,IRR=.024,RMD=[-.885,.466],RMN=[.466,.885],RLEN=.2147,RTH1=1.0855,RIN=.09,ISPEED=1.5;
 function ipath(s,rb){var R=rb+IRR,th0=-Math.asin(Math.min(.99,(IRY-rb)/R)),La=(RTH1-th0)*R,L=La+RLEN+RIN,x,y;
  if(s<=La){var th=th0+s/R;x=IRX+R*Math.cos(th);y=IRY+R*Math.sin(th)}
  else{var u=s-La;x=IRX+RMN[0]*R+RMD[0]*u;y=IRY+RMN[1]*R+RMD[1]*u}
  return[x,y,L,IRX+R*Math.cos(th0),IRY+R*Math.sin(th0)]}
 function ispin(b,h){if(!b.m)b.m=[1,0,0,0,1,0,0,0,1];var wx=b.wx||0,wy=b.wy||0,wz=b.wz||0,w=Math.sqrt(wx*wx+wy*wy+wz*wz);if(w<1e-6)return;var th=w*h,ax=wx/w,ay=wy/w,az=wz/w,c=Math.cos(th),sn=Math.sin(th),t=1-c,R=[c+ax*ax*t,ax*ay*t-az*sn,ax*az*t+ay*sn,ay*ax*t+az*sn,c+ay*ay*t,ay*az*t-ax*sn,az*ax*t-ay*sn,az*ay*t+ax*sn,c+az*az*t],m=b.m,o=new Array(9);for(var i=0;i<3;i++)for(var j=0;j<3;j++)o[i*3+j]=R[i*3]*m[j]+R[i*3+1]*m[3+j]+R[i*3+2]*m[6+j];b.m=o}
 /* THE RAMP (R): the turquoise bar swings down about its hinge and lies on the floor in front of the intake. With it down, the intake runs by itself. When the tip touches the bottom ball of a flower the ramp kicks the whole stack up; the balls then drop out one after another and are taken into the intake. */
 var RMS={a:104.6,goal:104.6,dep:false,time:0,kt:9,busy:[0,0,0,0],stk:[[-1.728,.594],[-.594,-1.728],[.594,1.728],[1.728,-.594]],VK:1.6,GD:30,KS:.04,tup:1.6/9.81,hk:1.6*1.6/(2*9.81)};
 function rampReset(){LFT.L=LFT.goal=0;RMS.a=RMS.goal=104.6;RMS.dep=false;RMS.busy=[0,0,0,0];RMS.kt=9;for(var i=GD.length-1;i>=0;i--)if(GD[i].rk)GD.splice(i,1)}
 function rampStep(dt,cs,sn){liftStep(dt);RMS.time+=dt;RMS.kt+=dt;var da=420*dt;if(RMS.a>RMS.goal)RMS.a=Math.max(RMS.goal,RMS.a-da);else RMS.a=Math.min(RMS.goal,RMS.a+da);RMS.dep=RMS.a<4;
  /* contact: the tip of the bar is touching the bottom ball of a flower, and the robot is lined up with it */
  if((mdl()===7?(IN.sp>.5||KEYS.shift):RMS.dep)&&!isM2())for(var q=0;q<4;q++){/* 28333: nothing to lower: holding intake with one of the big front star wheels in or right at a flower spills it into the robot */if(RMS.busy[q])continue;var fx=RMS.stk[q][0],fz=RMS.stk[q][1],bot=null,j;
   for(j=0;j<BALLS.length;j++){var b=BALLS[j];if(b.c==='y'&&!b.cap&&!b.in&&b.hb==null&&Math.abs(b.x-fx)<.04&&Math.abs(b.z-fz)<.04&&b.y<.06){bot=b;break}}
   if(!bot)continue;var dx=bot.x-KS.x,dz=bot.z-KS.z,rx=dx*cs-dz*sn,rz=dx*sn+dz*cs;
   if(IN.stored.length+IN.CAP.length<IN.MAX&&(mdl()===7?(rx>.14&&rx<.42&&Math.abs(Math.abs(rz)-.107)<.11):mdl()===5?(rx>.27&&rx<.4&&rz>-.115&&rz<.205):((mdl()===0?(rx>.22&&rx<.429):(rx>.25&&rx<.417+.0355+.006))&&Math.abs(rz)<.2))){/* 35858's ramp hinges on the hole in its front wedges, so its tip reaches 3 cm less far *//* 22242's flower arm is a short bar on the right of the intake, not the full width: only a flower in front of that bar is kicked */var st=[];for(j=BALLS.length-1;j>=0;j--){var b2=BALLS[j];if(b2.c==='y'&&!b2.cap&&!b2.in&&b2.hb==null&&Math.abs(b2.x-fx)<.04&&Math.abs(b2.z-fz)<.04&&b2.y<(mdl()===3?.62:.34)&&(mdl()!==5||room5(b2,st))){st.push(b2);BALLS.splice(j,1)}/* 36077's tall flower intake reaches the whole stack */}
    st.sort(function(a,c){return a.y-c.y});RMS.busy[q]=1;RMS.kt=0;st.forEach(function(b3,k){b3.sl=false;b3.vx=b3.vy=b3.vz=0;GD.push({rk:1,own:CURR,b:b3,q:q,y0:b3.y,tk:RMS.time,td:RMS.time+RMS.tup+k*RMS.KS})})}}
  /* the kicked balls: up together, then each lets go and drops fast; on landing it is taken into the intake if it is lined up with it */
  for(var k2=GD.length-1;k2>=0;k2--){var g=GD[k2];if(!g.rk||g.own!==CURR)continue;var b4=g.b,tau=RMS.time-g.tk,y;
   if(tau<RMS.tup)y=g.y0+RMS.VK*tau-4.905*tau*tau;else if(RMS.time<g.td)y=g.y0+RMS.hk;else{var u=RMS.time-g.td;y=g.y0+RMS.hk-.5*RMS.GD*u*u}
   b4.y=Math.max(y,b4.r);b4.vx=b4.vy=b4.vz=0;
   if(RMS.time>=g.td&&y<=b4.r+.0005){GD.splice(k2,1);var dx2=b4.x-KS.x,dz2=b4.z-KS.z,rx2=dx2*cs-dz2*sn,rz2=dx2*sn+dz2*cs;
    if(IN.stored.length+IN.CAP.length<IN.MAX&&rx2>.15&&rx2<.95&&Math.abs(rz2)<.35){b4.cap={s:0,t:0,rx:rx2,ry:b4.y,rz:rz2};IN.CAP.push(b4)}else{b4.sl=false;BALLS.push(b4)}}}
  for(var q2=0;q2<4;q2++)if(RMS.busy[q2]){var any=false;for(var k3=0;k3<GD.length;k3++)if(GD[k3].rk&&GD[k3].q===q2){any=true;break}if(!any)RMS.busy[q2]=0}}
 /* the bar, drawn in 3D with whichever camera is in use: two arms (the real outline from the CAD, at 20 cm either side) and the wide plate across the tip */
 function rampBar(){var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),q=[0,0,0],ang=(RMS.a+9*Math.sin(Math.PI*Math.min(1,Math.max(0,RMS.kt/.18))))*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),hx=RMPH[0]-RMPO,hy=RMPH[1]+RMPY,items=[],K0=CAMW.k0,NN=NEAR+.02;
  function T(rx,ry,rz){rx-=RMPO;ry+=RMPY;/* the ramp hinges right on the robot's front plates (in the CAD they end at 25 cm), not 3.5 cm out in the air */var dx=rx-hx,dy=ry-hy;return[hx+dx*ca-dy*sa,hy+dx*sa+dy*ca,rz]}
  function Wd(p){return[KS.x+p[0]*cs+p[2]*sn,p[1],KS.z-p[0]*sn+p[2]*cs]}
  function dep(w3){return K0[0]*w3[0]+K0[1]*w3[1]+K0[2]*w3[2]+K0[3]}
  /* the camera can be very close to the bar, so each outline is cut off at the near plane before it is drawn */
  function clip(P){var out=[],n=P.length;for(var i2=0;i2<n;i2++){var a2=P[i2],b2=P[(i2+1)%n],da=dep(a2)-NN,db=dep(b2)-NN;if(da>=0)out.push(a2);if((da>=0)!==(db>=0)){var t=da/(da-db);out.push([a2[0]+(b2[0]-a2[0])*t,a2[1]+(b2[1]-a2[1])*t,a2[2]+(b2[2]-a2[2])*t])}}return out}
  function proj(P){return P.map(function(w3){pj(w3[0],w3[1],w3[2],q);return[q[1],q[2]]})}
  [-.214,.214].forEach(function(z){var rings=[],ds=0,cn=0;RMPB.forEach(function(c){var cw=clip(c.map(function(pt){return Wd(T(pt[0],pt[1],z))}));if(cw.length>2){cw.forEach(function(w3){ds+=dep(w3);cn++});rings.push(proj(cw))}});if(rings.length)items.push({d:ds/Math.max(1,cn),arm:rings,sh:z>0?.96:.80})});
  var x0=.352,x1=.417,y0=.006,y1=.027,zb=.213,c8=[[x0,y0,-zb],[x1,y0,-zb],[x1,y1,-zb],[x0,y1,-zb],[x0,y0,zb],[x1,y0,zb],[x1,y1,zb],[x0,y1,zb]],fc=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]],wp=c8.map(function(c){return Wd(T(c[0],c[1],c[2]))}),mid=[(wp[0][0]+wp[6][0])/2,(wp[0][1]+wp[6][1])/2,(wp[0][2]+wp[6][2])/2];
  fc.forEach(function(f){var c3=[0,0,0];f.forEach(function(i3){c3[0]+=wp[i3][0]/4;c3[1]+=wp[i3][1]/4;c3[2]+=wp[i3][2]/4});var u=[wp[f[1]][0]-wp[f[0]][0],wp[f[1]][1]-wp[f[0]][1],wp[f[1]][2]-wp[f[0]][2]],v=[wp[f[3]][0]-wp[f[0]][0],wp[f[3]][1]-wp[f[0]][1],wp[f[3]][2]-wp[f[0]][2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];
   if(n[0]*(c3[0]-mid[0])+n[1]*(c3[1]-mid[1])+n[2]*(c3[2]-mid[2])<0)n=[-n[0],-n[1],-n[2]];if(n[0]*(CAMW.x-c3[0])+n[1]*(CAMW.y-c3[1])+n[2]*(CAMW.z-c3[2])<=0)return;
   var cw=clip(f.map(function(i4){return wp[i4]}));if(cw.length<3)return;var ds=0;cw.forEach(function(w3){ds+=dep(w3)});items.push({d:ds/cw.length,quad:proj(cw),sh:.55+.45*Math.max(0,n[0]*LDIR[0]+n[1]*LDIR[1]+n[2]*LDIR[2])})});
  items.sort(function(a,b){return b.d-a.d});tc.save();tc.lineJoin='round';tc.strokeStyle='#0a1b2b';tc.lineWidth=Math.max(1,KZ*1.2);
  items.forEach(function(it){tc.fillStyle='rgb('+(88*it.sh|0)+','+(185*it.sh|0)+','+(181*it.sh|0)+')';tc.beginPath();
   if(it.arm){it.arm.forEach(function(r){r.forEach(function(p,i5){if(i5)tc.lineTo(p[0],p[1]);else tc.moveTo(p[0],p[1])});tc.closePath()});tc.fill('evenodd')}else{it.quad.forEach(function(p,i6){if(i6)tc.lineTo(p[0],p[1]);else tc.moveTo(p[0],p[1])});tc.closePath();tc.fill()}tc.stroke()});tc.restore()}
 /* THE START OF A MATCH: the robot is carrying 4 pollen, and 3 big blue nectar balls are already sitting in the blue hive's upper basket (they count 2 each, so the hive starts at a load of 6 and tips when 2 more pollen go in). */
 function preload(){IN.stored.length=0;IN.CAP.length=0;var n=0,i,b;
  for(i=BALLS.length-1;i>=0&&n<4;i--){b=BALLS[i];if(b.c==='y'&&Math.abs(b.x)>1.7&&Math.abs(b.z)<1.6/* not the GARDEN's 4 */&&b.hb==null&&!RMS.stk.some(function(f){return Math.abs(b.x-f[0])<.06&&Math.abs(b.z-f[1])<.06})){BALLS.splice(i,1);b.in=true;b.cap=null;b.sl=false;b.vx=b.vy=b.vz=0;IN.stored.push(b);stIn(CURR,b);n++}}
  var m=0,c0=BKT[0].c,xo=[-.12,0,.12];
  for(var pass=0;pass<2;pass++)for(i=BALLS.length-1;i>=0&&m<3;i--){b=BALLS[i];if(b.c==='b'&&b.hb==null&&(pass||b.y>1)){/* the 3 NECTAR that start in the hive are the ones the CAD puts there (not 1 of them plus 2 from the floor) */var se=BKP[1]-b.r,su=-(BKP[2]-b.r);b.x=c0[0]+xo[m];b.y=c0[1]+se*BKE[1]+su*BKU[1];b.z=c0[2]+se*BKE[2]+su*BKU[2];b.vx=b.vy=b.vz=0;b.hb=0;b.sc=true;b.sl=false;b.nr=0;m++}}redPreload()}
  /* THE LIFT (I): the whole sliding part of the lift (the rails above the robot, their clips, the cross bars at the top and the clear plate) slides 20 cm, from 38 cm below the CAD pose (lift down, how the robot starts: the plate rests right down behind the robot) to 1 cm above it (lift up, fully extended). */
 var LFT={L:0,goal:0},LSP=[{u:{"x": 483, "y": 0, "w": 579, "h": 354},b:{"x": 412, "y": 314, "w": 651, "h": 516},cut:314},{u:{"x": 542, "y": 0, "w": 465, "h": 340},b:{"x": 340, "y": 300, "w": 663, "h": 573},cut:300}]; function liftDy(){return -.38+.39*sm(LFT.L)}
 /* 11329's shot blocker: the clear wall at the front rises .285 m up its rails, so its top reaches 29 in (.737 m) */function blkUp(r){var L=r&&r.LFT?r.LFT.L:LFT.L;return .2855*sm(L)}
 function liftStep(dt){if(LFT.goal>LFT.L)LFT.L=Math.min(LFT.goal,LFT.L+dt/.6);else if(LFT.goal<LFT.L)LFT.L=Math.max(LFT.goal,LFT.L-dt/.6)}
 function liftPlate(){var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),q=[0,0,0],K0=CAMW.k0,NN=NEAR+.02,yb=.426+liftDy(),yt=yb+.246,x=-.135,zb=.213;
  var P=[[x,yb,-zb],[x,yb,zb],[x,yt,zb],[x,yt,-zb]].map(function(p){return[KS.x+p[0]*cs+p[2]*sn,p[1],KS.z-p[0]*sn+p[2]*cs]}),out=[],n=P.length;
  function dep(w3){return K0[0]*w3[0]+K0[1]*w3[1]+K0[2]*w3[2]+K0[3]}
  for(var i=0;i<n;i++){var a2=P[i],b2=P[(i+1)%n],da=dep(a2)-NN,db=dep(b2)-NN;if(da>=0)out.push(a2);if((da>=0)!==(db>=0)){var t=da/(da-db);out.push([a2[0]+(b2[0]-a2[0])*t,a2[1]+(b2[1]-a2[1])*t,a2[2]+(b2[2]-a2[2])*t])}}
  if(out.length<3)return;tc.save();tc.beginPath();out.forEach(function(w3,i2){pj(w3[0],w3[1],w3[2],q);if(i2)tc.lineTo(q[1],q[2]);else tc.moveTo(q[1],q[2])});tc.closePath();tc.fillStyle='rgba(120,165,225,.20)';tc.fill();tc.strokeStyle='rgba(200,225,255,.55)';tc.lineWidth=Math.max(1,KZ*1.2);tc.stroke();tc.restore()}
 /* THE SCOREBOARD: a 2:30 match (30 s autonomous, then 2:00 driver-controlled; the clock starts on your first key press). Blue scores 20 points for every tip of the hive. */
 var SB={t:0,run:false,over:false,seen:0,blue:0,red:0,lvOK:{},pkOK:{},log:[],cards:{},br:sbBR(),pins:{},g402:{},trans:false,autoDone:false,fmt:0,fmsg:'',el:CFG.camBtn?document.getElementById('sb2'):null,last:{}};
 function sbReset(){if(CFG.camBtn&&window.bbHideResults)window.bbHideResults();SB.br=sbBR();SB.lvOK={};SB.pkOK={};SB.cd={};SB.log=[];STAT={};SB.cards={};for(var ck in CARRY)SB.cards[ck]=CARRY[ck];SB.pins={};SB.g402={};SB.trans=false;SB.autoDone=false;SB.fmt=0;SB.t=0;SB.run=false;SB.cdn=null;SB.counted=false;SB.over=false;SB.seen=0;SB.seenR=0;SB.blue=0;SB.red=0;SB.last={};HV.tips=0;HVR.tips=0;if(SB.el)SB.el.classList.remove('over')}
 function sbSet(id,v){if(SB.last[id]!==v){SB.last[id]=v;SB.el.querySelectorAll('[data-sb="'+id+'"]').forEach(function(el){el.textContent=v})}}
 function sbMMSS(x){x=Math.max(0,Math.ceil(x-1e-6));return Math.floor(x/60)+':'+('0'+(x%60)).slice(-2)}
 /* BIOBUZZ SCORING (competition manual TU06, section 10.5) and the ROBOT penalties the sim can judge (section 11.4).
    LEAVE 3 (AUTO, robot no longer touching the perimeter wall), PARK 5 in AUTO and 5 at the end (robot at least partly in its LOADING ZONE),
    HIVE TIP 20, POLLEN/NECTAR left in an upward CELL 2, FLOWER: bottom NECTAR bonus 5, every ball in an owned FLOWER 2 (owner = top-most NECTAR),
    GARDEN 1 per ball at least partly in it. MAJOR FOUL = 20 to the other alliance: G402 AUTO interference, G410 NECTAR into a FLOWER before 1:00 left,
    G421 PIN over 3 s (and every 3 s more). The match is 0:30 AUTO, a 3 s transition with every robot still, then 2:00 TELEOP. */
 function sbBR(){return{b:{leave:0,park:0,hive:0,cell:0,flower:0,garden:0,foul:0},r:{leave:0,park:0,hive:0,cell:0,flower:0,garden:0,foul:0}}}
 var LZ={b:[1.5012,1.7806,.6072,1.1836],r:[-1.7806,-1.5012,-1.1836,-.6072]},GDN={b:[1.2042,1.7806,-1.7806,-1.7298],r:[-1.7806,-1.2042,1.7298,1.7806]};
 function sbRobots(){var L=NET.spec?[]:[{K:ROB0?ROB0.KS:KS,t:NET.view?NET.myTeam:(ROB0&&ROB0.team)||'b',id:0}];AIR.forEach(function(r){L.push({K:r.KS,t:r.team,id:r.id})});return L}
 function rbPts(K){var cs=Math.cos(K.psi),sn=Math.sin(K.psi),o=[];for(var i=0;i<5;i++)for(var j=0;j<5;j++){var lx=-.21+.46*i/4,lz=-.21+.42*j/4;o.push([K.x+lx*cs+lz*sn,K.z-lx*sn+lz*cs])}return o}
 function onWall(K){return rbPts(K).some(function(p){return Math.abs(p[0])>1.783||Math.abs(p[1])>1.783})}
 function parked(K,t){var R=LZ[t];return rbPts(K).some(function(p){return p[0]>=R[0]&&p[0]<=R[1]&&p[1]>=R[2]&&p[1]<=R[3]})}
 function wv(K){var cs=Math.cos(K.psi),sn=Math.sin(K.psi);return[K.vx*cs+K.vz*sn,-K.vx*sn+K.vz*cs]}
 function sbAdd(t,k,v){if(!v)return;var SM=window.BB_SMULT;if(SM&&SM[k])v=v*SM[k];/* off-season events: score multipliers */SB.br[t][k]+=v;if(t==='b')SB.blue+=v;else SB.red+=v}
 function sbFoul(to,pts,why,rid){if(modOn('nopen'))return;/* modifier: penalties off */stFoul(rid);if(window.bbPenalty)window.bbPenalty({k:'F',team:to==='b'?'r':'b',num:rid!=null?(function(i){var N=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'];if(i===0)return N[PMODEL]||'35858';for(var k=0;k<AIR.length;k++)if(AIR[k].id===i)return N[AIR[k].model||0];return''})(rid):'',why:why,pts:pts});SB.log.push({off:to==='b'?'r':'b',rid:rid,why:why,pts:pts});sbAdd(to,'foul',pts);SB.fmsg='MAJOR FOUL ON '+(to==='b'?'RED':'BLUE')+': '+why+' (+'+pts+' '+(to==='b'?'BLUE':'RED')+')';SB.fmt=3}
 /* warnings and cards (section 11.2): a VERBAL WARNING the first time, a YELLOW CARD when it is repeated, a second YELLOW makes it RED */
 function rbTeam(id){if(id===0)return(ROB0&&ROB0.team)||'b';for(var i=0;i<AIR.length;i++)if(AIR[i].id===id)return AIR[i].team;return'b'}
 function sbWarn(id,why){if(modOn('nopen'))return;var t=rbTeam(id);if(window.bbPenalty)window.bbPenalty({k:'W',team:t,num:(function(i){var N=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'];if(i===0)return N[PMODEL]||'35858';for(var k=0;k<AIR.length;k++)if(AIR[k].id===i)return N[AIR[k].model||0];return''})(id),why:why});SB.log.push({off:t,rid:id,why:why,pts:0,w:1});SB.fmsg='VERBAL WARNING ('+(t==='b'?'BLUE':'RED')+'): '+why;SB.fmt=3}
 function sbCard(id,why){var t=rbTeam(id),c=SB.cards[id]==='Y'?'R':'Y';if(window.bbPenalty)window.bbPenalty({k:c,team:t,num:(function(i){var N=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'];if(i===0)return N[PMODEL]||'35858';for(var k=0;k<AIR.length;k++)if(AIR[k].id===i)return N[AIR[k].model||0];return''})(id),why:why});SB.cards[id]=c;SB.log.push({off:t,rid:id,why:why,pts:0,card:c});SB.fmsg=(c==='R'?'RED CARD':'YELLOW CARD')+' ('+(t==='b'?'BLUE':'RED')+'): '+why;SB.fmt=3.5}
 /* G408 opponent NECTAR, G418 NECTAR out of the bottom of a FLOWER: judged when the intake takes a ball */
 function ruleCount(){return;if(!SB.run||SB.over)return;var n=IN.stored.length+IN.CAP.length,me=CURR,opp=CURT==='b'?'r':'b';if(n<5)return;
  if(n>=6&&!IN.y407){IN.op5=1;IN.y407=1;sbFoul(opp,20,'G407 CONTROLLING '+n+' BALLS',me);sbCard(me,'G407 OVER-POSSESSION');return}
  if(!IN.op5){IN.op5=1;IN.opN=(IN.opN||0)+1;if(IN.opN===1)sbWarn(me,'G407 CONTROLLING MORE THAN 4 BALLS');else if(!IN.y407){IN.y407=1;sbFoul(opp,20,'G407 OVER-POSSESSION AGAIN',me);sbCard(me,'G407 OVER-POSSESSION')}}}
 function g408hit(why){var me=CURR;IN.g408=(IN.g408||0)+1;if(IN.g408===1){IN.g408t=SB.t;sbWarn(me,'G408 '+why)}else if(!IN.y408){IN.y408=1;sbCard(me,'G408 REPEATED: '+why)}}
 /* shooting at the hive while over-possessed or holding the other alliance's nectar is penalised at once */
 function ruleShot(b){if(!SB.run||SB.over)return;var held=IN.stored.length+IN.CAP.length+1;if(held>4&&mdl()!==5&&foulOK(CURR,'G407'))sbFoul(CURT==='b'?'r':'b',20,'G407 SHOT WHILE CONTROLLING '+held+' BALLS',CURR);
  if(b&&b.c!=='y'&&b.c!==CURT&&!IN.g408f){IN.g408f=1;g408hit('SHOT OPPONENT NECTAR')}}
 function ruleTake(b){if(b.c==='y'||!SB.run||SB.over)return;var me=CURR,opp=CURT==='b'?'r':'b';/* opponent nectar: penalised only once held 3 s, or shot (see g408hit) */
  if(RMS.stk.some(function(f){return Math.abs(b.x-f[0])<.07&&Math.abs(b.z-f[1])<.07})){if(foulOK(me,'G418'))sbFoul(opp,20,'G418 NECTAR TAKEN OUT OF A FLOWER',me)}}
 /* scoreboard LEAVE / PARK marks: one column per robot of the alliance, top row LEAVE (live during AUTO, then what was scored), bottom row PARK (live, then what was scored at the end). The robot icon lights for the SWARM RP (LEAVE + PARK 16 or more), the P tile while any robot of the alliance is parked */
 function sbMarks(){var L=sbRobots(),auto=SB.t<30||(!SB.run&&!NET.view),K={b:[],r:[]};L.forEach(function(R){var lv=auto?(SB.run&&!onWall(R.K)):!!SB.lvOK[R.id],pk=SB.over?!!SB.pkOK[R.id]:parked(R.K,R.t);K[R.t].push([lv,pk])});
  [['b','sbMkB',1282,'sbSwB','sbPkB','#0a68b0'],['r','sbMkR',83,'sbSwR','sbPkR','#d3161f']].forEach(function(A){var g=document.getElementById(A[1]);if(!g)return;var M=K[A[0]],n=M.length,sk=n>1?.72:1,h='';
   M.forEach(function(m,i){var cx=A[2]+(n>1?(i-(n-1)/2)*30:0);[[m[0],108],[m[1],141]].forEach(function(c){h+='<g transform="translate('+cx+' '+c[1]+') scale('+sk+')" stroke="'+(c[0]?'#0b8f3a':'#000')+'" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none">'+(c[0]?'<polyline points="-10,0 -3,8 11,-9"/>':'<line x1="-9" y1="-9" x2="9" y2="9"/><line x1="9" y1="-9" x2="-9" y2="9"/>')+'</g>'})});
   if(g._h!==h){g.innerHTML=h;g._h=h}var br=SB.br[A[0]],sw=document.getElementById(A[3]);if(sw)sw.setAttribute('opacity',br.leave+br.park>=16?'1':'0');var pk=document.getElementById(A[4]);if(pk)pk.setAttribute('fill',M.some(function(m){return m[1]})?'#ffd400':'#fff')})}
 /* PIN indicator on the field, like a referee's count: a dashed line from the robot doing the pinning to the pinned one, and over the pinned robot a round counter that fills over 3 seconds and counts 3, 2, 1. Blue while counting, red once it has become a foul (with how many) */
 function drawPins(w){if(!SB.run||SB.over)return;var by={};sbRobots().forEach(function(R){by[R.id]=R});for(var k in SB.pins){var P=SB.pins[k];if(!P.on||P.vi==null)continue;var V=by[P.vi],A=by[P.ag];if(!V)continue;var q=[0,0,0];pj(V.K.x,.75,V.K.z,q);if(q[0]<=NEAR)continue;
  var ph=(P.t%3)/3,left=Math.max(1,Math.ceil(3-(P.t%3))),rad=Math.max(15,w*.022),col=P.f?'#ff3b3b':'#4da3ff';tc.save();
  if(A){var qa=[0,0,0],qv=[0,0,0];pj(A.K.x,.06,A.K.z,qa);pj(V.K.x,.06,V.K.z,qv);if(qa[0]>NEAR&&qv[0]>NEAR){tc.strokeStyle=col;tc.globalAlpha=.85;tc.lineWidth=Math.max(3,w*.004);tc.setLineDash([9,7]);tc.beginPath();tc.moveTo(qa[1],qa[2]);tc.lineTo(qv[1],qv[2]);tc.stroke();tc.setLineDash([]);tc.globalAlpha=1}}
  tc.fillStyle='rgba(9,22,44,.85)';tc.beginPath();tc.arc(q[1],q[2],rad,0,6.2832);tc.fill();tc.lineWidth=Math.max(3,rad*.2);tc.strokeStyle='rgba(255,255,255,.16)';tc.beginPath();tc.arc(q[1],q[2],rad*.8,0,6.2832);tc.stroke();
  tc.strokeStyle=col;tc.lineCap='round';tc.beginPath();tc.arc(q[1],q[2],rad*.8,-Math.PI/2,-Math.PI/2+6.2832*Math.max(.02,ph));tc.stroke();
  tc.fillStyle='#fff';tc.textAlign='center';tc.textBaseline='middle';tc.font='800 '+Math.round(rad*.95)+'px Roboto,Arial,sans-serif';tc.fillText(left,q[1],q[2]+1);
  var lab=P.f?'PIN \u00d7'+P.f:'PIN';tc.font='800 '+Math.round(Math.max(10,rad*.5))+'px Roboto,Arial,sans-serif';var lw=tc.measureText(lab).width+12,ly=q[2]-rad-rad*.55;tc.fillStyle='rgba(9,22,44,.85)';tc.fillRect(q[1]-lw/2,ly-rad*.33,lw,rad*.66);tc.fillStyle=col;tc.fillText(lab,q[1],ly+1);tc.restore()}}
 /* ONLINE: one player's browser (the lobby owner, always Blue 1) runs the match; the others only send their controls and draw what it sends back.
    Host side: robots in other players' slots are driven from their network input instead of the AI; Viewer side: every robot and ball is placed from the host's snapshots, smoothed between them. */
 var NET={sn:0,lastB:null,tb:{},host:false,view:false,slot:'b1',myTeam:'b',order:[],remote:{},inp:{},pup:{},snap:null,act:null,hostName:'HOST'},NBID=1;
 var SLOTORD={'2v0':['b1','b2'],'1v1':['b1','r1'],'1v2':['b1','r1','r2'],'2v1':['b1','b2','r1'],'2v2':['b1','b2','r1','r2']};
 function netMark(){if(!NET.host)return;AIR.forEach(function(r,i){r.slot=NET.order[i];r.remote=NET.remote[r.slot]?1:0;r.rname=NET.remote[r.slot]||''})}
 function netKeys(r){var I=NET.inp[r.slot]||{},K=r.KEYS;K.aw=I.aw||0;K.ad=I.ad||0;K.aj=I.aj||0;K.kd=1;K.kt=1;K.shift=I.shift||0;K.f=I.f||0;K.q=I.q||0}
 function netFind(slot){for(var i=0;i<AIR.length;i++)if(AIR[i].slot===slot)return AIR[i];return null}
 function netInput(slot,k,cam,fc){var r=netFind(slot);if(!r||!k)return;var f=(+k.w||0)-(+k.s||0),sd=(+k.d||0)-(+k.a||0);if(cam===2&&fc){var c=Math.cos(r.KS.psi),s=Math.sin(r.KS.psi),fdx=-sd,fdz=f;f=fdx*c-fdz*s;sd=fdx*s+fdz*c}NET.inp[slot]={aw:Math.max(-1,Math.min(1,f)),ad:Math.max(-1,Math.min(1,sd)),aj:Math.max(-1,Math.min(1,(+k.j||0)-(+k.l||0))),shift:k.shift?1:0,f:k.f?1:0,q:k.q?1:0}}
 function netAct(slot,a){var r=netFind(slot);if(!r||!r.remote)return;if(a==='t'&&r.model!==1)r.RMS.goal=r.RMS.goal>50?0:104.6;else if(a==='i'){if(r.model===2){if(r.IN.fm)r.IN.dep=1}else r.LFT.goal=r.LFT.goal?0:1}else if(a===';'&&r.model===2){r.IN.fm=!r.IN.fm;if(!r.IN.fm)r.IN.stored.forEach(function(b){b.top=false})}}
 function netLab(r){if(r===ROB0)return NET.hostName;if(r.remote)return (r.rname||'PLAYER').toUpperCase();return r.blkT>0?'BLOCKED A SHOT!':(r.ai.state==='recover'?'STUCK!':r.ai.state.toUpperCase())}
 function netSnap(){var R=[];function rb(r,slot){var K=r.KS,I=r.IN,st='';I.stored.forEach(function(b){var ch=b.c;st+=b.top?ch.toUpperCase():ch});R.push([slot,+K.x.toFixed(3),+K.z.toFixed(3),+K.psi.toFixed(3),+(r.TS.th||0).toFixed(3),+(r.LFT.L||0).toFixed(3),+(r.RMS.a||0).toFixed(1),I.fm?1:0,r.TS.catT==null?-1:+r.TS.catT.toFixed(3),(K.wa||[0,0,0,0]).map(function(v){return +v.toFixed(2)}),st,r===ROB0?PMODEL:(r.model||0),r.team||'b',r.blkT>0?1:0,r.TS.t2?+(r.TS.t2.rel||0).toFixed(3):0,+(r.IN.sp||0).toFixed(2)/* 22242's second (pollen) turret and how fast the intake runs, so other players see it turn and the star wheels spin */,(K.ang||[0,0,0,0]).map(function(v){return Math.round(v)}),netLab(r)])}
  rb(ROB0||{KS:KS,IN:IN,TS:TS,LFT:LFT,RMS:RMS},'b1');AIR.forEach(function(r){rb(r,r.slot||'?')});
  var full=(NET.sn++%20)===0,Bs=[],now={},LB=NET.lastB||(NET.lastB={});BALLS.forEach(function(b){if(!b.nid)b.nid=NBID++;var q=[b.nid,Math.round(b.x*1000),Math.round(b.y*1000),Math.round(b.z*1000),b.c==='y'?0:b.c==='r'?1:2,b.hb==null?-1:b.hb,b.ha||0],o=LB[b.nid];now[b.nid]=1;if(full||!o||Math.abs(o[1]-q[1])>2||Math.abs(o[2]-q[2])>2||Math.abs(o[3]-q[3])>2||o[4]!==q[4]||o[5]!==q[5]){Bs.push(q);LB[b.nid]=q}});var gone=[];for(var id in LB)if(!now[id]){gone.push(+id);delete LB[id]}
  var o={R:R,B:Bs,g:gone,f:full?1:0,hv:[+HV.a.toFixed(4),HV.top||0,HV.tips,HV.load],hr:[+HVR.a.toFixed(4),HVR.top||0,HVR.tips,HVR.load],sb:{t:+SB.t.toFixed(2),cd:SB.cdn!=null?+SB.cdn.toFixed(2):null,go:SB.go>0?1:0,over:SB.over,trans:SB.trans,blue:SB.blue,red:SB.red}};if(full||SB.over){o.sb.br=SB.br;o.sb.lv=SB.lvOK;o.sb.pk=SB.pkOK;o.nums=['sbteam','sbteam2','sbteamR1','sbteamR2'].map(function(i){var e=document.getElementById(i);return e?e.textContent:''})}return o}
 function netRecv(x){var S=NET.snap||(NET.snap={});S.R=x.R;S.hv=x.hv;S.hr=x.hr;var s=S.sb||(S.sb={});for(var k in x.sb)s[k]=x.sb[k];if(x.nums)S.nums=x.nums;var T=NET.tb||(NET.tb={});if(x.f){var keep={};x.B.forEach(function(q){keep[q[0]]=1});for(var id in T)if(!keep[id])delete T[id]}x.B.forEach(function(q){T[q[0]]=[q[1]/1000,q[2]/1000,q[3]/1000,q[4],q[5],q[6]]});(x.g||[]).forEach(function(id){delete T[id]})}
 function netBall(){return{x:0,y:0,z:0,vx:0,vy:0,vz:0,r:.0355,c:'y',sl:true,rest:0,m:randRot(),wx:0,wy:0,wz:0}}
 var NBM={};
 function netApply(dt){if(NET.spec&&CAMI!==2){if(INTRO.on)INTRO.on=false;setCam(2)}/* spectators have no robot of their own (it waits off the field), so the robot cameras would only show the empty dark: always the free or overhead camera */if(NET.spec&&NET.free.on){if(NET.follow)followStep(dt);else freeStep(dt)}var S=NET.snap;if(!S)return;var k=1-Math.exp(-Math.max(dt,.001)*14);if(RPLSNAP){k=1;RPLSNAP--}
  S.R.forEach(function(q){var r=q[0]===NET.slot?ROB0:NET.pup[q[0]];if(!r)return;var K=r.KS;if(Math.hypot(K.x-q[1],K.z-q[2])>.6){K.x=q[1];K.z=q[2];K.psi=q[3]}else{K.x+=(q[1]-K.x)*k;K.z+=(q[2]-K.z)*k;K.psi+=wa(q[3]-K.psi)*k}
   r.TS.th+=wa(q[4]-(r.TS.th||0))*k;r.LFT.L=q[5];r.LFT.goal=q[5]>.5?1:0;r.RMS.a=q[6];r.RMS.goal=q[6];r.IN.fm=!!q[7];r.TS.catT=q[8]<0?null:q[8];K.wa=q[9];K.ang=q[16];r.blkT=q[13]?1:0;r.netLab=q[17];if(q[14]){r.TS.t2=r.TS.t2||{};r.TS.t2.rel=q[14]}else if(r.TS.t2)r.TS.t2.rel=0;r.IN.sp=q[15]||0;
   var st=q[10],I=r.IN;while(I.stored.length>st.length)I.stored.pop();for(var i=0;i<st.length;i++){var b=I.stored[i]||(I.stored[i]=netBall()),ch=st[i],lc=ch.toLowerCase();b.c=lc;b.r=lc==='y'?.0355:.046;b.top=ch!==lc;b.in=true}I.CAP.length=0;if(I.depQ)I.depQ.length=0});
  var seen={},nb=[],TB=NET.tb||{};Object.keys(TB).forEach(function(id){var t=TB[id],q=[id,t[0],t[1],t[2],t[3],t[4],t[5]];var b=NBM[q[0]];var col=q[4]===0?'y':q[4]===1?'r':'b';if(!b){b=NBM[q[0]]=netBall();b.x=q[1];b.y=q[2];b.z=q[3]}else if(Math.hypot(b.x-q[1],b.y-q[2],b.z-q[3])>.5){b.x=q[1];b.y=q[2];b.z=q[3]}else{b.x+=(q[1]-b.x)*k;b.y+=(q[2]-b.y)*k;b.z+=(q[3]-b.z)*k}b.c=col;b.r=col==='y'?.0355:.046;b.hb=q[5]<0?null:q[5];b.ha=q[6];b.in=false;b.cap=null;seen[q[0]]=1;nb.push(b)});
  for(var id in NBM)if(!seen[id])delete NBM[id];BALLS.length=0;nb.forEach(function(b){BALLS.push(b)});
  HV.a+=(S.hv[0]-HV.a)*k;HV.top=S.hv[1];HV.tips=S.hv[2];HV.load=S.hv[3];HVR.a+=(S.hr[0]-HVR.a)*k;HVR.top=S.hr[1];HVR.tips=S.hr[2];HVR.load=S.hr[3];
  var s=S.sb;SB.t=s.t;SB.run=false;SB.cdn=s.cd==null?null:s.cd;if(s.go)SB.go=Math.max(SB.go||0,.3);SB.over=!!s.over;SB.trans=!!s.trans;SB.blue=s.blue;SB.red=s.red;if(s.br)SB.br=s.br;SB.lvOK=s.lv||{};SB.pkOK=s.pk||{};SB.seen=HV.tips;SB.seenR=HVR.tips;if(SB.el)SB.el.classList.toggle('over',SB.over);
  if(S.nums)['sbteam','sbteam2','sbteamR1','sbteamR2'].forEach(function(id,i){var e=document.getElementById(id);if(e&&e.textContent!==S.nums[i])e.textContent=S.nums[i]})}
 /* MATCH REPLAYS: every match you play is recorded as the same snapshots multiplayer sends (10 a second, all balls
    every 2 s and only the ones that moved in between). js/replays.js saves them; playing one back uses the spectator view. */
 var RPL=null,PB=null,RPLSNAP=0;
 function rplSnap(){var s0=NET.sn,l0=NET.lastB;NET.sn=RPL.sn;NET.lastB=RPL.lastB;var o;try{o=netSnap()}finally{RPL.sn=NET.sn;RPL.lastB=NET.lastB;NET.sn=s0;NET.lastB=l0}
  o.R.forEach(function(q,i){if(q[0]==='?')q[0]='a'+i;if(q[0]==='b1'&&!NET.host)q[17]=(window.bbPlayerName&&bbPlayerName())||'PLAYER'});if(!o.nums)o.nums=['sbteam','sbteam2','sbteamR1','sbteamR2'].map(function(i){var e=document.getElementById(i);return e?e.textContent:''});return o}
 function rplStep(dt){if(NET.view||!CFG.camBtn)return;
  if(SB.run&&(!RPL||SB.t<RPL.last-1)){RPL={sn:0,lastB:{},fr:[],next:0,last:0,post:0,host:NET.host};}/* a new match, or the match was restarted */
  if(!RPL)return;if(!SB.run&&!SB.over){RPL=null;return}
  if(SB.over){RPL.post+=dt;if(RPL.post>=RPL.next-153){RPL.fr.push({t:+(153+RPL.post).toFixed(2),s:rplSnap()});RPL.next=Math.max(RPL.next+.1,153+RPL.post+.05)}if(RPL.post>2.2){var F=RPL.fr,h=RPL.host;RPL=null;if(F.length>20)try{dispatchEvent(new CustomEvent('bb-replay',{detail:{frames:F,host:h,blue:SB.blue,red:SB.red}}))}catch(e){}}return}
  RPL.last=SB.t;if(SB.t>=RPL.next){RPL.fr.push({t:+SB.t.toFixed(2),s:rplSnap()});RPL.next=Math.max(RPL.next+.1,SB.t+.05)}}
 function rplStart(rep){var F=rep.frames,k0=F[0].s,R=k0.R;NET.tb={};NET.view=true;NET.host=false;NET.spec=true;NET.slot='spec';NET.myTeam='b';NET.pup={};NET.snap=null;NBM={};
  AI_MODES.__net=R.map(function(q){return[q[12],q[1],q[2],q[3]]});AIMODE='__net';AIMDL={__net:R.map(function(q){return q[11]||0})};AIEN=true;AIR.length=0;aiInit();
  AIR.forEach(function(r,i){r.slot=R[i][0];r.team=R[i][12];NET.pup[r.slot]=r});KS.x=60;KS.z=60;KS.vx=KS.vz=KS.om=0;IN.stored.length=0;IN.CAP.length=0;
  setCam(2);NET.free.on=true;freeReset();PB={F:F,i:0,t:F[0].t,t0:F[0].t,t1:F[F.length-1].t,play:true,speed:1};rplSeek(PB.t0)}
 function rplSeek(t){if(!PB)return;var F=PB.F,j=0;t=Math.max(PB.t0,Math.min(PB.t1,t));while(j+1<F.length&&F[j+1].t<=t)j++;var k=j;while(k>0&&!F[k].s.f)k--;
  NET.tb={};NET.snap=null;NBM={};for(var m=k;m<=j;m++)netRecv(F[m].s);PB.i=j+1;PB.t=t;RPLSNAP=2}
 function rplPlay(dt){if(!PB)return;if(PB.play){PB.t=Math.min(PB.t1,PB.t+dt*PB.speed);if(PB.t>=PB.t1)PB.play=false}while(PB.i<PB.F.length&&PB.F[PB.i].t<=PB.t){netRecv(PB.F[PB.i].s);PB.i++}}
 function rplStop(){PB=null;NET.view=false;NET.spec=false;NET.free.on=false;NET.follow=null;NET.snap=null;AIR.length=0;AIMODE='2v2';setCam(0)}
 function netView(cfg){NET.follow=null;NET.tb={};NET.view=true;NET.host=false;NET.spec=!cfg.slot;NET.slot=cfg.slot||'spec';NET.myTeam=NET.spec?'b':NET.slot.charAt(0);NET.pup={};NET.snap=null;NBM={};PMODEL=cfg.models[cfg.slot]||0;
  var ord=SLOTORD[cfg.mode].filter(function(s){return s!==cfg.slot}),P0={b1:[.6,-1.587,-Math.PI/2],b2:[1.587,-.2,Math.PI],r1:[-.6,1.587,Math.PI/2],r2:[-1.587,.2,0]};
  AI_MODES.__net=ord.map(function(s){var p=P0[s];return[s.charAt(0),p[0],p[1],p[2]]});AIMODE='__net';AIMDL={__net:ord.map(function(s){return cfg.models[s]||0})};AIEN=true;AIR.length=0;aiInit();if(ROB0)ROB0.model=PMODEL;
  AIR.forEach(function(r,i){r.slot=ord[i];r.team=ord[i].charAt(0);NET.pup[ord[i]]=r});var me=P0[cfg.slot]||[60,60,0];KS.x=me[0];KS.z=me[1];KS.psi=me[2];if(NET.spec){setCam(2);NET.free.on=true;freeReset()}KS.vx=KS.vz=KS.om=0;IN.stored.length=0;IN.CAP.length=0}
 /* SPECTATOR FREE CAMERA: fly anywhere over the field. W/S forward and back, A/D sideways, E up, Q down (Shift = faster), arrow keys or drag the picture to look around, C swaps between free camera and the overhead view, R puts the camera back */
 var SPK={},FREE_DRAG=null;NET.free={on:false,x:0,y:2.4,z:-3.4,yaw:0,pitch:-.55};
 /* FOLLOW A ROBOT (spectators and replays): 1-4 pick a robot in scoreboard order (blue then red), 0 or any move key goes back to the free camera.
    The camera rides behind the robot and a little above it, easing after it so it doesn't jerk when the robot turns */
 NET.follow=null;function followList(){return['b1','b2','r1','r2'].filter(function(s){return NET.pup&&NET.pup[s]})}
 function followStep(dt){var r=NET.pup&&NET.pup[NET.follow];if(!r){NET.follow=null;freeStep(dt);return}var K=r.KS,F=NET.free,fx=Math.cos(K.psi),fz=-Math.sin(K.psi),k=1-Math.exp(-Math.max(dt,.001)*5);
  var ex=K.x-fx*1.35,ey=1.15,ez=K.z-fz*1.35;if(F._fk==null){F.x=ex;F.y=ey;F.z=ez;F._fk=1}else{F.x+=(ex-F.x)*k;F.y+=(ey-F.y)*k;F.z+=(ez-F.z)*k}
  var tx=K.x+fx*.45,tz=K.z+fz*.45,dx=tx-F.x,dy=.15-F.y,dz=tz-F.z;F.yaw=Math.atan2(dx,dz);F.pitch=Math.atan2(dy,Math.hypot(dx,dz));if(CAMI!==2)setCam(2);var hold=SPK;SPK={};try{freeStep(0)}finally{SPK=hold}}
 function followSet(sl){NET.follow=sl||null;NET.free._fk=null;NET.free.on=true;setCam(2);try{window.dispatchEvent(new CustomEvent('bbfollow',{detail:NET.follow}))}catch(x){}}
 function freeReset(){var F=NET.free;F.x=0;F.y=2.4;F.z=-3.4;F.yaw=0;F.pitch=-.55}
 function freeStep(dt){if(REC.on){recFree();return}var F=NET.free,sp=(kbHeld('fc.fast',SPK)?6:2.2)*dt,tr=1.8*dt,hx=Math.sin(F.yaw),hz=Math.cos(F.yaw);
  var fw=kbHeld('fc.fwd',SPK)-kbHeld('fc.back',SPK),sd=kbHeld('fc.right',SPK)-kbHeld('fc.left',SPK),up=kbHeld('fc.up',SPK)-kbHeld('fc.down',SPK);
  F.x+=(hx*fw-hz*sd)*sp;F.z+=(hz*fw+hx*sd)*sp;F.y+=up*sp;F.yaw+=(kbHeld('fc.lookl',SPK)-kbHeld('fc.lookr',SPK))*tr;F.pitch+=(kbHeld('fc.looku',SPK)-kbHeld('fc.lookd',SPK))*tr;
  F.x=Math.max(-4.5,Math.min(4.5,F.x));F.z=Math.max(-4.5,Math.min(4.5,F.z));F.y=Math.max(.15,Math.min(8,F.y));F.pitch=Math.max(-1.5,Math.min(.9,F.pitch));
  var cp=Math.cos(F.pitch),f=[hx*cp,Math.sin(F.pitch),hz*cp],rr=[-f[2],0,f[0]],rn=Math.hypot(rr[0],rr[2])||1;rr=[rr[0]/rn,0,rr[2]/rn];var u=[rr[1]*f[2]-rr[2]*f[1],rr[2]*f[0]-rr[0]*f[2],rr[0]*f[1]-rr[1]*f[0]];
  if(CAMI===2){CH.cp=[F.x,F.y,F.z];CH.f=f;CH.r=rr;CH.u=u}}
 addEventListener('keydown',function(e){if(!NET.spec||window.BBMENU_OPEN)return;if(/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||''))return;
  if(!e.repeat&&/^(Digit|Numpad)[0-4]$/.test(e.code)){var dn=+e.code.slice(-1),L=followList();followSet(dn?L[dn-1]:null);e.preventDefault();return}/* 1-4 follow a robot, 0 free camera */
  if(kbIs('fc.toggle',e.code)&&!e.repeat){if(NET.follow)followSet(null);NET.free.on=!NET.free.on;setCam(2);e.preventDefault();return}if(kbIs('fc.reset',e.code)&&!e.repeat){if(NET.follow)followSet(null);freeReset();NET.free.on=true;setCam(2);e.preventDefault();return}
  if(NET.follow&&window.bbAct&&bbAct('fc',e.code)&&!kbIs('fc.fast',e.code)&&!kbIs('fc.slow',e.code))followSet(null);/* flying the camera stops following, from where the camera is */
  if(window.bbAct&&bbAct('fc',e.code)){SPK[e.code]=1;e.preventDefault()}},true);
 addEventListener('keyup',function(e){SPK[e.code]=0},true);addEventListener('blur',function(){SPK={}});
 (function(){var st=document.getElementById('simstage2');if(!st)return;st.addEventListener('pointerdown',function(e){if(!NET.spec||!NET.free.on||e.target.closest('button'))return;FREE_DRAG={x:e.clientX,y:e.clientY,yaw:NET.free.yaw,pitch:NET.free.pitch}});
  addEventListener('pointermove',function(e){if(!FREE_DRAG)return;NET.free.yaw=FREE_DRAG.yaw-(e.clientX-FREE_DRAG.x)*.006;NET.free.pitch=Math.max(-1.5,Math.min(.9,FREE_DRAG.pitch-(e.clientY-FREE_DRAG.y)*.006))});addEventListener('pointerup',function(){FREE_DRAG=null})})();
 /* AUTONOMOUS: the plan made in the planner (points to drive to, each with an action) drives your robot during the 30 s AUTO period, then hands control back. Your keys do nothing during AUTO while a plan is on, like a real match. */
 var AUTO={plan:null,i:0,ph:'go',t:0,done:false,on:false,lab:''};
 var ALAB={none:'driving',intake:'intake',shoot:'shoot',ramp_down:'ramp / bar down',ramp_up:'ramp / bar up',lift_up:'lift up',lift_down:'lift down',flower:'flower mode',drop:'drop into flower',wait:'wait'};
 /* STRATEGY BOARD: your AI partner (the first AI on your alliance) can follow an auto you drew (window.BB_PPLAN.auto) and, in TeleOp,
    play a role you chose (BB_PPLAN.role: 'free' its own choice, 'score' never defends, 'defend' blocks whenever an opponent is about to shoot). Optional: off when no plan. */
 function partnerOf(){var P=window.BB_PPLAN;if(!P||NET.view)return null;var tm=(ROB0&&ROB0.team)||'b';for(var k=0;k<AIR.length;k++)if(AIR[k].team===tm&&!AIR[k].remote)return AIR[k];return null}
 function partnerAuto(r,dt){var P=window.BB_PPLAN,pl=P&&P.auto;if(!pl||!pl.enabled||!pl.pts||!pl.pts.length)return false;if(!r.AU||r.AU.n!==BRKN||r.AU.plan!==pl)r.AU={n:BRKN,plan:pl,i:0,j:0,ph:'go',t:0,done:false,on:false,lab:''};
  var keep=AUTO;AUTO=r.AU;try{autoStep(dt,true)}finally{AUTO=keep}return r.AU.on}
 function partnerRole(r){var P=window.BB_PPLAN;return P&&r===partnerOf()?(P.role||'free'):'free'}
 function autoReset(){AUTO.i=0;AUTO.j=0;AUTO.ph='go';AUTO.t=0;AUTO.done=false;AUTO.on=false;AUTO.lab=''}
 function autoOff(K){if(K.aw!=null){delete K.aw;delete K.ad;delete K.aj;delete K.kd;delete K.kt;K.f=0;K.shift=0}AUTO.on=false}
 function autoStep(dt,force){var K=KEYS,pl=AUTO.plan,ok=pl&&pl.enabled&&pl.pts&&pl.pts.length&&!NET.view&&(CURR===0||force);
  /* no driver control during AUTO: if the plan finishes early the robot waits, still, for TeleOp */if(ok&&AUTO.done&&SB.run&&!SB.over&&SB.t<30){K.aw=0;K.ad=0;K.aj=0;K.kd=1;K.kt=1;K.f=0;K.shift=0;AUTO.on=true;AUTO.lab='plan done, waiting for TeleOp';return}
  if(!ok||AUTO.done||SB.over||(SB.run&&SB.t>=30)){if(ok&&SB.run&&SB.t>=30)AUTO.done=true;autoOff(K);return}
  if(!SB.run){autoOff(K);return}/* the countdown starts the match (sbStep) */
  AUTO.on=true;var p=pl.pts[AUTO.i];if(!p){AUTO.done=true;autoOff(K);return}
  /* each point can have several actions, done in order */var A=p.acts&&p.acts.length?p.acts:[{a:p.a||'none',t:p.t}],AJ=AUTO.j||0,q=A[AJ]||{a:'none'},ins=A.some(function(o){return o.a==='intake'});
  var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),dx=p.x-KS.x,dz=p.z-KS.z,d=Math.hypot(dx,dz),inv=(CAMI===1&&!force)?-1:1,aw=0,ad=0,ht=KS.psi;K.kd=1;K.kt=1;K.f=0;K.shift=0;AUTO.t+=dt;
  if(AUTO.ph==='go'){AUTO.lab=ins?'intaking on the way':(A[0].a==='none'?'driving to point '+(AUTO.i+1):'going to '+(ALAB[A[0].a]||''));var thru=A.every(function(o){return o.a==='none'})&&!!pl.pts[AUTO.i+1],s=thru?1:Math.min(1,d/.35)+.12;if(d>1e-4){var rx=dx*cs-dz*sn,rz=dx*sn+dz*cs;var vk=p.spd>0?Math.min(1,p.spd):1;/* the speed you set for this leg */aw=rx/d*Math.min(1,s)*vk;ad=rz/d*Math.min(1,s)*vk}if(p.h!=null)ht=p.h;else if(d>.25)ht=Math.atan2(-dz,dx);if(ins)K.shift=1;
   if(d<(thru?.2:.06)||AUTO.t>3){if(thru){AUTO.i++;AUTO.j=0;AUTO.t=0}else{AUTO.ph='act';AUTO.t=0}}}
  else{var nx=false,T=q.t!=null&&q.t!==''?+q.t:null;AUTO.lab=(A.length>1?(AJ+1)+'/'+A.length+' ':'')+(ALAB[q.a]||'');if(p.h!=null)ht=p.h;
   switch(q.a){case 'shoot':K.f=1;if(mdl()===2)ht=Math.atan2(-(TOPEN[2]-KS.z),TOPEN[0]-KS.x);if(T!=null?AUTO.t>=T:(((!IN.stored.length&&!IN.CAP.length)&&AUTO.t>.4)||AUTO.t>4))nx=true;break;
    case 'intake':K.shift=1;if(AUTO.t>(T!=null?T:.5))nx=true;break;
    case 'ramp_down':RMS.goal=0;if(AUTO.t>(T!=null?T:.6))nx=true;break;case 'ramp_up':RMS.goal=104.6;if(AUTO.t>(T!=null?T:.4))nx=true;break;
    case 'lift_up':LFT.goal=1;if(AUTO.t>(T!=null?T:.4))nx=true;break;case 'lift_down':LFT.goal=0;if(AUTO.t>(T!=null?T:.4))nx=true;break;
    case 'flower':if(mdl()===2&&AUTO.t<dt*1.5)IN.fm=!IN.fm;if(AUTO.t>(T!=null?T:.2))nx=true;break;
    case 'drop':if(mdl()===2&&AUTO.t<dt*1.5){IN.fm=true;IN.dep=1}if(AUTO.t>(T!=null?T:3))nx=true;break;
    case 'wait':if(AUTO.t>=(T!=null?T:1))nx=true;break;default:if(AUTO.t>=(T||0))nx=true}
   if(nx){AUTO.t=0;AUTO.j=AJ+1;if(AUTO.j>=A.length){AUTO.j=0;AUTO.i++;AUTO.ph='go'}}}
  K.aw=aw*inv;K.ad=ad*inv;K.aj=Math.max(-1,Math.min(1,wa(ht-KS.psi)*2.5))}
 /* AI SKILL LEVELS: 1 drives badly, misses a lot, wanders and gets fouls; 100 drives well, scores reliably, blocks, and knows how to stay out of fouls.
    1000 is a legend: as fast as the robot can go, perfect driving and shooting, and it blocks every shot it can for as long as the match lasts. */
 var AILV=null,AINM=null,TLAB=null,NOREST=false,CARRY={};
 /* RECORDING TOOLS (for videos). F8 cycles: free camera -> orbit camera -> off.
    Free camera: W/S A/D move, E/Space up, Q down, Shift faster, Ctrl slower, arrows or drag to look; movement glides smoothly.
    Orbit camera: circles your robot slowly while you keep driving (robot-centric: W is always the robot's forward). Both: H hides the scoreboard, [ and ] slow down / speed up time, Z freezes time, F9 resets. */
 var REC={on:false,mode:0,ts:1,rdt:.016,v:[0,0,0],yv:0,pv:0,oa:0,orad:1.35,oh:.75};
 function recToast(t){var el=document.getElementById('recToast');if(!el){el=document.createElement('div');el.id='recToast';el.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:9000;background:rgba(8,14,30,.88);color:#eaf6ff;font:700 14px Nunito,system-ui,sans-serif;padding:8px 16px;border-radius:10px;pointer-events:none;transition:opacity .4s';document.body.appendChild(el)}el.textContent=t;el.style.opacity='1';clearTimeout(el._t);el._t=setTimeout(function(){el.style.opacity='0'},1800)}
 function recFree(){var F=NET.free,dt=Math.min(.05,REC.rdt||.016),fast=kbHeld('fc.fast',SPK),slow=kbHeld('fc.slow',SPK),spd=fast?4.5:slow?.5:1.6,hx=Math.sin(F.yaw),hz=Math.cos(F.yaw);
  var fw=kbHeld('fc.fwd',SPK)-kbHeld('fc.back',SPK),sd=kbHeld('fc.right',SPK)-kbHeld('fc.left',SPK),up=kbHeld('fc.up',SPK)-kbHeld('fc.down',SPK),tv=[(hx*fw-hz*sd)*spd,up*spd,(hz*fw+hx*sd)*spd],k=1-Math.exp(-dt*3.2);
  for(var i=0;i<3;i++)REC.v[i]+=(tv[i]-REC.v[i])*k;REC.yv+=(((kbHeld('fc.lookl',SPK)-kbHeld('fc.lookr',SPK))*1.2)-REC.yv)*k;REC.pv+=(((kbHeld('fc.looku',SPK)-kbHeld('fc.lookd',SPK))*1.0)-REC.pv)*k;
  F.x+=REC.v[0]*dt;F.y+=REC.v[1]*dt;F.z+=REC.v[2]*dt;F.yaw+=REC.yv*dt;F.pitch+=REC.pv*dt;F.x=Math.max(-11,Math.min(11,F.x));F.z=Math.max(-11,Math.min(11,F.z));F.y=Math.max(.06,Math.min(9,F.y));F.pitch=Math.max(-1.5,Math.min(1.2,F.pitch));
  var cp=Math.cos(F.pitch),f=[hx*cp,Math.sin(F.pitch),hz*cp],rr=[-f[2],0,f[0]],rn=Math.hypot(rr[0],rr[2])||1;rr=[rr[0]/rn,0,rr[2]/rn];CH.cp=[F.x,F.y,F.z];CH.f=f;CH.r=rr;CH.u=[rr[1]*f[2]-rr[2]*f[1],rr[2]*f[0]-rr[0]*f[2],rr[0]*f[1]-rr[1]*f[0]]}
 /* MATCH FLY-BY: before the countdown the camera sweeps high around the field, then swoops down behind your robot and hands over to your camera.
    About 5 s; any key or click skips it. Settings > Visuals > Match: "Fly-by before the match" (on by default). The countdown waits for it. */
 var PHOTO=false;var INTRO={on:false,t:0,n:-1,dur:5,back:0,end:null};
 function introStart(){if(window.BB_NOINTRO||NET.view||NET.host||NET.spec||REC.on)return;var K=ROB0?ROB0.KS:KS;INTRO.back=CAMI===2&&DRV?3:CAMI;
  /* where your own camera will be (in the world), so the swoop ends right there */var c=CHS[INTRO.back===3?2:INTRO.back]||CHS[0],cs=Math.cos(K.psi),sn=Math.sin(K.psi),eye,fw;
  if(INTRO.back===0||INTRO.back===1){var cp=c.cp,f=c.f;eye=[K.x+(cp[0]-CX0)*cs+cp[2]*sn,cp[1],K.z-(cp[0]-CX0)*sn+cp[2]*cs];fw=[f[0]*cs+f[2]*sn,f[1],-f[0]*sn+f[2]*cs]}
  else{eye=[K.x-cs*1.1,.75,K.z+sn*1.1];fw=[cs*.85,-.45,-sn*.85]}
  var fl=Math.hypot(fw[0],fw[1],fw[2])||1;INTRO.end={eye:eye,f:[fw[0]/fl,fw[1]/fl,fw[2]/fl]};INTRO.a0=Math.atan2(eye[2],eye[0])+2.4;INTRO.t=0;INTRO.lt=0;INTRO.on=true;setCam(2)}
 function introStop(){if(!INTRO.on)return;INTRO.on=false;var b=NET.spec?2:INTRO.back;if(b===3){setCam(2);KZS[2]=KZ;DRV=true;KZ=KZD;DRVT=null}else setCam(b)}
 function introCam(){var now=performance.now(),dt=INTRO.lt?Math.min(.25,(now-INTRO.lt)/1000):0;INTRO.lt=now;INTRO.t+=dt;/* real time, so it lasts 5 s even on a slow computer */if(INTRO.t>=INTRO.dur){introStop();return}var T=INTRO.t,E=INTRO.end,eye,f;
  var ease=function(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  /* 1: a slow, high orbit around the field, looking at the middle */var u1=ease(T/3),ang=INTRO.a0-2.1*u1,rad=3.6-.9*u1,hy=2.5-.7*u1,o=[Math.cos(ang)*rad,hy,Math.sin(ang)*rad],lt=[0,.35,0];
  if(T<3){eye=o;f=[lt[0]-o[0],lt[1]-o[1],lt[2]-o[2]]}
  else{/* 2: swoop down to your own camera's spot and direction */var u=ease((T-3)/(INTRO.dur-3)),f0=[lt[0]-o[0],lt[1]-o[1],lt[2]-o[2]],l0=Math.hypot(f0[0],f0[1],f0[2]);f0=[f0[0]/l0,f0[1]/l0,f0[2]/l0];
   eye=[o[0]+(E.eye[0]-o[0])*u,o[1]+(E.eye[1]-o[1])*u+Math.sin(Math.PI*u)*.35,o[2]+(E.eye[2]-o[2])*u];f=[f0[0]+(E.f[0]-f0[0])*u,f0[1]+(E.f[1]-f0[1])*u,f0[2]+(E.f[2]-f0[2])*u]}
  var fl=Math.hypot(f[0],f[1],f[2])||1;f=[f[0]/fl,f[1]/fl,f[2]/fl];var r=[-f[2],0,f[0]],rl=Math.hypot(r[0],r[2])||1;r=[r[0]/rl,0,r[2]/rl];
  CH.cp=eye;CH.f=f;CH.r=r;CH.u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]}
 addEventListener('keydown',function(){if(INTRO.on)INTRO.t=INTRO.dur},true);addEventListener('pointerdown',function(){if(INTRO.on)INTRO.t=INTRO.dur},true);
 function recOrbit(){var K=ROB0?ROB0.KS:KS,dt=Math.min(.05,REC.rdt||.016);REC.oa+=dt*.32;if(REC.ot==null)REC.ot=[K.x,K.z];REC.ot[0]+=(K.x-REC.ot[0])*Math.min(1,dt*3);REC.ot[1]+=(K.z-REC.ot[1])*Math.min(1,dt*3);
  var ey=[REC.ot[0]+Math.cos(REC.oa)*REC.orad,REC.oh,REC.ot[1]+Math.sin(REC.oa)*REC.orad],t=[REC.ot[0],.16,REC.ot[1]],f=[t[0]-ey[0],t[1]-ey[1],t[2]-ey[2]],fl=Math.hypot(f[0],f[1],f[2]);f=[f[0]/fl,f[1]/fl,f[2]/fl];var r=[-f[2],0,f[0]],rl=Math.hypot(r[0],r[2])||1;r=[r[0]/rl,0,r[2]/rl];CH.cp=ey;CH.f=f;CH.r=r;CH.u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]}
 function recSet(m){REC.mode=m;REC.on=m>0;if(m===1){var F=NET.free;if(CAMW&&CAMW.x!=null&&CAMI===2){F.x=CAMW.x;F.y=CAMW.y;F.z=CAMW.z}else{var K=ROB0?ROB0.KS:KS;F.x=K.x-1.2;F.y=.9;F.z=K.z-1.2;F.yaw=Math.atan2(K.x-F.x,K.z-F.z);F.pitch=-.45}REC.v=[0,0,0];REC.yv=REC.pv=0;NET.free.on=true;setCam(2);recToast(function(L){return 'Free camera \u00b7 '+L('fc.fwd')+L('fc.left')+L('fc.back')+L('fc.right')+' move \u00b7 '+L('fc.up')+' / '+L('fc.down')+' up/down \u00b7 drag or '+L('fc.lookl')+L('fc.lookr')+L('fc.looku')+L('fc.lookd')+' to look \u00b7 '+L('rec.mode')+' next'}(window.bbLabel||function(a){return a}))}
  else if(m===2){NET.free.on=false;REC.ot=null;setCam(2);recToast('Orbit camera \u00b7 keep driving \u00b7 '+(window.bbLabel?bbLabel('rec.mode'):'F8')+' to turn off')}else{NET.free.on=false;setCam(0);recToast('Recording camera off')}}
 addEventListener('keydown',function(e){if(window.BBMENU_OPEN||NET.spec)return;if(/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||''))return;
  if(kbIs('rec.mode',e.code)){e.preventDefault();if(!e.repeat)recSet((REC.mode+1)%3);return}if(!REC.on)return;
  if(kbIs('rec.hud',e.code)&&!e.repeat){document.body.classList.toggle('rec-nohud');e.preventDefault();e.stopImmediatePropagation();return}
  if(kbIs('rec.slow',e.code)||kbIs('rec.fast',e.code)){var S=[.1,.25,.5,1],i=S.indexOf(REC.ts);if(i<0)i=3;i=Math.max(0,Math.min(3,i+(kbIs('rec.fast',e.code)?1:-1)));REC.ts=S[i];recToast('Time '+(REC.ts===1?'normal':REC.ts+'\u00d7'));e.preventDefault();e.stopImmediatePropagation();return}
  if(kbIs('rec.freeze',e.code)&&!e.repeat){REC.ts=REC.ts===0?1:0;recToast(REC.ts?'Time running':'Time frozen');e.preventDefault();e.stopImmediatePropagation();return}
  if(kbIs('rec.reset',e.code)){e.preventDefault();REC.ts=1;recSet(REC.mode);return}
  if(REC.mode===1&&window.bbAct&&bbAct('fc',e.code)){SPK[e.code]=1;e.preventDefault()}},true);
 addEventListener('keyup',function(e){if(REC.on)SPK[e.code]=0},true);
 (function(){var st=document.getElementById('simstage2');if(!st)return;st.addEventListener('pointerdown',function(e){if(!REC.on||REC.mode!==1||e.target.closest('button'))return;FREE_DRAG={x:e.clientX,y:e.clientY,yaw:NET.free.yaw,pitch:NET.free.pitch}});
  st.addEventListener('wheel',function(e){if(!REC.on)return;e.preventDefault();if(REC.mode===2){REC.orad=Math.max(.5,Math.min(4,REC.orad*(e.deltaY>0?1.08:.93)))}},{passive:false})})();
 /* PASS (hold Space): lob balls over the hive, as fast as that robot shoots, to the same spot on its other side (left of the hive -> right of it, on your own half), for a partner to pick up */
 function passTarget(){var tx=KS.x,tz=-KS.z;if(Math.abs(KS.z)<.6){tz=KS.z<0?1.15:-1.15}tx=Math.max(-1.55,Math.min(1.55,tx));tz=Math.max(-1.55,Math.min(1.55,tz));if(Math.abs(tx)<.95&&Math.abs(tz)<.85)tz=tz<0?-1.1:1.1;return[tx,tz]}
 var PASSTG=null;
 /* the turret has to swing round to face where the pass is going before a ball leaves, and the ball leaves from the shooter (the 118 has no turret, so it can't pass) */
 function passBall(){if(mdl()===2||!SB.run||SB.over||!IN.stored.length||(TS.cool||0)>0||(AUTO.on&&!AUTO.done))return;var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),T2=passTarget(),axw=KS.x+TAX*cs,azw=KS.z-TAX*sn,want=Math.atan2(T2[1]-azw,T2[0]-axw)+KS.psi-YOFF,er=want-TS.th;er=((er+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;if(Math.abs(er)>.1)return;
  var b=IN.stored.pop();b.in=false;b.top=false;b.hb=null;b.sc=false;b.cap=null;b.ha=0;var M=tmuz(TS.th,cs,sn);b.x=M[0];b.y=M[1];b.z=M[2];var tx=T2[0],tz=T2[1];
  var g=9.81,H=1.98,vy=Math.sqrt(2*g*Math.max(.2,H-b.y)),Tt=vy/g+Math.sqrt(2*Math.max(.1,H-b.r)/g);b.vx=(tx-b.x)/Tt;b.vz=(tz-b.z)/Tt;b.vy=vy;b.sl=false;b.nr=.6;b.fst=3.5;b.gk=1;b.tm=CURT;b.sh=null;b.lx=null;b.wx=b.wy=b.wz=0;b.lz0=null;BALLS.push(b);if(typeof feedStart==='function')feedStart(b,cs,sn);TS.cool=modCool(mdl()===2?1.2:(isM2()?.32:mdl()===3?.0175:.08))}
 /* assist: auto flower. 35858 and 36077: drive up to a flower and the ramp drops; drive away and it comes back up. 118: see below */
 var ASFL=false;function assistStep(){if(!window.BB_AS||!BB_AS.afl||NET.view||(AUTO.on&&!AUTO.done)){ASFL=false;return}var m=PMODEL;if(m===1||m===5)return;if(m===2){/* 118: in flower mode with balls up the tower, driving up to a flower lines up and drops them in by itself (no NECTAR before 1:00 left) */var c2=Math.cos(KS.psi),s2=Math.sin(KS.psi),nr=ebNear(c2,s2);if(IN.fm&&topN()>0&&!IN.fal&&!(IN.depQ&&IN.depQ.length)&&nr.q>=0&&nr.d<.12&&ebFlowerN(nr.q)<7&&(SB.t>=93||!IN.stored.some(function(b){return b.top&&b.c!=='y'}))&&(!IN.afT||SB.t-IN.afT>2)){IN.afT=SB.t;IN.dep=1}return}var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),fx=KS.x+.3*cs,fz=KS.z-.3*sn,d=9;RMS.stk.forEach(function(f){d=Math.min(d,Math.hypot(f[0]-fx,f[1]-fz))});
  if(d<.42&&RMS.goal>50){RMS.goal=0;ASFL=true}else if(d>.8&&ASFL&&RMS.goal<50){RMS.goal=104.6;ASFL=false}}
 function passStep(){PASSTG=KEYS.pass&&mdl()!==2?passTarget():null;if(KEYS.pass&&(TS.cool||0)<=0)passBall()}
 addEventListener('keyup',function(e){if(keyOf(e)==='pass')KEYS.pass=0});addEventListener('blur',function(){KEYS.pass=0});
 /* MATCH STATS for every robot: shots taken and scored, balls picked up, distance driven, time spent in the other alliance's half (defending), fouls */
 var STAT={},SHOTN=0;function stGet(id){return STAT[id]||(STAT[id]={shots:0,made:0,intakes:0,dist:0,def:0,fouls:0,lx:null,lz:null})}
 function stShot(id,b){if(!SB.run||SB.over)return;ruleShot(b);stGet(id).shots++;b._sid=++SHOTN;b._mk=false}
 function stIn(id,b){if(b){b._sid=0;b.hz=null}if(!SB.run||SB.over)return;stGet(id).intakes++}
 function stFoul(id){if(id==null||!SB.run)return;stGet(id).fouls++}
 function stTrack(L,dt){L.forEach(function(R){var s=stGet(R.id),K=R.K;if(s.lx!=null){var dd=Math.hypot(K.x-s.lx,K.z-s.lz);if(dd<.5)s.dist+=dd}s.lx=K.x;s.lz=K.z;if(R.t==='b'?K.x<-.25:K.x>.25)s.def+=dt});
  for(var i=0;i<BALLS.length;i++){var b=BALLS[i];if(b._sid&&!b._mk&&b.hb!=null){b._mk=true;stGet(b.sh).made++}}}
 function stList(){var out=[];sbRobots().forEach(function(R){var s=stGet(R.id),nm=R.id===0?(document.getElementById('sbteam')?document.getElementById('sbteam').textContent:'You'):(AIR.filter(function(q){return q.id===R.id})[0]||{}).name;out.push({id:R.id,team:R.t,name:nm||('Robot '+R.id),shots:s.shots,made:s.made,intakes:s.intakes,dist:Math.round(s.dist*10)/10,def:Math.round(s.def),fouls:s.fouls,blk:R.id===0?((ROB0&&ROB0.blkN)||0):((AIR.filter(function(q){return q.id===R.id})[0]||{}).blkN||0)})});return out}
 /* every foul can happen again, but the same foul by the same robot only counts once every 3 seconds; different fouls can come back to back */
 function foulOK(rid,rule){var cd=SB.cd||(SB.cd={}),k=rid+':'+rule;if(cd[k]!=null&&SB.t-cd[k]<3)return false;cd[k]=SB.t;return true}
 function lvlPar(L){if(L>=1000)return{sp:1.35,fd:0,mc:4,rec:.4,blk:3,imp:1,lvl:1000,miss:0,noise:0};var p=Math.max(1,Math.min(100,L))/100;
  return{sp:.5+.55*p,fd:1.8*(1-p),mc:p<.3?2:p<.7?3:4,rec:1.7-1.2*p,blk:p<.25?0:p<.55?1:p<.85?1.5:2,imp:p>=.97?1:0,lvl:Math.round(p*100),miss:Math.max(0,.45*(1-p)-.03),noise:Math.pow(1-p,1.3)*.7}}
 function aiNoise(r){var n=r.ai.par.noise;if(!n)return;var a=r.ai,k=r.KEYS;a.nz=(a.nz||0)*.97+(Math.random()-.5)*.25;a.nj=(a.nj||0)*.97+(Math.random()-.5)*.25;k.aw=Math.max(-1,Math.min(1,(k.aw||0)*(1-n*.35)+a.nz*n));k.aj=Math.max(-1,Math.min(1,(k.aj||0)+a.nj*n*.8))}
 function sbAutoEnd(){sbRobots().forEach(function(R){if(!onWall(R.K)){sbAdd(R.t,'leave',3);SB.lvOK[R.id]=1}if(parked(R.K,R.t))sbAdd(R.t,'park',5)})}
 function sbFinal(){sbRobots().forEach(function(R){if(parked(R.K,R.t)){sbAdd(R.t,'park',5);SB.pkOK[R.id]=1}});
  BALLS.forEach(function(b){if(b.in||b.cap)return;if(b.hb===0||b.hb===1){var red=(b.ha||0)===1,hv=red?HVR:HV;if(b.hb===hv.top)sbAdd(red?'r':'b','cell',2);return}
   ['b','r'].forEach(function(t){var G=GDN[t];if(b.x+b.r>=G[0]&&b.x-b.r<=G[1]&&b.z+b.r>=G[2]&&b.z-b.r<=G[3])sbAdd(t,'garden',1)})});
  RMS.stk.forEach(function(f){var L=BALLS.filter(function(b){return !b.in&&!b.cap&&b.hb==null&&Math.hypot(b.x-f[0],b.z-f[1])<.06&&b.y+b.r>.105&&b.y-b.r<.546}),nec=L.filter(function(b){return b.c!=='y'}).sort(function(a,c){return a.y-c.y});if(!nec.length)return;sbAdd(nec[0].c,'flower',5);sbAdd(nec[nec.length-1].c,'flower',2*L.length)})}
 function sbLive(dt){if(SB.fmt>0)SB.fmt-=dt;if(!SB.run||SB.over)return;var L=sbRobots();stTrack(L,dt);passStep();assistStep();
  
  for(var i=0;i<L.length;i++)for(var j=i+1;j<L.length;j++){var A=L[i],Bb=L[j];if(A.t===Bb.t)continue;var d=Math.hypot(A.K.x-Bb.K.x,A.K.z-Bb.K.z),key=A.id+'_'+Bb.id,Pn=SB.pins[key]||(SB.pins[key]={t:0,f:0,sep:0});Pn.on=false;
   if(d<.63){Pn.sep=0;var ux=(Bb.K.x-A.K.x)/(d||1),uz=(Bb.K.z-A.K.z)/(d||1),va=wv(A.K),vb=wv(Bb.K),aA=va[0]*ux+va[1]*uz,aB=-(vb[0]*ux+vb[1]*uz),ag=aA>=aB?A:Bb,vi=ag===A?Bb:A,vv=wv(vi.K),push=Math.max(aA,aB);
    if(push>.03&&Math.hypot(vv[0],vv[1])<.12){Pn.t+=dt;Pn.on=true;Pn.vi=vi.id;Pn.ag=ag.id;if(Pn.t>=3*(Pn.f+1)){Pn.f++;sbFoul(vi.t,20,Pn.f>1?'G421 PIN STILL HELD':'G421 PIN OVER 3 SECONDS',ag.id)}}
    if(SB.t<30)[A,Bb].forEach(function(X){if((X.t==='b'?X.K.x<0:X.K.x>0)&&foulOK(X.id,'G402'))sbFoul(X.t==='b'?'r':'b',20,'G402 AUTO: TOUCHING ON THE OTHER ALLIANCE\'S SIDE',X.id)})}
   else if(d>1){Pn.sep+=dt;if(Pn.sep>3){Pn.t=0;Pn.f=0}}}}
 /* THE START: every match begins with a 3-2-1 countdown, then the clock starts by itself (it used to wait for the first key press, and
    the auto-intake and auto-shoot assists could act before it). Until it starts, nothing on the field may move: no driving, intake,
    shooting, ramp, lift or assists, for you or the AI robots (LOCK). It waits while a menu is open. */
 function LOCK(){return !!SB.el&&!SB.run&&!SB.over&&!NET.view}
 var CDEL=null;function cdShow(n){if(!CFG.camBtn)return;if(!CDEL){CDEL=document.createElement('div');CDEL.id='bbcd';CDEL.style.cssText='position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:40;pointer-events:none;font:900 120px/1 Orbitron,Nunito,system-ui,sans-serif;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.6),0 0 40px rgba(111,211,255,.55);transition:opacity .25s';document.body.appendChild(CDEL)}
  if(n==null){CDEL.style.opacity='0';return}CDEL.textContent=n;CDEL.style.opacity='1'}
 function sbStep(dt){if(!SB.el)return;
  if(!SB.run&&!SB.over&&!NET.view){if(!window.BBMENU_OPEN&&INTRO.n!==BRKN&&SB.cdn==null){INTRO.n=BRKN;introStart()}if(!window.BBMENU_OPEN&&!INTRO.on){var cdL=window.BB_NOCD?0:3;/* the 3-2-1 countdown (Settings: off = the match starts right away) */SB.cdn=(SB.cdn==null?cdL:SB.cdn)-dt;if(SB.cdn<=0){SB.run=true;SB.cdn=null;SB.go=cdL?.7:0}}}
  if(SB.go>0)SB.go-=dt;cdShow(SB.cdn!=null&&!window.BBMENU_OPEN?String(Math.max(1,Math.ceil(SB.cdn))):SB.go>0?'GO!':null);
  if(SB.run&&!SB.counted){SB.counted=true;try{dispatchEvent(new Event('bb-match-start'))}catch(e){}}/* tells js/stats.js a match has started (once per match) */
  if(SB.run&&!SB.over){SB.t+=dt;if(SB.t>=30&&!SB.autoDone){SB.autoDone=true;sbAutoEnd()}if(SB.t>=153){SB.t=153;SB.over=true;sbFinal();SB.el.classList.add('over');if(CFG.camBtn&&window.bbShowResults){var RS={red:SB.red,blue:SB.blue,rt:HVR.tips,bt:HV.tips,br:JSON.parse(JSON.stringify(SB.br)),log:SB.log.slice(),cards:JSON.parse(JSON.stringify(SB.cards)),slots:(function(){var me=(ROB0&&ROB0.team)||'b',o={b:[],r:[]};o[me].push(0);AIR.forEach(function(q){o[q.team].push(q.id)});return o})(),nums:(function(){var N=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'],o={0:N[PMODEL]||'35858'};AIR.forEach(function(q){o[q.id]=N[q.model||0]});return o})(),blk:(function(){var o={0:(ROB0&&ROB0.blkN)||0};AIR.forEach(function(q){o[q.id]=q.blkN||0});return o})(),stats:stList()};setTimeout(function(){if(SB.over)window.bbShowResults(RS)},1200)}}}
  var nt=HV.tips-SB.seen;if(nt>0){if(!SB.over)sbAdd('b','hive',20*nt);SB.seen=HV.tips} var ntr=HVR.tips-(SB.seenR||0);if(ntr>0){if(!SB.over)sbAdd('r','hive',20*ntr);SB.seenR=HVR.tips}sbLive(dt);sbMarks();
  var auto=SB.t<30,trans=SB.t>=30&&SB.t<33,rem=auto?30-SB.t:(trans?33-SB.t:153-SB.t);SB.trans=SB.run&&trans&&!SB.over;
  sbSet('sbTime',trans?String(Math.max(1,Math.ceil(33-SB.t))):sbMMSS(rem));sbSet('sbPhase',SB.over?'MATCH OVER':(!SB.run&&(NET.view?SB.cdn!=null:true))?'GET READY':(auto?'AUTO':(trans?'TRANSITION':'TELEOP')));SB.el.classList.toggle('tele',!auto);
  sbSet('sbBlue',''+SB.blue);sbSet('sbRed',''+SB.red);sbSet('sbBT',''+HV.tips);sbSet('sbBB',''+Math.min(8,3+HV.tips));sbSet('sbRT',''+HVR.tips);sbSet('sbRB',''+Math.min(8,3+HVR.tips))}
 /* CONFIGURE tab under the game: how fast the robot drives and turns, as a share of what the wheels can do (500 rpm, 104 mm wheels). Kept in this browser. */
 var UC={d:1,t:1};
 (function(){if(!CFG.camBtn)return;var D=document.getElementById('cfgD'),T=document.getElementById('cfgT'),DV=document.getElementById('cfgDV'),TV=document.getElementById('cfgTV'),RB=document.getElementById('cfgReset');if(!D||!T)return;
  function show(){DV.textContent=(UC.d*VMAX).toFixed(2)+' m/s \u00b7 '+Math.round(UC.d*100)+'%';TV.textContent=(UC.t*OMAX).toFixed(2)+' rad/s \u00b7 '+Math.round(UC.t*OMAX*57.2958)+'\u00b0/s \u00b7 '+Math.round(UC.t*100)+'%'}
  function save(){try{localStorage.setItem('bb_cfg',JSON.stringify(UC))}catch(x){}}
  try{var sv=JSON.parse(localStorage.getItem('bb_cfg')||'null');if(sv&&sv.d>=.1&&sv.d<=1&&sv.t>=.1&&sv.t<=1){UC.d=sv.d;UC.t=sv.t}}catch(x){}
  D.value=Math.round(UC.d*100);T.value=Math.round(UC.t*100);show();
  D.addEventListener('input',function(){UC.d=D.value/100;show();save()});T.addEventListener('input',function(){UC.t=T.value/100;show();save()});
  /* a slider that keeps the keyboard focus would eat the arrow keys, so let go of it as soon as it is released */
  [D,T].forEach(function(el){el.addEventListener('change',function(){el.blur()});el.addEventListener('pointerup',function(){el.blur()})});
  RB.addEventListener('click',function(){UC.d=UC.t=1;D.value=T.value=100;show();save();RB.blur()});
  var tabs=document.getElementById('simtabs2');if(tabs)tabs.querySelectorAll('.simtabbar button').forEach(function(b){b.addEventListener('click',function(){tabs.querySelectorAll('.simtabbar button').forEach(function(x){x.classList.toggle('on',x===b)});tabs.querySelectorAll('.simtab').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-t')===b.getAttribute('data-t'))});b.blur()})})})();
 /* ============ AI ROBOTS: AI robots (partners on your Blue alliance and opponents on Red). Each has its own pose, intake, turret, ramp and lift; the game's one-robot code is run for each of them in turn by swapping that state in (setCtx). They collect from the flowers (ramp) and the field, drive to a firing spot, shoot into the hive, and know when they are stuck. ============ */
 /* PLAYING ON THE RED ALLIANCE: the field is the same turned half a turn, so your robot runs in that turned frame, like the red AI robots do (online and event matches always put you on blue) */var PTEAM='b';try{PTEAM=localStorage.getItem('bb_team')==='r'?'r':'b'}catch(e){}function pTeam(){return PTEAM==='r'&&!NET.view&&!NET.host&&!NET.spec?'r':'b'}function pRed(){return !!ROB0&&ROB0.team==='r'}
 var AIEN=true,AIMODE='2v2',AIDIF='normal',HIVE_B=null,HIVE_R=null,CURA=0,RTS={score:0,flash:0},HVR=mkHV(),AIR=[],ROB0=null,CURR=0,ROBT=[1,1,1],AIDRAW=false,AIFL=[0,0,0,0],AIST=0,FLN=[[1,0],[0,1],[0,-1],[-1,0]];
 var AI_SP0=[[-1.6,-1.6],[-1.2,-1.3],[-.6,-1.4],[.2,-1.4],[.8,-1.5],[1.2,-1.3],[1.6,-1.2]],AI_SP1=[[-1.2,1.55],[0,1.55],[1.2,1.55],[-.6,1.35],[.6,1.35]];
 function mkHV(){return{a:0,st:0,t:0,hold:0,load:0,l0:0,py:1.09,lastT:0,lastL:0,tips:0,goal:null,a0:0,p:0}}
 function jc(o){return JSON.parse(JSON.stringify(o))}
 function setHive(h){HV=h.HV;BKT=h.BKT;BKU=h.BKU;BKE=h.BKE;TAGS=h.TAGS;TOPEN=h.TOPEN;HBASE=h.HBASE}
 /* THE RED HIVE is the blue one turned 180 degrees about the hive's centre. So everything on the red side (the red AI robots, the red baskets, the red tipping) is run by the blue code in a world that is turned round for a moment (rotW): balls, kicked balls and robots swap x and z for -x and -z. */
 function hiveInit(){if(HIVE_R)return;HIVE_B={HV:HV,BKT:BKT,BKU:BKU,BKE:BKE,TAGS:TAGS,TOPEN:TOPEN,HBASE:HBASE};HIVE_R={HV:HVR,BKT:jc(BKT),BKU:BKU.slice(),BKE:BKE.slice(),TAGS:jc(TAGS),TOPEN:TOPEN.slice(),HBASE:jc(HBASE)};setHive(HIVE_R);hiveFrame();setHive(HIVE_B)}
 var RWT=0;function rotW(d){RWT++;var i,b;for(i=0;i<BALLS.length;i++){b=BALLS[i];b._rw=RWT;b.x=-b.x;b.z=-b.z;b.vx=-b.vx;b.vz=-b.vz}for(i=0;i<GD.length;i++){b=GD[i].b;if(b&&b._rw!==RWT){b._rw=RWT;b.x=-b.x;b.z=-b.z}}[ROB0].concat(AIR).forEach(function(r){if(!r)return;r.KS.x=-r.KS.x;r.KS.z=-r.KS.z;r.KS.psi+=d*Math.PI})}
 function redReset(){hiveInit();HVR.a=0;HVR.goal=null;HVR.st=0;HVR.p=0;HVR.t=0;HVR.tips=0;setHive(HIVE_R);hiveFrame();setHive(HIVE_B)}
 function redPreload(){hiveInit();ROB0=ROB0||{id:0,KS:KS,IN:IN,TS:TS,RMS:RMS,LFT:LFT,KEYS:KEYS,team:pTeam()};var m=0,xo=[-.12,0,.12];rotW(1);setHive(HIVE_R);CURA=1;var c0=BKT[0].c;for(var pass=0;pass<2;pass++)for(var i=BALLS.length-1;i>=0&&m<3;i--){var b=BALLS[i];if(b.c==='r'&&b.hb==null&&(pass||b.y>1)){var se=BKP[1]-b.r,su=-(BKP[2]-b.r);b.x=c0[0]+xo[m];b.y=c0[1]+se*BKE[1]+su*BKU[1];b.z=c0[2]+se*BKE[2]+su*BKU[2];b.vx=b.vy=b.vz=0;b.hb=0;b.ha=1;b.sc=true;b.sl=false;b.nr=0;m++}}setHive(HIVE_B);CURA=0;rotW(-1)}
 function redHiveStep(dt){hiveInit();ROB0=ROB0||{id:0,KS:KS,IN:IN,TS:TS,RMS:RMS,LFT:LFT,KEYS:KEYS,team:pTeam()};rotW(1);setHive(HIVE_R);CURA=1;try{hiveStep(dt)}finally{setHive(HIVE_B);CURA=0;rotW(-1)}}
 function redBaskets(dt){hiveInit();var ts=TS;rotW(1);setHive(HIVE_R);CURA=1;TS=pRed()?ts:RTS;/* your shots count on your alliance's basket */try{basketBalls(dt)}finally{TS=ts;setHive(HIVE_B);CURA=0;rotW(-1)}}
 
function setCtx(r){KS=r.KS;IN=r.IN;TS=r.TS;RMS=r.RMS;LFT=r.LFT;KEYS=r.KEYS;CURR=r.id;CURMD=r.model||0;CURT=r.team||'b'}
 function wa(x){return Math.atan2(Math.sin(x),Math.cos(x))}
 var AI_DIF={easy:{sp:.7,fd:1.2,mc:2,rec:1.4,blk:0},normal:{sp:.85,fd:.3,mc:3,rec:1.1,blk:1},hard:{sp:1,fd:0,mc:4,rec:.7,blk:1.5},impossible:{sp:1.35,fd:0,mc:4,rec:.45,blk:2,imp:1}};
 var AI_MODES={prac:[['b',1.587,-.2,Math.PI],['b',1.587,.25,Math.PI],['r',-.6,1.587,Math.PI/2]],'1v1':[['r',-.6,1.587,Math.PI/2]],'1v2':[['r',-.6,1.587,Math.PI/2],['r',-1.587,.2,0]],'2v2':[['b',1.587,-.2,Math.PI],['r',-.6,1.587,Math.PI/2],['r',-1.587,.2,0]],'2v1':[['b',1.587,-.2,Math.PI],['r',-.6,1.587,Math.PI/2]],'2v0':[['b',1.587,-.2,Math.PI]],'3v3':[['b',1.587,-.2,Math.PI],['b',1.587,.55,Math.PI],['r',-.6,1.587,Math.PI/2],['r',-1.587,.2,0],['r',-1.587,-.55,0]]};/* 3v3: three robots per alliance (off-season) *//* 2v0: you and an AI partner, no opponents */
 function fci(r,q){return r.team==='r'?3-q:q}
 function aiBuild(){AIR.length=0;AIFL=[0,0,0,0];var L=AI_MODES[AIMODE]||[],D=AI_DIF[AIDIF]||AI_DIF.normal,ro=ROB0.RMS,nb=0,nr=0;
  var PR9=pTeam()==='r';if(PR9)L=L.map(function(sp){return[sp[0]==='b'?'r':'b',-sp[1],-sp[2],sp[3]+Math.PI]});/* red: your partner and the opponents swap sides */L.forEach(function(sp,i){var rm=Object.assign({},ro);rm.a=rm.goal=104.6;rm.dep=false;rm.time=0;rm.kt=9;rm.busy=[0,0,0,0];var tm=sp[0],nm=tm===(PR9?'r':'b')?'Partner'+(++nb>1?' '+nb:''):(PR9?'Blue ':'Red ')+(++nr);
   AIR.push({id:i+1,team:tm,name:nm,model:(function(m){return (m===9&&!BBD.GLD10)||(m===11&&!BBD.GLD12)?0:m})((AIMDL[AIMODE]&&AIMDL[AIMODE][i])||0)/* 12808 (developer only) needs the developer file */,tint:tm==='b'?[.75,.9,1.3]:[1.5,.68,.68],KS:{x:sp[1],z:sp[2],psi:sp[3],vx:0,vz:0,om:0,ang:[0,0,0,0],spd:[0,0,0,0]},IN:{sp:0,ang:0,stored:[],CAP:[],SL:[],MAX:4,qd:0,full:0},TS:{th:0,ok:false,cool:0,score:0,flash:0,msg:'',aimed:false,v:0,p:0,bi:0},RMS:rm,LFT:{L:0,goal:0},KEYS:{w:0,a:0,s:0,d:0,j:0,l:0,shift:0,q:0,f:0,aw:0,ad:0,aj:0,kd:UC.d*D.sp,kt:UC.t*D.sp},
    ai:{state:'collect',t:0,spotI:[1,3,5][i%3],tgt:null,fl:-1,ph:0,pt:0,sx:sp[1],sz:sp[2],st2:0,cmd:0,cmdSum:0,stuckN:0,stuckCount:0,rec:0,recDir:1,prev:'collect',black:[],wait:0,nothing:0,tt:0,fire:0,par:(AILV&&AILV[i]!=null)?lvlPar(AILV[i]):D}});if(AINM&&AINM[i])AIR[AIR.length-1].name=AINM[i];if(AIR[AIR.length-1].model===2||AIR[AIR.length-1].model===5)AIR[AIR.length-1].IN.MAX=99});
  /* every AI robot starts with four pollen from the wall rows, like you */
  AIR.forEach(function(r){var n=0;for(var i=BALLS.length-1;i>=0&&n<4;i--){var b=BALLS[i];if(b.c==='y'&&Math.abs(b.x)>1.7&&Math.abs(b.z)<1.6/* not the GARDEN's 4 */&&b.hb==null&&!RMS.stk.some(function(f){return Math.abs(b.x-f[0])<.06&&Math.abs(b.z-f[1])<.06})){BALLS.splice(i,1);b.in=true;b.cap=null;b.sl=false;b.vx=b.vy=b.vz=0;r.IN.stored.push(b);stIn(r.id,b);n++}}})
   var SPOTS=[[1.587,-.2],[1.587,.25],[.9,-1.587],[.4,-1.587]];var SG=PR9?-1:1;SPOTS=SPOTS.map(function(p){return[p[0]*SG,p[1]*SG]});AIR.forEach(function(r){if(r.team!==(PR9?'r':'b'))return;var K=r.KS;if(Math.hypot(K.x-ROB0.KS.x,K.z-ROB0.KS.z)>.65)return;var best=null,bd=-1;SPOTS.forEach(function(p){var d=Math.hypot(p[0]-ROB0.KS.x,p[1]-ROB0.KS.z);AIR.forEach(function(o){if(o!==r)d=Math.min(d,Math.hypot(p[0]-o.KS.x,p[1]-o.KS.z))});if(d>bd){bd=d;best=p}});if(best){K.x=best[0];K.z=best[1];K.psi=(Math.abs(best[0])>1.5?Math.PI:-Math.PI/2)+(PR9?Math.PI:0);r.ai.sx=K.x;r.ai.sz=K.z}});netMark();sbTeams()}
 
function aiInit(){hiveInit();if(!ROB0)ROB0={team:pTeam(),id:0,KS:KS,IN:IN,TS:TS,RMS:RMS,LFT:LFT,KEYS:KEYS};if(!AIR.length)aiBuild()}
 function aiReset(){AIR.length=0;AIFL=[0,0,0,0]}
 (function(){if(!CFG.camBtn)return;var M=document.getElementById('cfgMode'),D=document.getElementById('cfgDif');if(!M||!D)return;
  try{var sv=JSON.parse(localStorage.getItem('bb_ai')||'null');if(sv&&(sv.m==='solo'||AI_MODES[sv.m])&&AI_DIF[sv.d]){AIMODE=sv.m;AIDIF=sv.d}}catch(x){}
  M.value=AIMODE;D.value=AIDIF;AIEN=AIMODE!=='solo';
  function ap(){AIMODE=M.value;AIDIF=D.value;AIEN=AIMODE!=='solo';try{localStorage.setItem('bb_ai',JSON.stringify({m:AIMODE,d:AIDIF}))}catch(x){}AIR.length=0;var se=document.getElementById('aiStatus');if(!AIEN&&se)se.textContent='No AI robots.';resetKeys();M.blur();D.blur()}
  M.addEventListener('change',ap);D.addEventListener('change',ap)})();

 /* a straight line through the hive's footprint (a box 2 m by 1.7 m)? */
 function hiveBlock(x0,z0,x1,z1){var xl=-.8,xr=.8,zl=-.7,zr=.7,t0=0,t1=1,dx=x1-x0,dz=z1-z0;function cl(p,q){if(p===0)return q>=0;var t=q/p;if(p<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}return true}return cl(-dx,x0-xl)&&cl(dx,xr-x0)&&cl(-dz,z0-zl)&&cl(dz,zr-z0)}
 function aiWay(px,pz,tx,tz){if(!hiveBlock(px,pz,tx,tz))return[tx,tz];var N=[[px,pz],[tx,tz],[-1.1,-.98],[1.1,-.98],[1.1,.98],[-1.1,.98]],D=[0,1e9,1e9,1e9,1e9,1e9],prev=[-1,-1,-1,-1,-1,-1],done=[0,0,0,0,0,0];
  for(var it=0;it<6;it++){var u=-1,ub=1e9;for(var k=0;k<6;k++)if(!done[k]&&D[k]<ub){ub=D[k];u=k}if(u<0)break;done[u]=1;for(var v=0;v<6;v++){if(done[v]||v===u)continue;if(hiveBlock(N[u][0],N[u][1],N[v][0],N[v][1]))continue;var d=D[u]+Math.hypot(N[u][0]-N[v][0],N[u][1]-N[v][1]);if(d<D[v]){D[v]=d;prev[v]=u}}}
  if(prev[1]<0)return[tx,tz];var node=1;while(prev[node]!==0&&prev[node]>=0)node=prev[node];return N[node]}
  function aiRepel(r,ww){var K=r.KS,rx=0,rz=0,m=.6,L=1.8;ww=ww==null?1:ww;
  if(K.x>L-m)rx-=(K.x-(L-m))/m*1.4*ww;if(K.x<-L+m)rx+=(-L+m-K.x)/m*1.4*ww;if(K.z>L-m)rz-=(K.z-(L-m))/m*1.4*ww;if(K.z<-L+m)rz+=(-L+m-K.z)/m*1.4*ww;
  [ROB0].concat(AIR).forEach(function(o){if(o===r)return;var dx=K.x-o.KS.x,dz=K.z-o.KS.z,d=Math.hypot(dx,dz);var RR=r.ai.par.imp?1.2:.95;if(d<RR&&d>.01){var f=(RR-d)/RR*(r.ai.par.imp?2.4:1.6);rx+=dx/d*f;rz+=dz/d*f}});
  var hx=Math.max(-.8,Math.min(.8,K.x)),hz=Math.max(-.7,Math.min(.7,K.z)),dx2=K.x-hx,dz2=K.z-hz,dh=Math.hypot(dx2,dz2);if(dh<.3){if(dh<.01){rx+=K.x>=0?1:-1}else{var f2=(.3-dh)/.3*2;rx+=dx2/dh*f2;rz+=dz2/dh*f2}}
  if(r.ai.par.imp&&r.ai.state!=='flower'){for(var q=0;q<4;q++){var f3=RMS.stk[q],fx=K.x-f3[0],fz=K.z-f3[1],fd=Math.hypot(fx,fz);if(fd<.55&&fd>.01){var g=(.55-fd)/.55*2.2;rx+=fx/fd*g;rz+=fz/fd*g}}}
  return[rx,rz]}
 /* drive toward (tx,tz) around the hive and away from walls and other robots, turning to face 'face'. Returns the distance left. */
 function aiDrive(r,tx,tz,face,spd,arrive,ww){var K=r.KS,keys=r.KEYS,d=Math.hypot(tx-K.x,tz-K.z),w=aiWay(K.x,K.z,tx,tz),wx=w[0]-K.x,wz=w[1]-K.z,wd=Math.hypot(wx,wz)||1e-4,vx=wx/wd,vz=wz/wd,rp=aiRepel(r,ww);vx+=rp[0];vz+=rp[1];var vm=Math.hypot(vx,vz)||1;vx/=vm;vz/=vm;
  var sp=Math.min(spd,Math.max(.22,d*1.8));if(d<arrive)sp=0;var cs=Math.cos(K.psi),sn=Math.sin(K.psi);
  var ai=r.ai,fk=Math.min(1,(ai.dt||.016)*5);ai.wvx=(ai.wvx||0)+(vx*sp-(ai.wvx||0))*fk;ai.wvz=(ai.wvz||0)+(vz*sp-(ai.wvz||0))*fk;keys.aw=ai.wvx*cs-ai.wvz*sn;keys.ad=ai.wvx*sn+ai.wvz*cs;var omx=Math.max(.5,OMAX*(keys.kt||1));keys.aj=Math.max(-1,Math.min(1,wa(face-K.psi)*1.7/omx));r.ai.cmd=sp;return d}
 function aiInStack(b){for(var q=0;q<4;q++){var f=RMS.stk[q];if(Math.abs(b.x-f[0])<.06&&Math.abs(b.z-f[1])<.06&&b.y<.34)return true}return false}
 function aiBlack(a,o){for(var i=0;i<a.black.length;i++)if(a.black[i].o===o&&a.black[i].t>a.t)return true;return false}
 function aiPickBallC(r){var a=r.ai,b=a.pbV;if(b&&a.pbT>a.t&&b.hb==null&&!b.cap&&!b.in&&BALLS.indexOf(b)>=0)return b;b=aiPickBall(r);a.pbV=b;a.pbT=a.t+.3;return b}
 function aiPickBall(r){var K=r.KS,a=r.ai,best=null,bd=1e9;for(var i=0;i<BALLS.length;i++){var b=BALLS[i];if((b.c!=='y'&&!(r.model===2&&b.c===r.team))||b.hb!=null||b.cap||b.in||b.y>.12||b.fst>0)continue;if(aiInStack(b)||aiBlack(a,b))continue;if(Math.abs(b.x)<.85&&Math.abs(b.z)<.75)continue;if(SB.run&&SB.t<30&&b.x<.08)continue;if(b.aic&&b.aic!==r.id&&b.aict>a.t)continue;
   var d=Math.hypot(b.x-K.x,b.z-K.z)+((Math.abs(b.x)>1.6||Math.abs(b.z)>1.6)?.5:0)+.22*Math.abs(wa(Math.atan2(-(b.z-K.z),b.x-K.x)-K.psi))+aiCrowd(r,b)+(b.c!=='y'?-.35:0);if(d<bd){bd=d;best=b}}return best}
 function aiPickFlowerC(r){var a=r.ai;if(a.pfT>a.t)return a.pfV;var v=aiPickFlower(r);a.pfV=v;a.pfT=a.t+.3;return v}
 function aiPickFlower(r){var K=r.KS,a=r.ai,best=-1,bd=1e9;for(var q=0;q<4;q++){if(AIFL[fci(r,q)]&&AIFL[fci(r,q)]!==r.id)continue;if(aiBlack(a,'f'+q))continue;var f=RMS.stk[q],n=0;for(var i=0;i<BALLS.length;i++){var b=BALLS[i];if(b.c==='y'&&b.hb==null&&!b.cap&&Math.abs(b.x-f[0])<.04&&Math.abs(b.z-f[1])<.04&&b.y<.34)n++}if(!n)continue;var d=Math.hypot(f[0]-K.x,f[1]-K.z);if(d<bd){bd=d;best=q}}return best}
 var WTB=null,WTR=null,CURT='b',PBLK={t:0,m:''},BLKH=1;try{BLKH=localStorage.getItem('bb_blkh')==='0'?0:1}catch(e){}
 /* THE SHOT BLOCKER: the clear plate on the lift (behind the turret) stops the other alliance's shots. Each ball fired carries its alliance; every frame its path since the last frame is checked against every robot's plate (35857 has none) */
 function plateBlock(dt){if(PBLK.t>0)PBLK.t-=dt;var R=[ROB0].concat(AIR);R.forEach(function(r){if(r&&r.blkT>0)r.blkT-=dt});
  for(var i=0;i<BALLS.length;i++){var b=BALLS[i];
   if(b.tm&&(b.hb!=null||b.in||Math.hypot(b.vx,b.vy,b.vz)<1.2))b.tm=null;
   if(b.tm&&b.lx!=null){for(var k=0;k<R.length;k++){var r=R[k];if(!r)continue;var md=r===ROB0?PMODEL:r.model;if(md&&md!==4)continue;var B4=md===4,PO=B4?-.21:.135;var tm=r.team||'b';if(tm===b.tm)continue;
     var K=r.KS,cs=Math.cos(K.psi),sn=Math.sin(K.psi),L=r.LFT?r.LFT.L:0,dy=-.38+.39*sm(L),y0=B4?.149+.285*sm(L)-b.r:.426+dy-b.r,y1=B4?.449+.285*sm(L)+b.r:.672+dy+b.r;/* the real plate only (it reaches about 68 cm with the lift up) */
     var p0=(b.lx-K.x)*cs-(b.lz-K.z)*sn+PO,p1=(b.x-K.x)*cs-(b.z-K.z)*sn+PO;if((p0>0)===(p1>0))continue;
     var f=p0/(p0-p1),z0=(b.lx-K.x)*sn+(b.lz-K.z)*cs,z1=(b.x-K.x)*sn+(b.z-K.z)*cs,cz=z0+(z1-z0)*f,cy=b.ly+(b.y-b.ly)*f;
     if(Math.abs(cz)>(B4?.19:.203)+b.r*.5||cy<y0||cy>y1)continue;
     var lx=-PO+(p0>0?1:-1)*(b.r+.004);b.x=K.x+lx*cs+cz*sn;b.z=K.z-lx*sn+cz*cs;b.y=cy;
     var vl=b.vx*cs-b.vz*sn,vz=b.vx*sn+b.vz*cs;vl=-.3*vl;vz*=.6;b.vx=vl*cs+vz*sn;b.vz=-vl*sn+vz*cs;b.vy*=.5;b.gk=0;b.tm=null;b.sl=false;r.blkT=1.5;r.blkN=(r.blkN||0)+1;
     var bn=r===ROB0?'YOU':r.name.toUpperCase();if(b.sh===0){PBLK.t=1.8;PBLK.m='SHOT BLOCKED BY '+bn+'!'}else if(r===ROB0){PBLK.t=1.8;PBLK.m='YOU BLOCKED A SHOT!'}break}}
   b.lx=b.x;b.ly=b.y;b.lz=b.z}}
 /* where a robot's shots go, in the frame the AI is thinking in (the red side thinks in a turned-round field) */
 function oppTarget(o){var w=(o!==ROB0&&o.team==='r')?WTR:WTB;if(!w)return null;return CURA===1?[-w[0],-w[1]]:[w[0],w[1]]}
 /* an AI blocks an opponent that is carrying balls and is (nearly) close enough to shoot. Easy never blocks, Normal only with no balls, Hard with up to one, Impossibly impossible whenever it is not about to shoot itself. Only one blocker per shooter. */
 function aiThreat(r){var a=r.ai,lv=a.par.blk||0,st=r.IN.stored.length+r.IN.CAP.length,role=partnerRole(r);if(role==='score')return null;if(role==='defend')lv=3;if(!lv||(r.model&&role!=='defend'))return null;if(SB.run&&SB.t<30)return null;
  /* blocking has a time limit, then a rest, so it still collects and scores */
  if(a.state==='block'){a.bkT=(a.bkT||0)+a.dt;if(a.bkT>(lv>=3?60:lv>=2?12:8)){a.bkT=0;a.bkCD=a.t+(lv>=3?1:lv>=2?3:6);return null}}else a.bkT=0;if(a.bkCD&&a.t<a.bkCD)return null;
  if(lv<2&&st>0)return null;
  var opp=[ROB0].concat(AIR).filter(function(o){return o&&o!==r&&(o.team||'b')!==r.team});
  var best=null,bd=1e9;opp.forEach(function(o){if(!o)return;if(o.IN.stored.length+o.IN.CAP.length<(lv<2?2:1))return;var T=oppTarget(o);if(!T)return;var om=o===ROB0?PMODEL:o.model;if(Math.hypot(T[0]-o.KS.x,T[1]-o.KS.z)>SRNG[om||0]+(a.state==='block'?.3:.05))return;if(o!==ROB0&&o.ai.state!=='score')return;
   var d=Math.hypot(o.KS.x-r.KS.x,o.KS.z-r.KS.z);
   /* Impossibly impossible still goes to score when it has balls, unless a shooter is right next to it */
   if(lv>=2&&lv<3&&st>0&&!(d<1.3&&a.state!=='score'||d<.9))return;
   if(AIR.some(function(t){return t!==r&&t.team===r.team&&t.ai.state==='block'&&t.ai.thr&&t.ai.thr.o===o}))return;
   var sc=d-(o.TS.ok?2:0);if(sc<bd){bd=sc;best={o:o,T:T}}});return best}
 function aiBlock(r,dt){var a=r.ai,o=a.thr.o,T=oppTarget(o)||a.thr.T,sx=o.KS.x,sz=o.KS.z,dx=T[0]-sx,dz=T[1]-sz,d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;r.LFT.goal=1;r.KEYS.shift=0;aiDrive(r,sx+dx*.6,sz+dz*.6,Math.atan2(-dz,dx),1,.04,0)}
 function aiOpenSide(x,z){var c=BKT[HV.top||0].c,nx=TOPEN[0]-c[0],nz=TOPEN[2]-c[2],nn=Math.hypot(nx,nz);if(nn<1e-3){nx=0;nz=-1}else{nx/=nn;nz/=nn}var dx=x-TOPEN[0],dz=z-TOPEN[2],d=Math.hypot(dx,dz)||1;return(dx*nx+dz*nz)/d}
 /* Impossibly impossible picks its shooting spot by trying points all round the basket: in range, on the open side of the cell (so a whole catapult line fits), clear of the hive, flowers and teammates, with a clear shot, close to it and close to loose balls */
 function impSpot(r){var a=r.ai,K=r.KS;if(a.isT>a.t&&a.isV)return a.isV;var lim=SRNG[r.model||0]-.15,C=[];
  for(var ri=0;ri<5;ri++){var rr=.75+ri*Math.max(.05,lim-.75)/4;for(var k=0;k<20;k++){var an=k/20*6.2832,x=TOPEN[0]+rr*Math.cos(an),z=TOPEN[2]+rr*Math.sin(an);
   if(Math.abs(x)>1.5||Math.abs(z)>1.5||(Math.abs(x)<.95&&Math.abs(z)<.85))continue;if(SB.run&&SB.t<30&&x<.1)continue;var ok=true;for(var q=0;q<4;q++){var f=RMS.stk[q];if(Math.hypot(x-f[0],z-f[1])<.5){ok=false;break}}if(!ok)continue;
   var ca=aiOpenSide(x,z);if(ca<.45)continue;var nb=0;for(var j=0;j<BALLS.length;j++){var b=BALLS[j];if((b.c!=='y'&&!(r.model===2&&b.c===r.team))||b.hb!=null||b.in||b.cap||b.y>.12||aiInStack(b))continue;if(Math.hypot(b.x-x,b.z-z)<.9)nb++}
   var cost=Math.hypot(x-K.x,z-K.z)*.8+(1-ca)*1.6+rr*.2-Math.min(nb,6)*.18;AIR.forEach(function(o){if(o!==r&&o.team===r.team&&o.ai.spot&&Math.hypot(o.ai.spot[0]-x,o.ai.spot[1]-z)<.6)cost+=1.5});C.push([cost,x,z])}}
  C.sort(function(p,q){return p[0]-q[0]});var best=null;for(var i=0;i<C.length&&i<12;i++){var s=tsolve([C[i][1],TMH,C[i][2]],TOPEN,HV.top||0,true);if(s&&!s.blocked){best=[C[i][1],C[i][2]];break}}
  a.isV=best;a.isT=a.t+.5;return best}
 function aiSpot(r){if(r.ai.par.imp){var s2=impSpot(r);if(s2){r.ai.spot=s2;return s2}}var a=r.ai,K=r.KS,L=HV.top?AI_SP1:AI_SP0,lim=SRNG[r.model||0]-.2,best=null,bs=1e9,bi=-1,pre=HV.top?'b':'a';a.bad=a.bad||{};L.forEach(function(s0,i){var sp=s0,dx=sp[0]-TOPEN[0],dz=sp[1]-TOPEN[2],d=Math.hypot(dx,dz);if(d>lim&&d>1e-6){var k=Math.max(.3,lim)/d;sp=[TOPEN[0]+dx*k,TOPEN[2]+dz*k]}if(SB.run&&SB.t<30&&sp[0]<.1)return;var c=Math.hypot(sp[0]-K.x,sp[1]-K.z)+(((a.bad[pre+i]||0)>a.t)?3:0)-(i===a.spotK?.3:0);AIR.forEach(function(o){if(o!==r&&o.team===r.team&&o.ai.spot&&o.ai.state==='score'&&Math.hypot(o.ai.spot[0]-sp[0],o.ai.spot[1]-sp[1])<.5)c+=1.5});if(c<bs){bs=c;best=sp;bi=i}});if(!best){best=L[0];bi=0}a.spotK=bi;a.spot=best;return best}
 /* AI EVERYBOT AND FLOWERS (last minute only, so NECTAR is legal): switch to tower mode, pick the nearest flower with room, drive so the tower's drop spot is right over it, then drop everything */
 function aiEFlow(r,dt){var a=r.ai,K=r.KS,I=r.IN,keys=r.KEYS,st=I.stored.length+I.CAP.length;if(I.depQ&&I.depQ.length){keys.aw=keys.ad=keys.aj=0;a.state='flower';return true}
  if(st<2){if(a.state==='flower')a.state='collect';a.efQ=null;return false}
  if(a.efQ==null||ebFlowerN(a.efQ)>=7){var best=-1,bd=9;for(var q=0;q<4;q++){if(ebFlowerN(q)>=7)continue;var f=RMS.stk[q],d=Math.hypot(f[0]-K.x,f[1]-K.z);if(d<bd){bd=d;best=q}}if(best<0)return false;a.efQ=best;a.efT=0;var f0=RMS.stk[best];a.efTh=Math.atan2(-(f0[1]-K.z),f0[0]-K.x)}
  if(!I.fm){I.fm=true;I.stored.forEach(function(b){b.top=true})}a.state='flower';r.LFT.goal=0;if(I.CAP.length)keys.shift=1;
  var f=RMS.stk[a.efQ],th=a.efTh,px=f[0]-EBDX*Math.cos(th),pz=f[1]+EBDX*Math.sin(th),d=aiDrive(r,px,pz,th,1,.008,.25);a.efT=(a.efT||0)+dt;
  if((d<.02&&Math.abs(wa(th-K.psi))<.05&&!I.CAP.length)||a.efT>7){I.dep=1;a.efT=0}return true}
 function aiCrowd(r,b){var c=0;[ROB0].concat(AIR).forEach(function(o){if(!o||o===r)return;if((o.team||'b')===r.team)return;if(Math.hypot(o.KS.x-b.x,o.KS.z-b.z)<.5)c=.8});return c}
 function aiPinRisk(r){var K=r.KS,out=null;if((r.ai.par.lvl||100)<40)return null;/* weak drivers don't know when to back off, so they get pin fouls */[ROB0].concat(AIR).forEach(function(o){if(!o||o===r||out)return;if((o.team||'b')===r.team)return;var d=Math.hypot(o.KS.x-K.x,o.KS.z-K.z);if(d>.66)return;var P1=SB.pins[r.id+'_'+o.id],P2=SB.pins[o.id+'_'+r.id],pt=Math.max(P1?P1.t:0,P2?P2.t:0);if(pt>1.8||(SB.run&&SB.t<30))out={x:o.KS.x,z:o.KS.z}});return out}
 function aiThink(r,dt){var a=r.ai,K=r.KS,keys=r.KEYS,stored=r.IN.stored.length+r.IN.CAP.length;if(SB.run&&!SB.over&&(SB.t>141||(SB.t>100&&153-SB.t<Math.hypot(K.x-1.42,K.z-.895)/(VMAX*(r.ai.par.sp||1)*(r.model===2?.6:r.model===1?.55:1)*.55)+2.5))){r.LFT.goal=0;keys.f=(r.model!==2&&r.TS.ok&&r.IN.stored.length&&HV.goal==null)?1:0;keys.shift=0;aiDrive(r,1.42,.895+(r.id%2?-.12:.12),0,1,.05,.4);return}a.t+=dt;keys.aw=keys.ad=keys.aj=0;keys.shift=0;keys.f=0;a.black=a.black.filter(function(x){return x.t>a.t});
  /* STUCK DETECTION: every half second compare how far it was told to travel with how far it really went; twice in a row (a whole second) with hardly any movement means it is stuck */
  a.dt=dt;keys.kd=UC.d*a.par.sp;keys.kt=UC.t*a.par.sp;a.cmdSum+=a.cmd*VMAX*keys.kd*dt;a.st2+=dt;
  if(a.state!=='recover'&&a.st2>=.5){var mv=Math.hypot(K.x-a.sx,K.z-a.sz);if(a.cmdSum>.15&&mv<.05)a.stuckN++;else a.stuckN=0;a.sx=K.x;a.sz=K.z;a.cmdSum=0;a.st2=0;
   if(a.stuckN>=2){a.stuckN=0;a.stuckCount++;AIST++;a.rec=a.par.rec;a.recDir=Math.random()<.5?-1:1;a.prev=a.state;a.state='recover';if(a.tgt)a.black.push({o:a.tgt,t:a.t+8});if(a.state==='recover'&&a.prev==='flower'&&a.fl>=0){a.black.push({o:'f'+a.fl,t:a.t+10});AIFL[fci(r,a.fl)]=0;a.fl=-1}a.tgt=null;r.RMS.goal=104.6}}
  else if(a.state==='recover'){a.sx=K.x;a.sz=K.z;a.cmdSum=0;a.st2=0}
  a.cmd=0;
  if(a.state==='recover'){a.rec-=dt;keys.aw=-.8;keys.ad=a.recDir*.8;keys.aj=a.recDir*.6;if(a.rec<=0){a.state=(a.prev==='score')?'score':'collect';if(a.state==='score'){a.bad=a.bad||{};a.bad[(HV.top?'b':'a')+a.spotK]=a.t+8}a.wait=0}return}
  var op=aiPinRisk(r);if(op&&a.state!=='flower'){a.backT=.9;a.backFrom=op}if(a.backT>0){a.backT-=dt;var bx=K.x-a.backFrom.x,bz=K.z-a.backFrom.z,bn=Math.hypot(bx,bz)||1;aiDrive(r,K.x+bx/bn*.6,K.z+bz/bn*.6,K.psi,1,.05,0);return}
  if(r.model===2&&SB.run&&!SB.over&&SB.t>=93){if(aiEFlow(r,dt))return}else if(r.model===2&&r.IN.fm){r.IN.fm=false;r.IN.stored.forEach(function(b){b.top=false})}
  if(a.state!=='flower'){var thr=aiThreat(r);if(thr){if(a.state!=='block'){a.prev2=a.state;a.state='block'}a.thr=thr}else if(a.state==='block'){a.state=stored>0?'score':'collect';r.LFT.goal=0;a.thr=null}}
  if(a.state==='block'){aiBlock(r,dt);return}
  if(a.state==='collect'){r.LFT.goal=0;if(r.model!==2&&r.IN.stored.length&&r.TS.ok&&HV.goal==null&&(!r.ai.par.imp||aiOpenSide(K.x,K.z)>.45)){a.fire+=dt;if(a.fire>=a.par.fd)keys.f=1}else a.fire=0;
   if(stored>=a.par.mc||(stored>0&&a.nothing>2.5)){a.state='score';a.wait=0;a.nothing=0;return}
   var q=(stored<4&&(!r.model||r.model===6||r.model===7||r.model===8||r.model===9||r.model===10||r.model===11))?aiPickFlowerC(r):-1;if(q>=0&&SB.run&&SB.t<30&&RMS.stk[q][0]<0)q=-1;if(q>=0){a.fl=q;AIFL[fci(r,q)]=r.id;a.state='flower';a.ph=0;a.pt=0;return}
   var b=stored<4?aiPickBallC(r):null;
   if(b){if(a.tgt!==b){a.tgt=b;a.tt=0}a.tt+=dt;b.aic=r.id;b.aict=a.t+1;keys.shift=1;var bdx=b.x-K.x,bdz=b.z-K.z,bd=Math.hypot(bdx,bdz)||1e-3,face=Math.atan2(-bdz,bdx),near=(Math.abs(b.x)>1.55||Math.abs(b.z)>1.55);aiDrive(r,b.x-bdx/bd*.28,b.z-bdz/bd*.28,face,near?.6:.95,.03,near?.1:1);a.nothing=0;if(a.tt>12){a.black.push({o:b,t:a.t+10});a.tgt=null}}
   else{a.tgt=null;a.nothing+=dt;keys.shift=1;aiDrive(r,-1.3,r.id===2?-.5:.6,0,.5,.15)}
   return}
  if(a.state==='flower'){var q2=a.fl,F=RMS.stk[q2],n=FLN[q2],face2=Math.atan2(n[1],-n[0]);keys.shift=1;a.pt+=dt;
   if(a.ph===0){r.RMS.goal=104.6;var P0=[F[0]+n[0]*.8,F[1]+n[1]*.8],d=aiDrive(r,P0[0],P0[1],face2,1,.12,.15);if(d<.16&&Math.abs(wa(face2-K.psi))<.13){a.ph=1;a.pt=0}if(a.pt>14){a.black.push({o:'f'+q2,t:a.t+10});AIFL[fci(r,q2)]=0;a.fl=-1;a.state='collect'}}
   else if(a.ph===1){r.RMS.goal=0;var cs=Math.cos(K.psi),sn=Math.sin(K.psi),lat=(F[0]-K.x)*sn+(F[1]-K.z)*cs;keys.aj=Math.max(-1,Math.min(1,wa(face2-K.psi)*1.7/Math.max(.5,OMAX*(keys.kt||1))));keys.ad=Math.max(-.35,Math.min(.35,lat*2.5));keys.aw=.5;a.cmd=.5;if(r.RMS.busy[q2]){a.ph=2;a.pt=0}if(a.pt>7){a.black.push({o:'f'+q2,t:a.t+10});AIFL[fci(r,q2)]=0;a.fl=-1;r.RMS.goal=104.6;a.state='collect'}}
   else if(a.ph===2){var any=false;for(var k=0;k<GD.length;k++)if(GD[k].rk&&GD[k].own===r.id){any=true;break}if(!any&&a.pt>.3){a.ph=3;a.pt=0}if(a.pt>3){a.ph=3;a.pt=0}}
   else{r.RMS.goal=104.6;keys.aw=-.7;a.cmd=.7;if(a.pt>.8){AIFL[fci(r,q2)]=0;a.fl=-1;a.state='collect'}}
   return}
  if(a.state==='score'){var sp=aiSpot(r),face3=r.model===2?Math.atan2(-(TOPEN[2]-K.z),TOPEN[0]-K.x):Math.atan2(K.z,-K.x);
   if(stored===0){r.LFT.goal=0;a.state='collect';return}
   var here=r.TS.inR&&r.TS.sol&&!r.TS.sol.blocked&&(!r.ai.par.imp||aiOpenSide(K.x,K.z)>.45),d3;if(here){d3=0;if(r.model===2){var he=wa(face3-K.psi);keys.aw=0;keys.ad=0;keys.aj=Math.max(-1,Math.min(1,he*2.6-K.om*.3))}}else d3=aiDrive(r,sp[0],sp[1],face3,1,.08,.7);
   if(d3<.22){r.LFT.goal=1;if(r.TS.ok&&r.IN.stored.length>0&&HV.goal==null&&(r.model!==2||(Math.abs(K.om)<.4&&Math.hypot(K.vx,K.vz)<.22))){a.fire+=dt;a.wait=0;if(a.fire>=a.par.fd)keys.f=1}else{a.fire=0;a.wait+=dt;if(a.wait>3.5){a.bad=a.bad||{};a.bad[(HV.top?'b':'a')+a.spotK]=a.t+8;a.wait=0}}}
   else a.wait=0;
   return}}
 function robotPairs(){var all=[ROB0].concat(AIR);for(var i=0;i<all.length;i++)for(var j=i+1;j<all.length;j++){var A=all[i].KS,B=all[j].KS,dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz)||1e-4,m=.58;if(d<m){var o=(m-d)/2,nx=dx/d,nz=dz/d;A.x-=nx*o;A.z-=nz*o;B.x+=nx*o;B.z+=nz*o;A.vx*=.6;A.vz*=.6;B.vx*=.6;B.vz*=.6}}}
 function aiStepAll(dt){if(!AIEN)return;aiInit();aiStT+=dt;if(aiStT>.5){aiStT=0;var se=document.getElementById('aiStatus');if(se)se.innerHTML=AIR.length?AIR.map(function(r){var a=r.ai,st=a.state==='recover'?'<b style="color:#ff8a7a">STUCK \u2013 backing out</b>':a.state;return '<span style="color:'+(r.team==='r'?'#ff9a9a':'#9ab8ff')+'">'+r.name+'</span>: '+st+' \u00b7 '+(r.IN.stored.length+r.IN.CAP.length)+' balls \u00b7 stuck '+a.stuckCount+'\u00d7'}).join('<br>'):'No AI robots.'}
  var bl=AIR.filter(function(r){return r.team==='b'}),rd=AIR.filter(function(r){return r.team==='r'});
  function red(fn){if(!rd.length)return;rotW(1);setHive(HIVE_R);CURA=1;try{fn()}finally{setHive(HIVE_B);CURA=0;setCtx(ROB0);rotW(-1)}}
  try{
   var PR=partnerOf();bl.forEach(function(r){setCtx(r);if(r.remote&&NET.host)netKeys(r);else if(!(r===PR&&partnerAuto(r,dt))){aiThink(r,dt);aiNoise(r)}moveRobot(dt,1)});
   red(function(){rd.forEach(function(r){setCtx(r);if(r.remote&&NET.host)netKeys(r);else if(!(r===PR&&partnerAuto(r,dt))){aiThink(r,dt);aiNoise(r)}moveRobot(dt,1)})});
   robotPairs();
   bl.forEach(function(r){setCtx(r);var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi);rampStep(dt,cs,sn);intakeStep(dt,cs,sn);turretStep(dt,cs,sn)});
   red(function(){rd.forEach(function(r){setCtx(r);var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi);rampStep(dt,cs,sn);intakeStep(dt,cs,sn);turretStep(dt,cs,sn)})});
  }finally{setHive(HIVE_B);CURA=0;setCtx(ROB0)}}
 function aiBallPass(){if(!AIEN||!ROB0)return;try{for(var i=0;i<AIR.length;i++){setCtx(AIR[i]);PHYS.robotPass(BALLS,{cs:Math.cos(KS.psi),sn:Math.sin(KS.psi)})}}finally{setCtx(ROB0)}}
 var AILOOK=0;(function(){try{var v=localStorage.getItem('bb_look');if(v==='0'||v==='1')AILOOK=+v}catch(x){}var d=document.getElementById('cfgLook');if(d){d.value=''+AILOOK;d.addEventListener('change',function(){AILOOK=+d.value;try{localStorage.setItem('bb_look',d.value)}catch(x){}d.blur()})}})();
 var RDET=1;(function(){try{var v=localStorage.getItem('bb_det');if(v==='0'||v==='1'||v==='2')RDET=+v}catch(x){}var d=document.getElementById('cfgDet');if(d){d.value=''+RDET;d.addEventListener('change',function(){RDET=+d.value;try{localStorage.setItem('bb_det',d.value)}catch(x){}d.blur()})}})();
 var ROBM=BBD.ROBM,RMSH=null,RW=new Float32Array(256*3),RP=new Float32Array(256*3),RD=new Float32Array(512),RSORT=[],RFL=new Uint8Array(64),RFC=new Int16Array(16);
 /* AN AI ROBOT is the real robot: its 300 biggest parts from the CAD (each reduced to a clean convex shape), drawn in the game's own 3D with its camera, lighting and fog. The turret parts turn with the turret, the upper part of the lift slides with the lift, and the ramp bar and clear plate are drawn live. */
 function rmeshInit(){if(RMSH)return RMSH;var bin=atob(ROBM.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),n=dv.getUint16(0,true),o=2,P=[];
  for(var p=0;p<n;p++){var g=u8[o],cr=u8[o+1],cg=u8[o+2],cb=u8[o+3],nv=u8[o+4],nf=u8[o+5];o+=6;var ox=dv.getInt16(o,true)/ROBM.q,oy=dv.getInt16(o+2,true)/ROBM.q,oz=dv.getInt16(o+4,true)/ROBM.q,ex=dv.getUint16(o+6,true)/ROBM.q/255,ey=dv.getUint16(o+8,true)/ROBM.q/255,ez=dv.getUint16(o+10,true)/ROBM.q/255;o+=12;var v=new Float32Array(nv*3);for(k=0;k<nv;k++){v[k*3]=ox+u8[o]*ex;v[k*3+1]=oy+u8[o+1]*ey;v[k*3+2]=oz+u8[o+2]*ez;o+=3}var f=new Uint8Array(nf*3);for(k=0;k<nf*3;k++)f[k]=u8[o++];
   var c=[0,0,0];for(k=0;k<nv;k++){c[0]+=v[k*3];c[1]+=v[k*3+1];c[2]+=v[k*3+2]}c[0]/=nv;c[1]/=nv;c[2]/=nv;
   var nr=new Float32Array(nf*3);for(k=0;k<nf;k++){var a0=f[k*3]*3,b0=f[k*3+1]*3,d0=f[k*3+2]*3,ux=v[b0]-v[a0],uy=v[b0+1]-v[a0+1],uz=v[b0+2]-v[a0+2],wx=v[d0]-v[a0],wy=v[d0+1]-v[a0+1],wz=v[d0+2]-v[a0+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    var fx=(v[a0]+v[b0]+v[d0])/3-c[0],fy=(v[a0+1]+v[b0+1]+v[d0+1])/3-c[1],fz=(v[a0+2]+v[b0+2]+v[d0+2])/3-c[2];if(nx*fx+ny*fy+nz*fz<0){nx=-nx;ny=-ny;nz=-nz}nr[k*3]=nx;nr[k*3+1]=ny;nr[k*3+2]=nz}
   P.push({g:g,col:[Math.min(255,cr*1.75+10),Math.min(255,cg*1.75+10),Math.min(255,cb*1.75+10)],nv:nv,nf:nf,v:v,f:f,n:nr,c:c})}
  RMSH=P;return P}
 function drawRobotMesh(r){var P=rmeshInit(),K=r.KS,cs=Math.cos(K.psi),sn=Math.sin(K.psi),dyL=liftDy(),ct=Math.cos(TS.th),st=Math.sin(TS.th),q=[0,0,0],K0=CAMW.k0,cx=CAMW.x,cy=CAMW.y,cz=CAMW.z,i,k,fi,Lv;
  pj(K.x,.3,K.z,q);var dep0=q[0];if(dep0<NEAR+.1)return;var LV=[[40,80,120],[60,120,190],[110,260,500]][RDET],dl0=CAMI===2?2:dep0,np=dl0>4.5?LV[0]:(dl0>2.8?LV[1]:LV[2]),NSL=dl0>2.8?5:NSH,SK=dl0<=2.8;
  function wp(p,lx,ly,lz,o){if(p.g===1){var dx=lx-TAX,rx=dx*ct-lz*st+TAX,rz=dx*st+lz*ct;lx=rx;lz=rz}else if(p.g===2)ly+=dyL;RW[o]=K.x+lx*cs+lz*sn;RW[o+1]=ly;RW[o+2]=K.z-lx*sn+lz*cs}
  RSORT.length=0;for(i=0;i<np;i++){var p0=P[i];wp(p0,p0.c[0],p0.c[1],p0.c[2],0);RD[i]=K0[0]*RW[0]+K0[1]*RW[1]+K0[2]*RW[2]+K0[3];RSORT.push(i)}
  RSORT.sort(function(a,b){return RD[b]-RD[a]});
  for(var si=0;si<np;si++){var pi=RSORT[si],p=P[pi],nv=p.nv,v=p.v,f=p.f,nn=p.n,nf=p.nf;
   for(k=0;k<nv;k++){wp(p,v[k*3],v[k*3+1],v[k*3+2],k*3);pj(RW[k*3],RW[k*3+1],RW[k*3+2],q);RP[k*3]=q[0];RP[k*3+1]=q[1];RP[k*3+2]=q[2]}
   for(Lv=0;Lv<NSL;Lv++)RFC[Lv]=0;
   for(fi=0;fi<nf;fi++){var a=f[fi*3],b=f[fi*3+1],d=f[fi*3+2];if(RP[a*3]<NEAR||RP[b*3]<NEAR||RP[d*3]<NEAR){RFL[fi]=255;continue}
    var nx=nn[fi*3],ny=nn[fi*3+1],nz=nn[fi*3+2];if(p.g===1){var rx=nx*ct-nz*st,rz=nx*st+nz*ct;nx=rx;nz=rz}var wx=nx*cs+nz*sn,wz=-nx*sn+nz*cs;
    if((cx-RW[a*3])*wx+(cy-RW[a*3+1])*ny+(cz-RW[a*3+2])*wz<=0){RFL[fi]=255;continue}
    Lv=Math.min(NSL-1,(Math.max(0,wx*LDIR[0]+ny*LDIR[1]+wz*LDIR[2])*NSL)|0);RFL[fi]=Lv;RFC[Lv]++}
   for(Lv=0;Lv<NSL;Lv++){if(!RFC[Lv])continue;tc.fillStyle=fogC(p.col,.52+.5*((Lv+.5)/NSL),RD[pi]);tc.beginPath();
    for(fi=0;fi<nf;fi++){if(RFL[fi]!==Lv)continue;var a2=f[fi*3],b2=f[fi*3+1],d2=f[fi*3+2];tc.moveTo(RP[a2*3+1],RP[a2*3+2]);tc.lineTo(RP[b2*3+1],RP[b2*3+2]);tc.lineTo(RP[d2*3+1],RP[d2*3+2]);tc.closePath()}
    tc.fill();if(SK){tc.strokeStyle=tc.fillStyle;tc.lineWidth=.6;tc.stroke()}}}}
  /* BALLS IN THE TRANSFER (35858, 35857, 36077): the balls a robot is holding are drawn where they sit inside it, just before the robot itself,
    so the robot's plates cover them wherever they really would be hidden and they only show through the gaps */
 var TPATH={0:[[-.086,.165,0],[-.027,.121,0],[.04,.089,0],[.105,.055,0]],1:[[-.08,.16,0],[-.025,.12,0],[.035,.088,0],[.095,.055,0]],3:[[-.03,.135,0],[.025,.105,0],[.08,.078,0],[.135,.052,0]],5:[[-.02,.2,-.06],[.03,.2,.07],[0,.19,-.02],[.04,.18,.03],[.08,.16,0],[.12,.14,0],[.16,.12,0],[.2,.1,0]]};/* stored the way the real transfer holds them: a diagonal line from the intake (front, low) up to the shooter feed (back, high) */
 /* the first ball in rides furthest in (up to the turret); as balls are shot the rest glide up the transfer to take their places */
 function frontSeen(K){var a=[0,0,0],f=[0,0,0],cs=Math.cos(K.psi),sn=Math.sin(K.psi);pj(K.x,.1,K.z,a);pj(K.x+.25*cs,.1,K.z-.25*sn,f);return f[0]<a[0]}
 function tBalls(r,after){var md=r.model||0;if(md===2)return;var I=r.IN||(r===ROB0||!r.IN?IN:null);if(!I||!I.stored||!I.stored.length)return;var K=r.KS,cs=Math.cos(K.psi),sn=Math.sin(K.psi),T=TPATH[md]||TPATH[0],sc=CAMW.sc,now=performance.now();
  if(!after){var dt=Math.min(.1,I.tbT?(now-I.tbT)/1000:0);I.tbT=now;I.tbK=1-Math.exp(-dt*9);I.tbf=(I.tbf||0)+1}var kk=I.tbK||1,seen=frontSeen(K);
  I.stored.forEach(function(b,k){var p=T[Math.min(k,T.length-1)],drawNow=!after&&seen;/* only drawn when you can see into the intake: from behind or the sides the robot hides them */
   if(!after){var ty=p[1]+(k>=T.length?(k-T.length+1)*2*b.r:0);if(b.tbr!==r||b.tlx==null||b.tbs!==I.tbf-1){b.tbr=r;var e=T[T.length-1];b.tlx=e[0];b.tly=e[1];b.tlz=e[2]}b.tbs=I.tbf;b.tlx+=(p[0]-b.tlx)*kk;b.tly+=(ty-b.tly)*kk;b.tlz+=(p[2]-b.tlz)*kk}
   if(!drawNow)return;b.x=K.x+b.tlx*cs+b.tlz*sn;b.z=K.z-b.tlx*sn+b.tlz*cs;b.y=b.tly;HD.push(b)});
  /* the balls inside: all drawn into the ball atlas first, then one copy, then painted (one copy per ball was very slow on Windows) */if(HD.length){if(QL<2&&BIM){HD.forEach(function(b){bimPrep(b,sc)});bimSync()}HD.forEach(function(b){heldDraw(b,sc)});HD.length=0}}
 var HD=[];
 /* robot shadow: a flat dark oval normally; with shaders on a soft contact shadow that fades out at the edges, pushed a little away from the light */
 function softShadow(x,y,ppm){tc.save();/* soft, blurred contact shadow (one gradient: cheap enough to always use) */tc.translate(x+.04*ppm,y+.03*ppm);tc.scale(1,.56);var g=tc.createRadialGradient(0,0,0,0,0,.38*ppm);g.addColorStop(0,'rgba(0,0,0,.42)');g.addColorStop(.55,'rgba(0,0,0,.24)');g.addColorStop(1,'rgba(0,0,0,0)');tc.fillStyle=g;tc.beginPath();tc.arc(0,0,.42*ppm,0,6.2832);tc.fill();tc.restore()}
 function aiMesh(r){var K=r.KS,q0=[0,0,0],q1=[0,0,0];pj(K.x,0,K.z,q0);if(q0[0]<NEAR+.05)return true;pj(K.x+.5,0,K.z,q1);var ppm=Math.hypot(q1[1]-q0[1],q1[2]-q0[2])/.5;
  softShadow(q0[1],q0[2],ppm);
  tBalls(r);if(!r.model)liftPlate();var EBL=null;if(r.model===2&&GLOK!==false){EBC=[];try{ebBalls(r)}finally{EBL=EBC;EBC=null}}GLBALLS=EBL;var glok=aiGL(r);GLBALLS=null;if(!glok&&!r.model)drawRobotMesh(r);tBalls(r,true);if(!r.model&&!GLRD)rampBar();if(r.model===2){if(EBL&&glok&&GLDONE)EBL=null;if(EBL)EBL.forEach(function(b){ballDraw(b,CAMW.sc)});else if(GLOK===false)ebBalls(r)}return true}
 /* EVERYBOT'S BALLS, where they really sit: the catapult cup at the back holds them side by side (a nectar takes more room than a pollen); in flower mode they stand in the vertical roller tower at the front, the first one up at the top under the flap and each new one stopping just below the last. A ball being taken in is carried up the front rollers; in catapult mode it goes over the top of the second roller, along the chute and drops into the cup, in flower mode it carries straight on up the tower. Every resting ball glides to its spot instead of jumping. */
 function crPath(P,u){var L=[0],i;for(i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));var s=u*L[L.length-1];for(i=1;i<P.length-1&&L[i]<s;i++);var t=(s-L[i-1])/Math.max(1e-6,L[i]-L[i-1]),p0=P[Math.max(0,i-2)],p1=P[i-1],p2=P[i],p3=P[Math.min(P.length-1,i+1)],o=[0,0,0],t2=t*t,t3=t2*t;for(var k=0;k<3;k++)o[k]=.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);return o}
 function ebPack(list){var W=0;list.forEach(function(b){W+=2*b.r+.004});var z=-.009+W/2,o=[];list.forEach(function(b){o.push(z-b.r);z-=2*b.r+.004});return o}
 function ebBalls(r){var K=r.KS,cs=Math.cos(K.psi),sn=Math.sin(K.psi),sc=CAMW.sc,I=r.IN,ca=catAng(),now=performance.now(),dt=Math.min(.1,I.eT?(now-I.eT)/1000:0),kk=1-Math.exp(-dt*10),TT=.535,TX=.10;I.eT=now;
  function put(b,lx,ly,lz,snap){if(snap||b.ex==null){b.ex=lx;b.ey=ly;b.ez=lz}else{b.ex+=(lx-b.ex)*kk;b.ey+=(ly-b.ey)*kk;b.ez+=(lz-b.ez)*kk}b.x=K.x+b.ex*cs+b.ez*sn;b.z=K.z-b.ex*sn+b.ez*cs;b.y=b.ey;heldDraw(b,sc)}
  var bins=[],tops=[];I.stored.forEach(function(b){(b.top?tops:bins).push(b)});
  /* the cup (rides the catapult arm while it swings) */
  /* HOPPER PHYSICS: the balls really sit in the cup. Gravity, the cup floor and side walls, ball-against-ball contact and the robot's own sideways
     acceleration (they slosh when you strafe or stop). The walls only go up to the cover (one layer high: 5 pollen or 4 nectar fit side by side);
     anything piled above it is held by nothing but the balls under it, so it can roll off the side and fall out onto the field. */
  var HW=.18,HF=.152,HR=HF+.082,hdt=Math.min(.033,dt),vxw=K.vx||0,vzw=K.vz||0;if(I.hpv==null)I.hpv=[vxw,vzw];var axw=hdt>0?(vxw-I.hpv[0])/hdt:0,azw=hdt>0?(vzw-I.hpv[1])/hdt:0;I.hpv=[vxw,vzw];var aL=Math.max(-25,Math.min(25,axw*sn+azw*cs)),om=K.om||0;
  I.hfr=(I.hfr||0)+1;bins.forEach(function(b){if(b.hz==null||b.hseen!==I.hfr-1||b.hrid!==r){b.hrid=r;b.hz=(Math.random()-.5)*.12;b.hy=HR+b.r+.03;b.hvz=0;b.hvy=0}b.hseen=I.hfr});/* a ball that just arrived drops in from above the cup */
  if(!ca&&hdt>0){for(var ss2=0;ss2<3;ss2++){var h=hdt/3;bins.forEach(function(b){b.hvy-=9.81*h;b.hvz+=(-aL*.8+om*om*b.hz*.3)*h;if(b.hy>HR){if(b.hrs==null)b.hrs=b.hz>=0?1:-1;b.hvz+=b.hrs*3.2*h}else b.hrs=null;/* above the cover nothing holds it: it rolls off the side (only one layer fits: 5 pollen or 4 nectar) */b.hz+=b.hvz*h;b.hy+=b.hvy*h;
     if(b.hy<HF+b.r){b.hy=HF+b.r;if(b.hvy<0)b.hvy*=-.15;b.hvz*=.93}
     if(b.hy<HR+b.r*.3){if(b.hz>HW-b.r){b.hz=HW-b.r;if(b.hvz>0)b.hvz*=-.25}if(b.hz<-HW+b.r){b.hz=-HW+b.r;if(b.hvz<0)b.hvz*=-.25}}});
    for(var i3=0;i3<bins.length;i3++)for(var j3=i3+1;j3<bins.length;j3++){var p1=bins[i3],p2=bins[j3],dz3=p2.hz-p1.hz,dy3=p2.hy-p1.hy,dd=Math.hypot(dz3,dy3)||1e-6,mm=p1.r+p2.r;if(dd<mm){var nz=dz3/dd,ny=dy3/dd,ov=(mm-dd)/2;p1.hz-=nz*ov;p1.hy-=ny*ov;p2.hz+=nz*ov;p2.hy+=ny*ov;var rv=(p2.hvz-p1.hvz)*nz+(p2.hvy-p1.hvy)*ny;if(rv<0){var jj=-rv*.6;p1.hvz-=nz*jj;p1.hvy-=ny*jj;p2.hvz+=nz*jj;p2.hvy+=ny*jj}}}}
   /* over the side: the ball leaves the robot and is a normal ball on the field again */
   for(var k4=bins.length-1;k4>=0;k4--){var b5=bins[k4];if(Math.abs(b5.hz)>HW+b5.r*.2&&b5.hy>HR){var ix=I.stored.indexOf(b5);if(ix>=0)I.stored.splice(ix,1);bins.splice(k4,1);var wx=-.11,wz=b5.hz;b5.x=K.x+wx*cs+wz*sn;b5.z=K.z-wx*sn+wz*cs;b5.y=b5.hy;b5.vx=vxw+b5.hvz*sn;b5.vz=vzw+b5.hvz*cs;b5.vy=b5.hvy;b5.in=false;b5.top=false;b5.cap=null;b5.sl=false;b5.hz=null;b5.ex=null;BALLS.push(b5)}}}
  bins.forEach(function(b){var lx=-.11,ly=b.hy,lz=b.hz;if(ca){var qx=lx-.038,qy=ly-.345,cc=Math.cos(ca),ss=Math.sin(ca);lx=qx*cc-qy*ss+.038;ly=qx*ss+qy*cc+.345}put(b,lx,ly,lz,true)});
  /* the tower: balls on their way into the flower first (top), then the ones waiting */
  var y=TT,dq=I.depQ||[];dq.forEach(function(b,qi){var ly=y-b.r;y-=2*b.r+.004;
   if(qi===0&&I.depF!=null){var f=r.RMS.stk[I.depF],top=0;for(var j=0;j<BALLS.length;j++){var o=BALLS[j];if(o.hb==null&&!o.in&&Math.abs(o.x-f[0])<.05&&Math.abs(o.z-f[1])<.05&&o.y<1.2)top=Math.max(top,o.y+o.r)}
    var p=Math.min(1,I.depT/.5),fx=(f[0]-K.x)*cs-(f[1]-K.z)*sn,fz=(f[0]-K.x)*sn+(f[1]-K.z)*cs,ok=Math.hypot(fx-EBDX,fz)<=EBTOL,P=ok?[[TX,ly,0],[TX+.02,.6,0],[(TX+fx)/2+.02,Math.max(.66,top+b.r+.1),fz/2],[fx,top+b.r+.06,fz],[fx,top+b.r,fz]]:[[TX,ly,0],[TX+.02,.6,0],[(TX+EBDX)/2+.02,.66,0],[EBDX,.62,0]],q=crPath(P,p*p*(3-2*p));put(b,q[0],q[1],q[2],true)}
   else put(b,TX,ly,0)});
  tops.forEach(function(b){var ly=y-b.r;y-=2*b.r+.004;put(b,TX,ly,0)});
  /* balls being taken in */
  var nb=bins.slice(),ty=y;I.CAP.forEach(function(b){var c=b.cap;if(!c)return;var L=ipath(0,b.r)[2],u=Math.max(0,Math.min(1,c.s/L)),P;
   if(I.fm){var sy=ty-b.r;ty-=2*b.r+.004;P=[[c.rx,c.ry,c.rz],[.2,.09,c.rz*.3],[.13,.17,0],[TX,.26,0],[TX,Math.max(.26,sy),0]]}
   else{nb.push(b);var zz=ebPack(nb);P=[[c.rx,c.ry,c.rz],[.2,.09,c.rz*.3],[.165,.17,0],[.13,.25,0],[.03,.28,0],[-.07,.25,zz[nb.length-1]*.6],[-.11,.152+b.r,zz[nb.length-1]]]}
   var q=crPath(P,u);put(b,q[0],q[1],q[2],true)})}
var GLD=BBD.GLD,GLD2=BBD.GLD2,GLS=null,GLOK=null,GLRT=0,GLSAFE=0,PMODEL=0,CURMD=0,AIMDL={},SRNG=[2.4,1.3,1.6,2.4,2.4,2.4,2.4,2.4,2.4,2.4,2.4,2.4];try{var _sr=JSON.parse(localStorage.getItem('bb_range')||'null');if(_sr&&_sr.length>=2){SRNG[0]=((_sr[0]===1.9||_sr[0]===2.2)?2.4:_sr[0]);SRNG[1]=_sr[1];if(_sr[2])SRNG[2]=_sr[2];if(_sr[3])SRNG[3]=_sr[3];if(_sr[4])SRNG[4]=_sr[4];if(_sr[5])SRNG[5]=_sr[5];if(_sr[6])SRNG[6]=_sr[6];if(_sr[7])SRNG[7]=_sr[7];if(_sr[8])SRNG[8]=_sr[8]}}catch(e){}
 function isM2(){return CURR===0?PMODEL===1:CURMD===1}
/* NUMBER PLATES: the parts of each CAD that are its team-number plates; they are drawn in the alliance colour (blue or red) of the robot */var PLT={0:[10,11,518,519,520,521,522,523,524,525],4:[28,29,35,36,37,38],5:[15,16,17,18,270,271],6:[21,22],7:[21,22,23,24],9:[13,14],10:[4,7,8],11:[35,38,39,332]};function plH(m,k,h){var L=PLT[m];if(L&&L.indexOf(k)>=0){h[1]=1;h[2]=2;h[3]=3}/* a marker colour the shader swaps for the alliance colour */return h}var PLTC={b:[.12,.33,.86],r:[.86,.14,.16]};
 function glM2(){if(!GLS)return null;if(GLS.m2!==undefined)return GLS.m2;GLS.m2=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD2.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(1,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD2.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD2.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD2.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m2={vao:vao,n:NF*3,cum:cum}}catch(e){GLS.m2=null}return GLS.m2}
 /* 36077 SUPERNOVA: the robot from its CAD (turret parts flagged so it turns, the four mecanum wheels flagged so they spin) */ var GLD4=BBD.GLD4;
 function glM4(){if(!GLS)return null;if(GLS.m4!==undefined)return GLS.m4;GLS.m4=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD4.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(3,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD4.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD4.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD4.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m4={vao:vao,n:NF*3,cum:cum}}catch(e){GLS.m4=null}return GLS.m4}
 /* 11329 ICE ROBOTICS: the robot from its CAD (turret and shooter flagged so they turn, the four mecanum wheels flagged so they spin) */ var GLD5=BBD.GLD5;
 function glM5(){if(!GLS)return null;if(GLS.m5!==undefined)return GLS.m5;GLS.m5=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD5.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(4,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD5.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD5.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD5.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m5={vao:vao,n:NF*3,cum:cum,gl:GLD5.glass>0?cum[GLD5.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m5=null}return GLS.m5}
 /* 22242 ALPHA DOGS (OMEGA): the robot from its CAD (two turrets, the four mecanum wheels and three sets of star wheels flagged so they move) */ var GLD6=BBD.GLD6;
 function glM6(){if(!GLS)return null;if(GLS.m6!==undefined)return GLS.m6;GLS.m6=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD6.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(5,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD6.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD6.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD6.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m6={vao:vao,n:NF*3,cum:cum,gl:GLD6.glass>0?cum[GLD6.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m6=null}return GLS.m6}
 /* 19705 WXYZ (VESPA): the robot from its CAD (the turret on top flagged so it turns, the four mecanum wheels so they spin) */ var GLD7=BBD.GLD7,AX7=[-.0831,.0003];
 function glM7(){if(!GLS)return null;if(GLS.m7!==undefined)return GLS.m7;GLS.m7=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD7.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(6,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD7.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD7.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD7.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m7={vao:vao,n:NF*3,cum:cum,gl:GLD7.glass>0?cum[GLD7.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m7=null}return GLS.m7}
 /* 28333 ALPHA LAB: the robot from its CAD (the turret on top flagged so it turns, the four mecanum wheels and the star wheels so they spin) */ var GLD8=BBD.GLD8,AX8=[.0091,.0001];
 function glM8(){if(!GLS)return null;if(GLS.m8!==undefined)return GLS.m8;GLS.m8=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD8.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(7,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD8.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD8.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD8.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var sp=new Float32Array(NV*4),vb=0;for(k=0;k<ni;k++){var hs=H[k],m=hs[0];for(i=0;i<hs[4];i++)sp[(vb+i)*4+3]=1;if(m===2||m===3){var mn=[9,9,9],mx=[-9,-9,-9];for(i=0;i<hs[4];i++)for(var ax=0;ax<3;ax++){var v=pos[(vb+i)*3+ax];if(v<mn[ax])mn[ax]=v;if(v>mx[ax])mx[ax]=v}for(i=0;i<hs[4];i++){var o4=(vb+i)*4;sp[o4]=(mn[0]+mx[0])/2;sp[o4+1]=(mn[1]+mx[1])/2;sp[o4+2]=(mn[2]+mx[2])/2;sp[o4+3]=m}}vb+=hs[4]}/* the star wheels: every vertex gets its wheel's centre and which way its axle runs */var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b4=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b4);gl.bufferData(gl.ARRAY_BUFFER,sp,gl.STATIC_DRAW);var l4=gl.getAttribLocation(pr,"aSp");if(l4>=0){gl.enableVertexAttribArray(l4);gl.vertexAttribPointer(l4,4,gl.FLOAT,false,0,0)}var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m8={vao:vao,n:NF*3,cum:cum,gl:GLD8.glass>0?cum[GLD8.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m8=null}return GLS.m8}
 /* 22261: the robot from its CAD (a fixed shooter; the four mecanum wheels flagged so they spin, the flower ramp so it folds) */ var GLD9=BBD.GLD9;
 function glM9(){if(!GLS)return null;if(GLS.m9!==undefined)return GLS.m9;GLS.m9=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD9.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(8,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD9.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD9.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD9.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m9={vao:vao,n:NF*3,cum:cum,gl:GLD9.glass>0?cum[GLD9.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m9=null}return GLS.m9}
 /* 12808 RevAmped (developer build only): the robot from its CAD (the turret on top flagged so it turns, 500 degrees in all; the four mecanum wheels so they spin) */ var AX12=[-.0326,0];
 function glM10(){if(!GLS)return null;var GLD10=BBD.GLD10;if(!GLD10)return null;/* 12808 is a developer-only robot: its model only exists once the developer file has loaded */if(GLS.m10!==undefined)return GLS.m10;GLS.m10=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD10.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(9,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD10.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD10.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD10.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m10={vao:vao,n:NF*3,cum:cum,gl:GLD10.glass>0?cum[GLD10.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m10=null}return GLS.m10}
 function glM11(){if(!GLS)return null;var GLD11=BBD.GLD11;if(!GLD11)return null;/* 39607: the robot from its CAD (fixed undershooter; the four mecanum wheels flagged so they spin, the flower arms so they fold) */if(GLS.m11!==undefined)return GLS.m11;GLS.m11=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD11.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(10,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD11.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD11.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD11.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m11={vao:vao,n:NF*3,cum:cum,gl:GLD11.glass>0?cum[GLD11.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m11=null}return GLS.m11}
 var AX19=[.0208,.0007],SHO19=Math.PI/2,FL19=-2.4;/* SHO19: which way 19450's shooter faces at turret zero in the CAD; FL19: how far its pollen pusher (the SPLITBOT bar) tips forward and down for the flower (radians) *//* 19450's turret axis: the centre of the 66T pulley ring (game frame) */ function glM12(){if(!GLS)return null;var GLD12=BBD.GLD12;if(!GLD12)return null;/* 19450 Splitbot (developer and beta build only): the robot from its CAD (the undershooter on its turret, 450 degrees of travel; the pollen pusher (the SPLITBOT bar) tips forward for the flower; the four mecanum wheels) */if(GLS.m12!==undefined)return GLS.m12;GLS.m12=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD12.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(11,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD12.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD12.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD12.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m12={vao:vao,n:NF*3,cum:cum,gl:GLD12.glass>0?cum[GLD12.glass-1]:null}/* gl: where the clear polycarbonate plates start (drawn see-through, after everything else) */}catch(e){GLS.m12=null}return GLS.m12}
 var SNT0=-.98,SNT5=0;
 /* 22242: two turrets on their own 80-tooth ring gears. The front one shoots nectar, the back one pollen; each turns about 180 degrees (90 each way)
    from where the CAD has it (both shoot forward and a little to the right), independently, and both can fire at once. Undershooters: high arcs. */
 var A5=.34,AX5=[[.0804,.1023],[-.0396,-.0827]];
 function tmz5(th,cs,sn,k){var a=AX5[k],ys=th+YOFF,rx=a[0]+.1*Math.cos(ys),rz=a[1]+.1*Math.sin(ys);return[KS.x+rx*cs+rz*sn,.27,KS.z-rx*sn+rz*cs]}
 function room5(b,extra){var n=0,q=0;IN.stored.concat(IN.CAP,extra||[],b?[b]:[]).forEach(function(x){if(x.c==='y')q++;else n++});return n<=3&&5*n+3*q<=15}/* 22242: up to 3 nectar, up to 5 pollen with no nectar; a nectar takes the room of 5/3 pollen (3 nectar = full) */
 function aim5(dt,cs,sn,psi,tg){if(!TS.t2)TS.t2={rel:0,cool:0,th:A5-YOFF,sct:0,sol:null,aimed:false,ok:false};
  [TS,TS.t2].forEach(function(T,k){var a=AX5[k],axw=KS.x+a[0]*cs+a[1]*sn,azw=KS.z-a[0]*sn+a[1]*cs,ys=Math.atan2(tg[2]-azw,tg[0]-axw)+psi;if(CURR===0&&PASSTG)ys=Math.atan2(PASSTG[1]-azw,PASSTG[0]-axw)+psi;
   var rt=wa(ys-A5),inr=Math.abs(rt)<=Math.PI/2+.01;T.rt=rt;var rc=Math.max(-Math.PI/2,Math.min(Math.PI/2,rt));if(T.rel==null)T.rel=0;T.rel+=(brkFx().frozen?0:1)*Math.max(-7,Math.min(7,(rc-T.rel)*9))*dt;T.th=A5+T.rel-YOFF;T.aimed=inr&&Math.abs(rt-T.rel)<.05});
  var T2=TS.t2;T2.sct-=dt;if(T2.sct<=0){T2.sct=.2;T2.sol=tsolve(tmz5(T2.th,cs,sn,1),TOPEN,HV.top||0,true)}}
 function ok5(){var T2=TS.t2;if(!T2)return;TS.okA=TS.ok;T2.ok=T2.aimed&&TS.inR&&!!T2.sol&&!T2.sol.blocked;var hn=IN.stored.some(function(b){return b.c!=='y'}),hp=IN.stored.some(function(b){return b.c==='y'});TS.ok=(TS.okA&&hn)||(T2.ok&&hp);
  /* AUTO-ALIGN: if no turret that has a ball to shoot can turn far enough to reach the hive, the robot turns itself until one can (aiming for 20 degrees inside the turret's travel). Only when you want to shoot (F, auto-shoot, or an AI robot), are in range, and aren't turning it yourself */
  var lim=Math.PI/2-.35,c=[];if(hn)c.push(TS.rt);if(hp)c.push(T2.rt);TS.al5=null;if(brkFx().frozen)c=[];
  if(c.length&&TS.inR&&!LOCK()&&(CURR!==0||KEYS.f||(window.BB_AS&&BB_AS.ash&&!(AUTO.on&&!AUTO.done)))&&!c.some(function(rt){return Math.abs(rt)<=Math.PI/2})){var bh=null;c.forEach(function(rt){var h=Math.max(-lim,Math.min(lim,rt))-rt;if(bh==null||Math.abs(h)<Math.abs(bh))bh=h});TS.al5=bh}}
 function fire5(cs,sn){var T2=TS.t2;if(!T2)return;if(brkFx().noShoot||LOCK()||!(KEYS.f||((CURR===0&&window.BB_AS&&!(AUTO.on&&!AUTO.done))&&BB_AS.ash)))return;
  [[TS,0,function(b){return b.c!=='y'},.38,TS.okA],[T2,1,function(b){return b.c==='y'},.133,T2.ok]].forEach(function(q){var T=q[0];if(T.cool>0||!q[4])return;var bi=-1;for(var i=IN.stored.length-1;i>=0;i--)if(q[2](IN.stored[i])){bi=i;break}if(bi<0)return;
   var M2=tmz5(T.th,cs,sn,q[1]),fs=tsolve(M2,TOPEN,HV.top||0,true);if(!(fs&&!fs.blocked)){T.cool=.2;return}
   var b=IN.stored.splice(bi,1)[0],v=fs.v*SHOTK,pp=fs.p,ph=Math.atan2(TOPEN[2]-M2[2],TOPEN[0]-M2[0]),te=throwErr();ph+=te[0]+(Math.random()-.5)*.024;v*=(1+te[1])*(1+(Math.random()-.5)*.03)*shortK();pp+=(Math.random()-.5)*.012;var vh=v*Math.cos(pp);
   b.in=false;b.cap=null;b.x=M2[0];b.y=M2[1]+.02;b.z=M2[2];b.vx=vh*Math.cos(ph);b.vz=vh*Math.sin(ph);b.vy=v*Math.sin(pp);b.sl=false;b.nr=.6;b.fst=3.5;b.gk=SHOTK*SHOTK;b.tm=CURT;b.sh=CURR;stShot(CURR,b);feedStart(b,cs,sn);b.lx=null;b.wx=b.wy=b.wz=0;BALLS.push(b);b.lz0=null;T.cool=modCool(q[3])})}/* nectar every 0.38 s (a bit slower than 35857), pollen every 0.133 s (35% faster again) */
 function starAng(){var now=performance.now(),d=IN.saT?Math.min(.1,(now-IN.saT)/1000):0;IN.saT=now;if(IN.sp>.5)IN.sa=(IN.sa||0)-d*14;return IN.sa||0}/* 22242's star wheels turn while the intake runs *//* 11329: in the CAD the turret's shooter already points forward *//* in the CAD the shooter's big black wheel points about 56 degrees to the right of forward */
 var GLD3=BBD.GLD3;
 function glM3(){if(!GLS)return null;if(GLS.m3!==undefined)return GLS.m3;GLS.m3=null;try{var gl=GLS.gl,pr=GLS.pr,bin=atob(GLD3.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(2,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;for(k=0;k<ni;k++){var h=H[k];for(i=0;i<h[4];i++){pos[vi*3]=dv.getInt16(o,true)/GLD3.q;pos[vi*3+1]=dv.getInt16(o+2,true)/GLD3.q;pos[vi*3+2]=dv.getInt16(o+4,true)/GLD3.q;col[vi*4]=h[1];col[vi*4+1]=h[2];col[vi*4+2]=h[3];col[vi*4+3]=h[0]===1?255:h[0];o+=6;vi++}}var fi=0,base=0,cum=[];for(k=0;k<ni;k++){var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=base+dv.getUint16(o,true);o+=2}base+=h2[4];cum.push(fi)}var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);GLS.m3={vao:vao,n:NF*3,cum:cum}}catch(e){GLS.m3=null}return GLS.m3}
 function mdl(){return CURR===0?PMODEL:CURMD}
 function impAI(){if(CURR===0)return false;for(var i=0;i<AIR.length;i++)if(AIR[i].id===CURR)return !!AIR[i].ai.par.imp;return false}
 function missP(){var _a=brkFx().acc,_p=missPb();return 1-(1-_p)*(1-_a)}
 function missPb(){var mb=modBot();if(mb){var mv=Math.hypot(KS.vx,KS.vz)>.15||Math.abs(KS.om)>.3,p0=missP0();if(mdl()===2&&mv)p0=Math.max(0,p0-.5);/* the 118's own moving penalty is replaced by the setting */return mv?1-(1-p0)*Math.max(0,Math.min(100,mb.sotm))/100:p0}/* modifier: shoot-on-the-move % = how often a shot taken while moving still goes where it's aimed */
 var b0=missP0(),am=0;if(CURR!==0)for(var k=0;k<AIR.length;k++)if(AIR[k].id===CURR)am=AIR[k].ai.par.miss||0;return 1-(1-b0)*(1-am)}
 function missP0(){var m=mdl();if(m===5)return .1;/* 22242: 90% on both turrets */if(m===8)return .15;/* 22261: 85% */if(m===9)return .05;/* 12808: 95% */if(m===11)return .1;/* 19450: 90% */if(m===10){var d10=TOPEN?Math.hypot(TOPEN[0]-KS.x,TOPEN[2]-KS.z):0;return Math.min(.95,.05+Math.max(0,d10-1.5)/.25*.01)}/* 39607: 95%, and like 36077 1% less for every 25 cm past 1.5 m */if(m===4||m===6||m===7){var d4=TOPEN?Math.hypot(TOPEN[0]-KS.x,TOPEN[2]-KS.z):0;return .1+.3*Math.max(0,Math.min(1,(d4-1)/1.4))}/* 11329 and 19705 (it shoots the same way): 90% from close (within 1 m), falling evenly to 60% at its 2.4 m max range */var b0=m===1?.1:m===2?((Math.hypot(KS.vx,KS.vz)>.15||Math.abs(KS.om)>.3)?.6:.1):0,st=m===3?.25:m===0?.6:m===2?.5:0,ex=0;if(st&&TOPEN){var d=Math.hypot(TOPEN[0]-KS.x,TOPEN[2]-KS.z);ex=Math.max(0,d-1.5)/st*.01}/* past 1.5 m each robot gets 1% less accurate for every step back (36077 every 25 cm, 35858 every 60 cm, 118 every 50 cm; 35857 unchanged) */return Math.min(.95,1-(1-b0)*(1-ex))}
 function flapAng(){if(!(IN.depQ&&IN.depQ.length&&IN.depT<.5))return 0;var s=Math.sin(Math.PI*IN.depT/.5);return .9*s*s}
 function armAng(){var t=IN.armT;if(t==null||t>1)return 0;return -1.2*Math.sin(Math.PI*t)}
 function hoodAng(){var p=(SB.run||SB.over)?Math.min(1,SB.t/.8):0,e=p*p*(3-2*p);return 1.5708*(1-e)}
 function binN(){var n=0;for(var i=0;i<IN.stored.length;i++)if(!IN.stored[i].top)n++;return n}
 function topN(){return IN.stored.length-binN()}
 /* FLOWER MODE (;) on 118 Everybot: balls ride all the way up the roller tower instead of dropping into the catapult bin after the first two rollers; I, with the front at a flower, drops the ones up top into it */
 function ebNear(cs,sn){var best=-1,bd=9,ox=0,oz=0;for(var q=0;q<4;q++){var f=RMS.stk[q],dx=f[0]-KS.x,dz=f[1]-KS.z,rx=dx*cs-dz*sn,rz=dx*sn+dz*cs,d=Math.hypot(rx-EBDX,rz);if(rx>.05&&rx<.75&&Math.abs(rz)<.4&&d<bd){bd=d;best=q;ox=rx-EBDX;oz=rz}}return{q:best,d:bd,ox:ox,oz:oz}}
 function ebHint(){var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),n=ebNear(cs,sn);if(n.q<0)return 'DRIVE UP TO A FLOWER';var fn=ebFlowerN(n.q);if(fn>=7)return 'THIS FLOWER IS FULL (7/7)';if(n.d<=EBTOL)return 'LINED UP - PRESS I ('+fn+'/7)';var a=[];if(Math.abs(n.oz)>EBTOL*.7)a.push('FLOWER '+Math.round(Math.abs(n.oz)*100)+' CM '+(n.oz>0?'RIGHT':'LEFT'));if(Math.abs(n.ox)>EBTOL*.7)a.push(n.ox>0?'MOVE IN '+Math.round(n.ox*100)+' CM':'BACK UP '+Math.round(-n.ox*100)+' CM');return a.join(', ')||'ALMOST LINED UP'}
 function flowerDeposit(cs,sn){var nn=ebNear(cs,sn),best=nn.q;
  if(best<0){IN.fmsg='DRIVE THE FRONT UP TO A FLOWER';IN.fmt=1.6;return}
  var tops=IN.stored.filter(function(b){return b.top});if(!tops.length){IN.fmsg='NOTHING IN THE TOWER - INTAKE IN FLOWER MODE FIRST';IN.fmt=1.6;return}
  IN.depQ=IN.depQ||[];tops.forEach(function(b){IN.stored.splice(IN.stored.indexOf(b),1);IN.depQ.push(b)});IN.depF=best;IN.depT=0;IN.depN=0;IN.depM=0;IN.fmsg='FILLING THE FLOWER...';IN.fmt=.5*tops.length+.3}
 function depStep(dt,cs,sn){if(!IN.depQ||!IN.depQ.length)return;IN.depT+=dt;if(IN.depT<.5)return;var b2=IN.depQ.shift(),f=RMS.stk[IN.depF],top=0,n=0,Dx=KS.x+EBDX*cs,Dz=KS.z-EBDX*sn;if(IN.depN==null)IN.depN=0;if(IN.depM==null)IN.depM=0;
  if(Math.hypot(Dx-f[0],Dz-f[1])>EBTOL){b2.in=false;b2.top=false;b2.cap=null;b2.x=Dx;b2.z=Dz;b2.y=.62;b2.vx=KS.vx*cs+KS.vz*sn+.35*cs;b2.vz=-KS.vx*sn+KS.vz*cs-.35*sn;b2.vy=.2;b2.sl=false;b2.nr=.4;BALLS.push(b2);IN.depM++;IN.depT=IN.depQ.length?0:.5;if(!IN.depQ.length)depDone();return}
  for(var j=0;j<BALLS.length;j++){var b=BALLS[j];if(b.hb==null&&!b.in&&!b.cap&&Math.abs(b.x-f[0])<.05&&Math.abs(b.z-f[1])<.05&&b.y<1.2){n++;top=Math.max(top,b.y+b.r)}}
  if(n>=7){b2.top=true;IN.stored.push(b2);IN.depQ.forEach(function(x){IN.stored.push(x)});IN.depQ.length=0;IN.fmsg='THAT FLOWER IS FULL';IN.fmt=1.6;return}
  b2.in=false;b2.top=false;b2.cap=null;b2.x=f[0];b2.z=f[1];b2.y=top+b2.r+.002;b2.vx=b2.vy=b2.vz=0;b2.wx=b2.wy=b2.wz=0;b2.sl=true;BALLS.push(b2);IN.depN++;if(b2.c!=='y'&&SB.run&&SB.t<93)if(foulOK(CURR,'G410'))sbFoul(CURT==='r'?'b':'r',20,'G410 NECTAR IN A FLOWER BEFORE 1:00 LEFT',CURR);IN.depT=IN.depQ.length?0:.5;
  if(!IN.depQ.length)depDone()}
 function depDone(){var n=IN.depN||0,m=IN.depM||0;IN.fmsg=m?(n?'PUT '+n+' IN THE FLOWER, '+m+' MISSED - LINE UP BETTER':'MISSED THE FLOWER - LINE UP FIRST'):'PUT '+n+' BALL'+(n>1?'S':'')+' IN THE FLOWER';IN.fmt=2;IN.depN=0;IN.depM=0}
 /* how a shot goes wrong: a miss is a modest error, either a little to one side or a little short or long, not a wild spray. Everybot's catapult throws its balls in one go as a line of four, side by side as they sat in the cup and fanning out a little; its misses are an end ball of the line flinging off to the side */
 function throwErr(){var m=missP();if(!m)return[0,0];var s=Math.random()<.5?-1:1;if(Math.random()<m)return Math.random()<.5?[s*(.07+Math.random()*.07),0]:[0,s*(.08+Math.random()*.07)];return[(Math.random()-.5)*.02,(Math.random()-.5)*.02]}
 function sbTeams(){if(TLAB){[['sbteam',TLAB.b1],['sbteam2',TLAB.b2],['sbteamR1',TLAB.r1],['sbteamR2',TLAB.r2]].forEach(function(a){var t=document.getElementById(a[0]);if(t)t.textContent=a[1]||''});return}var N=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'],bl=[],rd=[];(pRed()?rd:bl).push(N[PMODEL]||'35858');AIR.forEach(function(r){(r.team==='r'?rd:bl).push(N[r.model||0])});[['sbteam',bl[0]],['sbteam2',bl[1]],['sbteamR1',rd[0]],['sbteamR2',rd[1]]].forEach(function(a){var t=document.getElementById(a[0]);if(t)t.textContent=a[1]||''})}
 var EBDX=.345,EBTOL=.04;
 /* AUTO-ALIGN (I in flower mode): the robot turns to face the flower and slides until the tower's drop spot is right over it, then fills it. It lines up once, from where you were; if another robot is touching it while it lines up, it gives up and drops anyway, and once it is filling it does not correct at all, so a push makes the balls miss. */
 function ebFlowerN(q){var f=RMS.stk[q],n=0;for(var j=0;j<BALLS.length;j++){var b=BALLS[j];if(b.hb==null&&!b.in&&!b.cap&&Math.abs(b.x-f[0])<.05&&Math.abs(b.z-f[1])<.05&&b.y<1.2)n++}return n}
 function ebAlignErr(){var f=RMS.stk[IN.fal.q],th=IN.fal.th,px=f[0]-EBDX*Math.cos(th),pz=f[1]+EBDX*Math.sin(th),ex=px-KS.x,ez=pz-KS.z,cs=Math.cos(KS.psi),sn=Math.sin(KS.psi);return{rx:ex*cs-ez*sn,rz:ex*sn+ez*cs,dh:wa(th-KS.psi)}}
 function ebStartAlign(cs,sn){if(IN.depQ&&IN.depQ.length)return;if(!topN()){IN.fmsg='NOTHING IN THE TOWER - INTAKE IN FLOWER MODE FIRST';IN.fmt=1.6;return}var n=ebNear(cs,sn);if(n.q<0){IN.fmsg='DRIVE UP TO A FLOWER';IN.fmt=1.6;return}if(ebFlowerN(n.q)>=7)return;var f=RMS.stk[n.q];IN.fal={q:n.q,t:0,th:Math.atan2(-(f[1]-KS.z),f[0]-KS.x)};IN.fmsg='AUTO-ALIGNING...';IN.fmt=3}
 function catAng(){var t=TS.catT,A=.725;if(t==null||t>1.3)return 0;if(t<.22){var p=t/.22;return -A*(1-Math.pow(1-p,3))}if(t<.3)return -A;var q=Math.min(1,(t-.3)/1);return -A*(1-q*q*(3-2*q))}
 /* THE FULL CAD, drawn by the graphics card: about 220,000 triangles of the robot's real parts (every part over 2 cm, simplified by size), assembled once, then drawn with WebGL using exactly the game's own camera maths, so it sits in the scene like everything else. The turret parts turn with the turret and everything above the turret ring slides with the lift. The picture of each robot is put into the scene in its place in the far-to-near order. */
 /* PERFORATED PLATES: in the simplified CAD every big flat plate full of holes was flattened to no thickness and cut down to 500 triangles,
    which left a scatter of triangles where the hole pattern was (the speckled, see-through look). Here each such plate's outline is traced
    from its triangles on a 4 mm grid, small gaps are closed, and it is rebuilt as a clean sheet; the shader then draws a neat hole pattern on it.
    Returns null for anything that isn't such a plate. */
 function plateFix(V,F){var n=V.length/3,mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],i,a;if(F.length<900||n<3)return null;
  for(i=0;i<n;i++)for(a=0;a<3;a++){var x=V[i*3+a];if(x<mn[a])mn[a]=x;if(x>mx[a])mx[a]=x}
  var d=[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]],ax=d[0]<=d[1]&&d[0]<=d[2]?0:d[1]<=d[2]?1:2;if(d[ax]>.0003)return null;/* only plates flattened to no thickness; real plates keep their real holes */
  var a1=(ax+1)%3,a2=(ax+2)%3,C=.004,NX=Math.ceil(d[a1]/C)+2,NY=Math.ceil(d[a2]/C)+2;if(NX*NY>60000||d[a1]<.03||d[a2]<.03)return null;
  var G=new Uint8Array(NX*NY);function U(k){return(V[k*3+a1]-mn[a1])/C}function W(k){return(V[k*3+a2]-mn[a2])/C}
  for(var t=0;t<F.length;t+=3){var u0=U(F[t]),v0=W(F[t]),u1=U(F[t+1]),v1=W(F[t+1]),u2=U(F[t+2]),v2=W(F[t+2]),den=(v1-v2)*(u0-u2)+(u2-u1)*(v0-v2);if(Math.abs(den)<1e-9)continue;
   var i0=Math.max(0,Math.floor(Math.min(u0,u1,u2))),i1=Math.min(NX-1,Math.ceil(Math.max(u0,u1,u2))),j0=Math.max(0,Math.floor(Math.min(v0,v1,v2))),j1=Math.min(NY-1,Math.ceil(Math.max(v0,v1,v2)));
   for(var jj=j0;jj<=j1;jj++)for(var ii=i0;ii<=i1;ii++){var cu=ii+.5,cv=jj+.5,l1=((v1-v2)*(cu-u2)+(u2-u1)*(cv-v2))/den,l2=((v2-v0)*(cu-u2)+(u0-u2)*(cv-v2))/den;if(l1>=-.05&&l2>=-.05&&l1+l2<=1.05)G[jj*NX+ii]=1}}
  /* close the gaps the holes left (up to about 2.4 cm), then shrink back to the real outline */
  function morph(S,R,grow){var O=new Uint8Array(S.length);for(var j=0;j<NY;j++)for(var i=0;i<NX;i++){var hit=grow?0:1;for(var dj=-R;dj<=R&&(grow?!hit:hit);dj++)for(var di=-R;di<=R;di++){var x=i+di,y=j+dj,val=(x<0||y<0||x>=NX||y>=NY)?0:S[y*NX+x];if(grow&&val){hit=1;break}if(!grow&&!val){hit=0;break}}O[j*NX+i]=hit}return O}
  G=morph(morph(G,3,true),3,false);
  var OV=[],OF=[];for(var j=0;j<NY;j++){var i=0;while(i<NX){if(!G[j*NX+i]){i++;continue}var s0=i;while(i<NX&&G[j*NX+i])i++;var b=OV.length/3;
   [[s0,j],[i,j],[i,j+1],[s0,j+1]].forEach(function(c){var p=[0,0,0];p[ax]=mn[ax];p[a1]=mn[a1]+c[0]*C;p[a2]=mn[a2]+c[1]*C;OV.push(p[0],p[1],p[2])});OF.push(b,b+1,b+2,b,b+2,b+3)}}
  if(!OF.length||OV.length/3>65000)return null;
  return{V:new Float32Array(OV),F:new Uint16Array(OF),ax:ax,key:ax+':'+mn.map(function(x){return Math.round(x*500)}).join(',')+':'+mx.map(function(x){return Math.round(x*500)}).join(',')}}
 /* CRASH GUARD: if one part of the picture throws an error it is skipped (and written to the console and window.BB_ERRS), instead of
    stopping the rest of the frame; a part that keeps failing is turned off. A small note tells the player once. */
 var ERRN={};function noteErr(part,e){ERRN[part]=(ERRN[part]||0)+1;var E=window.BB_ERRS||(window.BB_ERRS=[]);if(E.length<20)E.push(part+': '+(e&&e.message||e));if(ERRN[part]===1)try{console.error('[Bubblotics Sim] '+part+' failed:',e)}catch(x){}
  if(ERRN[part]===3&&!window.BB_ERRNOTE){window.BB_ERRNOTE=1;try{var d=document.createElement('div');d.style.cssText='position:fixed;left:12px;bottom:12px;z-index:9999;max-width:420px;background:rgba(10,18,40,.92);color:#cfe3ff;border:1px solid #22406f;border-radius:10px;padding:10px 12px;font:600 13px Nunito,system-ui,sans-serif';d.textContent='Part of the picture ('+part+') hit an error and was switched off so the game keeps running. Please tell the developers: '+String(e&&e.message||e).slice(0,140);document.body.appendChild(d);setTimeout(function(){d.remove()},12000)}catch(x){}}}
 var SDK={};function safeDraw(part,fn,a){if(ERRN[part]>=3&&(SDK[part]=(SDK[part]||0)+1)%120)return;/* after repeated errors, retry about every 2 s instead of every frame */var T=null;try{T=tc.getTransform()}catch(x){}try{fn(a)}catch(e){try{if(T)tc.setTransform(T);tc.globalAlpha=1;tc.globalCompositeOperation='source-over';tc.filter='none';tc.shadowBlur=0}catch(x){}noteErr(part,e)}}
 /* GRAPHICS MEMORY: the 3D canvas is anti-aliased with a depth/stencil buffer and a kept copy, about 40 bytes a pixel. Drawn at up to 3x the screen
    up close it reached 3600 px a side (hundreds of MB) and the graphics card dropped the context. Keep it to about 4 million pixels and 2560 px a side. */
 function glCap(w,h){var px=[4.2e6,2.6e6,1.8e6,1.2e6][GLSAFE],side=[2560,2048,1800,1500][GLSAFE];return Math.min(1,Math.sqrt(px/Math.max(1,w*h)),side/Math.max(1,w,h))}/* lighter after each lost graphics context */
 function glInit(){try{var cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:GLSAFE<2,preserveDrawingBuffer:false,stencil:true,powerPreference:'high-performance'})/* laptops with two graphics chips: use the fast one */;if(!gl)throw new Error('no webgl2');/* no preserved buffer: the picture is copied out right after it's drawn, so a second full-size buffer would only waste graphics memory */
  var bin=atob(GLD.data),u8=new Uint8Array(bin.length),i,k;for(i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var dv=new DataView(u8.buffer),ni=dv.getUint32(0,true),o=4,H=[],NV=0,NF=0;
  for(k=0;k<ni;k++){var nv=dv.getUint16(o+4,true),nf=dv.getUint16(o+6,true);H.push(plH(0,k,[u8[o],u8[o+1],u8[o+2],u8[o+3],nv,nf]));NV+=nv;NF+=nf;o+=8}
  /* read every part, then clean up the perforated plates (plateFix) before building the buffers */
  var PV=[],PF=[];for(k=0;k<ni;k++){var h=H[k],vv=new Float32Array(h[4]*3);for(i=0;i<h[4]*3;i++){vv[i]=dv.getInt16(o,true)/GLD.q;o+=2}PV.push(vv)}
  for(k=0;k<ni;k++){var ff=new Uint16Array(H[k][5]*3);for(i=0;i<ff.length;i++){ff[i]=dv.getUint16(o,true);o+=2}PF.push(ff)}
  var PK=[0,0,0],seenPl={};for(k=0;k<ni;k++){var fx=plateFix(PV[k],PF[k]);if(!fx)continue;var key=fx.key;if(seenPl[key]){PV[k]=new Float32Array(0);PF[k]=new Uint16Array(0);H[k][4]=H[k][5]=0;continue}/* the same plate twice in the same place: keep one (they flickered against each other) */seenPl[key]=1;PV[k]=fx.V;PF[k]=fx.F;H[k][4]=fx.V.length/3;H[k][5]=fx.F.length/3;H[k].ax=fx.ax}
  NV=0;NF=0;for(k=0;k<ni;k++){NV+=H[k][4];NF+=H[k][5]}
  var pos=new Float32Array(NV*3),col=new Uint8Array(NV*4),idx=new Uint32Array(NF*3),vi=0;
  for(k=0;k<ni;k++){var h1=H[k],A1=h1.ax!=null&&!h1[0]?[158,161,164][h1.ax]:[0,255,94,98][h1[0]]||0;/* part flags: 1 turret, 2 lift middle stage, 3 lift top stage *//* a cleaned plate is marked (alpha .62/.63/.64 by which way it faces) so the shader draws its holes */for(i=0;i<h1[4];i++){pos[vi*3]=PV[k][i*3];pos[vi*3+1]=PV[k][i*3+1];pos[vi*3+2]=PV[k][i*3+2];col[vi*4]=h1[1];col[vi*4+1]=h1[2];col[vi*4+2]=h1[3];col[vi*4+3]=A1;vi++}}
  var fi=0,base=0,cum=[],GLP={7:1}/* the clear polycarbonate front plate */,PB=[];for(k=0;k<ni;k++){PB.push(base);base+=H[k][4]}
  for(k=0;k<ni;k++){if(GLP[k])continue;var h2=H[k];for(i=0;i<h2[5]*3;i++){idx[fi++]=PB[k]+PF[k][i]}cum.push(fi)}var GLI=fi;for(k in GLP){k=+k;if(k>=ni)continue;for(i=0;i<H[k][5]*3;i++){idx[fi++]=PB[k]+PF[k][i]}cum.push(fi)}
  var vs='#version 300 es\nprecision highp float;in vec3 aPos;in vec4 aCol;in vec4 aSp;uniform vec2 uSp;uniform vec4 uK0,uK1,uK2,uP;uniform vec2 uTC;uniform vec4 uWA,uWX;uniform float uWY;uniform vec2 uAP,uTC2;uniform vec3 uS1,uS2,uS3;uniform float uYo,uBlk,uTh2,uCat,uArm,uHood,uFlap,uFP,uW,uH,uSC,uRCX,uRCY,uAX,uAY,uKZ,uOX,uOY,uBW,uBH,uNear,uFar,uTh,uDy,uSh;uniform vec3 uLS,uPlt;out vec3 vP;out float vK;out vec3 vW;out vec3 vC;out float vD;'+
   'void main(){vec3 p=aPos;if(aSp.w>1.5){bool la=aSp.w<2.5;float sa=la?uSp.x:uSp.y*sign(aSp.z),cq=cos(sa),sq=sin(sa);if(la){float qx=p.x-aSp.x,qy=p.y-aSp.y;p.x=qx*cq-qy*sq+aSp.x;p.y=qx*sq+qy*cq+aSp.y;}else{float qx=p.x-aSp.x,qz=p.z-aSp.z;p.x=qx*cq-qz*sq+aSp.x;p.z=qx*sq+qz*cq+aSp.z;}}/* star wheels (28333): each spins about its own axle while the intake runs; aSp = its centre and 2 (axle across the robot) or 3 (upright) */vP=aPos;vK=(aCol.a>.61&&aCol.a<.648)?(aCol.a<.625?1.:(aCol.a<.637?2.:3.)):0.;if(aCol.a>.4&&aCol.a<.6){float c2=cos(uCat),s2=sin(uCat),qx=p.x-.038,qy=p.y-.345;p.x=qx*c2-qy*s2+.038;p.y=qx*s2+qy*c2+.345;}if(aCol.a>.015&&aCol.a<.145){int wi=aCol.a<.047?0:(aCol.a<.078?1:(aCol.a<.11?2:3));float wan=wi==0?uWA.x:(wi==1?uWA.y:(wi==2?uWA.z:uWA.w)),wcx=wi==0?uWX.x:(wi==1?uWX.y:(wi==2?uWX.z:uWX.w)),cw=cos(wan),sw=sin(wan),wx=p.x-wcx,wy=p.y-uWY;p.x=wx*cw-wy*sw+wcx;p.y=wx*sw+wy*cw+uWY;}if(aCol.a>.86&&aCol.a<.895){float c5=cos(uFlap),s5=sin(uFlap),fx=p.x-.074,fy=p.y-.548;p.x=fx*c5-fy*s5+.074;p.y=fx*s5+fy*c5+.548;}if(aCol.a>.65&&aCol.a<.895){float c4=cos(uHood),s4=sin(uHood),hx=p.x-.18,hy=p.y-.404;p.x=hx*c4-hy*s4+.18;p.y=hx*s4+hy*c4+.404;}if(aCol.a>.15&&aCol.a<.35){float c3=cos(uArm),s3=sin(uArm),ux=p.x-uAP.x,uy=p.y-uAP.y;p.x=ux*c3-uy*s3+uAP.x;p.y=ux*s3+uy*c3+uAP.y;}if(aCol.a>.9){float ct=cos(uTh),st=sin(uTh),dx=p.x-uTC.x,dz=p.z-uTC.y;float rx=dx*ct-dz*st,rz=dx*st+dz*ct;p.x=rx+uTC.x;p.z=rz+uTC.y;}if(aCol.a>.6&&aCol.a<.61){float c7=cos(uTh2),s7=sin(uTh2),ex=p.x-uTC2.x,ez=p.z-uTC2.y;p.x=ex*c7-ez*s7+uTC2.x;p.z=ex*s7+ez*c7+uTC2.y;}/* 22242: the second turret */vec3 SR=(aCol.a>.895&&aCol.a<.9)?uS1:((aCol.a>.145&&aCol.a<.15)?uS2:((aCol.a>.35&&aCol.a<.355)?uS3:vec3(0.)));if(SR.z!=0.){float c8=cos(SR.z),s8=sin(SR.z),sx=p.x-SR.x,sy=p.y-SR.y;p.x=sx*c8-sy*s8+SR.x;p.y=sx*s8+sy*c8+SR.y;}/* 22242: star wheels spin about their axles */p.y+=uDy*((aCol.a>.355&&aCol.a<.375)?.5:((aCol.a>.375&&aCol.a<.395)?1.:0.));if(aCol.a>.395&&aCol.a<.4){p.x+=uBlk*.053;p.y+=uBlk*.9986;}/* 11329: the shot blocker slides up its rails (they lean forward about 3 degrees) *//* the lift: the top stage moves the whole way, the middle stage half */'+
   'vec3 w=vec3(uP.z+p.x*uP.x+p.z*uP.y,p.y,uP.w-p.x*uP.y+p.z*uP.x);if(uSh>.5){w.x-=uLS.x*w.y/uLS.y;w.z-=uLS.z*w.y/uLS.y;w.y=.002;}w.y+=uYo;/* shadow pass: every point slides down along the light onto the floor */'+
   'float d=dot(uK0.xyz,w)+uK0.w,a=dot(uK1.xyz,w)+uK1.w,b=dot(uK2.xyz,w)+uK2.w;'+
   'float px=uAX+((a/d*uFP+uW*.5)*uSC-uRCX)*uKZ,py=uAY+((-b/d*uFP+uH*.5)*uSC-uRCY)*uKZ;vec2 ndc=vec2((px-uOX)/uBW*2.-1.,1.-(py-uOY)/uBH*2.);float zc=(d-uNear)/(uFar-uNear)*2.-1.;'+
   'gl_Position=vec4(ndc*d,zc*d,d);vW=w;vec3 c8=aCol.rgb*255.;vC=(abs(c8.r-1.)<.4&&abs(c8.g-2.)<.4&&abs(c8.b-3.)<.4)?uPlt:aCol.rgb;vD=d;}';
  var fsr='#version 300 es\nprecision highp float;in vec3 vP;in float vK;in vec3 vW;in vec3 vC;in float vD;uniform vec3 uCam,uL;uniform float uFog,uShade,uSh,uShA,uGl;out vec4 o;'+
   /* physically-based-ish lighting: colours are lit in linear space by a warm key light, a cool fill, a sky/floor ambient and a cool arena rim, with a contact shadow near the floor, then tone-mapped (ACES) back to the screen */
   'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}'+
   'void main(){if(uSh>.5){o=vec4(0.,0.,0.,uShA);return;}vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(uCam-vW);if(dot(n,V)<0.)n=-n;vec3 bc=pow(min(vC*1.75,1.),vec3(1.12));vec3 al=pow(bc,vec3(2.2)),c;'+
   /* a rebuilt perforated plate: a grid of 4 mm holes 8 mm apart (like goBILDA/REV plates), fading to an even grey when they get too small to see */
   'if(vK>.5){vec2 uv=(vK<1.5?vP.yz:(vK<2.5?vP.zx:vP.xy))/.008;vec2 g=fract(uv)-.5;float dd=length(g),px=length(fwidth(uv)),k=1.-smoothstep(.24-px,.24+px,dd);k=mix(k,.18,clamp(px*1.6-.4,0.,1.));al*=1.-.82*k;}'+
   'vec3 L=normalize(uL),F=normalize(vec3(-L.x,.45,-L.z)),Hh=normalize(L+V);float hq=uShade>.5?1.:0.,nl=max(dot(n,L),0.),nf=max(dot(n,F),0.),nv=max(dot(n,V),0.),nh=max(dot(n,Hh),0.);'+
   'float ao=mix(.5,1.,smoothstep(0.,.16,vW.y))*mix(.8,1.,n.y*.5+.5);/* parts close to the floor and facing down get less light */'+
   'vec3 amb=mix(vec3(.10,.09,.11),vec3(.20,.22,.32),n.y*.5+.5)*ao;vec3 key=vec3(1.0,.95,.85)*nl*1.2*mix(.8,1.,ao),fil=vec3(.30,.36,.60)*nf*.25*ao;'+
   'float fr=.04+.96*pow(1.-nv,5.),gl2=mix(18.,70.,hq),sp=pow(nh,gl2)*(gl2+8.)/25.*nl*mix(.10,.16,hq)*(1.+fr*3.);vec3 rim=vec3(.45,.55,1.)*pow(1.-nv,3.)*mix(.06,.14,hq)*ao;'+
   'vec3 lc=al*(amb+key+fil)+sp*vec3(1.,.97,.92)+rim;c=pow(aces(lc*1.05),vec3(1./2.2));'+
   'float f=uFog*clamp((vD-3.5)/7.,0.,.75);c=mix(c,vec3(26.,31.,52.)/255.,f);if(uGl>0.){float ga=uGl+(1.-uGl)*.7*pow(1.-abs(dot(n,V)),3.);c=mix(c,vec3(.62,.74,.86),.35);o=vec4(c*ga,ga);return;}o=vec4(c,1.);}';/* uGl>0: clear polycarbonate, see-through (more opaque at grazing angles, like real plastic sheet) */
  function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
  var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fsr));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);var l1=gl.getAttribLocation(pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);
  var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.STATIC_DRAW);var l2=gl.getAttribLocation(pr,'aCol');gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);
  var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);
  var U={};['uK0','uK1','uK2','uP','uFP','uW','uH','uSC','uRCX','uRCY','uAX','uAY','uKZ','uOX','uOY','uBW','uBH','uNear','uFar','uTh','uDy','uCam','uL','uFog','uTC','uCat','uArm','uHood','uFlap','uWA','uWX','uWY','uAP','uShade','uSh','uLS','uShA','uGl','uTh2','uTC2','uS1','uS2','uS3','uBlk','uYo','uSp','uPlt'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
  GLS={gl:gl,cv:cv,pr:pr,vao:vao,U:U,n:NF*3,cum:cum,gli:GLI,GW:0,GH:0};cv.addEventListener('webglcontextlost',function(){/* not kept for a restore: a fresh context is made instead, so lost ones don't pile up (Chrome drops the oldest past ~16) */GLS=null;FGL=null;var now=Date.now(),L=window.BB_GLLT=(window.BB_GLLT||[]).filter(function(t){return now-t<120000});L.push(now);window.BB_GLLOST=(window.BB_GLLOST||0)+1;GLSAFE=Math.min(3,GLSAFE+1);/* each loss: rebuild lighter (smaller picture, then no antialiasing) so the graphics card has room */if(L.length>3){GLOK=false;GLRT=now+20000;window.BB_GLLT=[]}else GLOK=null;/* 4 losses inside 2 minutes: flat pictures for 20 seconds, then the 3D comes back on its own (never switched off for good) */try{console.warn('[Bubblotics Sim] 3D graphics context lost ('+window.BB_GLLOST+'), rebuilding at a lighter level '+GLSAFE)}catch(x){}},false);GLOK=true}catch(e){GLOK=false;GLS=null;GLRT=Date.now()+15000;/* tried again later: after a graphics reset Chrome can refuse WebGL for a while */try{console.warn('3D CAD model needs WebGL2:',e&&e.message)}catch(x){}}}
 /* 35858's RAMP in the 3D view: the same shape as rampBar() (two arms cut from the CAD outline, and the plate across the tip), but drawn by the graphics card
    after the robot, with its depth, so the robot's plates hide whatever is behind them and it is lit like the rest of the model.
    The arms are flat outlines with holes, filled with the stencil trick: each outline is drawn as a fan that flips a stencil bit (only where it is not hidden),
    then the arm's colour goes wherever the bit ended up set. */
 var GLRD=false;
 function glRamp(S,gl,U){if(typeof RMPB==='undefined'||!RMPB.length)return false;
  if(!S.rv){S.rv=gl.createVertexArray();gl.bindVertexArray(S.rv);S.rb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,S.rb);var lp=gl.getAttribLocation(S.pr,'aPos'),lc=gl.getAttribLocation(S.pr,'aCol');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(lc);gl.vertexAttribPointer(lc,4,gl.UNSIGNED_BYTE,true,16,12);gl.bindVertexArray(null)}
  var ang=(RMS.a+9*Math.sin(Math.PI*Math.min(1,Math.max(0,RMS.kt/.18))))*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),hx=RMPH[0]-RMPO,hy=RMPH[1]+RMPY,V=[];
  function T(rx,ry,rz){rx-=RMPO;ry+=RMPY;var dx=rx-hx,dy=ry-hy;return[hx+dx*ca-dy*sa,hy+dx*sa+dy*ca,rz]}
  function add(p){V.push(p)}
  /* the plate across the tip: a box */
  var x0=.352,x1=.417,y0=.006,y1=.027,zb=.213,c8=[[x0,y0,-zb],[x1,y0,-zb],[x1,y1,-zb],[x0,y1,-zb],[x0,y0,zb],[x1,y0,zb],[x1,y1,zb],[x0,y1,zb]].map(function(c){return T(c[0],c[1],c[2])});
  [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]].forEach(function(f){add(c8[f[0]]);add(c8[f[1]]);add(c8[f[2]]);add(c8[f[0]]);add(c8[f[2]]);add(c8[f[3]])});
  /* the two arms: fans of every outline, then a rectangle over the whole arm */
  var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;RMPB.forEach(function(c){c.forEach(function(pt){if(pt[0]<mnx)mnx=pt[0];if(pt[0]>mxx)mxx=pt[0];if(pt[1]<mny)mny=pt[1];if(pt[1]>mxy)mxy=pt[1]})});
  var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),arms=[-.214,.214].map(function(z){var f0=V.length;RMPB.forEach(function(c){for(var i=1;i+1<c.length;i++){add(T(c[0][0],c[0][1],z));add(T(c[i][0],c[i][1],z));add(T(c[i+1][0],c[i+1][1],z))}});var f1=V.length;
   var a=T(mnx,mny,z),b=T(mxx,mny,z),c2=T(mxx,mxy,z),d=T(mnx,mxy,z);add(a);add(b);add(c2);add(a);add(c2);add(d);
   var m=T((mnx+mxx)/2,(mny+mxy)/2,z);return{f0:f0,fn:f1-f0,q0:f1,dep:adep([KS.x+m[0]*cs+m[2]*sn,m[1],KS.z-m[0]*sn+m[2]*cs])}});
  arms.sort(function(a,b){return b.dep-a.dep});/* the far arm first */
  var buf=new ArrayBuffer(V.length*16),F=new Float32Array(buf),B=new Uint8Array(buf);for(var i=0;i<V.length;i++){F[i*4]=V[i][0];F[i*4+1]=V[i][1];F[i*4+2]=V[i][2];B[i*16+12]=50;B[i*16+13]=106;B[i*16+14]=103;B[i*16+15]=0}/* the ramp's teal (the shader brightens colours by 1.75) */
  gl.bindVertexArray(S.rv);gl.bindBuffer(gl.ARRAY_BUFFER,S.rb);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.DYNAMIC_DRAW);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.drawArrays(gl.TRIANGLES,0,36);
  gl.clear(gl.STENCIL_BUFFER_BIT);gl.enable(gl.STENCIL_TEST);
  arms.forEach(function(A){gl.colorMask(false,false,false,false);gl.depthMask(false);gl.enable(gl.DEPTH_TEST);gl.stencilFunc(gl.ALWAYS,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INVERT);gl.drawArrays(gl.TRIANGLES,A.f0,A.fn);
   gl.colorMask(true,true,true,true);gl.disable(gl.DEPTH_TEST);gl.stencilFunc(gl.EQUAL,1,1);gl.stencilOp(gl.ZERO,gl.ZERO,gl.ZERO);gl.drawArrays(gl.TRIANGLES,A.q0,6)});
  gl.disable(gl.STENCIL_TEST);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.bindVertexArray(null);return true}
 
 /* THE FIELD IN REAL 3D: the field CAD drawn with the same WebGL renderer as the robots (lighting, shading, a depth buffer), instead of flat 2D triangles.
    Field parts that come one after another in the far-to-near drawing order are drawn together in one pass and laid into the picture,
    so robots and balls still sit in front of or behind them correctly. The hive's swinging parts, and everything when WebGL is missing, use the 2D drawing. */
 var FGL=null,FGQ=[];
 function fgInit(){if(FGL!==null)return FGL;FGL=false;try{if(GLOK===false)return FGL;if(GLOK===null)glInit();if(!GLOK)return FGL;var S=GLS,gl=S.gl,nv=FM.VX.length/3,col=new Uint8Array(nv*4),i;
   FM.M.forEach(function(m){for(i=m.v0;i<m.v0+m.nv;i++){col[i*4]=m.col[0];col[i*4+1]=m.col[1];col[i*4+2]=m.col[2];col[i*4+3]=0}});
   var vao=gl.createVertexArray();gl.bindVertexArray(vao);function bf(t,d){var b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW)}
   bf(gl.ARRAY_BUFFER,new Float32Array(FM.VX));var l1=gl.getAttribLocation(S.pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);
   bf(gl.ARRAY_BUFFER,col);var l2=gl.getAttribLocation(S.pr,'aCol');gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);
   bf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(FM.FI));gl.bindVertexArray(null);FGL={vao:vao}}catch(e){FGL=false}return FGL}
 function fgQueue(k){var m=FM.M[k];if(m.arm||!window.BB_FIELD3D||QL>0||!fgInit()){fgFlush();drawChunk(k);return}FGQ.push(k)}
 function fgFlush(){if(!FGQ.length)return;var Q=FGQ;FGQ=[];var F=fgInit();if(!F){Q.forEach(drawChunk);return}
  var S=GLS,gl=S.gl,U=S.U,q=[0,0,0],x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,full=false;
  for(var j=0;j<Q.length&&!full;j++){var m=FM.M[Q[j]],r=m.r+.01;for(var a=0;a<8;a++){pj(m.cx+(a&1?r:-r),m.cy+(a&2?r:-r),m.cz+(a&4?r:-r),q);if(q[0]<NEAR+.02){full=true;break}if(q[1]<x0)x0=q[1];if(q[1]>x1)x1=q[1];if(q[2]<y0)y0=q[2];if(q[2]>y1)y1=q[2]}}
  if(full){x0=0;y0=0;x1=w;y1=h}x0=Math.max(0,Math.floor(x0-2));y0=Math.max(0,Math.floor(y0-2));x1=Math.min(w,Math.ceil(x1+2));y1=Math.min(h,Math.ceil(y1+2));if(x1<=x0||y1<=y0)return;
  var bw=x1-x0,bh=y1-y0,FK=Math.min(dpr,3600/Math.max(bw,bh,1));FK*=glCap(bw*FK,bh*FK);var PW=Math.ceil(bw*FK),PH=Math.ceil(bh*FK);
  if(S.GW<PW||S.GH<PH){S.GW=Math.max(S.GW,Math.ceil(PW/64)*64);S.GH=Math.max(S.GH,Math.ceil(PH/64)*64);S.cv.width=S.GW;S.cv.height=S.GH}
  gl.viewport(0,0,PW,PH);gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.useProgram(S.pr);
  gl.uniform4fv(U.uK0,CAMW.k0);gl.uniform4fv(U.uK1,CAMW.k1);gl.uniform4fv(U.uK2,CAMW.k2);gl.uniform4f(U.uP,1,0,0,0);gl.uniform1f(U.uYo,0);gl.uniform1f(U.uFP,CH.fp);gl.uniform1f(U.uW,CH.W);gl.uniform1f(U.uH,CH.H);gl.uniform1f(U.uSC,CAMW.sc);gl.uniform1f(U.uRCX,RCX);gl.uniform1f(U.uRCY,RCY);gl.uniform1f(U.uAX,AX);gl.uniform1f(U.uAY,AY);gl.uniform1f(U.uKZ,KZ);
  gl.uniform1f(U.uOX,x0);gl.uniform1f(U.uOY,y0);gl.uniform1f(U.uBW,bw);gl.uniform1f(U.uBH,bh);gl.uniform1f(U.uNear,NEAR);gl.uniform1f(U.uFar,24);
  gl.uniform1f(U.uTh,0);gl.uniform2f(U.uTC,0,0);gl.uniform1f(U.uTh2,0);gl.uniform2f(U.uSp,0,0);gl.uniform3f(U.uS1,0,0,0);gl.uniform3f(U.uS2,0,0,0);gl.uniform3f(U.uS3,0,0,0);gl.uniform1f(U.uDy,0);gl.uniform1f(U.uBlk,0);gl.uniform1f(U.uCat,0);gl.uniform1f(U.uArm,0);gl.uniform1f(U.uFlap,0);gl.uniform4f(U.uWA,0,0,0,0);gl.uniform1f(U.uHood,0);gl.uniform1f(U.uSh,0);gl.uniform1f(U.uGl,0);
  gl.uniform3f(U.uCam,CAMW.x,CAMW.y,CAMW.z);gl.uniform3f(U.uL,LDIR[0],LDIR[1],LDIR[2]);gl.uniform1f(U.uFog,CAMI===2?0:1);gl.uniform1f(U.uShade,window.BB_SHADE?1:0);
  gl.bindVertexArray(F.vao);var TR=[];Q.forEach(function(k){var m=FM.M[k];if(m.a<1){TR.push(m);return}gl.drawElements(gl.TRIANGLES,m.nf*3,gl.UNSIGNED_INT,m.f0*12)});
  if(TR.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);TR.forEach(function(m){gl.uniform1f(U.uGl,Math.max(.12,Math.min(.6,m.a)));gl.drawElements(gl.TRIANGLES,m.nf*3,gl.UNSIGNED_INT,m.f0*12)});gl.uniform1f(U.uGl,0);gl.depthMask(true);gl.disable(gl.BLEND)}
  gl.bindVertexArray(null);tc.drawImage(S.cv,0,S.GH-PH,PW,PH,x0,y0,bw,bh)}
 var GLYO=0;/* the floor height a robot stands on (0 = the main field; the other fields in the hall are lower) */
/* drawn-on number plates for the robots whose CAD has none: a plate on each side in the alliance colour with the team number in white */var PLP={1:{n:"35857",z:.218,x:[-.12,.12],y:[.03,.1]},2:{n:"118",z:.226,x:[-.11,.11],y:[.05,.12]},3:{n:"36077",z:.215,x:[-.12,.12],y:[.03,.1]},8:{n:"22261",z:.209,x:[-.07,.15],y:[.016,.078]}};
 function plGeo(gl,S,m){S.plg=S.plg||{};if(S.plg[m]!==undefined)return S.plg[m];S.plg[m]=null;var P=PLP[m];if(!P)return null;var V=[],C=[],I=[];
  function q4(a,b,c,d,col){var n=V.length/3;[a,b,c,d].forEach(function(p){V.push(p[0],p[1],p[2]);C.push(col[0],col[1],col[2],0)});I.push(n,n+1,n+2,n,n+2,n+3)}
  var SEG={0:"abcdef",1:"bc",2:"abged",3:"abgcd",4:"fgbc",5:"afgcd",6:"afgedc",7:"abc",8:"abcdefg",9:"abcdfg"},x0=P.x[0],x1=P.x[1],y0=P.y[0],y1=P.y[1],ph=y1-y0,dh=ph*.66,dw=dh*.52,t=dh*.15,gap=dw*.38,L=P.n.length,tw=L*dw+(L-1)*gap,PL=[1,2,3],WH=[245,245,245];
  [1,-1].forEach(function(sd){var z=sd*P.z,zt=sd*(P.z+.0015);/* sd=1: the right side; each side reads left to right when you face it */
   function X(u){return sd>0?u:-u}/* along the text */
   q4([X(x0),y0,z],[X(x1),y0,z],[X(x1),y1,z],[X(x0),y1,z],PL);
   var ux=-tw/2,by=y0+(ph-dh)/2;for(var c=0;c<L;c++){var sg=SEG[P.n[c]],R=function(a0,b0,a1,b1){q4([X(ux+a0),by+b0,zt],[X(ux+a1),by+b0,zt],[X(ux+a1),by+b1,zt],[X(ux+a0),by+b1,zt],WH)};
    if(sg.indexOf("a")>=0)R(0,dh-t,dw,dh);if(sg.indexOf("g")>=0)R(0,dh/2-t/2,dw,dh/2+t/2);if(sg.indexOf("d")>=0)R(0,0,dw,t);
    if(sg.indexOf("f")>=0)R(0,dh/2,t,dh);if(sg.indexOf("b")>=0)R(dw-t,dh/2,dw,dh);if(sg.indexOf("e")>=0)R(0,0,t,dh/2);if(sg.indexOf("c")>=0)R(dw-t,0,dw,dh/2);ux+=dw+gap}});
  var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);var l1=gl.getAttribLocation(S.pr,"aPos");gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);
  var b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(C),gl.STATIC_DRAW);var l2=gl.getAttribLocation(S.pr,"aCol");gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);
  var ls=gl.getAttribLocation(S.pr,"aSp");if(ls>=0){gl.disableVertexAttribArray(ls)}var b3=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b3);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);
  return S.plg[m]={vao:vao,n:I.length,ls:ls}}
 function plDraw(gl,S,m){if(!PLP[m])return;try{var g=plGeo(gl,S,m);if(!g)return;if(g.ls>=0)gl.vertexAttrib4f(g.ls,0,0,0,0);gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(null)}catch(e){}}
 function aiGL(r){GLRD=false;if(GLOK===false)return false;if(GLOK===null)glInit();if(!GLOK)return false;
  var S=GLS,gl=S.gl,U=S.U,K=r.KS,cs=Math.cos(K.psi),sn=Math.sin(K.psi),q=[0,0,0],q0d=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,X=r.model===1?[-.215,.215]:r.model===2?[-.23,.23]:r.model===3?[-.2,.37]:r.model===4?[-.2,.28]:r.model===5?[-.19,.39]:r.model===6?[-.18,.25]:r.model===7?[-.17,.28]:r.model===8?[-.17,.33]:r.model===9?[-.2,.44]/* room for the flower arms folded down in front */:r.model===10?[-.21,.42]/* 39607: room for the flower arms folded down in front */:r.model===11?[-.26,.33]/* 19450: the battery behind, the intake folded up in front */:[-.21,.47],Y=r.model===1?[0,.32]:r.model===2?[0,.62]:r.model===3?[0,.25]:r.model===4?[0,.76]/* 11329: room for the shot blocker raised to 29 in */:r.model===5?[0,.47]:r.model===6?[0,.42]:r.model===7?[0,.36]:r.model===8?[0,.27]:r.model===9?[0,.33]:r.model===10?[0,.4]:r.model===11?[0,.42]:[0,.85],Z=r.model===2?[-.23,.23]:[-.22,.22];/* the box the robot is drawn in, with room for parts that move out of it (raised arms, the flower mechanism, extended intakes): a part outside it was cut off */X=[X[0]-.12,X[1]+.12];Y=[Y[0]-.02,Y[1]+.3];Z=[Z[0]-.08,Z[1]+.08];var MS=(r.model===1?glM2():r.model===2?glM3():r.model===3?glM4():r.model===4?glM5():r.model===5?glM6():r.model===6?glM7():r.model===7?glM8():r.model===8?glM9():r.model===9?glM10():r.model===10?glM11():r.model===11?glM12():null)||S;
  var nearB=false;for(var a=0;a<8;a++){var lx=X[a&1],ly=Y[(a>>1)&1],lz=Z[(a>>2)&1];pj(K.x+lx*cs+lz*sn,ly+GLYO,K.z-lx*sn+lz*cs,q);if(q[0]<NEAR+.05){nearB=true;q0d+=Math.max(q[0],NEAR)/8;continue}q0d+=q[0]/8;if(q[1]<x0)x0=q[1];if(q[1]>x1)x1=q[1];if(q[2]<y0)y0=q[2];if(q[2]>y1)y1=q[2];
   pj(K.x+lx*cs+lz*sn-SLD[0]*(ly/SLD[1]+.12),GLYO,K.z-lx*sn+lz*cs-SLD[2]*(ly/SLD[1]+.12),q);if(q[0]>NEAR+.05){if(q[1]<x0)x0=q[1];if(q[1]>x1)x1=q[1];if(q[2]<y0)y0=q[2];if(q[2]>y1)y1=q[2]}}/* the box also takes in where the robot's shadow falls */
  if(nearB){x0=0;y0=0;x1=w;y1=h}/* part of the robot is behind the camera: draw it over the whole picture, the graphics card cuts it at the camera */x0=Math.max(0,Math.floor(x0-8));y0=Math.max(0,Math.floor(y0-8));x1=Math.min(w,Math.ceil(x1+8));y1=Math.min(h,Math.ceil(y1+8));if(x1<=x0||y1<=y0)return true;
  var me=!ROB0||r===ROB0,bw=x1-x0,bh=y1-y0,SS=Math.min(me?Math.max(1,Math.min(GLSAFE?2:3,3000/Math.max(bw*dpr,bh*dpr,1))):1,3600/Math.max(bw*dpr,bh*dpr,1));SS*=glCap(bw*dpr*SS,bh*dpr*SS);var PW=Math.ceil(bw*dpr*SS),PH=Math.ceil(bh*dpr*SS);/* your own robot is drawn at up to three times the screen resolution and scaled down, for clean edges */
  if(S.GW<PW||S.GH<PH){S.GW=Math.max(S.GW,Math.ceil(PW/64)*64);S.GH=Math.max(S.GH,Math.ceil(PH/64)*64);S.cv.width=S.GW;S.cv.height=S.GH}
  gl.viewport(0,0,PW,PH);gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(S.pr);
  gl.uniform4fv(U.uK0,CAMW.k0);gl.uniform4fv(U.uK1,CAMW.k1);gl.uniform4fv(U.uK2,CAMW.k2);gl.uniform4f(U.uP,cs,sn,K.x,K.z);if(U.uYo)gl.uniform1f(U.uYo,GLYO);if(U.uPlt){var pc=PLTC[r.team==='r'?'r':'b'];gl.uniform3f(U.uPlt,pc[0],pc[1],pc[2])}
  gl.uniform1f(U.uFP,CH.fp);gl.uniform1f(U.uW,CH.W);gl.uniform1f(U.uH,CH.H);gl.uniform1f(U.uSC,CAMW.sc);gl.uniform1f(U.uRCX,RCX);gl.uniform1f(U.uRCY,RCY);gl.uniform1f(U.uAX,AX);gl.uniform1f(U.uAY,AY);gl.uniform1f(U.uKZ,KZ);
  gl.uniform1f(U.uOX,x0);gl.uniform1f(U.uOY,y0);gl.uniform1f(U.uBW,bw);gl.uniform1f(U.uBH,bh);gl.uniform1f(U.uNear,NEAR);gl.uniform1f(U.uFar,24);gl.uniform1f(U.uTh,MS===S?TS.th:r.model===3?TS.th+YOFF-SNT0:r.model===4?TS.th+YOFF-SNT5:r.model===5?TS.th+YOFF-A5:r.model===6||r.model===7?TS.th+YOFF:r.model===9?TS.th+YOFF-Math.PI/2/* 12808: in the CAD its shooter faces right */:r.model===11?TS.th+YOFF-SHO19/* 19450: the way its shooter faces in the CAD */:TS.th+YOFF);gl.uniform2f(U.uTC,MS===S?-.0207:r.model===3?.002:r.model===4?.008:r.model===5?AX5[0][0]:r.model===6?AX7[0]:r.model===7?AX8[0]:r.model===9?AX12[0]:r.model===11?AX19[0]:-.0165,r.model===4?.001:r.model===5?AX5[0][1]:r.model===6?AX7[1]:r.model===7?AX8[1]:r.model===9?AX12[1]:r.model===11?AX19[1]:0);gl.uniform1f(U.uTh2,r.model===5&&TS.t2?TS.t2.rel:0);var sp8=r.model===7?((r.IN||IN).ang||0):0;gl.uniform2f(U.uSp,-sp8*.6,sp8*.5);/* 28333's star wheels turn with the intake */gl.uniform2f(U.uTC2,AX5[1][0],AX5[1][1]);var SA=r.model===5?starAng():0;gl.uniform3f(U.uS1,.2748,.1342,SA);gl.uniform3f(U.uS2,.1567,.1885,SA);gl.uniform3f(U.uS3,.0081,.1721,SA*1.2);;gl.uniform1f(U.uDy,MS===S?liftDy():0);if(U.uBlk)gl.uniform1f(U.uBlk,r.model===4?blkUp(r):0);gl.uniform1f(U.uCat,r.model===2?catAng():0);gl.uniform1f(U.uArm,r.model===2?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return -1.2*(1-e)})():r.model===3?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return 1.95*e})():r.model===4?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return -1.0*(1-e)})():r.model===6?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return -1.74*(1-e)})():r.model===7?0/* 28333: no flower arm; its big star wheels stay flat and the flower works through the intake */:r.model===8?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return 1.9*e})()/* 22261: the arms are down in the CAD (regular intake); in flower mode (T) they fold up about their top end */:r.model===5?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return 1.75*e})():r.model===9?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return -2.72*(1-e)})():r.model===11?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return FL19*(1-e)})()/* 19450: the pollen pusher tips forward about the hex shafts its arms ride on (the CAD's pivot) */ /* 12808: the flower arms are up in the CAD; in flower mode (T) they swing forward and down about the hex hole at the arms' bottom end (the CAD's pivot, fixed) until they are 3.5 cm above the floor */:r.model===10?(function(){var e=Math.max(0,Math.min(1,RMS.a/104.6));e=e*e*(3-2*e);return -3.54*(1-e)})()/* 39607: the flower arms lie back over the robot in the CAD; in flower mode (T) they fold over the front and down about the servo pinion until the pink bar is just above the floor */:0);/* 22242: the flower arm is down in the CAD; it folds up about 100 degrees round its servo gear when not in use */gl.uniform2f(U.uAP,r.model===3?.192:r.model===4?.182:r.model===6?.179:r.model===7?.155:r.model===8?.09:r.model===5?.157:r.model===9?.2479:r.model===10?.2304:r.model===11?.1942:.191,r.model===3?.132:r.model===4?.014:r.model===6?.087:r.model===7?.024:r.model===8?.145:r.model===5?.189:r.model===9?.1235:r.model===10?.1568:r.model===11?.1235:.038);/* 19705: its flower ramp (two truss arms and the box across their tops) swings forward and down about 100 degrees until the box is just above the floor, like 35858's *//* 11329: the flower bar swings forward and down about its pivot until the carbon rod lies just above the floor *//* 36077: the flower intake swings up round its servo gears when the ramp is up, and down to the floor when it's down */gl.uniform1f(U.uFlap,r.model===2?flapAng():0);var WA=r.KS.wa||[0,0,0,0];gl.uniform4f(U.uWA,WA[0],WA[1],WA[2],WA[3]);if(r.model===2){gl.uniform4f(U.uWX,.079,.079,-.168,-.168);gl.uniform1f(U.uWY,.05)}else if(r.model===3){gl.uniform4f(U.uWX,.143,.143,-.143,-.143);gl.uniform1f(U.uWY,.038)}else if(r.model===4){gl.uniform4f(U.uWX,.131,.131,-.131,-.131);gl.uniform1f(U.uWY,.05)}else if(r.model===5){gl.uniform4f(U.uWX,.1466,.1466,-.1134,-.1134);gl.uniform1f(U.uWY,.052)}else if(r.model===6){gl.uniform4f(U.uWX,.1133,.1133,-.1107,-.1107);gl.uniform1f(U.uWY,.053)}else if(r.model===7){gl.uniform4f(U.uWX,.1046,.1018,-.1023,-.105);gl.uniform1f(U.uWY,.052)}else if(r.model===8){gl.uniform4f(U.uWX,.109,.109,-.107,-.107);gl.uniform1f(U.uWY,.052)}else if(r.model===9){gl.uniform4f(U.uWX,.1272,.1272,-.1272,-.1272);gl.uniform1f(U.uWY,.052)}else if(r.model===10){gl.uniform4f(U.uWX,.129,.129,-.129,-.129);gl.uniform1f(U.uWY,.052)}else if(r.model===11){gl.uniform4f(U.uWX,.0977,.0977,-.0977,-.0977);gl.uniform1f(U.uWY,.0518)}else{gl.uniform4f(U.uWX,0,0,-.124,-.124);gl.uniform1f(U.uWY,.052)}gl.uniform1f(U.uHood,r.model===2?hoodAng():0);
  gl.uniform3f(U.uCam,CAMW.x,CAMW.y,CAMW.z);gl.uniform3f(U.uL,LDIR[0],LDIR[1],LDIR[2]);gl.uniform1f(U.uFog,CAMI===2?0:1);gl.uniform1f(U.uShade,window.BB_SHADE?1:0);
  var dl0=CAMI===2?2:q0d,tgt=(MS!==S||me||RDET>=1)?MS.n:MS.n*(dl0>4.5?.45:dl0>2.8?.7:1)/* every robot gets every part of its CAD (the flywheel, motor and camera on 35858's turret too); only the Low detail setting trims far-away 35858s */,lo=0,hi=MS.cum.length-1;while(lo<hi){var mid=(lo+hi)>>1;if(MS.cum[mid]<tgt)lo=mid+1;else hi=mid}
  if(!GLYO&&CFG.camBtn)try{glOccl(gl,U,K)}catch(e){}/* the field parts around it go into the depth first */
  gl.bindVertexArray(MS.vao);
  /* THE SHADOW: the robot's real shape flattened onto the floor along the light. A few copies with the light moved slightly give it a soft edge; the stencil makes every copy darken each pixel only once */
  var shN=QL>=1?1:window.BB_SHADE?4:3,shA=1-Math.pow(1-.5,1/shN),slo=0,shi=MS.cum.length-1,stg=tgt*.45;while(slo<shi){var smid=(slo+shi)>>1;if(MS.cum[smid]<stg)slo=smid+1;else shi=smid}
  gl.uniform1f(U.uSh,1);gl.uniform1f(U.uShA,shA);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);/* depth on: a field part in front hides the shadow too */gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  for(var sp=0;sp<shN;sp++){var jx=shN>1?(sp/(shN-1)-.5)*.16:0,jz=shN>1?((sp*7)%shN/(shN-1)-.5)*.12:0;gl.uniform3f(U.uLS,SLD[0]+jx,SLD[1],SLD[2]+jz);if(sp)gl.clear(gl.STENCIL_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,MS.cum[slo],gl.UNSIGNED_INT,0)}
  gl.uniform1f(U.uSh,0);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  var GLI=MS===S?S.gli:MS.gl;if(GLI!=null&&MS.cum[lo]>GLI){gl.drawElements(gl.TRIANGLES,GLI,gl.UNSIGNED_INT,0);/* then the clear polycarbonate plates, blended over what's behind them */gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.uGl,.22);gl.drawElements(gl.TRIANGLES,MS.cum[lo]-GLI,gl.UNSIGNED_INT,GLI*4);gl.uniform1f(U.uGl,0);gl.depthMask(true);gl.disable(gl.BLEND)}else gl.drawElements(gl.TRIANGLES,MS.cum[lo],gl.UNSIGNED_INT,0);gl.bindVertexArray(null);plDraw(gl,S,r.model||0);   GLDONE=false;if(GLBALLS&&GLBALLS.length){try{glBalls(gl,U,GLBALLS,K);GLDONE=true}catch(e){}}/* balls held inside the robot: 3D, so its walls hide them */   if(MS===S&&!r.model){gl.uniform1f(U.uDy,0);GLRD=glRamp(S,gl,U)}/* 35858's ramp: drawn with the robot, so the robot hides the parts behind it */
  tc.drawImage(S.cv,0,S.GH-PH,PW,PH,x0,y0,bw,bh);return true}
 
function aiLabel(r){return;var q=[0,0,0];pj(KS.x,.62,KS.z,q);if(q[0]>NEAR){var st=NET.view?(r.netLab||''):(r.remote&&NET.host)?(r.rname||'PLAYER').toUpperCase():(r.blkT>0)?'BLOCKED A SHOT!':(r.ai.state==='recover'?'STUCK!':r.ai.state.toUpperCase()),txt=r.name+' \u00b7 '+['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'][r.model||0]+' \u00b7 '+st;tc.save();tc.font='700 12px ui-monospace,monospace';tc.textAlign='center';var tw=tc.measureText(txt).width+12;tc.fillStyle='rgba(8,12,28,.72)';tc.fillRect(q[1]-tw/2,q[2]-14,tw,18);tc.fillStyle=r.ai.state==='recover'?'#ff7a6a':(r.team==='r'?'#ffc0c0':'#cfe0ff');tc.fillText(txt,q[1],q[2]);tc.restore()}}
 function aiDraw(sc,i){var r=AIR[i];setCtx(r);try{drawRobotTop(sc)}finally{}aiLabel(r);setCtx(ROB0)}
 var aiStT=0;function aiStatus(){var t=AIR.map(function(r){var a=r.ai;return r.name+': '+(a.state==='recover'?'STUCK, backing out':a.state)+' \u00b7 '+(r.IN.stored.length+r.IN.CAP.length)+' balls \u00b7 stuck '+a.stuckCount+'\u00d7'}).join('   |   ');return t}
 function intakeStep(dt,cs,sn){brkStep();/* G407 over-possession and G408 opponent nectar: only after 3 seconds of holding (or a shot, see ruleShot) */if(IN.stored.length+IN.CAP.length<=4||mdl()===5){IN.op5=0;IN.opT=0}else if(SB.run&&!SB.over){IN.opT=(IN.opT||0)+dt;if(IN.opT>=3&&foulOK(CURR,'G407'))sbFoul(CURT==='b'?'r':'b',20,'G407 CONTROLLING '+(IN.stored.length+IN.CAP.length)+' BALLS FOR 3 S',CURR)}var onx=IN.stored.concat(IN.CAP).some(function(x){return x.c!=='y'&&x.c!==CURT});if(onx&&SB.run&&!SB.over){IN.g408h=(IN.g408h||0)+dt;if(IN.g408h>=3&&!IN.g408f){IN.g408f=1;g408hit('HELD OPPONENT NECTAR 3 S')}}else{IN.g408h=0;IN.g408f=0}if(IN.armT!=null)IN.armT+=dt;if(IN.fmt>0)IN.fmt-=dt;if(IN.dep){IN.dep=0;ebStartAlign(cs,sn)}if(IN.fal){IN.fal.t+=dt;var ae=ebAlignErr(),push=[ROB0].concat(AIR).some(function(o){return o&&o.KS!==KS&&Math.hypot(o.KS.x-KS.x,o.KS.z-KS.z)<.6});if(push){IN.fal=null;IN.fmsg='PUSHED! AUTO-ALIGN GAVE UP';IN.fmt=1.4;flowerDeposit(cs,sn)}else if((Math.hypot(ae.rx,ae.rz)<.012&&Math.abs(ae.dh)<.04)||IN.fal.t>3){IN.fal=null;flowerDeposit(cs,sn)}}depStep(dt,cs,sn);
  var on=(KEYS.shift||RMS.dep||((CURR===0&&window.BB_AS&&!(AUTO.on&&!AUTO.done))&&BB_AS.ain&&!IN.full&&!(mdl()!==1&&mdl()!==7&&RMS.a<52)))&&!LOCK()?1:0;/* assist: auto intake */IN.sp=on?1:Math.max(0,IN.sp-dt*3);IN.ang+=IN.sp*dt*22;
  IN.full=(mdl()===5?!room5({c:'y'}):IN.stored.length+IN.CAP.length>=IN.MAX)?1:0;
  /* Q: let the last ball out of the front again */
  if(KEYS.q&&!IN.qd){IN.qd=1;if(IN.stored.length){var eb=IN.stored.pop();eb.in=false;eb.cap=null;var rx=.31,rz=0;eb.x=KS.x+rx*cs+rz*sn;eb.z=KS.z-rx*sn+rz*cs;eb.y=.12;var fvx=KS.vx*cs+KS.vz*sn,fvz=-KS.vx*sn+KS.vz*cs;eb.vx=fvx+.9*cs;eb.vz=fvz-.9*sn;eb.vy=.35;eb.sl=false;eb.wx=eb.wy=eb.wz=0;BALLS.push(eb)}}else if(!KEYS.q)IN.qd=0;
  /* a ball that touches the roller while the wheels are turning is taken in */
  if(IN.sp>.5)for(var j=BALLS.length-1;j>=0&&IN.stored.length+IN.CAP.length<IN.MAX;j--){var b=BALLS[j],dx=b.x-KS.x,dz=b.z-KS.z,rx2=dx*cs-dz*sn,rz2=dx*sn+dz*cs;
   if(brkTake()&&(b.c==='y'||mdl()===2||mdl()===5/* 22242 takes nectar too (11329, 19705, 28333 and 22261 take pollen only, so they can't shoot it either) */)&&(mdl()!==5||room5(b))&&rx2>.2&&rx2<.36&&Math.abs(rz2)<(impAI()?.2:.15)&&b.y<.09&&!(mdl()!==1&&mdl()!==7&&RMS.a<52)/* ramp or bar down: the intake is covered, balls are just pushed */&&!(CURR!==0&&b.c!=='y'&&b.c!==CURT)&&!(mdl()===11&&b.c!=='y')/* 19450 only takes pollen */&&!RMS.stk.some(function(f){return Math.abs(b.x-f[0])<.07&&Math.abs(b.z-f[1])<.07})/* balls in a flower (the bottom one too) only come out with a flower mechanism: a lowered ramp or arm, or 28333's star wheels */){BALLS.splice(j,1);b.cap={s:0,t:0,rx:rx2,ry:b.y,rz:rz2};b.sl=false;IN.CAP.push(b);ruleTake(b);ruleCount()}}
  /* a ball the roller cannot take (the big red and blue ones, or a yellow one when it is full) is only spun by the wheels where it touches the front */
  IN.SL.length=0;if(IN.sp>.2)for(var j2=0;j2<BALLS.length;j2++){var b2=BALLS[j2],dx2=b2.x-KS.x,dz2=b2.z-KS.z,rxs=dx2*cs-dz2*sn,rzs=dx2*sn+dz2*cs;if(rxs>.24&&rxs<.38&&Math.abs(rzs)<.15&&b2.y<.11)IN.SL.push(b2)}
  /* the balls that are being carried: roller surface speed along the arc and up the ramp, sliding to the middle of the roller on the way in */
  for(var k=IN.CAP.length-1;k>=0;k--){var cb=IN.CAP[k],c=cb.cap,v=(IN.sp>.2?ISPEED*IN.sp:-.7);c.t+=dt;c.s+=v*dt;var P=ipath(Math.max(0,c.s),cb.r),bl=Math.min(1,c.t/.1);bl=bl*bl*(3-2*bl);
   if(c.s<0&&IN.sp<=.2){ /* wheels stopped before it was in: it rolls back out */ IN.CAP.splice(k,1);var q0=ipath(0,cb.r),rxo=q0[0]+.01,fv=[KS.vx*cs+KS.vz*sn,-KS.vx*sn+KS.vz*cs];cb.x=KS.x+rxo*cs+c.rz*sn;cb.z=KS.z-rxo*sn+c.rz*cs;cb.y=Math.max(cb.r,q0[1]);cb.vx=fv[0]+.5*cs;cb.vz=fv[1]-.5*sn;cb.vy=0;cb.cap=null;cb.sl=false;BALLS.push(cb);continue}
   if(c.s>=P[2]){IN.CAP.splice(k,1);cb.in=true;cb.cap=null;cb.top=mdl()===2&&!!IN.fm;IN.stored.push(cb);continue}
   var rx=c.rx+(P[0]-c.rx)*bl,ry=c.ry+(P[1]-c.ry)*bl,rz=c.rz*(1-Math.min(1,Math.max(0,c.s)/.14)*Math.min(1,Math.max(0,c.s)/.14)*(3-2*Math.min(1,Math.max(0,c.s)/.14)));
   cb.x=KS.x+rx*cs+rz*sn;cb.z=KS.z-rx*sn+rz*cs;cb.y=ry;cb.vx=KS.vx*cs+KS.vz*sn;cb.vz=-KS.vx*sn+KS.vz*cs;cb.vy=0;
   var om=v/cb.r;cb.wx=om*sn;cb.wy=0;cb.wz=om*cs;ispin(cb,dt)}}
  /* THE TURRET: it follows the blue hive on its own. The turret can turn a full 360 degrees (-180 to +180) because of the chain around its ring, so when the hive
    goes round the back it cannot just keep going: it swings back the long way, through the middle, to the other end. F or Space shoots a ball you are carrying. */
 var TURM={"cams":[{"x0":523,"y0":233,"w":435,"h":281,"sw":196,"sh":126},{"x0":505,"y0":219,"w":439,"h":270,"sw":198,"sh":122}],"step":5,"min":-180,"cols":9,"n":73,"scale":0.45},TS={th:0,ok:false,cool:0,score:0,flash:0,msg:'',aimed:false,v:0,p:0,bi:0},BKT=[{c:[.324,1.3825,-.299],o:[0,.5,-.866]},{c:[.324,.9905,.38],o:[0,-.5,.866]}],TAGS=[[.32,1.26,-.33],[.32,.91,.29]],BKU=[0,.5,-.866],BKE=[0,-.866,-.5],BKH=[.24,.17,.16],BKP=[.2655,.19,.141],TAX=-.0207,TOFF=.1212,TMH=.34,YOFF=.6632; /* the shooter points along (turret angle + 38 degrees): at turret angle -38 it faces the front of the robot */
 function tmuz(th,cs,sn){if(mdl()===5)return tmz5(th,cs,sn,0);if(mdl()===6){var y7=th+YOFF,r7x=AX7[0]+.045*Math.cos(y7),r7z=AX7[1]+.045*Math.sin(y7);return[KS.x+r7x*cs+r7z*sn,.38,KS.z-r7x*sn+r7z*cs]}if(mdl()===8){return[KS.x+.05*cs,.25,KS.z-.05*sn]}if(mdl()===10){return[KS.x-.07*cs,.22,KS.z+.07*sn]}/* 39607: the ball leaves over the back of its flywheel */if(mdl()===11){var y19=th+YOFF,r19x=AX19[0]+.06*Math.cos(y19),r19z=AX19[1]+.06*Math.sin(y19);return[KS.x+r19x*cs+r19z*sn,.31,KS.z-r19x*sn+r19z*cs]}/* 19450: the ball leaves the undershooter on its turret */if(mdl()===9){var y9=th+YOFF,r9x=AX12[0]+.07*Math.cos(y9),r9z=AX12[1]+.07*Math.sin(y9);return[KS.x+r9x*cs+r9z*sn,.3,KS.z-r9x*sn+r9z*cs]}/* 12808: the ball leaves the undershooter on its turret, 7 cm out from the ring's middle *//* 22261: the fixed shooter over the middle of the robot */if(mdl()===7){var y8=th+YOFF,r8x=AX8[0]+.05*Math.cos(y8),r8z=AX8[1]+.05*Math.sin(y8);return[KS.x+r8x*cs+r8z*sn,.33,KS.z-r8x*sn+r8z*cs]}if(mdl()===2)return[KS.x-.17*cs,.38,KS.z+.17*sn];var m2=isM2(),m4=mdl()===3,m5=mdl()===4,ys=th+YOFF,to=m2?.07:m4?.06:m5?.07:TOFF,rx=(m2?-.0165:m4?.002:m5?.008:TAX)+to*Math.cos(ys),rz=(m5?.001:0)+to*Math.sin(ys);return[KS.x+rx*cs+rz*sn,m2?.31:m4?.23:m5?.43:TMH,KS.z-rx*sn+rz*cs]}
 var HBX=[];(function(){for(var i=0;i<NB;i++){var o=i*12,cx=FB[o],cy=FB[o+1],cz=FB[o+2];if(Math.abs(cx)<.75&&Math.abs(cz)<.75&&cy>.04){var a0=[FB[o+3],FB[o+4],FB[o+5]],a1=[FB[o+6],FB[o+7],FB[o+8]],a2=[FB[o+9],FB[o+10],FB[o+11]];HBX.push([cx,cy,cz,a0,a1,a2,1/Math.max(a0[0]*a0[0]+a0[1]*a0[1]+a0[2]*a0[2],2.25e-6),1/Math.max(a1[0]*a1[0]+a1[1]*a1[1]+a1[2]*a1[2],2.25e-6),1/Math.max(a2[0]*a2[0]+a2[1]*a2[1]+a2[2]*a2[2],2.25e-6),Math.hypot(a0[0],a0[1],a0[2])+Math.hypot(a1[0],a1[1],a1[2])+Math.hypot(a2[0],a2[1],a2[2])])}}})();
 function inHB(b,x,y,z,m){var dx=x-b[0],dy=y-b[1],dz=z-b[2];if(dx*dx+dy*dy+dz*dz>b[9]*b[9]+m*m+2*m*b[9])return false;return Math.abs((dx*b[3][0]+dy*b[3][1]+dz*b[3][2])*b[6])<1+m*Math.sqrt(b[6])&&Math.abs((dx*b[4][0]+dy*b[4][1]+dz*b[4][2])*b[7])<1+m*Math.sqrt(b[7])&&Math.abs((dx*b[5][0]+dy*b[5][1]+dz*b[5][2])*b[8])<1+m*Math.sqrt(b[8])}
 /* does the arc of a shot reach the basket without touching the hive's frame, the rims or the other baskets? */
 var HBS=[null,null];
 function hbSkip(ci){if(HBS[ci])return HBS[ci];var c=BKT[ci].c,arr=new Array(HBX.length);for(var k=0;k<HBX.length;k++){var b=HBX[k],dy=b[1]-c[1],dz=b[2]-c[2],sx=b[0]-c[0],se=dy*BKE[1]+dz*BKE[2],su=dy*BKU[1]+dz*BKU[2];arr[k]=Math.abs(sx)<BKP[0]+.10&&Math.abs(se)<BKP[1]+.10&&Math.abs(su)<BKP[2]+.10}HBS[ci]=arr;return arr}
 /* a coarse grid over the hive, so checking an arc only looks at the few parts near each point of it */
 var HG=[];(function(){for(var g=0;g<49;g++)HG.push([]);for(var k=0;k<HBX.length;k++){var b=HBX[k],R=b[9]+.06,x0=Math.max(0,Math.floor((b[0]-R+.875)/.25)),x1=Math.min(6,Math.floor((b[0]+R+.875)/.25)),z0=Math.max(0,Math.floor((b[2]-R+.875)/.25)),z1=Math.min(6,Math.floor((b[2]+R+.875)/.25));for(var gx=x0;gx<=x1;gx++)for(var gz=z0;gz<=z1;gz++)HG[gx*7+gz].push(k)}})();
 /* does the arc of a shot get into the basket without touching the hive's frame, rims or the other baskets? With open=true it only counts if the ball goes in through the open face of the basket */
 function pclear(M,v,p,T,ci,open){var dxh=T[0]-M[0],dzh=T[2]-M[2],d=Math.hypot(dxh,dzh)||1,ux=dxh/d,uz=dzh/d,vh=v*Math.cos(p),vy=v*Math.sin(p),c=BKT[ci].c,dO=ci===0?1:-1,skip=hbSkip(ci),prevOut=false;
  for(var t=.012;t<3.5;t+=.012){var x=M[0]+vh*ux*t,z=M[2]+vh*uz*t,y=M[1]+vy*t-4.905*t*t;if(y<.15&&t>.1)return false;if(y>2.3)return false;var dy=y-c[1],dz=z-c[2],sx=x-c[0],se=dy*BKE[1]+dz*BKE[2],su=dy*BKU[1]+dz*BKU[2];
   if(Math.abs(sx)<BKP[0]&&Math.abs(se)<BKP[1]&&Math.abs(su)<BKP[2])return open?prevOut:true; var oc=BKT[1-ci].c,ody=y-oc[1],odz=z-oc[2];if(Math.abs(x-oc[0])<BKP[0]+.02&&Math.abs(ody*BKE[1]+odz*BKE[2])<BKP[1]+.02&&Math.abs(ody*BKU[1]+odz*BKU[2])<BKP[2]+.02)return false;
   prevOut=(su*dO>=BKP[2]&&Math.abs(sx)<BKP[0]-.05&&Math.abs(se)<BKP[1]-.05);
   if(y>.05){var gx=Math.floor((x+.875)/.25),gz=Math.floor((z+.875)/.25);if(gx>=0&&gx<7&&gz>=0&&gz<7){var L=HG[gx*7+gz];for(var q=0;q<L.length;q++){var k=L[q];if(!skip[k]&&inHB(HBX[k],x,y,z,.052))return false}}}
   if(Math.hypot(x-M[0],z-M[2])>d+.45)return false}
  return false}
 /* the flattest arc that works: it tries the low angles first, so a shot only becomes a high lob when nothing flatter gets in */
 function tsolve(M,T,ci,open){var first=null,best=null,bs=1e9,dx=T[0]-M[0],dz=T[2]-M[2],d=Math.hypot(dx,dz),dy=T[1]-M[1];
  /* every angle that works is a candidate; the best one is the slowest, with a small penalty for a very steep lob (over 68 degrees) or a very flat throw (under 40) so the arc stays a nice round one */
  for(var pd=25;pd<=75.01;pd+=2.5){var t=pd*Math.PI/180,den=2*Math.cos(t)*Math.cos(t)*(d*Math.tan(t)-dy);if(den>.05){var v=Math.sqrt(9.81*d*d/den);if(v>=2.2&&v<=11.5){if(pclear(M,v,t,T,ci,open)){var sc=(mdl()===5||mdl()===9||mdl()===10||mdl()===11)?v+Math.max(0,60-pd)*.25+Math.max(0,pd-74)*.12:v+Math.max(0,pd-68)*.12+Math.max(0,40-pd)*.08;/* 22242's undershooters throw high arcs */if(sc<bs){bs=sc;best={v:v,p:t,blocked:false}}}else if(!first)first={v:v,p:t,blocked:true}}}}
  return best||first} var HIVEB=[];
 /* which blue basket, and how. Every clear arc is scored by how steep it is, and an arc through the open face is allowed to be up to 12 degrees steeper than one from the side. So it never lobs straight up when a flatter shot gets in. */
 function pickBasket(cs,sn){var M=tmuz(TS.th,cs,sn),best=null,bs=1e9,fb=null,fs=1e9;
  for(var i=0;i<1;i++){var dO=i===0?1:-1,c=BKT[i].c,To=[c[0]+dO*(BKP[2]-.02)*BKU[0],c[1]+dO*(BKP[2]-.02)*BKU[1],c[2]+dO*(BKP[2]-.02)*BKU[2]],Ta=[c[0]+dO*.09*BKU[0],c[1]+dO*.09*BKU[1],c[2]+dO*.09*BKU[2]],
   so=tsolve(M,To,i,true),sa=tsolve(M,Ta,i,false),d=Math.hypot(Ta[0]-M[0],Ta[2]-M[2]);
   [[so,To,0],[sa,Ta,12]].forEach(function(o){var sol=o[0];if(!sol)return;var sc=sol.p*57.2958+o[2]+d*2;if(!sol.blocked){if(sc<bs){bs=sc;best={T:o[1],sol:sol,i:i,rank:o[2]?1:0}}}else if(sc<fs){fs=sc;fb=({T:o[1],sol:sol,i:i,rank:2})}})}
  if(!best)best=fb;if(!best)best={T:[BKT[0].c[0],BKT[0].c[1],BKT[0].c[2]],sol:null,i:0,rank:3};return best}
 var RBLK=[[-0.21,-0.21,0.796],[-0.21,-0.17,0.672],[-0.21,-0.13,0.672],[-0.21,-0.09,0.672],[-0.21,-0.05,0.672],[-0.21,-0.01,0.672],[-0.21,0.03,0.672],[-0.21,0.07,0.672],[-0.21,0.11,0.672],[-0.21,0.15,0.796],[-0.21,0.19,0.672],[-0.17,-0.21,0.796],[-0.17,-0.17,0.67],[-0.17,-0.13,0.638],[-0.17,-0.09,0.638],[-0.17,-0.05,0.638],[-0.17,-0.01,0.638],[-0.17,0.03,0.638],[-0.17,0.07,0.638],[-0.17,0.11,0.638],[-0.17,0.15,0.796],[-0.17,0.19,0.616],[-0.13,-0.21,0.226],[-0.13,-0.17,0.261],[-0.13,-0.13,0.261],[-0.13,-0.09,0.348],[-0.13,-0.05,0.351],[-0.13,-0.01,0.33],[-0.13,0.03,0.28],[-0.13,0.07,0.264],[-0.13,0.11,0.261],[-0.13,0.15,0.227],[-0.13,0.19,0.226],[-0.09,-0.21,0.225],[-0.09,-0.17,0.261],[-0.09,-0.13,0.268],[-0.09,-0.09,0.351],[-0.09,-0.05,0.351],[-0.09,-0.01,0.328],[-0.09,0.03,0.312],[-0.09,0.07,0.291],[-0.09,0.11,0.261],[-0.09,0.15,0.229],[-0.09,0.19,0.22],[-0.05,-0.21,0.229],[-0.05,-0.17,0.261],[-0.05,-0.13,0.268],[-0.05,-0.09,0.333],[-0.05,-0.05,0.328],[-0.05,-0.01,0.308],[-0.05,0.03,0.297],[-0.05,0.07,0.291],[-0.05,0.11,0.261],[-0.05,0.15,0.261],[-0.05,0.19,0.22],[-0.01,-0.21,0.229],[-0.01,-0.17,0.261],[-0.01,-0.13,0.268],[-0.01,-0.09,0.32],[-0.01,-0.05,0.308],[-0.01,-0.01,0.289],[-0.01,0.03,0.306],[-0.01,0.07,0.317],[-0.01,0.11,0.261],[-0.01,0.15,0.261],[-0.01,0.19,0.22],[0.03,-0.21,0.229],[0.03,-0.17,0.261],[0.03,-0.13,0.262],[0.03,-0.09,0.301],[0.03,-0.05,0.304],[0.03,-0.01,0.308],[0.03,0.03,0.311],[0.03,0.07,0.317],[0.03,0.11,0.307],[0.03,0.15,0.229],[0.03,0.19,0.227],[0.07,-0.21,0.227],[0.07,-0.17,0.22],[0.07,-0.13,0.262],[0.07,-0.09,0.263],[0.07,-0.05,0.294],[0.07,-0.01,0.317],[0.07,0.03,0.315],[0.07,0.07,0.3],[0.07,0.11,0.261],[0.07,0.15,0.227],[0.07,0.19,0.227],[0.11,-0.21,0.191],[0.11,-0.17,0.192],[0.11,-0.13,0.218],[0.11,-0.09,0.262],[0.11,-0.05,0.262],[0.11,-0.01,0.302],[0.11,0.03,0.262],[0.11,0.07,0.261],[0.11,0.11,0.198],[0.11,0.15,0.192],[0.11,0.19,0.192],[0.15,-0.21,0.175],[0.15,-0.17,0.173],[0.15,-0.13,0.193],[0.15,-0.09,0.195],[0.15,-0.05,0.184],[0.15,-0.01,0.173],[0.15,0.03,0.194],[0.15,0.07,0.195],[0.15,0.11,0.184],[0.15,0.15,0.173],[0.15,0.19,0.175],[0.19,-0.21,0.182],[0.19,-0.17,0.182],[0.19,-0.13,0.182],[0.19,-0.09,0.182],[0.19,-0.05,0.182],[0.19,-0.01,0.182],[0.19,0.03,0.182],[0.19,0.07,0.182],[0.19,0.11,0.182],[0.19,0.15,0.182],[0.19,0.19,0.182],[0.23,-0.21,0.149],[0.23,-0.17,0.141],[0.23,-0.13,0.142],[0.23,-0.09,0.136],[0.23,-0.05,0.146],[0.23,-0.01,0.143],[0.23,0.03,0.142],[0.23,0.07,0.146],[0.23,0.11,0.141],[0.23,0.15,0.139],[0.23,0.19,0.149]];
 function drawRobotTop(sc){var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),q=[0,0,0],items=[];rampBar();liftPlate();
  function W3(rx,ry,rz){return[KS.x+rx*cs+rz*sn,ry,KS.z-rx*sn+rz*cs]}
  function pr(rx,ry,rz){var w=W3(rx,ry,rz);pj(w[0],w[1],w[2],q);return[q[1],q[2],q[0]]}
  /* a prism standing on a 4 corner base (corners in the robot's own frame, going round), between two heights */
  function prism(c4,y0,y1,col){var cx=(c4[0][0]+c4[2][0])/2,cz=(c4[0][1]+c4[2][1])/2,top=c4.map(function(c){return pr(c[0],y1,c[1])}),wc=W3(cx,(y0+y1)/2,cz);pj(wc[0],wc[1],wc[2],q);var d=q[0],faces=[{pts:top,sh:1,col:col}];
   for(var i=0;i<4;i++){var a=c4[i],b=c4[(i+1)%4],ex=b[0]-a[0],ez=b[1]-a[1],ln=Math.hypot(ex,ez)||1,nx=ez/ln,nz=-ex/ln,mx=(a[0]+b[0])/2-cx,mz=(a[1]+b[1])/2-cz;if(nx*mx+nz*mz<0){nx=-nx;nz=-nz}
    var nw=[nx*cs+nz*sn,0,-nx*sn+nz*cs],fc=W3((a[0]+b[0])/2,(y0+y1)/2,(a[1]+b[1])/2);if(nw[0]*(CAMW.x-fc[0])+nw[2]*(CAMW.z-fc[2])>0)faces.push({pts:[pr(a[0],y0,a[1]),pr(b[0],y0,b[1]),pr(b[0],y1,b[1]),pr(a[0],y1,a[1])],sh:.52+.18*Math.abs(nw[0]*LDIR[0]+nw[2]*LDIR[2]),col:col})}
   items.push({d:d,faces:faces})}
  RBLK.forEach(function(b){var x0=b[0],z0=b[1],h=b[2]+((b[0]<=-.169&&b[0]>=-.211&&((b[2]>.6&&b[2]<.68)||b[2]>.78))?liftDy():0),col=x0>.19?[70,190,190]:(h>.5?[188,193,201]:(h>.25?[160,168,180]:[128,138,152]));prism([[x0,z0],[x0+.04,z0],[x0+.04,z0+.04],[x0,z0+.04]],0,h,[Math.min(255,col[0]*ROBT[0]),Math.min(255,col[1]*ROBT[1]),Math.min(255,col[2]*ROBT[2])])});
  /* the turret: the shooter on its ring, pointing the way the shooter points */
  var ys=TS.th+YOFF,dx=Math.cos(ys),dz=Math.sin(ys),px=-dz,pz=dx,cx2=TAX+.06*dx,cz2=.06*dz;
  prism([[cx2-.095*dx-.05*px,cz2-.095*dz-.05*pz],[cx2+.095*dx-.05*px,cz2+.095*dz-.05*pz],[cx2+.095*dx+.05*px,cz2+.095*dz+.05*pz],[cx2-.095*dx+.05*px,cz2-.095*dz+.05*pz]],.3,.40,[235,195,40]);
  items.sort(function(a,b){return b.d-a.d});
  tc.save();tc.lineJoin='round';
  var s0=pr(0,0,0),sw=Math.max(8,.9*CH.fp*sc*KZ/Math.max(s0[2],.5));tc.fillStyle='rgba(0,0,0,.28)';tc.beginPath();tc.ellipse(s0[0],s0[1],sw*.5,sw*.3,0,0,6.2832);tc.fill();
  items.forEach(function(it){it.faces.forEach(function(f){tc.fillStyle=fogC(f.col,f.sh,0);tc.beginPath();f.pts.forEach(function(p,i){i?tc.lineTo(p[0],p[1]):tc.moveTo(p[0],p[1])});tc.closePath();tc.fill();tc.strokeStyle='rgba(10,14,28,.5)';tc.lineWidth=.8;tc.stroke()})});
  /* the line the shooter is aiming along, toward the blue hive's tag */
  if(TS.best&&!AIDRAW){var Mz=tmuz(TS.th,cs,sn),T=TS.best.T,pa=[0,0,0],pb=[0,0,0],L=Math.hypot(T[0]-Mz[0],T[2]-Mz[2]),k=Math.min(1,1.6/Math.max(L,.01));pj(Mz[0],Mz[1],Mz[2],pa);pj(Mz[0]+(T[0]-Mz[0])*k,Mz[1]+(T[1]-Mz[1])*k*.2,Mz[2]+(T[2]-Mz[2])*k,pb);tc.setLineDash([6,5]);tc.strokeStyle=TS.aimed?'#6fe0a0':'rgba(255,255,255,.6)';tc.lineWidth=2;tc.beginPath();tc.moveTo(pa[1],pa[2]);tc.lineTo(pb[1],pb[2]);tc.stroke();tc.setLineDash([])}
  tc.restore()}
  /* GUIDED SHOTS: the ball follows a smooth curve from the muzzle to the middle of the OPEN FACE of the upper basket, arriving heading straight into it, so a shot only ever goes in through the front. Nothing in the hive's frame can knock it off. Once it is inside it is an ordinary ball again and bounces around in the basket. */
 var GD=[],TOPEN=[BKT[0].c[0],BKT[0].c[1]+(BKP[2]-.03)*BKU[1]-.07*BKE[1],BKT[0].c[2]+(BKP[2]-.03)*BKU[2]-.07*BKE[2]];
 function bez(P,s){var u=1-s,a=u*u*u,b=3*u*u*s,c=3*u*s*s,d=s*s*s;return[a*P[0][0]+b*P[1][0]+c*P[2][0]+d*P[3][0],a*P[0][1]+b*P[1][1]+c*P[2][1]+d*P[3][1],a*P[0][2]+b*P[1][2]+c*P[2][2]+d*P[3][2]]}
 function bezd(P,s){var u=1-s,a=3*u*u,b=6*u*s,c=3*s*s;return[a*(P[1][0]-P[0][0])+b*(P[2][0]-P[1][0])+c*(P[3][0]-P[2][0]),a*(P[1][1]-P[0][1])+b*(P[2][1]-P[1][1])+c*(P[3][1]-P[2][1]),a*(P[1][2]-P[0][2])+b*(P[2][2]-P[1][2])+c*(P[3][2]-P[2][2])]}
 function bezierShot(b,M){var T=TOPEN,o=BKT[0].o,ph=Math.atan2(T[2]-M[2],T[0]-M[0]),pp=1.0,L=Math.hypot(T[0]-M[0],T[1]-M[1],T[2]-M[2]),P=[[M[0],M[1]+.02,M[2]],[M[0]+Math.cos(ph)*Math.cos(pp)*(.3*L+.3),M[1]+Math.sin(pp)*(.3*L+.3),M[2]+Math.sin(ph)*Math.cos(pp)*(.3*L+.3)],[T[0]+o[0]*.6,T[1]+o[1]*.6,T[2]+o[2]*.6],[T[0],T[1],T[2]]],len=0,prev=P[0];
  for(var i=1;i<=20;i++){var q=bez(P,i/20);len+=Math.hypot(q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);prev=q}
  return{b:b,t:0,P:P,dur:Math.max(.35,len/6.5)}}
 function guidedStep(dt){for(var k=GD.length-1;k>=0;k--){var g=GD[k],b=g.b;if(g.rk)continue;g.t+=dt;var s=Math.min(1,g.t/g.dur),q=bez(g.P,s),d=bezd(g.P,s);b.x=q[0];b.y=q[1];b.z=q[2];b.vx=d[0]/g.dur;b.vy=d[1]/g.dur;b.vz=d[2]/g.dur;
   if(s>=1){GD.splice(k,1);b.vx*=.5;b.vy*=.5;b.vz*=.5;b.hb=0;b.sc=true;TS.score++;TS.flash=1.2;b.sl=false;BALLS.push(b)}}}
  function turretStep(dt,cs,sn){if(SB.over||SB.trans){KEYS.f=0;TS.align=false;TS.salvo=false;TS.wind=false}if(CURA===0)WTB=[TOPEN[0],TOPEN[2]];else WTR=[-TOPEN[0],-TOPEN[2]];
  var psi=KS.psi,axw=KS.x+TAX*cs,azw=KS.z-TAX*sn,best=null,bd=1e9;
  /* which of the two blue baskets can it reach with a clear arc, and which is nearest. This checks the arc against the hive's frame, so it is only redone five times a second */
  best=TS.best||(TS.best={T:TOPEN,sol:{v:6.5,p:1,blocked:false},i:0,rank:0});best.i=HV.top||0;TS.sct=(TS.sct||0)-dt;if(TS.sct<=0){TS.sct=.2;TS.sol=tsolve(tmuz(TS.th,cs,sn),TOPEN,HV.top||0,true)}
  TS.bi=best.i;var tg=TAGS[best.i],beta=Math.atan2(tg[2]-azw,tg[0]-axw),thd=beta+psi-YOFF;if(CURR===0&&PASSTG&&mdl()!==2)thd=Math.atan2(PASSTG[1]-azw,PASSTG[0]-axw)+psi-YOFF;/* passing: the turret turns to face the pass */thd=((thd+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; /* the turret can turn a full turn each way (+-360 degrees, 180 more than before on each side): of the angles that point at the target it takes the one nearest to where it is now, so it only has to unwind when it runs out of travel */ var thc=thd,cbest=1e9;TS.al7=null;if(mdl()===8){var rl8=wa(thd+YOFF);TS.e8=rl8;if(TS.inR&&!LOCK()&&!brkFx().frozen&&(CURR!==0||KEYS.f||(window.BB_AS&&BB_AS.ash&&!(AUTO.on&&!AUTO.done))))TS.al7=-rl8;/* 22261: the shooter is fixed, so the robot turns to face the hive */thd=-YOFF}var rl10=0;if(mdl()===10){rl10=wa(thd+YOFF-Math.PI);TS.e8=rl10;if(TS.inR&&!LOCK()&&!brkFx().frozen&&(CURR!==0||KEYS.f||(window.BB_AS&&BB_AS.ash&&!(AUTO.on&&!AUTO.done))))TS.al7=-rl10;/* 39607: the shooter is fixed and fires out of the back, so the robot turns its back to the hive */thd=Math.PI-YOFF}if(mdl()===7){var rl7=wa(thd+YOFF),L7=T7LIM;if(Math.abs(rl7)>L7&&TS.inR&&!LOCK()&&!brkFx().frozen&&(CURR!==0||KEYS.f||(window.BB_AS&&BB_AS.ash&&!(AUTO.on&&!AUTO.done))))TS.al7=Math.max(-(L7-.35),Math.min(L7-.35,rl7))-rl7;/* out of reach: the robot turns itself until the target is 20 degrees inside the turret's travel */thd=-YOFF+Math.max(-L7,Math.min(L7,rl7))}if(mdl()===6)thd=TS.th+wa(thd-TS.th);/* 19705: the turret turns forever, so it always takes the short way round */if(mdl()!==7&&mdl()!==8&&mdl()!==10){[thd-2*Math.PI,thd,thd+2*Math.PI].forEach(function(cc){if(Math.abs(cc)<=tlim()+1e-6&&Math.abs(cc-TS.th)<cbest){cbest=Math.abs(cc-TS.th);thc=cc}});thd=thc} var err=thd-TS.th,om=brkFx().frozen?0:Math.max(-7,Math.min(7,err*9));if(mdl()===8||mdl()===10)om=(thd-TS.th)/Math.max(dt,1e-3);TS.th+=om*dt;if(mdl()===7){TS.th=-YOFF+Math.max(-T7LIM,Math.min(T7LIM,TS.th+YOFF))}else{if(TS.th>tlim())TS.th=tlim();if(TS.th<-tlim())TS.th=-tlim()} TS.aimed=Math.abs(thd-TS.th)<.05;if(mdl()===7&&Math.abs(rl7)>T7LIM)TS.aimed=false;if(mdl()===8)TS.aimed=Math.abs(rl8)<(CURR!==0?.1:.06);if(mdl()===10)TS.aimed=Math.abs(rl10)<(CURR!==0?.1:.06);/* 22261: aimed only when the robot points at the hive *//* 28333: waiting at the end of its travel is not aimed */if(mdl()===2){TS.th=0;TS.herr=wa(Math.atan2(-(TOPEN[2]-KS.z),TOPEN[0]-KS.x)-KS.psi);TS.aimed=Math.abs(TS.herr)<(CURR!==0?.12:.07);if(TS.catT!=null)TS.catT+=dt}TS.dist=Math.hypot(TOPEN[0]-KS.x,TOPEN[2]-KS.z);TS.inR=TS.dist<=SRNG[mdl()];TS.ok=TS.aimed&&TS.inR&&!!TS.sol&&!TS.sol.blocked;TS.v=best.sol?best.sol.v:0;TS.p=best.sol?best.sol.p:0;if(mdl()===5){aim5(dt,cs,sn,psi,tg);TS.ok=TS.aimed&&TS.inR&&!!TS.sol&&!TS.sol.blocked;ok5()}
  if(TS.cool>0)TS.cool-=dt;if(TS.t2&&TS.t2.cool>0)TS.t2.cool-=dt;if(TS.flash>0)TS.flash-=dt;
  /* balls that have just been shot may leave the robot without bumping its body */
  for(var j=0;j<BALLS.length;j++){if(BALLS[j].nr>0)BALLS[j].nr-=dt;if(BALLS[j].fst>0){BALLS[j].fst-=dt;if(BALLS[j].fst<=0)BALLS[j].gk=0}}
  TS.msg=!IN.stored.length?'NO BALLS':!TS.inR?('TOO FAR ('+TS.dist.toFixed(1)+' m) - GET WITHIN '+SRNG[mdl()].toFixed(1)+' m'):(!TS.aimed?'AIMING...':((TS.sol&&!TS.sol.blocked)?'READY: F / SPACE':'CAN\'T SHOOT FROM HERE - MOVE'));if(mdl()===2&&IN.stored.length&&TS.inR&&!TS.aimed)TS.msg='TURN TO FACE THE HIVE ('+Math.round(TS.herr*57.3)+'\u00b0)';if(mdl()===8&&IN.stored.length&&TS.inR&&!TS.aimed)TS.msg=TS.al7!=null?'ALIGNING TO THE HIVE...':'FACE THE HIVE ('+Math.round(Math.abs(TS.e8||0)*57.3)+'\u00b0 OFF) OR HOLD F TO ALIGN';if(mdl()===10&&IN.stored.length&&TS.inR&&!TS.aimed)TS.msg=TS.al7!=null?'ALIGNING: BACK TO THE HIVE...':'TURN YOUR BACK TO THE HIVE ('+Math.round(Math.abs(TS.e8||0)*57.3)+'\u00b0 OFF) OR HOLD F TO ALIGN';if(mdl()===2&&IN.fm)TS.msg='FLOWER MODE: '+(topN()?topN()+' UP TOP - '+ebHint():'INTAKE TO CARRY BALLS UP TOP')+'  (; = BACK TO CATAPULT)';if(mdl()===2&&TS.align&&TS.inR&&!TS.aimed)TS.msg='ALIGNING TO THE HIVE...';else if(mdl()===2&&TS.align&&TS.inR&&TS.aimed&&!TS.wind)TS.msg='STOPPING...';if(mdl()===5&&TS.al5!=null)TS.msg='TURNING SO A TURRET CAN REACH THE HIVE...';if(mdl()===2&&IN.fmt>0)TS.msg=IN.fmsg;var _bf=brkFx();if(_bf.label&&CURR===0)TS.msg=_bf.label;if(CURR===0&&AUTO.on)TS.msg='AUTO '+Math.min(AUTO.i+1,AUTO.plan.pts.length)+'/'+AUTO.plan.pts.length+' \u00b7 '+(AUTO.lab||'');if(CURR===0&&PBLK.t>0)TS.msg=PBLK.m;if(CURR===0&&SB.fmt>0)TS.msg=SB.fmsg;
  if(mdl()===2&&CURR===0){var canS=TS.inR&&TS.sol&&!TS.sol.blocked;if(!LOCK()&&(KEYS.f||((CURR===0&&window.BB_AS&&!(AUTO.on&&!AUTO.done))&&BB_AS.ash&&canS))&&binN()&&!TS.salvo&&!TS.align){if(canS&&!brkFx().noAlign){TS.alT=0;TS.align=true}else{IN.fmsg=!TS.inR?'CAN\'T SHOOT FROM HERE - GET WITHIN '+SRNG[2].toFixed(1)+' M':'CAN\'T SHOOT FROM HERE - NO CLEAR SHOT';IN.fmt=1.2}}if(TS.align){TS.alT=(TS.alT||0)+dt;if(!binN()||TS.alT>4)TS.align=false;else if(!canS){TS.align=false;IN.fmsg='SHOT LOST - AUTO-ALIGN STOPPED';IN.fmt=1.2}}}if(mdl()===2&&!brkFx().noShoot&&!TS.salvo&&!TS.wind&&TS.cool<=0&&binN()&&TS.ok&&(KEYS.f||TS.align)&&(!TS.align||(Math.abs(KS.om)<.06&&Math.hypot(KS.vx,KS.vz)<.04))){TS.wind=true;TS.catT=0}if(mdl()!==5&&!brkFx().noShoot&&(mdl()===2?(((TS.wind&&TS.catT>=.18)||TS.salvo)&&binN()):(!LOCK()&&(KEYS.f||TS.salvo||TS.align||((CURR===0&&window.BB_AS&&!(AUTO.on&&!AUTO.done))&&BB_AS.ash))&&TS.cool<=0&&binN()&&(TS.ok||TS.salvo)))){var M2=tmuz(TS.th,cs,sn),fs=tsolve(M2,TOPEN,HV.top||0,true);if(!(fs&&!fs.blocked)){TS.cool=.2}else{IN.stored.sort(function(a,c){return (c.top?1:0)-(a.top?1:0)});do{var b=IN.stored.pop(),clear=true,v=fs.v*SHOTK,pp=fs.p,ph=Math.atan2(TOPEN[2]-M2[2],TOPEN[0]-M2[0]);var mm=mdl();if(mm===2){if(!TS.salvo){var bb=IN.stored.filter(function(x){return !x.top});TS.flb=null;bb.forEach(function(x){x.lz0=x.ez||0});if(bb.length>1&&Math.random()<missP()){var ext=bb[0];bb.forEach(function(x){if(Math.random()<.5?x.lz0>ext.lz0:x.lz0<ext.lz0)ext=x});TS.flb=ext}}TS.wind=false}var te=mm===2?[0,0]:throwErr(),jj=mm===3?2.6:mm===0?.8:1.4;/* shot-to-shot variation: biggest on the fastest shooter (36077) */ph+=te[0]+(Math.random()-.5)*.024*jj;v*=(1+te[1])*(1+(Math.random()-.5)*.03*jj)*shortK();pp+=(Math.random()-.5)*.012*jj;var lo=mm===2?Math.max(-.14,Math.min(.14,b.lz0!=null?b.lz0:(b.ez||0))):0,vh=v*Math.cos(pp);b.in=false;b.cap=null;b.x=M2[0]+lo*sn;b.y=M2[1]+.02;b.z=M2[2]+lo*cs;b.vx=vh*Math.cos(ph);b.vz=vh*Math.sin(ph);if(mm===2){var fan=lo*.12;b.vx+=fan*vh*sn;b.vz+=fan*vh*cs;if(TS.flb===b){var so=(lo||(Math.random()-.5))>=0?1:-1,fv=1.1+Math.random()*.7;b.vx+=so*fv*sn;b.vz+=so*fv*cs}}b.vy=v*Math.sin(pp);b.sl=false;b.nr=.6;b.fst=3.5;b.gk=SHOTK*SHOTK;b.tm=CURT;b.sh=CURR;stShot(CURR,b);if(mm!==2)feedStart(b,cs,sn);b.lx=null;b.wx=b.wy=b.wz=0;BALLS.push(b);b.lz0=null;TS.cool=mdl()===2?(binN()?0:modCool(1.2)):modCool(isM2()?.32:mdl()===3?.0175:mdl()===4?.025:mdl()===6?.2/2.25/* 19705: shoots 125% faster */:mdl()===7?.13/* 28333: rapid fire, all four in about 0.4 s */:mdl()===8?.16/* 22261: all four in about 0.5 s */:mdl()===9?.0175/* 12808: all four in 0.07 s */:mdl()===10?.083/* 39607: rapid fire, all four in 0.25 s */:mdl()===11?.0667/* 19450: rapid fire, all four in 0.2 s */:.08);/* 36077: all four balls in 0.07 s */TS.salvo=mdl()===2&&binN()>0}while(TS.salvo)}}if(mdl()===5)fire5(cs,sn);
  }
 /* the baskets have real walls: a ball that comes in through the open face scores, then bounces off the walls and the floor, and rolls to rest. It stays unless it rolls back out of the open face. */
 function basketBalls(dt){
  for(var j=0;j<BALLS.length;j++){var b=BALLS[j];if(b.y<.6||b.y>1.9)continue;if(b.hb!=null&&(b.ha||0)!==CURA)continue;
   for(var q=0;q<BKT.length;q++){var c=BKT[q].c,dO=q===0?1:-1,dy=b.y-c[1],dz=b.z-c[2],sx=b.x-c[0],se=dy*BKE[1]+dz*BKE[2],su=dy*BKU[1]+dz*BKU[2],r=b.r,pk='p'+CURA+q,po=b[pk];b[pk]=su*dO;
    var inside=Math.abs(sx)<BKP[0]&&Math.abs(se)<BKP[1]&&Math.abs(su)<BKP[2],lk='l'+CURA+q,pl=b[lk];b[lk]=[sx,se,su];
    if(b.hb!==q){
     if(!(inside&&pl))continue;
     var psx=pl[0],pse=pl[1],psu=pl[2];
     if(psu*dO>=BKP[2]&&Math.abs(psx)<BKP[0]&&Math.abs(pse)<BKP[1]){b.hb=q;b.ha=CURA;if(q===(HV.top||0)&&!b.sc){b.sc=true;TS.score++;TS.flash=1.2}var kk=b.gk?SHOTK:1;b.gk=0;b.vx*=.35/kk;b.vy*=.35/kk;b.vz*=.35/kk}
     else{ /* it hit the outside of the basket: bounce off, back to where it was */
      var nax,nsg;if(Math.abs(psx)>=BKP[0]){nax=0;nsg=psx>0?1:-1}else if(Math.abs(pse)>=BKP[1]){nax=1;nsg=pse>0?1:-1}else{nax=2;nsg=psu>0?1:-1}
      var vv=[b.vx,b.vy*BKE[1]+b.vz*BKE[2],b.vy*BKU[1]+b.vz*BKU[2]];if(vv[nax]*nsg<0)vv[nax]=-vv[nax]*.35;vv[0]*=.92;vv[1]*=.92;vv[2]*=.92;
      b.x=c[0]+psx;b.y=c[1]+pse*BKE[1]+psu*BKU[1];b.z=c[2]+pse*BKE[2]+psu*BKU[2];b.vx=vv[0];b.vy=vv[1]*BKE[1]+vv[2]*BKU[1];b.vz=vv[1]*BKE[2]+vv[2]*BKU[2];b[lk]=[psx,pse,psu]}
     continue}
    /* inside: bounce off the walls, floor and back; the open face has no wall */
    var vsx=b.vx,vse=b.vy*BKE[1]+b.vz*BKE[2],vsu=b.vy*BKU[1]+b.vz*BKU[2],hit=false,hX=false,hE=false,hU=false,EL=.38;
    if(su*dO>BKP[2]+r+.01){b.hb=null;continue}
    if(sx>BKP[0]-r){sx=BKP[0]-r;if(vsx>0){vsx=-vsx*EL;hit=true;hX=true}}else if(sx<-BKP[0]+r){sx=-BKP[0]+r;if(vsx<0){vsx=-vsx*EL;hit=true;hX=true}}
    if(se>BKP[1]-r){se=BKP[1]-r;if(vse>0){vse=-vse*EL;hit=true;hE=true}}else if(se<-BKP[1]+r){se=-BKP[1]+r;if(vse<0){vse=-vse*EL;hit=true;hE=true}}
    var back=-dO*(BKP[2]-r);if(su*dO<-BKP[2]+r){su=back*dO*dO;if(vsu*dO<0){vsu=-vsu*EL;hit=true;hU=true}}
    if(hit){if(hX&&Math.abs(vsx)<.3)vsx=0;if(hE&&Math.abs(vse)<.4)vse=0;if(hU&&Math.abs(vsu)<.3)vsu=0;var fd=1.8*dt;if(!hX)vsx=vsx>0?Math.max(0,vsx-fd):Math.min(0,vsx+fd);if(!hE)vse=vse>0?Math.max(0,vse-fd):Math.min(0,vse+fd);if(!hU)vsu=vsu>0?Math.max(0,vsu-fd):Math.min(0,vsu+fd)}
    b.x=c[0]+sx;b.y=c[1]+se*BKE[1]+su*BKU[1];b.z=c[2]+se*BKE[2]+su*BKU[2];
    b.vx=vsx;b.vy=vse*BKE[1]+vsu*BKU[1];b.vz=vse*BKE[2]+vsu*BKU[2];var spd=Math.hypot(b.vx,b.vy,b.vz);if(spd>12){var kk=12/spd;b.vx*=kk;b.vy*=kk;b.vz*=kk}b.sl=false;
    /* rolling on the floor of the basket: turn the ball with its sliding */
    var nx=-0,ny=-BKE[1],nz=-BKE[2],om=[ny*b.vz-nz*b.vy,nz*b.vx-nx*b.vz,nx*b.vy-ny*b.vx];b.wx=om[0]/r;b.wy=om[1]/r;b.wz=om[2]/r;ispin(b,dt)}}}
  /* THE HIVE TIPS. The blue arm hangs on its axle (along x, 1.09 m up) with a basket at each end, and a damper slows it down. A basket's load is counted in pollen: 1 pollen = 1, 1 nectar = 2.
    When the load on the arm (upper basket minus lower basket) reaches 8 it starts to tip, 45 degrees over, and it tips faster the more is in it: time = 8 / (load - 7) seconds, never quicker than 0.8 s.
    Then it holds for 1.2 s while the balls roll out, and swings back upright over 3 s. */
 var HV={a:0,st:0,t:0,hold:0,load:0,l0:0,py:1.09,lastT:0,lastL:0,tips:0,goal:null,a0:0,p:0},HBASE={c:[BKT[0].c.slice(),BKT[1].c.slice()],u:BKU.slice(),e:BKE.slice(),tag:[TAGS[0].slice(),TAGS[1].slice()]};
 function tipTime(L){return (L>=8?Math.max(.8,8/(L-7)):8)/1.1}
 function hiveFrame(){var a=HV.a,ca=Math.cos(a),sa=Math.sin(a),py=HV.py,q;
  for(q=0;q<2;q++){var b0=HBASE.c[q],dy=b0[1]-py;BKT[q].c[1]=py+dy*ca-b0[2]*sa;BKT[q].c[2]=dy*sa+b0[2]*ca;var t0=HBASE.tag[q],ty=t0[1]-py;TAGS[q][1]=py+ty*ca-t0[2]*sa;TAGS[q][2]=ty*sa+t0[2]*ca}
  BKU[1]=HBASE.u[1]*ca-HBASE.u[2]*sa;BKU[2]=HBASE.u[1]*sa+HBASE.u[2]*ca;BKE[1]=HBASE.e[1]*ca-HBASE.e[2]*sa;BKE[2]=HBASE.e[1]*sa+HBASE.e[2]*ca;
  BKT[0].o[1]=BKU[1];BKT[0].o[2]=BKU[2];BKT[1].o[1]=-BKU[1];BKT[1].o[2]=-BKU[2];
  HV.top=(HV.a<-.4)?1:0;var tq=HV.top,tdO=tq===0?1:-1,tc0=BKT[tq].c;TOPEN[0]=tc0[0];TOPEN[1]=tc0[1]+tdO*(BKP[2]-.03)*BKU[1]-.07*BKE[1];TOPEN[2]=tc0[2]+tdO*(BKP[2]-.03)*BKU[2]-.07*BKE[2]}
 /* The weight of the balls does the tipping, and it is a SEESAW. Every ball in a basket pulls on the arm with its weight (1 for a pollen, 2 for a nectar) times how far it sits from the axle sideways; divided by 0.27 m
    (about how far a ball resting in a pile in the basket sits from the axle) that is the load in pollen. A load of +8 or more on the upper basket tips the arm 45 degrees over, and a load of -8 or less (the other basket,
    which is now the high one, holds the weight) tips it back. The more load, the faster: the damper only lets it go at 8 / (load - 7) seconds for the 45 degrees. In between it does not move: once it is down it STAYS down
    until the other side tips it. */
 function hiveStep(dt){var Lc=0;for(var j=0;j<BALLS.length;j++){var b=BALLS[j];if(b.hb!==0&&b.hb!==1)continue;if((b.ha||0)!==CURA)continue;var hc=BKT[b.hb].c,hdy=b.y-hc[1],hdz=b.z-hc[2];if(Math.abs(b.x-hc[0])>BKP[0]+.08||Math.abs(hdy*BKE[1]+hdz*BKE[2])>BKP[1]+.08||Math.abs(hdy*BKU[1]+hdz*BKU[2])>BKP[2]+.1){b.hb=null;continue}if(b.hb===0)Lc+=(b.c==='y'?1:2);else Lc-=(b.c==='y'?1:2)}HV.load=Lc;if(HV.freeze){hiveFrame();return}
  /* it tips at a load of exactly 8 (the high basket) or -8 (the other basket); in between it stays where it is */
  if(HV.goal===null||HV.goal===undefined){if(Lc>=8&&HV.a>-.7854){HV.goal=-.7854;HV.a0=HV.a;HV.p=0;HV.t=0;HV.cnt=0;HV.l0=Lc}else if(Lc<=-8&&HV.a<0){HV.goal=0;HV.a0=HV.a;HV.p=0;HV.t=0;HV.cnt=0;HV.l0=-Lc}}
  /* it accelerates: the angle follows (1 - cos) / 2 of the progress, so it starts slowly, is fastest half way, and eases to a stop. The progress advances faster when there is more load. */
  if(HV.goal!==null&&HV.goal!==undefined){HV.st=1;HV.t+=dt;HV.p=Math.min(1,HV.p+dt/tipTime(Math.max(Math.abs(Lc),8)));HV.a=HV.a0+(HV.goal-HV.a0)*(1-Math.cos(Math.PI*HV.p))/2;if(!HV.cnt&&Math.abs(HV.goal-HV.a)<.035){HV.cnt=1;HV.tips++}
   if(HV.p>=1){HV.a=HV.goal;HV.lastT=HV.t;HV.lastL=HV.l0;if(!HV.cnt)HV.tips++;HV.cnt=0;HV.goal=null}}
  if(HV.goal===null||HV.goal===undefined)HV.st=HV.a<=-.7854+1e-6?2:(HV.a>=-1e-6?0:HV.st);
  hiveFrame()}
  /* the hive's fixed collision boxes do not turn with the tipping arm, so a ball inside a basket ignores them (the basket's own walls hold it instead) */ var HIVEMASK=new Uint8Array(NB);(function(){for(var i=0;i<NB;i++){var o=i*12;if(Math.abs(FB[o])<.8&&Math.abs(FB[o+2])<.8&&FB[o+1]>.04)HIVEMASK[i]=1}})();
 /* how far the turret can turn from its middle: 2 pi = 360 degrees each way */ var TLIM=2*Math.PI,T7LIM=160*Math.PI/180;/* 28333: 320 degrees in all, 160 each side of facing forward */function tlim(){return mdl()===6?Infinity:mdl()===4?280*Math.PI/180:mdl()===9?250*Math.PI/180:mdl()===11?225*Math.PI/180:TLIM}/* 19450's turret turns 450 degrees in all: 225 each way *//* 12808's turret turns 500 degrees in all: 250 each way *//* 11329's turret turns 560 degrees in all: 280 each way */
 /* how fast a ball flies compared with the planned arc: 0.8 = 20% slower along the same path (launch speed x0.8, gravity x0.64 while it flies) */ var SHOTK=.8;
 /* hive parts that sit in or around a basket (its rim bars and fittings): a ball that has just been fired passes through them */ var NEARB=new Uint8Array(NB);(function(){for(var i=0;i<NB;i++){var o=i*12,cx=FB[o],cy=FB[o+1],cz=FB[o+2];for(var q=0;q<2;q++){var c=BKT[q].c,dy=cy-c[1],dz=cz-c[2],sx=cx-c[0],se=dy*BKE[1]+dz*BKE[2],su=dy*BKU[1]+dz*BKU[2];if(Math.abs(sx)<BKP[0]+.10&&Math.abs(se)<BKP[1]+.10&&Math.abs(su)<BKP[2]+.10)NEARB[i]=1}}})();
 /* ball physics: gravity, rolling, balls that cannot go into each other or into the field, and the robot pushing them. Balls rest where they were placed until something disturbs them. */
 var PHYS=(function(){
 var PBH=new Float32Array(BH),PBU=new Float32Array(BU),RB=new Float32Array(NB),G=9.81,E_BOX=.32,E_BALL=.40,E_FLOOR=.28;for(var rbi=0;rbi<NB;rbi++)RB[rbi]=Math.hypot(PBH[rbi*3],PBH[rbi*3+1],PBH[rbi*3+2]);
 /* flat plates (floor tiles, tape, thin sheets) have a zero-thickness axis: give them a real 3 mm thickness and a proper normal, otherwise their edges act like tall invisible walls */
 for(var qi=0;qi<NB;qi++){for(var qk=0;qk<3;qk++){if(PBH[qi*3+qk]>1e-5)continue;
   var a1=(qk+1)%3,a2=(qk+2)%3,ux=PBU[qi*9+a1*3],uy=PBU[qi*9+a1*3+1],uz=PBU[qi*9+a1*3+2],vx2=PBU[qi*9+a2*3],vy2=PBU[qi*9+a2*3+1],vz2=PBU[qi*9+a2*3+2];
   var cxn=uy*vz2-uz*vy2,cyn=uz*vx2-ux*vz2,czn=ux*vy2-uy*vx2,ln=Math.hypot(cxn,cyn,czn)||1;
   PBU[qi*9+qk*3]=cxn/ln;PBU[qi*9+qk*3+1]=cyn/ln;PBU[qi*9+qk*3+2]=czn/ln;PBH[qi*3+qk]=.0015}
  RB[qi]=Math.hypot(PBH[qi*3],PBH[qi*3+1],PBH[qi*3+2])}
 /* a grid over the floor so a ball only looks at the boxes near it */
 var CELL=.3,GN=16,GO=-GN*CELL/2,grid=[];for(var g=0;g<GN*GN;g++)grid.push([]);
 for(var i2=0;i2<NB;i2++){var o2=i2*12,cx=FB[o2],cz=FB[o2+2],rb=RB[i2];if(FB[o2+1]-RB[i2]>2.0)continue;var topY=FB[o2+1]+Math.abs(PBU[i2*9+1])*PBH[i2*3]+Math.abs(PBU[i2*9+4])*PBH[i2*3+1]+Math.abs(PBU[i2*9+7])*PBH[i2*3+2];if(topY<.004)continue;
  var x0=Math.max(0,Math.floor((cx-rb-GO)/CELL)),x1=Math.min(GN-1,Math.floor((cx+rb-GO)/CELL)),z0=Math.max(0,Math.floor((cz-rb-GO)/CELL)),z1=Math.min(GN-1,Math.floor((cz+rb-GO)/CELL));
  for(var gx=x0;gx<=x1;gx++)for(var gz=z0;gz<=z1;gz++)grid[gx*GN+gz].push(i2)}

 function boxHit(b,i){if(b.hb!=null&&HIVEMASK[i])return false;if(b.fst>0&&NEARB[i])return false;
  var o=i*12,u=i*9,dx=b.x-FB[o],dy=b.y-FB[o+1],dz=b.z-FB[o+2],R=b.r;
  var t0=PBU[u]*dx+PBU[u+1]*dy+PBU[u+2]*dz,t1=PBU[u+3]*dx+PBU[u+4]*dy+PBU[u+5]*dz,t2=PBU[u+6]*dx+PBU[u+7]*dy+PBU[u+8]*dz;
  var h0=PBH[i*3],h1=PBH[i*3+1],h2=PBH[i*3+2];
  var c0=Math.max(-h0,Math.min(h0,t0)),c1=Math.max(-h1,Math.min(h1,t1)),c2=Math.max(-h2,Math.min(h2,t2));
  var e0=t0-c0,e1=t1-c1,e2=t2-c2,d2=e0*e0+e1*e1+e2*e2;
  if(d2>=R*R)return false;
  var n0,n1,n2,pen;
  if(d2>1e-12){var d=Math.sqrt(d2);n0=e0/d;n1=e1/d;n2=e2/d;pen=R-d}
  else{ /* the centre is inside the box: leave by the nearest face */
   var p0=h0-Math.abs(t0),p1=h1-Math.abs(t1),p2=h2-Math.abs(t2);n0=n1=n2=0;
   if(p0<=p1&&p0<=p2){n0=t0>=0?1:-1;pen=p0+R}else if(p1<=p2){n1=t1>=0?1:-1;pen=p1+R}else{n2=t2>=0?1:-1;pen=p2+R}}
  var nx=n0*PBU[u]+n1*PBU[u+3]+n2*PBU[u+6],ny=n0*PBU[u+1]+n1*PBU[u+4]+n2*PBU[u+7],nz=n0*PBU[u+2]+n1*PBU[u+5]+n2*PBU[u+8];
  b.x+=nx*pen;b.y+=ny*pen;b.z+=nz*pen;
  var vn=b.vx*nx+b.vy*ny+b.vz*nz;
  if(vn<0){var j=-(1+E_BOX)*vn;if(vn>-.4)j=-vn;b.vx+=j*nx;b.vy+=j*ny;b.vz+=j*nz;
   /* friction on whatever it is resting on */if(vn<-.5){var f=.9;b.vx*=f;b.vz*=f}if(ny>.5)b.sup=true}
  return true}
 /* the flower's parts inside its ball column (its middle) don't hold balls up: a stack rests on the floor and on itself, so when the bottom ball is taken the rest drop */
 var FLB=null;function flbInit(){FLB=new Uint8Array(FB.length/12);if(!RMS||!RMS.stk)return;for(var i=0;i<FLB.length;i++){var o=i*12;for(var q=0;q<RMS.stk.length;q++){var f=RMS.stk[q];if(Math.abs(FB[o]-f[0])<.045&&Math.abs(FB[o+2]-f[1])<.045&&FB[o+1]<.6){FLB[i]=1;break}}}}
 function step(b,h,rob){
  b.sup=false;b.vy-=G*h*((b.gk&&b.hb==null)?b.gk:1);b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
  /* the floor */
  if(b.y<b.r){b.y=b.r;b.sup=true;b.gk=0;if(b.vy<0){b.vy=Math.abs(b.vy)>.5?-b.vy*E_FLOOR:0}}
  /* the field */
  var gx=Math.floor((b.x-GO)/CELL),gz=Math.floor((b.z-GO)/CELL);
  if(gx>=0&&gx<GN&&gz>=0&&gz<GN){var cell=grid[gx*GN+gz];if(!FLB)flbInit();for(var q=0;q<cell.length;q++){var i=cell[q];if(FLB[i])continue;var o=i*12,rr=RB[i]+b.r;var dx=b.x-FB[o],dy=b.y-FB[o+1],dz=b.z-FB[o+2];if(dx*dx+dy*dy+dz*dz<rr*rr)boxHit(b,i)}}
  if(rob)robotHit(b,rob);
  /* rolling friction on the floor, a little drag in the air */
  var onfloor=b.y<=b.r+.003;
  if(onfloor||b.sup){ /* rolling resistance: a small constant braking plus a little drag, so a ball rolls a good way and then stops */
   var sp0=Math.hypot(b.vx,b.vz);if(sp0>0){var sp1=Math.max(0,sp0-.30*h),kk=sp1/sp0;b.vx*=kk;b.vz*=kk}var dm=Math.exp(-h*.5);b.vx*=dm;b.vz*=dm}
  else{var da=Math.exp(-h*.15);b.vx*=da;b.vz*=da}
  /* the walls */
  var wl=1.78-b.r;if(b.x>wl){b.x=wl;b.vx*=-.3}if(b.x<-wl){b.x=-wl;b.vx*=-.3}if(b.z>wl){b.z=wl;b.vz*=-.3}if(b.z<-wl){b.z=-wl;b.vz*=-.3}}
 function pairs(balls){
  for(var i=0;i<balls.length;i++){var a=balls[i];for(var j=i+1;j<balls.length;j++){var c=balls[j];
   if(a.sl&&c.sl)continue;
   var dx=c.x-a.x,dy=c.y-a.y,dz=c.z-a.z,rs=a.r+c.r;
   if(dx>rs||dx<-rs||dz>rs||dz<-rs||dy>rs||dy<-rs)continue;var d2=dx*dx+dy*dy+dz*dz;if(d2>=rs*rs)continue;
   var d=Math.sqrt(d2);if(d<1e-6){dx=0;dy=1;dz=0;d=1e-6;}var nx=dx/d,ny=dy/d,nz=dz/d,pen=rs-d;
   var ma=a.r*a.r*a.r,mc=c.r*c.r*c.r,tm=ma+mc,fa=mc/tm,fc=ma/tm;
   if(a.sl||c.sl){var s_=a.sl?a:c,m_=a.sl?c:a,sp=m_.vx*m_.vx+m_.vy*m_.vy+m_.vz*m_.vz;
    if(sp>.02){s_.sl=false;s_.rest=0}else{ /* a gentle touch: the sleeper is a fixed support */
     if(a.sl){c.x+=nx*pen;c.y+=ny*pen;c.z+=nz*pen;var vn0=c.vx*nx+c.vy*ny+c.vz*nz;if(vn0<0){c.vx-=vn0*nx;c.vy-=vn0*ny;c.vz-=vn0*nz}}
     else{a.x-=nx*pen;a.y-=ny*pen;a.z-=nz*pen;var vn1=a.vx*nx+a.vy*ny+a.vz*nz;if(vn1>0){a.vx-=vn1*nx;a.vy-=vn1*ny;a.vz-=vn1*nz}}
     continue}}
   if(ny>.5)c.sup=true;else if(ny<-.5)a.sup=true;
   a.x-=nx*pen*fa;a.y-=ny*pen*fa;a.z-=nz*pen*fa;c.x+=nx*pen*fc;c.y+=ny*pen*fc;c.z+=nz*pen*fc;
   var rvx=c.vx-a.vx,rvy=c.vy-a.vy,rvz=c.vz-a.vz,vn=rvx*nx+rvy*ny+rvz*nz;
   if(vn<0){var e=vn>-.3?0:E_BALL,jj=-(1+e)*vn/(1/ma+1/mc);a.vx-=jj*nx/ma;a.vy-=jj*ny/ma;a.vz-=jj*nz/ma;c.vx+=jj*nx/mc;c.vy+=jj*ny/mc;c.vz+=jj*nz/mc}}}}

 /* the robot's real outline: the height of the tallest part of the robot at every point of its footprint, measured from the CAD */
 var HM={"rx0": -0.4, "rz0": -0.35, "cell": 0.01, "nx": 130, "nz": 70, "b64": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEkiIqioqKc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3p6ioqCIiSQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJbZqoqCI3Nzc3Nzc3Nzc3Nzc3QUFBQTc3Nzc3Nzc3Nzc3NjchqKeabUkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASZqax6ifn5+fn5+fn5+fn5+fn5+fnp+fn5+fn5+fn5+fn5+fn6jHmppJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEmamseon5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+ox5qaSQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJbZqoqCM3Nzc3NzdBQUFBOjo6QUFBQUFBQUFBQUE3Nzc3NzcjqKeabUkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPm2aqKgjNzc3NzdBQUE6OkBAQEBAQUFBQUFBQUFBQTc2Nzc3I6iomm0+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADtrmKamNzc3NzdBQUE6QEBAQEBAQEBAQEBAQUFBQUFBNzc3NzempphrOwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA5Nzc3Nzg3NzdBQTo/QEBAQUJVQkJCQkJCQkBAQUFBQUE3Nzc5Nzc3NzkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzc3Nzg5OTdBQTo+QEBCQlVXV1FDQ0NDQ0JCQEBBQUFBQTc5OTc3Nzc3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc3Nzc5OTdBQUA/QEBCQlVXWFhWO0lJRkZDQ0JCQEFBQUFBODk3Nzc3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzc3OTk3QUE6QEBCQlZXWFhWVVNLUE5GQ0NDQkFAQUFBQTc5OTc2NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzc3Nzk5P0E6QEBCVVZYWFhWVVNSUVJSTjs7RERCQEFBQUFAOTk3Nzc3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc3Nzc5OUFBOkBAQldYWFdXVVNSUlJSUU5ISUlJQkJAQUFBQTk5Nzc3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzc3OTlBQEBAQkNWWFZVVVRRUlJSTU1NTEpKSENCQkBBQUE5OTc3NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzc3ODk/QTpAQENDUFZVU1JSUlJSTU1NTEtKSjtDQkJAQUFBOTk3Nzc3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc3Nzk5QUE6QEBDQ0NOU1JSUlJPTU1NTUpKSkU7Q0NCQEFBQUE5OTc3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzc5OUFBOkBAO0NIS1BSUlJPIiEhIzg6RklJO0JDQkBBQUFBOTk3NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzc3OTlBQTpAQDtDTVBSUlJNTR8BASAgOURFSUlDQ0JAQEFBQTk5Nzc3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc3Nzk5QUE6QEA7Q05SUlJNTU0dAQEdHTk5RElJQ0NCQEBBQUE5OTc3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzc5OUFBOkBAO0NPTlBPTU0cGwEBHEVGQkNFRUNDQkBBQUFBOTk3NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzc4OThBQTpAQDtDQ05OTUxIOjcZQURGR0dFRkZMTEJAQUFBQTg5ODc3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc3OTk3P0E6QEA8Q0M7TU1LSkY5OUZGR0dIR0dNTk5CQEFBQTc3OTg3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzk5NzdBQUBAQDtDQ0NNTEpFREhIR0hIR0dMTk9PT0BBQUE3Nzk5NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzc5OTc2QUE6QEBBQ0NDS0xLSUhJSUhIR0dMTU5PT09MQUFBNzc5OTc3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc3OTk3N0BBOkBAQUJDQ0NLS0tJSUlJSEdLTU5PT09PTUFBNzc3OTk3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzk5Nzc3QUFAQkJCQkNDQ0tKSUlJSUlMTU1OTk5NTUtBQTc3Nzk5NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANzg5Nzc3N0FBQUJCQkFCQ0NDSkpKTE1MTU1NTU1MTEFBQUE3Nzc4OTk3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADc5OTc2Nzc3QUFCQkJAQEJCQ0lJSUxPTk1NTUxLQUFBQUE3Njc3Nzk5NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3Nzc3Nzc3NzdBQkJCQkFAQEJHSUxNT09NTUxKQUFBQUE3Nzc3Nzc3NzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMjIyMjIyMjIyN0FCQkJCQkFAQEBATU1PT0xBQUFBQUE3MjIyMjIyMjIyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADEyMTExMTEyMTE3QUJCQkJCQkJAQExNTU5LQUFBQUE3MTEyMTExMTEyMQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwMDAwMDAwLzAyMjdBQUJCQkJBQUFBS0tBQUFBQUE3MjEwMDAwMDAwMDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALy8vLy4vLy8wMTIzMzc9QUFCQUFBQUFBQUFBNzczMzIxMC4vLi4vLy8vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC0uLS4uLi4uLzAyMjMzMjc3N0FBQUFBQTc3NzIzMzIyMC8uLi4tLi0tLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsLCwsLCwsLC4wMTIyMjIxMC4sLCwsLCwuMDEyMjIxMTAuLCwsLCwsLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKywrKysrKystLjAwMTEwMC4tKysrKysrLS4wMDExMC8uLSsrKysrKywrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACoqKioqKioqKiwtLi8vLi4sKioqKioqKiosLi8vLy4uLCoqKioqKioqKgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApKSkpKSkpKSgpKiwsLCwrKSkpKSkoKCkpKSosLCwsKikpKSgoKSkpKSkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKCgoKCgoKCgoKCgoKCgnJygoJycoKCcnKCgoJygoKCgnKCgoKCgoKCgoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACcnJycnJiYnJyYnJicmJiYnJyYmJyYnJyYmJycnJycnJicnJiYnJyYnJwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAqJSglKCUlKiolKCsrKysoKSglKyspKyoqJSsqKisqKCUrKiUrJSUqKyoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALi0tLS4tLSktLS0tLS0tKS0tLS0tLS0tLi0sLS0tLS0uLSkpKS0tLS4uAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC0tKCgtLS0qLS0sLSgtKSgtLSotLSgtLS0tKy0tLS0tLS0pLS0tKS0tLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlJSAlIiMjIiMhIyIfISIgISMlIiIiJCMhIx8jIyEiJCIiISMiIyEhJSUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGRkAAAAbGxsbGxsbGhoaGRoaGhoaGhoaGhoaGhkaGxsbGxsbAAAAABkZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==", "step": 0.004},HMU=(function(){var bin=atob(HM.b64),u=new Uint8Array(bin.length);for(var q=0;q<bin.length;q++)u[q]=bin.charCodeAt(q);return u})();
 function hm(rx,rz){var ix=Math.floor((rx-HM.rx0)/HM.cell),iz=Math.floor((rz-HM.rz0)/HM.cell);if(ix<0||ix>=HM.nx||iz<0||iz>=HM.nz)return 0;return HMU[ix*HM.nz+iz]*HM.step}
 function under(rx,rz,R){var h=hm(rx,rz),r=R;for(var a=0;a<12;a++){var hh=hm(rx+Math.cos(a*.5236)*r,rz+Math.sin(a*.5236)*r);if(hh>h)h=hh;hh=hm(rx+Math.cos(a*.5236)*r*.5,rz+Math.sin(a*.5236)*r*.5);if(hh>h)h=hh}return h}
 function robotTouch(b,rob){if(b.nr>0)return false;var R=b.r,cs=rob.cs,sn=rob.sn,rx=(b.x-KS.x)*cs-(b.z-KS.z)*sn,rz=(b.x-KS.x)*sn+(b.z-KS.z)*cs;
  if(rx<HM.rx0-R||rz<HM.rz0-R||rx>HM.rx0+HM.nx*HM.cell+R||rz>HM.rz0+HM.nz*HM.cell+R)return false;var h=under(rx,rz,R);return h>0&&b.y-R<h-.001}
 function inWalls(x,z,R){var wl=1.78-R;return x<=wl&&x>=-wl&&z<=wl&&z>=-wl}
 function robotHit(b,rob){if(b.nr>0)return false;var R=b.r,cs=rob.cs,sn=rob.sn,rx=(b.x-KS.x)*cs-(b.z-KS.z)*sn,rz=(b.x-KS.x)*sn+(b.z-KS.z)*cs;
  if(rx<HM.rx0-R||rz<HM.rz0-R||rx>HM.rx0+HM.nx*HM.cell+R||rz>HM.rz0+HM.nz*HM.cell+R)return false;
  var h=under(rx,rz,R),bottom=b.y-R;if(h<=0||bottom>=h-.001)return false;
  var vrx=KS.vx+KS.om*rz,vrz=KS.vz-KS.om*rx,wvx=vrx*cs-vrz*sn,wvz=vrx*sn+vrz*cs;
  /* resting on the robot: only if the middle of the ball is over a part of the robot that is nearly the highest thing under it */
  var hc=hm(rx,rz);
  if(hc>0&&hc>=h-.02&&bottom>hc-.015&&b.vy<=.6){/* a ball only rolls up onto a part less than 1.5 cm above its bottom (it used to pop up onto anything under 5 cm) */b.sup=true;b.y=hc+R;if(b.vy<0)b.vy=0;b.vx+=(wvx-b.vx)*.25;b.vz+=(wvz-b.vz)*.25;return true}
  /* otherwise it is beside the robot: slide out to the nearest free spot that is still inside the field */
  var best=null,bd=9,any=null,ad=9;
  for(var k=0;k<16;k++){var ca=Math.cos(k*.3927),sa=Math.sin(k*.3927);
   for(var st=.005;st<.45;st+=.005){var tx=rx+ca*st,tz=rz+sa*st;if(under(tx,tz,R)<=bottom+.001){
     var wx=KS.x+tx*cs+tz*sn,wz=KS.z-tx*sn+tz*cs;
     if(inWalls(wx,wz,R)){if(st<bd){bd=st;best=[wx,wz]}}else if(st<ad){ad=st;any=[wx,wz]}
     break}}}
  /* PUSHED AHEAD, NOT SIDEWAYS: the robot's front isn't flat (intake opening, rollers, side plates), so the nearest way out is often to the side
     and the ball would squirt off sideways. When the robot is moving, the ball goes out the way that part of the robot is moving,
     unless that is a lot further than the nearest way out (then it really is wedged in a corner of the robot) */
  var vm=Math.hypot(vrx,vrz);if(vm>.05){var mx=vrx/vm,mz=vrz/vm;
   for(var st2=.005;st2<.45;st2+=.005){var tx2=rx+mx*st2,tz2=rz+mz*st2;if(under(tx2,tz2,R)<=bottom+.001){var wx2=KS.x+tx2*cs+tz2*sn,wz2=KS.z-tx2*sn+tz2*cs;
     if(inWalls(wx2,wz2,R)&&st2<=bd+.025){bd=st2;best=[wx2,wz2]}break}}}
  /* a ball in the open is pushed along. A ball that would have to be thrown a long way, or into the wall, is being pressed against something: it stays put and the robot is held back instead */
  var jump=best?bd:9;
  if(best&&bd<=.06&&(!any||bd<=ad+.005)){b.x=best[0];b.z=best[1];b.vx=wvx*.95;b.vz=wvz*.95}
  else{var tgt=any||best;if(tgt){var ddx=tgt[0]-b.x,ddz=tgt[1]-b.z,nearX=Math.abs(b.x)>1.78-R-.03,nearZ=Math.abs(b.z)>1.78-R-.03;
    /* a ball pinned against a side wall is only squeezed along that wall's direction, so the robot is held back along it and not shoved sideways */
    if(nearX&&!nearZ)ddz=0;else if(nearZ&&!nearX)ddx=0;
    var dl=Math.hypot(ddx,ddz);if(dl>.03){ddx*=.03/dl;ddz*=.03/dl;dl=.03}/* back off a little at a time: with the robot moved in small steps the overlap is small anyway */
    KS.x-=ddx;KS.z-=ddz;
    /* only the part of the robot's motion that drives into the ball is stopped, so it can still slide along or turn away */
    if(dl>1e-6){var ux=ddx/dl,uz=ddz/dl,wvxr=KS.vx*rob.cs-KS.vz*rob.sn,wvzr=KS.vx*rob.sn+KS.vz*rob.cs,into=wvxr*ux+wvzr*uz;/* robot velocity on the field; (ux,uz) is the way the ball would have to go, so moving along it is driving into the ball */if(into>0){wvxr-=into*ux;wvzr-=into*uz;KS.vx=wvxr*rob.cs+wvzr*rob.sn;KS.vz=-wvxr*rob.sn+wvzr*rob.cs}}}
   b.vx*=.2;b.vz*=.2}
  return true}
 function spin(b,h){
  if(!b.m)b.m=[1,0,0,0,1,0,0,0,1];
  if(b.sup){b.wx=b.vz/b.r;b.wy=0;b.wz=-b.vx/b.r}
  var wx=b.wx||0,wy=b.wy||0,wz=b.wz||0,w=Math.sqrt(wx*wx+wy*wy+wz*wz);if(w<1e-6)return;
  var th=w*h,ax=wx/w,ay=wy/w,az=wz/w,c=Math.cos(th),sn=Math.sin(th),t=1-c;
  var R=[c+ax*ax*t,ax*ay*t-az*sn,ax*az*t+ay*sn, ay*ax*t+az*sn,c+ay*ay*t,ay*az*t-ax*sn, az*ax*t-ay*sn,az*ay*t+ax*sn,c+az*az*t],m=b.m,o=new Array(9);
  for(var i=0;i<3;i++)for(var j=0;j<3;j++)o[i*3+j]=R[i*3]*m[j]+R[i*3+1]*m[3+j]+R[i*3+2]*m[6+j];b.m=o}
 /* THE ROBOT MOVES THROUGH THE FRAME IN SMALL STEPS too: it is placed partway between where it was last frame and where it is now at every ball step,
    so a ball is met at the robot's surface instead of being found deep inside it after a big jump (which used to make the robot jerk back and stick) */
 function sweep(rob,t,P){var a=P.pp+wa(P.fp-P.pp)*t;KS.x=P.px+(P.fx-P.px)*t+P.shx;KS.z=P.pz+(P.fz-P.pz)*t+P.shz;rob.cs=Math.cos(a);rob.sn=Math.sin(a);P.bx=KS.x;P.bz=KS.z}
 function sweepStart(rob){if(!rob)return null;var K=KS,P={fx:K.x,fz:K.z,fp:K.psi,px:K._ppx,pz:K._ppz,pp:K._pps,shx:0,shz:0,cs:rob.cs,sn:rob.sn};
  if(P.px==null||Math.hypot(P.fx-P.px,P.fz-P.pz)>.6||Math.abs(wa(P.fp-P.pp))>1.2)return P.on=false,P;/* a jump (restart, teleport): no sweep */P.on=true;return P}
 function sweepEnd(rob,P){if(!P)return;if(P.on){KS.x=P.fx+P.shx;KS.z=P.fz+P.shz;rob.cs=P.cs;rob.sn=P.sn}KS._ppx=KS.x;KS._ppz=KS.z;KS._pps=KS.psi}
 /* a ball whose numbers became NaN/Infinity (a bad collision step) is put back where it last was fine, at rest,
    so it can't vanish or spread NaN to the balls it touches */
 function fin(v){return v===undefined||isFinite(v)}function sane(b){return isFinite(b.x)&&isFinite(b.y)&&isFinite(b.z)&&fin(b.vx)&&fin(b.vy)&&fin(b.vz)&&fin(b.wx)&&fin(b.wy)&&fin(b.wz)}
 function fixBalls(balls){for(var i=0;i<balls.length;i++){var b=balls[i];if(sane(b)){var m=b.m,ok=true;if(m&&m.length)for(var k=0;k<m.length;k++)if(!isFinite(m[k])){ok=false;break}if(!ok)b.m=randRot();if(!b._gp)b._gp=[0,0,0];b._gp[0]=b.x;b._gp[1]=b.y;b._gp[2]=b.z;continue}
   var g=b._gp||[0,b.r||.0355,0];b.x=g[0];b.y=g[1];b.z=g[2];b.vx=b.vy=b.vz=0;b.wx=b.wy=b.wz=0;b.m=randRot();b.sl=true;b.rest=0;window.BB_BALLFIX=(window.BB_BALLFIX||0)+1}}
 /* FLOWER STACKS: a ball resting in a flower that has lost what was under it (the ball below was taken) wakes up and drops,
    instead of hanging in the air */
 function flowerSettle(balls){if(!RMS||!RMS.stk)return;for(var q=0;q<RMS.stk.length;q++){var f=RMS.stk[q],col=[];
   for(var i=0;i<balls.length;i++){var b=balls[i];if(b.hb==null&&!b.in&&!b.cap&&Math.abs(b.x-f[0])<.06&&Math.abs(b.z-f[1])<.06&&b.y<1.2)col.push(b)}
   if(!col.length)continue;col.sort(function(a,c){return a.y-c.y});var top=0;
   for(var k=0;k<col.length;k++){var c=col[k];if(c.sl&&c.y-c.r>top+.012){c.sl=false;c.rest=0;c.vy=Math.min(c.vy||0,0)}if(!c.sl&&c.y<.6){c.x+=(f[0]-c.x)*.5;c.z+=(f[1]-c.z)*.5;c.vx=c.vz=0}/* the flower's posts keep the stack upright: a ball in it only moves up and down */top=Math.max(top,Math.min(c.y+c.r,top+2*c.r+.004))}}}
 function update(balls,dt,rob){if(!(dt>0)||!isFinite(dt))return;fixBalls(balls);flowerSettle(balls);var n=Math.max(1,Math.ceil(dt/.008)),h=dt/n,P=sweepStart(rob);
  for(var s=0;s<n;s++){if(P&&P.on)sweep(rob,(s+1)/n,P);
   for(var i=0;i<balls.length;i++){var b=balls[i];
    if(b.sl){if(rob&&robotTouch(b,rob)){b.sl=false;b.rest=0}else continue}
    step(b,h,rob)}
   pairs(balls);if(rob)for(var r1=0;r1<balls.length;r1++){if(!balls[r1].sl)robotHit(balls[r1],rob)}pairs(balls);if(rob)for(var r2=0;r2<balls.length;r2++){if(!balls[r2].sl)robotHit(balls[r2],rob)}
   if(P&&P.on){P.shx+=KS.x-P.bx;P.shz+=KS.z-P.bz}/* keep any backing-off from a pinned ball */
   for(var k=0;k<balls.length;k++){var c=balls[k];if(c.sl)continue;if(c.y<c.r){c.y=c.r;c.sup=true}spin(c,h);
    var sp=c.vx*c.vx+c.vy*c.vy+c.vz*c.vz;if(sp<.0006){c.rest=(c.rest||0)+h;if(c.rest>.7){c.sl=true;c.vx=c.vy=c.vz=0}}else c.rest=0}}
  sweepEnd(rob,P)}
 /* when the field is set up, balls squeezed against the wall are nudged apart so none start inside another */
 function relax(balls){balls.forEach(function(b){b.sl=false;b.vx=b.vy=b.vz=0});
  for(var it=0;it<60;it++){pairs(balls);balls.forEach(function(b){var wl=1.78-b.r;b.x=Math.max(-wl,Math.min(wl,b.x));b.z=Math.max(-wl,Math.min(wl,b.z));if(b.y<b.r)b.y=b.r;b.vx=b.vy=b.vz=0})}
  balls.forEach(function(b){b.sl=true;b.rest=0})}

 function robotPass(balls,rob){var P=sweepStart(rob),n=P&&P.on?Math.max(1,Math.min(8,Math.ceil(Math.hypot(P.fx-P.px,P.fz-P.pz)/.015))):1;
  for(var s=0;s<n;s++){if(P&&P.on)sweep(rob,(s+1)/n,P);
   for(var i=0;i<balls.length;i++){var b=balls[i];if(b.sl&&robotTouch(b,rob)){b.sl=false;b.rest=0}}for(var r1=0;r1<balls.length;r1++){if(!balls[r1].sl)robotHit(balls[r1],rob)}pairs(balls);for(var r2=0;r2<balls.length;r2++){if(!balls[r2].sl)robotHit(balls[r2],rob)}
   if(P&&P.on){P.shx+=KS.x-P.bx;P.shz+=KS.z-P.bz}}
  sweepEnd(rob,P)} return{update:update,relax:relax,robotPass:robotPass}})();
function makeHoles(N){var out=[],ga=Math.PI*(3-Math.sqrt(5));for(var i=0;i<N;i++){var y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),t=ga*i;out.push([Math.cos(t)*r,y,Math.sin(t)*r])}return out}
var HOLE_SETS={"y": [[-0.0021, 1.0, 0.0004, 0.159], [-0.3602, 0.7547, 0.5483, 0.1592], [0.5462, 0.7567, 0.3592, 0.1592], [-0.5502, 0.7544, -0.3579, 0.1587], [0.3569, 0.756, -0.5488, 0.1585], [0.5421, 0.2701, 0.7958, 0.1585], [0.9465, 0.2691, 0.1779, 0.1599], [-0.796, 0.2687, 0.5424, 0.1576], [0.795, 0.2686, -0.544, 0.1594], [-0.1803, 0.2675, 0.9465, 0.1578], [0.1753, 0.2687, -0.9471, 0.1596], [-0.5449, 0.2691, -0.7941, 0.1578], [-0.9469, 0.2681, -0.1778, 0.1574], [-0.89, -0.2691, -0.3682, 0.1594], [-0.8902, -0.268, 0.3683, 0.1587], [0.8895, -0.2695, -0.369, 0.1587], [-0.3715, -0.2673, 0.8891, 0.1587], [0.3664, -0.2683, -0.8909, 0.1594], [0.3662, -0.2687, 0.8909, 0.1592], [-0.3709, -0.2685, -0.889, 0.159], [0.8893, -0.2695, 0.3694, 0.1581], [-0.6559, -0.7549, -0.0011, 0.1576], [-0.0039, -0.7561, 0.6544, 0.1583], [-0.0026, -0.7558, -0.6548, 0.1587], [0.6541, -0.7564, -0.0012, 0.159], [-0.0019, -1.0, -0.0001, 0.1594]], "r": [[-0.0011, 1.0, 0.0001, 0.1777], [0.5668, 0.7899, -0.2343, 0.1775], [-0.5663, 0.7902, 0.2343, 0.1765], [-0.2354, 0.7899, -0.5663, 0.1765], [0.2339, 0.79, 0.5668, 0.1765], [0.6727, 0.3085, -0.6725, 0.1773], [-0.951, 0.3092, 0.0003, 0.1767], [-0.6731, 0.309, -0.6719, 0.1777], [0.9511, 0.3088, 0.0001, 0.1775], [-0.6728, 0.3097, 0.6718, 0.1763], [-0.0014, 0.3096, 0.9509, 0.1777], [0.6722, 0.3085, 0.6731, 0.1775], [-0.0013, 0.307, -0.9517, 0.1759], [-0.8792, -0.3068, 0.3645, 0.1775], [-0.3645, -0.3091, -0.8784, 0.1777], [0.8784, -0.3101, 0.3637, 0.1775], [-0.8788, -0.3083, -0.3642, 0.1773], [-0.364, -0.3092, 0.8786, 0.1771], [0.3637, -0.3096, 0.8786, 0.1769], [0.8787, -0.3102, -0.363, 0.1771], [0.3632, -0.31, -0.8786, 0.1775], [-0.6143, -0.7891, 0.0015, 0.1771], [0.0007, -0.7903, 0.6127, 0.1777], [-0.0009, -0.7891, -0.6142, 0.1775], [0.6121, -0.7908, 0.0005, 0.1779], [-0.0018, -1.0, -0.0004, 0.1771]], "b": [[-0.0011, 1.0, 0.0001, 0.1777], [0.5668, 0.7899, -0.2343, 0.1775], [-0.5663, 0.7902, 0.2343, 0.1765], [-0.2354, 0.7899, -0.5663, 0.1765], [0.2339, 0.79, 0.5668, 0.1765], [0.6727, 0.3085, -0.6725, 0.1773], [-0.951, 0.3092, 0.0003, 0.1767], [-0.6731, 0.309, -0.6719, 0.1777], [0.9511, 0.3088, 0.0001, 0.1775], [-0.6728, 0.3097, 0.6718, 0.1763], [-0.0014, 0.3096, 0.9509, 0.1777], [0.6722, 0.3085, 0.6731, 0.1775], [-0.0013, 0.307, -0.9517, 0.1759], [-0.8792, -0.3068, 0.3645, 0.1775], [-0.3645, -0.3091, -0.8784, 0.1777], [0.8784, -0.3101, 0.3637, 0.1775], [-0.8788, -0.3083, -0.3642, 0.1773], [-0.364, -0.3092, 0.8786, 0.1771], [0.3637, -0.3096, 0.8786, 0.1769], [0.8787, -0.3102, -0.363, 0.1771], [0.3632, -0.31, -0.8786, 0.1775], [-0.6143, -0.7891, 0.0015, 0.1771], [0.0007, -0.7903, 0.6127, 0.1777], [-0.0009, -0.7891, -0.6142, 0.1775], [0.6121, -0.7908, 0.0005, 0.1779], [-0.0018, -1.0, -0.0004, 0.1771]]};
var BPAL={y:{hi:'#fffbb4',mid:'#ffef3f',lo:'#a89400',hole:'rgba(70,58,0,.92)',rim:'rgba(255,255,210,.6)'},r:{hi:'#ff9a9a',mid:'#ff1010',lo:'#7a0000',hole:'rgba(50,0,0,.92)',rim:'rgba(255,210,210,.5)'},b:{hi:'#9ab4ff',mid:'#2050e0',lo:'#0a1f8a',hole:'rgba(0,10,50,.92)',rim:'rgba(200,215,255,.5)'}};
function drawRollingBall(ctx,px,py,rp,m,rgt,upv,cam,col){ if(!isFinite(px)||!isFinite(py)||!(rp>0)||!isFinite(rp))return;var pal=BPAL[col]||BPAL.y;
  if(rp<3.2||QL>=2){ctx.fillStyle=pal.mid;ctx.beginPath();ctx.arc(px,py,rp,0,6.2832);ctx.fill();return}
  var g=ctx.createRadialGradient(px-rp*.35,py-rp*.4,rp*.08,px,py,rp);g.addColorStop(0,pal.hi);g.addColorStop(.55,pal.mid);g.addColorStop(1,pal.lo);ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,rp,0,6.2832);ctx.fill();
  var HOLES=HOLE_SETS[col]||HOLE_SETS.y,small=rp<9||QL>=1,minct=small?.3:.06,clipIt=rp>=10&&QL<1; if(clipIt){ctx.save();ctx.beginPath();ctx.arc(px,py,rp,0,6.2832);ctx.clip()}
  ctx.fillStyle=pal.hole;
  for(var i=0;i<HOLES.length;i++){var L=HOLES[i],dx=m[0]*L[0]+m[1]*L[1]+m[2]*L[2],dy=m[3]*L[0]+m[4]*L[1]+m[5]*L[2],dz=m[6]*L[0]+m[7]*L[1]+m[8]*L[2]; var ct=dx*cam[0]+dy*cam[1]+dz*cam[2];if(ct<=minct)continue; var sx=(dx*rgt[0]+dy*rgt[1]+dz*rgt[2]),sy=-(dx*upv[0]+dy*upv[1]+dz*upv[2]),ox=px+sx*rp,oy=py+sy*rp,a=rp*Math.sin(L[3]),bm=a*ct,ang=Math.atan2(sy,sx); ctx.beginPath();ctx.ellipse(ox,oy,Math.max(bm,a*.12),a,ang,0,6.2832);ctx.fill();
   if(!small){ctx.strokeStyle=pal.rim;ctx.lineWidth=Math.max(.6,rp*.04);ctx.beginPath();ctx.ellipse(ox,oy,Math.max(bm*1.06,a*.13),a*1.06,ang,Math.PI*.55,Math.PI*1.2);ctx.stroke()}}
  if(clipIt)ctx.restore();
  if(rp>=8){var h=ctx.createRadialGradient(px-rp*.4,py-rp*.45,0,px-rp*.4,py-rp*.45,rp*.5);h.addColorStop(0,'rgba(255,255,255,.35)');h.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=h;ctx.beginPath();ctx.arc(px,py,rp,0,6.2832);ctx.fill()}
  ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=Math.max(.8,rp*.04);ctx.beginPath();ctx.arc(px,py,rp-ctx.lineWidth/2,0,6.2832);ctx.stroke()} function randRot(){var u1=Math.random(),u2=Math.random()*6.2832,u3=Math.random()*6.2832,a=Math.sqrt(1-u1),c=Math.sqrt(u1),w=c*Math.cos(u3),x=a*Math.sin(u2),y=a*Math.cos(u2),z=c*Math.sin(u3);return[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]}
 var PAL={y:['#fff59a','#f6c800','#b88a00'],r:['#ff9a9a','#e02020','#8a0a0a'],b:['#9ab4ff','#2050e0','#0a1f8a']};
 /* MODIFIERS (js/modifiers.js keeps the settings in window.BB_MODS): more or fewer balls, no penalties, and a modded robot.
    The modded robot's stats only apply to your own robot, and not in online matches, so nobody gets an unfair edge there.
    MODDEF: each robot's normal stats, shown as the starting point of the bars. */
 var MODDEF=[{drive:500,bps:12.5,sotm:100},{drive:500,bps:3.1,sotm:100},{drive:500,bps:.8,sotm:40},{drive:500,bps:57,sotm:100},{drive:500,bps:40,sotm:100},{drive:500,bps:3.7,sotm:100},{drive:500,bps:5,sotm:100},{drive:500,bps:7.7,sotm:100},{drive:500,bps:6.25,sotm:100},{drive:500,bps:57,sotm:100},{drive:500,bps:12,sotm:100},{drive:500,bps:15,sotm:100}],TURN0=Math.round(0.052*WMAXR/(.1525+.169)*60/(2*Math.PI));

 /* ---------- BREAKDOWNS & BROWNOUTS (a modifier in solo and AI matches; always on in event and season matches) ----------
    Every robot has a 5% chance per match to break something, at a random moment: 90% of breaks are minor (the part works badly for the rest of the match),
    9% medium (it stops for 30 s, then works badly) and 1% major (it stops for good). The part is the intake (weak / can't intake), the transfer (very slow feed /
    can't shoot), the drive (very slow / can't move), the aiming (a turret loses track and freezes - aim by turning the robot; a fixed shooter loses auto-align;
    20 s for minor, 60 s for medium, the rest of the match for major) or the shooter (35-75% less accurate or every shot falls short / can't shoot).
    Brownouts: a 1% chance in the first 1:30, 5% after that, 10% in the last 20 s; each lasts 3-6 s: half-speed stuttering drive, a weak intake, 75% of shots fall short. */
 var BRKN=0,CARRYD=null;/* damage your robot brings into this match (events: not repaired in the pits) */
 function brkOn(){return !!(window.BB_FORCEBRK||(window.BB_MODS&&BB_MODS.brk))}
 function brkPlan(){var I=IN;I.brk=null;I.brn=[];I.brnN=0;if(!brkOn())return;
  if(CURR===0&&CARRYD){I.brk={sys:CARRYD.sys,sev:CARRYD.dead?3:1,at:0,v:CARRYD.v||'acc',acc:CARRYD.acc||.5,carry:1}}/* still broken from the last match */
  else if(Math.random()<.05*(window.BB_BRKX||1)){var r=Math.random(),sev=r<.9?1:r<.99?2:3,sys=['intake','transfer','drive','aim','shooter'][Math.floor(Math.random()*5)];I.brk={sys:sys,sev:sev,at:5+Math.random()*140,v:Math.random()<.5?'acc':'short',acc:.35+Math.random()*.4}}
  [[0,90,.01],[90,133,.05],[133,153,.1]].forEach(function(w){if(Math.random()<w[2])I.brn.push({t:w[0]+Math.random()*(w[1]-w[0]-3),d:3+Math.random()*3})})}
 function brkFx(){var f={drive:1,stall:false,intake:1,noIntake:false,cool:1,noShoot:false,acc:0,short:0,frozen:false,noAlign:false,brown:false,label:''};if(!SB.run||SB.over||!IN)return f;var t=SB.t,b=IN.brk;
  if(b&&t>=b.at){var dead=b.sev===3||(b.sev===2&&t<b.at+30),S=['','MINOR','MEDIUM','MAJOR'][b.sev];
   if(b.sys==='intake'){if(dead){f.noIntake=true;f.label='INTAKE BROKEN ('+S+') - CAN\'T INTAKE'}else{f.intake=.35;f.label='INTAKE DAMAGED - WEAK INTAKE'}}
   else if(b.sys==='transfer'){if(dead){f.noShoot=true;f.label='TRANSFER BROKEN ('+S+') - CAN\'T SHOOT'}else{f.cool=4;f.label='TRANSFER DAMAGED - VERY SLOW FEED'}}
   else if(b.sys==='drive'){if(dead){f.stall=true;f.label='DRIVE BROKEN ('+S+') - CAN\'T MOVE'}else{f.drive=.4;f.label='DRIVE DAMAGED - VERY SLOW'}}
   else if(b.sys==='aim'){if(b.sev===3||t<b.at+(b.sev===2?60:20)){if(mdl()===2){f.noAlign=true;f.label='AUTO-ALIGN BROKEN ('+S+') - AIM BY HAND'}else{f.frozen=true;f.label='TURRET LOST TRACK ('+S+') - TURN THE ROBOT TO AIM'}}}
   else if(b.sys==='shooter'){if(dead){f.noShoot=true;f.label='SHOOTER BROKEN ('+S+') - CAN\'T SHOOT'}else if(b.v==='acc'){f.acc=b.acc;f.label='SHOOTER DAMAGED - '+Math.round(b.acc*100)+'% LESS ACCURATE'}else{f.short=1;f.label='SHOOTER DAMAGED - SHOTS FALL SHORT'}}}
  (IN.brn||[]).forEach(function(w){if(t>=w.t&&t<w.t+w.d){f.brown=true;f.drive*=.5;f.intake*=.5;f.short=Math.max(f.short,.75);f.label='BROWNOUT!'}});return f}
 /* your robot's breakdown or brownout, shown as a pill under the scoreboard while it lasts */
 function brkBanner(w,h){if(NET.view||NET.spec)return;var I=ROB0?ROB0.IN:IN;if(!I||(!I.brk&&!(I.brn&&I.brn.length)))return;var kI=IN,kC=CURR,kM=CURMD;IN=I;CURR=0;var f=brkFx();IN=kI;CURR=kC;CURMD=kM;if(!f.label)return;
  tc.save();var fs=Math.max(12,w*.0135),y=Math.max(110,h*.155);try{var cr=tc.canvas.getBoundingClientRect(),k=w/Math.max(1,cr.width),sbx=SB.el&&!SB.el.hidden&&getComputedStyle(SB.el).display!=='none'?SB.el.getBoundingClientRect():null;if(sbx&&sbx.height)y=Math.max(8*k,(sbx.bottom-cr.top)*k+10*k)}catch(e){}/* just below the scoreboard, wherever it is */tc.font='800 '+fs+'px Nunito,system-ui,sans-serif';var tw=tc.measureText(f.label).width,pw2=tw+fs*2.2,ph=fs*2.1,x=w/2-pw2/2,blink=f.brown?(.75+.25*Math.sin(performance.now()/90)):1;
  tc.globalAlpha=.92*blink;tc.fillStyle=f.brown?'#7a5200':'#7a1620';tc.strokeStyle=f.brown?'#ffcf4a':'#ff6b6b';tc.lineWidth=2;tc.beginPath();if(tc.roundRect)tc.roundRect(x,y,pw2,ph,ph/2);else tc.rect(x,y,pw2,ph);tc.fill();tc.stroke();
  tc.globalAlpha=1;tc.fillStyle='#fff';tc.textAlign='center';tc.textBaseline='middle';tc.fillText((f.brown?'⚡ ':'⚠ ')+f.label,w/2,y+ph/2+1);tc.restore()}
 function brkTake(){var f=brkFx();return !f.noIntake&&(f.intake>=1||Math.random()<f.intake*.12)}
 function shortK(){return Math.random()<brkFx().short?.78+Math.random()*.08:1}
 /* each frame, for each robot: plan this match's breakdowns once, and tell the driver when something goes */
 function brkStep(){if(IN.brkN!==BRKN){IN.brkN=BRKN;brkPlan()}if(!SB.run||SB.over||CURR!==0)return;var b=IN.brk;if(b&&!b.told&&SB.t>=b.at){b.told=1;SB.fmsg=brkFx().label||'SOMETHING BROKE';SB.fmt=4}
  var bi=-1;(IN.brn||[]).forEach(function(w,i){if(SB.t>=w.t&&SB.t<w.t+w.d)bi=i});if(bi>=0&&IN.brnN!==bi+1){IN.brnN=bi+1;SB.fmsg='BROWNOUT! (half speed, weak intake, shots fall short)';SB.fmt=3}}
 function modOn(k){var M=window.BB_MODS;return !!(M&&M[k])}
 function modBot(){var M=window.BB_MODS;if(!M||!M.bot||CURR!==0||NET.host||NET.view||NET.spec)return null;var s=(M.full||{})[mdl()];return s||null}
 function modCool(c){var b=modBot();return (b&&b.bps>0?1/b.bps:c)*brkFx().cool}/* time between shots from the modded fire rate (balls per second) */
 /* the yellow pollen to put out: all of them normally; with the balls modifier, an even pick of them, or extra ones spread over free floor */
 function modPollen(){var P=FLD.pollen,M=window.BB_MODS,n=M&&M.balls!=null?Math.max(0,Math.min(300,M.balls|0)):P.length;if(n===P.length)return P;
  if(n<P.length){var o=[];for(var i=0;i<n;i++)o.push(P[Math.floor(i*P.length/n)]);return o}
  var o2=P.slice(),y=P.length?P[0][1]:.0355,tries=0;while(o2.length<n&&tries<20000){tries++;var x=(Math.random()*2-1)*1.7,z=(Math.random()*2-1)*1.7;if(Math.abs(x)<.9&&Math.abs(z)<.8)continue;/* not under the hive */var S0=START||{x:0,z:-1.2};if(Math.hypot(x-S0.x,z-S0.z)<.35)continue;o2.push([x,y,z])}return o2}
 function seed(){BALLS.length=0;var ni={r:0,b:0};modPollen().forEach(function(p,i){BALLS.push({x:p[0],y:p[1],z:p[2],vx:0,vy:0,vz:0,r:.0355,c:'y',k:'p'+(i%4),sl:true,rest:0})});FLD.nectar.forEach(function(n){BALLS.push({x:n[0][0],y:n[0][1],z:n[0][2],vx:0,vy:0,vz:0,r:.046,c:n[1],k:n[1]+((ni[n[1]]++)%2),sl:true,rest:0})});
  /* off-season: more nectar (BB_NECX times as much), scattered on the floor of each alliance's half */var NX=window.BB_NECX||1;for(var nx2=1;nx2<NX;nx2++)FLD.nectar.forEach(function(n,ii){var sd=n[1]==='b'?-1:1;BALLS.push({x:(Math.random()-.5)*2.8,y:.046,z:sd*(.35+Math.random()*1.25),vx:0,vy:0,vz:0,r:.046,c:n[1],k:n[1]+'x'+nx2+'_'+ii,sl:true,rest:0})});BALLS.forEach(function(b){var wl=1.78-b.r;b.x=Math.max(-wl,Math.min(wl,b.x));b.z=Math.max(-wl,Math.min(wl,b.z));b.m=randRot();b.wx=b.wy=b.wz=0});/* the 4 pollen in each GARDEN: the CAD has the end one inside the wall, so pulling it back in pushed a neighbour out of the row (only 3 were left). Lay each row out again, touching, from the wall in */[-1,1].forEach(function(sd){var G=BALLS.filter(function(b){return b.c==='y'&&b.x*sd>1.3&&b.z*sd<-1.6}).sort(function(a,b){return (b.x-a.x)*sd});G.forEach(function(b,i){b.x=sd*(1.78-b.r-.001-i*(2*b.r+.002));b.z=-sd*(1.78-b.r-.001);b.y=b.r})});PHYS.relax(BALLS)}
 seed();
 var START={x:0,z:-1.2,psi:-Math.PI/2},FC=true;try{FC=localStorage.getItem('bb_fc')!=='0'}catch(e){}function resetKeys(){BRKN++;var PT=pTeam();if(ROB0)ROB0.team=PT;CURT=PT;var RD=PT==='r'?-1:1;KS.x=START.x*RD;KS.z=START.z*RD;KS.psi=START.psi+(RD<0?Math.PI:0);/* red: your start spot turned half a turn to the red side */KS.vx=0;KS.vz=0;KS.om=0;KS.ang=[0,0,0,0];sbReset();aiReset();redReset();HV.a=0;HV.goal=null;HV.st=0;HV.p=0;HV.t=0;hiveFrame();TS.score=0;TS.flash=0;TS.cool=0;TS.t2=null;TS.rel=null;TS.al5=null;seed();preload();rampReset();clearStart();IN.fm=false;IN.armT=null;IN.fmt=0;IN.dep=0;IN.depQ=[];IN.fal=null;autoReset();if(ROB0)ROB0.blkN=0;IN.g408=0;IN.opT=0;IN.g408h=0;IN.g408f=0;IN.y408=0;IN.g418=0;IN.f418=0;IN.op5=0;IN.opN=0;IN.y407=0;IN.MAX=(PMODEL===2||PMODEL===5)?99:4;KS._ram=0;KS._r417=0;KS._px=null;TS.align=false;if(CFG.camBtn)sbTeams();TS.salvo=false;TS.wind=false;TS.catT=null}
  function clearStart(){var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),HW=.215,used={'-1':0,'1':0};BALLS.forEach(function(b){if(b.hb!=null||b.in||b.cap||b.y>.3)return;var dx=b.x-KS.x,dz=b.z-KS.z,lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;if(lx+b.r<-.215||lx-b.r>.26||Math.abs(lz)>HW+b.r)return;var sd=lz>=0?1:-1,off=HW+b.r+.012+used[sd];function W(o){return[KS.x+lx*cs+o*sn,KS.z-lx*sn+o*cs]}var q=W(sd*off);if(Math.abs(q[0])>1.78-b.r||Math.abs(q[1])>1.78-b.r){sd=-sd;off=HW+b.r+.012+used[sd];q=W(sd*off)}b.x=q[0];b.z=q[1];used[sd]+=2*b.r+.004;b.vx=b.vy=b.vz=0;b.sl=true})}
 var CAMW={};
 function camSetup(sc){if(PHOTO&&(CAMI!==2||!REC.on)){REC.mode=1;REC.on=true;NET.free.on=true;if(CAMI!==2)setCam(2)}/* photo staging holds its camera */if(INTRO.on&&CAMI!==2){INTRO.back=CAMI;setCam(2)}/* the match start may set your camera after the fly-by began: take it back, and return to that one after */if(INTRO.on&&CAMI===2){introCam()}else if(REC.on&&CAMI===2){if(REC.mode===1)recFree();else recOrbit()}else if(CAMI===2&&DRV&&!(NET.free&&NET.free.on))driverCam();if(CAMI===2){var ey=CH.cp;CAMW.x=ey[0];CAMW.y=ey[1];CAMW.z=ey[2];[CH.f,CH.r,CH.u].forEach(function(v,i){CAMW['k'+i]=[v[0],v[1],v[2],-(v[0]*ey[0]+v[1]*ey[1]+v[2]*ey[2])]});CAMW.sc=sc;RCX=CH.W/2*sc;RCY=CH.H/2*sc;AX=w/2;AY=h*.5;return}var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi),a0=CX0-CH.cp[0],cp=CH.cp;
  CAMW.x=KS.x+(cp[0]-CX0)*cs+cp[2]*sn;CAMW.y=cp[1];CAMW.z=KS.z-(cp[0]-CX0)*sn+cp[2]*cs;
  [CH.f,CH.r,CH.u].forEach(function(v,i){var kx=v[0]*cs+v[2]*sn,kz=-v[0]*sn+v[2]*cs,ky=v[1];var k0=v[0]*a0-v[1]*cp[1]-v[2]*cp[2]-kx*KS.x-kz*KS.z;CAMW['k'+i]=[kx,ky,kz,k0]});CAMW.sc=sc;var q0=[CX0-CH.cp[0],-CH.cp[1],-CH.cp[2]],d0=q0[0]*CH.f[0]+q0[1]*CH.f[1]+q0[2]*CH.f[2];RCX=((q0[0]*CH.r[0]+q0[1]*CH.r[1]+q0[2]*CH.r[2])/d0*CH.fp+CH.W/2)*sc;RCY=(-(q0[0]*CH.u[0]+q0[1]*CH.u[1]+q0[2]*CH.u[2])/d0*CH.fp+CH.H/2)*sc;AX=w/2;AY=h*.8}
 var KZ=.34,RCX=0,RCY=0,AX=0,AY=0;
 function pj(x,y,z,out){var f=CAMW.k0,r=CAMW.k1,u=CAMW.k2,d=f[0]*x+f[1]*y+f[2]*z+f[3];out[0]=d;var sx=((r[0]*x+r[1]*y+r[2]*z+r[3])/d*CH.fp+CH.W/2)*CAMW.sc,sy=(-(u[0]*x+u[1]*y+u[2]*z+u[3])/d*CH.fp+CH.H/2)*CAMW.sc;out[1]=AX+(sx-RCX)*KZ;out[2]=AY+(sy-RCY)*KZ}
 var NEAR=.12,TMP=[0,0,0];
 var ARN=null;
 /* a point on one side of the hall: x along that side, y up, d out from the middle (side 0 = far end, 1 = right, 2 = near end, 3 = left) */
 function SP(side,x,y,d){return side===0?[x,y,d]:side===2?[-x,y,-d]:side===1?[d,y,-x]:[-d,y,x]}
 /* THE HALL, after the FTC World Championship: a long stage (STG half-sizes) with the field in the middle, one tiered grandstand behind it (GS),
    the floor in front for standing fans, black curtains and the hall walls at the sides */
 var STG={x:4.4,z:3.0,y0:-.75},GS={w:10,z0:5.0,z1:13.4,y0:-.75,h:4.8,rows:12,aisles:[-5,0,5]},HALL={x:15,z0:-12,z1:14.5}/* real seating: 9 rows about .8 m deep and .45 m up each */;
 function arenaInit(){if(ARN)return;var crowd=[],shirts=['#5a2a30','#26385e','#5e5634','#2a4a34','#41305a','#5c5e66','#4f3a2a','#264a50','#6e2c30','#2c406a','#8c8e96','#1a1b22','#16181e','#33363f'],skins=['#9c7862','#80604a','#5c4030','#ad8c74'];/* muted, like real clothes and skin under arena light */
  /* THE CROWD, like the championship: a big tiered grandstand behind the field (far side, +z) and people on the hall floor in front of the stage (-z).
     Shirt colour and skin tone for each person, grouped by colour so a whole group is one fill */
  var NRW=GS.rows,DH=GS.h/NRW,DZ=(GS.z1-GS.z0)/NRW;for(var row=0;row<NRW;row++){var y=GS.y0+.3+(row+1)*DH+.42,z=GS.z0+row*DZ+DZ*.55;for(var x=-GS.w+.3;x<GS.w-.3;x+=.46+Math.random()*.08){if(Math.random()<.04)continue;if(GS.aisles.some(function(a){return Math.abs(x-a)<.55}))continue;crowd.push({x:x+Math.random()*.12,y:y,z:z,c:Math.floor(Math.random()*shirts.length),s:Math.floor(Math.random()*skins.length),ph:Math.random()*6.28,jx:Math.random(),sg:Math.random()<.05?Math.floor(Math.random()*5):-1})}}
  for(var fz=-STG.z-1.4;fz>-11;fz-=.7)for(var fx=-9.5;fx<9.5;fx+=.55+Math.random()*.2){if(Math.random()<.12)continue;crowd.push({x:fx+Math.random()*.15,y:-.75+1.05+Math.random()*.15,z:fz+Math.random()*.2,c:Math.floor(Math.random()*shirts.length),s:Math.floor(Math.random()*skins.length),ph:Math.random()*6.28,jx:Math.random(),sg:Math.random()<.04?Math.floor(Math.random()*5):-1})}
  var off=document.createElement('canvas');off.width=480;off.height=270;var sco=document.createElement('canvas');sco.width=1000;sco.height=200;var brk=document.createElement('canvas');brk.width=480;brk.height=270;
  /* the glowing name on the front of the stage */
  var nm=document.createElement('canvas');nm.width=512;nm.height=96;var nx=nm.getContext('2d');nx.font='800 58px "Barlow Condensed","Arial Narrow",Arial,sans-serif';nx.textAlign='center';nx.textBaseline='middle';nx.shadowColor='rgba(255,215,160,1)';nx.shadowBlur=22;nx.fillStyle='#fff6e8';nx.fillText('BUBBLOTICS',256,50);nx.shadowBlur=8;nx.fillText('BUBBLOTICS',256,50);
  /* the roof: steel trusses (lit blue from below) running both ways across the hall, with a downlight under every other joint */
  var CH0=[],WEB=[],DL=[],RT=7.9,RB=7.2;
  for(var tz=-10.5;tz<=10.6;tz+=3.5){CH0.push([[-14,RT,tz],[14,RT,tz]],[[-14,RB,tz],[14,RB,tz]]);for(var tx=-14;tx<14;tx+=1){WEB.push([[tx,RB,tz],[tx+.5,RT,tz]],[[tx+.5,RT,tz],[tx+1,RB,tz]])}}
  for(var cx=-14;cx<=14.1;cx+=4){CH0.push([[cx,RT+.1,-13],[cx,RT+.1,13]]);for(var cz=-13;cz<13;cz+=1)WEB.push([[cx,RT+.1,cz],[cx,RT-.4,cz+.5]],[[cx,RT-.4,cz+.5],[cx,RT+.1,cz+1]]);for(var dz=-10.5;dz<=10.6;dz+=3.5)if(((cx+dz*2)&3)===0||Math.abs(cx)<5)DL.push([cx,RB-.15,dz])}
  /* the lighting rig hanging over the stage: a square box truss with spotlights aimed at the field */
  var RG=[],SPOT=[],RY=5.3,RA=3.7,RW=.18;[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(function(e){for(var a=-1;a<=1;a+=2)for(var b=-1;b<=1;b+=2){var o=RA+a*RW;RG.push([[e[0]*o,RY+b*RW,e[1]*o],[e[2]*o,RY+b*RW,e[3]*o]])}
   for(var k=0;k<5;k++){var t=(k+.5)/5,px=(e[0]+(e[2]-e[0])*t)*RA,pz=(e[1]+(e[3]-e[1])*t)*RA;SPOT.push({p:[px,RY-RW-.18,pz],t:[px*.28,0,pz*.28]})}});
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){RG.push([[c[0]*RA,RY+RW,c[1]*RA],[c[0]*RA*1.1,RB,c[1]*RA*1.1]])});/* the chain hoists up to the roof */
  ARN={crowd:crowd,shirts:shirts,skins:skins,off:off,ox:off.getContext('2d'),sco:sco,sx:sco.getContext('2d'),brk:brk,bx:brk.getContext('2d'),capN:0,scoKey:'',brkKey:'',nm:nm,CH0:CH0,WEB:WEB,DL:DL,RG:RG,SPOT:SPOT,
   lights:[[-6,7.6,6,'rgba(190,200,230,'],[6,7.6,6,'rgba(190,200,230,'],[0,7.6,10,'rgba(170,185,225,'],[0,7.6,-10,'rgba(190,200,230,'],[-10,7.6,-3,'rgba(160,175,220,'],[10,7.6,-3,'rgba(160,175,220,']]}}
 function aq(pts){var o=[],t=[0,0,0];for(var i=0;i<pts.length;i++){pj(pts[i][0],pts[i][1],pts[i][2],t);if(t[0]<NEAR)return null;o.push([t[1],t[2]])}return o}
 function fillQ(o,fs){tc.beginPath();tc.moveTo(o[0][0],o[0][1]);for(var i=1;i<o.length;i++)tc.lineTo(o[i][0],o[i][1]);tc.closePath();tc.fillStyle=fs;tc.fill()}
 function quadStrips(a,b,c,d,n,fs){for(var i=0;i<n;i++){var t0=i/n,t1=(i+1)/n;function L(p,q,t){return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]}var o=aq([L(a,b,t0),L(a,b,t1),L(d,c,t1),L(d,c,t0)]);if(o)fillQ(o,fs)}}
 /* a picture mapped onto a 3D rectangle with real perspective: the rectangle is cut into small cells and each cell is drawn on its own, so nothing gets stretched or skewed */
 function texQuad(img,TL,TR,BL,BR,nx,ny){
  /* seen from behind, the picture is swapped left-right so it still reads the right way. Decided from which side of its plane the camera is on,
     not from where its corners land on screen, so a long sign with one end behind the camera is still drawn (the part that is in view) */
  var ux=TR[0]-TL[0],uy=TR[1]-TL[1],uz=TR[2]-TL[2],vx=BL[0]-TL[0],vy=BL[1]-TL[1],vz=BL[2]-TL[2],nnx=uy*vz-uz*vy,nny=uz*vx-ux*vz,nnz=ux*vy-uy*vx;
  if(nnx*(CAMW.x-TL[0])+nny*(CAMW.y-TL[1])+nnz*(CAMW.z-TL[2])>0){var t=TL;TL=TR;TR=t;t=BL;BL=BR;BR=t}var W=img.width,H=img.height,G=[],q=[0,0,0];
  /* speed: cut the picture into only as many pieces as its size on screen and its perspective need (each piece is a clipped draw), and skip it when it is off screen */
  var c4=aq([TL,TR,BL,BR]);if(c4){var mnx=Math.min(c4[0][0],c4[1][0],c4[2][0],c4[3][0]),mxx=Math.max(c4[0][0],c4[1][0],c4[2][0],c4[3][0]),mny=Math.min(c4[0][1],c4[1][1],c4[2][1],c4[3][1]),mxy=Math.max(c4[0][1],c4[1][1],c4[2][1],c4[3][1]);if(mxx<0||mnx>w||mxy<0||mny>h)return;
   var dl=adep(TL),dr=adep(TR),pr=Math.max(dl,dr)/Math.max(.2,Math.min(dl,dr)),db=adep(BL),pv=Math.max(dl,db)/Math.max(.2,Math.min(dl,db));nx=Math.max(1,Math.min(nx,QL?2:3,Math.ceil((mxx-mnx)/320*pr)));ny=Math.max(1,Math.min(ny,QL?1:2,Math.ceil((mxy-mny)/320*pv)))/* speed: few pieces; at this size the bend in perspective doesn't show */}
  for(var j=0;j<=ny;j++){G.push([]);for(var i=0;i<=nx;i++){var u=i/nx,v=j/ny,x=(TL[0]*(1-u)+TR[0]*u)*(1-v)+(BL[0]*(1-u)+BR[0]*u)*v,y=(TL[1]*(1-u)+TR[1]*u)*(1-v)+(BL[1]*(1-u)+BR[1]*u)*v,z=(TL[2]*(1-u)+TR[2]*u)*(1-v)+(BL[2]*(1-u)+BR[2]*u)*v;pj(x,y,z,q);G[j].push(q[0]<NEAR?null:[q[1],q[2]])}}
  function tri(p0,p1,p2,s0,s1,s2){if(!p0||!p1||!p2)return;var den=s0[0]*(s1[1]-s2[1])+s1[0]*(s2[1]-s0[1])+s2[0]*(s0[1]-s1[1]);if(!den)return;
   var a=(p0[0]*(s1[1]-s2[1])+p1[0]*(s2[1]-s0[1])+p2[0]*(s0[1]-s1[1]))/den,b=(p0[1]*(s1[1]-s2[1])+p1[1]*(s2[1]-s0[1])+p2[1]*(s0[1]-s1[1]))/den,c=(p0[0]*(s2[0]-s1[0])+p1[0]*(s0[0]-s2[0])+p2[0]*(s1[0]-s0[0]))/den,d=(p0[1]*(s2[0]-s1[0])+p1[1]*(s0[0]-s2[0])+p2[1]*(s1[0]-s0[0]))/den,
   e=(p0[0]*(s1[0]*s2[1]-s2[0]*s1[1])+p1[0]*(s2[0]*s0[1]-s0[0]*s2[1])+p2[0]*(s0[0]*s1[1]-s1[0]*s0[1]))/den,f=(p0[1]*(s1[0]*s2[1]-s2[0]*s1[1])+p1[1]*(s2[0]*s0[1]-s0[0]*s2[1])+p2[1]*(s0[0]*s1[1]-s1[0]*s0[1]))/den;
   var cx=(p0[0]+p1[0]+p2[0])/3,cy=(p0[1]+p1[1]+p2[1])/3;function gx(p){var dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1;return[p[0]+dx/l*1.4,p[1]+dy/l*1.4]}var e0=gx(p0),e1=gx(p1),e2=gx(p2);tc.save();tc.beginPath();tc.moveTo(e0[0],e0[1]);tc.lineTo(e1[0],e1[1]);tc.lineTo(e2[0],e2[1]);tc.closePath();tc.clip();tc.setTransform(a*dpr,b*dpr,c*dpr,d*dpr,e*dpr,f*dpr);tc.drawImage(img,0,0);tc.restore()}
  for(var j2=0;j2<ny;j2++)for(var i2=0;i2<nx;i2++){var s00=[i2*W/nx,j2*H/ny],s10=[(i2+1)*W/nx,j2*H/ny],s01=[i2*W/nx,(j2+1)*H/ny],s11=[(i2+1)*W/nx,(j2+1)*H/ny];tri(G[j2][i2],G[j2][i2+1],G[j2+1][i2],s00,s10,s01);tri(G[j2][i2+1],G[j2+1][i2+1],G[j2+1][i2],s10,s11,s01)}}
 /* the broadcast picture: a close-up of the middle of the finished frame, grabbed at the end of each frame (the canvas is cleared before the next one starts) */
 function arenaCapture(){if(!ARN)return;if((ARN.capN++)%3)return;/* speed: the live screens update about 20 times a second, not every frame */var ox=ARN.ox;try{var CW=tc.canvas.width,CHh=tc.canvas.height;ox.fillStyle='#1a2040';ox.fillRect(0,0,480,270);ox.drawImage(tc.canvas,CW*.18,CHh*.3,CW*.64,CHh*.62,0,0,480,270);ox.fillStyle='rgba(255,255,255,.08)';ox.fillRect(0,0,480,270)}catch(x){}}
 /* the middle screen over the grandstand: the playoff bracket, like the championship's (drawn again only when the teams change) */
 function arenaBracket(bl,rd,qt){var A=ARN,k=bl.join(',')+'|'+rd.join(',')+'|'+qt;if(k===A.brkKey)return;A.brkKey=k;var x=A.bx;
  x.fillStyle='#14204a';x.fillRect(0,0,480,270);var g=x.createLinearGradient(0,0,480,270);g.addColorStop(0,'rgba(60,120,255,.35)');g.addColorStop(1,'rgba(20,30,80,0)');x.fillStyle=g;x.fillRect(0,0,480,270);
  x.fillStyle='#fff';x.font='900 20px Arial,sans-serif';x.textAlign='center';x.fillText('PLAYOFF BRACKET',240,28);x.font='700 12px Arial,sans-serif';x.fillStyle='#9fb2ff';x.fillText((qt||'').toUpperCase(),240,46);
  function box(cx,cy,a,b){x.fillStyle='#e3262d';x.fillRect(cx,cy,92,18);x.fillStyle='#1f6fd6';x.fillRect(cx,cy+20,92,18);x.fillStyle='#fff';x.font='700 12px Arial,sans-serif';x.textAlign='left';x.fillText(a,cx+6,cy+13);x.fillText(b,cx+6,cy+33)}
  function ln(x0,y0,x1,y1){x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.beginPath();x.moveTo(x0,y0);x.lineTo((x0+x1)/2,y0);x.lineTo((x0+x1)/2,y1);x.lineTo(x1,y1);x.stroke()}
  var R=(rd.filter(Boolean).join(' ')||'RED'),Bl=(bl.filter(Boolean).join(' ')||'BLUE');
  [[18,64,R,Bl],[18,112,'ALLIANCE 3','ALLIANCE 6'],[18,160,'ALLIANCE 2','ALLIANCE 7'],[18,208,'ALLIANCE 4','ALLIANCE 5']].forEach(function(m){box(m[0],m[1],m[2],m[3])});
  [[194,88,'W M1','W M2'],[194,184,'W M3','W M4']].forEach(function(m){box(m[0],m[1],m[2],m[3])});box(370,136,'FINALS','');
  ln(110,83,194,107);ln(110,131,194,107);ln(110,179,194,203);ln(110,227,194,203);ln(286,107,370,155);ln(286,203,370,155)}
 function arenaScore(){var r=0,b=0;try{var B=SB.br;['leave','park','hive','cell','flower','garden','foul'].forEach(function(k){r+=B.r[k]||0;b+=B.b[k]||0})}catch(x){}return[r,b]}
 function clockTxt(){var t=SB&&SB.t!=null?SB.t:0,left=t<30?30-t:t<33?0:153-t;left=Math.max(0,Math.ceil(left));return Math.floor(left/60)+':'+('0'+left%60).slice(-2)}
 function arenaScreens(){var A=ARN,ox=A.ox;/* left screen: the broadcast picture (the last frame of the game itself) */ox.fillStyle='rgba(0,0,0,.55)';ox.fillRect(0,236,480,34);ox.fillStyle='#fff';ox.font='700 18px Arial,sans-serif';ox.textAlign='left';ox.fillText('LIVE \u00b7 Field 1',12,259);ox.fillStyle='#e0242a';ox.beginPath();ox.arc(470,253,6,0,6.2832);ox.fill();
  /* the score bar hung under each live screen, like the championship broadcast board: blue alliance on the left, the clock in the middle, red on the right */
  var sx=A.sx,s=arenaScore(),B=(SB&&SB.br)||{r:{},b:{}},t0=SB&&SB.t!=null?SB.t:0,per=SB&&SB.over?'FINAL':t0<30?'AUTO':t0<33?'TRANSITION':t0>=123?'END GAME':'TELEOP';
  function tx(id){var e=document.getElementById(id);return e?e.textContent.trim():''}
  function side(x0,dir,bg,dark,teams,score,br){/* dir 1: score at the right end (blue); -1: at the left end (red) */
   sx.fillStyle=bg;sx.fillRect(x0,40,400,160);sx.fillStyle=dark;sx.fillRect(dir>0?x0+290:x0,40,110,160);
   sx.fillStyle='#fff';sx.font='900 76px "Barlow Condensed","Arial Narrow",Arial,sans-serif';sx.textAlign='center';sx.fillText(String(score),dir>0?x0+345:x0+55,148);
   var tx0=dir>0?x0+12:x0+122;sx.textAlign='left';teams.forEach(function(tm,k){sx.fillStyle='rgba(255,255,255,.92)';sx.fillRect(tx0,54+k*50,104,40);sx.fillStyle=dark;sx.font='800 30px "Barlow Condensed","Arial Narrow",Arial,sans-serif';sx.textAlign='center';sx.fillText(tm||'----',tx0+52,85+k*50)});
   [['HIVE',br.hive],['FLWR',br.flower],['GRDN',br.garden],['PARK',br.park]].forEach(function(it,k){var cx=(dir>0?x0+126:x0+236)+(k%2)*80,cy=54+(k>>1)*50;sx.fillStyle='rgba(0,0,0,.28)';sx.fillRect(cx,cy,74,40);sx.fillStyle='rgba(255,255,255,.75)';sx.font='700 13px Arial,sans-serif';sx.textAlign='left';sx.fillText(it[0],cx+5,cy+15);sx.fillStyle='#fff';sx.font='800 22px Arial,sans-serif';sx.textAlign='right';sx.fillText(String(it[1]||0),cx+69,cy+35)})}
  var key=[s[0],s[1],clockTxt(),per,Math.floor(t0/2),tx('sbteam'),tx('sbteam2'),tx('sbteamR1'),tx('sbteamR2'),tx('sbQT'),JSON.stringify(B)].join('|');
  if(key!==A.scoKey){A.scoKey=key;/* speed: the score bar is only redrawn when something on it changes */
  sx.fillStyle='#0a0c14';sx.fillRect(0,0,1000,200);sx.fillStyle='#e9edf5';sx.fillRect(0,0,1000,40);
  sx.fillStyle='#111';sx.font='italic 900 20px Arial,sans-serif';sx.textAlign='left';sx.fillText('FIRST TECH CHALLENGE',14,28);sx.textAlign='right';sx.font='800 20px Arial,sans-serif';sx.fillText((tx('sbQT')||'Qualification').toUpperCase(),986,28);sx.textAlign='center';sx.font='900 24px Arial,sans-serif';sx.fillText('BIOBUZZ',500,29);
  side(0,1,'#1f6fd6','#0b3f8f',[tx('sbteam'),tx('sbteam2')],s[1],B.b||{});side(600,-1,'#e3262d','#8e1015',[tx('sbteamR1'),tx('sbteamR2')],s[0],B.r||{});
  sx.fillStyle='#fff';sx.fillRect(404,44,192,152);sx.fillStyle='#111';sx.font='900 72px "Barlow Condensed","Arial Narrow",Arial,sans-serif';sx.textAlign='center';sx.fillText(clockTxt(),500,150);sx.fillStyle=per==='AUTO'?'#1f6fd6':per==='END GAME'?'#c4141c':'#333';sx.font='800 18px Arial,sans-serif';sx.fillText(per,500,74);sx.fillStyle='#ddd';sx.fillRect(404,176,192,20);sx.fillStyle='#e8b81a';sx.fillRect(404,176,192*Math.max(0,Math.min(1,t0/153)),20)}
  arenaBracket([tx('sbteam'),tx('sbteam2')],[tx('sbteamR1'),tx('sbteamR2')],tx('sbQT'));
}
 /* SHADOW of a robot drawn from pictures: its chassis and its tower as two boxes, slid down along the light onto the floor, filled as one soft blurred shape */
 function hull2(P){P.sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});function cr(o,a,b){return(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])}var L=[],U=[],i;for(i=0;i<P.length;i++){while(L.length>=2&&cr(L[L.length-2],L[L.length-1],P[i])<=0)L.pop();L.push(P[i])}for(i=P.length-1;i>=0;i--){while(U.length>=2&&cr(U[U.length-2],U[U.length-1],P[i])<=0)U.pop();U.push(P[i])}U.pop();L.pop();return L.concat(U)}
 function boxShadow(K,sw){var cs=Math.cos(K.psi),sn=Math.sin(K.psi),q=[0,0,0],OFF=10000;tc.save();tc.beginPath();
  [[-.21,.36,-.22,.22,.32],[-.15,.12,-.13,.13,.85]].forEach(function(B){var P=[];for(var a=0;a<4;a++)for(var hh=0;hh<2;hh++){var lx=B[a&1],lz=B[2+(a>>1)],y=hh?B[4]:0,wx=K.x+lx*cs+lz*sn-SLD[0]*y/SLD[1],wz=K.z-lx*sn+lz*cs-SLD[2]*y/SLD[1];pj(wx,.002,wz,q);if(q[0]<NEAR)return;P.push([q[1],q[2]])}
   var Hh=hull2(P);tc.moveTo(Hh[0][0]-OFF,Hh[0][1]);for(var k=1;k<Hh.length;k++)tc.lineTo(Hh[k][0]-OFF,Hh[k][1]);tc.closePath()});
  tc.shadowColor='rgba(0,0,0,.45)';tc.shadowBlur=Math.max(2,sw*.07)*dpr;tc.shadowOffsetX=OFF*dpr;tc.fillStyle='#000';tc.fill();tc.restore()}
 /* STAGE LIGHTS: six moving show spotlights on the rig, like a concert or championship stage. Each lamp fades through a cycle of saturated colours (orange, purple, green, cyan, yellow, pink, blue), each at its own point in the cycle, and throws a wide soft cone of light through the haze down to a big wash of colour on the floor that roams around the field. Settings: Stage lights */
 var SLPAL=[[255,130,30],[170,70,255],[50,230,110],[30,200,255],[255,215,40],[255,50,150],[60,100,255]],SLP=[[-3.2,5.15,-3.2],[0,5.15,-3.6],[3.2,5.15,-3.2],[3.2,5.15,3.2],[0,5.15,3.6],[-3.2,5.15,3.2]],SLN4=6,SLR=.95,SLN=28,SLC=[];
 function slCol(i,t){var u=(t*.16+i*1.17)%SLPAL.length,a=Math.floor(u),f=u-a,e=f<.6?0:(f-.6)/.4;e=e*e*(3-2*e);var A=SLPAL[a],B=SLPAL[(a+1)%SLPAL.length];return[Math.round(A[0]+(B[0]-A[0])*e),Math.round(A[1]+(B[1]-A[1])*e),Math.round(A[2]+(B[2]-A[2])*e)]}
 function slTarget(i){var t=performance.now()/1000;return[1.4*Math.sin(t*.47+i*1.9)*Math.cos(t*.17+i*.8),0,1.4*Math.sin(t*.39+i*2.6+1)]}
 /* the spot's circle on the floor, as screen points (null if any of it is behind the camera) */
 function slRing(T,R){var o=[],q=[0,0,0];for(var k=0;k<SLN;k++){var a=k/SLN*6.2832;pj(T[0]+Math.cos(a)*R,.003,T[2]+Math.sin(a)*R,q);if(q[0]<NEAR)return null;o.push([q[1],q[2]])}return o}
 function slPath(P){tc.beginPath();tc.moveTo(P[0][0],P[0][1]);for(var k=1;k<P.length;k++)tc.lineTo(P[k][0],P[k][1]);tc.closePath()}
 function stageLights(sc,ph){if(window.BB_SLT===false||window.BB_NOBG)return;var q=[0,0,0],qa=[0,0,0],qb=[0,0,0];tc.save();tc.globalCompositeOperation='lighter';
  var tnow=performance.now()/1000;for(var i=0;i<SLN4;i++){var T=slTarget(i),C=SLC[i]=slCol(i,tnow),cc='rgba('+C[0]+','+C[1]+','+C[2]+',',ring=slRing(T,SLR);if(!ring)continue;pj(T[0],.003,T[2],q);
   if(ph===0){/* the spot on the floor: bright, with a crisper edge like a real spotlight */pj(T[0]+SLR,.003,T[2],qa);pj(T[0],.003,T[2]+SLR,qb);tc.save();tc.setTransform((qa[1]-q[1])*dpr,(qa[2]-q[2])*dpr,(qb[1]-q[1])*dpr,(qb[2]-q[2])*dpr,q[1]*dpr,q[2]*dpr);var g=tc.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,cc+'.12)');g.addColorStop(.55,cc+'.08)');g.addColorStop(.85,cc+'.035)');g.addColorStop(1,cc+'0)');tc.fillStyle=g;tc.beginPath();tc.arc(0,0,1,0,6.2832);tc.fill();tc.restore();
    var halo=slRing(T,SLR*1.5);if(halo){slPath(halo);tc.fillStyle=cc+'.025)';tc.fill()}}
   else if(QL<2){/* the cone: the outline of the lamp shining onto the circle. Close to the camera the cone starts a little way down, so it never fills the screen */
    var S0=SLP[i],Sp=S0,dS=adep(S0),dT=adep([T[0],.003,T[2]]),MIN=2.2;if(dS<MIN&&dT>MIN){var u=(MIN-dT)/(dS-dT);Sp=[T[0]+(S0[0]-T[0])*u,.003+(S0[1]-.003)*u,T[2]+(S0[2]-T[2])*u]}else if(dS<MIN)continue;
    pj(Sp[0],Sp[1],Sp[2],qa);if(qa[0]<NEAR)continue;var fade=Sp===S0?1:0;
    [[1,.03],[.6,.034],[.3,.03]].forEach(function(L){var P=L[0]===1?ring:slRing(T,SLR*L[0]);if(!P)return;var Hh=hull2(P.concat([[qa[1],qa[2]]])),bg=tc.createLinearGradient(qa[1],qa[2],q[1],q[2]);bg.addColorStop(0,cc+(L[1]*.4*fade)+')');bg.addColorStop(.6,cc+(L[1]*.8)+')');bg.addColorStop(1,cc+L[1]+')');tc.fillStyle=bg;slPath(Hh);tc.fill()});
    if(fade){pj(S0[0],S0[1],S0[2],qb);if(qb[0]>NEAR)aglare(qb,Math.min(40,Math.max(3,.6*CH.fp*sc*KZ/qb[0])),cc,true)}}}
  tc.restore()}
 /* depth of a point in front of the camera, and a 3D line added to the current path, cut off where it goes behind the camera */
 function adep(p){var f=CAMW.k0;return f[0]*p[0]+f[1]*p[1]+f[2]*p[2]+f[3]}
 var ATA=[0,0,0],ATB=[0,0,0];
 function aseg(a,b){var N=NEAR+.02,da=adep(a),db=adep(b);if(da<N&&db<N)return;if(da<N){var t=(N-da)/(db-da);a=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}else if(db<N){var t2=(N-db)/(da-db);b=[b[0]+(a[0]-b[0])*t2,b[1]+(a[1]-b[1])*t2,b[2]+(a[2]-b[2])*t2]}pj(a[0],a[1],a[2],ATA);pj(b[0],b[1],b[2],ATB);tc.moveTo(ATA[1],ATA[2]);tc.lineTo(ATB[1],ATB[2])}
 function strokeSegs(L,col,lw){tc.beginPath();for(var i=0;i<L.length;i++)aseg(L[i][0],L[i][1]);tc.strokeStyle=col;tc.lineWidth=lw;tc.stroke()}
 /* a bright light seen straight on: a soft halo and a four-point star, like a camera sees a stage light */
 function aglare(q,r,col,star){var g=tc.createRadialGradient(q[1],q[2],0,q[1],q[2],r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.12,col+'.6)');g.addColorStop(.4,col+'.14)');g.addColorStop(1,col+'0)');tc.fillStyle=g;tc.fillRect(q[1]-r,q[2]-r,r*2,r*2);
  if(star){tc.strokeStyle=col+'.35)';tc.lineWidth=1;tc.beginPath();tc.moveTo(q[1]-r*2.2,q[2]);tc.lineTo(q[1]+r*2.2,q[2]);tc.moveTo(q[1],q[2]-r*2.2);tc.lineTo(q[1],q[2]+r*2.2);tc.moveTo(q[1]-r,q[2]-r);tc.lineTo(q[1]+r,q[2]+r);tc.moveTo(q[1]-r,q[2]+r);tc.lineTo(q[1]+r,q[2]-r);tc.stroke()}}
 /* ARENA, after the FTC World Championship: a dark hall under blue-lit steel roof trusses with rows of downlights; one tiered grandstand behind the field
    with white aisle stairs and an LED rail, and three big screens hung above it (live picture, playoff bracket, live picture); fans standing on the floor
    in front of the stage; black curtains and the hall walls (red panels on one side) at the sides; a lighting rig over the stage throwing beams;
    and the field in the middle of a long black stage with LED score screens along its front and back and amber LED lines
    that reflect in the shiny hall floor */
 function drawArena(sc){if(window.BB_NOBG)return;/* Settings: hide the arena background */arenaInit();var RA0=3.7,Y0=STG.y0,SX=STG.x,SZ=STG.z,A=ARN,lo=QL>=2,q=[0,0,0],PXM=CH.fp*sc*KZ,cam=[CAMW.x,CAMW.y,CAMW.z],HX=HALL.x,HZ0=HALL.z0,HZ1=HALL.z1;

  /* one person standing (or sitting at a table) at P.x,P.z on a floor at height P.by: legs, shoes, a torso with rounded shoulders, arms, head and hair */
  function personAt(P){var d=adep([P.x,(P.by||0)+1,P.z]);if(d<1.4)return;/* too close to the camera: leave them out rather than fill the screen */
    var jump=P.dt?.14*CHR*Math.abs(Math.sin(TN*6+P.ph)):0,sway=.03*Math.sin(TN*.9+P.ph),y0=(P.by||0)+jump,top=(P.by||0)+P.h+jump,hb=[0,0,0],ht=[0,0,0];pj(P.x+sway,y0,P.z,hb);pj(P.x+sway,top,P.z,ht);if(hb[0]<NEAR||ht[0]<NEAR)return;
    var Hp=hb[2]-ht[2],bw=Hp*.25,hr=Hp*.072,cx=ht[1],ty=ht[2]+hr*2.15,th=Hp*.38,lg=Hp*.46,shirt=P.c==='stripe'?'#ececec':P.c;
    function rr(x,y,w2,h2,r2){tc.beginPath();if(tc.roundRect)tc.roundRect(x,y,w2,h2,r2);else tc.rect(x,y,w2,h2);tc.fill()}
    tc.fillStyle='#1c2029';rr(cx-bw*.4,ty+th-2,bw*.36,lg,bw*.12);rr(cx+bw*.04,ty+th-2,bw*.36,lg,bw*.12);/* legs */
    tc.fillStyle='#0c0d10';rr(cx-bw*.45,ty+th+lg-3,bw*.42,Hp*.04,2);rr(cx+bw*.03,ty+th+lg-3,bw*.42,Hp*.04,2);/* shoes */
    var cheer=P.dt&&CHR>.2;tc.fillStyle=shirt;
    if(!cheer){rr(cx-bw*.68,ty+bw*.08,bw*.2,th*.92,bw*.1);rr(cx+bw*.48,ty+bw*.08,bw*.2,th*.92,bw*.1)}/* arms at the sides */
    tc.beginPath();if(tc.roundRect)tc.roundRect(cx-bw/2,ty,bw,th,[bw*.35,bw*.35,bw*.08,bw*.08]);else tc.rect(cx-bw/2,ty,bw,th);tc.fill();/* torso with rounded shoulders */
    if(P.c==='stripe'){tc.save();tc.clip();tc.fillStyle='#141414';for(var st=0;st<6;st++)tc.fillRect(cx-bw/2+st*bw/6+bw/24,ty,bw/14,th);tc.restore()}
    var sh=tc.createLinearGradient(cx-bw/2,0,cx+bw/2,0);sh.addColorStop(0,'rgba(0,0,0,.32)');sh.addColorStop(.55,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(255,255,255,.08)');tc.fillStyle=sh;rr(cx-bw/2,ty,bw,th,bw*.3);/* soft shading from the stage lights */
    if(cheer){var up=Math.abs(Math.sin(TN*6+P.ph));tc.strokeStyle=shirt;tc.lineCap='round';tc.lineWidth=Math.max(1.5,bw*.2);tc.beginPath();tc.moveTo(cx-bw*.42,ty+bw*.15);tc.lineTo(cx-bw*.8,ty-Hp*(.12+.1*up));tc.moveTo(cx+bw*.42,ty+bw*.15);tc.lineTo(cx+bw*.8,ty-Hp*(.12+.1*up));tc.stroke()}/* arms up to cheer */
    tc.fillStyle='#a07c64';tc.fillRect(cx-hr*.45,ty-hr*.5,hr*.9,hr*.7);tc.beginPath();tc.arc(cx,ht[2]+hr*1.05,hr,0,6.2832);tc.fill();/* neck and head */
    tc.fillStyle=P.hair||(P.hair=['#2a1c14','#4a3020','#151515','#7a5a30'][Math.floor(P.ph*.63)%4]);tc.beginPath();tc.arc(cx,ht[2]+hr*.95,hr*1.02,Math.PI*1.02,Math.PI*1.98);tc.fill();/* hair */
    if(P.sit){tc.globalCompositeOperation='lighter';var lq=[0,0,0];pj(P.x,(P.by||0)+.8,P.z+.25,lq);if(lq[0]>NEAR)aglare(lq,Math.max(2,.12*PXM/lq[0]),'rgba(140,190,255,',false);tc.globalCompositeOperation='source-over'}}
  /* is anything of a box (half sizes hx, hy) round a point on screen? */
  function onScr(x,y,z,hx,hy){var q=[0,0,0],x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,any=false;for(var a=0;a<8;a++){pj(x+(a&1?hx:-hx),y+(a&2?hy:-hy),z+(a&4?hx:-hx),q);if(q[0]<NEAR)continue;any=true;if(q[1]<x0)x0=q[1];if(q[1]>x1)x1=q[1];if(q[2]<y0)y0=q[2];if(q[2]>y1)y1=q[2]}return any&&x1>0&&x0<w&&y1>0&&y0<h}
  /* a box seen in perspective: only the faces turned to the camera, sides first and the top last */
  function box3(c,hx,hy,hz,top,side,side2){var cam=[CAMW.x,CAMW.y,CAMW.z],x0=c[0]-hx,x1=c[0]+hx,y0=c[1]-hy,y1=c[1]+hy,z0=c[2]-hz,z1=c[2]+hz;
   if(cam[0]<x0)quadStrips([x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0],1,side2||side);if(cam[0]>x1)quadStrips([x1,y1,z1],[x1,y1,z0],[x1,y0,z0],[x1,y0,z1],1,side2||side);
   if(cam[2]<z0)quadStrips([x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0],1,side);if(cam[2]>z1)quadStrips([x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1],1,side);
   if(cam[1]>y1)quadStrips([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],1,top)}
  /* a real robot (its CAD model, drawn like the robots in the match) standing anywhere in the hall; the block robot below is the fallback */
  function cadBot(key,model,team,x,y,z,psi,th,wa){var B=A.bots||(A.bots={}),r=B[key];if(!r)r=B[key]={id:900+Object.keys(B).length,model:model,team:team,KS:{x:0,z:0,psi:0,vx:0,vz:0,wa:[0,0,0,0]},TS:{th:0,t2:{rel:0},cool:0},IN:{stored:[],CAP:[],sp:0},RMS:{a:104.6,goal:104.6,stk:RMS.stk,busy:[0,0,0,0]},LFT:{L:0,goal:0},KEYS:{}};
   r.KS.x=x;r.KS.z=z;r.KS.psi=psi;r.TS.th=th||0;if(wa)r.KS.wa=[wa,wa,wa,wa];
   var pv={KS:KS,IN:IN,TS:TS,RMS:RMS,LFT:LFT,KEYS:KEYS,id:CURR,model:CURMD,team:CURT},ok=false;GLYO=y;setCtx(r);try{ok=aiGL(r)}catch(e){ok=false}finally{GLYO=0;setCtx(pv)}return ok}
  /* a competition robot driving on a side field or sitting on its cart: chassis, coloured bumpers, a dark top with a turret */
  function robo(x,y,z,team,sz){var s2=sz||1,b=team==='b'?'#2a5fd6':'#d0353f';box3([x,y+.05*s2,z],.21*s2,.05*s2,.21*s2,b,b,b);box3([x,y+.2*s2,z],.17*s2,.1*s2,.17*s2,'#3b3f48','#2a2d34','#24272d');box3([x+.03*s2,y+.34*s2,z],.07*s2,.04*s2,.07*s2,'#9aa3b5','#5d6470')}
  /* THE OTHER FIELDS in the hall (a field either side of the stage, like the divisions at Worlds): perimeter, hive, robots running a match,
     their drive teams, a referee and people watching */
  function sideFields(TN){var out=[];[[-9.4,-.6,'Field 2'],[9.4,-.6,'Field 3']].forEach(function(F,fi){var cx=F[0],cz=F[1],fy=Y0+.06,E=1.83;if(!onScr(cx,fy,cz,2.3,1.6))return;/* speed: a field you can't see costs nothing */
    box3([cx,Y0+.03,cz],2.25,.03,2.25,'#1a1b21','#111216');quadStrips([cx-E,fy,cz-E],[cx+E,fy,cz-E],[cx+E,fy,cz+E],[cx-E,fy,cz+E],6,'#55575d');
    tc.beginPath();for(var t=-E;t<=E+.01;t+=E/3){aseg([cx+t,fy+.002,cz-E],[cx+t,fy+.002,cz+E]);aseg([cx-E,fy+.002,cz+t],[cx+E,fy+.002,cz+t])}tc.strokeStyle='rgba(30,32,38,.7)';tc.lineWidth=1;tc.stroke();
    /* THE REAL FIELD from the CAD (the hive, flowers, gardens and everything else), moved to this spot; far parts first, tiny parts left out */
    if(QL===0){var ids=A.fmIds||(A.fmIds=FM.M.map(function(m,k){return k}).filter(function(k){return FM.M[k].r>=.05}));
    var ord=ids.map(function(k){var m=FM.M[k];return[k,adep([m.cx+cx,m.cy+fy,m.cz+cz])]}).sort(function(a,b){return b[1]-a[1]});
    FOX=cx;FOY=fy;FOZ=cz;try{ord.forEach(function(o){if(o[1]>NEAR+.1)drawChunk(o[0])})}finally{FOX=FOY=FOZ=0}}
    /* robots playing: each follows its own loop round the field (the real robots: 35858, Supernova, ICE, Vespa, Murphy's Law...) */var MD=fi?[6,4,5,0]:[0,3,4,6];for(var k=0;k<4;k++){var sp=.32+.05*k,a=TN*sp+k*1.7+fi*2.1,rx=1.05+.15*(k&1),px=cx+Math.cos(a)*rx,pz=cz+Math.sin(a*1.25)*1.05,vx=-Math.sin(a)*rx,vz=Math.cos(a*1.25)*1.3;out.push({bot:1,key:'f'+fi+k,m:MD[k],t:k<2?'b':'r',x:px,y:fy,z:pz,psi:Math.atan2(-vz,vx),th:Math.sin(TN*.7+k)*1.2,wa:TN*8})}
    /* the clear perimeter wall with its top rail */for(var sd=0;sd<4;sd++){var a2=sd===0?[cx-E,cz-E]:sd===1?[cx+E,cz-E]:sd===2?[cx+E,cz+E]:[cx-E,cz+E],b2=sd===0?[cx+E,cz-E]:sd===1?[cx+E,cz+E]:sd===2?[cx-E,cz+E]:[cx-E,cz-E];quadStrips([a2[0],fy+.31,a2[1]],[b2[0],fy+.31,b2[1]],[b2[0],fy,b2[1]],[a2[0],fy,a2[1]],2,'rgba(190,212,245,.10)');tc.beginPath();aseg([a2[0],fy+.31,a2[1]],[b2[0],fy+.31,b2[1]]);tc.strokeStyle='rgba(200,205,215,.85)';tc.lineWidth=1.5;tc.stroke()}
    /* a light over the field */tc.globalCompositeOperation='lighter';var Lq=[0,0,0];pj(cx,fy,cz,Lq);if(Lq[0]>NEAR){var lr=Math.min(w,3*PXM/Lq[0]),lg=tc.createRadialGradient(Lq[1],Lq[2],0,Lq[1],Lq[2],lr);lg.addColorStop(0,'rgba(200,215,255,.10)');lg.addColorStop(1,'rgba(200,215,255,0)');tc.fillStyle=lg;tc.fillRect(Lq[1]-lr,Lq[2]-lr,lr*2,lr*2)}tc.globalCompositeOperation='source-over';
    /* its people: drive teams on the far side, a referee, and a little crowd watching from the near side */
    var ppl=A['sf'+fi]||(A['sf'+fi]=(function(){var L=[];for(var k=0;k<3;k++){L.push({x:cx-1.1+(k-1)*.5,z:cz+2.45,c:'#2f5fd0',dt:1,ph:Math.random()*6.28,h:1.65,by:Y0});L.push({x:cx+1.1+(k-1)*.5,z:cz+2.45,c:'#c83040',dt:1,ph:Math.random()*6.28,h:1.65,by:Y0})}
     L.push({x:cx+(fi?-2.4:2.4),z:cz+.2,c:'stripe',ph:1,h:1.75,by:Y0});var sh=['#5a2a30','#26385e','#5e5634','#2a4a34','#41305a','#5c5e66','#264a50','#8c8e96'];
     for(var n=0;n<14;n++)L.push({x:cx-1.9+n*.29+Math.random()*.1,z:cz-2.6-Math.random()*.9,c:sh[n%sh.length],ph:Math.random()*6.28,h:1.55+Math.random()*.25,by:Y0,dt:Math.random()<.3?1:0});return L})());
    /* (no people at the other fields: they hid the field) */});return out}
  /* THE QUEUE beside the stage: the next teams waiting with their robots on carts, behind a belt barrier; and the PITS on the other side: work tables, tool boxes and laptops */
  function queuePits(TN){var out=[],Q=A.queue||(A.queue=(function(){var L=[];for(var k=0;k<6;k++){var z=-2.6+k*1.05;L.push({cart:1,x:6.0,z:z,t:k%2?'r':'b',m:[0,3,4,6,5,1][k],key:'q'+k})}/* (no team members standing by the carts) */
     for(var t=0;t<4;t++){var z2=-2.4+t*1.6;L.push({table:1,x:-6.2,z:z2})}/* (no people at the pit tables) */return L})());
    /* the belt barrier along the queue lane */tc.beginPath();for(var z3=-3.2;z3<=3.3;z3+=1.3){aseg([5.0,Y0,z3],[5.0,Y0+.95,z3]);if(z3+1.3<=3.4)aseg([5.0,Y0+.9,z3],[5.0,Y0+.9,z3+1.3])}tc.strokeStyle='rgba(170,175,190,.8)';tc.lineWidth=1.5;tc.stroke();
    tc.beginPath();for(var z4=-3.2;z4+1.3<=3.4;z4+=1.3)aseg([5.0,Y0+.88,z4],[5.0,Y0+.88,z4+1.3]);tc.strokeStyle='rgba(40,90,220,.9)';tc.lineWidth=2;tc.stroke();
    Q.forEach(function(o){out.push(o)});return out}
  function drawThing(o,TN){if(o.bot){if(QL>0||adep([o.x,o.y,o.z])>9||!cadBot(o.key,o.m,o.t,o.x,o.y,o.z,o.psi,o.th,o.wa))robo(o.x,o.y,o.z,o.t);return}if(o.cart){box3([o.x,Y0+.33,o.z],.36,.03,.28,'#2c2f36','#1b1d22');tc.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){aseg([o.x+q[0]*.32,Y0+.05,o.z+q[1]*.24],[o.x+q[0]*.32,Y0+.3,o.z+q[1]*.24])});tc.strokeStyle='rgba(120,125,135,.9)';tc.lineWidth=1.5;tc.stroke();if(QL>0||adep([o.x,Y0+.4,o.z])>8||!cadBot(o.key,o.m,o.t,o.x,Y0+.36,o.z,Math.PI,0,0))robo(o.x,Y0+.36,o.z,o.t,.95);return}
   if(o.table){box3([o.x,Y0+.74,o.z],.7,.02,.35,'#3a3328','#2a251e');tc.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){aseg([o.x+q[0]*.65,Y0,o.z+q[1]*.3],[o.x+q[0]*.65,Y0+.72,o.z+q[1]*.3])});tc.strokeStyle='rgba(90,90,100,.9)';tc.lineWidth=1.5;tc.stroke();
    box3([o.x-.35,Y0+.86,o.z],.16,.1,.12,'#c0262e','#8e1c22');box3([o.x+.25,Y0+.77,o.z+.05],.14,.01,.1,'#2a2d34','#1b1d22');robo(o.x+.25,Y0+.76,o.z-.1,'b',.7);
    tc.globalCompositeOperation='lighter';var lq=[0,0,0];pj(o.x+.25,Y0+.85,o.z+.05,lq);if(lq[0]>NEAR)aglare(lq,Math.max(2,.1*PXM/lq[0]),'rgba(140,190,255,',false);tc.globalCompositeOperation='source-over';return}
   personAt(o)}
  var g=tc.createLinearGradient(0,0,0,h);g.addColorStop(0,'#06070b');g.addColorStop(.45,'#08090e');g.addColorStop(1,'#040406');arenaScreens();tc.fillStyle=g;tc.fillRect(0,0,w,h);
  /* the roof deck, washed with blue from the lights under it, and the trusses */
  quadStrips([-HX,8.3,HZ0],[HX,8.3,HZ0],[HX,8.3,HZ1],[-HX,8.3,HZ1],10,'#0a1636');
  tc.globalCompositeOperation='lighter';A.lights.forEach(function(L){pj(L[0],L[1],L[2],q);if(q[0]<NEAR)return;var rr=Math.min(w*.7,9*PXM/q[0]),gg=tc.createRadialGradient(q[1],q[2],0,q[1],q[2],rr);gg.addColorStop(0,L[3]+'.14)');gg.addColorStop(.35,L[3]+'.05)');gg.addColorStop(1,L[3]+'0)');tc.fillStyle=gg;tc.fillRect(q[1]-rr,q[2]-rr,rr*2,rr*2)});tc.globalCompositeOperation='source-over';
  strokeSegs(A.WEB,'rgba(55,85,200,'+(lo?.35:.6)+')',1.2);strokeSegs(A.CH0,'rgba(80,115,235,.9)',2.4);/* the roof trusses, lit blue from below like a big event hall *//* dark steel trusses */
  /* the hall's walls: dark, with red panels low on the right-hand wall; the back wall behind the grandstand */
  quadStrips([-HX,8.3,HZ1],[HX,8.3,HZ1],[HX,Y0,HZ1],[-HX,Y0,HZ1],6,'#0a0c16');quadStrips([-HX,8.3,HZ0],[HX,8.3,HZ0],[HX,Y0,HZ0],[-HX,Y0,HZ0],6,'#0a0c16');
  [-1,1].forEach(function(sd){var x=sd*HX;quadStrips([x,8.3,HZ0],[x,8.3,HZ1],[x,Y0,HZ1],[x,Y0,HZ0],8,'#0d0f15')});
  /* warm wall-wash lights grazing the hall walls */tc.globalCompositeOperation='lighter';[-1,1].forEach(function(sd){for(var wz=HZ0+3;wz<GS.z0;wz+=4.5){pj(sd*(HX-.05),Y0+2.2,wz,q);if(q[0]<NEAR)continue;var rr=Math.min(w*.5,3.2*PXM/q[0]),gw=tc.createRadialGradient(q[1],q[2],0,q[1],q[2],rr);var wc=(Math.round(wz)&1)?'rgba(110,70,255,':'rgba(40,120,255,';gw.addColorStop(0,wc+'.13)');gw.addColorStop(1,wc+'0)');tc.fillStyle=gw;tc.fillRect(q[1]-rr,q[2]-rr,rr*2,rr*2)}});tc.globalCompositeOperation='source-over';
  /* the hall floor: dark and a little shiny */
  quadStrips([-HX,Y0,HZ0],[HX,Y0,HZ0],[HX,Y0,HZ1],[-HX,Y0,HZ1],12,'#101116');pj(0,Y0,0,q);if(q[0]>NEAR){var fr=Math.min(w,9*PXM/q[0]),gf=tc.createRadialGradient(q[1],q[2],0,q[1],q[2],fr);gf.addColorStop(0,'rgba(150,165,200,.07)');gf.addColorStop(1,'rgba(150,165,200,0)');tc.fillStyle=gf;tc.fillRect(q[1]-fr,q[2]-fr,fr*2,fr*2)}/* polished concrete: the stage lighting reflects softly around it */
  /* black pipe-and-drape curtains along both sides of the floor */
  [-1,1].forEach(function(sd){var x=sd*(HX-2.5);quadStrips([x,Y0+2.6,HZ0+1],[x,Y0+2.6,GS.z0-.4],[x,Y0,GS.z0-.4],[x,Y0,HZ0+1],8,'#07070a');if(!lo){tc.beginPath();for(var zz=HZ0+1.5;zz<GS.z0-.4;zz+=.6)aseg([x,Y0+2.6,zz],[x,Y0,zz]);tc.strokeStyle='rgba(30,30,40,.6)';tc.lineWidth=1;tc.stroke()}});
  /* THE GRANDSTAND: a slope of seat rows, with a line along every row, three white aisle stairs and an LED rail along its front */
  var gy0=GS.y0+.3,gy1=GS.y0+.3+GS.h;(function(){var NR=GS.rows,dh=GS.h/NR,dz=(GS.z1-GS.z0)/NR;for(var k=NR-1;k>=0;k--){var ya=gy0+k*dh,za=GS.z0+k*dz;quadStrips([-GS.w,ya+dh,za],[GS.w,ya+dh,za],[GS.w,ya,za],[-GS.w,ya,za],6,'#0c0f17');quadStrips([-GS.w,ya+dh,za],[GS.w,ya+dh,za],[GS.w,ya+dh,za+dz],[-GS.w,ya+dh,za+dz],6,k&1?'#1b2133':'#181e2e')}
   /* the hand rail along the top and the glass rail along the front */tc.beginPath();aseg([-GS.w,gy1+1.0,GS.z1],[GS.w,gy1+1.0,GS.z1]);for(var rx=-GS.w;rx<=GS.w+.01;rx+=1.25)aseg([rx,gy1,GS.z1],[rx,gy1+1.0,GS.z1]);tc.strokeStyle='rgba(150,160,180,.55)';tc.lineWidth=1.3;tc.stroke()})();/* navy seating */
  quadStrips([-GS.w,gy0,GS.z0],[GS.w,gy0,GS.z0],[GS.w,Y0,GS.z0],[-GS.w,Y0,GS.z0],4,'#08080c');
  [-1,1].forEach(function(sd){var x=sd*GS.w;quadStrips([x,gy0,GS.z0],[x,gy1,GS.z1],[x,Y0,GS.z1],[x,Y0,GS.z0],4,'#0a0a12')});
  if(!lo){tc.beginPath();for(var rw=0;rw<12;rw++){var u=rw/11,yy=gy0+u*GS.h+.12,zz=GS.z0+.1+u*(GS.z1-GS.z0-.2);aseg([-GS.w,yy,zz],[GS.w,yy,zz])}tc.strokeStyle='rgba(0,0,0,.55)';tc.lineWidth=2;tc.stroke();tc.beginPath();for(var rw2=0;rw2<12;rw2++){var u2=rw2/11,yy2=gy0+u2*GS.h+.3,zz2=GS.z0+.05+u2*(GS.z1-GS.z0-.2);aseg([-GS.w,yy2,zz2],[GS.w,yy2,zz2])}tc.strokeStyle='rgba(70,88,130,.35)';tc.lineWidth=1;tc.stroke()}/* each row: a shadow line and the lit edge of the seat backs */
  GS.aisles.forEach(function(ax){quadStrips([ax-.32,gy0+.02,GS.z0],[ax+.32,gy0+.02,GS.z0],[ax+.32,gy1+.02,GS.z1],[ax-.32,gy1+.02,GS.z1],6,'#22252d');if(!lo){tc.beginPath();for(var st=0;st<=24;st++){var us=st/24;aseg([ax-.32,gy0+.03+us*GS.h,GS.z0+us*(GS.z1-GS.z0)],[ax+.32,gy0+.03+us*GS.h,GS.z0+us*(GS.z1-GS.z0)])}tc.strokeStyle='rgba(150,155,170,.22)';tc.lineWidth=1;tc.stroke()}});/* aisle stairs: dark concrete with a nosing line on each step */
  /* the crowd: one fill per shirt colour and one per skin tone */
  /* THE CROWD IS ALIVE: everyone sways a little; when either alliance scores the stands jump and cheer for a couple of seconds (louder for big plays), and some fans hold up signs */
  var TN=performance.now()/1000,SC2=arenaScore(),TOT=SC2[0]+SC2[1];if(A.lastTot==null)A.lastTot=TOT;if(TOT!==A.lastTot){A.cheer=TN;A.cheerK=Math.min(1,.45+Math.abs(TOT-A.lastTot)/25);A.lastTot=TOT}if(SB.over&&!A.endCheer){A.endCheer=1;A.cheer=TN;A.cheerK=1}if(!SB.over)A.endCheer=0;
  var CHR=Math.max(0,1-(TN-(A.cheer==null?-99:A.cheer))/2.6)*(A.cheerK||0),SGN=[];
  var G=A.shirts.map(function(){return[]}),Hd=A.skins.map(function(){return[]});A.crowd.forEach(function(p){var bob=(.012+.16*CHR*(.3+.7*p.jx))*Math.abs(Math.sin(TN*(4.5+p.jx*3.5)+p.ph));pj(p.x,p.y+bob,p.z,q);if(p.sg>=0&&q[0]>NEAR)SGN.push([q[1],q[2],p.sg,p.ph,q[0]]);if(q[0]<NEAR||q[1]<-20||q[1]>w+20||q[2]<-20||q[2]>h+20)return;var r=Math.max(.6,.27*PXM/q[0]);G[p.c].push(q[1],q[2],r,p.jx>.45?1:0);Hd[p.s].push(q[1],q[2],r)});
  tc.globalAlpha=.95;G.forEach(function(L,ci){if(!L.length)return;tc.beginPath();for(var i=0;i<L.length;i+=4){var r=L[i+2];if(r<1.6){tc.rect(L[i]-r*.45,L[i+1]-r*.45,r*.9,r*.9)}else{var bx=L[i]-r*.38,by=L[i+1]-r*.28,bw=r*.76,bh=r*1.05,cr=Math.min(r*.22,bw/2);tc.moveTo(bx+cr,by);tc.arcTo(bx+bw,by,bx+bw,by+bh,cr);tc.lineTo(bx+bw,by+bh);tc.lineTo(bx,by+bh);tc.arcTo(bx,by,bx+bw,by,cr);tc.closePath();if(r>=3&&!QL){if(L[i+3]&&CHR>.25){tc.rect(bx-r*.12,by-r*.75,r*.16,r*.85);tc.rect(bx+bw-r*.04,by-r*.75,r*.16,r*.85)}else{tc.rect(bx-r*.14,by+r*.1,r*.16,bh*.7);tc.rect(bx+bw-r*.02,by+r*.1,r*.16,bh*.7)}}}}tc.fillStyle=A.shirts[ci];tc.fill()});/* solid people with rounded shoulders */
  Hd.forEach(function(L,ci){if(!L.length)return;tc.beginPath();for(var i=0;i<L.length;i+=3){var r=L[i+2];if(r<1.6)continue;tc.moveTo(L[i]+r*.21,L[i+1]-r*.52);tc.arc(L[i],L[i+1]-r*.52,r*.21,0,6.2832)}tc.fillStyle=A.skins[ci];tc.fill()});tc.globalAlpha=1;
  /* signs held up over the heads (raised higher while cheering) */if(QL<2){var SCOL=['#e8e8ee','#d83a4a','#2f6fe0','#f2c230','#38b36a'];SGN.forEach(function(S){var r=Math.max(.6,.27*PXM/Math.max(NEAR,S[4]));if(r<1.4)return;var lift=r*(1.1+.6*CHR*Math.abs(Math.sin(TN*5+S[3])));tc.fillStyle=SCOL[S[2]];tc.fillRect(S[0]-r*.75,S[1]-r*.6-lift,r*1.5,r*.85);tc.fillStyle='rgba(0,0,0,.35)';tc.fillRect(S[0]-r*.5,S[1]-r*.35-lift,r,r*.12)})}
  /* phone and camera flashes in the stands, more of them when the crowd cheers */if(!lo){tc.globalCompositeOperation='lighter';var nf=(Math.random()<.25+.6*CHR)?1+(CHR>.3?2:0):0;for(var fi=0;fi<nf;fi++){var fp2=A.crowd[Math.floor(Math.random()*A.crowd.length)];pj(fp2.x,fp2.y+.15,fp2.z,q);if(q[0]>NEAR)aglare(q,Math.min(14,Math.max(2,.25*PXM/q[0])),'rgba(255,255,255,',false)}tc.globalCompositeOperation='source-over'}
  /* the crowd sits in the dim house light: a soft dark wash over the stands */var cw=[0,0,0],cw2=[0,0,0];pj(0,gy0+GS.h*.5,(GS.z0+GS.z1)/2,cw);if(cw[0]>NEAR){var cr2=Math.min(w*1.2,14*PXM/cw[0]),gc=tc.createRadialGradient(cw[1],cw[2],cr2*.2,cw[1],cw[2],cr2);gc.addColorStop(0,'rgba(5,7,12,0)');gc.addColorStop(1,'rgba(5,7,12,.35)');tc.fillStyle=gc;tc.fillRect(cw[1]-cr2,cw[2]-cr2,cr2*2,cr2*2)}
  /* the neon BUBBLOTICS sign along the front of the grandstand (after the crowd, so it hides the people sitting behind it) */
  /* the front of the grandstand: a black fascia with a thin LED strip that slowly shifts between the alliance colours */
  quadStrips([-GS.w,gy0+.6,GS.z0-.02],[GS.w,gy0+.6,GS.z0-.02],[GS.w,gy0-.1,GS.z0-.02],[-GS.w,gy0-.1,GS.z0-.02],8,'#040408');
  (function(){var T=performance.now()/1000;tc.globalCompositeOperation='lighter';for(var k=0;k<24;k++){var x0=-GS.w+k*GS.w/12,x1=x0+GS.w/12,ph=.5+.5*Math.sin(T*.6+k*.35),r=Math.round(60+180*ph),b=Math.round(240-150*ph);tc.beginPath();aseg([x0,gy0+.25,GS.z0-.03],[x1,gy0+.25,GS.z0-.03]);tc.strokeStyle='rgba('+r+',70,'+b+',.25)';tc.lineWidth=7;tc.stroke();tc.strokeStyle='rgba('+Math.min(255,r+60)+',150,'+Math.min(255,b+40)+',.9)';tc.lineWidth=1.6;tc.stroke()}tc.globalCompositeOperation='source-over'})();
  /* the hall's steel columns in front of the stands, branching into the roof */
  [-7.6,7.6].forEach(function(cxl){box3([cxl,Y0+3.6,GS.z0-.7],.22,3.6,.22,'#16264c','#122042','#0e1a36');tc.beginPath();aseg([cxl,Y0+6.6,GS.z0-.7],[cxl-1.4,7.2,GS.z0-.7]);aseg([cxl,Y0+6.6,GS.z0-.7],[cxl+1.4,7.2,GS.z0-.7]);tc.strokeStyle='rgba(30,50,100,.95)';tc.lineWidth=Math.max(2,.25*PXM/Math.max(1,adep([cxl,5,GS.z0])));tc.stroke()});
  /* broadcast cameras on tripods along the front of the stands */
  [-3.2,1.6,5.6].forEach(function(tx){var tz=GS.z0-1.1,ty=Y0;tc.beginPath();[[-.32,-.25],[.32,-.25],[0,.35]].forEach(function(l){aseg([tx+l[0],ty,tz+l[1]],[tx,ty+1.35,tz])});aseg([tx,ty+1.35,tz],[tx,ty+1.5,tz]);tc.strokeStyle='rgba(20,20,24,.95)';tc.lineWidth=Math.max(1.5,.03*PXM/Math.max(1,adep([tx,ty+1,tz])));tc.stroke();box3([tx,ty+1.62,tz-.05],.12,.1,.2,'#1e2026','#121317','#17181d')});
  /* THREE SCREENS above the grandstand, hung from the roof: live picture, playoff bracket, live picture */
  var SY=Y0+4.3,SH=2.3,SZc=GS.z0+1.6;[[-7.2,4.3,'off'],[0,3.9,'brk'],[7.2,4.3,'off']].forEach(function(S){var x0=S[0]-S[1]/2,x1=S[0]+S[1]/2;
   tc.beginPath();aseg([x0+.4,SY+SH+.1,SZc],[x0+.4,7.6,SZc]);aseg([x1-.4,SY+SH+.1,SZc],[x1-.4,7.6,SZc]);tc.strokeStyle='rgba(120,130,160,.5)';tc.lineWidth=1;tc.stroke();
   quadStrips([x0-.14,SY-.14,SZc+.04],[x1+.14,SY-.14,SZc+.04],[x1+.14,SY+SH+.14,SZc+.04],[x0-.14,SY+SH+.14,SZc+.04],3,'#050507');
   texQuad(S[2]==='off'?A.off:A.brk,[x0,SY+SH,SZc],[x1,SY+SH,SZc],[x0,SY,SZc],[x1,SY,SZc],6,4)});
  /* the rest of the hall floor: the other fields, the queue and the pits, far ones first */
  if(QL<2)(function(){var TNs=performance.now()/1000;var fl=sideFields(TNs).concat(queuePits(TNs));fl.filter(function(o){return o.y!=null||onScr(o.x,Y0+.8,o.z,.9,.9)}).sort(function(a,b){return adep([b.x,Y0+1,b.z])-adep([a.x,Y0+1,a.z])}).forEach(function(o){drawThing(o,TNs)})})();
  /* downlights in the roof */
  tc.globalCompositeOperation='lighter';A.DL.forEach(function(p){pj(p[0],p[1],p[2],q);if(q[0]<NEAR)return;aglare(q,Math.min(30,Math.max(2,.55*PXM/q[0])),'rgba(200,215,255,',false)});tc.globalCompositeOperation='source-over';
  /* the lighting rig and its spotlights */
  strokeSegs(A.RG,'rgba(52,56,66,.95)',2);
  A.SPOT.forEach(function(s){pj(s.p[0],s.p[1],s.p[2],q);if(q[0]<NEAR)return;var r=Math.max(1.5,.13*PXM/q[0]);tc.fillStyle='#0b0c10';tc.beginPath();tc.arc(q[1],q[2],r,0,6.2832);tc.fill()});
  /* THE STAGE: four black sides (only the ones facing the camera). The long front and back sides carry an LED score screen with amber LED lines running into it;
     the ends have the lines and the glowing name. Everything reflects in the floor */
  var faces=[[[-SX,0,-SZ],[SX,0,-SZ],[0,0,-1],1],[[SX,0,-SZ],[SX,0,SZ],[1,0,0],0],[[SX,0,SZ],[-SX,0,SZ],[0,0,1],1],[[-SX,0,SZ],[-SX,0,-SZ],[-1,0,0],0]],
   LN=[[.02,-.70,.36,-.14],[.05,-.70,.37,-.27],[.09,-.70,.37,-.40],[.14,-.70,.37,-.53],[.98,-.70,.64,-.14],[.95,-.70,.63,-.27],[.91,-.70,.63,-.40],[.86,-.70,.63,-.53]];
  function fp(F,u,y){var a=F[0],b=F[1];return[a[0]+(b[0]-a[0])*u+F[2][0]*.004,y,a[2]+(b[2]-a[2])*u+F[2][2]*.004]}
  function flen(F){return Math.hypot(F[1][0]-F[0][0],F[1][2]-F[0][2])}
  var vis=faces.filter(function(F){return(cam[0]-F[0][0])*F[2][0]+(cam[2]-F[0][2])*F[2][2]>0});
  tc.globalCompositeOperation='lighter';
  vis.forEach(function(F){var a=F[0],b=F[1],n=F[2];[.25,.6,1.1].forEach(function(o){quadStrips([a[0],Y0+.002,a[2]],[b[0],Y0+.002,b[2]],[b[0]+n[0]*o,Y0+.002,b[2]+n[2]*o],[a[0]+n[0]*o,Y0+.002,a[2]+n[2]*o],4,'rgba(90,110,255,.05)')})});
  if(!lo){tc.beginPath();vis.forEach(function(F){LN.forEach(function(l){aseg(fp(F,l[0],2*Y0-l[1]),fp(F,l[2],2*Y0-l[3]))})});tc.strokeStyle='rgba(90,110,255,.10)';tc.lineWidth=5;tc.stroke();tc.strokeStyle='rgba(150,170,255,.22)';tc.lineWidth=1.5;tc.stroke()}
  tc.globalCompositeOperation='source-over';
  vis.forEach(function(F){var a=F[0],b=F[1];quadStrips([a[0],0,a[2]],[b[0],0,b[2]],[b[0],Y0,b[2]],[a[0],Y0,a[2]],6,'#060608')});
  tc.globalCompositeOperation='lighter';
  tc.beginPath();vis.forEach(function(F){LN.forEach(function(l){aseg(fp(F,l[0],l[1]),fp(F,l[2],l[3]))});aseg(fp(F,0,-.05),fp(F,1,-.05))});
  if(!lo){tc.strokeStyle='rgba(80,100,255,.12)';tc.lineWidth=8;tc.stroke();tc.strokeStyle='rgba(120,150,255,.32)';tc.lineWidth=3.5;tc.stroke()}tc.strokeStyle='rgba(205,220,255,.95)';tc.lineWidth=1.4;tc.stroke();
  tc.globalCompositeOperation='source-over';
  /* the LED score screens on the long sides of the stage (a 5:1 band, centred) */
  vis.forEach(function(F){if(!F[3])return;var L=flen(F),bw=2.6/L,u0=.5-bw/2,u1=.5+bw/2;quadStrips(fp(F,u0-.008,-.1),fp(F,u1+.008,-.1),fp(F,u1+.008,-.64),fp(F,u0-.008,-.64),2,'#020203');texQuad(A.sco,fp(F,u0,-.12),fp(F,u1,-.12),fp(F,u0,-.62),fp(F,u1,-.62),6,1)});
  /* the top of the stage */
  quadStrips([-SX,-.004,-SZ],[SX,-.004,-SZ],[SX,-.004,SZ],[-SX,-.004,SZ],8,'#17181d');
  /* PEOPLE AROUND THE FIELD: both drive teams (two drivers and a coach each, in alliance colours) at their stations on the far side,
     referees in stripes at the side walls, and the scorekeepers at a table with glowing laptops. They shift about; the drive teams jump when the crowd cheers */
  {var PPL=A.ppl||(A.ppl=(function(){var L=[];[[-1.25,'#2f5fd0'],[1.25,'#c83040']].forEach(function(d){for(var k=0;k<3;k++)L.push({x:d[0]+(k-1)*.48,z:2.28+(k===1?.12:0),c:d[1],dt:1,ph:Math.random()*6.28,h:1.62+Math.random()*.15})});
     [[-2.35,-1.2],[2.35,1.1],[-2.35,1.3]].forEach(function(r){L.push({x:r[0],z:r[1],c:'stripe',ph:Math.random()*6.28,h:1.75})});
     L.push({x:-2.9,z:-2.35,c:'#2b2f3a',ph:1,h:1.3,sit:1},{x:-2.4,z:-2.35,c:'#3c3f49',ph:2,h:1.3,sit:1});return L})());
   /* the two alliance stations behind the drive teams: a coloured wall with a lit top edge */
   [[-2.05,-.45,'#0f1d3e','rgba(70,130,255,'],[.45,2.05,'#3a0f17','rgba(255,70,90,']].forEach(function(S){quadStrips([S[0],.78,2.62],[S[1],.78,2.62],[S[1],0,2.62],[S[0],0,2.62],3,S[2]);tc.globalCompositeOperation='lighter';tc.beginPath();aseg([S[0],.78,2.61],[S[1],.78,2.61]);tc.strokeStyle=S[3]+'.35)';tc.lineWidth=6;tc.stroke();tc.strokeStyle=S[3]+'.95)';tc.lineWidth=1.6;tc.stroke();tc.globalCompositeOperation='source-over'});
   /* a glowing LED line on the stage floor round the field: blue on the blue half, red on the red half */
   tc.globalCompositeOperation='lighter';[[[-2.1,-2.1],[-2.1,2.1],'rgba(70,130,255,'],[[2.1,-2.1],[2.1,2.1],'rgba(255,70,90,'],[[-2.1,-2.1],[0,-2.1],'rgba(70,130,255,'],[[0,-2.1],[2.1,-2.1],'rgba(255,70,90,'],[[-2.1,2.1],[0,2.1],'rgba(70,130,255,'],[[0,2.1],[2.1,2.1],'rgba(255,70,90,']].forEach(function(L){tc.beginPath();aseg([L[0][0],.004,L[0][1]],[L[1][0],.004,L[1][1]]);tc.strokeStyle=L[2]+'.25)';tc.lineWidth=6;tc.stroke();tc.strokeStyle=L[2]+'.85)';tc.lineWidth=1.4;tc.stroke()});tc.globalCompositeOperation='source-over';

   /* the people on the stage are left out: they got in the way of the field */}
  /* light beams from the rig down onto the field, and the glare of each spotlight */
  if(!lo){tc.globalCompositeOperation='lighter';A.SPOT.forEach(function(s){var p0=[0,0,0],p1=[0,0,0];pj(s.p[0],s.p[1],s.p[2],p0);pj(s.t[0],s.t[1],s.t[2],p1);if(p0[0]<2.2||p1[0]<NEAR||p0[1]<-w*.1||p0[1]>w*1.1||p0[2]<-h*.1||p0[2]>h)return;var R=.75*PXM/p1[0],dx=p1[1]-p0[1],dy=p1[2]-p0[2],l=Math.hypot(dx,dy)||1,nx=-dy/l*R,ny=dx/l*R,bg=tc.createLinearGradient(p0[1],p0[2],p1[1],p1[2]);bg.addColorStop(0,'rgba(190,210,255,.075)');bg.addColorStop(1,'rgba(190,210,255,.01)');tc.fillStyle=bg;tc.beginPath();tc.moveTo(p0[1],p0[2]);tc.lineTo(p1[1]+nx,p1[2]+ny);tc.lineTo(p1[1]-nx,p1[2]-ny);tc.closePath();tc.fill()});
   A.SPOT.forEach(function(s){pj(s.p[0],s.p[1]-.05,s.p[2],q);if(q[0]<NEAR)return;aglare(q,Math.min(40,Math.max(3,.7*PXM/q[0])),'rgba(220,230,255,',true)});
   /* moving-head lights on the rig: coloured beams that sweep slowly over the stage and the crowd */
   (function(){var T=performance.now()/1000,P0=[0,0,0],P1=[0,0,0],C=[0,1,2,3,4,5].map(function(k){var c=slCol(k+3.5,T);return'rgba('+c[0]+','+c[1]+','+c[2]+','});
    for(var k=0;k<6;k++){var sx=(k-2.5)*1.45,sz=(k&1)?RA0:-RA0,ang=T*(.25+.05*k)+k*1.7,tx=sx*.6+Math.sin(ang)*4.5,tz=sz*.4+Math.cos(ang*1.3)*3.8;pj(sx,5.1,sz,P0);pj(tx,Y0+.02,tz,P1);if(P0[0]<2.2||P1[0]<NEAR)continue;
     var R2=1.5*PXM/P1[0],dx=P1[1]-P0[1],dy=P1[2]-P0[2],l=Math.hypot(dx,dy)||1,nx=-dy/l*R2,ny=dx/l*R2,bg=tc.createLinearGradient(P0[1],P0[2],P1[1],P1[2]);bg.addColorStop(0,C[k]+'.17)');bg.addColorStop(1,C[k]+'.025)');tc.fillStyle=bg;tc.beginPath();tc.moveTo(P0[1],P0[2]);tc.lineTo(P1[1]+nx,P1[2]+ny);tc.lineTo(P1[1]-nx,P1[2]-ny);tc.closePath();tc.fill();
     var fr=Math.min(w*.5,1.7*PXM/P1[0]),gs=tc.createRadialGradient(P1[1],P1[2],0,P1[1],P1[2],fr);gs.addColorStop(0,C[k]+'.09)');gs.addColorStop(1,C[k]+'0)');tc.fillStyle=gs;tc.fillRect(P1[1]-fr,P1[2]-fr,fr*2,fr*2);aglare(P0,Math.min(30,Math.max(3,.5*PXM/P0[0])),C[k],true)}})();
   /* a little haze up in the roof, tinted by the coloured lights */var hz=tc.createLinearGradient(0,0,0,h*.55);hz.addColorStop(0,'rgba(90,80,190,.08)');hz.addColorStop(1,'rgba(90,80,190,0)');tc.fillStyle=hz;tc.fillRect(0,0,w,h*.55);tc.globalCompositeOperation='source-over'}}

 /* FIELD BARRIER: the clear perimeter wall (about 31 cm tall) around the 3.66 m field, as 24 panels on aluminium rails, drawn in depth order with everything else */
 var WALLP=[],WH=.31,WE=1.83;(function(){for(var sd=0;sd<4;sd++)for(var k=0;k<6;k++){var u0=-WE+k*.61,u1=u0+.61,a,b;if(sd===0){a=[WE,u0];b=[WE,u1]}else if(sd===1){a=[-WE,u0];b=[-WE,u1]}else if(sd===2){a=[u0,WE];b=[u1,WE]}else{a=[u0,-WE];b=[u1,-WE]}WALLP.push({a:a,b:b,c:[(a[0]+b[0])/2,WH/2,(a[1]+b[1])/2]})}})();
 function drawWallPanel(k){var P=WALLP[k],q=[[P.a[0],0,P.a[1]],[P.b[0],0,P.b[1]],[P.b[0],WH,P.b[1]],[P.a[0],WH,P.a[1]]],o=[],t=[0,0,0];for(var i=0;i<4;i++){pj(q[i][0],q[i][1],q[i][2],t);if(t[0]<NEAR)return;o.push([t[1],t[2]])}
  tc.save();tc.beginPath();tc.moveTo(o[0][0],o[0][1]);for(var j=1;j<4;j++)tc.lineTo(o[j][0],o[j][1]);tc.closePath();tc.fillStyle='rgba(190,212,245,.12)';tc.fill();
  tc.lineCap='round';tc.strokeStyle='rgba(60,64,74,.95)';tc.lineWidth=3;tc.beginPath();tc.moveTo(o[0][0],o[0][1]);tc.lineTo(o[1][0],o[1][1]);tc.stroke();
  tc.strokeStyle='rgba(205,210,222,.95)';tc.lineWidth=2.4;tc.beginPath();tc.moveTo(o[3][0],o[3][1]);tc.lineTo(o[2][0],o[2][1]);tc.stroke();
  tc.strokeStyle='rgba(180,186,198,.8)';tc.lineWidth=1.6;tc.beginPath();tc.moveTo(o[0][0],o[0][1]);tc.lineTo(o[3][0],o[3][1]);tc.moveTo(o[1][0],o[1][1]);tc.lineTo(o[2][0],o[2][1]);tc.stroke();tc.restore()}
 /* the border of the field is drawn the way it was before: the wall panels, rails and links as solid pieces */
 var FCOLS=(function(){var bin=atob(FLD.c),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u})();/* the field part colours (the name FC is reused later for a setting, so it can't be relied on) */var BRD=[];/* built on first use: the field data is not loaded yet at this point, which left the barrier out */function brdInit(){if(BRD.length||!NB)return;for(var b0=0;b0<NB;b0++){var o2=b0*12,ey2=Math.abs(FB[o2+4])+Math.abs(FB[o2+7])+Math.abs(FB[o2+10]);if(Math.max(Math.abs(FB[o2]),Math.abs(FB[o2+2]))>1.70&&FB[o2+1]+ey2<.45){var r=FCOLS[b0*3],g=FCOLS[b0*3+1],bl=FCOLS[b0*3+2];if((r===48&&g===48&&bl===48)||(r===230&&g===230&&bl===230)||(r===179&&g===179&&bl===179))BRD.push(b0)}}}
 var FM=(function(){var D=FMESH,vb=atob(D.V),fb=atob(D.F),nvT=vb.length/6,nfT=fb.length/6,VX=new Float32Array(nvT*3),FI=new Uint16Array(nfT*3),NR=new Float32Array(nfT*3),i,
  M=[];for(i=0;i<nvT*3;i++){var lo=vb.charCodeAt(i*2),hi=vb.charCodeAt(i*2+1),v=lo|(hi<<8);if(v>32767)v-=65536;VX[i]=v/D.q}
  for(i=0;i<nfT*3;i++)FI[i]=fb.charCodeAt(i*2)|(fb.charCodeAt(i*2+1)<<8);
  for(i=0;i<nfT;i++){var a=FI[i*3]*3,b=FI[i*3+1]*3,c=FI[i*3+2]*3,ux=VX[b]-VX[a],uy=VX[b+1]-VX[a+1],uz=VX[b+2]-VX[a+2],wx=VX[c]-VX[a],wy=VX[c+1]-VX[a+1],wz=VX[c+2]-VX[a+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,l=Math.hypot(nx,ny,nz)||1;NR[i*3]=nx/l;NR[i*3+1]=ny/l;NR[i*3+2]=nz/l}
  D.M.forEach(function(m){M.push({v0:m[0],nv:m[1],f0:m[2],nf:m[3],col:[m[4],m[5],m[6]],a:m[7]/100,ds:m[8],cx:m[9],cy:m[10],cz:m[11],r:m[12],arm:m[20]||0,srt:m[13]||0,l0:m[14]||0,nl:m[15]||0,lc:'rgb('+(m[16]||0)+','+(m[17]||0)+','+(m[18]||0)+')',lw:(m[19]||0)/10})});
  var lb=atob(D.Ln||''),LN=new Uint16Array(lb.length/2);for(i=0;i<LN.length;i++)LN[i]=lb.charCodeAt(i*2)|(lb.charCodeAt(i*2+1)<<8);
  return{LN:LN,VX:VX,FI:FI,NR:NR,M:M,PX:new Float32Array(nvT),PY:new Float32Array(nvT),PD:new Float32Array(nvT)}})();
 /* the real field from your CAD: every part is drawn as triangles, far parts first, with the parts facing away from you left out */
 var NSH=10,FLV=new Uint8Array(FM.FI.length/3),FCT=new Int32Array(NSH*2);
 var RV=new Float32Array(FM.VX.length);
 var FOX=0,FOY=0,FOZ=0;/* where to draw the field: 0 for the real one; the copies on the other fields in the hall are moved */
 function drawChunk(k){var m=FM.M[k],VX=FM.VX,FI=FM.FI,NR=FM.NR,PX=FM.PX,PY=FM.PY,PD=FM.PD,q=[0,0,0],i,cx=CAMW.x-FOX,cy=CAMW.y-FOY,cz=CAMW.z-FOZ,f,L,dsum=0,pass,HA=(FOX||FOZ)?0:(m.arm===1?HV.a:(m.arm===2?-HVR.a:0)),rot=(HA!==0),ca=1,sa=0,VV=VX;
  if(rot){ca=Math.cos(HA);sa=Math.sin(HA);VV=RV}
  for(i=m.v0;i<m.v0+m.nv;i++){var vx=VX[i*3],vy=VX[i*3+1],vz=VX[i*3+2];if(rot){var dy=vy-HV.py,ry=HV.py+dy*ca-vz*sa,rz=dy*sa+vz*ca;vy=ry;vz=rz;RV[i*3]=vx;RV[i*3+1]=vy;RV[i*3+2]=vz}pj(vx+FOX,vy+FOY,vz+FOZ,q);PD[i]=q[0];PX[i]=q[1];PY[i]=q[2];dsum+=q[0]}
  var dm=dsum/m.nv,f0=m.f0,f1=m.f0+m.nf;for(L=0;L<NSH*2;L++)FCT[L]=0;
  /* first pass: which triangles can be seen, which side of them faces you, and how brightly they are lit (in a few steps) */
  var NEARF=null;for(f=f0;f<f1;f++){var a=FI[f*3],b=FI[f*3+1],c=FI[f*3+2];if(PD[a]<NEAR||PD[b]<NEAR||PD[c]<NEAR){FLV[f]=255;if(PD[a]>=NEAR||PD[b]>=NEAR||PD[c]>=NEAR)(NEARF||(NEARF=[])).push(f);continue}
   var nx=NR[f*3],ny=NR[f*3+1],nz=NR[f*3+2];if(rot){var ny2=ny*ca-nz*sa;nz=ny*sa+nz*ca;ny=ny2}
   var front=(cx-VV[a*3])*nx+(cy-VV[a*3+1])*ny+(cz-VV[a*3+2])*nz>0,dl=nx*LDIR[0]+ny*LDIR[1]+nz*LDIR[2],sh;
   if(!front&&!m.ds){FLV[f]=255;continue}
   sh=m.ds?Math.abs(dl):Math.max(0,dl);L=Math.min(NSH-1,(sh*NSH)|0)+(front?NSH:0);FLV[f]=L;FCT[L]++}
  /* a part you can see into (like a basket) is painted inside-first, then the outside over it; one fill for all the triangles of the same brightness */
  if(m.a<1)tc.globalAlpha=m.a;
  for(pass=0;pass<2;pass++)for(L=0;L<NSH;L++){var LL=L+pass*NSH;if(!FCT[LL])continue;tc.fillStyle=fogC(m.col,(.42+.58*((L+.5)/NSH))*(pass?1:.78),dm);tc.beginPath();
   for(f=f0;f<f1;f++){if(FLV[f]!==LL)continue;var a2=FI[f*3],b2=FI[f*3+1],c2=FI[f*3+2];tc.moveTo(PX[a2],PY[a2]);tc.lineTo(PX[b2],PY[b2]);tc.lineTo(PX[c2],PY[c2]);tc.closePath()}
   tc.fill();if(m.a>=1&&m.r<.6){tc.strokeStyle=tc.fillStyle;tc.lineWidth=.6;tc.stroke()}}
  if(NEARF){tc.fillStyle=fogC(m.col,.75,NEAR+.01);NEARF.forEach(function(f2){var P2=nearPoly([FI[f2*3],FI[f2*3+1],FI[f2*3+2]].map(function(v){return[VV[v*3]+FOX,VV[v*3+1]+FOY,VV[v*3+2]+FOZ]}));if(!P2)return;tc.beginPath();P2.forEach(function(p3,k3){k3?tc.lineTo(p3[0],p3[1]):tc.moveTo(p3[0],p3[1])});tc.closePath();tc.fill()})}/* triangles reaching behind the camera: cut at it */
  if(m.a<1)tc.globalAlpha=1;
  if(m.nl&&QL<2){var LN=FM.LN;tc.globalAlpha=.9;tc.strokeStyle=m.lc;tc.lineWidth=m.lw;tc.lineJoin='round';tc.beginPath();for(var li=m.l0;li<m.l0+m.nl;li++){var u=LN[li*2],v=LN[li*2+1];if(PD[u]<NEAR||PD[v]<NEAR)continue;tc.moveTo(PX[u],PY[u]);tc.lineTo(PX[v],PY[v])}tc.stroke();tc.globalAlpha=1}}
 var TAPES=FLD.tapes||[],FPOLY=FLD.polys||[],PNRM=FPOLY.map(function(pl){var m=(pl.length-4)/3,best=[0,1,0],bl=0;for(var i3=1;i3<m-1;i3++){var ax=pl[4+i3*3]-pl[4],ay=pl[5+i3*3]-pl[5],az=pl[6+i3*3]-pl[6],bx=pl[4+(i3+1)*3]-pl[4],by=pl[5+(i3+1)*3]-pl[5],bz=pl[6+(i3+1)*3]-pl[6],cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx,l=Math.hypot(cx,cy,cz);if(l>bl){bl=l;best=[cx/l,cy/l,cz/l]}}return best}),PCEN=FPOLY.map(function(pl){var sx=0,sy=0,sz=0,m=(pl.length-4)/3;for(var q2=4;q2<pl.length;q2+=3){sx+=pl[q2];sy+=pl[q2+1];sz+=pl[q2+2]}return[sx/m,sy/m,sz/m]});
 function drawPoly(k){var pl=FPOLY[k],P=[],q=[0,0,0],dsum=0,m=(pl.length-4)/3;for(var e=0;e<m;e++){pj(pl[4+e*3],pl[5+e*3],pl[6+e*3],q);if(q[0]<NEAR){var W2=[];for(var e2=0;e2<m;e2++)W2.push([pl[4+e2*3],pl[5+e2*3],pl[6+e2*3]]);P=nearPoly(W2);if(!P)return;dsum=NEAR*m;break}P.push([q[1],q[2]]);dsum+=q[0]}
  var nx=PNRM[k][0],ny=PNRM[k][1],nz=PNRM[k][2],sh=.45+.55*Math.abs(nx*LDIR[0]+ny*LDIR[1]+nz*LDIR[2]);tc.save();tc.globalAlpha=pl[3];tc.fillStyle=fogC([pl[0],pl[1],pl[2]],sh,dsum/m);tc.beginPath();P.forEach(function(p2,i2){i2?tc.lineTo(p2[0],p2[1]):tc.moveTo(p2[0],p2[1])});tc.closePath();tc.fill();tc.restore()}
 function fogC(rgb,sh,d){var f=CAMI===2?0:Math.max(0,Math.min(.75,(d-3.5)/7));var r=rgb[0]*sh,g=rgb[1]*sh,b=rgb[2]*sh;r=r+(26-r)*f;g=g+(31-g)*f;b=b+(52-b)*f;return'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
 /* the robot nearest to a point (within a distance), used to order long field parts against robots */
 function nearBot(x,z,R){var best=null,bd=R;[ROB0?ROB0.KS:KS].concat(AIEN?AIR.map(function(r){return r.KS}):[]).forEach(function(K){if(!K)return;var d=Math.hypot(K.x-x,K.z-z);if(d<bd){bd=d;best=K}});return best}
 /* the corners of each face of a box, in drawing order, for each axis and side: worked out once (they never change) */
 var BXF=(function(){var T=[];for(var ax=0;ax<3;ax++){var bit=(ax===0?1:ax===1?2:4),oa=(ax+1)%3,ob=(ax+2)%3,ba=oa===0?1:oa===1?2:4,bb=ob===0?1:ob===1?2:4;
  [-1,1].forEach(function(sg){var ord=[];[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(sa){for(var mm=0;mm<8;mm++){if(((mm&bit)?1:-1)===sg&&((mm&ba)?1:-1)===sa[0]&&((mm&bb)?1:-1)===sa[1]){ord.push(mm);break}}});T.push(ord)})}return T})(),
  BXP=[0,1,2,3,4,5,6,7].map(function(){return[0,0,0]}),BXC=[0,0,0];
 /* speed: the same drawing as before, without making new arrays for every box, skipping boxes that are off screen and faces smaller than half a pixel */
 /* DRAWING ORDER near field parts. Everything is drawn far to near by one distance each, which goes wrong where things overlap:
    - a robot is drawn after the solid field parts around it, and those parts are put into the robot's 3D depth first (glOccl), so
      exactly the bits of the robot behind a rail, post or box are hidden and the bits in front show
    - a ball is drawn before a field part when the line from the camera to the ball passes through the part (the part hides it),
      and after it otherwise
    - balls being taken in by your robot are drawn with it, not in front of it */
 function boxClear(i){return FCOLS[i*3]===230&&FCOLS[i*3+1]===230&&FCOLS[i*3+2]===230&&Math.min(BH[i*3],BH[i*3+1],BH[i*3+2])<.002}
 function segBox(i,ax,ay,az,bx,by,bz,pad){/* does the segment a->b pass through box i (grown by pad)? 0 no, else the fraction along it */
  var o=i*12,u=i*9,t0=0,t1=1,dx=bx-ax,dy=by-ay,dz=bz-az;for(var k=0;k<3;k++){var ux=BU[u+k*3],uy=BU[u+k*3+1],uz=BU[u+k*3+2],e=Math.max(0,BH[i*3+k]+pad),
   p=(ax-FB[o])*ux+(ay-FB[o+1])*uy+(az-FB[o+2])*uz,d=dx*ux+dy*uy+dz*uz;if(Math.abs(d)<1e-9){if(Math.abs(p)>e)return 0;continue}
   var ta=(-e-p)/d,tb=(e-p)/d;if(ta>tb){var tt=ta;ta=tb;tb=tt}if(ta>t0)t0=ta;if(tb<t1)t1=tb;if(t0>t1)return 0}return t0>0&&t0<1?t0:0}
 var OCB=[];
 function occlFix(n){if(!CAMW||CAMW.x==null)return;var cx=CAMW.x,cy=CAMW.y,cz=CAMW.z,bi=[],bk=[],ch=[];for(var a0=0;a0<n;a0++){var i0=SORT[a0];if(i0>=NB+2000&&i0<NB+3000)ch.push(i0-NB-2000,a0)}
  for(var a=0;a<n;a++){var id=SORT[a];if(id>=0&&id<NB&&!boxClear(id)){bi.push(id);bk.push(CDEP[a])}}
  for(var a2=0;a2<n;a2++){var id2=SORT[a2],P=null,rad=0;
   if(id2<0){var R=id2===-1?(ROB0?ROB0.KS:KS):(AIR[-2-id2]&&AIR[-2-id2].KS);if(!R)continue;
    for(var k=0;k<bi.length;k++){var o=bi[k]*12;if(Math.hypot(FB[o]-R.x,FB[o+2]-R.z)<BXK[bi[k]]+.55&&bk[k]<=CDEP[a2]+.6)CDEP[a2]=Math.min(CDEP[a2],bk[k]-.001)}continue}
   if(id2>=NB+3000&&id2<NB+4000){CDEP[a2]=Math.max(CDEP[a2],f0d(ROB0?ROB0.KS:KS)+.01);continue}/* being taken in: drawn just before your robot */
   if(id2>=NB&&id2<NB+1000)P=BALLS[id2-NB];else if(id2>=NB+4000&&id2<NB+5000)P=HIVEB[id2-NB-4000];else if(id2>=NB+5000)P=GD[id2-NB-5000]&&GD[id2-NB-5000].b;
   if(!P)continue;rad=P.r||.04;
   for(var k2=0;k2<bi.length;k2++){var i=bi[k2],o2=i*12;if(Math.abs(FB[o2]-P.x)>BXK[i]+.3||Math.abs(FB[o2+2]-P.z)>BXK[i]+.3||Math.abs(FB[o2+1]-P.y)>BXK[i]+.3)continue;
    var bdx=P.x-cx,bdy=P.y-cy,bdz=P.z-cz,bdl=Math.hypot(bdx,bdy,bdz)||1;/* the line of sight carried on past the ball: a part just behind it (a long wall rail sorted too near) */
    if(!segBox(i,cx,cy,cz,P.x,P.y,P.z,rad*.9)&&!segBox(i,P.x,P.y,P.z,P.x+bdx/bdl*.5,P.y+bdy/bdl*.5,P.z+bdz/bdl*.5,rad*1.05))continue;/* not near the line of sight: order doesn't matter */
    if(segBox(i,cx,cy,cz,P.x,P.y,P.z,-rad*.35))CDEP[a2]=Math.max(CDEP[a2],bk[k2]+.001);/* the part is between the camera and the ball: ball first */
    else CDEP[a2]=Math.min(CDEP[a2],bk[k2]-.001)}
   /* the field's solid sheets (the goal ramp boards...): a ball hidden behind one (its middle and its top edge, with the sheet clearly in front of it, not the one it sits on) is drawn before it */
   var hc=chunkHit(cx,cy,cz,P.x,P.y,P.z,rad,ch);if(hc>=0){var k2u=CAMW.k2||[0,1,0],hc2=chunkHit(cx,cy,cz,P.x+k2u[0]*rad*.7,P.y+k2u[1]*rad*.7,P.z+k2u[2]*rad*.7,rad,ch);/* and its top edge too: a ball only partly behind a sheet stays in view */
    if(hc2>=0)CDEP[a2]=Math.max(CDEP[a2],CDEP[hc]+.001,CDEP[hc2]+.001)}}}
 function chunkHit(cx,cy,cz,px,py,pz,rad,ch){var dx=px-cx,dy=py-cy,dz=pz-cz,L=Math.hypot(dx,dy,dz);if(L<1e-6)return -1;var ux=dx/L,uy=dy/L,uz=dz/L,tmax=L-rad*1.05,best=-1,bd=-1e9,VX=FM.VX,FI=FM.FI;
  for(var k=0;k<ch.length;k+=2){var m=FM.M[ch[k]],a=ch[k+1];if(m.a<.85)continue;var HA=(FOX||FOZ)?0:(m.arm===1?HV.a:(m.arm===2?-HVR.a:0)),ca=Math.cos(HA),sa=Math.sin(HA);
   var mx=m.cx,my=m.cy,mz=m.cz;if(HA){var my0=my-HV.py;my=HV.py+my0*ca-mz*sa;mz=my0*sa+mz*ca}mx+=FOX;my+=FOY;mz+=FOZ;
   var ox=mx-cx,oy=my-cy,oz=mz-cz,tp=ox*ux+oy*uy+oz*uz;if(tp<-m.r||tp>tmax+m.r)continue;var qx=ox-ux*tp,qy=oy-uy*tp,qz=oz-uz*tp;if(qx*qx+qy*qy+qz*qz>m.r*m.r)continue;
   if(CDEP[a]<=bd)continue;/* only the nearest blocker matters */
   for(var f=m.f0;f<m.f0+m.nf;f++){var V=[0,0,0,0,0,0,0,0,0];for(var j=0;j<3;j++){var vi=FI[f*3+j]*3,vx=VX[vi],vy=VX[vi+1],vz=VX[vi+2];if(HA){var y0=vy-HV.py;vy=HV.py+y0*ca-vz*sa;vz=y0*sa+vz*ca}V[j*3]=vx+FOX;V[j*3+1]=vy+FOY;V[j*3+2]=vz+FOZ}
    var e1x=V[3]-V[0],e1y=V[4]-V[1],e1z=V[5]-V[2],e2x=V[6]-V[0],e2y=V[7]-V[1],e2z=V[8]-V[2],hx=uy*e2z-uz*e2y,hy=uz*e2x-ux*e2z,hz=ux*e2y-uy*e2x,det=e1x*hx+e1y*hy+e1z*hz;if(Math.abs(det)<1e-9)continue;
    var iv=1/det,sx=cx-V[0],sy=cy-V[1],sz=cz-V[2],u=(sx*hx+sy*hy+sz*hz)*iv;if(u<0||u>1)continue;var qx2=sy*e1z-sz*e1y,qy2=sz*e1x-sx*e1z,qz2=sx*e1y-sy*e1x,v=(ux*qx2+uy*qy2+uz*qz2)*iv;if(v<0||u+v>1)continue;
    var t=(e2x*qx2+e2y*qy2+e2z*qz2)*iv;if(t>.02&&t<tmax){best=a;bd=CDEP[a];break}}}
  return best}
 function f0d(K){var f0=CAMW.k0;return f0[0]*K.x+f0[2]*K.z+f0[3]}
 /* the solid field parts around a robot, drawn into its 3D depth only, so they hide the parts of the robot behind them */
 var OGL=null,SPH=null,GBV=null;
 /* balls inside a robot drawn by the graphics card with the robot's depth: a sphere per ball, coloured like the ball */
 function glBalls(gl,U,L,K){if(!SPH){var t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(function(p){var l=Math.hypot(p[0],p[1],p[2]);return[p[0]/l,p[1]/l,p[2]/l]}),f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
   for(var it=0;it<2;it++){var nf=[],mid={};function mp(a,b){var k=a<b?a+'_'+b:b+'_'+a;if(mid[k]!=null)return mid[k];var p=[(v[a][0]+v[b][0])/2,(v[a][1]+v[b][1])/2,(v[a][2]+v[b][2])/2],l=Math.hypot(p[0],p[1],p[2]);v.push([p[0]/l,p[1]/l,p[2]/l]);return mid[k]=v.length-1}f.forEach(function(q){var a=mp(q[0],q[1]),b=mp(q[1],q[2]),c=mp(q[2],q[0]);nf.push([q[0],a,c],[q[1],b,a],[q[2],c,b],[a,b,c])});f=nf}
   SPH={v:v,f:f}}
  if(!GBV||GBV.gl!==gl){GBV={gl:gl,vao:gl.createVertexArray(),vb:gl.createBuffer(),cb:gl.createBuffer()};gl.bindVertexArray(GBV.vao);gl.bindBuffer(gl.ARRAY_BUFFER,GBV.vb);var l1=gl.getAttribLocation(GLS.pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,GBV.cb);var l2=gl.getAttribLocation(GLS.pr,'aCol');gl.enableVertexAttribArray(l2);gl.vertexAttribPointer(l2,4,gl.UNSIGNED_BYTE,true,0,0);gl.bindVertexArray(null)}
  var nT=SPH.f.length,V=new Float32Array(L.length*nT*9),C=new Uint8Array(L.length*nT*12),CL={y:[146,132,22],r:[140,18,18],b:[26,52,140]},o=0,oc=0;
  L.forEach(function(b){var c=CL[b.c]||CL.y,r=b.r||.0355;SPH.f.forEach(function(q){for(var j=0;j<3;j++){var p=SPH.v[q[j]];V[o++]=b.x+p[0]*r;V[o++]=b.y+p[1]*r;V[o++]=b.z+p[2]*r;C[oc++]=c[0];C[oc++]=c[1];C[oc++]=c[2];C[oc++]=0}})});
  gl.bindVertexArray(GBV.vao);gl.bindBuffer(gl.ARRAY_BUFFER,GBV.vb);gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,GBV.cb);gl.bufferData(gl.ARRAY_BUFFER,C,gl.DYNAMIC_DRAW);
  gl.uniform4f(U.uP,1,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.drawArrays(gl.TRIANGLES,0,L.length*nT*3);gl.bindVertexArray(null);gl.uniform4f(U.uP,Math.cos(K.psi),Math.sin(K.psi),K.x,K.z)}
 function glOccl(gl,U,K){var L=[];for(var i=0;i<NB;i++){var o=i*12;if(Math.abs(FB[o]-K.x)>BXK[i]+.55||Math.abs(FB[o+2]-K.z)>BXK[i]+.55||boxClear(i))continue;if(Math.hypot(FB[o]-K.x,FB[o+2]-K.z)>BXK[i]+.55)continue;L.push(i)}if(!L.length)return;
  var V=new Float32Array(L.length*8*3),I=new Uint32Array(L.length*36),F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
  L.forEach(function(i,k){var o=i*12;for(var m=0;m<8;m++){var sx=(m&1)?1:-1,sy=(m&2)?1:-1,sz=(m&4)?1:-1;for(var a=0;a<3;a++)V[(k*8+m)*3+a]=FB[o+a]+sx*FB[o+3+a]+sy*FB[o+6+a]+sz*FB[o+9+a]}
   F.forEach(function(q,f){var b=k*36+f*6,v=k*8;I[b]=v+q[0];I[b+1]=v+q[1];I[b+2]=v+q[2];I[b+3]=v+q[0];I[b+4]=v+q[2];I[b+5]=v+q[3]})});
  if(!OGL||OGL.gl!==gl){OGL={gl:gl,vao:gl.createVertexArray(),vb:gl.createBuffer(),ib:gl.createBuffer()};gl.bindVertexArray(OGL.vao);gl.bindBuffer(gl.ARRAY_BUFFER,OGL.vb);var l1=gl.getAttribLocation(GLS.pr,'aPos');gl.enableVertexAttribArray(l1);gl.vertexAttribPointer(l1,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,OGL.ib);gl.bindVertexArray(null)}
  gl.bindVertexArray(OGL.vao);gl.bindBuffer(gl.ARRAY_BUFFER,OGL.vb);gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,OGL.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.DYNAMIC_DRAW);
  var l2=gl.getAttribLocation(GLS.pr,'aCol');if(l2>=0)gl.vertexAttrib4f(l2,0,0,0,0);
  gl.uniform4f(U.uP,1,0,0,0);gl.colorMask(false,false,false,false);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0);gl.colorMask(true,true,true,true);gl.bindVertexArray(null);gl.uniform4f(U.uP,Math.cos(K.psi),Math.sin(K.psi),K.x,K.z)}
 var BXW=[[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
 /* a flat shape (world points) that reaches behind the camera, cut at the camera and projected: the part in front is still drawn */
 function nearPoly(W){var k0=CAMW.k0,NP=NEAR+.01,V=W.map(function(p){return[p[0],p[1],p[2],k0[0]*p[0]+k0[1]*p[1]+k0[2]*p[2]+k0[3]]}),out=[],q=[0,0,0];
  for(var a=0;a<V.length;a++){var A=V[a],B=V[(a+1)%V.length],ia=A[3]>=NP,ib=B[3]>=NP;if(ia)out.push(A);if(ia!==ib){var t=(NP-A[3])/(B[3]-A[3]);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t])}}
  if(out.length<3)return null;return out.map(function(p){pj(p[0],p[1],p[2],q);return[q[1],q[2],Math.max(NP,q[0])]})}
 function nearFace(ord,col,sg,u,ax){var k0=CAMW.k0,NP=NEAR+.01,V=ord.map(function(m){var p=BXW[m];return[p[0],p[1],p[2],k0[0]*p[0]+k0[1]*p[1]+k0[2]*p[2]+k0[3]]}),out=[];
  for(var a=0;a<4;a++){var A=V[a],B=V[(a+1)%4],ia=A[3]>=NP,ib=B[3]>=NP;if(ia)out.push(A);if(ia!==ib){var t=(NP-A[3])/(B[3]-A[3]);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t,NP])}}
  if(out.length<3)return;var q=[0,0,0],nx=sg*BU[u+ax*3],ny=sg*BU[u+ax*3+1],nz=sg*BU[u+ax*3+2],sh=.42+.58*Math.max(0,nx*LDIR[0]+ny*LDIR[1]+nz*LDIR[2]);tc.fillStyle=fogC(col,sh,NP);tc.beginPath();
  out.forEach(function(p,k){pj(p[0],p[1],p[2],q);if(k)tc.lineTo(q[1],q[2]);else tc.moveTo(q[1],q[2])});tc.closePath();tc.fill()}
 function drawBox(i,sc){var o=i*12,cx=FB[o],cy=FB[o+1],cz=FB[o+2],col=BXC;col[0]=FCOLS[i*3];col[1]=FCOLS[i*3+1];col[2]=FCOLS[i*3+2];
  var P=BXP,mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9,behind=false;
  for(var m=0;m<8;m++){var sx=(m&1)?1:-1,sy=(m&2)?1:-1,sz=(m&4)?1:-1;var x=cx+sx*FB[o+3]+sy*FB[o+6]+sz*FB[o+9],y=cy+sx*FB[o+4]+sy*FB[o+7]+sz*FB[o+10],z=cz+sx*FB[o+5]+sy*FB[o+8]+sz*FB[o+11],q=P[m];BXW[m][0]=x;BXW[m][1]=y;BXW[m][2]=z;pj(x,y,z,q);
   if(q[0]<NEAR)behind=true;else{if(q[1]<mnx)mnx=q[1];if(q[1]>mxx)mxx=q[1];if(q[2]<mny)mny=q[2];if(q[2]>mxy)mxy=q[2]}}
  if(!behind&&(mxx<-2||mnx>w+2||mxy<-2||mny>h+2))return;
  var tx=CAMW.x-cx,ty=CAMW.y-cy,tz=CAMW.z-cz,u=i*9,clr=col[0]===230&&col[1]===230&&col[2]===230&&Math.min(BH[i*3],BH[i*3+1],BH[i*3+2])<.002;/* the barrier's polycarbonate panels are see-through */
  for(var ax=0;ax<3;ax++){var t=BU[u+ax*3]*tx+BU[u+ax*3+1]*ty+BU[u+ax*3+2]*tz,hh=BH[i*3+ax];
   for(var sg=-1;sg<=1;sg+=2){if(sg*t<=hh)continue;
    var ord=BXF[ax*2+(sg>0?1:0)],p0=P[ord[0]],p1=P[ord[1]],p2=P[ord[2]],p3=P[ord[3]];if(p0[0]<NEAR||p1[0]<NEAR||p2[0]<NEAR||p3[0]<NEAR){if(!clr)nearFace(ord,col,sg,u,ax);continue}/* a face reaching behind the camera: cut it at the camera instead of leaving it out */
    if(!clr&&Math.abs((p2[1]-p0[1])*(p3[2]-p1[2])-(p3[1]-p1[1])*(p2[2]-p0[2]))<1)continue;/* smaller than half a pixel */
    var nx=sg*BU[u+ax*3],ny=sg*BU[u+ax*3+1],nz=sg*BU[u+ax*3+2],sh=.42+.58*Math.max(0,nx*LDIR[0]+ny*LDIR[1]+nz*LDIR[2]);
    if(clr){tc.globalAlpha=.16}tc.fillStyle=clr?'rgb(200,220,250)':fogC(col,sh,p0[0]);tc.beginPath();tc.moveTo(p0[1],p0[2]);tc.lineTo(p1[1],p1[2]);tc.lineTo(p2[1],p2[2]);tc.lineTo(p3[1],p3[2]);tc.closePath();tc.fill();if(clr){tc.globalAlpha=.55;tc.strokeStyle='rgba(225,235,250,1)';tc.lineWidth=1;tc.stroke();tc.globalAlpha=1}}}}
 
 function feedStart(b,cs,sn){var vl=Math.hypot(b.vx,b.vy,b.vz)||1;b.fdF=[b.x-b.vx/vl*.07,b.y-b.vy/vl*.07,b.z-b.vz/vl*.07];b.fdS=performance.now();b.fdD=55}/* the ball comes out of the shooter itself: drawn emerging from just inside the muzzle along its shot line */
 var EBC=null,GLBALLS=null,GLDONE=false,TT0=null;/* TT0: the field's drawing transform, for the visibility tests (tools/vis-tests) */
 /* a ball inside a robot is drawn with the robot, which can be after the field wall in front of it, so the solid
    field parts between the camera and that ball are drawn again over it */
 function heldDraw(b,sc){ballDraw(b,sc);if(EBC||!CAMW||CAMW.x==null)return;var cx=CAMW.x,cy=CAMW.y,cz=CAMW.z,rad=b.r||.0355,L=[];
  for(var i=0;i<NB;i++){var o=i*12;if(Math.abs(FB[o]-b.x)>BXK[i]+.25||Math.abs(FB[o+2]-b.z)>BXK[i]+.25||Math.abs(FB[o+1]-b.y)>BXK[i]+.25)continue;if(boxClear(i))continue;
   if(segBox(i,cx,cy,cz,b.x,b.y,b.z,rad))L.push(i)}
  for(var k=0;k<L.length;k++){try{drawBox(L[k],sc)}catch(e){}}}
 /* 3D BALLS: every ball on the field is a real lit sphere with real holes. A small WebGL shader draws each ball into its own
    square of an atlas canvas (ray-traced sphere: lighting, shine, holes you can see into), and the 2D field pass then
    copies that square into place, so balls still sort with the field and robots exactly as before. Balls in view are
    drawn together once a frame (ballPre); any other ball is drawn into the atlas when it is needed. */
 var BIM=null;function bimInit(){if(BIM!==null)return BIM;BIM=false;try{var cv=document.createElement('canvas');cv.width=2048;cv.height=2048;var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:false,depth:false,powerPreference:'high-performance'})/* copied into the 2D sheet in the same frame, so it need not keep its picture */;if(!gl)return BIM;
  var vs='attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}',
  fs='precision highp float;varying vec2 v;uniform vec3 R,U,C,L;uniform mat3 M;uniform vec4 H[26];uniform vec3 cH,cM,cL,cO;uniform float px;'+
  'void main(){float q=dot(v,v);float e=px*1.5;float a=1.-smoothstep(1.-e,1.,sqrt(q));if(a<=0.){gl_FragColor=vec4(0.);return;}'+
  'vec3 n=v.x*R+v.y*U+sqrt(max(0.,1.-q))*C;vec3 o=n*M;float h=0.;float hd=0.;for(int i=0;i<26;i++){float c=cos(H[i].w);float d=dot(o,H[i].xyz);float k=smoothstep(c-px*.6,c+px*.6,d);if(k>h){h=k;hd=(d-c)/(1.-c);}}'+
  'float df=max(dot(n,L),0.);float am=.42+.25*n.y;vec3 col=mix(cL,cM,clamp(am+df*.75,0.,1.2));vec3 hv=normalize(L+C);float sp=pow(max(dot(n,hv),0.),40.)*.55;col+=cH*sp+vec3(sp*.6);'+
  'float rim=pow(1.-max(dot(n,C),0.),3.);col*=1.-.35*rim;'+
  'vec3 ins=mix(cO*.55,cL*.9,smoothstep(.35,1.,hd))*(.7+.3*df);col=mix(col,ins,h);gl_FragColor=vec4(col*a,a);}';
  function sh(t,src){var x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
  var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');gl.useProgram(pr);
  var vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);var lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
  var U={};['R','U','C','L','M','H','cH','cM','cL','cO','px'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});
  function hx(c){var m=/rgba?\(([^)]+)\)/.exec(c);if(m){var t=m[1].split(',');return[+t[0]/255,+t[1]/255,+t[2]/255]}return[parseInt(c.substr(1,2),16)/255,parseInt(c.substr(3,2),16)/255,parseInt(c.substr(5,2),16)/255]}
  var P={},HS={};for(var k in BPAL){var b=BPAL[k];P[k]=[hx(b.hi),hx(b.mid),hx(b.lo),hx(b.hole)];var f=new Float32Array(26*4);(HOLE_SETS[k]||HOLE_SETS.y).forEach(function(h,i){if(i<26){f[i*4]=h[0];f[i*4+1]=h[1];f[i*4+2]=h[2];f[i*4+3]=h[3]}});HS[k]=f}
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);
  var sv=document.createElement('canvas');sv.width=cv.width;sv.height=cv.height;var sx=sv.getContext('2d');if(!sx)return BIM;
  BIM={cv:cv,gl:gl,U:U,P:P,HS:HS,fr:-1,x:0,y:0,row:0,lc:null,sv:sv,sx:sx,d0:1e9,d1:-1}}catch(e){BIM=false}return BIM}
 /* WINDOWS SPEED: copying from a WebGL canvas makes the browser snapshot the whole 2048 x 2048 atlas every time, and on Windows (Direct3D) each snapshot is a full copy, so one copy per ball (20-30 a frame) slowed the game to a crawl there (on a Mac the canvas is shared, not copied). The balls drawn into the atlas are copied once into a plain 2D canvas (sv), and every ball is painted from that. */
 function bimSync(){var B=BIM;if(!B||B.d1<0)return;var y0=Math.max(0,B.d0),y1=Math.min(B.cv.height,B.d1);B.d0=1e9;B.d1=-1;if(y1<=y0)return;B.sx.clearRect(0,y0,B.cv.width,y1-y0);B.sx.drawImage(B.cv,0,y0,B.cv.width,y1-y0,0,y0,B.cv.width,y1-y0)}
 var BFR=0;/* frame number, so each ball's atlas square is only used in the frame it was drawn for */
 function bimDraw(b,r,cam){var B=BIM;if(!B)return null;if(B.fr!==BFR){B.fr=BFR;B.x=0;B.y=0;B.row=0;B.lc=null}
  var s=Math.min(512,Math.ceil(r*2)+4);if(B.x+s>B.cv.width){B.x=0;B.y+=B.row;B.row=0}if(B.y+s>B.cv.height)return null;
  var gl=B.gl,U=B.U,tx=B.x,ty=B.y;B.x+=s;if(s>B.row)B.row=s;
  /* view axes for this ball: towards the camera, then the screen's right and up made square to it */
  var c=cam,k1=CAMW.k1,k2=CAMW.k2,d1=k1[0]*c[0]+k1[1]*c[1]+k1[2]*c[2],rx=k1[0]-c[0]*d1,ry=k1[1]-c[1]*d1,rz=k1[2]-c[2]*d1,rl=Math.hypot(rx,ry,rz)||1;rx/=rl;ry/=rl;rz/=rl;
  var ux=c[1]*rz-c[2]*ry,uy=c[2]*rx-c[0]*rz,uz=c[0]*ry-c[1]*rx;if(ux*k2[0]+uy*k2[1]+uz*k2[2]<0){ux=-ux;uy=-uy;uz=-uz}
  gl.viewport(tx,B.cv.height-ty-s,s,s);gl.scissor(tx,B.cv.height-ty-s,s,s);
  gl.uniform3f(U.R,rx,ry,rz);gl.uniform3f(U.U,ux,uy,uz);gl.uniform3f(U.C,c[0],c[1],c[2]);
  var lx=-.35,ly=.85,lz=.25,ll=Math.hypot(lx,ly,lz);gl.uniform3f(U.L,lx/ll,ly/ll,lz/ll);
  var m=b.m||BALLI;gl.uniformMatrix3fv(U.M,false,[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);
  var col=BPAL[b.c]?b.c:'y';if(B.lc!==col){B.lc=col;var p=B.P[col];gl.uniform4fv(U.H,B.HS[col]);gl.uniform3fv(U.cH,p[0]);gl.uniform3fv(U.cM,p[1]);gl.uniform3fv(U.cL,p[2]);gl.uniform3fv(U.cO,p[3])}
  gl.uniform1f(U.px,2/s);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(ty<B.d0)B.d0=ty;if(ty+s>B.d1)B.d1=ty+s;/* rows to copy into the 2D sheet */
  return b._bt=[BFR,tx,ty,s,r]}
 function bimPrep(b,sc){if(!b)return;var q=TMP;pj(b.x,b.y,b.z,q);var d=q[0];if(d<NEAR)return;var r=b.r*CH.fp*sc/d*KZ;if(!(r>=3.2))return;
   var cx=CAMW.x-b.x,cy=CAMW.y-b.y,cz=CAMW.z-b.z,cl=Math.hypot(cx,cy,cz)||1;bimDraw(b,r,[cx/cl,cy/cl,cz/cl])}/* draw one ball into the atlas ahead of painting it */
 function ballPre(sc){BFR++;if(QL>=2||!bimInit())return;function one(b){bimPrep(b,sc)}
  try{BALLS.forEach(one);if(typeof HIVEB!=='undefined')HIVEB.forEach(one);if(typeof GD!=='undefined')GD.forEach(function(g){one(g&&g.b)});if(IN&&IN.CAP)IN.CAP.forEach(one)}catch(e){}bimSync()/* one copy of the whole batch */}
 function ballPaint(b,px,py,r,cam){if(QL>=2||r<3.2||!bimInit())return false;var t=b._bt;if(!t||t[0]!==BFR||Math.abs(t[4]-r)>t[4]*.25+1)t=bimDraw(b,r,cam);if(!t)return false;
  if(BIM.d1>=0)bimSync();/* a ball drawn late (not in the batch) */var s=t[3];tc.drawImage(BIM.sv,t[1],t[2],s,s,px-r,py-r,r*2,r*2);return true}
 function ballDraw(b,sc){if(EBC){EBC.push(b);return}if(b.fdS&&!b._fdIn){var ff=(performance.now()-b.fdS)/b.fdD;if(ff<1&&b.fdF){var e=ff*ff*(3-2*ff),ox=b.x,oy=b.y,oz=b.z;b.x=b.fdF[0]+(ox-b.fdF[0])*e;b.y=b.fdF[1]+(oy-b.fdF[1])*e;b.z=b.fdF[2]+(oz-b.fdF[2])*e;b._fdIn=1;try{ballDraw(b,sc)}finally{b._fdIn=0;b.x=ox;b.y=oy;b.z=oz}return}b.fdS=0}pj(b.x,b.y,b.z,TMP);var d=TMP[0];if(d<NEAR)return;var px=TMP[1],py=TMP[2],r=b.r*CH.fp*sc/d*KZ;
 pj(b.x,0,b.z,TMP);tc.fillStyle='rgba(0,0,0,.30)';tc.beginPath();tc.ellipse(TMP[1],TMP[2],r*.95,r*.36,0,0,6.2832);tc.fill();
 var cx=CAMW.x-b.x,cy=CAMW.y-b.y,cz=CAMW.z-b.z,cl=Math.hypot(cx,cy,cz)||1,k1=CAMW.k1,k2=CAMW.k2;
 var cv3=[cx/cl,cy/cl,cz/cl];try{if(ballPaint(b,px,py,r,cv3))return}catch(e){}drawRollingBall(tc,px,py,r,b.m||BALLI,[k1[0],k1[1],k1[2]],[k2[0],k2[1],k2[2]],cv3,b.c)} var BALLI=[1,0,0,0,1,0,0,0,1]; function floorTiles(sc){var T=.6096,q=[0,0,0];
  /* the real floor: 36 dark grey foam tiles with a fine grain, joined by interlocking puzzle edges */
  if(!window._grain){var gc=document.createElement('canvas');gc.width=gc.height=96;var gx=gc.getContext('2d'),gd=gx.createImageData(96,96);for(var gi=0;gi<gd.data.length;gi+=4){var v=Math.random()*255;gd.data[gi]=gd.data[gi+1]=gd.data[gi+2]=v;gd.data[gi+3]=26}gx.putImageData(gd,0,0);window._grain=gc}
  var GP=tc.createPattern(window._grain,'repeat');
  for(var i=-3;i<3;i++)for(var j=-3;j<3;j++){var x0=i*T,x1=x0+T,z0=j*T,z1=z0+T,cs=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],P=[],ok=true;
   for(var k=0;k<4;k++){pj(cs[k][0],0,cs[k][1],q);if(q[0]<NEAR){ok=false;break}P.push([q[1],q[2],q[0]])} if(!ok){P=nearPoly(cs.map(function(c){return[c[0],0,c[1]]}));if(!P)continue}/* a tile under the camera is cut at it, not left out */
   pj((x0+x1)/2,0,(z0+z1)/2,q);var dd=q[0],f=CAMI===2?0:Math.max(0,Math.min(.75,(dd-3.5)/7)),vv=((i*7+j*13)&3)*2-3,br=[108+vv,108+vv,109+vv];
   tc.beginPath();P.forEach(function(p2,m){m?tc.lineTo(p2[0],p2[1]):tc.moveTo(p2[0],p2[1])});tc.closePath();tc.fillStyle='rgb('+((br[0]+(26-br[0])*f)|0)+','+((br[1]+(31-br[1])*f)|0)+','+((br[2]+(52-br[2])*f)|0)+')';tc.fill();if(GP&&f<.6){tc.fillStyle=GP;tc.fill()}}
  {var lp=[0,0,0];pj(0,0,0,lp);if(lp[0]>NEAR){var lr=4.2*CH.fp*sc*KZ/lp[0],lg=tc.createRadialGradient(lp[1],lp[2]-lr*.1,0,lp[1],lp[2],lr);lg.addColorStop(0,'rgba(255,246,230,.20)');lg.addColorStop(.45,'rgba(255,246,230,.08)');lg.addColorStop(.8,'rgba(0,0,0,0)');lg.addColorStop(1,'rgba(0,0,0,.14)');tc.fillStyle=lg;tc.fillRect(lp[1]-lr,lp[2]-lr,lr*2,lr*2)}}/* a soft pool of light over the field */
  /* puzzle seams: every join between tiles is a line of small interlocking tabs */
  var TT=.6096/8,TH=.014;tc.lineJoin='round';
  for(var ax=0;ax<2;ax++)for(var ln=-2;ln<=2;ln++){var c0=ln*T;tc.beginPath();var pen=false;
   for(var u=-3*T;u<3*T-1e-6;u+=TT){var pts=[[u,0],[u+TT*.25,0],[u+TT*.32,TH],[u+TT*.68,TH],[u+TT*.75,0],[u+TT,0]],sg=((Math.round(u/TT))&1)?1:-1;
    for(var pi=0;pi<pts.length;pi++){var a=pts[pi][0],o=pts[pi][1]*sg,X=ax?c0+o:a,Z=ax?a:c0+o;pj(X,.002,Z,q);if(q[0]<NEAR){pen=false;continue}if(!pen){tc.moveTo(q[1],q[2]);pen=true}else tc.lineTo(q[1],q[2])}}
   tc.strokeStyle='rgba(26,26,28,.62)';tc.lineWidth=1.1;tc.stroke()}
  /* the red and blue gaffer tape lying on the tiles, exactly where it is in the CAD */
  for(var t=0;t<TAPES.length;t++){var tp=TAPES[t],ok2=true,Q=[];for(var m2=0;m2<3;m2++){pj(tp[1+m2*2],.003,tp[2+m2*2],q);if(q[0]<NEAR){ok2=false;break}Q.push([q[1],q[2],q[0]])} if(!ok2){Q=nearPoly([0,1,2].map(function(m3){return[tp[1+m3*2],.003,tp[2+m3*2]]}));if(!Q)continue}
   var rgb=tp[0]==='r'?[222,32,32]:[36,70,240];tc.fillStyle=fogC(rgb,1,(Q[0][2]+Q[1][2]+Q[2][2])/3);tc.beginPath();tc.moveTo(Q[0][0],Q[0][1]);tc.lineTo(Q[1][0],Q[1][1]);tc.lineTo(Q[2][0],Q[2][1]);tc.closePath();tc.fill();tc.strokeStyle=tc.fillStyle;tc.lineWidth=.8;tc.stroke()}} function wheelRate(k,vx,vz,om){return-(vx+RAT[k]*vz+om*(WPOS[k][1]+RAT[k]*WPOS[k][0]))/RAD}
 function moveRobot(dt,inv){if(REC.on&&REC.mode===1&&CURR===0&&KEYS.aw==null){KEYS.w=KEYS.s=KEYS.a=KEYS.d=KEYS.j=KEYS.l=0}/* free camera: the keyboard flies the camera, not the robot */var AIK=(KEYS.aw!=null),MB=AIK?null:modBot(),kd=AIK?KEYS.kd:UC.d*(MB?MB.drive/500:1),kt=AIK?KEYS.kt:UC.t*(MB?MB.turn/TURN0:1),/* modded robot: drive and turn speed */vxT=(AIK?KEYS.aw:(KEYS.w-KEYS.s))*VMAX*kd*inv,vzT=(AIK?KEYS.ad:(KEYS.d-KEYS.a))*VMAX*kd*inv,omT=(AIK?KEYS.aj:(KEYS.j-KEYS.l))*OMAX*kt;if(isM2()){vxT*=.55;vzT*=.55;omT*=.55}else if(mdl()===3){vxT*=1.1;vzT*=1.1;omT*=1.1/* 550 rpm drive vs 500 */}else if(mdl()===4){vxT*=.7;vzT*=.7;omT*=.7/* 350 rpm drive */}else if(mdl()===5){vxT*=.53;vzT*=.53;omT*=.53;/* 265 rpm drive */if(TS.al5!=null&&(AIK||!(KEYS.j-KEYS.l)))omT=Math.max(-1,Math.min(1,TS.al5*3))*OMAX*.53/* auto-align: turn so a turret can reach the hive */}else if(mdl()===6){vxT*=.9;vzT*=.9;omT*=.9/* 450 rpm drive */}else if(mdl()===7){vxT*=.88;vzT*=.88;omT*=.88;/* 440 rpm drive */if(TS.al7!=null&&(AIK||!(KEYS.j-KEYS.l)))omT=Math.max(-1,Math.min(1,TS.al7*3))*OMAX*.53/* auto-turn: the target is behind the turret's reach */}else if((mdl()===8||mdl()===10)){vxT*=.87;vzT*=.87;omT*=.87;/* 435 rpm drive */if(TS.al7!=null&&(AIK||!(KEYS.j-KEYS.l)))omT=Math.max(-1,Math.min(1,TS.al7*3))*OMAX*.53/* aligning: turn to face the hive */}else if(mdl()===2){vxT*=.6;vzT*=.6;omT*=.6;if(!AIK&&TS.align&&TS.herr!=null){omT=Math.max(-1,Math.min(1,TS.herr*3))*OMAX*.3;vxT=0;vzT=0}}var BF=brkFx();if(BF.stall){vxT=0;vzT=0;omT=0}else if(BF.drive<1){vxT*=BF.drive;vzT*=BF.drive;omT*=BF.drive;if(BF.brown&&Math.random()<.3){vxT*=.1;vzT*=.1;omT*=.1}}/* breakdowns and brownouts */if(!AIK&&KEYS.f){vxT*=.3;vzT*=.3}/* holding shoot: drive at 30% (any robot); turning stays full so you can still aim */if(!AIK&&FC&&CAMI===2&&!(REC.on&&REC.mode===2)/* the orbit camera keeps turning, so driving there is robot-centric */){var fcs=Math.cos(KS.psi),fsn=Math.sin(KS.psi),fdx=-vzT,fdz=vxT;if(DRV){var rdS=ROB0&&ROB0.team==='r'?1:-1;fdx=rdS*vxT;fdz=rdS*vzT}/* driver POV: forward = away from your driver station */vxT=fdx*fcs-fdz*fsn;vzT=fdx*fsn+fdz*fcs}if(!AIK&&mdl()===2&&IN.fal){var ag=ebAlignErr(),cl=function(v,m){return Math.max(-m,Math.min(m,v))};vxT=cl(ag.rx*3.5,.5);vzT=cl(ag.rz*3.5,.5);omT=cl(ag.dh*4,1)*OMAX*.5}if(SB.over||SB.trans||LOCK()){vxT=0;vzT=0;omT=0} /* no mix of driving, strafing and turning may ask any wheel for more than 500 rpm: if it does, the whole command is scaled down together, like a real motor controller */ var wmx=0;for(var wk=0;wk<4;wk++)wmx=Math.max(wmx,Math.abs(wheelRate(wk,vxT,vzT,omT)));var WLM=WMAXR*(AIK?Math.max(1,KEYS.kd):(MB?Math.max(1,MB.drive/500,MB.turn/TURN0):1));/* a modded robot's wheels may spin faster (up to 1500 rpm) */if(wmx>WLM){var wsc=WLM/wmx;vxT*=wsc;vzT*=wsc;omT*=wsc} var kk=Math.min(1,dt*7); KS.vx+=(vxT-KS.vx)*kk;KS.vz+=(vzT-KS.vz)*kk;KS.om+=(omT-KS.om)*kk;var WL=[[.079,-.196],[.079,.196],[-.168,-.196],[-.168,.196]],WSg=[1,-1,-1,1];if(!KS.wa)KS.wa=[0,0,0,0];for(var wq=0;wq<4;wq++){var vxw=KS.vx+KS.om*WL[wq][1],vzw=KS.vz-KS.om*WL[wq][0];KS.wa[wq]-=(vxw+WSg[wq]*vzw)/.052*dt}
  /* the robot moves in steps of at most 3 cm, each followed by its collisions and the wall, so at 2.7 m/s it cannot jump through a post or a hive leg */ var cs=1,sn=0,nsub=Math.max(1,Math.ceil((Math.hypot(KS.vx,KS.vz)*dt+Math.abs(KS.om)*dt*.3)/.03)),ds=dt/nsub;for(var sj=0;sj<nsub;sj++){KS.psi+=KS.om*ds;cs=Math.cos(KS.psi);sn=Math.sin(KS.psi);KS.x+=(KS.vx*cs+KS.vz*sn)*ds;KS.z+=(-KS.vx*sn+KS.vz*cs)*ds;
  /* the robot cannot drive through the posts, the hive legs, the rails or anything else on the field */ FCOL.collide(cs,sn); /* the field's wall is at 1.80 m: stop the robot's real outline (its four corners) at the wall, not a big square around its centre */ var WL=1.797,FC4=mdl()===2?[[-.235,-.235],[-.235,.235],[.235,-.235],[.235,.235]]:[[-.21,-.21],[-.21,.21],[.25,-.21],[.25,.21]];/* 118's body is 47 cm square */for(var wi=0;wi<3;wi++)for(var wq=0;wq<4;wq++){var wx=KS.x+FC4[wq][0]*cs+FC4[wq][1]*sn,wz=KS.z-FC4[wq][0]*sn+FC4[wq][1]*cs;if(wx>WL)KS.x-=wx-WL;else if(wx<-WL)KS.x-=wx+WL;if(wz>WL)KS.z-=wz-WL;else if(wz<-WL)KS.z-=wz+WL}}
  for(var k=0;k<4;k++){var rate=wheelRate(k,KS.vx,KS.vz,KS.om);KS.spd[k]=rate;KS.ang[k]+=rate*dt*57.29578} return[cs,sn]}
 var AUC={d:.45,t:.35};
 function keysDemo(dt){
  view('top');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);
  if(NET.view){rplPlay(dt);netApply(dt);var cs=Math.cos(KS.psi),sn=Math.sin(KS.psi);if(SB.go>0)SB.go-=dt;/* watching (a replay or an online match): the scoreboard steps with no time, so the GO! sign counts down here or it stays up */sbStep(0)}else{var PRD=pRed(),PF=function(f){if(!PRD)return f();hiveInit();rotW(1);setHive(HIVE_R);CURA=1;try{return f()}finally{setHive(HIVE_B);CURA=0;rotW(-1)}};/* red: your robot's own steps run in the turned frame */var mvr=PF(function(){autoStep(dt);return moveRobot(dt,CAMI===1?-1:1)}),cs=mvr[0],sn=mvr[1];if(PRD){cs=Math.cos(KS.psi);sn=Math.sin(KS.psi)}
  /* the balls: gravity, collisions with each other, the field, the walls and the robot's body */ hiveStep(dt); redHiveStep(dt); PF(function(){var c2=Math.cos(KS.psi),s2=Math.sin(KS.psi);rampStep(dt,c2,s2);intakeStep(dt,c2,s2);turretStep(dt,c2,s2);guidedStep(dt)}); sbStep(dt); if(CFG.camBtn)aiStepAll(dt); PHYS.update(BALLS,dt,{cs:cs,sn:sn}); if(CFG.camBtn)aiBallPass();if(CFG.camBtn)plateBlock(dt); if(PRD){var ts9=TS;TS=RTS;try{basketBalls(dt)}finally{TS=ts9}}else basketBalls(dt); redBaskets(dt); for(var si=0;si<IN.SL.length;si++){var sb=IN.SL[si],om2=-IN.sp*1.1/sb.r;sb.wx=om2*sn;sb.wy=0;sb.wz=om2*cs;ispin(sb,dt)} } rplStep(dt);var sc=window.BB_FULL?Math.min(w/CH.W,h/CH.H)*.92:w/CH.W;camSetup(sc);/* full screen: fit the camera picture to the window height too, so a wide window shows more field at the sides instead of cutting off the hive */
  arenaInit();arenaScreens();/* grab the last frame for the jumbotron before the new one is drawn */var g0=tc.createLinearGradient(0,0,0,h);g0.addColorStop(0,'#2a3050');g0.addColorStop(.55,'#1b2038');g0.addColorStop(1,'#12162b');tc.fillStyle=g0;tc.fillRect(0,0,w,h);safeDraw('arena',drawArena,sc);
  floorTiles(sc);stageLights(sc,0);
  /* everything solid goes through one far-to-near pass: field boxes, game pieces and the robot */
  var n=0,d0=0,f0=CAMW.k0,rr=CAMW.k1;SORT.length=0;var LATK=Math.max(.95,(w/2)/(CH.fp*sc*KZ)*1.15);/* how wide the view is, so things at the sides of a wide window are not skipped */
  brdInit();for(var bq=0;bq<BRD.length;bq++){var i=BRD[bq],o=i*12,dep=f0[0]*FB[o]+f0[1]*FB[o+1]+f0[2]*FB[o+2]+f0[3];if(dep<-BXK[i]||dep>12+BXK[i])continue;var lat=rr[0]*FB[o]+rr[1]*FB[o+1]+rr[2]*FB[o+2]+rr[3];if(dep>0&&Math.abs(lat)>dep*LATK+BXK[i]*1.3)continue;if(QL>=1&&dep>5)continue;var dk=dep-.6*BXK[i];if(BXK[i]>.15){var RB=nearBot(FB[o],FB[o+2],BXK[i]+.6);if(RB){var bk=0,bl=0;for(var ka=0;ka<3;ka++){var ll=BH[i*3+ka];if(ll>bl){bl=ll;bk=ka}}var ux=BU[i*9+bk*3],uy=BU[i*9+bk*3+1],uz=BU[i*9+bk*3+2],tt=Math.max(-bl,Math.min(bl,(RB.x-FB[o])*ux+(RB.z-FB[o+2])*uz)),px=FB[o]+ux*tt,py=FB[o+1]+uy*tt,pz=FB[o+2]+uz*tt;dk=f0[0]*px+f0[1]*py+f0[2]*pz+f0[3]}}/* a long part is judged by its piece next to the robot, so it's drawn in front of or behind the robot correctly */var wbx=FB[o],wbz=FB[o+2];if(CAMW.y>1.2&&((Math.abs(wbx)>1.7&&wbx*CAMW.x>0&&Math.abs(CAMW.x)>Math.abs(wbx)+.3)||(Math.abs(wbz)>1.7&&wbz*CAMW.z>0&&Math.abs(CAMW.z)>Math.abs(wbz)+.3)))dk=Math.max(dk,12);/* seen from high up outside the field, the wall on the camera's side is drawn behind the robots, so its dark top rail doesn't cut across a robot standing by it */CDEP[n]=dk;SORT.push(i);n++} for(var ck=0;ck<FM.M.length;ck++){var cm=FM.M[ck],ccy=cm.cy,ccz=cm.cz;var cmA=cm.arm===1?HV.a:(cm.arm===2?-HVR.a:0);if(cmA!==0){var cdy=ccy-HV.py;ccy=HV.py+cdy*Math.cos(cmA)-ccz*Math.sin(cmA);ccz=cdy*Math.sin(cmA)+ccz*Math.cos(cmA)}var cdp=f0[0]*cm.cx+f0[1]*ccy+f0[2]*ccz+f0[3];if(cdp<-cm.r||cdp>12+cm.r)continue;if(cdp>0&&cm.r*CH.fp*sc/cdp<(QL===0?2.5:QL===1?6:12))continue;var clat=rr[0]*cm.cx+rr[1]*ccy+rr[2]*ccz+rr[3];if(cdp>0&&Math.abs(clat)>cdp*LATK+cm.r*1.3)continue;var ckd=cdp-.6*cm.r;if(cm.r>.22&&cmA===0){var RB2=nearBot(cm.cx,cm.cz,cm.r+.5);if(RB2){var VXm=FM.VX,bdv=1e9,bi=-1;for(var vi=cm.v0;vi<cm.v0+cm.nv;vi+=2){var ddx=VXm[vi*3]-RB2.x,ddz=VXm[vi*3+2]-RB2.z,d2=ddx*ddx+ddz*ddz;if(d2<bdv){bdv=d2;bi=vi}}if(bi>=0){ckd=f0[0]*VXm[bi*3]+f0[1]*VXm[bi*3+1]+f0[2]*VXm[bi*3+2]+f0[3];var rdp=f0[0]*RB2.x+f0[2]*RB2.z+f0[3];if(VXm[bi*3+1]<.15&&Math.sqrt(bdv)<.45&&ckd>rdp-.25)ckd=Math.max(ckd,rdp+.08)}}}/* a low part right beside or under a robot is hidden by the robot unless it's clearly in front of it */CDEP[n]=ckd;SORT.push(NB+2000+ck);n++}
  for(var j=0;j<BALLS.length;j++){var bb=BALLS[j],dd=f0[0]*bb.x+f0[1]*bb.y+f0[2]*bb.z+f0[3];if(dd<NEAR||dd>12)continue;CDEP[n]=(bb.hb!==undefined&&bb.hb!==null)?dd-1.5:dd;SORT.push(NB+j);n++}
  for(var jg=0;jg<GD.length;jg++){var gb=GD[jg].b,gdd=f0[0]*gb.x+f0[1]*gb.y+f0[2]*gb.z+f0[3];if(gdd<NEAR||gdd>12)continue;CDEP[n]=gdd;SORT.push(NB+5000+jg);n++} for(var jh=0;jh<HIVEB.length;jh++){var hbb=HIVEB[jh],hdd=f0[0]*hbb.x+f0[1]*hbb.y+f0[2]*hbb.z+f0[3];if(hdd<NEAR||hdd>12)continue;CDEP[n]=hdd;SORT.push(NB+4000+jh);n++} for(var jc=0;jc<IN.CAP.length;jc++){var cbb=IN.CAP[jc],cdd=f0[0]*cbb.x+f0[1]*cbb.y+f0[2]*cbb.z+f0[3];if(cdd<NEAR||cdd>12)continue;CDEP[n]=cdd;SORT.push(NB+3000+jc);n++} for(var pk=0;pk<FPOLY.length;pk++){var pc=PCEN[pk],pd=f0[0]*pc[0]+f0[1]*pc[1]+f0[2]*pc[2]+f0[3];if(pd<NEAR||pd>12)continue;CDEP[n]=pd;SORT.push(NB+1000+pk);n++} for(var wpk=0;wpk<0;wpk++){var wcc=WALLP[wpk].c,wdd=f0[0]*wcc[0]+f0[1]*wcc[1]+f0[2]*wcc[2]+f0[3];if(wdd<-.4||wdd>12)continue;CDEP[n]=wdd;SORT.push(NB+9000+wpk);n++} d0=f0[0]*KS.x+f0[2]*KS.z+f0[3];CDEP[n]=d0;SORT.push(-1);n++; if(AIEN&&CFG.camBtn)for(var aq=0;aq<AIR.length;aq++){var ak=AIR[aq].KS;CDEP[n]=f0[0]*ak.x+f0[2]*ak.z+f0[3];SORT.push(-2-aq);n++}
  function drawBotSprites(cm,AXa,AYa,KZa,kxs){tc.save();tc.translate(AXa,AYa);tc.scale(KZa*kxs,KZa);tc.translate(-RCX,-RCY);
    var sp=LSP[cm?1:0],sx0=w/1400,bB=$i(cm?'cb1b':'cbb'),bU=$i(cm?'cb1u':'cbu');/* the sliding part goes first, so the fixed lower part is drawn over it: the top slides down UNDER the bottom, and the overlap hides the seam */ if(bU&&bU.complete){var pq0=[0,0,0],pq1=[0,0,0],cs3=Math.cos(KS.psi),sn3=Math.sin(KS.psi),ldy=liftDy();pj(KS.x-.12*cs3,.6,KS.z+.12*sn3,pq0);pj(KS.x-.12*cs3,.6+ldy,KS.z+.12*sn3,pq1);/* nothing of the sliding part may go below the floor: cut it off along the floor line under the rails (2 cm up, 22 cm either side) */ var fa=[0,0,0],fb=[0,0,0];pj(KS.x-.12*cs3-.22*sn3,.02,KS.z+.12*sn3-.22*cs3,fa);pj(KS.x-.12*cs3+.22*sn3,.02,KS.z+.12*sn3+.22*cs3,fb);var fxa=(fa[1]-AXa)/(KZa*kxs)+RCX,fya=(fa[2]-AYa)/KZa+RCY,fxb=(fb[1]-AXa)/(KZa*kxs)+RCX,fyb=(fb[2]-AYa)/KZa+RCY,fsl=Math.abs(fxb-fxa)>1?(fyb-fya)/(fxb-fxa):0,FL=5000;tc.save();tc.beginPath();tc.moveTo(fxa-FL,fya-fsl*FL);tc.lineTo(fxb+FL,fyb+fsl*FL);tc.lineTo(fxb+FL,-FL);tc.lineTo(fxa-FL,-FL);tc.closePath();tc.clip();tc.translate((pq1[1]-pq0[1])/(KZa*kxs),(pq1[2]-pq0[2])/KZa);tc.drawImage(bU,sp.u.x*sx0,sp.u.y*sx0,sp.u.w*sx0,sp.u.h*sx0);tc.restore()}if(bB&&bB.complete)tc.drawImage(bB,sp.b.x*sx0,sp.b.y*sx0,sp.b.w*sx0,sp.b.h*sx0); for(var k2=0;k2<2;k2++){var im=$i('cw'+(cm?'b':'a')+k2);if(!im||!im.complete)continue;var wa=KS.ang[k2+(cm?2:0)],fi=(((wa%360)+360)%360)/12,i0=Math.floor(fi)%30,i1=(i0+1)%30,fr=fi-Math.floor(fi),dx=(TP.C[k2][0]-TP.SW/2)*sc,dy=(TP.C[k2][1]-TP.SH/2)*sc; [[i0,1],[i1,fr]].forEach(function(q3){if(q3[1]<=0)return;tc.globalAlpha=q3[1];tc.drawImage(im,(q3[0]%6)*TP.SW,Math.floor(q3[0]/6)*TP.SH,TP.SW,TP.SH,dx,dy,TP.SW*sc,TP.SH*sc)});tc.globalAlpha=1} var tim=$i('tur'+cm),tcm=TURM.cams[cm];if(tim&&tim.complete){var tdeg=((TS.th*57.29578+180)%360+360)%360-180,ti=Math.max(0,Math.min(TURM.n-1,Math.round((tdeg-TURM.min)/TURM.step)));tc.drawImage(tim,(ti%TURM.cols)*tcm.sw,Math.floor(ti/TURM.cols)*tcm.sh,tcm.sw,tcm.sh,tcm.x0*sc,tcm.y0*sc,tcm.w*sc,tcm.h*sc)} tc.restore();}
 /* an AI robot is drawn exactly like yours: the same body, wheel, lift and turret pictures, placed at its own spot on the floor and scaled by perspective. Seen from behind it uses your behind-the-robot pictures, seen head-on your in-front pictures; between the two it narrows and swaps, so a turn reads as a turn. In the field camera it is drawn like yours there. */
 function drawAIBot(i){var r=AIR[i];setCtx(r);try{if(AILOOK===0||r.model){aiMesh(r)}else if(CAMI===2){AIDRAW=false;drawRobotTop(sc)}else{var q0=[0,0,0],q1=[0,0,0],q2=[0,0,0];pj(KS.x,0,KS.z,q0);
   if(q0[0]>NEAR+.05){pj(KS.x+1,0,KS.z,q1);pj(KS.x,0,KS.z+1,q2);var ax=q1[0]-q0[0],az=q2[0]-q0[0],al=Math.hypot(ax,az)||1;ax/=al;az/=al;var c3=Math.cos(KS.psi),s3=Math.sin(KS.psi),fx=ax*c3-az*s3,cm=fx>=0?0:1,kxs=.3+.7*Math.min(1,Math.abs(fx)/.55),KZa=KZ*(cp0[0]/q0[0]),swa=.62*CH.fp*sc/Math.max(q0[0],.2)*KZ;
    tc.fillStyle='rgba(0,0,0,.34)';tc.beginPath();tc.ellipse(q0[1],q0[2],swa*.5,swa*.26,0,0,6.2832);tc.fill();tc.save();tc.lineWidth=Math.max(1.5,swa*.035);tc.strokeStyle=r.team==='r'?'rgba(255,92,92,.9)':'rgba(96,152,255,.9)';tc.beginPath();tc.ellipse(q0[1],q0[2],swa*.56,swa*.3,0,0,6.2832);tc.stroke();tc.restore();
    liftPlate();if(cm===0&&RMS.a<100)rampBar();drawBotSprites(cm,q0[1],q0[2],KZa,kxs);if(cm===1&&RMS.a<100)rampBar()}}}finally{}aiLabel(r);setCtx(ROB0)}
  occlFix(n);
  var ord=[];for(var t2=0;t2<n;t2++)ord.push(t2);ord.sort(function(a,b){return CDEP[b]-CDEP[a]});
  var cp0=[0,0,0];pj(KS.x,0,KS.z,cp0);
  ballPre(sc);var T0=null;try{T0=tc.getTransform();TT0=T0}catch(x){}for(var m=0;m<n;m++){var id=SORT[ord[m]];try{if(id>=NB+2000&&id<NB+3000){fgQueue(id-NB-2000);continue}fgFlush(); if(id>=NB+9000){drawWallPanel(id-NB-9000);continue} if(id<=-2){if(!PREVF)drawAIBot(-2-id);continue} if(id===-1&&NET.spec)continue; if(id===-1&&(CAMI===2||PMODEL||GLOK!==false)){var R0=ROB0||{KS:KS,team:'b'};R0.model=PMODEL;aiMesh(R0);continue}/* your robot is the 3D CAD in every camera (the old pictures only if 3D isn't available) */ if(id===-1){var sw=.62*CH.fp*sc/Math.max(d0,.2)*KZ;tc.fillStyle='rgba(0,0,0,.22)';tc.beginPath();tc.ellipse(cp0[1],cp0[2],sw*.42,sw*.22,0,0,6.2832);tc.fill();boxShadow(KS,sw);tBalls(ROB0||{KS:KS,IN:IN,model:0});liftPlate();if(CAMI===0)rampBar();tc.save();tc.translate(AX,AY);tc.scale(KZ,KZ);tc.translate(-RCX,-RCY);
    var sp=LSP[CAMI?1:0],sx0=w/1400*(CAMW.sc*CH.W/w),bB=$i(CAMI?'cb1b':'cbb'),bU=$i(CAMI?'cb1u':'cbu');/* the sliding part goes first, so the fixed lower part is drawn over it: the top slides down UNDER the bottom, and the overlap hides the seam */ if(bU&&bU.complete){var pq0=[0,0,0],pq1=[0,0,0],cs3=Math.cos(KS.psi),sn3=Math.sin(KS.psi),ldy=liftDy();pj(KS.x-.12*cs3,.6,KS.z+.12*sn3,pq0);pj(KS.x-.12*cs3,.6+ldy,KS.z+.12*sn3,pq1);/* nothing of the sliding part may go below the floor: cut it off along the floor line under the rails (2 cm up, 22 cm either side) */ var fa=[0,0,0],fb=[0,0,0];pj(KS.x-.12*cs3-.22*sn3,.02,KS.z+.12*sn3-.22*cs3,fa);pj(KS.x-.12*cs3+.22*sn3,.02,KS.z+.12*sn3+.22*cs3,fb);var fxa=(fa[1]-AX)/KZ+RCX,fya=(fa[2]-AY)/KZ+RCY,fxb=(fb[1]-AX)/KZ+RCX,fyb=(fb[2]-AY)/KZ+RCY,fsl=Math.abs(fxb-fxa)>1?(fyb-fya)/(fxb-fxa):0,FL=5000;tc.save();tc.beginPath();tc.moveTo(fxa-FL,fya-fsl*FL);tc.lineTo(fxb+FL,fyb+fsl*FL);tc.lineTo(fxb+FL,-FL);tc.lineTo(fxa-FL,-FL);tc.closePath();tc.clip();tc.translate((pq1[1]-pq0[1])/KZ,(pq1[2]-pq0[2])/KZ);tc.drawImage(bU,sp.u.x*sx0,sp.u.y*sx0,sp.u.w*sx0,sp.u.h*sx0);tc.restore()}if(bB&&bB.complete)tc.drawImage(bB,sp.b.x*sx0,sp.b.y*sx0,sp.b.w*sx0,sp.b.h*sx0); for(var k2=0;k2<2;k2++){var im=$i('cw'+(CAMI?'b':'a')+k2);if(!im||!im.complete)continue;var wa=KS.ang[k2+(CAMI?2:0)],fi=(((wa%360)+360)%360)/12,i0=Math.floor(fi)%30,i1=(i0+1)%30,fr=fi-Math.floor(fi),dx=(TP.C[k2][0]-TP.SW/2)*sc,dy=(TP.C[k2][1]-TP.SH/2)*sc; [[i0,1],[i1,fr]].forEach(function(q3){if(q3[1]<=0)return;tc.globalAlpha=q3[1];tc.drawImage(im,(q3[0]%6)*TP.SW,Math.floor(q3[0]/6)*TP.SH,TP.SW,TP.SH,dx,dy,TP.SW*sc,TP.SH*sc)});tc.globalAlpha=1} var tim=$i('tur'+CAMI),tcm=TURM.cams[CAMI];if(tim&&tim.complete){var tdeg=((TS.th*57.29578+180)%360+360)%360-180,ti=Math.max(0,Math.min(TURM.n-1,Math.round((tdeg-TURM.min)/TURM.step)));tc.drawImage(tim,(ti%TURM.cols)*tcm.sw,Math.floor(ti/TURM.cols)*tcm.sh,tcm.sw,tcm.sh,tcm.x0*sc,tcm.y0*sc,tcm.w*sc,tcm.h*sc)} tc.restore();if(CAMI===1)rampBar();tBalls(ROB0||{KS:KS,IN:IN,model:0},true)} else if(id>=NB+5000)ballDraw(GD[id-NB-5000].b,sc);else if(id>=NB+4000)ballDraw(HIVEB[id-NB-4000],sc);else if(id>=NB+3000)ballDraw(IN.CAP[id-NB-3000],sc);else if(id>=NB+2000)drawChunk(id-NB-2000);else if(id>=NB+1000)drawPoly(id-NB-1000);else if(id>=NB)ballDraw(BALLS[id-NB],sc);else drawBox(id,sc)}catch(e){try{if(T0)tc.setTransform(T0);tc.globalAlpha=1;tc.globalCompositeOperation='source-over';tc.filter='none';tc.shadowBlur=0}catch(x){}noteErr(id<0?'robot':id>=NB+2000&&id<NB+3000?'field':'object',e)}}
  fgFlush();/* the tag the turret is tracking */ var tgq=[0,0,0],tgp=TAGS[TS.bi];pj(tgp[0],tgp[1],tgp[2],tgq);if(tgq[0]>NEAR){tc.save();var bs=Math.max(10,CH.fp*sc*.1/tgq[0]),bl=bs*.35;tc.strokeStyle=TS.aimed?'#6fe0a0':'rgba(255,255,255,.7)';tc.lineWidth=2;tc.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){var cx=tgq[1]+c[0]*bs,cy=tgq[2]+c[1]*bs;tc.moveTo(cx-c[0]*bl,cy);tc.lineTo(cx,cy);tc.lineTo(cx,cy-c[1]*bl)});tc.stroke();tc.restore()} stageLights(sc,1);arenaCapture();drawPins(w);brkBanner(w,h); if(false){ /* turret panel (hidden: the game shows no text) */ tc.save();var ts2=w/840;tc.font='600 '+Math.max(10,w*.013)+'px ui-monospace,monospace';tc.textAlign='left';tc.fillStyle=TS.ok?'#6fe0a0':'rgba(255,255,255,.62)';tc.fillText('TURRET '+Math.round((((TS.th+YOFF+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI)*57.29578)+'\u00b0 -> BLUE APRILTAG  '+TS.msg,w/2-62*ts2,h-62*ts2);tc.fillStyle=TS.flash>0?'#ffd84a':'rgba(120,150,255,.95)';tc.fillText('BLUE HIVE SCORE: '+TS.score+(TS.flash>0?'  +1':'')+'   LOAD '+HV.load+' / 8'+(HV.st===1?'   TIPPING':HV.a<-.4?'   TIPPED: fill the other side to flip it':''),w/2-62*ts2,h-78*ts2);tc.restore(); /* intake panel: how fast the wheels are turning and how many balls are inside */ tc.save();var ps=w/840,px0=w/2-62*ps,py0=h-34*ps;tc.font='600 '+Math.max(10,w*.013)+'px ui-monospace,monospace';tc.textAlign='left';tc.fillStyle='rgba(255,255,255,.62)';tc.fillText(IN.full&&IN.sp>.5?'INTAKE FULL':(RMS.dep?'RAMP DOWN: drive into a flower':(RMS.goal<50?'RAMP LOWERING...':(PMODEL===2?'INTAKE (hold SHIFT) \u00b7 T BAR \u00b7 ; FLOWER MODE':(PMODEL===1?'INTAKE (hold SHIFT)':'INTAKE (hold SHIFT) \u00b7 T ramp')))),px0,py0-8*ps);tc.fillText(PMODEL===2?(IN.fm?'FLOWER MODE (I = DROP)':'CATAPULT MODE'):(PMODEL===1?'':(PMODEL===4?'BLOCKER ':'LIFT ')+(LFT.goal?'UP':'DOWN')+' (I)'),px0+206*ps,py0+9*ps);tc.fillStyle='rgba(255,255,255,.14)';tc.fillRect(px0,py0,100*ps,8*ps);tc.fillStyle=IN.sp>.5?'#6fe0a0':'#9aa6d8';tc.fillRect(px0,py0,100*ps*IN.sp,8*ps);for(var bi2=0;bi2<IN.MAX;bi2++){tc.beginPath();tc.arc(px0+112*ps+bi2*16*ps,py0+4*ps,6*ps,0,6.2832);tc.fillStyle=bi2<IN.stored.length?'#ffd84a':'rgba(255,255,255,.16)';tc.fill()}tc.restore(); /* heads-up: wheel speeds */
  tc.save();tc.font='600 '+Math.max(10,w*.013)+'px ui-monospace,monospace';tc.textAlign='left';tc.fillStyle='rgba(255,255,255,.6)';var hx=w-150*(w/840);tc.fillText('WHEEL SPEED',hx,24);
  [[2,'FL'],[3,'FR'],[0,'RL'],[1,'RR']].forEach(function(o,j){var gx2=hx+(j%2)*70*(w/840),gy2=40+Math.floor(j/2)*34*(w/840),v=Math.max(-1,Math.min(1,KS.spd[o[0]]/WMAXR));tc.fillStyle='rgba(255,255,255,.14)';tc.fillRect(gx2,gy2,56*(w/840),8);tc.fillStyle=v>=0?'#6fe0a0':'#ff8a7a';var half=28*(w/840);tc.fillRect(gx2+half,gy2,half*v,8);tc.fillStyle='rgba(255,255,255,.6)';});tc.restore();}
  setCap('Third person','Drive it yourself','W S drive, A D strafe, J L turn, hold Shift to intake the small yellow balls (4 fit), F or Space shoots one at the blue hive (the turret aims itself), Q lets a ball out, T lowers the ramp, R restarts. This is the real field from your CAD.');
  bar.style.width='0%'}
 function typing(e){var t=e.target;return t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))}
 var KMAP={Minus:'zout',NumpadSubtract:'zout',Equal:'zin',NumpadAdd:'zin',KeyF:'f',Space:'f',KeyK:'pass',ShiftLeft:'shift',ShiftRight:'shift',KeyQ:'q',KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyJ:'j',KeyL:'l',KeyC:'c',KeyR:'r',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
 var UB={},UBX={};function keyOf(e){if(UB[e.code]!=null)return UB[e.code];if(UBX[e.code])return '';return KMAP[e.code]||String(e.key||'').toLowerCase()}
 var hintEl=CFG.hint?document.getElementById(CFG.hint):null;
 addEventListener('keydown',function(e){if(CFG.camBtn&&window.BBMENU_OPEN)return;if(NET.spec)return;if(cur!=='keys'||manual||typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;var k=keyOf(e);
  if(NET.view){if(k==='t'||k==='i'||k===';'){if(!e.repeat&&NET.act)NET.act(k);e.preventDefault();return}if(k==='r'){e.preventDefault();return}}
  if(LOCK()&&(k==='t'||k==='i'||k===';'||k==='pass'||k==='q')){e.preventDefault();return}/* before the start: no ramp, lift, flower mode, pass or eject; drive, intake and shoot keys are held but do nothing until GO */
  if(k==='t'){if(!e.repeat&&PMODEL===7){IN.fmsg='28333: HOLD INTAKE WITH A FRONT STAR WHEEL AT A FLOWER';IN.fmt=1.8}else if(!e.repeat&&PMODEL!==1)RMS.goal=RMS.goal>50?0:104.6;e.preventDefault();return} if(k==='r'){if(!e.repeat&&!NOREST)resetKeys();e.preventDefault();return} if(k==='i'){if(!e.repeat){if(PMODEL===2){if(IN.fm)IN.dep=1;else{IN.fmsg='PRESS ; FOR FLOWER MODE FIRST';IN.fmt=1.6}}else if(PMODEL===3){IN.fmsg='36077 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===5){IN.fmsg='22242 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===6){IN.fmsg='19705 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===7){IN.fmsg='28333 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===8){IN.fmsg='22261 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===9){IN.fmsg='12808 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===10){IN.fmsg='39607 HAS NO LIFT';IN.fmt=1.2}else if(PMODEL===11){IN.fmsg='19450 HAS NO LIFT';IN.fmt=1.2}else LFT.goal=LFT.goal?0:1}e.preventDefault();return}
  if(k===';'){if(!e.repeat&&PMODEL===2){IN.fm=!IN.fm;if(!IN.fm)IN.stored.forEach(function(b){b.top=false});IN.fmsg=IN.fm?'FLOWER MODE ON':'CATAPULT MODE';IN.fmt=1.2}e.preventDefault();return}
  if(k==='pass'){KEYS.pass=1;e.preventDefault();return}if(k==='c'){if(!e.repeat)camNext();e.preventDefault();return}
  if(k==='zout'||k==='zin'||k==='-'||k==='='||k==='+'){var upz=(k==='zin'||k==='='||k==='+');zoomBy(upz?1.12:1/1.12);e.preventDefault();return}
  if(k in KEYS){KEYS[k]=1;e.preventDefault();if(hintEl)hintEl.classList.add('gone');var b=pad.querySelector('[data-k="'+k+'"]');if(b)b.classList.add('down')}},true);
 addEventListener('keyup',function(e){var k=keyOf(e);if(k in KEYS){KEYS[k]=0;var b=pad.querySelector('[data-k="'+k+'"]');if(b)b.classList.remove('down')}},true);
 /* clicking the picture gives it the keyboard, even if you had clicked into some text before */
 stage.setAttribute('tabindex','0');stage.addEventListener('pointerdown',function(){try{window.focus();stage.focus({preventScroll:true})}catch(x){}});
 addEventListener('blur',function(){Object.keys(KEYS).forEach(function(k){KEYS[k]=0});[].slice.call(pad.querySelectorAll('button')).forEach(function(b){b.classList.remove('down')})});
 [].slice.call(pad.querySelectorAll('button')).forEach(function(b){var k=b.dataset.k;function dn(e){e.preventDefault();KEYS[k]=1;b.classList.add('down');try{b.setPointerCapture(e.pointerId)}catch(x){}}function up(){KEYS[k]=0;b.classList.remove('down')}b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)});
  /* ---------- Intake, from the side: every roller turns and carries the game element up the ramp ---------- */
 var sib={x:0,y:0,a:0};var SI={W:1600,H:1200,S:200,C:[[1124.98, 737.87], [984.52, 648.97], [861.56, 615.42], [760.57, 538.72], [638.0, 506.15], [532.24, 425.48], [219.52, 523.63], [204.55, 400.95]],A:[[0.2933, 0.0862, 0.0234], [0.2495, 0.1142, 0.0234], [0.2099, 0.125, 0.0154], [0.1773, 0.1498, 0.0234], [0.1376, 0.1603, 0.0154], [0.1034, 0.1864, 0.0234], [0.0021, 0.1547, 0.0154], [-0.0027, 0.1944, 0.0154]],O:[[0.483, 0.371], [0.023, 0.473], [0.065, 0.921], [0.067, 0.217], [0.498, 0.648], [0.744, 0.98], [0.023, 0.134], [0.05, 0.449]],ppm:3086.73,cx:.19,cy:.13},sia=[0,0,0,0,0,0,0,0],silt=0;
 function sipx(x,y){return[SI.W/2+(x-SI.cx)*SI.ppm,SI.H/2-(y-SI.cy)*SI.ppm]}
 function catmull(pts,u){var n=pts.length-1,f=Math.max(0,Math.min(.9999,u))*n,i=Math.floor(f),t=f-i,p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n,i+2)];
  function c(a,b,cc,d){return .5*((2*b)+(-a+cc)*t+(2*a-5*b+4*cc-d)*t*t+(-a+3*b-3*cc+d)*t*t*t)}return[c(p0[0],p1[0],p2[0],p3[0]),c(p0[1],p1[1],p2[1],p3[1])]}
 var BM={ix:540,iy:562,iw:322,ih:304,sx:247,sy:357,sw:304,sh:54},ZB={cp:[0.54884,0.66243,0.71242],f:[-0.50644,-0.46947,-0.72327],r:[0.81915,0.00000,-0.57358],u:[-0.26928,0.88295,-0.38457],fp:3086.732,W:1600,H:1200};
 /* the game element's route: up the ramp, then up a column that the closed blocker sits across */
 var IPATH=(function(){var rb=.0355,pts=[[.445,rb],[.33,.0345],[.2656,.0335],[.2219,.0615],[.1859,.0794],[.1496,.0971],[.1136,.1147],[.0757,.1337],[.058,.152],[.047,.176],[.045,.21],[.045,.26],[.045,.31],[.045,.38]],xs=[],ys=[],ss=[],ra=[],L=0,A=0,N=500;
  for(var i=0;i<=N;i++){var q=catmull(pts,i/N*.99999);xs.push(q[0]);ys.push(q[1]);if(i){var dd=Math.hypot(xs[i]-xs[i-1],ys[i]-ys[i-1]);L+=dd;A+=(ys[i]>.135?1:-1)*dd/rb}ss.push(L);ra.push(A)}
  var sb=0;for(var j=0;j<=N;j++){if(ys[j]>=.193-rb-.0005){sb=ss[j];break}}
  return{xs:xs,ys:ys,ss:ss,ra:ra,L:L,sb:sb,rb:rb}})();
 function ipos(s){var P=IPATH,n=P.ss.length-1;s=Math.max(0,Math.min(P.L,s));var lo=0,hi=n;while(hi-lo>1){var m=(lo+hi)>>1;if(P.ss[m]<=s)lo=m;else hi=m}var f=(s-P.ss[lo])/Math.max(1e-9,P.ss[hi]-P.ss[lo]);return[P.xs[lo]+(P.xs[hi]-P.xs[lo])*f,P.ys[lo]+(P.ys[hi]-P.ys[lo])*f,P.ra[lo]+(P.ra[hi]-P.ra[lo])*f]}
 /* timeline: ball 1 arrives as the blocker closes; three more stack up; the blocker opens and all four are launched */
 var IT=(function(){var VI=.17,VL=.5,sb=IPATH.sb,t0=[7.2,8.55,9.9],sk=[1,2,3].map(function(k){return sb-k*.071}),arr=t0[2]+sk[2]/VI,f2=arr+.45,op=f2+1.3,tl=op+.45,end=tl+.22*3+(IPATH.L-sk[2])/VL+.9;return{VI:VI,VL:VL,sb:sb,t0:t0,sk:sk,arr:arr,f2:f2,op:op,tl:tl,end:end}})();
 DEMOS.intake.dur=IT.end;DEMOS.intake.d='Side view. The six intake rollers turn clockwise and carry a game element up the ramp. The servo swings the printed blocker side to side across the path as the first element arrives, three more stack up under it, and when it swings back the rollers launch all four.';
 function iarm(t){if(t<4.0)return 0;if(t<5.2)return 90*ease((t-4.0)/1.2);if(t<IT.op)return 90;if(t<IT.op+1.2)return 90*(1-ease((t-IT.op)/1.2));return 0}
 function ifade(t){var a=sm((t-3.1)/1.0)-sm((t-5.8)/1.0)+sm((t-IT.f2)/1.0);return Math.max(0,Math.min(1,a))}
 function PD(x,y,z){var C=ZB,q=[x-C.cp[0],y-C.cp[1],z-C.cp[2]],d=q[0]*C.f[0]+q[1]*C.f[1]+q[2]*C.f[2],a=q[0]*C.r[0]+q[1]*C.r[1]+q[2]*C.r[2],b=q[0]*C.u[0]+q[1]*C.u[1]+q[2]*C.u[2];return[(a/d*C.fp+C.W/2)/C.W,(-b/d*C.fp+C.H/2)/C.H,d]}
 /* ---------- Ramp: the turquoise bar swings down and wedges under the flower; the four balls loaded in the flower roll over the bar and into the intake ---------- */
 var RMPB=[[[0.2835,0.0498],[0.2832,0.0448],[0.2842,0.0405],[0.2872,0.0358],[0.2903,0.0333],[0.3533,0.0093],[0.3613,0.0072],[0.3688,0.0065],[0.416,0.0073],[0.417,0.0092],[0.4063,0.0272],[0.398,0.0248],[0.3638,0.0377],[0.3607,0.04],[0.3555,0.0512],[0.3537,0.0523],[0.3523,0.0522],[0.3508,0.051],[0.348,0.0442],[0.3472,0.044],[0.3037,0.0605],[0.3,0.0613],[0.2967,0.0613],[0.2915,0.0598],[0.2888,0.0582],[0.2848,0.0533]],[[0.3757,0.0142],[0.3772,0.014],[0.3783,0.0125],[0.378,0.011],[0.3767,0.01],[0.375,0.0103],[0.3742,0.0113],[0.3743,0.0132]],[[0.3962,0.018],[0.3977,0.0177],[0.3985,0.0167],[0.3985,0.0152],[0.3972,0.0138],[0.3958,0.0138],[0.3945,0.0152],[0.3947,0.0168]],[[0.2972,0.0512],[0.2993,0.0512],[0.3012,0.0503],[0.3032,0.0473],[0.3027,0.0438],[0.3013,0.0422],[0.2993,0.0413],[0.2972,0.0413],[0.2955,0.042],[0.2933,0.0452],[0.2938,0.0487],[0.2953,0.0503]]],RMPH=[.298,.046]/* the hinge: the centre of the hole at the end of the arms */,RMPO=.071,RMPY=0/* the ramp sits so that hole is on the hole in the black wedge at the front corner (x .227, y .046 on the robot) */,RMPF={X0:-.16,Y1:.46,ppm:750,w:450,h:375},rmpt=0,rsa=[0,0,0,0,0,0,0,0],RMPFL=null;
 var RMP=(function(){var xf=1.728,off1=xf-.445,offA=off1-.025,PUSH=.085,offE=offA+PUSH,off0=offA-.62,T1=1.6,TB0=1.0,T2=3.0,T3=3.7,VM=1.5,AT=.05,KS=.04,VK=1.6,GD=30,LIFT=0,xr=xf-offE,s0=0;
  function offF(t){return off0+(offA-off0)*sm(t/T1)+PUSH*sm((t-T2)/(T3-T2))} function angF(t){return Math.max(0,104.6*(1-sm((t-TB0)/(T2-TB0))))}
  /* the moment of contact: the first instant the tip of the bar (its point farthest from the hinge) touches the bottom ball */
  var tip=[0,0],bd=0;RMPB.forEach(function(cn){cn.forEach(function(q){var d=Math.hypot(q[0]-RMPH[0],q[1]-RMPH[1]);if(d>bd){bd=d;tip=q}})});
  var TK=T2;for(var t=TB0;t<=T3;t+=.004){var a=angF(t)*Math.PI/180,dx=tip[0]-RMPH[0],dy=tip[1]-RMPH[1],x=RMPH[0]+dx*Math.cos(a)-dy*Math.sin(a)+offF(t),y=RMPH[1]+dx*Math.sin(a)+dy*Math.cos(a);if(Math.hypot(x-xf,y-.036)<.0355+.002){TK=t;break}}
  for(var q=0;q<=IPATH.L;q+=.002){s0=q;if(ipos(q)[0]<=xr)break}
  var sk=[0,1,2,3].map(function(k){return IPATH.sb-k*.071}),tup=VK/9.81,hk=VK*VK/(2*9.81),tland=[0,1,2,3].map(function(k){var y0=.036+.0735*k+LIFT,d=y0+hk-.0355;return TK+tup+k*KS+Math.sqrt(2*d/GD)});
  return{offF:offF,angF:angF,xf:xf,off1:off1,PUSH:PUSH,offE:offE,off0:off0,VM:VM,AT:AT,KS:KS,TK:TK,VK:VK,GD:GD,tup:tup,hk:hk,tland:tland,TB0:TB0,T1:T1,T2:T2,T3:T3,s0:s0,LIFT:LIFT,sk:sk,end:tland[3]+(sk[3]-s0)/VM+AT+1.2}})();
 DEMOS.ramp={n:'Ramp',dur:RMP.end,view:'side',t:'Ramp',d:'Side view. The robot drives up to a flower loaded with four game elements. The turquoise bar swings down from its stowed position. The moment its tip touches the bottom element the ramp kicks the whole stack up, and the wedge slides in underneath while they are in the air. They then drop out together very fast, land on the bar, shoot into the intake and are carried up the ramp by the rollers.'};
 function rmpS(tau){if(tau<=0)return 0;if(tau<RMP.AT){var x=tau/RMP.AT;return RMP.VM*RMP.AT*(x*x*x-.5*x*x*x*x)}return RMP.VM*(tau-.5*RMP.AT)}
 function rmpFlower(){if(RMPFL)return RMPFL;RMPFL=[];FM.M.forEach(function(m,k){if(Math.abs(m.cx-RMP.xf)<.3&&Math.abs(m.cz+.594)<.3&&m.cy<.8&&m.a>=1)RMPFL.push(k)});RMPFL.sort(function(a,b){return FM.M[a].cz-FM.M[b].cz});return RMPFL}
 function rampSide(t){
  view('side');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);kc.clearRect(0,0,w,h);
  var dt=Math.max(0,Math.min(.05,t-rmpt));if(t<rmpt)dt=0;rmpt=t;
  /* where the robot is: it drives up to the flower, then pushes in the last 2 cm as the bar wedges in */
  var off=RMP.offF(t);
  var ang=RMP.angF(t)+9*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-RMP.TK+.02)/.18)));
  var sp=sm((t-RMP.tland[0]+.3)/.4)*(1-sm((t-(RMP.end-1.2))/.7));for(var k=0;k<8;k++)rsa[k]+=(.80*sp/SI.A[k][2])*dt*57.29578;
  var zq=sm((t-1.8)/1.6),ppm=Math.min(w/1.32,h/.80)*(1+.55*zq),CX=1.22+.30*zq,Y0=h*.80;
  function mx(x){return w/2+(x-CX)*ppm} function my(y){return Y0-y*ppm}
  kc.save();
  var g=kc.createLinearGradient(0,Y0,0,h);g.addColorStop(0,'rgba(120,110,200,.30)');g.addColorStop(1,'rgba(20,24,44,0)');kc.fillStyle=g;kc.fillRect(0,Y0,w,h-Y0);kc.strokeStyle='rgba(160,150,255,.5)';kc.lineWidth=1.5;kc.beginPath();kc.moveTo(0,Y0);kc.lineTo(w,Y0);kc.stroke();
  /* the flower, from the real field model, seen from the side */
  var VX=FM.VX,FI=FM.FI,NR=FM.NR,LD=[-.35,.65,.68];
  rmpFlower().forEach(function(k){var m=FM.M[k];for(var f=m.f0;f<m.f0+m.nf;f++){var nx=NR[f*3],ny=NR[f*3+1],nz=NR[f*3+2];if(nz<=0&&!m.ds)continue;var dl=nx*LD[0]+ny*LD[1]+nz*LD[2],lv=.40+.60*(m.ds?Math.abs(dl):Math.max(0,dl));kc.fillStyle='rgb('+(m.col[0]*lv|0)+','+(m.col[1]*lv|0)+','+(m.col[2]*lv|0)+')';var a=FI[f*3],b=FI[f*3+1],c2=FI[f*3+2];kc.beginPath();kc.moveTo(mx(VX[a*3]),my(VX[a*3+1]));kc.lineTo(mx(VX[b*3]),my(VX[b*3+1]));kc.lineTo(mx(VX[c2*3]),my(VX[c2*3+1]));kc.closePath();kc.fill();kc.strokeStyle=kc.fillStyle;kc.lineWidth=.6;kc.stroke()}});
  /* the intake's ramp frame, then its rollers (they turn while it pulls) */
  var fi=$i('rmpf'),sc2=ppm/RMPF.ppm;if(fi&&fi.complete)kc.drawImage(fi,mx(RMPF.X0+off),my(RMPF.Y1),RMPF.w*sc2,RMPF.h*sc2);
  var ri=$i('sir'),ks=ppm/SI.ppm;if(ri&&ri.complete)for(var k2=0;k2<8;k2++){var o=SI.O[k2],S=SI.S;kc.save();kc.translate(mx(SI.A[k2][0]+off),my(SI.A[k2][1]));kc.rotate((k2<6?1:-1)*rsa[k2]*Math.PI/180);kc.drawImage(ri,(k2%4)*S,Math.floor(k2/4)*S,S,S,-(S/2+o[0])*ks,-(S/2+o[1])*ks,S*ks,S*ks);kc.restore()}
  /* the turquoise bar, turned about its hinge */
  var ca=Math.cos(ang*Math.PI/180),sa=Math.sin(ang*Math.PI/180);
  kc.beginPath();RMPB.forEach(function(cn){cn.forEach(function(q,i){var dx=q[0]-RMPH[0],dy=q[1]-RMPH[1],x=RMPH[0]+dx*ca-dy*sa+off,y=RMPH[1]+dx*sa+dy*ca;if(i)kc.lineTo(mx(x),my(y));else kc.moveTo(mx(x),my(y))});kc.closePath()});
  kc.fillStyle='#58b9b5';kc.fill('evenodd');kc.strokeStyle='#0a1b2b';kc.lineWidth=Math.max(1,ppm*.0016);kc.lineJoin='round';kc.stroke();
  /* the four game elements: in the flower until it is their turn, then over the bar and up the ramp */
  var bim=$i('ball_p0'),br=.0355*ppm;
  var lift=RMP.LIFT*sm((t-RMP.T2)/(RMP.T3-RMP.T2));
  for(var j=0;j<4;j++){var y0=.036+.0735*j+lift,tk=RMP.TK,bx=RMP.xf,by=y0,brt=0;
   if(t>=tk&&t<RMP.tland[j]){var td=RMP.TK+RMP.tup+j*RMP.KS;if(t<RMP.TK+RMP.tup){var tau=t-RMP.TK;by=y0+RMP.VK*tau-4.905*tau*tau}else if(t<td){by=y0+RMP.hk}else{var u=t-td;by=y0+RMP.hk-.5*RMP.GD*u*u}by=Math.max(by,.0355)}
   else if(t>=RMP.tland[j]){var s=Math.min(rmpS(t-RMP.tland[j])+RMP.s0,RMP.sk[j]),pp=ipos(s);bx=pp[0]+RMP.offE;by=pp[1];brt=pp[2]}
   kc.save();if(bim&&bim.complete){kc.shadowColor='rgba(255,210,70,.5)';kc.shadowBlur=br*.8;kc.translate(mx(bx),my(by));kc.rotate(brt);kc.drawImage(bim,-br,-br,2*br,2*br)}kc.restore()}
  /* labels */
  kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('SIDE VIEW',14,24);
  var ph=t<RMP.TB0?'bar stowed up':(t<RMP.TK?'bar swings down, the robot drives in':(t<RMP.tland[0]?'on contact the ramp kicks the balls up':'the balls fall out into the intake'));
  kc.fillStyle='#c9c5ff';kc.fillText(ph.toUpperCase(),14,h-16);
  kc.fillText('TURQUOISE BAR',mx(.25+off),Math.min(h-40,my(-.045)));kc.textAlign='right';kc.fillText('FLOWER (4 BALLS)',mx(RMP.xf-.07),my(.60));kc.textAlign='left';kc.fillText('INTAKE ROLLERS',mx(.00+off),my(.30));
  kc.restore()}
 
 function intakeBalls(t){var out=[],P=IPATH;
  var u=(t-.5)/4.2;if(u>0){var s1=IT.sb*(u>=1?1:(.12*u+.88*sm(u)));if(t>=IT.tl)s1=IT.sb+IT.VL*(t-IT.tl);out.push(s1)}
  for(var q=0;q<3;q++){var tq=t-IT.t0[q];if(tq<0)continue;var s0=Math.min(IT.sk[q],IT.VI*tq);if(t>=IT.tl+(q+1)*.22)s0=IT.sk[q]+IT.VL*(t-IT.tl-(q+1)*.22);out.push(s0)}
  return out.map(function(sv){var al=sv>=P.L?Math.max(0,1-(sv-P.L)*5):1;return[Math.min(sv,P.L),al]})}
 function intakeSide(t){
  view('side');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);kc.clearRect(0,0,w,h);
  var sc=w/SI.W,dt=Math.max(0,Math.min(.05,t-silt));if(t<silt)dt=0;silt=t;
  var aI0=ifade(t),aS=Math.max(0,1-2*aI0),aI=Math.max(0,2*aI0-1),ph=iarm(t),balls=intakeBalls(t),P=IPATH;
  var sp=sm(t/.7)*(1-sm((t-(IT.end-1.0))/.7)),v=.30;
  for(var k=0;k<8;k++){var r=SI.A[k][2];sia[k]+=(v*sp/r)*dt*57.29578}
  function blend(img,cols,fi,dx,dy,dw,dh,sw,shh,al,ctx){var k=Math.round(fi);ctx.globalAlpha=al;ctx.drawImage(img,(k%8)*sw,Math.floor(k/8)*shh,sw,shh,dx,dy,dw,dh)}
  var fi=Math.max(0,Math.min(45,ph/2));
  /* ---- side view ---- */
  if(aS>.002){kc.save();kc.globalAlpha=aS;var zs=1+.10*aI;kc.translate(w/2,h/2);kc.scale(zs,zs);kc.translate(-w/2,-h/2);
   var fy=sipx(0,0)[1]*sc;var g=kc.createLinearGradient(0,fy,0,h);g.addColorStop(0,'rgba(120,110,200,.30)');g.addColorStop(1,'rgba(20,24,44,0)');kc.fillStyle=g;kc.fillRect(0,fy,w,h-fy);kc.strokeStyle='rgba(160,150,255,.5)';kc.lineWidth=1.5;kc.beginPath();kc.moveTo(0,fy);kc.lineTo(w,fy);kc.stroke();
   var gi=$i('sigb');if(gi&&gi.complete)kc.drawImage(gi,0,0,w,h);
   var ri=$i('sir');
   for(var k2=0;k2<8;k2++){if(!ri||!ri.complete)continue;var cx=SI.C[k2][0]*sc,cy=SI.C[k2][1]*sc,S=SI.S,o=SI.O[k2];kc.save();kc.translate(cx+o[0]*sc,cy+o[1]*sc);kc.rotate((k2<6?1:-1)*sia[k2]*Math.PI/180);kc.drawImage(ri,(k2%4)*S,Math.floor(k2/4)*S,S,S,-(S/2+o[0])*sc,-(S/2+o[1])*sc,S*sc,S*sc);kc.restore()}
   var bim=$i('ball_p0'),br=P.rb*SI.ppm*sc;
   balls.forEach(function(bq){if(bq[1]<=0)return;var bp=ipos(bq[0]),bs=sipx(bp[0],bp[1]);kc.save();kc.globalAlpha=aS*bq[1];
    if(bp[1]<.06){var gs=sipx(bp[0],0);kc.fillStyle='rgba(0,0,0,.28)';kc.beginPath();kc.ellipse(gs[0]*sc,gs[1]*sc,br*.95,br*.25,0,0,6.2832);kc.fill()}
    if(bim&&bim.complete){kc.shadowColor='rgba(255,210,70,.5)';kc.shadowBlur=br*.8;kc.translate(bs[0]*sc,bs[1]*sc);kc.rotate(bp[2]);kc.drawImage(bim,-br,-br,2*br,2*br)}kc.restore()});
   /* the blocker (servo and printed arm) is at the side wall, in front of the game elements */
   var sv=$i('bsv'),sd=$i('bsd');if(sv&&sv.complete)kc.drawImage(sv,BM.sx*sc,BM.sy*sc,BM.sw*sc,BM.sh*sc);
   if(sd&&sd.complete)blend(sd,null,fi,BM.sx*sc,BM.sy*sc,BM.sw*sc,BM.sh*sc,BM.sw,BM.sh,aS,kc);
   kc.globalAlpha=aS;kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('SIDE VIEW',14,24);
   function tag(txt,x,y){kc.fillStyle='#c9c5ff';}
   tag('INTAKE ROLLERS (clockwise)',SI.C[2][0]-120,SI.C[2][1]-170);tag('TRANSFER ROLLERS',SI.C[7][0]-20,SI.C[7][1]-150);kc.fillStyle='#4ff0dc';
   kc.restore()}
  /* ---- angled view: the blocker swings side to side across the path, and the game elements are launched ---- */
  if(aI>.002){c.save();c.globalAlpha=aI;var zq=.96+.04*sm(aI);c.translate(w/2,h/2);c.scale(zq,zq);c.translate(-w/2,-h/2);
   var g1=$i('isg'),o1=$i('isov'),sv2=$i('bisv'),sh=$i('bis');if(g1&&g1.complete)c.drawImage(g1,0,0,w,h);if(o1&&o1.complete)c.drawImage(o1,0,0,w,h);
   var s2=w/1600,x0=BM.ix*s2,y0=BM.iy*s2,bw=BM.iw*s2,bh=BM.ih*s2;
   var bim2=$i('ball_p0');balls.forEach(function(bq){if(bq[1]<=0||!bim2||!bim2.complete)return;var bp=ipos(bq[0]),pp=PD(bp[0],bp[1],0),r=P.rb*ZB.fp/pp[2]*(w/ZB.W);c.save();c.globalAlpha=aI*bq[1];c.shadowColor='rgba(255,210,70,.5)';c.shadowBlur=r*.7;c.translate(pp[0]*w,pp[1]*h);c.rotate(bp[2]);c.drawImage(bim2,-r,-r,2*r,2*r);c.restore()});
   if(sv2&&sv2.complete)c.drawImage(sv2,x0,y0,bw,bh);
   if(sh&&sh.complete)blend(sh,null,fi,x0,y0,bw,bh,BM.iw,BM.ih,aI,c);
   c.globalAlpha=aI;c.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';c.textAlign='left';c.fillStyle='rgba(255,255,255,.55)';c.fillText('ANGLED VIEW',14,24);c.fillStyle='#4ff0dc';
   c.restore()}
  if(t<3.2)setCap('Step 1','First game element','The rollers carry it up the ramp toward the transfer.');
  else if(t<6.7)setCap('Step 2','Blocker closes','As the first element arrives, the servo swings the blocker side to side across the path and stops it.');
  else if(t<IT.f2)setCap('Step 3','Three more in','They roll up the ramp and stack up under the closed blocker.');
  else setCap('Step 4','Release','The servo swings the blocker back, and the rollers launch all four up and out.');
  bar.style.width=(t/DEMOS.intake.dur*100)+'%'}
  /* ---------- Turret: the turret and shooter turning together, with the energy chain folding around the ring ---------- */
 var TUTH=[],TUIM=[];for(var q=-180;q<=180;q+=5)TUTH.push(q);
 function turretSpin(t){
  if(!TUIM.length&&window.__TU)window.__TU.forEach(function(u,i){var im=new Image();im.src=u;TUIM[i]=im});
  view('side');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);kc.clearRect(0,0,w,h);
  var ph=(t/DEMOS.turret.dur)%1,u=ph<.5?ph*2:2-ph*2,e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,k=Math.round(e*(TUTH.length-1)),im=TUIM[k];
  if(im&&im.complete&&im.naturalWidth){var iw=im.naturalWidth,ih=im.naturalHeight,s2=Math.min(w/iw,h/ih);kc.drawImage(im,(w-iw*s2)/2,(h-ih*s2)/2,iw*s2,ih*s2)}
  kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('TURRET ANGLE',14,24);
  kc.font='700 '+Math.max(18,w*.034)+'px ui-monospace,monospace';kc.fillStyle='#ffc857';kc.fillText(TUTH[k]+'\u00b0',14,24+Math.max(22,w*.04));
  setCap('Demo','Turret','The turret and shooter turn a full 360 degrees together, and the energy chain folds around the ring to follow.');
  bar.style.width=(t/DEMOS.turret.dur*100)+'%'}
  /* ---------- Shooter: side view on the field, the robot on the right lobs four game elements into the right bin ---------- */
 var SH={k:0.66545,ox:159.0,oy:884.0,rw:519,rh:900,S:{"c": [274.0, 597.5], "S": 78},R:{"c": [169.5, 548.5], "S": 52},mz:[0.08108034688782753, 0.2716373976202992],ex:[0.4226182617406992, 0.90630778703665],xr:2.968,fl:1250,pxm:732,V:5.345,G:9.81,dT:1.40,bin:{P3:[952,432],d:[.868,-.497],n:[-.497,-.868]},hv:null};
 var SHT={x0:200,x1:2240};SHT.w=SHT.x1-SHT.x0;SHT.y0=1285-SHT.w*.75;
 function shWorld(X,Y){return[X*SH.pxm,SH.fl-Y*SH.pxm]}
 function shootFade(){if(SH.hv)return SH.hv;var im=$i('hv');if(!im||!im.complete||!im.naturalWidth)return null;var cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;var x=cv.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='destination-in';var g=x.createLinearGradient(cv.width-120,0,cv.width,0);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,cv.width,cv.height);SH.hv=cv;return cv}
 /* a small physics pass: each ball is shot, drops into the open top, hits the far wall of the bin and settles on the floor next to the others */
 var SHB={A:[810,187],B:[987,85],C:[1130,330],D:[952,432],G1:[1052.8,197.7],G2:[1101.4,281]},SHSIM=null,SHDT=1/240,SHREC=2,SHRB=26;
 function shSegHit(c,v,p0,p1,e){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L2=dx*dx+dy*dy,t=Math.max(0,Math.min(1,((c[0]-p0[0])*dx+(c[1]-p0[1])*dy)/L2)),px=p0[0]+dx*t,py=p0[1]+dy*t,ex=c[0]-px,ey=c[1]-py,d=Math.hypot(ex,ey);
  if(d<SHRB&&d>1e-6){var nx=ex/d,ny=ey/d;c[0]=px+nx*SHRB;c[1]=py+ny*SHRB;var vn=v[0]*nx+v[1]*ny;if(vn<0){v[0]-=(1+e)*vn*nx;v[1]-=(1+e)*vn*ny;var tx=-ny,ty=nx,vt=v[0]*tx+v[1]*ty;v[0]-=vt*tx*.12;v[1]-=vt*ty*.12;return true}}return false}
 function shInside(c){var P=[SHB.A,SHB.B,SHB.C,SHB.D],ins=false;for(var i=0,j=3;i<4;j=i++){if(((P[i][1]>c[1])!==(P[j][1]>c[1]))&&(c[0]<(P[j][0]-P[i][0])*(c[1]-P[i][1])/(P[j][1]-P[i][1])+P[i][0]))ins=!ins}return ins}
 function shSimulate(){
  var mz=SH.mz,e0=SH.ex,X0=SH.xr-mz[0],Y0=mz[1],ang=Math.atan2(e0[1],-e0[0]),vx=SH.V*Math.cos(ang)*SH.pxm,vy=-SH.V*Math.sin(ang)*SH.pxm,g=SH.G*SH.pxm,start=shWorld(X0,Y0);
  var statics=[[950,360]],out=[];
  for(var k=0;k<4;k++){var c=[start[0],start[1]],v=[vx,vy],rec=[],tin=-1,calm=0,tt=0,ang2=0;
   for(var step=0;step<240*7;step++){
    v[1]+=g*SHDT;c[0]+=v[0]*SHDT;c[1]+=v[1]*SHDT;tt+=SHDT;
    shSegHit(c,v,SHB.A,SHB.D,.30);shSegHit(c,v,SHB.D,SHB.C,.18);shSegHit(c,v,SHB.C,SHB.G2,.30);shSegHit(c,v,SHB.G1,SHB.B,.30);
    for(var q=0;q<statics.length;q++){var o=statics[q],dx=c[0]-o[0],dy=c[1]-o[1],d=Math.hypot(dx,dy);if(d<2*SHRB&&d>1e-6){var nx=dx/d,ny=dy/d;c[0]=o[0]+nx*2*SHRB;c[1]=o[1]+ny*2*SHRB;var vn=v[0]*nx+v[1]*ny;if(vn<0){v[0]-=1.3*vn*nx;v[1]-=1.3*vn*ny;v[0]*=.9;v[1]*=.9}}}
    ang2+=v[0]*SHDT/SHRB;
    if(tin<0&&shInside(c))tin=rec.length;
    if(step%SHREC===0)rec.push([c[0],c[1],ang2]);
    if(tin>=0){var sp=Math.hypot(v[0],v[1]);if(sp<14){calm+=SHDT;if(calm>.35)break}else calm=0}}
   statics.push([c[0],c[1]]);out.push({rec:rec,tin:Math.max(0,tin)})}
  return out}
 function shootPos(k,t){var tl=1.2+1.0*k,mz=SH.mz,e=SH.ex,X0=SH.xr-mz[0],Y0=mz[1];
  if(t<tl-.4)return null;
  if(t<tl){var u=(t-(tl-.4))/.4,f=u*u,fx=X0+e[0]*.075*(1-f),fy=Y0-e[1]*.075*(1-f);return{p:shWorld(fx,fy),st:0,ang:0}}
  if(!SHSIM)SHSIM=shSimulate();var S=SHSIM[k],idx=Math.floor((t-tl)*.55/(SHDT*SHREC)),last=S.rec.length-1,r=S.rec[Math.min(idx,last)];
  return{p:[r[0],r[1]],st:idx>=S.tin?2:1,ang:r[2]}}
 var shSpin=0,shLast=0;
 /* ---- part 2: the Studica starter bot, against the field wall, shoots toward the hive and Bubblebee's lift is in the way ---- */
 var KB={X:3.76,wall:3.95,V:6.2,ang:35,mz:[3.66,.40],t0:10.6,gap:1.1,lift:[3.103,.14,.80],sim:null};
 function kbSimulate(){
  var P=SH.pxm,fl=SH.fl,g=SH.G*P,ang=KB.ang*Math.PI/180,vx=-KB.V*Math.cos(ang)*P,vy=-KB.V*Math.sin(ang)*P,start=shWorld(KB.mz[0],KB.mz[1]);
  var segs=[[[KB.lift[0]*P,fl-KB.lift[2]*P],[KB.lift[0]*P,fl-KB.lift[1]*P],.10],[[1000,fl],[3500,fl],.30],[[KB.wall*P,fl-.32*P],[KB.wall*P,fl],.35],[[(KB.X-.19)*P,fl-.17*P],[(KB.X-.19)*P,fl],.15],[[(KB.X-.19)*P,fl-.17*P],[(KB.X+.19)*P,fl-.17*P],.2]],statics=[],out=[];
  for(var k=0;k<3;k++){var c=[start[0],start[1]],v=[vx,vy],rec=[],calm=0,hit=-1,a2=0;
   for(var step=0;step<240*6;step++){v[1]+=g*SHDT;c[0]+=v[0]*SHDT;c[1]+=v[1]*SHDT;
    for(var q=0;q<segs.length;q++){if(shSegHit(c,v,segs[q][0],segs[q][1],segs[q][2])&&q===0&&hit<0)hit=rec.length}
    for(var q2=0;q2<statics.length;q2++){var o=statics[q2],dx=c[0]-o[0],dy=c[1]-o[1],d=Math.hypot(dx,dy);if(d<2*SHRB&&d>1e-6){var nx=dx/d,ny=dy/d;c[0]=o[0]+nx*2*SHRB;c[1]=o[1]+ny*2*SHRB;var vn=v[0]*nx+v[1]*ny;if(vn<0){v[0]-=1.3*vn*nx;v[1]-=1.3*vn*ny;v[0]*=.9;v[1]*=.9}}}
    a2+=v[0]*SHDT/SHRB;if(step%SHREC===0)rec.push([c[0],c[1],a2]);
    if(hit>=0){var sp=Math.hypot(v[0],v[1]);if(sp<14&&c[1]>fl-SHRB-4){calm+=SHDT;if(calm>.3)break}else calm=0}}
   statics.push([c[0],c[1]]);out.push({rec:rec,hit:Math.max(0,hit)})}
  return out}
 function kbPos(k,t){var tl=KB.t0+KB.gap*k;if(t<tl-.3)return null;
  if(t<tl){var u=(t-(tl-.3))/.3,f=u*u,an=KB.ang*Math.PI/180,fx=KB.mz[0]+Math.cos(an)*.07*(1-f),fy=KB.mz[1]-Math.sin(an)*.07*(1-f);return{p:shWorld(fx,fy),ang:0,hit:false}}
  if(!KB.sim)KB.sim=kbSimulate();var S=KB.sim[k],idx=Math.floor((t-tl)*.55/(SHDT*SHREC)),last=S.rec.length-1,r=S.rec[Math.min(idx,last)];return{p:[r[0],r[1]],ang:r[2],hit:idx>=S.hit}}
 /* the real Studica starter bot (from its CAD, side view). Its launcher fires out of the back, up the hood, at about 66 degrees. */
 var KBX=3.553,KBS=0;
 function drawKit(sx,sy,k,t,spin){
  var P=SH.pxm,ctx=kc,s3=P/1100.0,fl=SH.fl,X0=KBX*P,body=$i('kbb'),fw=$i('kbf');
  function X(px){return sx(px)}function Y(py){return sy(py)}
  /* the field wall */
  ctx.fillStyle='#4a4d57';ctx.fillRect(sx(KB.wall*P),sy(fl-.32*P),.06*P*k,.32*P*k);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.strokeRect(sx(KB.wall*P),sy(fl-.32*P),.06*P*k,.32*P*k);
  ctx.font='600 '+Math.max(9,.045*P*k)+'px ui-monospace,monospace';ctx.fillStyle='rgba(255,255,255,.5)';ctx.textAlign='left';
  ctx.save();ctx.translate(sx(KB.wall*P-.004*P),0);ctx.scale(-1,1);if(body&&body.complete)ctx.drawImage(body,0,sy(fl-461*s3),462*s3*k,462*s3*k);
  if(fw&&fw.complete){var cx=166*s3*k,cy=sy(fl-(461-248)*s3),sz=126*s3*k;ctx.save();ctx.translate(cx,cy);ctx.rotate(-spin);ctx.drawImage(fw,-sz/2,-sz/2,sz,sz);ctx.restore()}
  ctx.restore();
  ctx.fillStyle='#c9c5ff';ctx.font='700 '+Math.max(10,.05*P*k)+'px ui-monospace,monospace';ctx.textAlign='center';}
 function shooterSide(t){
  view('side');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);kc.clearRect(0,0,w,h);
  /* the camera slides right after Bubblebee's shots to show the second robot */
  SHT.x0=200;SHT.w=2040;SHT.y0=1285-SHT.w*.75;
  var k=w/SHT.w,dt=Math.max(0,Math.min(.05,t-shLast));if(t<shLast)dt=0;shLast=t;
  function sx(x){return(x-SHT.x0)*k}function sy(y){return(y-SHT.y0)*k}
  kc.fillStyle='#323232';kc.fillRect(0,0,w,h);
  var fy=sy(SH.fl);kc.fillStyle='#2b2b2b';kc.fillRect(0,fy,w,h-fy);kc.strokeStyle='rgba(255,255,255,.35)';kc.lineWidth=1.2;kc.beginPath();kc.moveTo(0,fy);kc.lineTo(w,fy);kc.stroke();
  var hv=shootFade();if(hv)kc.drawImage(hv,sx(0),sy(0),hv.width*k,hv.height*k);
  var rr=$i('shr'),RX=SH.xr*SH.pxm,s2=SH.k,rtly=SH.fl-SH.oy*s2;
  var spin=sm(t/.9)*(1-sm((t-7.6)/.7));shSpin+=spin*dt*22;
  kc.save();kc.translate(sx(RX),sy(rtly));kc.scale(-1,1);
  if(rr&&rr.complete)kc.drawImage(rr,-SH.ox*s2*k,0,SH.rw*s2*k,SH.rh*s2*k);
  [['shs',SH.S,1],['shl',SH.R,-1]].forEach(function(q){var im=$i(q[0]),o=q[1];if(!im||!im.complete)return;var cx=(o.c[0]-SH.ox)*s2*k,cy=o.c[1]*s2*k,sz=o.S*s2*k;kc.save();kc.translate(cx,cy);kc.rotate(q[2]*shSpin);kc.drawImage(im,-sz/2,-sz/2,sz,sz);kc.restore()});
  kc.restore();
  var bim=$i('ball_p0'),br=26*k,inHive=0;
  for(var b=0;b<4;b++){var bp=shootPos(b,t);if(!bp)continue;if(bp.st>=2)inHive++;
   if(bim&&bim.complete){kc.save();kc.shadowColor='rgba(255,210,70,.45)';kc.shadowBlur=br*.9;kc.translate(sx(bp.p[0]),sy(bp.p[1]));kc.rotate((bp.ang||0)+b);kc.drawImage(bim,-br,-br,2*br,2*br);kc.restore()}}
  kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('SIDE VIEW',14,24);
  kc.textAlign='right';kc.fillStyle='#ffc857';kc.font='700 '+Math.max(14,w*.026)+'px ui-monospace,monospace';
  kc.fillText('IN THE HIVE  '+inHive+' / 4',w-16,30);
  if(t<1.1)setCap('Step 1','Spin up','The two shooter wheels get up to speed.');
  else if(t<6.0)setCap('Step 2','Shoot','Each game element is fed between the wheels and lobbed into the slot under the top frame, hits the back wall and stays.');
  else setCap('Step 3','All four in','Four shots, four in the hive.');
  bar.style.width=(t/DEMOS.shooter.dur*100)+'%'}
 /* ---------- Lift: the starter bot shoots at the hive from the wall; our lift goes up and the clear plate blocks the shots ---------- */
 var LB={ang:50,V:6.18,Vs:[6.18,6.18,6.18,6.18],hs:307,mz:[3.894,.251],t0:[1.6,5.4,6.6,7.8],slow:.25,panel:{up:[.45,.69],down:[.25,.49],x:3.552},x0:450,sim:null,raiseA:3.4,raiseB:5.0,lowA:9.6,lowB:11.2};
 function lbD(t){if(t<LB.raiseA)return 0;if(t<LB.raiseB)return ease((t-LB.raiseA)/(LB.raiseB-LB.raiseA));if(t<LB.lowA)return 1;if(t<LB.lowB)return 1-ease((t-LB.lowA)/(LB.lowB-LB.lowA));return 0}
 function lbSimulate(){
  var P=SH.pxm,fl=SH.fl,g=SH.G*P,an=LB.ang*Math.PI/180,vx=-LB.V*Math.cos(an)*P,vy=-LB.V*Math.sin(an)*P,st=shWorld(LB.mz[0],LB.mz[1]),statics=[],out=[],kx=KBX*P;
  for(var k=0;k<4;k++){var pr=k===0?LB.panel.down:LB.panel.up;var Vk=LB.Vs[k];vx=-Vk*Math.cos(an)*P;vy=-Vk*Math.sin(an)*P;
   var hs=LB.hs,sf=function(q){return[q[0]+hs,q[1]]},hv=k===0?[[sf(SHB.A),sf(SHB.D),.30],[sf(SHB.D),sf(SHB.C),.18],[sf(SHB.C),sf(SHB.G2),.30],[sf(SHB.G1),sf(SHB.B),.30]]:[];if(k===0)statics.push([950+hs,360]);var segs=hv.concat([[[LB.panel.x*P,fl-pr[1]*P],[LB.panel.x*P,fl-pr[0]*P],.10],[[0,fl],[3500,fl],.30],[[KB.wall*P,fl-.32*P],[KB.wall*P,fl],.35],[[(LB.panel.x-.40)*P,fl-.34*P],[(LB.panel.x-.10)*P,fl-.34*P],.10],[[3.557*P,fl-.21*P],[3.85*P,fl-.21*P],.2],[[3.557*P,fl-.36*P],[3.557*P,fl],.15]]);
   var c=[st[0],st[1]],v=[vx,vy],rec=[],calm=0,hit=-1,a2=0,tin=-1;
   for(var step=0;step<240*6;step++){v[1]+=g*SHDT;c[0]+=v[0]*SHDT;c[1]+=v[1]*SHDT;
    for(var q=0;q<segs.length;q++){if(shSegHit(c,v,segs[q][0],segs[q][1],segs[q][2])&&q===0&&hit<0)hit=rec.length}
    for(var q2=0;q2<statics.length;q2++){var o=statics[q2],dx=c[0]-o[0],dy=c[1]-o[1],d=Math.hypot(dx,dy);if(d<2*SHRB&&d>1e-6){var nx=dx/d,ny=dy/d;c[0]=o[0]+nx*2*SHRB;c[1]=o[1]+ny*2*SHRB;var vn=v[0]*nx+v[1]*ny;if(vn<0){v[0]-=1.3*vn*nx;v[1]-=1.3*vn*ny;v[0]*=.9;v[1]*=.9}}}
    a2+=v[0]*SHDT/SHRB;if(step%SHREC===0)rec.push([c[0],c[1],a2]);
    if(k===0){if(tin<0&&shInside([c[0]-LB.hs,c[1]]))tin=rec.length;if(tin>=0){var sp0=Math.hypot(v[0],v[1]);if(sp0<14){calm+=SHDT;if(calm>.35)break}else calm=0}}else if(hit>=0){var sp=Math.hypot(v[0],v[1]);if(sp<14&&c[1]>fl-SHRB-4){calm+=SHDT;if(calm>.3)break}else calm=0}}
   if(k>0)statics.push([c[0],c[1]]);out.push({rec:rec,hit:hit<0?1e9:hit,tin:tin<0?1e9:tin})}
  return out}
 function lbPos(k,t){var tl=LB.t0[k];if(t<tl-.3)return null;
  if(t<tl){var u=(t-(tl-.3))/.3,f=u*u,an=LB.ang*Math.PI/180,fx=LB.mz[0]+Math.cos(an)*.07*(1-f),fy=LB.mz[1]-Math.sin(an)*.07*(1-f);return{p:shWorld(fx,fy),ang:0,hit:false}}
  if(!LB.sim)LB.sim=lbSimulate();var S=LB.sim[k],idx=Math.floor((t-tl)*LB.slow/(SHDT*SHREC)),last=S.rec.length-1;var r=S.rec[Math.min(idx,last)];return{p:[r[0],r[1]],ang:r[2],hit:idx>=S.hit,ins:k===0&&idx>=S.tin}}
 var lbSpin=0,lbLast=0;
 function liftBlock(t){
  view('side');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);kc.clearRect(0,0,w,h);
  SHT.x0=LB.x0;SHT.w=2600;SHT.y0=1285-SHT.w*.75;var k=w/SHT.w,dt=Math.max(0,Math.min(.05,t-lbLast));if(t<lbLast)dt=0;lbLast=t;
  function sx(x){return(x-SHT.x0)*k}function sy(y){return(y-SHT.y0)*k}
  kc.fillStyle='#323232';kc.fillRect(0,0,w,h);
  var fy=sy(SH.fl);kc.fillStyle='#2b2b2b';kc.fillRect(0,fy,w,h-fy);kc.strokeStyle='rgba(255,255,255,.35)';kc.lineWidth=1.2;kc.beginPath();kc.moveTo(0,fy);kc.lineTo(w,fy);kc.stroke();
  var hvp=shootFade();if(hvp)kc.drawImage(hvp,sx(LB.hs),sy(0),hvp.width*k,hvp.height*k);
  var d=lbD(t),RX=3.417*SH.pxm,s2=SH.k,rtly=SH.fl-SH.oy*s2,off=((1-d)*.18-d*.02)*1100;     /* the lift pictures were made with the lift up; slide them down by what is not raised */
  var rb=$i('lsb'),rm=$i('lsm'),rp=$i('lsp'),sa=$i('shs'),sl=$i('shl');
  kc.save();kc.translate(sx(RX),sy(rtly));kc.scale(-1,1);
  if(rb&&rb.complete)kc.drawImage(rb,-SH.ox*s2*k,0,SH.rw*s2*k,SH.rh*s2*k);
  [[sa,SH.S],[sl,SH.R]].forEach(function(q){if(!q[0]||!q[0].complete)return;var o=q[1],cx=(o.c[0]-SH.ox)*s2*k,cy=o.c[1]*s2*k,sz=o.S*s2*k;kc.drawImage(q[0],cx-sz/2,cy-sz/2,sz,sz)});
  if(rp&&rp.complete)kc.drawImage(rp,-SH.ox*s2*k,off*s2*k,SH.rw*s2*k,SH.rh*s2*k);
  if(rm&&rm.complete)kc.drawImage(rm,-SH.ox*s2*k,off*s2*k,SH.rw*s2*k,SH.rh*s2*k);
  kc.restore();
  var kspin=sm((t-.5)/.8)*(1-sm((t-9.0)/.8));lbSpin+=kspin*dt*20;
  drawKit(sx,sy,k,t,lbSpin);
  var bim=$i('ball_p0'),br=26*k,blocked=0,scored=0;
  for(var b=0;b<4;b++){var bp=lbPos(b,t);if(!bp)continue;if(b>0&&bp.hit)blocked++;if(b===0&&bp.ins)scored=1;
   if(bim&&bim.complete){kc.save();kc.shadowColor='rgba(255,210,70,.45)';kc.shadowBlur=br*.9;kc.translate(sx(bp.p[0]),sy(bp.p[1]));kc.rotate((bp.ang||0)+b);kc.drawImage(bim,-br,-br,2*br,2*br);kc.restore()}}
  kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('SIDE VIEW',14,24);
  kc.fillStyle='#c9c5ff';
  kc.font='700 '+Math.max(14,w*.026)+'px ui-monospace,monospace';kc.fillStyle='#34d3c4';kc.fillText('LIFT  '+Math.round(d*20)+' cm',14,24+Math.max(22,w*.04));
  kc.textAlign='right';kc.fillStyle='#ffc857';kc.fillText('IN THE HIVE  '+scored,w-16,30);kc.fillStyle='#ff8a7a';kc.fillText('BLOCKED  '+blocked+' / 3',w-16,30+Math.max(22,w*.04));
  if(t<3.4)setCap('Step 1','Lift down','The Studica starter bot, against the wall, faces the hive. Its ball shoots up out of the hood and arcs forward over the robot toward the hive.');
  else if(t<5.2)setCap('Step 2','Lift up','We raise the lift, and the clear plate comes up with it.');
  else if(t<9.6)setCap('Step 3','Blocked','Each ball hits the plate and drops before it can get to the hive.');
  else setCap('Step 4','Lift back down','The lift lowers again.');
  bar.style.width=(t/DEMOS.lift.dur*100)+'%'}
  /* ---------- Hood: the cyan rails and the shooter stay put. The aluminium plate swings about the flywheel's axle: the gear on it climbs the curved rack, and the roller moves round the flywheel ---------- */
 var HZ={cr:[174, 93, 595, 455],sp:{"st": {"S": 160, "c": [402.0, 363.5], "piv": [0.0, 0.5]}, "ro": {"S": 94, "c": [155.5, 247.0], "piv": [0.5, 0.0]}, "g7": {"S": 58, "c": [131.0, 329.5], "piv": [0.0, -0.5]}, "g8": {"S": 60, "c": [155.5, 247.0], "piv": [-0.5, 0.0]}},swing:25,rr:.0988,rg:.0062};
 function hoodPos(t){if(t<.6)return 0;if(t<4.6)return ease((t-.6)/4.0);if(t<5.4)return 1;if(t<9.4)return 1-ease((t-5.4)/4.0);return 0}
 var hzS=0,hzL=0;
 function hoodDemo(t){
  view('side');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);kc.clearRect(0,0,w,h);
  var dt=Math.max(0,Math.min(.05,t-hzL));if(t<hzL)dt=0;hzL=t;hzS+=7*dt;
  var q=hoodPos(t),cr=HZ.cr,s0=Math.min(w*.92/cr[2],h*.84/cr[3]),ox=(w-cr[2]*s0)/2,oy=(h-cr[3]*s0)/2+h*.02,al=q*HZ.swing*Math.PI/180,ca=Math.cos(al),sa=Math.sin(al),C=HZ.sp.st.c;
  var bs=$i('h3b'),mv=$i('h3m');
  if(bs&&bs.complete)kc.drawImage(bs,ox,oy,cr[2]*s0,cr[3]*s0);
  /* the plate, the servo, the belt and the bolts on it swing together about the flywheel's axle */
  if(mv&&mv.complete){kc.save();kc.translate(ox+C[0]*s0,oy+C[1]*s0);kc.rotate(al);kc.drawImage(mv,-C[0]*s0,-C[1]*s0,cr[2]*s0,cr[3]*s0);kc.restore()}
  function pos(m){var vx=m.c[0]-C[0],vy=m.c[1]-C[1];return[ox+(C[0]+vx*ca-vy*sa)*s0,oy+(C[1]+vx*sa+vy*ca)*s0]}
  function draw(id,m,x,y,rot){var im=$i(id);if(!im||!im.complete)return;var sz=m.S*s0;kc.save();kc.translate(x,y);kc.rotate(rot);kc.drawImage(im,-(m.S/2+m.piv[0])*s0,-(m.S/2+m.piv[1])*s0,sz,sz);kc.restore()}
  /* the gear is carried round the arc by the plate and rolls along the fixed rack: it turns (1 + rack radius / gear radius) times the swing. The roller and its pulley are carried round and spin; the flywheel only spins. */
  var g=pos(HZ.sp.g7),p8=pos(HZ.sp.g8),pr=pos(HZ.sp.ro),p1=[ox+C[0]*s0,oy+C[1]*s0];
  draw('h3a',HZ.sp.g7,g[0],g[1],al*(1+HZ.rr/HZ.rg));draw('h3c',HZ.sp.g8,p8[0],p8[1],al-hzS);draw('h3r',HZ.sp.ro,pr[0],pr[1],al-hzS);draw('h3s',HZ.sp.st,p1[0],p1[1],hzS);
  function tag(txt,x,y,col,algn){kc.fillStyle=col;kc.font='600 '+Math.max(10,w*.014)+'px ui-monospace,monospace';kc.textAlign=algn||'center';}
  tag('ALUMINIUM PLATE',pr[0]+60*s0,pr[1]-70*s0,'#9db4ff','left');tag('GEAR ON THE CURVED RACK',g[0]-15*s0,g[1]+78*s0,'#ffc857');tag('FLYWHEEL = PIVOT',p1[0],p1[1]+112*s0,'#c9c5ff');
  kc.font='600 '+Math.max(10,w*.0125)+'px ui-monospace,monospace';kc.textAlign='left';kc.fillStyle='rgba(255,255,255,.55)';kc.fillText('SIDE VIEW',14,24);
  kc.font='700 '+Math.max(18,w*.034)+'px ui-monospace,monospace';kc.fillStyle='#9db4ff';kc.fillText('HOOD  '+Math.round(q*HZ.swing)+'\u00b0',14,24+Math.max(22,w*.04));
  if(t<4.6)setCap('Step 1','Hood up','A servo turns the gear. The gear climbs the curved rack, and the aluminium plate swings up about the flywheel axle, carrying the roller round the flywheel.');
  else if(t<5.4)setCap('Step 2','Top','At the top of the rack the plate is as tilted as it goes.');
  else setCap('Step 3','Hood down','The gear runs back down the rack and the plate swings back. The rails and the flywheel never move.');
  bar.style.width=(t/DEMOS.hood.dur*100)+'%'}
 /* ---------- the other parts: full robot view ---------- */
 function stepFx(i,p,e,col,spin){
  if(i===1){var pos=e<.5?lerp(W0,W1,ease(e*2)):lerp(W1,W2,ease((e-.5)*2));ball(pos);ring(W1,.03,.016,col,spin,.8);ring(W2,.03,.016,col,-spin,.8)}
  if(i===2){var pos2=e<.5?lerp(W2,W3,ease(e*2)):lerp(W3,W4,ease((e-.5)*2));ball(pos2);arrow(lerp(W2,W3,.1),lerp(W3,W4,.8),col,.55)}
  if(i===3){ball(lerp(W4,W5,ease(Math.min(1,p*2.2))));var a0=-2.2,a1=Math.atan2(W7[1]-W5[1],W7[0]-W5[0]),aa=a0+(a1-a0)*e;ring(W5,.075,.043,col,spin,.9);var tip=[W5[0]+Math.cos(aa)*.17,W5[1]+Math.sin(aa)*.17*.62];arrow(W5,tip,col,.95)}
  if(i===4){var fp=p<.32?ease(p/.32):1;ball(p<.32?lerp(W5,W6,fp):W6,p<.32?1:0);ring(W6,.034,.019,col,spin*3,.95);
   if(p>=.32&&p<.86){var x=ease((p-.32)/.54);ball(bez(W6,WC,W7,x))}
   var fl=p>.86?1-(p-.86)/.14:0;target(Math.max(0,fl));if(p>=.86){c.save();c.fillStyle='#8cff9e';c.globalAlpha=Math.min(1,(1-p)*8);c.font='700 '+Math.max(12,w*.026)+'px ui-monospace,monospace';c.textAlign='center';c.fillText('+1',W7[0]*w,W7[1]*h-.04*w-(p-.86)*h*.5);c.restore()}}
  if(i===5){var y=ease(p<.5?p*2:1);var mp=lerp(L0,L1,y);c.save();c.strokeStyle=col;c.globalAlpha=.55;c.lineWidth=3;c.setLineDash([6,8]);c.beginPath();c.moveTo(L0[0]*w,L0[1]*h);c.lineTo(mp[0]*w,mp[1]*h);c.stroke();c.restore();
   c.save();c.fillStyle=col;c.shadowColor=col;c.shadowBlur=16;c.beginPath();c.arc(mp[0]*w,mp[1]*h,6,0,6.2832);c.fill();c.restore();arrow(lerp(L0,L1,.25),lerp(L0,L1,.55),col,.35+.25*Math.sin(spin*5))}}
 function fullDemo(d,t){
  view('full');bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);floor(MC,1);
  Object.keys(OV).forEach(function(k){var o=k===d.k;if(ovState[k]!==o){ovState[k]=o;OV[k].classList.toggle('on',o)}});
  var p=Math.min(1,t/d.dur),e=ease(p);if(d.i!==4)target(0);
  stepFx(d.i,p,e,d.col,t);
  setCap('Demo',d.t,d.d);bar.style.width=(t/d.dur*100)+'%'}
 function frame(){
  if(manual){manualFrame();return}
  var d=DEMOS[cur];
  if(cur==='drive')driveDemo(td);else if(cur==='brake')brakeDemo(td);else if(cur==='intake')intakeSide(td);else if(cur==='ramp')rampSide(td);else if(cur==='turret')turretSpin(td);else if(cur==='shooter')shooterSide(td);else if(cur==='lift')liftBlock(td);else if(cur==='hood')hoodDemo(td);else if(cur==='keys')keysDemo(dtg);else fullDemo(d,td)}
 /* ---------- manual control: every subsystem has its own slider ---------- */
 function set(id,v){V[id]=v}
 function traj(){var th=V.shooter*Math.PI/180,v=V.fly/100*6.5,g=9.81,ph=V.turret*Math.PI/180,pts=[],hit=null,y0=MZ[1],s2=0,ds=.01,prev=null;
  var ox=TUR[0]+(MZ[0]-TUR[0])*Math.cos(ph),oz=TUR[2]+(MZ[0]-TUR[0])*Math.sin(ph);
  for(var n=0;n<420;n++){var y=y0+s2*Math.tan(th)-g*s2*s2/(2*v*v*Math.cos(th)*Math.cos(th));if(!isFinite(y))break;
   var pt=[ox+Math.cos(ph)*s2,y,oz+Math.sin(ph)*s2];pts.push(pt);
   if(prev&&prev[1]>=.46&&y<.46&&!hit)hit={s:s2,pt:pt};
   if(y<0)break;prev=[0,y];s2+=ds}
  return{pts:pts,hit:hit,ph:ph}}
 function manualFrame(){
  var dt=dtg,tz=focus==='drive'?1:0;zb+=(tz-zb)*Math.min(1,dt*7);if(Math.abs(tz-zb)<.002)zb=tz;
  var q=1-zb,fs=Math.hypot((MAPS.mb[0]-MAPS.ma[0])*w,(MAPS.mb[1]-MAPS.ma[1])*h)/Math.hypot((MAPS.zb[0]-MAPS.za[0])*w,(MAPS.zb[1]-MAPS.za[1])*h),sc=Math.exp(Math.log(fs)*q);
  var tx=(MAPS.ma[0]*w-fs*MAPS.za[0]*w)*q,ty=(MAPS.ma[1]*h-fs*MAPS.za[1]*h)*q;
  drive.style.transform=q>.001?('translate('+tx+'px,'+ty+'px) scale('+sc+')'):'none';drive.style.opacity=zb;robot.style.opacity=1-zb;bkv.style.opacity=0;
  bc.clearRect(0,0,w,h);c.clearRect(0,0,w,h);if(zb>.01)floor(ZC,zb);if(zb<.99)floor(MC,1-zb);
  var d=V.drive/100*.76-.38;
  if(zb>.01){var o0=PJ(ZC,REF[0],REF[1],REF[2]),o1=PJ(ZC,REF[0]+d,REF[1],REF[2]),ox=o1[0]-o0[0],oy=o1[1]-o0[1];body.style.transform='translate('+(ox*w)+'px,'+(oy*h)+'px)';var a=-((d+.38)/RAD)*57.29578;wheels([a,a,a,a],ox,oy)}
  var on={intake:V.intake>0||V.transfer>0,turret:V.turret!==0||focus==='turret',shooter:V.fly>0||focus==='shooter'||focus==='fly',lift:V.lift>0||focus==='lift',brake:V.brake>0||focus==='brake'};
  Object.keys(OV).forEach(function(k){var o=!!on[k];if(ovState[k]!==o){ovState[k]=o;OV[k].classList.toggle('on',o)}});
  if(zb>.5)return;
  var al=1-zb;c.globalAlpha=al;
  var sp2=V.intake/100;acc.i+=dt*sp2*3;ring(W1,.03,.016,'#ff8a9b',acc.i,.25+.75*sp2);ring(W2,.03,.016,'#ff8a9b',-acc.i,.25+.75*sp2);
  var tp=V.transfer/100;acc.t+=dt*tp;if(tp>0){arrow(lerp(W2,W3,.1),lerp(W3,W4,.8),'#ff8a9b',.2+.6*tp);var ph=(acc.t*1.4)%1;ball(ph<.5?lerp(W2,W3,ph*2):lerp(W3,W4,(ph-.5)*2),.4+.6*tp)}
  var fl=V.fly/100;acc.f+=dt*fl*3;ring(W6,.034,.019,'#c084fc',acc.f,.25+.75*fl);
  var tr=traj(),tip=P(TUR[0]+.2*Math.cos(tr.ph),.27,TUR[2]+.2*Math.sin(tr.ph));ring(W5,.075,.043,'#ffc857',acc.tu,.9);arrow(W5,tip,'#ffc857',.95);
  c.save();c.strokeStyle='#c084fc';c.lineWidth=2;c.setLineDash([5,6]);c.globalAlpha=al*(fl>0?.9:.25);c.beginPath();tr.pts.forEach(function(q2,j){var pp=P(q2[0],q2[1],q2[2]);if(j)c.lineTo(pp[0]*w,pp[1]*h);else c.moveTo(pp[0]*w,pp[1]*h)});c.stroke();c.restore();
  var flash=shot&&shot.flash>0?shot.flash:0;target(flash,al);
  var ly=V.lift/100,mp=lerp(L0,L1,ly);c.save();c.strokeStyle='#34d3c4';c.globalAlpha=al*.55;c.lineWidth=3;c.setLineDash([6,8]);c.beginPath();c.moveTo(L0[0]*w,L0[1]*h);c.lineTo(mp[0]*w,mp[1]*h);c.stroke();c.restore();
  c.save();c.fillStyle='#34d3c4';c.shadowColor='#34d3c4';c.shadowBlur=14;c.globalAlpha=al;c.beginPath();c.arc(mp[0]*w,mp[1]*h,5.5,0,6.2832);c.fill();c.restore();
  var bk=V.brake/100;BR.forEach(function(b){var r=Math.max(0,Math.min(255,Math.round(110+145*bk))),g=Math.round(226-150*bk);c.save();c.globalAlpha=al*(.25+.75*bk);c.strokeStyle='rgb('+r+','+g+',120)';c.lineWidth=2+3*bk;c.beginPath();c.ellipse(b[0]*w,b[1]*h,.028*w,.016*w,0,0,6.2832);c.stroke();c.restore()});
  if(bk>.9){c.save();c.fillStyle='#ff8a7a';c.font='700 '+Math.max(10,w*.015)+'px ui-monospace,monospace';c.textAlign='center';c.fillText('LOCKED',BR[0][0]*w,BR[0][1]*h-.03*w);c.restore()}
  if(shot){shot.t+=dt;var n=tr.pts.length,u=Math.min(1,shot.t/1.1);if(n>1&&u<1){var pp2=tr.pts[Math.min(n-1,Math.floor(u*(n-1)))],bp=P(pp2[0],pp2[1],pp2[2]);ball(bp)}
   if(u>=1&&!shot.done){shot.done=true;shot.ok=!!(tr.hit&&Math.abs(tr.hit.s-(.62-MZ[0]))<.07&&Math.abs(V.turret)<9);if(shot.ok)shot.flash=1;shot.msg=shot.ok?'+1':'miss'}
   if(shot.done){shot.flash=Math.max(0,shot.flash-dt*1.2);shot.mt=(shot.mt||0)+dt;c.save();c.fillStyle=shot.ok?'#8cff9e':'#ff8a7a';c.globalAlpha=Math.max(0,1-shot.mt/1.2);c.font='700 '+Math.max(12,w*.026)+'px ui-monospace,monospace';c.textAlign='center';c.fillText(shot.msg,W7[0]*w,W7[1]*h-.04*w-shot.mt*h*.2);c.restore();if(shot.mt>1.3)shot=null}}
  bar.style.width='0%'}
 function enterManual(id){if(!manual){manual=true;chips.forEach(function(b){b.classList.remove('on')});capKey='';setCap('Manual control','You are driving','Move the sliders. Each one controls its own part of the robot.');dT.textContent='Manual control';dP.textContent='Use the sliders below. The picture follows whichever one you move.'}focus=id}
 function pc(inp){inp.style.setProperty('--pc',((inp.value-inp.min)/(inp.max-inp.min)*100)+'%')}
 var FMT={drive:function(v){return(v/100*.76).toFixed(2)+' m'},brake:function(v){return v+' %'},intake:function(v){return v+' %'},transfer:function(v){return v+' %'},fly:function(v){return Math.round(v*60)+' rpm'},turret:function(v){return v+'\u00b0'},shooter:function(v){return v+'\u00b0'},lift:function(v){return v+' %'}};
 Object.keys(V).forEach(function(id){if(!CFG.main)return;var inp=document.getElementById('sc-'+id),out=document.getElementById('so-'+id);if(!inp)return;pc(inp);
  inp.addEventListener('input',function(){set(id,+inp.value);out.textContent=FMT[id](+inp.value);pc(inp);enterManual(id)});
  inp.addEventListener('focus',function(){if(manual)focus=id})});
 function pick(k){silt=0;manual=false;focus='';zb=0;shot=null;cur=k;td=0;capKey='';if(k==='keys'){resetKeys()}bkst.lastT=0;bkst.locked=false;bkst.thL=0;bkst.thR=0;Object.keys(ovState).forEach(function(x){ovState[x]=undefined});
  chips.forEach(function(b){b.classList.toggle('on',b.dataset.d===k)});dT.textContent=DEMOS[k].t;dP.textContent=DEMOS[k].d;if(!playing)setPlay(true)}
 chips.forEach(function(b){b.addEventListener('click',function(){pick(b.dataset.d)})});
 var dbtn=document.getElementById('sim-demo');if(dbtn&&CFG.main)dbtn.addEventListener('click',function(){pick(cur&&DEMOS[cur]?cur:'drive')});
 var sbtn=document.getElementById('sim-shoot');if(sbtn&&CFG.main)sbtn.addEventListener('click',function(){enterManual('shooter');shot={t:0,done:false,flash:0}});
 function cvHeal(n){/* Chrome can drop a canvas's graphics memory (low GPU memory, driver reset, waking from sleep). A dropped canvas shows white with a sad-face icon until it comes back; if it hasn't come back within 1.5 s, swap in a fresh canvas and rebuild the cached pictures */var L=[[back,'bc'],[fx,'c'],[wcv,'wc'],[bkv,'kc'],[topv,'tc']],x={bc:bc,c:c,wc:wc,kc:kc,tc:tc},hit=0;L.forEach(function(e){var cx=x[e[1]];if(cx&&cx.isContextLost&&cx.isContextLost()){if(!e[0]._lostAt)e[0]._lostAt=n;else if(n-e[0]._lostAt>1500){var nc=e[0].cloneNode(false);nc.width=e[0].width;nc.height=e[0].height;e[0].parentNode.replaceChild(nc,e[0]);var k=nc.getContext('2d');if(e[1]==='bc'){back=nc;bc=k}else if(e[1]==='c'){fx=nc;c=k}else if(e[1]==='wc'){wcv=nc;wc=k}else if(e[1]==='kc'){bkv=nc;kc=k}else{topv=nc;tc=k}hit=1}}else if(e[0]._lostAt){e[0]._lostAt=0;hit=1}});if(hit){ARN=null;window._grain=null;try{SH.hv=null}catch(z){}try{size()}catch(z){}}}
 var cvT=0;function tick(n){requestAnimationFrame(tick);if(GLOK===false&&GLRT&&Date.now()>GLRT){GLRT=0;GLOK=null}/* try the 3D again after a pause */if(n-cvT>500){cvT=n;try{cvHeal(n)}catch(z){}}if(window.BB_FPS&&n-last<1000/window.BB_FPS-2)return;/* frame rate limit from Settings */var raw=n-last,dt=Math.min(.05,raw/1000);REC.rdt=dt;dt*=REC.ts;/* recording: slow motion / freeze */last=n;dtg=dt;if(!w||!vis)return;if(raw>0&&raw<200){fe=fe*.92+raw*.08;if(fe>27&&QL<2&&n-qlt>1200){QL++;qlt=n}else if(fe<18.5&&QL>0&&n-qlt>4000){QL--;qlt=n}}if(window.BB_QL!=null)QL=window.BB_QL;/* graphics level chosen in Settings (otherwise automatic) */if(!manual&&playing&&vis){td+=dt;var D=DEMOS[cur].dur+HOLD;if(cur!=='keys'&&td>=D){td=0;silt=0;bkst.lastT=0;bkst.locked=false;bkst.thL=0;bkst.thR=0;capKey=''}}if(CFG.camBtn&&PAUSED){if(PREV>0){PREV--;dtg=1e-4;PREVF=true;var cm0=CAMI;if(PREVC!=null&&CAMI!==PREVC)setCam(PREVC);frame();if(cm0!==CAMI)setCam(cm0);PREVF=false}return}frame()}
 function setPlay(v){playing=v;play.setAttribute('aria-pressed',String(!v));play.setAttribute('aria-label',v?'Pause animation':'Play animation')}
 play.addEventListener('click',function(){setPlay(!playing)});
 if('IntersectionObserver' in window)new IntersectionObserver(function(en){vis=en[0].isIntersecting}).observe(stage);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)setPlay(false);
 var zo=CFG.camBtn?document.getElementById('simzout'):null,zi=CFG.camBtn?document.getElementById('simzin'):null,zf=CFG.camBtn?document.getElementById('simfs'):null;if(zo)zo.addEventListener('click',function(){zoomBy(1/1.15)});if(zi)zi.addEventListener('click',function(){zoomBy(1.15)});if(zf)zf.addEventListener('click',function(){try{if(document.fullscreenElement){document.exitFullscreen()}else{(stage.requestFullscreen||stage.webkitRequestFullscreen).call(stage)}}catch(x){}});var lbtn=CFG.camBtn?document.getElementById('simlift'):null;if(lbtn)lbtn.addEventListener('click',function(){LFT.goal=LFT.goal?0:1;lbtn.blur()}); var rbtn=CFG.camBtn?document.getElementById('simrestart'):null;if(rbtn)rbtn.addEventListener('click',function(){if(NOREST)return;resetKeys();rbtn.blur()}); var cbtn=CFG.camBtn?document.getElementById(CFG.camBtn):null;if(cbtn)cbtn.addEventListener('click',function(){camNext()});
  var PAUSED=false,PREV=0,PREVF=false,PREVC=null;if(CFG.camBtn)window.BBSIM={balls:function(){return BALLS},/* VISIBILITY TESTS (tools/vis-tests): where a point lands on the page, and the balls inside your robot */test:{proj:function(x,y,z){var q=[0,0,0];pj(x,y,z,q);var m=TT0||{a:1,b:0,c:0,d:1,e:0,f:0},px=m.a*q[1]+m.c*q[2]+m.e,py=m.b*q[1]+m.d*q[2]+m.f,R=topv.getBoundingClientRect();return[R.left+px*R.width/topv.width,R.top+py*R.height/topv.height,q[0]]},stored:function(){return(ROB0?ROB0.IN:IN).stored.map(function(b){return[b.x,b.y,b.z,b.c,b.r]})}},dbg:function(){return{x:KS.x,z:KS.z,psi:KS.psi,th:TS.th,rel:wa(TS.th+YOFF),al7:TS.al7,e8:TS.e8,fl:RMS.stk,cap:IN.CAP.length,ang:IN.ang,inR:TS.inR,aimed:TS.aimed,stored:IN.stored.length,dist:TS.dist,ok:TS.ok,msg:TS.msg,sol:TS.sol?{v:+TS.sol.v.toFixed(2),p:+(TS.sol.p*57.3).toFixed(1),bl:TS.sol.blocked}:null}},/* for debugging and tests */replay:{start:function(r){rplStart(r)},stop:function(){if(PB)rplStop()},seek:function(t){rplSeek(t)},play:function(v){if(PB){if(v&&PB.t>=PB.t1)rplSeek(PB.t0);PB.play=!!v}},speed:function(v){if(PB)PB.speed=v},state:function(){return PB?{on:true,t:PB.t,t0:PB.t0,t1:PB.t1,play:PB.play,speed:PB.speed}:{on:false}},canvas:function(){return topv}},/* for debugging and tests */setCarryDmg:function(d){CARRYD=d||null},photo:{/* PHOTO HOOKS (for staging screenshots): place robots, load them with balls, and set an exact camera */
  robots:function(){return [ROB0||{KS:KS,id:0,team:'b',model:PMODEL}].concat(AIR).map(function(r,k){return{k:k,id:r.id,team:r.team,model:r.model,x:+r.KS.x.toFixed(3),z:+r.KS.z.toFixed(3),psi:+r.KS.psi.toFixed(3)}})},
  place:function(k,x,z,psi){var r=k===0?(ROB0||{KS:KS}):AIR[k-1];if(!r)return false;r.KS.x=x;r.KS.z=z;if(psi!=null)r.KS.psi=psi;r.KS.vx=r.KS.vz=r.KS.om=0;return true},
  load:function(k,n,c){var r=k===0?(ROB0||{IN:IN}):AIR[k-1];if(!r)return false;for(var i=0;i<n;i++)r.IN.stored.push({x:r.KS?r.KS.x:0,y:.2,z:r.KS?r.KS.z:0,vx:0,vy:0,vz:0,r:c&&c!=='y'?.046:.0355,c:c||'y',k:'ph'+i,in:true,cap:null,sl:false,rest:0});return true},
  cam:function(eye,at){PHOTO=true;var F=NET.free,dx=at[0]-eye[0],dy=at[1]-eye[1],dz=at[2]-eye[2],h=Math.hypot(dx,dz);F.x=eye[0];F.y=eye[1];F.z=eye[2];F.yaw=Math.atan2(dx,dz);F.pitch=Math.atan2(dy,h);if(!REC.on||REC.mode!==1){REC.mode=1;REC.on=true;NET.free.on=true;setCam(2)}REC.v=[0,0,0];REC.yv=REC.pv=0},
  hud:function(on){document.body.classList.toggle('rec-nohud',!on)}},setPartnerPlan:function(p){window.BB_PPLAN=p||null},partnerInfo:function(){var r=partnerOf();return r?{x:+r.KS.x.toFixed(3),z:+r.KS.z.toFixed(3),au:r.AU?{i:r.AU.i,ph:r.AU.ph,on:r.AU.on,done:r.AU.done,lab:r.AU.lab}:null}:null},dmgAfter:function(){var I=ROB0?ROB0.IN:IN,b=I&&I.brk;if(!b||SB.t<b.at)return null;if(b.sys==='aim')return b.sev===3?{sys:'aim',dead:true,fixed:mdl()===2}:null;return{sys:b.sys,dead:b.sev===3,v:b.v,acc:b.acc}},brkTest:function(sys,sev,at){/* testing: force a breakdown on your robot */var I=ROB0?ROB0.IN:IN;I.brk={sys:sys,sev:sev,at:at==null?SB.t:at,v:'acc',acc:.5}},brkNow:function(){return brkFx()},modDefaults:function(){return{pollen:FLD.pollen.length,turn:TURN0,bots:MODDEF.map(function(d){return{drive:d.drive,turn:TURN0,bps:d.bps,sotm:d.sotm}})}},setTeam:function(t){PTEAM=t==='r'?'r':'b';AIR.length=0},team:function(){return(ROB0&&ROB0.team)||pTeam()},setStart:function(x,z,psi){START.x=x;START.z=z;START.psi=psi||0},restart:function(){resetKeys()},pause:function(v){PAUSED=!!v},gld:GLD,plt:function(m,k){return!!(PLT[m]&&PLT[m].indexOf(k)>=0)},pos:function(){return[KS.x,KS.z,KS.psi]},endMatch:function(){SB.run=true;SB.t=157.9},setT:function(t){SB.run=true;SB.t=t},setFC:function(v){FC=!!v;try{localStorage.setItem('bb_fc',v?'1':'0')}catch(e){}},getFC:function(){return FC},gld2:GLD2,preview:function(n,cam){PREV=n||2;PREVC=cam==null?null:cam},gameCanvas:function(){return tc.canvas},glCtx:function(){return GLS&&GLS.gl}/* for tests: the 3D context */,field:function(){return{FB:FB,FC:FC,NB:NB}},setNoRestart:function(v){NOREST=!!v;var b=document.getElementById('simrestart');if(b)b.style.display=v?'none':''},setCarryCards:function(o){CARRY=o||{}},setAILevels:function(a){AILV=a&&a.length?a.slice():null;AIR.length=0},setAINames:function(a){AINM=a&&a.length?a.slice():null;AIR.length=0},setLabels:function(o){TLAB=o||null;sbTeams()},setAuto:function(p){AUTO.plan=p;autoReset()},net:{host:function(c){NET.sn=0;NET.lastB={};NET.host=true;NET.view=false;NET.order=SLOTORD[c.mode].slice(1);NET.remote=c.remote||{};NET.inp={};NET.hostName=String(c.name||'HOST').toUpperCase()},stopHost:function(){NET.host=false;NET.remote={};AIR.forEach(function(r){r.remote=0})},view:function(c){netView(c)},follow:function(sl){if(NET.spec)followSet(sl)},following:function(){return NET.follow},stopView:function(){var wasSpec=NET.spec;NET.view=false;NET.spec=false;NET.free.on=false;NET.follow=null;NET.snap=null;AIR.length=0;AIMODE='2v2';if(wasSpec)setCam(0)},snap:function(x){netRecv(x)},make:function(){return netSnap()},input:function(a,b,c,d){netInput(a,b,c,d)},act:function(a,b){netAct(a,b)},left:function(sl){delete NET.remote[sl];var r=netFind(sl);if(r)r.remote=0},setAct:function(f){NET.act=f},state:function(){return{host:NET.host,view:NET.view,spec:!!NET.spec,free:!!(NET.free&&NET.free.on),run:SB.run,t:SB.t,cd:SB.cdn,x:KS.x,z:KS.z}}},setBinds:function(m,defs){UB={};UBX={};for(var a in m){if(!m[a])continue;(defs[a]||[]).forEach(function(c){UBX[c]=1});UB[m[a]]=a}},pkeys:function(){return ROB0?ROB0.KEYS:KEYS},gld3:GLD3,gld4:GLD4,gld5:GLD5,gld6:GLD6,gld7:GLD7,gld8:GLD8,gld9:GLD9,get gld10(){return BBD.GLD10},get gld11(){return BBD.GLD11},get gld12(){return BBD.GLD12},getBlkH:function(){return BLKH},setBlkH:function(v){BLKH=v?1:0;try{localStorage.setItem('bb_blkh',BLKH?'1':'0')}catch(e){}},getRange:function(){return SRNG.slice()},setRange:function(i,v){SRNG[i]=+v;try{localStorage.setItem('bb_range',JSON.stringify(SRNG))}catch(e){}},setAIModels:function(o){AIMDL=o||{};AIR.length=0},setModel:function(i){PMODEL=((i>=1&&i<=8)||(i===9&&BBD.GLD10)||(i===10&&BBD.GLD11)||(i===11&&BBD.GLD12))?i:0;/* 12808 only once the developer file has loaded */if(ROB0){ROB0.model=PMODEL;ROB0.IN.MAX=(PMODEL===2||PMODEL===5)?99:4}var nm=['35858','35857','118','36077','11329','22242','19705','28333','22261','12808','39607','19450'][PMODEL];['sbteam','topteam'].forEach(function(id){var t=document.getElementById(id);if(t)t.textContent=nm});sbTeams()},cam:function(i){if(i==null)return CAMI===2&&DRV?3:CAMI;if(i===3){setCam(2);KZS[2]=KZ;DRV=true;KZ=KZD;DRVT=null}else setCam(i)},keys:function(){return KEYS},clearKeys:function(){Object.keys(KEYS).forEach(function(k){KEYS[k]=0});[].slice.call(pad.querySelectorAll('button')).forEach(function(b){b.classList.remove('down')})}};
 pick(CFG.start);
 new ResizeObserver(size).observe(stage);size();requestAnimationFrame(tick);
}
simInit({main:true,stage:'simstage',pad:'simpad',play:'sim-play',chips:'#simchips .simchip',desc:'#simdesc',start:'drive',camBtn:'',hint:''});
simInit({main:false,stage:'simstage2',pad:'simpad2',play:'sim-play2',chips:'#simchips2 .simchip',desc:'#simdesc2',start:'keys',camBtn:'simcam2',hint:'simhint2'});
