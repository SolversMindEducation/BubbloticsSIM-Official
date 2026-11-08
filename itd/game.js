/* INTO THE DEEP (FTC 2024-25): a singleplayer match on the real field CAD, driving the team's robot.
   You are the RED alliance (the +x side). Units are metres, in the field CAD's own frame.
   Scoring (game manual): sample in the net zone 2, low basket 4, high basket 8, specimen on the low chamber 6, high chamber 10,
   park in the observation zone 3, ascent level 1/2/3: 3/15/30. Red samples dropped in the observation zone become specimens (human player). */
(() => {
'use strict';
const V3=THREE.Vector3,$=id=>document.getElementById(id);

/* ---------- the field, from the CAD ---------- */
const FLOOR=.0145,WALL=1.78;
const SUB={x0:-.607,x1:.599,z0:-.378,z1:.371};                     /* the submersible's footprint: robots can't drive in */
const BOATS=[{x0:1.518,x1:1.86,z0:1.512,z1:1.86},{x0:-1.86,x1:-1.518,z0:-1.86,z1:-1.525}]; /* the basket structures in the net-zone corners */
const OBST=[SUB,...BOATS];
const BASKET={x:1.648,z:1.642,low:.6,high:1.04};                   /* red baskets */
const CHAMBER={x:.586,low:.334,high:.664,z:.33};                   /* red chamber bars (on the submersible's +x side) */
const RUNG={low:.512,high:.918,z:.36,x:.55};                       /* ascent rungs on the submersible's ±z sides */
const inNet=(x,z)=>x+z>2.977&&x<WALL&&z<WALL;                      /* red net zone: the triangle behind the corner tape */
const inObs=(x,z)=>x>1.455&&z<-1.2;                                /* red observation zone */
const PTS={net:2,bLow:4,bHigh:8,cLow:6,cHigh:10,park:3,asc:[0,3,15,30]};

/* ---------- three.js setup ---------- */
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1d2027);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.02,60);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;
document.body.appendChild(renderer.domElement);
const orbit=new THREE.OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.maxPolarAngle=Math.PI*.495;orbit.enabled=false;orbit.target.set(0,.2,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x202020,.62));
const key=new THREE.DirectionalLight(0xffffff,.6);key.position.set(3,5,2.5);scene.add(key);
const fill=new THREE.DirectionalLight(0xa9c5ff,.22);fill.position.set(-3,2,-2.5);scene.add(fill);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

const nm=o=>(o&&o.name||'').replace(/_/g,' ');/* three.js turns spaces in part names into underscores */
const dimmed=new WeakSet();
function dimIfNearWhite(m){if(!m||!m.color||dimmed.has(m))return;dimmed.add(m);const c=m.color;if(c.r>.78&&c.g>.78&&c.b>.78)c.multiplyScalar(.74)}
/* merge a CAD model's thousands of small meshes into one mesh per material (draw calls are what make CAD slow) */
function batchByMaterial(model,{skip=null,override=null,dim=false}={}){
  const batches=new Map();model.updateMatrixWorld(true);
  model.traverse(o=>{if(!o.isMesh||!o.geometry||!o.material||(skip&&skip.has(o)))return;if(override)override(o);if(dim)dimIfNearWhite(o.material);
    const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.computeBoundingSphere();
    if(g.boundingSphere.radius<.013&&(g.index?g.index.count:g.attributes.position.count)/3<180)return;/* screws and other tiny hardware */
    const k=o.material.uuid+'|'+Object.keys(g.attributes).sort().join(',')+'|'+(g.index?1:0);if(!batches.has(k))batches.set(k,{m:o.material,g:[]});batches.get(k).g.push(g)});
  const out=new THREE.Group();batches.forEach(b=>{const mg=THREE.BufferGeometryUtils.mergeBufferGeometries(b.g,false);if(mg)out.add(new THREE.Mesh(mg,b.m));else b.g.forEach(g=>out.add(new THREE.Mesh(g,b.m)))});return out}

/* ---------- game pieces ---------- */
const pieces=[];let tmpl={};       /* tmpl[color] = meshes of one sample in its own frame, long axis along x */
function pieceFromOcc(occ,color){const box=new THREE.Box3().setFromObject(occ),c=box.getCenter(new V3()),g=new THREE.Group();g.position.copy(c);
  const inv=new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z);occ.traverse(o=>{if(o.isMesh){const m=new THREE.Mesh(o.geometry,o.material);m.matrixAutoUpdate=false;m.matrix.multiplyMatrices(inv,o.matrixWorld);g.add(m)}});
  scene.add(g);return{g,color,spec:false,state:'floor',home:{p:c.clone(),q:g.quaternion.clone()},orig:true}}
function makeTemplate(occ){/* the sample in its own CAD frame, centred, turned so its long side runs along x */
  const inv=new THREE.Matrix4().copy(occ.matrixWorld).invert(),meshes=[],box=new THREE.Box3();
  occ.traverse(o=>{if(o.isMesh){const m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);meshes.push({geo:o.geometry,mat:o.material,m});o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(m))}});
  const s=box.getSize(new V3()),c=box.getCenter(new V3()),fix=new THREE.Matrix4();
  if(s.z>s.x&&s.z>=s.y)fix.makeRotationY(Math.PI/2);else if(s.y>s.x&&s.y>s.z)fix.makeRotationZ(Math.PI/2);
  fix.multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z));meshes.forEach(e=>e.m.premultiply(fix));return meshes}
function newPiece(color,spec){const g=new THREE.Group();(tmpl[color]||[]).forEach(e=>{const m=new THREE.Mesh(e.geo,e.mat);m.matrixAutoUpdate=false;m.matrix.copy(e.m);g.add(m)});
  if(spec){const clip=new THREE.Mesh(new THREE.BoxGeometry(.03,.05,.05),new THREE.MeshStandardMaterial({color:0xf4f4f4,roughness:.5}));clip.position.x=.035;g.add(clip)}
  scene.add(g);const p={g,color,spec,state:'floor',orig:false};pieces.push(p);return p}

/* ---------- the robot ---------- */
const rig=new THREE.Group();scene.add(rig);let HW=.187,HL=.266;   /* half width (x) and half length (z); the front is -z */
const extendo=new THREE.Mesh(new THREE.BoxGeometry(.05,.025,1),new THREE.MeshStandardMaterial({color:0x8a9099,metalness:.3,roughness:.5}));extendo.visible=false;rig.add(extendo);

/* ---------- loading ---------- */
const draco=new THREE.DRACOLoader();draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');
const loader=new THREE.GLTFLoader();loader.setDRACOLoader(draco);let loaded=0;
function done(){if(++loaded===2){$('loading').style.display='none';reset()}}
function fail(e){$('loading').textContent='Could not load the 3D models. '+(location.protocol==='file:'?'Open this page from the website (or a local web server): browsers block loading model files from a file:// page.':'');console.error(e)}
loader.load('field.glb',gltf=>{
  const model=gltf.scene;model.updateMatrixWorld(true);const skip=new Set(),occs=[];
  model.traverse(o=>{if(/Sample Scoring Element/.test(nm(o))&&!(o.parent&&/Sample Scoring Element/.test(nm(o.parent))))occs.push(o)});
  occs.forEach(o=>o.traverse(m=>{if(m.isMesh)skip.add(m)}));
  const floorMat=new THREE.MeshStandardMaterial({color:0x8c8b89,roughness:.94}),glass=new THREE.MeshPhysicalMaterial({color:0xdce7ef,transparent:true,opacity:.25,roughness:.2,side:THREE.DoubleSide,depthWrite:false}),bask=new THREE.MeshPhysicalMaterial({color:0xe8eef4,transparent:true,opacity:.32,roughness:.25,side:THREE.DoubleSide,depthWrite:false});
  scene.add(batchByMaterial(model,{skip,override:o=>{let n=nm(o),p=o.parent;while(p&&!/Tile|Perimeter Panel|Basket - am-3015/.test(n)){n=nm(p);p=p.parent}
    if(/Soft Tile/i.test(n))o.material=floorMat;else if(/Perimeter Panel/i.test(n))o.material=glass;else if(/^Basket - am-3015/i.test(n))o.material=bask}}));
  /* the samples become pieces you can move: the 80 in the submersible from the CAD, and the 12 on the spike marks */
  occs.forEach(o=>{const color=/yellow/.test(nm(o))?'y':/red/i.test(nm(o))?'r':'b';if(!tmpl[color])tmpl[color]=makeTemplate(o);const c=new THREE.Box3().setFromObject(o).getCenter(new V3());if(Math.abs(c.x)<1.83&&Math.abs(c.z)<1.83)pieces.push(pieceFromOcc(o,color))});
  [[.65,1,'y'],[.65,-1,'r'],[-.65,1,'b'],[-.65,-1,'y']].forEach(([x,sz,col])=>[1.215,1.468,1.722].forEach(z=>{const p=newPiece(col,false);p.orig=true;p.g.position.set(x,FLOOR+.019,sz*z);p.home={p:p.g.position.clone(),q:p.g.quaternion.clone()}}));
  done()},undefined,fail);
loader.load('robot.glb',gltf=>{const m=gltf.scene;m.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(m);const c=b.getCenter(new V3());m.position.x-=c.x;m.position.z-=c.z;m.position.y-=b.min.y;m.updateMatrixWorld(true);
  b=new THREE.Box3().setFromObject(m);const s=b.getSize(new V3());HW=s.x/2;HL=s.z/2;rig.add(batchByMaterial(m,{dim:true}));done()},undefined,fail);

/* ---------- state ---------- */
const R={x:0,z:0,yaw:0,vx:0,vz:0,om:0,lift:0,lh:0,held:null,asc:0,cp:0,rise:0};
let T=0,running=false,over=false,cam=0,grabT=0,anims=[],human=[],toastT=0;
function reset(){
  pieces.slice().forEach(p=>{if(!p.orig){scene.remove(p.g);pieces.splice(pieces.indexOf(p),1)}else{p.state='floor';p.g.position.copy(p.home.p);p.g.quaternion.copy(p.home.q)}});
  Object.assign(R,{x:1.45,z:-.3,yaw:Math.PI/2,vx:0,vz:0,om:0,lift:0,lh:0,held:null,asc:0,cp:0,rise:0});
  const pre=newPiece('r',true);hold(pre);/* preloaded specimen */
  T=0;running=false;over=false;anims=[];human=[];$('res').hidden=true;toast('Drive to start the match · score the preloaded specimen on the chamber')}
function hold(p){R.held=p;p.state='held';p.g.quaternion.setFromEuler(new THREE.Euler(0,0,0))}

/* ---------- input ---------- */
const K={};
addEventListener('keydown',e=>{if(e.repeat&&!/Key[WASDJLC]|Shift|Arrow/.test(e.code))return;K[e.code]=true;
  if(/^(Key[WASDJL]|Arrow)/.test(e.code)&&!running&&!over){running=true}
  if(e.code==='KeyI'){R.lift=R.lift?0:1}
  else if(e.code==='KeyF')score();
  else if(e.code==='KeyQ')drop();
  else if(e.code==='KeyV'){cam=(cam+1)%3;orbit.enabled=cam===2;toast(['Driver station camera','Follow camera','Free camera (drag to orbit)'][cam])}
  else if(e.code==='KeyR'){reset()}
  if(/^(Key[WASDJLIFQCVR]|Arrow|Space|Shift)/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{K[e.code]=false});addEventListener('blur',()=>{for(const k in K)K[k]=false});
$('again').addEventListener('click',reset);

/* ---------- helpers ---------- */
function fwd(yaw){return[-Math.sin(yaw),-Math.cos(yaw)]}
function toLocal(x,z){const dx=x-R.x,dz=z-R.z,c=Math.cos(R.yaw),s=Math.sin(R.yaw);return[dx*c-dz*s,dx*s+dz*c]}/* robot frame: +x right, -z front */
function toWorld(lx,lz){const c=Math.cos(R.yaw),s=Math.sin(R.yaw);return[R.x+lx*c+lz*s,R.z-lx*s+lz*c]}
function blocked(x,z,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){if(Math.abs(i)<2&&Math.abs(j)<2)continue;const lx=HW*i/2,lz=HL*j/2,px=x+lx*c+lz*s,pz=z-lx*s+lz*c;
    if(Math.abs(px)>WALL||Math.abs(pz)>WALL)return true;for(const o of OBST)if(px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1)return true}
  for(const o of OBST)for(const [ox,oz] of [[o.x0,o.z0],[o.x1,o.z0],[o.x0,o.z1],[o.x1,o.z1]]){const dx=ox-x,dz=oz-z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<HW&&Math.abs(lz)<HL)return true}
  return false}
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('on');toastT=2.4}
function fly(p,to,q,dur,then){anims.push({p,from:p.g.position.clone(),to,q,t:0,dur,then})}
const nearBasket=()=>Math.hypot(R.x-BASKET.x,R.z-BASKET.z)<.8;
function atChamber(){const f=fwd(R.yaw);return R.x>CHAMBER.x+.02&&R.x<CHAMBER.x+HL+.32&&Math.abs(R.z)<CHAMBER.z+.05&&f[0]<-.6}
function atRung(){const ext=Math.abs(Math.cos(R.yaw))*HL+Math.abs(Math.sin(R.yaw))*HW,gap=Math.abs(R.z)-RUNG.z-ext;return Math.abs(R.x)<RUNG.x-.05&&gap>-.02&&gap<.16}/* the robot's edge is within 16 cm of a rung side of the submersible */
const endgame=()=>T>=120;

/* ---------- actions ---------- */
function score(){const p=R.held;if(!p||over){toast(p?'':'Nothing to score: pick something up with Shift');return}
  const lifting=R.lh>.05&&R.lh<.95;if(lifting){toast('Wait for the lift');return}
  if(!p.spec&&nearBasket()){const hi=R.lift===1;R.held=null;p.state='flying';
    const to=new V3(BASKET.x+(Math.random()-.5)*.1,(hi?BASKET.high:BASKET.low)-.04,BASKET.z+(Math.random()-.5)*.1),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*3,Math.random()*3,Math.random()*3));
    fly(p,to,q,.5,()=>{p.state=hi?'bHigh':'bLow'});toast((hi?'High':'Low')+' basket +'+(hi?PTS.bHigh:PTS.bLow));return}
  if(p.spec&&atChamber()){const hi=R.lift===1;R.held=null;p.state='flying';const bar=hi?CHAMBER.high:CHAMBER.low;
    const to=new V3(CHAMBER.x+.012,bar-.05,Math.max(-CHAMBER.z+.03,Math.min(CHAMBER.z-.03,R.z))),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,Math.PI/2));
    fly(p,to,q,.35,()=>{p.state=hi?'cHigh':'cLow'});toast((hi?'High':'Low')+' chamber +'+(hi?PTS.cHigh:PTS.cLow));return}
  if(p.spec)toast(atChamber()===false&&R.x>CHAMBER.x?'Face the red chamber (the red bars on the submersible) and get close':'Specimens go on the red chamber: the red bars on the submersible');
  else toast('Samples go in the baskets in the red corner (raise the lift with I for the high basket)')}
function drop(){const p=R.held;if(!p)return;R.held=null;const [x,z]=toWorld(0,-(HL+.07));p.state='floor';p.g.position.set(Math.max(-WALL+.05,Math.min(WALL-.05,x)),FLOOR+.019,Math.max(-WALL+.05,Math.min(WALL-.05,z)));p.g.quaternion.setFromEuler(new THREE.Euler(0,R.yaw,0));
  if(!p.spec&&p.color==='r'&&inObs(p.g.position.x,p.g.position.z)){human.push({p,t:2.5});toast('The human player is clipping it into a specimen…')}
  else if(!p.spec&&p.color!=='b'&&inNet(p.g.position.x,p.g.position.z))toast('Net zone +'+PTS.net)}

/* ---------- the match ---------- */
function points(){const b={net:0,bLow:0,bHigh:0,cLow:0,cHigh:0};
  pieces.forEach(p=>{if(p.state==='floor'&&!p.spec&&p.color!=='b'&&inNet(p.g.position.x,p.g.position.z))b.net++;else if(b[p.state]!=null)b[p.state]++});
  const asc=PTS.asc[R.asc],park=!R.asc&&inObs(R.x,R.z)?PTS.park:0;
  const tot=b.net*PTS.net+b.bLow*PTS.bLow+b.bHigh*PTS.bHigh+b.cLow*PTS.cLow+b.cHigh*PTS.cHigh+asc+park;return{b,asc,park,tot}}
function finish(){over=true;running=false;R.held&&drop();const P=points(),b=P.b;$('resTot').textContent=P.tot;
  $('resTbl').innerHTML=[['Net zone samples',b.net,PTS.net],['Low basket',b.bLow,PTS.bLow],['High basket',b.bHigh,PTS.bHigh],['Low chamber',b.cLow,PTS.cLow],['High chamber',b.cHigh,PTS.cHigh]]
   .map(r=>'<tr><td>'+r[0]+' &times; '+r[1]+'</td><td>'+r[1]*r[2]+'</td></tr>').join('')+'<tr><td>'+(R.asc?'Ascent level '+R.asc:P.park?'Parked in the observation zone':'No ascent or park')+'</td><td>'+(P.asc+P.park)+'</td></tr>';
  $('res').hidden=false;try{$('again').focus()}catch(x){}}

function step(dt){
  if(running){T+=dt;if(T>=150){T=150;finish()}}
  /* lift */
  R.lh+=Math.sign(R.lift-R.lh)*Math.min(Math.abs(R.lift-R.lh),dt/.8);
  /* ascent: hold C next to a rung */
  if(!over&&K.KeyC&&atRung()){R.cp+=dt;if(R.asc<1&&R.cp>.5){R.asc=1;toast('Ascent level 1: touching the low rung +3')}
    if(R.asc<2&&R.cp>2.5){if(endgame()){R.asc=2;toast('Ascent level 2 +15')}else if(R.cp<2.6)toast('Levels 2 and 3 are for the end game (last 30 s)')}
    if(R.asc===2&&R.cp>5){if(R.lift===1&&R.lh>.95){R.asc=3;toast('Ascent level 3 +30')}else if(R.cp<5.1)toast('Raise the lift (I) to reach the high rung for level 3')}}
  else if(R.asc<2)R.cp=Math.min(R.cp,R.asc?.5:0);
  R.rise+=(([0,0,.42,.82][R.asc])-R.rise)*Math.min(1,dt*2.5);
  /* driving (not while hanging, not after the match) */
  const can=!over&&R.asc<2;
  const ax=can?((K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)):0,ay=can?((K.KeyD?1:0)-(K.KeyA?1:0)):0,at=can?((K.KeyJ||K.ArrowLeft?1:0)-(K.KeyL||K.ArrowRight?1:0)):0;
  const f=fwd(R.yaw),rt=[Math.cos(R.yaw),-Math.sin(R.yaw)],sp=1.6*(R.lh>.5?.6:1);/* slower with the lift up */
  const tvx=(f[0]*ax+rt[0]*ay)*sp,tvz=(f[1]*ax+rt[1]*ay)*sp,k=1-Math.exp(-dt*9);R.vx+=(tvx-R.vx)*k;R.vz+=(tvz-R.vz)*k;R.om+=(at*2.8-R.om)*k;
  if(Math.abs(R.vx)+Math.abs(R.vz)>.01&&R.asc===1){R.asc=0;R.cp=0}
  const n=Math.max(1,Math.ceil(Math.hypot(R.vx,R.vz)*dt/.01));
  for(let i=0;i<n;i++){const h=dt/n;let x=R.x+R.vx*h;if(!blocked(x,R.z,R.yaw))R.x=x;else R.vx*=.2;let z=R.z+R.vz*h;if(!blocked(R.x,z,R.yaw))R.z=z;else R.vz*=.2;const y=R.yaw+R.om*h;if(!blocked(R.x,R.z,y))R.yaw=y;else{/* a turn that would clip a wall or the submersible: slide away a little as it turns, like a real robot */let ok=false;for(let d=.004;d<=.016&&!ok;d+=.004)for(let a=0;a<8&&!ok;a++){const nx=R.x+Math.cos(a*Math.PI/4)*d,nz=R.z+Math.sin(a*Math.PI/4)*d;if(!blocked(nx,nz,y)){R.x=nx;R.z=nz;R.yaw=y;ok=true}}if(!ok)R.om=0}}
  /* pieces on the floor are pushed out of the robot */
  pieces.forEach(p=>{if(p.state!=='floor')return;const g=p.g.position;if(g.y>.15)return;let [lx,lz]=toLocal(g.x,g.z),mx=HW+.025,mz=HL+.025;if(Math.abs(lx)>=mx||Math.abs(lz)>=mz)return;
    const px=mx-Math.abs(lx),pz=mz-Math.abs(lz);if(px<pz)lx=Math.sign(lx||1)*mx;else lz=Math.sign(lz||1)*mz;const w=toWorld(lx,lz);g.x=Math.max(-WALL+.03,Math.min(WALL-.03,w[0]));g.z=Math.max(-WALL+.03,Math.min(WALL-.03,w[1]))});
  /* intake: hold Shift to reach out and grab the nearest piece in front */
  const intake=!over&&(K.ShiftLeft||K.ShiftRight)&&!R.held&&R.asc<2;extendo.visible=intake;
  if(intake){let best=null,bd=9;pieces.forEach(p=>{if(p.state!=='floor')return;const [lx,lz]=toLocal(p.g.position.x,p.g.position.z);if(Math.abs(lx)<.17&&lz<-(HL-.03)&&lz>-(HL+.45)){const d=-lz+(p.color==='b'?5:0);if(d<bd){bd=d;best=p}}});if(best&&best.color==='b')bd-=5;
    const reach=best?bd-HL+.02:.3;extendo.scale.z=Math.max(.05,reach);extendo.position.set(0,.06,-(HL+reach/2));
    if(best){if(best.color==='b'){grabT=0;if(toastT<=0)toast("That's a blue sample: red alliance can only take yellow and red")}else{grabT+=dt;if(grabT>.3){hold(best);grabT=0;toast(best.spec?'Got a specimen':best.color==='y'?'Got a yellow sample':'Got a red sample')}}}else grabT=0}else grabT=0;
  /* the human player turns red samples left in the observation zone into specimens */
  human=human.filter(e=>{e.t-=dt;if(e.t>0)return e.p.state==='floor';if(e.p.state!=='floor')return false;const pos=e.p.g.position.clone();scene.remove(e.p.g);pieces.splice(pieces.indexOf(e.p),1);const s=newPiece('r',true);s.g.position.set(Math.min(1.7,Math.max(1.52,pos.x)),FLOOR+.019,Math.min(-1.3,pos.z));toast('Specimen ready in the observation zone');return false});
  /* animations */
  anims=anims.filter(a=>{a.t+=dt;const u=Math.min(1,a.t/a.dur),e=u*u*(3-2*u);a.p.g.position.lerpVectors(a.from,a.to,e);a.p.g.position.y+=Math.sin(u*Math.PI)*.12;a.p.g.quaternion.slerp(a.q,.2);if(u>=1){a.then();return false}return true});
  /* the robot and what it holds */
  rig.position.set(R.x,FLOOR+R.rise,R.z);rig.rotation.y=R.yaw;
  if(R.held){const [x,z]=toWorld(0,-(HL+.04));R.held.g.position.set(x,FLOOR+R.rise+.14+R.lh*.95,z);R.held.g.rotation.set(0,R.yaw+Math.PI/2,R.held.spec?Math.PI/2:0)}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').classList.remove('on')}
}

function hud(){const P=points(),left=Math.max(0,150-T);$('score').textContent=P.tot;$('rBk').textContent=P.b.bLow+P.b.bHigh;$('rCh').textContent=P.b.cLow+P.b.cHigh;$('rAs').textContent=R.asc?'L'+R.asc:'0';
  $('per').setAttribute('fill',T>=120?'#c4141c':'#1f6fd6');
  $('clock').textContent=Math.floor(Math.ceil(left)/60)+':'+String(Math.ceil(left)%60).padStart(2,'0');
  $('per').textContent=over?'FINAL':!running?'READY':T<30?'AUTO':T<120?'TELEOP':'END GAME';
  const h=R.held?(R.held.spec?'Red specimen':R.held.color==='y'?'Yellow sample':'Red sample'):'nothing';
  let tip='';if(R.held&&!R.held.spec&&nearBasket())tip='F: '+(R.lift?'high':'low')+' basket';else if(R.held&&R.held.spec&&atChamber())tip='F: '+(R.lift?'high':'low')+' chamber';else if(atRung())tip='Hold C to ascend';else if(!R.held)tip='Hold Shift in front of a sample';
  $('hold').innerHTML='Holding: <b>'+h+'</b><br>Lift: <b>'+(R.lh>.95?'HIGH':R.lh<.05?'LOW':'moving')+'</b>'+(R.asc?' &middot; Ascent <b>L'+R.asc+'</b>':'')+(tip?'<br>'+tip:'')}

function camUpdate(dt){if(cam===2){orbit.update();return}let pos,look;
  if(cam===0){pos=new V3(3.05,1.75,R.z*.25);look=new V3(.15,.05,R.z*.3)}
  else{const f=fwd(R.yaw);pos=new V3(R.x-f[0]*1.25,1.05+R.rise,R.z-f[1]*1.25);look=new V3(R.x+f[0]*.6,.15+R.rise,R.z+f[1]*.6)}
  const k=1-Math.exp(-dt*6);camera.position.lerp(pos,k);camera.userData.look=(camera.userData.look||look.clone()).lerp(look,k);camera.lookAt(camera.userData.look);orbit.target.copy(camera.userData.look)}

window.ITD={R,K,pieces,step,score,drop,points,get T(){return T}};/* for testing */
const clock=new THREE.Clock();camera.position.set(3.05,1.75,0);camera.lookAt(0,0,0);
(function frame(){requestAnimationFrame(frame);const dt=Math.min(.05,clock.getDelta());if(loaded===2){step(dt);hud()}camUpdate(dt);renderer.render(scene,camera)})();
})();
