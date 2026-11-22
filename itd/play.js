/* INTO THE DEEP (FTC 2024-25), presented like the BIOBUZZ sim: the field on a black stage in a dark hall with a grandstand, hanging screens,
   a neon BUBBLOTICS sign and moving colour stage lights; the broadcast scoreboard; BIOBUZZ's cameras (C) and keybinds (from Settings).
   You drive team 11329's (ICE) robot on the red alliance (the +x side) or the blue one (everything mirrored), as chosen in match settings. Units: metres, in the field CAD's frame.
   Scoring (game manual): net zone 2, low / high basket 4 / 8, low / high chamber 6 / 10, park in the observation zone 3, ascent 3 / 15 / 30. */
(() => {
'use strict';
const V3=THREE.Vector3,$=id=>document.getElementById(id);

/* ---------- the field, from the CAD ---------- */
const FLOOR=.0145,WALL=1.78;
const SUB={x0:-.607,x1:.599,z0:-.378,z1:.371};
/* the basket corners: the baskets hang from the corner (the low one's bottom is .52 m up), so on the floor there is only the corner pole
   and its wall bracket, about 15 cm square (measured from the field CAD): the robot can drive right up to them */
const BOATS=[{x0:1.685,x1:1.86,z0:1.68,z1:1.86},{x0:-1.86,x1:-1.685,z0:-1.86,z1:-1.68}];
const OBST=[SUB,...BOATS];
/* ALLIANCE (match settings): red plays the +x side; blue is everything mirrored through the field centre */
let CFG={ally:'r'};try{Object.assign(CFG,JSON.parse(localStorage.getItem('itd_cfg')||'{}'))}catch(x){}
const S=CFG.ally==='b'?-1:1,OWN=S>0?'r':'b',OPP=S>0?'b':'r',ALLY=S>0?'red':'blue',OPPN=S>0?'blue':'red';
const BASKET={x:1.648*S,z:1.642*S,low:.6,high:1.04},CHAMBER={x:.586*S,low:.334,high:.664,z:.33},RUNG={z:.36,x:.55};
const inNet=(x,z)=>S*x+S*z>2.977&&S*x<WALL&&S*z<WALL,inObs=(x,z)=>S*x>1.455&&S*z<-1.2;
const PTS={net:2,bLow:4,bHigh:8,cLow:6,cHigh:10,park:3,asc:[0,3,15,30]};
const STG={x:4.4,z:3,y0:-.75};

/* ---------- keybinds: the same actions and keys as BIOBUZZ (Settings > Keyboard) ---------- */
const DEF={w:['KeyW','ArrowUp'],s:['KeyS','ArrowDown'],a:['KeyA','ArrowLeft'],d:['KeyD','ArrowRight'],j:['KeyJ'],l:['KeyL'],shift:['ShiftLeft','ShiftRight'],f:['KeyF','Space'],q:['KeyQ'],m:['KeyM'],h:['KeyH'],i:['KeyI'],t:['KeyT'],c:['KeyC'],r:['KeyR'],zin:['Equal','NumpadAdd'],zout:['Minus','NumpadSubtract']};
let BIND={};try{BIND=JSON.parse(localStorage.getItem('itd_binds')||'{}')||{}}catch(x){}/* Into the Deep's own keys (ITD menu > Settings > Keyboard) */
const codes=a=>BIND[a]?[BIND[a]]:DEF[a];const actOf=c=>Object.keys(DEF).find(a=>codes(a).indexOf(c)>=0);
let VIS={slt:0,nobg:0,snd:1,fx:1};try{Object.assign(VIS,JSON.parse(localStorage.getItem('itd_vis')||'{}'))}catch(x){}/* ITD menu > Settings > Visuals */

/* ---------- three.js ---------- */
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05070f);scene.fog=new THREE.Fog(0x05070f,14,34);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.03,80);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;document.body.prepend(renderer.domElement);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
/* venue lighting: soft, neutral white from above so the field's colours read true, with a little cool fill */
scene.add(new THREE.HemisphereLight(0xe6ecff,0x2c2c34,.62));
const key=new THREE.DirectionalLight(0xfff6ea,.62);key.position.set(2.5,6,1.5);scene.add(key);
const fill=new THREE.DirectionalLight(0xbfd0ff,.2);fill.position.set(-3,3,-2);scene.add(fill);

const nm=o=>(o&&o.name||'').replace(/_/g,' ');
/* MATERIALS: the CAD models have no normals, so they are flat shaded. Each CAD material becomes one light Phong material (much cheaper
   to draw than the physically-based ones, which matters with a million triangles on screen); near-white colours are dimmed a little.
   Materials made here on purpose (userData.keep) are left alone. */
const PMAT=new Map();
function prepMat(m){if(!m||(m.userData&&m.userData.keep))return m;let q=PMAT.get(m.uuid);if(q)return q;const c=m.color?m.color.clone():new THREE.Color(0x888888);if(c.r>.7&&c.g>.7&&c.b>.7)c.multiplyScalar(.7);
  const metal=m.metalness>.5;q=new THREE.MeshPhongMaterial({color:c,flatShading:true,shininess:metal?42:14,specular:metal?0x3a3a3a:0x101010,transparent:!!m.transparent,opacity:m.opacity==null?1:m.opacity,side:m.side});q.userData.keep=true;PMAT.set(m.uuid,q);return q}
function batch(model,override){const B=new Map();model.updateMatrixWorld(true);
  model.traverse(o=>{if(!o.isMesh||!o.geometry||!o.material)return;if(override)override(o);o.material=prepMat(o.material);const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.deleteAttribute('normal');
    const k=o.material.uuid+'|'+Object.keys(g.attributes).sort().join(',')+'|'+(g.index?1:0);if(!B.has(k))B.set(k,{m:o.material,g:[]});B.get(k).g.push(g)});
  const out=new THREE.Group();B.forEach(b=>{const mg=THREE.BufferGeometryUtils.mergeBufferGeometries(b.g,false);if(mg){mg.computeBoundingSphere();out.add(new THREE.Mesh(mg,b.m))}});return out}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return{c,x,t}}
const glow=(col,op)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false});

/* ---------- THE HALL (like BIOBUZZ's championship arena) ---------- */
const hall=new THREE.Group();scene.add(hall);
function quad(a,b,c,d,mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));const m=new THREE.Mesh(g,mat);m.material.side=THREE.DoubleSide;return m}
function buildHall(){const Y0=STG.y0;
  const dark=c=>new THREE.MeshLambertMaterial({color:c});
  /* hall floor (a little shiny), walls and roof deck */
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshPhongMaterial({color:0x17181d,shininess:8,specular:0x0c0c10}));/* dark event carpet */fl.rotation.x=-Math.PI/2;fl.position.y=Y0;hall.add(fl);
  const roof=new THREE.Mesh(new THREE.PlaneGeometry(40,40),dark(0x060b22));roof.rotation.x=Math.PI/2;roof.position.y=8.3;hall.add(roof);
  [[0,-13,0],[0,13,Math.PI],[13,0,-Math.PI/2],[-13,0,Math.PI/2]].forEach(([x,z,r])=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(26,9.1),dark(0x0a0c16));w.position.set(x,Y0+4.5,z);w.rotation.y=r;hall.add(w)});
  const redp=new THREE.Mesh(new THREE.PlaneGeometry(9,3.4),dark(0x5a1216));redp.position.set(12.95,Y0+1.9,-6);redp.rotation.y=-Math.PI/2;hall.add(redp);
  /* blue-lit roof trusses and downlights */
  const tr=[],RT=7.9,RB=7.2;for(let z=-10.5;z<=10.6;z+=3.5){tr.push(-13,RT,z,13,RT,z,-13,RB,z,13,RB,z);for(let x=-13;x<13;x+=1)tr.push(x,RB,z,x+.5,RT,z,x+.5,RT,z,x+1,RB,z)}
  for(let x=-12;x<=12.1;x+=4){tr.push(x,RT+.1,-13,x,RT+.1,13)}
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tr,3));hall.add(new THREE.LineSegments(tg,new THREE.LineBasicMaterial({color:0x4f7dff,transparent:true,opacity:.55})));
  const dl=canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(200,215,255,.6)');g.addColorStop(1,'rgba(150,170,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
  for(let x=-12;x<=12.1;x+=4)for(let z=-10.5;z<=10.6;z+=3.5){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dl.t,color:0xc8d7ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.set(x,RB-.15,z);s.scale.setScalar(.9);hall.add(s)}
  /* the stage under the field: black, with amber LED lines and LED score screens on its long sides */
  const st=new THREE.Mesh(new THREE.BoxGeometry(STG.x*2,-Y0-.008,STG.z*2),dark(0x07070a));st.position.y=(Y0-.008)/2;hall.add(st);
  const amber=new THREE.MeshBasicMaterial({color:0xffc887});
  [[0,STG.z+.004,0],[0,-STG.z-.004,Math.PI],[STG.x+.004,0,Math.PI/2],[-STG.x-.004,0,-Math.PI/2]].forEach(([x,z,r],k)=>{const L=k<2?STG.x*2:STG.z*2,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=r;hall.add(g);
    const top=new THREE.Mesh(new THREE.BoxGeometry(L,.012,.006),amber);top.position.y=-.05;g.add(top);
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(L,.09),glow(0xff8a28,.18));halo.position.set(0,-.05,.004);g.add(halo);
    [[.02,-.70,.36,-.14],[.05,-.70,.37,-.27],[.09,-.70,.37,-.40],[.14,-.70,.37,-.53],[.98,-.70,.64,-.14],[.95,-.70,.63,-.27],[.91,-.70,.63,-.40],[.86,-.70,.63,-.53]].forEach(l=>{const x0=(l[0]-.5)*L,x1=(l[2]-.5)*L,len=Math.hypot(x1-x0,l[3]-l[1]),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.008),amber);m.position.set((x0+x1)/2,(l[1]+l[3])/2,.003);m.rotation.z=Math.atan2(l[3]-l[1],x1-x0);g.add(m);
      const h2=new THREE.Mesh(new THREE.PlaneGeometry(len,.05),glow(0xff8a28,.12));h2.position.copy(m.position);h2.rotation.z=m.rotation.z;g.add(h2)});
    if(k<2){const sc=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.52),new THREE.MeshBasicMaterial({map:BAR.t}));sc.position.set(0,-.37,.006);g.add(sc)}});
  /* THE GRANDSTAND behind the blue end (-x): tiered rows, white aisle stairs, empty seats, and the neon BUBBLOTICS sign along its front */
  const GX0=-5.4,GX1=-11.5,GW=9,GH=5,rows=16;
  hall.add(quad([GX0,Y0+.3,-GW],[GX0,Y0+.3,GW],[GX1,Y0+.3+GH,GW],[GX1,Y0+.3+GH,-GW],dark(0x0d0c15)));
  const front=new THREE.Mesh(new THREE.PlaneGeometry(GW*2,.32),dark(0x08080c));front.position.set(GX0,Y0+.16,0);front.rotation.y=Math.PI/2;hall.add(front);
  [-6,0,6].forEach(z=>hall.add(quad([GX0-.01,Y0+.32,z-.45],[GX0-.01,Y0+.32,z+.45],[GX1-.01,Y0+.32+GH,z+.45],[GX1-.01,Y0+.32+GH,z-.45],dark(0x5d6270))));
  {const L=[];for(let r=0;r<rows;r++){const u=r/(rows-1),x=GX0-u*(GX0-GX1),y=Y0+.32+u*GH;L.push(x,y,-GW,x,y,GW)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L,3));hall.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x3c3c55})))}
  /* (the stands are empty: no crowd) */
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(GW*2,.7),new THREE.MeshBasicMaterial({map:NEON.t}));sign.position.set(GX0+.02,Y0+.42,0);sign.rotation.y=Math.PI/2;hall.add(sign);
  /* three screens hung over the grandstand: score, bracket, score */
  [[-6.4,BAR],[0,BRK],[6.4,BAR]].forEach(([z,tex],k)=>{const w=k===1?4.6:5.4,h=k===1?2.6:1.08,y=Y0+(k===1?5.0:5.8),fr=new THREE.Mesh(new THREE.BoxGeometry(.1,h+.2,w+.2),dark(0x050507));fr.position.set(GX0-1.4,y+h/2,z);hall.add(fr);
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex.t}));sc.position.set(GX0-1.34,y+h/2,z);sc.rotation.y=Math.PI/2;hall.add(sc);
    const cab=new THREE.BufferGeometry().setFromPoints([new V3(GX0-1.4,y+h+.1,z-w/2+.4),new V3(GX0-1.4,7.6,z-w/2+.4),new V3(GX0-1.4,y+h+.1,z+w/2-.4),new V3(GX0-1.4,7.6,z+w/2-.4)]);hall.add(new THREE.LineSegments(cab,new THREE.LineBasicMaterial({color:0x78829f})))});
  /* the lighting rig over the field */
  const rig=[],RY=5.2,RX=3.6,RZ=2.6;[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(e=>rig.push(e[0]*RX,RY,e[1]*RZ,e[2]*RX,RY,e[3]*RZ));[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(c=>rig.push(c[0]*RX,RY,c[1]*RZ,c[0]*RX,RT,c[1]*RZ));
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rig,3));hall.add(new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0x2a2e3a})));
}

/* ---------- screens: the broadcast score bar (stage front and side screens), the bracket, the neon sign ---------- */
var BAR,BRK,NEON;
function drawBar(P){const x=BAR.x,left=Math.max(0,150-T),clock=Math.floor(Math.ceil(left)/60)+':'+String(Math.ceil(left)%60).padStart(2,'0'),per=over?'FINAL':!running?'GET READY':T<30?'AUTO':T<120?'TELEOP':'END GAME';
  x.fillStyle='#0a0c14';x.fillRect(0,0,1000,200);x.fillStyle='#e9edf5';x.fillRect(0,0,1000,40);x.fillStyle='#111';x.font='italic 900 20px Arial';x.textAlign='left';x.fillText('FIRST TECH CHALLENGE',14,28);x.textAlign='right';x.font='800 20px Arial';x.fillText('QUALIFICATION 1',986,28);x.textAlign='center';x.font='900 24px Arial';x.fillText('INTO THE DEEP',500,29);
  [[0,1,'#e3262d','#8e1015',S>0?'11329':'----',S>0?P.tot:0,S>0?P.b:null],[600,-1,'#1f6fd6','#0b3f8f',S<0?'11329':'----',S<0?P.tot:0,S<0?P.b:null]].forEach(([x0,d,bg,dk,tm,sc,b])=>{x.fillStyle=bg;x.fillRect(x0,40,400,160);x.fillStyle=dk;x.fillRect(d>0?x0+290:x0,40,110,160);x.fillStyle='#fff';x.font='900 76px Arial Narrow,Arial';x.textAlign='center';x.fillText(String(sc),d>0?x0+345:x0+55,148);
    const tx=d>0?x0+12:x0+122;x.fillStyle='rgba(255,255,255,.92)';x.fillRect(tx,54,104,40);x.fillStyle=dk;x.font='800 30px Arial Narrow,Arial';x.fillText(tm,tx+52,85);
    [['BSKT',b?b.bLow+b.bHigh:'-'],['CHMB',b?b.cLow+b.cHigh:'-'],['NET',b?b.net:'-'],['ASC',b?(R.asc?'L'+R.asc:0):'-']].forEach((it,k)=>{const cx=(d>0?x0+126:x0+236)+(k%2)*80,cy=54+(k>>1)*50;x.fillStyle='rgba(0,0,0,.28)';x.fillRect(cx,cy,74,40);x.fillStyle='rgba(255,255,255,.75)';x.font='700 13px Arial';x.textAlign='left';x.fillText(it[0],cx+5,cy+15);x.fillStyle='#fff';x.font='800 22px Arial';x.textAlign='right';x.fillText(String(it[1]),cx+69,cy+35)})});
  x.fillStyle='#fff';x.fillRect(404,44,192,152);x.fillStyle='#111';x.font='900 72px Arial Narrow,Arial';x.textAlign='center';x.fillText(clock,500,150);x.fillStyle=T>=120?'#c4141c':'#1f6fd6';x.font='800 18px Arial';x.fillText(per,500,74);x.fillStyle='#ddd';x.fillRect(404,176,192,20);x.fillStyle='#e8b81a';x.fillRect(404,176,192*Math.min(1,T/150),20);BAR.t.needsUpdate=true}
BAR=canvasTex(1000,200,()=>{});
BRK=canvasTex(480,270,(x)=>{x.fillStyle='#14204a';x.fillRect(0,0,480,270);x.fillStyle='#fff';x.font='900 20px Arial';x.textAlign='center';x.fillText('PLAYOFF BRACKET',240,28);x.font='700 12px Arial';x.fillStyle='#9fb2ff';x.fillText('INTO THE DEEP',240,46);
  const box=(cx,cy,a,b)=>{x.fillStyle='#e3262d';x.fillRect(cx,cy,92,18);x.fillStyle='#1f6fd6';x.fillRect(cx,cy+20,92,18);x.fillStyle='#fff';x.font='700 12px Arial';x.textAlign='left';x.fillText(a,cx+6,cy+13);x.fillText(b,cx+6,cy+33)};
  const ln=(x0,y0,x1,y1)=>{x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.beginPath();x.moveTo(x0,y0);x.lineTo((x0+x1)/2,y0);x.lineTo((x0+x1)/2,y1);x.lineTo(x1,y1);x.stroke()};
  [[18,64,S>0?'11329':'ALLIANCE 8',S>0?'ALLIANCE 8':'11329'],[18,112,'ALLIANCE 3','ALLIANCE 6'],[18,160,'ALLIANCE 2','ALLIANCE 7'],[18,208,'ALLIANCE 4','ALLIANCE 5']].forEach(m=>box(...m));box(194,88,'W M1','W M2');box(194,184,'W M3','W M4');box(370,136,'FINALS','');
  ln(110,83,194,107);ln(110,131,194,107);ln(110,179,194,203);ln(110,227,194,203);ln(286,107,370,155);ln(286,203,370,155)});
NEON=canvasTex(3072,120,(x,W,H)=>{x.fillStyle='#030409';x.fillRect(0,0,W,H);const seg=W/3;x.globalCompositeOperation='lighter';x.lineCap='round';
  for(let k=0;k<3;k++){const x0=k*seg;x.beginPath();[[.02,.92,.34,.3],[.05,.92,.35,.46],[.10,.92,.355,.62],[.16,.92,.36,.78],[0,.62,.33,.5],[.98,.92,.66,.3],[.95,.92,.65,.46],[.90,.92,.645,.62],[.84,.92,.64,.78],[1,.62,.67,.5]].forEach(l=>{x.moveTo(x0+l[0]*seg,l[1]*H);x.lineTo(x0+l[2]*seg,l[3]*H)});
    x.strokeStyle='rgba(40,120,255,.16)';x.lineWidth=12;x.stroke();x.strokeStyle='rgba(70,160,255,.45)';x.lineWidth=5;x.stroke();x.strokeStyle='rgba(200,235,255,.95)';x.lineWidth=1.8;x.stroke()}
  x.globalCompositeOperation='source-over';x.font='800 78px "Barlow Condensed","Arial Narrow",Arial';x.textAlign='center';x.textBaseline='middle';for(let k=0;k<3;k++){x.shadowColor='#3c96ff';x.shadowBlur=26;x.fillStyle='#e8f5ff';x.fillText('BUBBLOTICS',k*seg+seg/2,H/2+3);x.shadowBlur=10;x.fillText('BUBBLOTICS',k*seg+seg/2,H/2+3)}});

buildHall();if(VIS.nobg){hall.visible=false;scene.fog=null}

/* ---------- moving colour stage lights (Settings > Stage lights) ---------- */
const SL=[];[[0xff28be,-3.2,-2.2],[0x285aff,3.2,-2.2],[0xff283c,3.2,2.2],[0x8c3cff,-3.2,2.2]].forEach(([c,x,z],i)=>{const s=new THREE.SpotLight(c,.9,0,.2,.45,1);s.position.set(x,5.1,z);scene.add(s,s.target);
  const cone=new THREE.Mesh(new THREE.CylinderGeometry(.02,.62,1,24,1,true),glow(c,.07));cone.geometry.translate(0,-.5,0);scene.add(cone);SL.push({s,cone,i});if(!VIS.slt){s.visible=false;cone.visible=false}});
function lights(t){SL.forEach(L=>{if(!L.s.visible)return;const tx=1.45*Math.sin(t*.47+L.i*1.9)*Math.cos(t*.17+L.i*.8),tz=1.2*Math.sin(t*.39+L.i*2.6+1);L.s.target.position.set(tx,0,tz);
  const p=L.s.position,d=new V3(tx-p.x,-p.y,tz-p.z),len=d.length();L.cone.position.copy(p);L.cone.scale.set(1,len,1);L.cone.quaternion.setFromUnitVectors(new V3(0,-1,0),d.normalize())})}

/* ---------- A LIVELY FIELD (Settings > Visuals > Effects, Sound) ----------
   - alliance LED strips along the tops of the walls breathe, flash when you score and blink in the last 10 seconds
   - soft light beams sweep the hall behind the field (they don't light the field, so its colours stay true)
   - sounds: start, score, pick-up, end-game warning, final buzzer */
const FX={led:[],pops:[],flash:0,rain:0,beams:[]};
{const mk=(col,len,x,z,rot)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(len,.014,.014),new THREE.MeshBasicMaterial({color:col}));m.position.set(x,.318,z);m.rotation.y=rot;m.userData.c=new THREE.Color(col);scene.add(m);FX.led.push(m);
    const h=new THREE.Mesh(new THREE.PlaneGeometry(len,.09),glow(col,.16));h.position.set(x,.318,z);h.rotation.y=rot;scene.add(h)};
  const RC=0xff2a35,BC=0x2a6bff,W=1.812;mk(RC,3.62,W,0,Math.PI/2);mk(BC,3.62,-W,0,Math.PI/2);for(const z of [W,-W]){mk(RC,1.81,.905,z,0);mk(BC,1.81,-.905,z,0)}
  /* confetti: one pooled point cloud */
  const N=420,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3).fill(-50),col=new Float32Array(N*3);g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  FX.pts=new THREE.Points(g,new THREE.PointsMaterial({size:.03,vertexColors:true,transparent:true,opacity:.95,depthWrite:false}));FX.pts.frustumCulled=false;scene.add(FX.pts);FX.vel=new Float32Array(N*3);FX.life=new Float32Array(N);FX.next=0;FX.N=N;
  if(!VIS.nobg)[[-9,-7,0x6f9cff],[-9,7,0xffffff],[9,-8,0xffffff],[9,8,0x6f9cff]].forEach(([x,z,c],i)=>{const cone=new THREE.Mesh(new THREE.CylinderGeometry(.03,1.1,1,20,1,true),glow(c,.045));cone.geometry.translate(0,-.5,0);cone.position.set(x,7.6,z);hall.add(cone);FX.beams.push({cone,i,x,z})})}
function confetti(at,n,cols,spread,up){const p=FX.pts.geometry.attributes.position.array,c=FX.pts.geometry.attributes.color.array,C=new THREE.Color();for(let k=0;k<n;k++){const i=FX.next=(FX.next+1)%FX.N;p[i*3]=at.x+(Math.random()-.5)*spread;p[i*3+1]=at.y+Math.random()*.05;p[i*3+2]=at.z+(Math.random()-.5)*spread;
    const a=Math.random()*6.283,v=.4+Math.random()*1.1;FX.vel[i*3]=Math.cos(a)*v*.6;FX.vel[i*3+1]=up*(.6+Math.random());FX.vel[i*3+2]=Math.sin(a)*v*.6;FX.life[i]=1.2+Math.random()*1.2;C.setHex(cols[k%cols.length]);c[i*3]=C.r;c[i*3+1]=C.g;c[i*3+2]=C.b}FX.pts.geometry.attributes.color.needsUpdate=true}
/* sounds: tiny synth tones (no files); browsers only allow sound after the first key press, which is when the match starts anyway */
let AC=null;function tone(f,d,type,vol,when,f2){if(!VIS.snd)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.12,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.03)}catch(x){}}
const SND={start(){tone(523,.14,'triangle',.13);tone(659,.14,'triangle',.13,.13);tone(784,.3,'triangle',.14,.26)},score(big){tone(880,.12,'triangle',.13);tone(1175,.22,'triangle',.13,.09);if(big)tone(1568,.3,'triangle',.11,.2)},grab(){tone(420,.07,'square',.05,0,640)},out(){tone(520,.12,'sawtooth',.05,0,220)},warn(){tone(740,.16,'square',.07);tone(740,.16,'square',.07,.24);tone(740,.3,'square',.07,.48)},end(){tone(196,.9,'sawtooth',.13,0,150)},miss(){tone(240,.2,'sine',.09,0,150)}};
/* called wherever points are scored: a "+N" rising from the spot, confetti, an LED flash and a sound */
/* called wherever points are scored: an LED flash and a sound (no pop-up numbers or confetti) */
function cheer(n,at){SND.score(n>=8);if(VIS.fx)FX.flash=1}
function fxStep(dt,t){/* LED strips */FX.flash=Math.max(0,FX.flash-dt*2.2);const left=150-T,blink=running&&!over&&left<10?(Math.sin(t*14)>0?1:.25):1,br=(.62+.18*Math.sin(t*1.7))*blink+FX.flash*1.2;
  FX.led.forEach((m,i)=>{const c=m.userData.c,k=VIS.fx?br+.06*Math.sin(t*3.1+i*1.3):.7;m.material.color.setRGB(Math.min(1,c.r*k+FX.flash*.5),Math.min(1,c.g*k+FX.flash*.5),Math.min(1,c.b*k+FX.flash*.5))});
  FX.beams.forEach(B=>{const tx=B.x*.45+3*Math.sin(t*.23+B.i*1.7),tz=B.z*.6+3.5*Math.sin(t*.19+B.i*2.3+1),d=new V3(tx-B.x,STG.y0-7.6,tz-B.z),len=d.length();B.cone.visible=!!VIS.fx;B.cone.scale.set(1,len,1);B.cone.quaternion.setFromUnitVectors(new V3(0,-1,0),d.normalize())});
  /* confetti */if(FX.rain>0&&VIS.fx){FX.rain-=dt;confetti(new V3((Math.random()-.5)*3.2,2.6,(Math.random()-.5)*3.2),6,[0xff3344,0x3a7bff,0xffd23a,0xffffff,0x45d483],.6,0)}
  const p=FX.pts.geometry.attributes.position.array;let any=false;for(let i=0;i<FX.N;i++){if(FX.life[i]<=0)continue;any=true;FX.life[i]-=dt;FX.vel[i*3+1]-=3.2*dt;const dr=1-1.6*dt;FX.vel[i*3]*=dr;FX.vel[i*3+2]*=dr;p[i*3]+=FX.vel[i*3]*dt;p[i*3+1]+=FX.vel[i*3+1]*dt;p[i*3+2]+=FX.vel[i*3+2]*dt;if(FX.life[i]<=0||p[i*3+1]<FLOOR)p[i*3+1]=-50,FX.life[i]=0}if(any)FX.pts.geometry.attributes.position.needsUpdate=true;
  /* score pop-ups */FX.pops=FX.pops.filter(P=>{P.t+=dt;P.sp.position.y+=dt*.28;P.sp.material.opacity=Math.min(1,(1.3-P.t)*2.2);const k=1+.25*Math.max(0,.18-P.t)/.18;P.sp.scale.set(.36*k,.18*k,1);if(P.t>1.3){scene.remove(P.sp);P.T.t.dispose();P.sp.material.dispose();return false}return true})}

/* ---------- game pieces (samples: 3.5 x 1.5 x 1.5 in open boxes in their alliance colour) ---------- */
const pieces=[],COL={y:0xf2cd16,r:0xe0242a,b:0x1f55d6};let SBOX={s:[.0381,.0381,.089],c:[0,0,.0445]};
/* A SAMPLE is an open-top box, 1.5 x 1.5 x 3.5 in, with thin walls, rounded corners and a soft top rim (open side = local +y, long axis = z).
   A SPECIMEN is a sample with a clip hooked over one end wall (-z), its hook standing up above the rim to hang on the chamber bar. */
const pieceGeo=(()=>{const W=.0381,L=.089,H=.0381,T=.0028,B=.003,Rr=.006,bv=.0009;
  const rr=(w,l,r)=>{const s=new THREE.Shape(),x=w/2,z=l/2;s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);return s};
  const ring=rr(W-2*bv,L-2*bv,Rr);ring.holes.push(rr(W-2*T,L-2*T,Rr-T));
  const wall=new THREE.ExtrudeGeometry(ring,{depth:H-2*bv,bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelSegments:1,curveSegments:3});
  const bot=new THREE.ExtrudeGeometry(rr(W-2*bv,L-2*bv,Rr),{depth:B,bevelEnabled:false,curveSegments:3});
  wall.rotateX(-Math.PI/2);wall.translate(0,-H/2+bv,0);bot.rotateX(-Math.PI/2);bot.translate(0,-H/2,0);
  const g=THREE.BufferGeometryUtils.mergeBufferGeometries([wall.index?wall.toNonIndexed():wall,bot.index?bot.toNonIndexed():bot]);g.computeVertexNormals();return g})(),pieceMat={},
  clipGeo=(()=>{const z0=-.0445,bx=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return g.toNonIndexed()};
    return THREE.BufferGeometryUtils.mergeBufferGeometries([bx(.024,.024,.002,0,.007,z0-.0012),/* outside the end wall */bx(.024,.018,.002,0,.01,z0+.0045),/* inside it */
      bx(.024,.003,.008,0,.0205,z0+.0016),/* across the top of the wall */bx(.024,.012,.0022,0,.028,z0-.0006),/* the hook rising above the rim */bx(.024,.0022,.007,0,.0335,z0-.003)/* its lip, to hang on the bar */])})();
for(const k in COL)pieceMat[k]=new THREE.MeshStandardMaterial({color:COL[k],roughness:.5});
/* the official CAD models (from the field: 'Sample Scoring Element am-5401' and 'CLIP am-5402'), simplified to about 700 and 500 triangles
   (tools: glb simplify). They replace the shapes above as soon as pieces.json loads; the clip sits on the sample's end: its post and leg
   go into the box against the two side walls and its hook rises straight out past the end. */
/* crease-angle normals: faces within 35 degrees of each other share a smoothed normal (flat walls look flat, corners stay sharp) */
function creased(P,I,deg){const nv=P.length/3,nf=I.length/3,FN=new Float32Array(nf*3),adj=Array.from({length:nv},()=>[]),cmin=Math.cos(deg*Math.PI/180);
  for(let f=0;f<nf;f++){const a=I[f*3]*3,b=I[f*3+1]*3,c=I[f*3+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
    FN[f*3]=uy*vz-uz*vy;FN[f*3+1]=uz*vx-ux*vz;FN[f*3+2]=ux*vy-uy*vx;for(let k=0;k<3;k++)adj[I[f*3+k]].push(f)}
  const len=f=>Math.hypot(FN[f*3],FN[f*3+1],FN[f*3+2])||1,pos=new Float32Array(nf*9),nor=new Float32Array(nf*9);
  for(let f=0;f<nf;f++){const lf=len(f);for(let k=0;k<3;k++){const v=I[f*3+k];let x=0,y=0,z=0;for(const g of adj[v]){const lg=len(g);if((FN[f*3]*FN[g*3]+FN[f*3+1]*FN[g*3+1]+FN[f*3+2]*FN[g*3+2])/(lf*lg)>=cmin){x+=FN[g*3];y+=FN[g*3+1];z+=FN[g*3+2]}}
    const l=Math.hypot(x,y,z)||1,o=(f*3+k)*3;nor[o]=x/l;nor[o+1]=y/l;nor[o+2]=z/l;pos[o]=P[v*3];pos[o+1]=P[v*3+1];pos[o+2]=P[v*3+2]}}return{pos,nor}}
fetch('pieces.json').then(r=>r.json()).then(d=>{for(const [g,k] of [[pieceGeo,'sample'],[clipGeo,'clip']]){const m=d[k];if(!m)continue;const C=creased(m.p,m.i,35);
  for(const a of Object.keys(g.attributes))g.deleteAttribute(a);g.setIndex(null);g.setAttribute('position',new THREE.BufferAttribute(C.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(C.nor,3));g.computeBoundingSphere();g.computeBoundingBox()}}).catch(()=>{});
const clipMat=new THREE.MeshStandardMaterial({color:0xd9dde2,roughness:.45,emissive:0x2a2d31});/* light grey plastic, never lost in shadow */
function newPiece(color,spec,orig){const g=new THREE.Group(),m=new THREE.Mesh(pieceGeo,pieceMat[color]);g.add(m);if(spec){const c=new THREE.Mesh(clipGeo,clipMat);g.add(c)}scene.add(g);const p={g,color,spec,state:'floor',orig:!!orig};pieces.push(p);return p}

/* SAMPLES COLLIDE: each one on the floor is a capsule along its long axis (3.8 cm thick, 8.9 cm long), and overlapping ones are pushed
   apart, so a pushed sample shoves the ones it runs into instead of sliding through them. Only pieces that moved recently are checked. */
const CAPR=.019,CAPH=.0255,_q=new V3();
function capsule(p){_q.set(0,0,1).applyQuaternion(p.g.quaternion);const k=Math.hypot(_q.x,_q.z)||1,h=CAPH*Math.min(1,k),g=p.g.position;return[g.x-_q.x/k*h,g.z-_q.z/k*h,g.x+_q.x/k*h,g.z+_q.z/k*h]}
function segDist(a,b){/* closest points between 2D segments a=[x0,z0,x1,z1], b: returns [distance, normal x, normal z] pointing from b to a */
  const P=(s,t)=>[s[0]+(s[2]-s[0])*t,s[1]+(s[3]-s[1])*t],cl=(s,x,z)=>{const dx=s[2]-s[0],dz=s[3]-s[1],L=dx*dx+dz*dz;return L<1e-9?0:Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/L))};
  let best=[9,0,0];const tryP=(pa,pb)=>{const dx=pa[0]-pb[0],dz=pa[1]-pb[1],d=Math.hypot(dx,dz);if(d<best[0])best=[d,d>1e-6?dx/d:1,d>1e-6?dz/d:0]};
  for(const t of [0,1]){const pa=P(a,t);tryP(pa,P(b,cl(b,pa[0],pa[1])));const pb=P(b,t);tryP(P(a,cl(a,pb[0],pb[1])),pb)}
  const ta=cl(a,(b[0]+b[2])/2,(b[1]+b[3])/2);tryP(P(a,ta),P(b,cl(b,...P(a,ta))));return best}
function pieceCollide(dt){const fl=pieces.filter(p=>p.state==='floor'&&p.g.position.y<.12);fl.forEach(p=>{if(p.wake>0)p.wake-=dt});
  for(let it=0;it<2;it++)for(let i=0;i<fl.length;i++){const A=fl[i],ga=A.g.position;for(let j=i+1;j<fl.length;j++){const B=fl[j];if(!(A.wake>0)&&!(B.wake>0))continue;const gb=B.g.position;
    if(Math.abs(ga.x-gb.x)>.1||Math.abs(ga.z-gb.z)>.1||Math.abs(ga.y-gb.y)>.035)continue;const [d,nx,nz]=segDist(capsule(A),capsule(B)),o=2*CAPR-d;if(o<=0)continue;
    ga.x+=nx*o/2;ga.z+=nz*o/2;gb.x-=nx*o/2;gb.z-=nz*o/2;A.wake=Math.max(A.wake||0,.4);B.wake=Math.max(B.wake||0,.4);
    for(const g of [ga,gb]){g.x=Math.max(-WALL+.02,Math.min(WALL-.02,g.x));g.z=Math.max(-WALL+.02,Math.min(WALL-.02,g.z))}}}}

/* ---------- the robot ---------- */
const rig=new THREE.Group();scene.add(rig);let HW=.187,HL=.266;
const extendo=new THREE.Mesh(new THREE.BoxGeometry(.05,.025,1),new THREE.MeshStandardMaterial({color:0x8a9099,roughness:.5,flatShading:true}));extendo.visible=false;rig.add(extendo);
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}).t,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);

/* ---------- loading ---------- */
const draco=new THREE.DRACOLoader();draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');
const loader=new THREE.GLTFLoader();loader.setDRACOLoader(draco);let loaded=0;
function done(){if(++loaded===3){$('loading').style.display='none';reset()}}
function fail(e){$('loading').textContent='Could not load the 3D models.'+(location.protocol==='file:'?' Open the game from the website: browsers block model files on a file:// page.':'');console.error(e)}
/* THE FLOOR: real FTC foam tiles. A 6 x 6 grid of 24 in tiles drawn once: speckled grey foam, dark seams with the interlocking teeth, and a
   little shading along the walls. It replaces the CAD's plain grey tile tops. */
{const T=canvasTex(2048,2048,(x,W)=>{x.fillStyle='#5b5c61';x.fillRect(0,0,W,W);for(let i=0;i<70000;i++){const v=Math.random();x.fillStyle=v<.5?'rgba(0,0,0,'+(.03+Math.random()*.07)+')':'rgba(255,255,255,'+(.02+Math.random()*.05)+')';x.fillRect(Math.random()*W,Math.random()*W,1+Math.random()*2,1+Math.random()*2)}
    const t=W/6,pitch=t/16,amp=5;x.lineJoin='miter';for(const pass of [['rgba(0,0,0,.42)',2.2],['rgba(255,255,255,.07)',1]]){x.strokeStyle=pass[0];x.lineWidth=pass[1];const o=pass[1]===1?1.6:0;
      for(let k=1;k<6;k++)for(const vert of [0,1]){x.beginPath();for(let q=0;q<=96;q++){const a=q*pitch,d=k*t+((q&1)?amp:-amp)+o,a2=a+pitch;if(vert){if(!q)x.moveTo(d,a);x.lineTo(d,a2);x.lineTo(k*t+((q&1)?-amp:amp)+o,a2)}else{if(!q)x.moveTo(a,d);x.lineTo(a2,d);x.lineTo(a2,k*t+((q&1)?-amp:amp)+o)}}x.stroke()}}
    for(const [x0,y0,x1,y1] of [[0,0,90,0],[W,0,W-90,0],[0,0,0,90],[0,W,0,W-90]]){const g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(0,0,0,.34)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,W)}});
  T.t.anisotropy=renderer.capabilities.getMaxAnisotropy();const top=new THREE.MeshPhongMaterial({map:T.t,shininess:6,specular:0x0a0a0a}),side=new THREE.MeshPhongMaterial({color:0x3a3b40});
  const fl=new THREE.Mesh(new THREE.BoxGeometry(3.66,.0225,3.66),[side,side,top,side,side,side]);fl.position.y=FLOOR-.01125;scene.add(fl)}
loader.load('field.glb',gltf=>{const floor=new THREE.MeshBasicMaterial({visible:false}),glass=new THREE.MeshPhongMaterial({color:0xd6e8f8,transparent:true,opacity:.1,shininess:120,specular:0xb8c6d6,side:THREE.DoubleSide,depthWrite:false}),bask=new THREE.MeshPhongMaterial({color:0xeaf3fb,transparent:true,opacity:.13,shininess:90,specular:0xa8b6c6,side:THREE.DoubleSide,depthWrite:false}),EDG=[];/* clear polycarbonate: a faint fill, and bright edges drawn below so it reads as clear plastic even against the dark hall */
  [floor,glass,bask].forEach(m=>m.userData.keep=true);
  scene.add(batch(gltf.scene,o=>{let n=nm(o),p=o.parent;while(p&&!/Tile|Perimeter Panel|Side Glass|Basket - am-3015/.test(n)){n=nm(p);p=p.parent}const c=o.material.color,bx=new THREE.Box3().setFromObject(o);if(/Tile/i.test(n)||(c&&Math.abs(c.r-.5)<.03&&Math.abs(c.g-.5)<.03&&Math.abs(c.b-.5)<.03&&bx.max.y<.03))o.material=floor;/* tiles: by name, or flat grey parts at floor level (the export left most tiles unnamed) */else if(/Perimeter Panel|Side Glass/i.test(n)||(()=>{const z=bx.getSize(new V3());return Math.min(z.x,z.z)<.008&&z.y>.2&&z.y<.4&&Math.max(z.x,z.z)>1})()/* the wall panels have no names in the export: thin, 28 cm tall, over a metre long */){o.material=glass;EDG.push([o,.55])}else if(/^Basket - am-3015/i.test(n)){o.material=bask;EDG.push([o,.8])}}));
  {const pos=[],op=[];EDG.forEach(([o,a])=>{const e=new THREE.EdgesGeometry(o.geometry,28).applyMatrix4(o.matrixWorld),q=e.attributes.position;for(let i=0;i<q.count;i++){pos.push(q.getX(i),q.getY(i),q.getZ(i));op.push(a,a,a)}});
   if(pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(op,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xe6f2ff,vertexColors:true,transparent:true,opacity:.75})))}}
  done()},undefined,fail);
/* THE ROBOT, ARTICULATED (from the CAD's assemblies, matching the team's video): the intake slide ('02. Intake') runs out of the front.
   The intake head ('intake <1>': side plates, surgical-tubing rollers, gears, colour sensor) tips forward and down 90 degrees on its pivot
   shaft to intake, so the tubing rollers on its front face point at the floor, spin, and pull the sample up into it. Then the slide comes in while the head turns back up to
   its CAD position, where its back face sits against the holder (the X-Mounted Tray), and the rollers push the sample into the holder.
   The outtake arm ('Box Tube Arm Assembly') swings down on its servo, the claw closes on the sample in the holder, and the arm swings back up. The lift's Middle Stage rises half as far as its Final Stage. The intake is the front. */
/* BUILD: shown at the bottom left of the screen, so you can see which version of the game is running */
const BUILD='Nov 22 · 3-2-1 countdown, clock starts by itself';
{const b=document.getElementById('build');if(b)b.textContent='ITD dev build \u00b7 '+BUILD;console.log('Into the Deep build:',BUILD)}
const HMAX=.7,CA=.05,/* CA: the step of the clearance table (rad) */READYH=.1,/* an empty claw waits this high over the holder */EXTCLR=.14,/* the slide must be out this far before the intake head may tip down (it would hit the chassis) */POP=.06,/* POP: how far the lift pops up to catch the bar with the specimen's clip *//* the lift's full height for samples (three box-tube stages) */CLAW={hHi:.2,hLo:0,back:.3,h:.43,fHi:.2,fLo:.2,bb:.2,bh:.62,a0:-2.45,R0:.26,pz:-.04,py:.43},SPECH=.2,/* SPECH: lift height for a specimen on the high bar */MECH={ext:0,flip:0,h:0,arm:0,wrist:0,roll:0,claw:1/* claw: 1 open, 0 closed */},ARM={rest:0,basket:1.68,chamber:.9,xfer:-.8},FLIP=Math.PI/2;/* FLIP: the head tipped forward and down to intake, its front tubing rollers facing the floor */
let TIPF=.1,slideG=null,headP=null,headTip=null,headIn=null,tray=null,midG=null,finG=null,armP=null,claw=null,holdPt=null,wristG=null,liftPost=null,CLR=null,rollers=[],fingers=[];const HPREL={p:new V3(-.3,.6,.3),q:new THREE.Quaternion()};
function batchMeshes(list,off){const B=new Map();list.forEach(o=>{o.material=prepMat(o.material);const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(off)g.translate(-off.x,-off.y,-off.z);g.deleteAttribute('normal');
  const k=o.material.uuid+'|'+Object.keys(g.attributes).sort().join(',')+'|'+(g.index?1:0);if(!B.has(k))B.set(k,{m:o.material,g:[]});B.get(k).g.push(g)});
  const out=new THREE.Group();B.forEach(b=>{const mg=THREE.BufferGeometryUtils.mergeBufferGeometries(b.g,false);if(mg){mg.computeBoundingSphere();out.add(new THREE.Mesh(mg,b.m))}});return out}
loader.load('robot.glb',gltf=>{const m=gltf.scene;m.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(m);const c=b.getCenter(new V3()),SH=new V3(-c.x,-b.min.y,-c.z);m.position.add(SH);m.updateMatrixWorld(true);
  b=new THREE.Box3().setFromObject(m);const sz=b.getSize(new V3());HW=sz.x/2;HL=sz.z/2;
  const RULES=[['finR',/^finga$/],['finL',/^finga mir$/],['wrist',/^04\.? Claw <1>$/]/* three.js drops the '.' from names */,['arm',/^Box Tube Arm Assembly <1>$/],['head',/^intake <1>$/],['fin',/^Final Stage <1>$/],['mid',/^Middle Stage <1>$/],['slide',/^02 ?Intake <1>$/]],G={static:[],slide:[],head:[],mid:[],fin:[],arm:[],finR:[],finL:[],wrist:[]},loose=[];
  const WRAP=/^$|^Clean \(as a Cucumber\)|^occurrence|^Scene|^Root(Node)?$|^instance \d+$|^mesh\d+( mesh( \d+)?)?$/i;/* the CAD's outer wrappers: a mesh under only these has lost its assembly */
  m.traverse(o=>{if(!o.isMesh)return;let n=o.parent,g=/^finga$/.test(nm(o).trim())?'finR':/^finga mir$/.test(nm(o).trim())?'finL':null,named=!WRAP.test(nm(o).trim());while(n&&n!==m){const k=nm(n).trim();if(!WRAP.test(k))named=true;for(const [gr,re] of RULES)if(!g&&re.test(k))g=gr;if(g)break;n=n.parent}if(g)G[g].push(o);else if(!named)loose.push(o);else G.static.push(o)});
  /* repeated parts (screws, standoffs, spacers, the surgical tubing) lost their assembly in the export: they sit at the top of the file
     with no name. Each one goes with the named part whose surface is closest (a screw goes with the plate it is bolted to), so screws
     stay on the arm, the lift and the intake, and the chassis keeps its own. The tubing, spacers and screws on the intake head's four roller shafts spin with their shaft. */
  const RS=[[.122,.178,1],[.204,.179,-1],[.137,.067,1],[.192,.068,-1]].map(([y,z,d])=>({y,z,d,list:[]}));
  /* the arm's mount (the two plates on top of the lift, the Axon servos and their gears, the pivot hardware) rides the lift but does not
     swing: only the two arm bars, the wrist drive and the claw turn about the pivot */
  {const mb=new THREE.Box3(new V3(-.032,.385,-.135).add(SH),new V3(.032,.47,-.005).add(SH));G.arm=G.arm.filter(o=>{if(mb.containsPoint(new THREE.Box3().setFromObject(o).getCenter(new V3()))){G.fin.push(o);return false}return true})}
  const hb=new THREE.Box3();G.head.forEach(o=>hb.expandByObject(o));hb.expandByScalar(.004);
  const NB=[];Object.keys(G).filter(k=>k!=='finR'&&k!=='finL'/* loose bolts stay on the claw body, not the moving fingers */).forEach(k=>G[k].forEach(o=>{const b=new THREE.Box3().setFromObject(o),s=b.getSize(new V3());NB.push({k,o,b:b.expandByScalar(.002),v:(s.x+.002)*(s.y+.002)*(s.z+.002)})}));
  /* when the boxes it sits in belong to different moving parts (a long, angled arm tube or slide rail has a big box), measure the real
     distance to each candidate's triangles and take the closest part */
  const TRI=new Map(),triOf=o=>{let t=TRI.get(o);if(t)return t;const g=o.geometry,pa=g.attributes.position,n=pa.count,w=new Float32Array(n*3),v=new V3();
      for(let q=0;q<n;q++){v.fromBufferAttribute(pa,q).applyMatrix4(o.matrixWorld);w[q*3]=v.x;w[q*3+1]=v.y;w[q*3+2]=v.z}t={w,ix:g.index?g.index.array:null,n};TRI.set(o,t);return t},
    A=new V3(),B=new V3(),C=new V3(),T3=new THREE.Triangle(),CP=new V3(),
    distTo=(o,pt,lim)=>{const t=triOf(o),m=t.ix?t.ix.length:t.n;let best=lim;for(let q=0;q<m;q+=3){const a=t.ix?t.ix[q]:q,b2=t.ix?t.ix[q+1]:q+1,c2=t.ix?t.ix[q+2]:q+2;
      A.fromArray(t.w,a*3);B.fromArray(t.w,b2*3);C.fromArray(t.w,c2*3);
      const mnx=Math.min(A.x,B.x,C.x)-best,mxx=Math.max(A.x,B.x,C.x)+best;if(pt.x<mnx||pt.x>mxx)continue;const mny=Math.min(A.y,B.y,C.y)-best,mxy=Math.max(A.y,B.y,C.y)+best;if(pt.y<mny||pt.y>mxy)continue;const mnz=Math.min(A.z,B.z,C.z)-best,mxz=Math.max(A.z,B.z,C.z)+best;if(pt.z<mnz||pt.z>mxz)continue;
      T3.set(A,B,C).closestPointToPoint(pt,CP);const d=CP.distanceTo(pt);if(d<best)best=d}return best},
    SEEN=new Map();
  loose.forEach(o=>{const bb=new THREE.Box3().setFromObject(o),cc=bb.getCenter(new V3()),sz=bb.getSize(new V3());
    let r=null,rd=.06;/* on one of the head's four roller shafts: the tubing, spacers, screws */if(Math.abs(cc.x)<.065&&Math.max(sz.y,sz.z)<.1)RS.forEach(q=>{const y=q.y+SH.y,z=q.z+SH.z,d=Math.hypot(cc.y-y,cc.z-z);if(d<rd&&y>bb.min.y-.012&&y<bb.max.y+.012&&z>bb.min.z-.012&&z<bb.max.z+.012){rd=d;r=q}});
    if(r){r.list.push(o);return}/* spins with its roller */
    if(hb.containsPoint(cc)){G.head.push(o);return}/* anything else inside the intake head goes with the head */
    const key=cc.toArray().map(v=>Math.round(v*1000)).join(',');if(SEEN.has(key)){G[SEEN.get(key)].push(o);return}/* the export repeats many parts in the same place */
    const inn=NB.filter(e=>e.b.distanceToPoint(cc)<.02);let k='static';
    if(inn.some(e=>e.k!=='static')){const by={};inn.forEach(e=>(by[e.k]=by[e.k]||[]).push(e));let bd=.02;
      Object.keys(by).forEach(g=>by[g].sort((a,b)=>a.b.distanceToPoint(cc)-b.b.distanceToPoint(cc)||a.v-b.v).slice(0,6).forEach(e=>{const d=distTo(e.o,cc,bd);if(d<bd){bd=d;k=g}}))}
    SEEN.set(key,k);G[k].push(o)});
  const P=(x,y,z)=>new V3(x,y,z).add(SH),PH=P(0,.109,.132),PA=P(0,.436,-.032);TIPF=P(0,0,.186).z;/* TIPF: how far ahead of the robot's centre the head's mouth (its front tubing rollers) is when it is tipped down *//* PH: the intake head's pivot shaft (with its belt pulley); PA: the arm servo */
  const body=new THREE.Group();body.rotation.y=Math.PI;rig.add(body);body.add(batchMeshes(G.static));
  slideG=new THREE.Group();body.add(slideG);slideG.add(batchMeshes(G.slide));headP=new THREE.Group();headP.position.copy(PH);slideG.add(headP);headP.add(batchMeshes(G.head,PH));headTip=new THREE.Object3D();headTip.position.copy(P(0,.163,.178).sub(PH));headP.add(headTip);headIn=new THREE.Object3D();headIn.position.copy(P(0,.155,.12).sub(PH));headP.add(headIn);
  /* HOW THE CLAW HOLDS A PIECE: by one end, between its fingers, the piece pointing straight out along the claw (CAD -z at rest), its clip
     end (for a specimen) away from the claw. HOLD is where the held piece's centre sits in the arm. The sample's place in the holder is
     where that hold point comes closest to the holder (ARM.xfer is that arm angle), at the claw's angle there, so the claw closes on it
     without anything jumping. */
  const HOLD=P(0,.222,-.2825).sub(PA),rotX=(v,a)=>new V3(0,v.y*Math.cos(a)-v.z*Math.sin(a),v.y*Math.sin(a)+v.z*Math.cos(a));
  /* THE WRIST: the claw ('04. Claw') turns on the wrist spacers (WP). For the handoff the wrist points the claw straight down, so the sample
     stands upright in the holder and the claw closes on its top end: ARM.xfer is the arm angle that brings the hold point closest to an
     upright sample sitting in the holder, and ARM.wristX the wrist angle then (arm + wrist = straight down). */
  const WP=P(0,.225,-.209).sub(PA),holdAt=(a,w)=>rotX(WP.clone().add(rotX(HOLD.clone().sub(WP),w)),a);
  /* The arm bars straddle the lift, with a brace and the claw between them at the far end, so the arm can never swing down through its own
     lift: it always goes OVER THE TOP. Angles run from 0 (the CAD pose, hanging down the back) up over the top and down the front to the
     holder (ARM.xfer, about 5.4 rad). */
  {const tv=P(0,.162,-.005).sub(PA);let best=9;for(let a=4.2;a<=6.2;a+=.005){const d=holdAt(a,1.5*Math.PI-a).distanceTo(tv);if(d<best){best=d;ARM.xfer=a}}ARM.wristX=1.5*Math.PI-ARM.xfer;
   tray=new THREE.Object3D();tray.position.copy(PA).add(holdAt(ARM.xfer,ARM.wristX));tray.quaternion.setFromAxisAngle(new V3(1,0,0),-Math.PI/2);slideG.add(tray)}
  /* the arm's other poses, from the CAD: straight back at claw height to take a specimen from the human player (ARM.wall), and over
     the top of the robot to clip a specimen onto the high or low chamber bar in front of it (ARM.cHi, ARM.cLo, with the lift at SPECH
     for the high bar). CLAW tells where the claw is then (distance behind or ahead of the robot's centre, and its height). */
  {const cv=P(0,.235,-.205).sub(PA),R0=Math.hypot(cv.y,cv.z),a0=Math.atan2(cv.z,cv.y),pos=a=>({ahead:PA.z+Math.sin(a)*R0,up:PA.y+Math.cos(a)*R0});
   CLAW.h=PA.y;ARM.basket=-.6-a0;/* the basket pose: the arm 34 degrees back from straight up */
   CLAW.bb=-pos(a0+ARM.basket).ahead;CLAW.bh=pos(a0+ARM.basket).up;CLAW.a0=a0;CLAW.R0=R0;CLAW.pz=PA.z;CLAW.py=PA.y;/* the claw over a basket: how far behind the robot's centre, and how high (lift down) */
   const fwdA=dy=>Math.acos(Math.max(-1,Math.min(1,dy/R0)));/* angle from straight up to a forward pose with the claw dy above the pivot */
   const aHi=fwdA(CHAMBER.high+.035-FLOOR-PA.y-SPECH),aLo=fwdA(CHAMBER.low+.035-FLOOR-PA.y);
   ARM.cHi=aHi-a0;ARM.cLo=aLo-a0;CLAW.fHi=pos(aHi).ahead;CLAW.fLo=pos(aLo).ahead}
  /* SPECIMENS, the way ICE scores them: the arm swings over the robot (as level as it can) with the specimen's clip hook just under the bar,
     then the lift pops up POP to catch the bar. For each bar this finds the arm angle and lift height that put the hook's opening (from the
     clip's CAD) POP under the bar, reaching as far forward as possible; CLAW.fHi/fLo is how far ahead of the robot's centre the hook is then. */
  {const gap=HOLD.clone().add(new V3(0,-.0315,-.0615));for(const [k,bar] of [['Hi',CHAMBER.high],['Lo',CHAMBER.low]]){let best=null;
     for(let a=3;a<=5.2;a+=.005){const g=rotX(gap,a),h=bar-FLOOR-POP-(PA.y+g.y),f=PA.z+g.z;if(h<0||h>HMAX)continue;if(!best||f>best.f)best={a,h,f}}
     if(best){ARM['c'+k]=best.a;CLAW['f'+k]=best.f;CLAW['h'+k]=best.h}}}
  /* CLEARANCE, worked out from the robot's own geometry: OCC is a 1 cm side-view map of everything solid in the 10 cm wide strip down the
     middle of the robot that the claw travels in (chassis, intake slide and head, the fixed lift tube). CLR[mode][angle] is then the lift
     height the claw (and what it holds) needs to pass that arm angle without touching any of it. armGo() uses it to plan every move. */
  {const C=.01,occ=new Map(),key=(y,z)=>Math.round(y/C)*4096+Math.round(z/C)+2048,A=new V3(),B=new V3(),D=new V3();
   for(const o of [...G.static,...G.slide,...G.head]){const g=o.geometry,pa=g.attributes.position,ix=g.index,n=ix?ix.count:pa.count,M=o.matrixWorld;
     for(let k=0;k<n;k+=3){A.fromBufferAttribute(pa,ix?ix.getX(k):k).applyMatrix4(M);B.fromBufferAttribute(pa,ix?ix.getX(k+1):k+1).applyMatrix4(M);D.fromBufferAttribute(pa,ix?ix.getX(k+2):k+2).applyMatrix4(M);
       if(Math.min(A.x,B.x,D.x)>SH.x+.05||Math.max(A.x,B.x,D.x)<SH.x-.05)continue;const L=Math.max(A.distanceTo(B),B.distanceTo(D),A.distanceTo(D)),sN=Math.max(1,Math.ceil(L/.008));
       for(let i=0;i<=sN;i++)for(let j=0;j<=sN-i;j++){const u=i/sN,v=j/sN;if(Math.abs(A.x+(B.x-A.x)*u+(D.x-A.x)*v-SH.x)<.05){const kk=key(A.y+(B.y-A.y)*u+(D.y-A.y)*v,A.z+(B.z-A.z)*u+(D.z-A.z)*v);occ.set(kk,(occ.get(kk)||0)+1)}}}}
   const hit=(v,h)=>(occ.get(key(v.y+h,v.z))||0)>=3,claws=[P(0,.235,-.205),P(0,.253,-.254),P(0,.2,-.25)].map(q=>q.sub(PA).sub(WP)),brace=P(0,.246,-.189).sub(PA);
   const pts=(a,mode)=>{const w=wristLaw(a,mode),o=[],c=PA.clone().add(holdAt(a,w)),u=rotX(new V3(0,0,1),a+w),v=rotX(new V3(0,1,0),a+w);
     if(mode>0)for(const t of [-.0445,-.022,0,.022,.0445])for(const s2 of [-.019,.019])o.push(c.clone().addScaledVector(u,t).addScaledVector(v,s2));
     if(mode>1)for(const t of [-.055,-.07,-.085])for(const s2 of [-.03,-.01,.01])o.push(c.clone().addScaledVector(u,t).addScaledVector(v,s2));/* the clip's hook */
     for(const q of claws)o.push(PA.clone().add(rotX(WP.clone().add(rotX(q,w)),a)));o.push(PA.clone().add(rotX(brace,a)));return o};
   CLR=[0,1,2,3].map(mode=>{const T=[];for(let i=0;i*CA<=5.8;i++){const ps=pts(i*CA,mode);let need=0;for(let h=HMAX;h>=-.001;h-=.02)if(ps.some(q=>hit(q,h))){need=h+.03;break}T.push(need)}return T})}
  rollers=RS.filter(r=>r.list.length).map(r=>{const at=P(0,r.y,r.z),g=new THREE.Group();g.position.copy(at.clone().sub(PH));g.add(batchMeshes(r.list,at));g.userData.d=r.d;headP.add(g);return g});
  midG=new THREE.Group();body.add(midG);midG.add(batchMeshes(G.mid));finG=new THREE.Group();body.add(finG);finG.add(batchMeshes(G.fin));
  /* the lift's inner stage: a dark post inside the tubes, seen where the stages part at full height */
  liftPost=new THREE.Mesh(new THREE.BoxGeometry(.017,1,.017),new THREE.MeshStandardMaterial({color:0x23272e,roughness:.6}));liftPost.position.copy(P(0,.05,-.118));liftPost.userData.y0=liftPost.position.y;body.add(liftPost);
  armP=new THREE.Group();armP.position.copy(PA);finG.add(armP);armP.add(batchMeshes(G.arm,PA));const WPw=PA.clone().add(WP);wristG=new THREE.Group();wristG.position.copy(WP);armP.add(wristG);if(G.wrist.length)wristG.add(batchMeshes(G.wrist,WPw));
  claw=new THREE.Object3D();claw.position.copy(P(0,.235,-.205).sub(WPw));wristG.add(claw);holdPt=new THREE.Object3D();holdPt.position.copy(HOLD.clone().sub(WP));wristG.add(holdPt);
  /* the human player's specimen is held up where the claw takes it: the arm swung back with the claw pointing straight up (ARM.wall), so the
     specimen stands upright with its clip on top; HPREL is that pose relative to the robot */
  ARM.wall=Math.PI/2;armP.rotation.x=ARM.wall;rig.updateMatrixWorld(true);{const M=new THREE.Matrix4().copy(rig.matrixWorld).invert().multiply(holdPt.matrixWorld),sc=new V3();M.decompose(HPREL.p,HPREL.q,sc)}armP.rotation.x=0;rig.updateMatrixWorld(true);
  /* the claw's two fingers hinge on their vertical bolts (x = +-1.6 cm) and open and close */
  fingers=[['finR',.016,1],['finL',-.016,-1]].filter(([k])=>G[k].length).map(([k,x,d])=>{const at=P(x,.223,-.235),g=new THREE.Group();g.position.copy(at.clone().sub(WPw));g.add(batchMeshes(G[k],at));g.userData.d=d;wristG.add(g);return g});
  window.ITD_PARTS={CLR,obj:{slideG,headP,headIn,tray,claw,fingers,holdPt,wristG},wristParts:G.wrist.length,HPREL,fingers:[G.finR.length,G.finL.length],ARM,CLAW,armXfer:ARM.xfer,rollers:RS.map(r=>r.list.length),pivot:PH.toArray(),static:G.static.length,slide:G.slide.length,head:G.head.length,mid:G.mid.length,fin:G.fin.length,arm:G.arm.length,loose:loose.length};done()},undefined,fail);
fetch('samples.json').then(r=>r.json()).then(d=>{SBOX=d.box;const off=new V3(...d.box.c);d.s.forEach(e=>{const M=new THREE.Matrix4().fromArray(e.m),p=newPiece(e.c,false,true),pos=new V3(),q=new THREE.Quaternion(),sc=new V3();M.decompose(pos,q,sc);p.g.position.copy(off.clone().applyMatrix4(M));p.g.quaternion.copy(q);p.home={p:p.g.position.clone(),q:q.clone()}});
  [[.65,1,'y'],[.65,-1,'r'],[-.65,1,'b'],[-.65,-1,'y']].forEach(([x,sz,col])=>[1.215,1.468,1.722].forEach(z=>{const p=newPiece(col,false,true);p.g.position.set(x,FLOOR+.019,sz*z);p.g.rotation.y=Math.PI/2;p.home={p:p.g.position.clone(),q:p.g.quaternion.clone()}}));done()}).catch(fail);

const EJX=.3;/* how far the slide runs out to spit a sample */
/* THE WRIST follows the arm: a sample (or an empty claw) points straight out along the arm, and turns to point straight down over the last
   1.3 rad before the holder; a carried specimen stays upright, clip on top (mode 2); a specimen being clipped on a bar is straight (mode 3). */
function wristLaw(a,mode){if(mode===2)return Math.PI/2-a;if(mode===3)return 0;const u=Math.max(0,Math.min(1,(a-(ARM.xfer-1.3))/1.3));return ARM.wristX*u*u*(3-2*u)}
/* ARM PLANNER: moves the arm toward angle aT and the lift toward height hT without hitting the robot. From the clearance table it finds the
   lift height the rest of the swing needs, raises the lift to it first, holds the arm back until the lift is high enough for the next bit
   of arc, and only lets the lift come down to hT over the last 0.12 rad (so the claw comes down onto the holder from above, and lifts
   straight up out of it). Returns true once the arm, lift and wrist are where they were asked to be. */
function armGo(aT,hT,dt,mode){if(MECH.hb==null)MECH.hb=0;const a=MECH.arm,d=aT-a,dir=d<0?-1:1,DL=.12;let need=0,nxt=0;
  if(CLR&&Math.abs(d)>.01){const T=CLR[mode],ci=i=>T[Math.max(0,Math.min(T.length-1,i))],i0=Math.round(a/CA),i1=Math.round((aT-dir*DL)/CA);
    if((i1-i0)*dir>=0)for(let i=i0;i!==i1+dir;i+=dir)need=Math.max(need,ci(i));
    if(Math.abs(d)>DL)nxt=Math.max(ci(Math.round((a+dir*.03)/CA)),ci(Math.round((a+dir*.09)/CA)))}
  need=Math.min(need,HMAX);nxt=Math.min(nxt,HMAX);
  prof('arm',MECH.hb>=nxt-.012?aT:a,dt);prof('hb',Math.abs(d)>.01?Math.max(hT,need):hT,dt);
  const wT=wristLaw(MECH.arm,mode);MECH.wrist+=Math.max(-14*dt,Math.min(14*dt,wT-MECH.wrist));
  return Math.abs(aT-MECH.arm)<.012&&Math.abs(hT-MECH.hb)<.008&&Math.abs(wT-MECH.wrist)<.03}
/* MOTION PROFILES: each mechanism moves like a real motor or servo: it speeds up (acc), cruises at its top speed (vmax) and slows to a
   smooth stop on its target, instead of snapping toward it. The velocity is measured from where the part really is each frame, so the
   scripted moves (the transfer, scoring, the human player grab) hand over to it and back without a jolt. */
const PROF={ext:{vmax:.65,acc:4},flip:{vmax:6,acc:35},arm:{vmax:5.5,acc:28},hb:{vmax:1.3,acc:6}},PV={},PL={},PL2={},PDT={};
function prof(k,target,dt){const c=PROF[k];let x=MECH[k],v=PL[k]!=null&&PL2[k]!=null&&PDT[k]>0?(PL[k]-PL2[k])/PDT[k]:0;/* how fast it really moved last frame */const d=target-x;
  if(Math.abs(d)<1e-4&&Math.abs(v)<c.acc*dt){MECH[k]=target;PV[k]=0;return}
  const want=Math.sign(d)*Math.min(c.vmax,Math.sqrt(2*c.acc*Math.abs(d))*.98);v+=Math.max(-c.acc*dt,Math.min(c.acc*dt,want-v));
  let nx=x+v*dt;if((target-x)*(target-nx)<0){nx=target;v=0}MECH[k]=nx;PV[k]=v}
/* ---------- state ---------- */
const R={x:0,z:0,yaw:0,vx:0,vz:0,u:0,v:0,om:0,lift:0,lh:0,held:null,asc:0,cp:0,rise:0};
let CDN=null,GO=0,CDEL=null,T=0,running=false,over=false,paused=false,cam=0,zoom=1,grabT=0,anims=[],human=[],toastT=0;
try{cam=+(localStorage.getItem('itd_cam')||0)%4}catch(x){}
function reset(){physClear();pieces.slice().forEach(p=>{if(!p.orig){scene.remove(p.g);pieces.splice(pieces.indexOf(p),1)}else{p.state='floor';p.g.position.copy(p.home.p);p.g.quaternion.copy(p.home.q)}});
  R.seq=null;R.xfer=null;R.grab=null;R.ej=null;R.inHead=null;Object.assign(R,{x:1.45*S,z:-.3*S,yaw:Math.PI/2+(S<0?Math.PI:0),vx:0,vz:0,u:0,v:0,om:0,lift:0,lh:0,held:null,asc:0,cp:0,rise:0});hold(newPiece(OWN,true));
  T=0;running=false;over=false;CDN=null;GO=0;anims=[];human=[];$('res').hidden=true;toast('Get ready · score the preloaded specimen on the '+ALLY+' chamber')}
function cdShow(n){if(!CDEL){CDEL=document.createElement('div');CDEL.style.cssText='position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:8;pointer-events:none;font:900 120px/1 Nunito,system-ui,sans-serif;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.6),0 0 40px rgba(111,211,255,.55);transition:opacity .25s';document.body.appendChild(CDEL)}if(n==null){CDEL.style.opacity='0';return}CDEL.textContent=n;CDEL.style.opacity='1'}
function hold(p){R.held=p;p.state='held'}
const holdPose=g=>{rig.updateMatrixWorld(true);holdPt.getWorldPosition(g.position);holdPt.getWorldQuaternion(g.quaternion)};/* a piece in the claw */
const clawPos=v=>{if(claw){rig.updateMatrixWorld(true);return claw.getWorldPosition(v)}const [x,z]=toWorld(0,HL);return v.set(x,FLOOR+.3,z)};
const objPos=(o,v)=>{rig.updateMatrixWorld(true);return o.getWorldPosition(v)};
const tipPos=v=>{if(headTip){rig.updateMatrixWorld(true);return headTip.getWorldPosition(v)}const [x,z]=toWorld(0,-(HL+.05));return v.set(x,FLOOR+.05,z)};

/* ---------- input ---------- */
const K={};const down=a=>codes(a).some(c=>K[c]);
addEventListener('keydown',e=>{if(paused){menuKey(e);return}
  if(e.code==='Escape'){e.preventDefault();pause(true);return}
  const a=actOf(e.code);K[e.code]=true;if(!a)return;e.preventDefault();if(e.repeat)return;
  if(!running&&!over&&/^[ifq]$/.test(a)){e.preventDefault();return}/* nothing moves before the start */
  if(a==='i')R.lift=R.lift?0:1;else if(a==='f')score();else if(a==='q')outtake();else if(a==='m')setMode(MODE==='basket'?'specimen':'basket');else if(a==='h')keysPanel(!KEYS_MIN);
  else if(a==='c'){cam=(cam+1)%4;try{localStorage.setItem('itd_cam',cam)}catch(x){}toast(['Third person','Front','Full field','Driver POV'][cam])}
  else if(a==='r'){reset()}else if(a==='zin')zoom=Math.max(.5,zoom*.85);else if(a==='zout')zoom=Math.min(2.2,zoom/.85)});
addEventListener('keyup',e=>{K[e.code]=false});addEventListener('blur',()=>{for(const k in K)K[k]=false});
$('again').addEventListener('click',reset);$('toMenu').addEventListener('click',()=>location.href='./');
/* pause menu (Esc), styled like BIOBUZZ's */
const PM=$('bbmenu');function pmItems(){return[].slice.call(PM.querySelectorAll('.bbitem'))}function pmSel(b){pmItems().forEach(x=>x.classList.toggle('sel',x===b));b&&b.focus({preventScroll:true})}
function pause(on){paused=on;PM.hidden=!on;for(const k in K)K[k]=false;if(on)pmSel(pmItems()[0])}
function pmDo(a){if(a==='resume')pause(false);else if(a==='restart'){pause(false);reset()}else if(a==='settings')location.href='./?go=settings';else if(a==='quit')location.href='./'}
PM.addEventListener('click',e=>{const b=e.target.closest('.bbitem');if(b)pmDo(b.dataset.act)});PM.addEventListener('mouseover',e=>{const b=e.target.closest('.bbitem');if(b)pmSel(b)});
function menuKey(e){const L=pmItems(),i=L.indexOf(PM.querySelector('.bbitem.sel'));if(e.key==='Escape'){e.preventDefault();pause(false)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();pmSel(L[(i+(e.key==='ArrowDown'?1:L.length-1))%L.length])}else if(e.key==='Enter'&&i>=0){e.preventDefault();pmDo(L[i].dataset.act)}}

/* ---------- helpers ---------- */
const fwd=y=>[-Math.sin(y),-Math.cos(y)];
function toLocal(x,z){const dx=x-R.x,dz=z-R.z,c=Math.cos(R.yaw),s=Math.sin(R.yaw);return[dx*c-dz*s,dx*s+dz*c]}
function toWorld(lx,lz){const c=Math.cos(R.yaw),s=Math.sin(R.yaw);return[R.x+lx*c+lz*s,R.z-lx*s+lz*c]}
/* BIOBUZZ's drivetrain: wheel positions (m, robot frame: forward, right), roller directions, wheel radius, top wheel speed */
const WPOS=[[-.1525,-.169],[-.1525,.168],[.1525,-.169],[.1525,.168]],RAT=[1,-1,-1,1],RAD=.052,WMAXR=312*2*Math.PI/60,VMAX=RAD*WMAXR,OMAX=RAD*WMAXR/(.1525+.169),
  STRAFE=.72,ACC={u:4.2,v:3,om:16};/* 312 rpm motors (1.7 m/s, 5.3 rad/s); mecanum rollers slip sideways, so strafing gets 72% of the speed and less grip */
function wheelRate(k,u,v,om){return-(u+RAT[k]*v+om*(WPOS[k][1]+RAT[k]*WPOS[k][0]))/RAD}
let UC={d:1,t:1};try{const sv=JSON.parse(localStorage.getItem('bb_cfg')||'null');if(sv&&sv.d>=.1&&sv.d<=1&&sv.t>=.1&&sv.t<=1)UC=sv}catch(x){}/* the Drive / Turn speed sliders */
function F0(r){const f=fwd(r.yaw),rt=[Math.cos(r.yaw),-Math.sin(r.yaw)];return{vx:f[0]*r.u+rt[0]*r.v,vz:f[1]*r.u+rt[1]*r.v}}
/* COLLISIONS like BIOBUZZ: the robot is pushed out of the walls and field parts instead of being stopped dead, so it slides along them */
function collide(){for(let it=0;it<3;it++){const c=Math.cos(R.yaw),s=Math.sin(R.yaw);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){if(Math.abs(i)<2&&Math.abs(j)<2)continue;const lx=HW*i/2,lz=HL*j/2,px=R.x+lx*c+lz*s,pz=R.z-lx*s+lz*c;
    if(px>WALL)R.x-=px-WALL;else if(px<-WALL)R.x-=px+WALL;if(pz>WALL)R.z-=pz-WALL;else if(pz<-WALL)R.z-=pz+WALL;
    for(const o of OBST)if(px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1){const d=[px-o.x0,o.x1-px,pz-o.z0,o.z1-pz],m=Math.min(...d);if(m===d[0])R.x-=d[0];else if(m===d[1])R.x+=d[1];else if(m===d[2])R.z-=d[2];else R.z+=d[3]}}
  for(const o of OBST)for(const [ox,oz] of [[o.x0,o.z0],[o.x1,o.z0],[o.x0,o.z1],[o.x1,o.z1]]){const dx=ox-R.x,dz=oz-R.z,lx=dx*c-dz*s,lz=dx*s+dz*c,px=HW-Math.abs(lx),pz=HL-Math.abs(lz);
    if(px>0&&pz>0){if(px<pz){const m=-Math.sign(lx)*px;R.x+=m*c;R.z-=m*s}else{const m=-Math.sign(lz)*pz;R.x+=m*s;R.z+=m*c}}}}}
function blocked(x,z,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){if(Math.abs(i)<2&&Math.abs(j)<2)continue;const lx=HW*i/2,lz=HL*j/2,px=x+lx*c+lz*s,pz=z-lx*s+lz*c;if(Math.abs(px)>WALL||Math.abs(pz)>WALL)return true;for(const o of OBST)if(px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1)return true}
  for(const o of OBST)for(const [ox,oz] of [[o.x0,o.z0],[o.x1,o.z0],[o.x0,o.z1],[o.x1,o.z1]]){const dx=ox-x,dz=oz-z;if(Math.abs(dx*c-dz*s)<HW&&Math.abs(dx*s+dz*c)<HL)return true}return false}
function toast(t){const el=$('toast');el.textContent=t;el.classList.toggle('on',!!t);toastT=2.4}
function fly(p,to,q,dur,then,drop){anims.push({p,from:p.g.position.clone(),to,q,t:0,dur,then,drop})}/* drop: falls straight (gravity) instead of an arc */
/* BASKETS are scored with the back of the robot only: the arm flips back as far as it has to (like the specimen swing, but backwards) to put
   the claw over the middle of the basket, high enough to clear the rim. Works out the arm angle and lift height, or why it can't. */
function basketPlan(){const hi=R.lift===1,f=fwd(R.yaw),bx=BASKET.x-R.x,bz=BASKET.z-R.z,D=-(bx*f[0]+bz*f[1]),L=Math.abs(bx*f[1]-bz*f[0]);
  if(Math.hypot(bx,bz)>1.2)return{why:'far'};if(D<=0)return{why:'front'};if(L>.12)return{why:'line'};
  /* ICE's basket pose: lift up, arm pointing up and back at about 45 degrees (ARM.basket), the claw CLAW.bb behind the robot's centre */
  if(D-CLAW.bb>.15)return{why:'closer'};if(CLAW.bb-D>.15)return{why:'back'};/* the claw has to be over the basket's 26 cm opening */
  const need=(hi?BASKET.high:BASKET.low)+.083+.03-(FLOOR+CLAW.bh);if(need>HMAX)return{why:'lift'};return{arm:ARM.basket,h:hi?HMAX:Math.max(0,need),hi}}
function atChamber(){const x=S*R.x,c=S*CHAMBER.x,f=R.lift===1?CLAW.fHi:CLAW.fLo;return x-c>f-.12&&x-c<f+.14&&Math.abs(R.z)<CHAMBER.z+.05&&S*fwd(R.yaw)[0]<-.6}/* face the submersible (intake toward the samples): the arm swings over the top and clips the specimen on the bar in front */
function atRung(){const ext=Math.abs(Math.cos(R.yaw))*HL+Math.abs(Math.sin(R.yaw))*HW,gap=Math.abs(R.z)-RUNG.z-ext;return Math.abs(R.x)<RUNG.x-.05&&gap>-.02&&gap<.16}

/* ---------- actions ---------- */
function score(){const p=R.held;if(over||!running)return;if(!p){toast('Nothing to score: hold '+lab('shift')+' in front of a sample');return}if(R.lh>.05&&R.lh<.95){toast('Wait for the lift');return}
  if(R.seq||R.ej)return;if(R.inHead){toast('Launch it out first ('+lab('q')+')');return}
  if(!p.spec&&Math.hypot(R.x-BASKET.x,R.z-BASKET.z)<1.2){const B=basketPlan();if(B.arm!=null){R.seq={t:0,kind:'basket',p,arm:B.arm,h:B.h,hi:B.hi};return}
    toast({front:'Turn around: baskets are scored with the back of the robot',line:'Line the back of the robot up with the basket',closer:'Back up closer to the basket',lift:'Raise the lift ('+lab('i')+')',back:'Too close: drive forward a little',far:''}[B.why]||'Back up to the basket');return}
  if(p.spec&&atChamber()){R.seq={t:0,kind:'chamber',p};return}
  toast(p.spec?'Specimens go on the '+ALLY+' chamber bars: drive up to the submersible intake first, '+lab('i')+' for the high bar':Math.hypot(R.x-BASKET.x,R.z-BASKET.z)<1?'Back up closer: the claw has to be over the basket':'Samples go in the baskets in the '+ALLY+' corner: back up to them ('+lab('i')+' raises the lift for the high basket)')}
/* the moment the claw lets go (called by the scoring sequence once the arm is over the basket / bar) */
/* specimens on a bar don't overlap: each takes its width (4.2 cm along the bar), and a new one slides along the bar to the nearest free spot */
function barSpot(hi,z0){const lo=-CHAMBER.z+.05,hiZ=CHAMBER.z-.05,taken=pieces.filter(q=>q.barZ!=null&&q.barHi===hi&&(q.state==='flying'||q.state===(hi?'cHigh':'cLow'))).map(q=>q.barZ),free=z=>taken.every(t=>Math.abs(t-z)>=.042);
  z0=Math.max(lo,Math.min(hiZ,z0));for(let k=0;k<=140;k++)for(const z of k?[z0+k*.005,z0-k*.005]:[z0])if(z>=lo&&z<=hiZ&&free(z))return z;return z0}
/* BASKET PHYSICS (cannon.js): the baskets of your alliance are solid (a floor and four walls, 26 cm square, from the field CAD) and a
   sample the claw lets go of is a real 3.8 x 3.8 x 8.9 cm box under gravity: it falls, tumbles in, bumps the walls and the samples already
   there and settles, so nothing can pass through anything. It scores once it comes to rest inside the basket; one that bounces out drops
   to the floor as a normal sample. */
let PW=null;const PB=[];
function physInit(){if(PW||!window.CANNON)return PW;PW=new CANNON.World();PW.gravity.set(0,-9.81,0);PW.broadphase=new CANNON.NaiveBroadphase();PW.solver.iterations=14;PW.allowSleep=true;
  PW.defaultContactMaterial.friction=.45;PW.defaultContactMaterial.restitution=.08;PW.broadphase=new CANNON.SAPBroadphase(PW);physWorldExtras();
  for(const cy of [BASKET.low,BASKET.high]){const bot=cy-.083,H=.167,W=.124,t=.008,bx=BASKET.x,bz=BASKET.z,add=(hx,hy,hz,x,y,z)=>{const b=new CANNON.Body({mass:0});b.addShape(new CANNON.Box(new CANNON.Vec3(hx,hy,hz)));b.position.set(x,y,z);PW.addBody(b)};
    add(W+t,t,W+t,bx,bot-t,bz);add(t,H/2,W+2*t,bx-W-t,bot+H/2,bz);add(t,H/2,W+2*t,bx+W+t,bot+H/2,bz);add(W+2*t,H/2,t,bx,bot+H/2,bz-W-t);add(W+2*t,H/2,t,bx,bot+H/2,bz+W+t)}
  return PW}
/* FLOOR PHYSICS: every sample on the floor is a real box in the same physics world (ground, field walls, the basket corner poles), and the
   robot is a solid moving body: driving into samples shoves them with real momentum, they slide, tumble and push each other. Samples
   resting untouched sleep (cost nothing) until something hits them. A piece the robot picks up leaves the world; one put down joins it. */
let RB=null;
function physWorldExtras(){const add=(hx,hy,hz,x,y,z)=>{const b=new CANNON.Body({mass:0});b.addShape(new CANNON.Box(new CANNON.Vec3(hx,hy,hz)));b.position.set(x,y,z);PW.addBody(b)};
  const gnd=new CANNON.Body({mass:0});gnd.addShape(new CANNON.Plane());gnd.quaternion.setFromAxisAngle(new CANNON.Vec3(1,0,0),-Math.PI/2);gnd.position.set(0,FLOOR,0);PW.addBody(gnd);
  add(.1,.15,WALL+.2,WALL+.1,FLOOR+.15,0);add(.1,.15,WALL+.2,-WALL-.1,FLOOR+.15,0);add(WALL+.2,.15,.1,0,FLOOR+.15,WALL+.1);add(WALL+.2,.15,.1,0,FLOOR+.15,-WALL-.1);
  BOATS.forEach(o=>add((o.x1-o.x0)/2,.15,(o.z1-o.z0)/2,(o.x0+o.x1)/2,FLOOR+.15,(o.z0+o.z1)/2));
  RB=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC});RB.allowSleep=false;/* never sleeps, so it always wakes what it hits */RB.addShape(new CANNON.Box(new CANNON.Vec3(HW,.2,HL)));PW.addBody(RB)}
function pieceBody(p,sleep){const b=new CANNON.Body({mass:.06,linearDamping:.25,angularDamping:.3});b.addShape(new CANNON.Box(new CANNON.Vec3(.01905,.01905,.0445)));const g=p.g;
  b.position.set(g.position.x,Math.max(FLOOR+.0191,g.position.y),g.position.z);b.quaternion.set(g.quaternion.x,g.quaternion.y,g.quaternion.z,g.quaternion.w);b.allowSleep=true;b.sleepSpeedLimit=.04;b.sleepTimeLimit=.4;PW.addBody(b);if(p.launchV){b.velocity.set(...p.launchV);b.angularVelocity.set((Math.random()-.5)*8,(Math.random()-.5)*4,(Math.random()-.5)*8);p.launchV=null}else if(sleep)b.sleep();p.body=b;return b}
function physDrop(p){if(!physInit())return false;const b=new CANNON.Body({mass:.06,linearDamping:.05,angularDamping:.1});b.addShape(new CANNON.Box(new CANNON.Vec3(.01905,.01905,.0445)));
  const g=p.g;b.position.set(g.position.x,g.position.y,g.position.z);b.quaternion.set(g.quaternion.x,g.quaternion.y,g.quaternion.z,g.quaternion.w);b.allowSleep=true;b.sleepSpeedLimit=.04;b.sleepTimeLimit=.35;
  if(p.body)PW.remove(p.body);PW.addBody(b);p.body=b;p.state='falling';p.ft=0;PB.push(p);return true}
function physStep(dt){if(!physInit())return;
  /* the robot body follows the robot (its velocity too, so what it hits gets its momentum) */
  RB.position.set(R.x,FLOOR+R.rise+.2,R.z);RB.quaternion.setFromAxisAngle(new CANNON.Vec3(0,1,0),R.yaw);RB.velocity.set(R.vx||0,0,R.vz||0);RB.angularVelocity.set(0,R.om||0,0);
  /* pieces join the world when they are on the floor and leave it when picked up */
  for(const p of pieces){const on=p.state==='floor'||p.state==='falling'||p.state==='bHigh'||p.state==='bLow';if(on&&!p.body)pieceBody(p,!p.moved);else if(!on&&p.body){PW.remove(p.body);p.body=null;const i=PB.indexOf(p);if(i>=0)PB.splice(i,1)}if(!on)p.moved=true}
  /* cannon.js never lets a moving robot body wake a resting box (it would pass straight through), so wake the ones the robot is about to reach */
  {const rr=Math.hypot(HW,HL)+.15;for(const p of pieces){const b=p.body;if(b&&b.sleepState===CANNON.Body.SLEEPING&&Math.hypot(b.position.x-R.x,b.position.z-R.z)<rr)b.wakeUp()}}
  PW.step(1/120,dt,6);
  /* a launched alliance sample that comes to rest in the observation zone goes to the human player, like one dropped there */
  for(const p of pieces.slice())if(p.launched!=null&&p.body&&p.state==='floor'){p.launched+=dt;const b=p.body;if(b.sleepState===CANNON.Body.SLEEPING||p.launched>3||(p.launched>.5&&b.velocity.length()<.05)){p.launched=null;
    if(!p.spec&&p.color===OWN&&inObs(b.position.x,b.position.z)){human.push({t:2,z:b.position.z});PW.remove(b);p.body=null;scene.remove(p.g);pieces.splice(pieces.indexOf(p),1);toast('The human player is clipping it into a specimen\u2026')}}}
  for(const p of pieces)if(p.body&&p.state==='floor'&&p.body.sleepState!==CANNON.Body.SLEEPING){const b=p.body,g=p.g;g.position.set(b.position.x,b.position.y,b.position.z);g.quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w)}
  for(let i=PB.length-1;i>=0;i--){const p=PB[i],b=p.body,g=p.g;g.position.set(b.position.x,b.position.y,b.position.z);g.quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);
    if(p.state!=='falling')continue;p.ft+=dt;const hi=p.bk===2,bot=(hi?BASKET.high:BASKET.low)-.083;
    if(b.position.y<bot-.06||p.ft>4){/* bounced out: it carries on to the floor as a normal sample */PW.remove(b);p.body=null;PB.splice(i,1);p.state='floor';p.wake=1;
      g.position.set(Math.max(-WALL+.05,Math.min(WALL-.05,b.position.x)),FLOOR+.019,Math.max(-WALL+.05,Math.min(WALL-.05,b.position.z)));g.quaternion.setFromEuler(new THREE.Euler(0,Math.random()*Math.PI*2,0));toast('It missed the basket');SND.miss();continue}
    if(b.sleepState===CANNON.Body.SLEEPING||p.ft>2.5){if(Math.abs(b.position.x-BASKET.x)<.135&&Math.abs(b.position.z-BASKET.z)<.135&&b.position.y>bot-.02){p.state=hi?'bHigh':'bLow';toast((hi?'High':'Low')+' basket +'+(hi?PTS.bHigh:PTS.bLow));cheer(hi?PTS.bHigh:PTS.bLow,new V3(BASKET.x,(hi?BASKET.high:BASKET.low)+.1,BASKET.z))}}}}
function physClear(){if(!PW)return;pieces.forEach(p=>{if(p.body)PW.remove(p.body);p.body=null;p.moved=false});PB.length=0}
function release(kind,p){
  if(kind==='basket'){const hi=R.lift===1;R.held=null;p.state='flying';/* the claw opens: it drops straight down into the basket (a little toward its middle) */
    p.bk=hi?2:1;if(physDrop(p))return;/* the claw opens and it falls in for real (BASKET PHYSICS); it scores once it settles in the basket */
    /* (no physics engine: it lands wherever it falls in the basket, on top of the ones already there) */
    const bot=(hi?BASKET.high:BASKET.low)-.083,tx=BASKET.x+(Math.random()-.5)*.15,tz=BASKET.z+(Math.random()-.5)*.15;let y=bot+.019;
    pieces.forEach(q=>{if(q!==p&&(q.state===(hi?'bHigh':'bLow')||(q.state==='flying'&&q.bk===(hi?2:1)))&&Math.hypot(q.to?q.to.x-tx:q.g.position.x-tx,q.to?q.to.z-tz:q.g.position.z-tz)<.075)y=Math.max(y,(q.to?q.to.y:q.g.position.y)+.034)});
    p.to=new V3(tx,Math.min(y,bot+.16),tz);
    fly(p,p.to.clone(),new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random()-.5)*.5,Math.random()*Math.PI*2,(Math.random()-.5)*.5)),.3,()=>{p.state=hi?'bHigh':'bLow'},true);toast((hi?'High':'Low')+' basket +'+(hi?PTS.bHigh:PTS.bLow));cheer(hi?PTS.bHigh:PTS.bLow,new V3(BASKET.x,(hi?BASKET.high:BASKET.low)+.1,BASKET.z));return}
  if(kind==='chamber'){const hi=R.lift===1;R.held=null;p.state='flying';
    /* it hangs from the bar by its clip, like the real thing: the clip's hook rises out of the sample's top end, curls over the bar (along z)
       and down the far side; the bar sits in the hook's 2.6 cm opening (from the clip's CAD profile: 6.15 cm past the sample's end, 3.15 cm
       toward the open side) and the sample hangs straight down below it, on the robot's side */
    const X=new V3(0,0,-S),Y=new V3(S,0,0),Z=new V3(0,-1,0),q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z)),
      hook=new V3(0,-.0315,-.0615).applyQuaternion(q),bz=barSpot(hi,p.g.position.z),bar=new V3(CHAMBER.x,hi?CHAMBER.high:CHAMBER.low,bz);p.barHi=hi;p.barZ=bz;
    fly(p,bar.sub(hook),q,.22,()=>{p.state=hi?'cHigh':'cLow'},true);toast((hi?'High':'Low')+' chamber +'+(hi?PTS.cHigh:PTS.cLow));cheer(hi?PTS.cHigh:PTS.cLow,new V3(CHAMBER.x,(hi?CHAMBER.high:CHAMBER.low)+.05,bz));return}}
/* MODES: in BASKET mode an alliance-colour sample you intake stays in the intake (it's no use in a basket), and in SPECIMEN mode a yellow
   one does: Q launches it straight back out. Anything else goes up to the claw as usual. M switches modes. */
let MODE='basket';try{if(localStorage.getItem('itd_mode')==='specimen')MODE='specimen'}catch(x){}
function setMode(m){MODE=m;try{localStorage.setItem('itd_mode',m)}catch(x){}hudStatus();toast((m==='basket'?'Basket':'Specimen')+' mode: '+(m==='basket'?ALLY+' samples':'yellow samples')+' stay in the intake')}
const keepInIntake=p=>MODE==='basket'?p.color===OWN:p.color==='y';
/* OUTTAKE (Q): the intake handoff in reverse. A sample in the claw goes back down into the holder, the head takes it, the slide runs out
   with the head facing straight ahead (not down at the floor) and the rollers spit it out across the field. A sample kept in the
   intake is launched straight away. A specimen is just let go of. */
function outtake(){if(over||!running||R.seq||R.xfer||R.grab||R.ej)return;
  if(R.inHead){const p=R.inHead.p;R.inHead=null;R.ej={p,t:0,ph:'out',head:true};return}
  const p=R.held;if(!p)return;if(p.spec){drop();return}R.held=null;p.state='transfer';R.ej={p,t:0,ph:'down'}}
function launch(p){const m=new V3();headTip.getWorldPosition(m);const F=fwd(R.yaw);p.g.position.set(m.x+F[0]*.05,Math.max(FLOOR+.03,m.y),m.z+F[1]*.05);p.g.rotation.set(0,R.yaw+Math.PI/2,0);p.state='floor';p.moved=true;p.wake=1;p.launched=0;
  p.launchV=[F[0]*2.6+(R.vx||0),.9,F[1]*2.6+(R.vz||0)];/* the rollers fire it out at 2.6 m/s */toast('Launched');
  if(!window.CANNON){const [x,z]=toWorld(0,-(HL+.5));p.g.position.set(Math.max(-WALL+.05,Math.min(WALL-.05,x)),FLOOR+.019,Math.max(-WALL+.05,Math.min(WALL-.05,z)));p.launchV=null}}
function drop(){const p=R.held;if(!p)return;R.held=null;p.wake=1;const [x,z]=toWorld(0,-(HL+.07));p.state='floor';p.g.position.set(Math.max(-WALL+.05,Math.min(WALL-.05,x)),FLOOR+.019,Math.max(-WALL+.05,Math.min(WALL-.05,z)));p.g.quaternion.setFromEuler(new THREE.Euler(0,R.yaw+Math.PI/2,0));
  if(!p.spec&&p.color===OWN&&inObs(p.g.position.x,p.g.position.z)){human.push({t:2,z:p.g.position.z});scene.remove(p.g);pieces.splice(pieces.indexOf(p),1);toast('The human player is clipping it into a specimen…')}else if(!p.spec&&p.color!==OPP&&inNet(p.g.position.x,p.g.position.z))toast('Net zone +'+PTS.net)}
const LAB={ShiftLeft:'Shift',ShiftRight:'R-Shift',Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};const lab=a=>{const c=codes(a)[0];return LAB[c]||c.replace(/^Key|^Digit/,'')};

/* ---------- the match ---------- */
function points(){const b={net:0,bLow:0,bHigh:0,cLow:0,cHigh:0};pieces.forEach(p=>{if(p.state==='floor'&&!p.spec&&p.color!==OPP&&inNet(p.g.position.x,p.g.position.z))b.net++;else if(b[p.state]!=null)b[p.state]++});
  const asc=PTS.asc[R.asc],park=!R.asc&&inObs(R.x,R.z)?PTS.park:0;return{b,asc,park,tot:b.net*PTS.net+b.bLow*PTS.bLow+b.bHigh*PTS.bHigh+b.cLow*PTS.cLow+b.cHigh*PTS.cHigh+asc+park}}
function finish(){over=true;running=false;SND.end();if(R.held)drop();const P=points(),b=P.b;$(S>0?'resRed':'resBlue').textContent=P.tot;$(S>0?'resBlue':'resRed').textContent=0;const mine=$(S>0?'winR':'winB'),theirs=$(S>0?'winB':'winR');mine.hidden=false;mine.textContent=P.tot>0?'WINNER':'TIE';theirs.hidden=P.tot>0;theirs.textContent='TIE';
  $('resTbl').innerHTML=[['Net zone samples',b.net,PTS.net],['Low basket',b.bLow,PTS.bLow],['High basket',b.bHigh,PTS.bHigh],['Low chamber',b.cLow,PTS.cLow],['High chamber',b.cHigh,PTS.cHigh]].map(r=>'<tr><td>'+r[0]+' &times; '+r[1]+'</td><td>'+r[1]*r[2]+'</td></tr>').join('')+'<tr><td>'+(R.asc?'Ascent level '+R.asc:P.park?'Parked in the observation zone':'No ascent or park')+'</td><td>'+(P.asc+P.park)+'</td></tr>';
  $('res').hidden=false;try{$('again').focus()}catch(x){}
  if(window.itdLbAfterMatch)itdLbAfterMatch(P.tot)/* a top-10 score asks for a name (itd/lb.js) */}
addEventListener('keydown',e=>{if(!$('res').hidden&&actOf(e.code)==='r'){e.preventDefault();reset()}});

function step(dt){
  /* THE START: a 3-2-1 countdown, then the clock starts by itself (it used to wait for the first drive key). Nothing on the robot moves
     until it does. It waits while the pause menu is open (step() doesn't run then). */
  if(!running&&!over){CDN=(CDN==null?3:CDN)-dt;if(CDN<=0){CDN=null;running=true;GO=.7;SND.start()}}if(GO>0)GO-=dt;cdShow(CDN!=null?String(Math.max(1,Math.ceil(CDN))):GO>0?'GO!':null);
  if(running){T+=dt;if(T>=150){T=150;finish()}}
  R.lh+=Math.sign(R.lift-R.lh)*Math.min(Math.abs(R.lift-R.lh),dt/.8);
  /* ascent: hold the ramp key (T) next to a rung */
  if(running&&!over&&down('t')&&atRung()){R.cp+=dt;if(R.asc<1&&R.cp>.5){R.asc=1;toast('Ascent level 1 +3');cheer(3,new V3(R.x,.5,R.z))}
    if(R.asc<2&&R.cp>2.5){if(T>=120){R.asc=2;toast('Ascent level 2 +15');cheer(15,new V3(R.x,.6,R.z))}else if(R.cp<2.6)toast('Levels 2 and 3 are for the end game (last 30 s)')}
    if(R.asc===2&&R.cp>5){if(R.lift===1&&R.lh>.95){R.asc=3;toast('Ascent level 3 +30');cheer(30,new V3(R.x,.8,R.z))}else if(R.cp<5.1)toast('Raise the lift ('+lab('i')+') to reach the high rung for level 3')}}
  else if(R.asc<2)R.cp=Math.min(R.cp,R.asc?.5:0);
  R.rise+=([0,0,.42,.82][R.asc]-R.rise)*Math.min(1,dt*2.5);
  /* DRIVING: mecanum on 312 rpm motors and 104 mm wheels, like a real FTC drivetrain: 1.7 m/s and 5.3 rad/s flat out, strafing at 72%
     (the rollers slip), scaled by the Drive / Turn speed sliders. No mix of driving, strafing and turning may ask a wheel for more than
     312 rpm: the whole command is scaled down together, like a real motor controller. The robot speeds up and slows down at a real
     robot's rate (ACC: 4.2 m/s^2 forward, 3 sideways, 16 rad/s^2 turning) and moves in steps of at most 3 cm, each followed by its
     collisions. Robot-centric in the robot cameras; in the full-field and driver cameras forward is away from your drivers. */
  const can=running&&!over&&R.asc<2,ax=can?(down('w')-down('s')):0,ay=can?(down('d')-down('a')):0,at=can?(down('j')-down('l')):0;
  const f=fwd(R.yaw),rt=[Math.cos(R.yaw),-Math.sin(R.yaw)];
  let uT=ax*VMAX*UC.d,vT=ay*VMAX*STRAFE*UC.d,oT=at*OMAX*UC.t;
  if(cam===1){uT=-uT;vT=-vT}/* front camera: the controls flip, like BIOBUZZ */
  if(cam>=2){const wx=-S*uT,wz=-S*vT/STRAFE;uT=wx*f[0]+wz*f[1];vT=(wx*rt[0]+wz*rt[1])*STRAFE}/* field-centric: the sideways part of any direction is the robot's strafe */
  if(over){uT=vT=oT=0}
  let wmx=0;for(let k2=0;k2<4;k2++)wmx=Math.max(wmx,Math.abs(wheelRate(k2,uT,vT,oT)));if(wmx>WMAXR){const sc2=WMAXR/wmx;uT*=sc2;vT*=sc2;oT*=sc2}
  const lim=(c,t,a)=>c+Math.max(-a*dt,Math.min(a*dt,t-c));R.u=lim(R.u,uT,ACC.u);R.v=lim(R.v,vT,ACC.v);R.om=lim(R.om,oT,ACC.om);
  if(Math.abs(R.u)+Math.abs(R.v)>.01&&R.asc===1){R.asc=0;R.cp=0}
  const n=Math.max(1,Math.ceil((Math.hypot(R.u,R.v)*dt+Math.abs(R.om)*dt*.3)/.03)),h=dt/n;
  for(let i=0;i<n;i++){R.yaw+=R.om*h;const F=fwd(R.yaw),RT=[Math.cos(R.yaw),-Math.sin(R.yaw)];R.x+=(F[0]*R.u+RT[0]*R.v)*h;R.z+=(F[1]*R.u+RT[1]*R.v)*h;collide()}
  R.vx=F0(R).vx;R.vz=F0(R).vz;
  /* pieces on the floor are pushed out of the robot */
  if(!PW)pieces.forEach(p=>{if(p.state!=='floor')return;const g=p.g.position;if(g.y>.15)return;let [lx,lz]=toLocal(g.x,g.z);const mx=HW+.025,mz=HL+.025;if(Math.abs(lx)>=mx||Math.abs(lz)>=mz)return;
    if(mx-Math.abs(lx)<mz-Math.abs(lz))lx=Math.sign(lx||1)*mx;else lz=Math.sign(lz||1)*mz;const w=toWorld(lx,lz);g.x=Math.max(-WALL+.03,Math.min(WALL-.03,w[0]));g.z=Math.max(-WALL+.03,Math.min(WALL-.03,w[1]));p.wake=1});
  if(!PW)pieceCollide(dt);
  /* intake: hold the intake key to reach out and grab the nearest piece in front */
  /* taking a specimen from the human player: back up to it and press intake; the arm swings straight back and the claw closes on it */
  let hpSp=null;if(running&&!over&&down('shift')&&!R.held&&!R.xfer&&!R.grab&&!R.ej&&!R.inHead&&R.asc<2){const [cx,cz]=toWorld(HPREL.p.x,HPREL.p.z);hpSp=pieces.find(p=>p.state==='hp'&&Math.hypot(p.g.position.x-cx,p.g.position.z-cz)<.14);
    if(hpSp){R.grab={p:hpSp,t:0,c:0};hpSp.state='transfer'}}
  const intake=running&&!over&&down('shift')&&!R.held&&!R.xfer&&!R.grab&&!R.ej&&!R.inHead&&R.asc<2;let extT=0;
  if(intake){let best=null,bd=9,near=null;const F2=fwd(R.yaw);pieces.forEach(p=>{if(p.state!=='floor'||p.spec)return;/* specimens only come from the human player, never off the floor */const [lx,lz]=toLocal(p.g.position.x,p.g.position.z);if(!(lz<-(HL-.03)&&lz>-(HL+.45)))return;
      /* NOT touch-it-own-it: the head's mouth is 8.4 cm wide, so a sample only goes in lengthwise (its long side within 25 degrees of the
         robot's heading) and centred under the head (within 3.5 cm); anything else just gets pushed */
      _q.set(0,0,1).applyQuaternion(p.g.quaternion);const k=Math.hypot(_q.x,_q.z),al=k>.5?Math.abs(_q.x*F2[0]+_q.z*F2[1])/k:0;
      if(Math.abs(lx)<.17&&!near)near=p;if(Math.abs(lx)<.035&&al>.906){const d=-lz+(p.color===OPP?5:0);if(d<bd){bd=d;best=p}}});
    if(!best&&near&&toastT<=0)toast('Line up: the sample has to be straight in front of the intake, lengthwise');if(best&&best.color===OPP)bd-=5;
    extT=best?Math.max(EXTCLR,Math.min(.4,bd-TIPF)):.25;
    if(best){if(best.color===OPP){grabT=0;if(toastT<=0)toast("That's a "+OPPN+" sample: "+ALLY+" can only take yellow and "+ALLY)}else if((grabT+=dt)>.65&&MECH.ext>extT-.03&&Math.abs(MECH.flip-FLIP)<.15)/* the tubing needs a moment to pull it up */{if(keepInIntake(best)){R.inHead={p:best,t:0};best.state='transfer';grabT=0;toast('Kept in the intake ('+(MODE==='basket'?'basket':'specimen')+' mode): '+lab('q')+' launches it out')}else{R.xfer={p:best,t:0};best.state='transfer';}grabT=0;if(R.xfer)toast(best.spec?'Got a specimen':best.color==='y'?'Got a yellow sample':'Got a '+ALLY+' sample')}}else grabT=0}else grabT=0;
  /* ---------- THE MECHANISMS ---------- */
  const sm=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)},X=R.xfer,E=R.ej,Q=R.seq,Gb=R.grab;
  /* INTAKE SLIDE AND HEAD. They are interlocked like the real robot's: the head only tips down once the slide is out past the chassis
     (EXTCLR), and the slide only comes all the way in once the head is back up. */
  {let extGoal=intake?extT:E&&E.ph==='out'?EJX:0;if(MECH.flip>.15)extGoal=Math.max(extGoal,EXTCLR);
   prof('ext',extGoal,dt);prof('flip',intake&&MECH.ext>EXTCLR-.02?FLIP:0,dt)}
  /* the transfer's intake half (seconds): the tubing pulls the sample up into the head (0-.3), the head turns back up while the slide comes
     in as far as the chassis (.3-.6), the slide comes all the way in (.6-.8), the rollers push the sample into the holder (.8-.97) */
  if(X){X.t+=dt;const t=X.t;if(X.e0==null){X.e0=MECH.ext;X.f0=MECH.flip}const keep=Math.min(X.e0,EXTCLR);
    MECH.flip=X.f0*(1-sm(t,.3,.6));MECH.ext=X.e0-(X.e0-keep)*sm(t,.3,.6)-keep*sm(t,.6,.8);if(t>=.97)X.inTray=true}
  /* THE ARM, LIFT AND WRIST: what they should be doing now (angle aT, lift height hT, and what the claw carries), then armGo() plans it.
     - scoring: the planned basket pose, or the bar pose (then the lift pops up to catch the bar)
     - the human player's specimen: straight up behind the robot
     - the transfer / giving a sample back: down onto the holder
     - carrying: the CAD pose, or with the lift up ICE's preset (basket pose for a sample, level over the robot for a specimen)
     - empty: waiting just above the holder, ready for the next sample */
  const held=R.held&&R.held.state==='held'?R.held:null,spec=!!(held&&held.spec);let aT,hT,mode,pop=0;
  if(Q&&Q.hi==null)Q.hi=R.lift===1;
  if(Q&&Q.kind==='basket'){aT=Q.arm;hT=Q.h;mode=1}
  else if(Q){aT=Q.hi?ARM.cHi:ARM.cLo;hT=Q.hi?CLAW.hHi:CLAW.hLo;mode=3}
  else if(Gb){aT=ARM.wall;hT=0;mode=0}
  else if(X){aT=ARM.xfer;hT=X.inTray?0:READYH;mode=0}
  else if(E&&E.ph==='down'){aT=ARM.xfer;hT=0;mode=1}
  else if(held){mode=spec?2:1;aT=R.lift===1?(spec?ARM.cHi:ARM.basket):ARM.rest;hT=R.lh*(spec?CLAW.hHi:HMAX)}
  else{mode=0;aT=ARM.xfer;hT=Math.max(READYH,R.lh*HMAX)}
  const there=armGo(aT,hT,dt,mode);if(window.ITD)ITD.dbg={aT,hT,mode};/* for tests */
  if(Q){Q.t+=dt;
    if(Q.kind==='basket'){if(there&&!Q.done&&(Q.w=(Q.w||0)+dt)>.15){Q.done=true;release('basket',Q.p)}}/* over the basket: the claw opens */
    else{if(there||Q.pt!=null){Q.pt=(Q.pt||0)+dt;if(Q.pt>.16&&!Q.done){Q.done=true;release('chamber',Q.p)}}pop=Q.pt!=null?POP*sm(Q.pt,0,.14)*(1-sm(Q.pt,.3,.5)):0}/* under the bar: pop up, let go */
    if(Q.done&&(Q.t2=(Q.t2||0)+dt)>.4||(!Q.done&&Q.t>8))R.seq=null}
  if(Gb){Gb.t+=dt;if(there&&(Gb.c+=dt)>.18&&Gb.p.state==='transfer'){hold(Gb.p);toast('Got the specimen');R.grab=null}else if(Gb.t>6){Gb.p.state='hp';R.grab=null}}
  if(X&&X.inTray&&there&&(X.c=(X.c||0)+dt)>.16){hold(X.p);R.xfer=null;SND.grab()}/* the claw has closed on the sample in the holder: it's carried from here */
  /* THE OUTTAKE, the transfer in reverse: the arm puts the sample back down in the holder and the claw lets go ('down'), the head takes it
     ('feed'), the slide runs out with the head straight ahead and the rollers spit it out ('out'). A sample kept in the intake starts at 'out'. */
  if(E){E.t+=dt;if(E.ph==='down'){if(there&&(E.c=(E.c||0)+dt)>.16){E.ph='feed';E.f=0}}else if(E.ph==='feed'){if((E.f+=dt)>.3)E.ph='out'}
    else if(MECH.ext>EJX-.015){E.o=(E.o||0)+dt;if(E.o>.08&&!E.out){E.out=true;launch(E.p);SND.out()}if(E.o>.25)R.ej=null}if(E.t>8)R.ej=null}
  /* the claw: open when empty, closes on the sample in the holder / the human player's specimen, stays shut while carrying, opens to let go */
  {const cT=E?(E.ph==='down'&&!(E.c>0)?0:1):X?(X.c>0?0:1):Gb?(Gb.c>0?0:1):Q?(Q.done?1:0):held?0:1;MECH.claw+=(cT-MECH.claw)*Math.min(1,dt*14)}
  /* the tubing spins while intaking and feeding (backwards to spit a sample out), then winds down to rest where it was */
  if(E&&E.ph!=='down'&&!E.out)MECH.roll-=dt*30;else if(intake||(X&&X.t<.97)||(R.inHead&&R.inHead.t<.35))MECH.roll+=dt*30;else{const left=(Math.PI*2-(MECH.roll%(Math.PI*2)))%(Math.PI*2);if(left>.01)MECH.roll+=Math.min(left,dt*Math.max(3,left*6))}
  MECH.h=MECH.hb+pop;
  for(const k in PROF){PL2[k]=PL[k];PL[k]=MECH[k];PDT[k]=dt}
  if(slideG){slideG.position.z=MECH.ext;headP.rotation.x=MECH.flip;rollers.forEach(r=>r.rotation.x=MECH.roll*r.userData.d);midG.position.y=MECH.h/2;finG.position.y=MECH.h;armP.rotation.x=MECH.arm;if(wristG)wristG.rotation.x=MECH.wrist;if(liftPost){liftPost.scale.y=.34+MECH.h;liftPost.position.y=liftPost.userData.y0+(.34+MECH.h)/2}fingers.forEach(f=>f.rotation.y=f.userData.d*.6*MECH.claw)}
  /* the human player holds the new specimen up over the wall at the observation zone, at claw height, for the robot to take */
  human=human.filter(e=>{if((e.t-=dt)>0)return true;const sp=newPiece(OWN,true);sp.state='hp';sp.g.position.set(S*(WALL-.06),FLOOR+HPREL.p.y,S*Math.min(-1.35,Math.max(-1.62,S*e.z)));sp.g.quaternion.setFromAxisAngle(new V3(0,1,0),S>0?Math.PI/2:-Math.PI/2).multiply(HPREL.q);/* upright, as the claw will meet it with the robot's back to the wall */toast('Specimen ready: back up to the human player and press '+lab('shift'));return false});
  physStep(dt);
  anims=anims.filter(a=>{a.t+=dt;const u=Math.min(1,a.t/a.dur),e=a.drop?u*u:u*u*(3-2*u);a.p.g.position.lerpVectors(a.from,a.to,e);if(!a.drop)a.p.g.position.y+=Math.sin(u*Math.PI)*.12;a.p.g.quaternion.slerp(a.q,.2);if(u>=1){a.then();return false}return true});
  rig.position.set(R.x,FLOOR+R.rise,R.z);rig.rotation.y=R.yaw;shadow.position.set(R.x,FLOOR+.002,R.z);shadow.rotation.z=R.yaw;shadow.scale.set(HW*2.6,HL*2.6,1);shadow.material.opacity=1-R.rise;
  /* the piece the robot holds rides in the claw; during the transfer it goes from the intake head up into the claw */
  const pv=new V3();if(R.held&&R.held.state==='held'){if(holdPt)holdPose(R.held.g);else clawPos(R.held.g.position)}
  const trayPose=g=>{objPos(tray,g.position);tray.getWorldQuaternion(g.quaternion)},flatQ=()=>new THREE.Quaternion().setFromEuler(new THREE.Euler(0,R.yaw+Math.PI/2,0));
  if(holdPt&&R.grab&&R.grab.c>0&&R.grab.p.state==='transfer'){const g=R.grab.p.g,k=sm(R.grab.c,0,.16),T=new THREE.Object3D();holdPose(T);g.position.lerp(T.position,k);g.quaternion.slerp(T.quaternion,k)}/* the claw closes on the human player's specimen */
  if(R.inHead){const H=R.inHead,g=H.p.g;H.t+=dt;if(!H.from)H.from=g.position.clone();if(H.t<.3)g.position.lerpVectors(H.from,objPos(headIn,pv),sm(H.t,0,.3));else objPos(headIn,g.position);g.quaternion.copy(flatQ())}
  if(R.ej&&!R.ej.out){const E2=R.ej,g=E2.p.g;
    if(E2.ph==='down'){if(E2.c>0)trayPose(g);else holdPose(g)}/* in the claw, going back down into the holder */
    else if(E2.ph==='feed'){const k=sm(E2.f,0,.3),q0=new THREE.Quaternion();tray.getWorldQuaternion(q0);g.position.lerpVectors(objPos(tray,pv),objPos(headIn,new V3()),k);g.quaternion.copy(q0).slerp(flatQ(),k)}
    else{objPos(headIn,g.position);g.quaternion.copy(flatQ())}}
  if(R.xfer&&headIn){const X2=R.xfer,t=X2.t,g=X2.p.g;
    if(t<.3){if(!X2.from)X2.from=g.position.clone();g.position.lerpVectors(X2.from,objPos(headIn,pv),sm(t,0,.3));g.quaternion.copy(flatQ())}
    else if(t<.8){objPos(headIn,g.position);g.quaternion.copy(flatQ())}
    else if(t<.97){/* out of the head into the holder, standing up */const k=sm(t,.8,.97),q1=new THREE.Quaternion();g.position.lerpVectors(objPos(headIn,pv),objPos(tray,new V3()),k);tray.getWorldQuaternion(q1);g.quaternion.copy(flatQ()).slerp(q1,k)}
    else trayPose(g)/* standing in the holder until the claw closes on it */}
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on')}

let barT=0;
/* THE HUD: three chips at the bottom left (mode, what the claw or intake holds, lift) and a key legend at the bottom right (H hides it) */
const COLN={y:'Yellow',r:'Red',b:'Blue'},COLC={y:'#f2cd16',r:'#e0242a',b:'#2f6bea'};let KEYS_MIN=false;try{KEYS_MIN=localStorage.getItem('itd_keys')==='0'}catch(x){}
function hudStatus(){if(!$('hMode'))return;$('hMode').textContent=MODE==='basket'?'Basket':'Specimen';$('hModeK').textContent=lab('m');$('hLift').textContent=R.lift===1?'High':'Low';$('hLiftK').textContent=lab('i');
  const p=R.held||(R.inHead&&R.inHead.p)||(R.xfer&&R.xfer.p)||(R.ej&&!R.ej.out&&R.ej.p)||null;
  $('hClaw').textContent=!p?'Empty':R.inHead?COLN[p.color]+' sample in the intake':R.xfer?'Picking up\u2026':R.ej?'Giving back\u2026':p.spec?'Specimen':COLN[p.color]+' sample';$('hDot').style.background=p?COLC[p.color]:'#3a4660'}
function keysPanel(min){KEYS_MIN=min;try{localStorage.setItem('itd_keys',min?'0':'1')}catch(x){}const el=$('keys');if(!el)return;const k=a=>'<kbd class="key">'+lab(a)+'</kbd>';
  el.className='glass'+(min?' min':'');el.innerHTML='<div class="t"><span>CONTROLS</span><span>'+k('h')+' '+(min?'show':'hide')+'</span></div>'+[[['w','a','s','d'],'Drive'],[['j','l'],'Turn'],[['shift'],'Intake (hold)'],[['f'],'Score'],[['q'],'Outtake'],[['i'],'Lift low / high'],[['m'],'Basket / specimen mode'],[['t'],'Ascend (hold)'],[['c'],'Camera']].map(r=>'<span class="kk">'+r[0].map(k).join('')+'</span><span class="a">'+r[1]+'</span>').join('')}
keysPanel(KEYS_MIN);let hudT=0;
function hud(dt){if((hudT-=dt)<=0){hudT=.12;hudStatus()}const P=points(),left=Math.max(0,150-T);const me=S>0?'r':'b';$(S>0?'score':'scoreB').textContent=P.tot;$(me+'Bk').textContent=P.b.bLow+P.b.bHigh;$(me+'Ch').textContent=P.b.cLow+P.b.cHigh;$(me+'As').textContent=R.asc?'L'+R.asc:'0';
  $('clock').textContent=Math.floor(Math.ceil(left)/60)+':'+String(Math.ceil(left)%60).padStart(2,'0');$('per').textContent=over?'FINAL':!running?'GET READY':T<30?'AUTO':T<120?'TELEOP':'END GAME';$('per').setAttribute('fill',T>=120?'#c4141c':'#1f6fd6');
  if((barT-=dt)<=0){barT=.25;drawBar(P)}}

/* ---------- BIOBUZZ's cameras: third person, front, full field, driver POV ---------- */
function camUpdate(dt){if(window.ITD&&ITD.camFix){const f=ITD.camFix;camera.position.set(...f[0]);camera.lookAt(...f[1]);return}/* for testing */const f=fwd(R.yaw);let pos,look;
  if(cam===0){pos=new V3(R.x-f[0]*1.15*zoom,.85*zoom+R.rise,R.z-f[1]*1.15*zoom);look=new V3(R.x+f[0]*.7,.12+R.rise,R.z+f[1]*.7)}
  else if(cam===1){pos=new V3(R.x+f[0]*1.1*zoom,.6*zoom+R.rise,R.z+f[1]*1.1*zoom);look=new V3(R.x,.18+R.rise,R.z)}
  else if(cam===2){pos=new V3(3.3*S*zoom,4.3*zoom,0);look=new V3(-.1*S,0,0)}
  else{pos=new V3(2.9*S,1.55,R.z*.2);look=new V3(R.x-.6*S,.1,R.z*.6)}
  const k=1-Math.exp(-dt*7);camera.position.lerp(pos,k);camera.userData.look=(camera.userData.look||look.clone()).lerp(look,k);camera.lookAt(camera.userData.look)}

/* the scoreboard and results show 11329 on your alliance's side */
(function(){const me=$(S>0?'teamR':'teamB'),other=$(S>0?'teamB':'teamR');me.textContent='11329';me.setAttribute('fill','#0a0a0a');other.textContent='––––';other.setAttribute('fill','#9aa');
  $(S>0?'resRT':'resBT').textContent=(S>0?'RED':'BLUE')+' · 11329 ICE Robotics';[['r',S>0],['b',S<0]].forEach(([k,mine])=>['Bk','Ch','As'].forEach(t=>{$(k+t).textContent=mine?'0':'–'}))})();
window.ITD={start(){CDN=null;running=true},/* tests: skip the countdown */renderer,scene,camera,MECH,R,K,pieces,step,score,drop,points,get T(){return T}};/* for testing */
const clock=new THREE.Clock();camera.position.set(3*S,1.6,0);
/* SMOOTH FRAME RATE: the game watches how long frames take and lowers the drawing resolution a step at a time when they run slow (below
   about 45 fps), down to 60%, and raises it again when there is room. If a raise makes it slow again, that level is left alone for a minute. */
const DPRMAX=Math.min(devicePixelRatio||1,2);let DPR=DPRMAX,FT=16,FTN=0,DPRCAP=DPRMAX,DPRCAPT=0,DPRUP=0;
function autoRes(raw){if(loaded!==3||paused||document.hidden||raw>.5)return;FT+=(raw*1000-FT)*.06;DPRCAPT-=raw;if(DPRCAPT<=0)DPRCAP=DPRMAX;if(++FTN<45)return;FTN=0;
  if(FT>22&&DPR>.6*DPRMAX+.001){if(DPRUP>0){DPRCAP=DPR*.87;DPRCAPT=60}DPR=Math.max(.6*DPRMAX,DPR*.87);renderer.setPixelRatio(DPR);DPRUP=0}
  else if(FT<17.6&&DPR<DPRCAP-.001){DPR=Math.min(DPRCAP,DPR*1.08);renderer.setPixelRatio(DPR);DPRUP=3}else if(DPRUP>0)DPRUP--}
(function frame(){requestAnimationFrame(frame);const raw=clock.getDelta(),dt=Math.min(.05,raw);autoRes(raw);if(loaded===3&&!paused){const tt=performance.now()/1000;fxStep(Math.min(.05,raw),tt);if(running&&!over&&T>=120&&!FX.warned){FX.warned=true;SND.warn()}if(!running&&!over)FX.warned=false}if(loaded===3&&!paused&&!(window.ITD&&ITD.freeze)){step(dt);hud(dt)}/* ITD.freeze: tests step the game themselves */lights(performance.now()/1000);camUpdate(dt);renderer.render(scene,camera)})();
})();
