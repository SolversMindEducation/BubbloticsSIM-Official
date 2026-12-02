/* Convert 28333 Alpha Lab's BIOBUZZ robot (Final_assembly GLB, Z up, the whole robot turned about 12.6 degrees in the CAD) into the
   game's model format (BBD.GLD8): game frame x forward, y up, z right; origin at the centre between the four wheels, on the floor.
   Part flags (stored as the vertex alpha byte the shader reads):
     255 the turret (the whole "Shooter V5" assembly, which rides its 111-tooth ring gear; the CAD shows it centred, facing forward)
     8/16/24/32 the four mecanum wheels (front-left, front-right, back-left, back-right)
     2 the intake's star wheels (they spin about an axle across the robot while the intake runs)
     3 the two big star wheels lying flat at the front corners (they spin about upright shafts; one in a flower while intaking spills it)
     0 fixed.
   Run: MINSZ=0.012 node convert-28333.mjs Final_assembly.glb out.b64 240000 */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {uninstance} from '@gltf-transform/functions';import draco3d from 'draco3d';import {MeshoptSimplifier,MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptSimplifier.ready;await MeshoptDecoder.ready;
const [,,IN,OUT,BUDGET='255000']=process.argv;const TARGET=+BUDGET,Q=16000,MINSZ=+(process.env.MINSZ||.012);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(IN);await doc.transform(uninstance());const sc=doc.getRoot().listScenes()[0];
let toG=(x,y,z)=>[x,z,-y];/* CAD (Z up) -> game before the turn and centring, worked out from the wheels below */
const parts=[];let DROP=0;
sc.traverse(nd=>{const m=nd.getMesh();if(!m)return;let c=nd,path=[];while(c){const n=c.getName();if(!/^occurrence|^mesh|^$/.test(n))path.unshift(n);c=c.getParentNode()}const nm=path[path.length-1]||'',grp=path.slice(1,3).join(' > ');
 if(/screw|Screw|Nut|nut |Washer|E-Clip|Shim|Pin$|Inner Race|Outer Race|^IR$|^OR$|LED|Sensor|Leads|Omni Wheel|Encoder|JST|Wheel Adaptor|A arm|A Arm|Quad Block|spring \(|Contact|MALE_|Pot \(|Board:|Plastic:|SheetMetal:|M[2-5] x/.test(nm)){DROP++;return}/* small hardware and electronics: invisible at game scale */
 const M=nd.getWorldMatrix();
 for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),ix=pr.getIndices(),n=pos.getCount(),V=new Float32Array(n*3),v=[0,0,0];
  for(let i=0;i<n;i++){pos.getElement(i,v);const w=[0,1,2].map(a=>M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a]),g=toG(w[0],w[1],w[2]);V[i*3]=g[0];V[i*3+1]=g[1];V[i*3+2]=g[2]}
  const mat=pr.getMaterial(),cf=mat?mat.getBaseColorFactor():[.6,.6,.6,1];
  parts.push({grp,V,I:ix?Uint32Array.from(ix.getArray()):Uint32Array.from({length:n},(_,i)=>i),flag:0,col:[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round(cf[a]*255)))),name:nm})}});
/* weld vertices by position, measure each part */
for(const p of parts){const n=p.V.length/3,map=new Map(),rem=new Uint32Array(n),NV=[];for(let i=0;i<n;i++){const k=Math.round(p.V[i*3]*1e4)+','+Math.round(p.V[i*3+1]*1e4)+','+Math.round(p.V[i*3+2]*1e4);let j=map.get(k);if(j==null){j=NV.length/3;map.set(k,j);NV.push(p.V[i*3],p.V[i*3+1],p.V[i*3+2])}rem[i]=j}
 p.V=new Float32Array(NV);const I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a!==b&&b!==c&&a!==c)I.push(a,b,c)}p.I=new Uint32Array(I);
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<p.V.length;i+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],p.V[i+a]);mx[a]=Math.max(mx[a],p.V[i+a])}
 p.mn=mn;p.mx=mx;p.c=[0,1,2].map(a=>(mn[a]+mx[a])/2);p.diag=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])}
/* the robot is turned in the CAD: find the turn from the wheels (each pair of wheels on one side sits along the robot's length) */
const WG={},wn=['Right_Wheel <1>','Right_Wheel <2>','Left-Wheel <1>','Left-Wheel <2>'];
for(const p of parts){const w=wn.find(n=>p.grp.endsWith(n));if(!w)continue;const g=WG[w]||(WG[w]={mn:[1e9,1e9,1e9],mx:[-1e9,-1e9,-1e9]});for(let a=0;a<3;a++){g.mn[a]=Math.min(g.mn[a],p.mn[a]);g.mx[a]=Math.max(g.mx[a],p.mx[a])}}
const wc=n=>[0,1,2].map(a=>(WG[n].mn[a]+WG[n].mx[a])/2);/* still in (x, up, -y) */
/* the two front wheels (Right_Wheel) and the two back wheels (Left-Wheel): the line between the wheels of a pair runs across the robot */
const d1=[wc(wn[1])[0]-wc(wn[0])[0],wc(wn[1])[2]-wc(wn[0])[2]],d2=[wc(wn[2])[0]-wc(wn[3])[0],wc(wn[2])[2]-wc(wn[3])[2]];
const TH=Math.atan2(d1[0]+d2[0],-(d1[1]+d2[1]));/* turn about the vertical that makes those lines run straight across */
const ct=Math.cos(TH),st=Math.sin(TH),rot=(x,z)=>[x*ct+z*st,-x*st+z*ct];
let C=[0,0];wn.forEach(n=>{const r=rot(wc(n)[0],wc(n)[2]);C[0]+=r[0]/4;C[1]+=r[1]/4});
let FY=1e9;for(const p of parts)if(wn.some(n=>p.grp.endsWith(n)))for(let i=1;i<p.V.length;i+=3)FY=Math.min(FY,p.V[i]);
for(const p of parts){for(let i=0;i<p.V.length;i+=3){const r=rot(p.V[i],p.V[i+2]);p.V[i]=r[0]-C[0];p.V[i+1]-=FY;p.V[i+2]=r[1]-C[1]}
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<p.V.length;i+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],p.V[i+a]);mx[a]=Math.max(mx[a],p.V[i+a])}p.mn=mn;p.mx=mx;p.c=[0,1,2].map(a=>(mn[a]+mx[a])/2)}
/* the turret axis: the middle of the 111-tooth ring gear */
const RG=parts.find(p=>/Spur gear \(111 teeth\)/.test(p.name)&&/Shooter V5/.test(p.grp)),AX=[RG.c[0],RG.c[2]],TY=RG.mn[1];
const WC={},WF={fl:8,fr:16,bl:24,br:32};
for(const p of parts){const w=wn.find(n=>p.grp.endsWith(n));if(w){const k=(p.c[0]>0?'f':'b')+(p.c[2]<0?'l':'r');p.flag=WF[k];const g=WC[k]||(WC[k]={mn:[1e9,1e9,1e9],mx:[-1e9,-1e9,-1e9]});for(let a=0;a<3;a++){g.mn[a]=Math.min(g.mn[a],p.mn[a]);g.mx[a]=Math.max(g.mx[a],p.mx[a])}continue}
 if(/Shooter V5/.test(p.grp)){p.flag=255;continue}
 if(/Simba's Wheel/.test(p.name)){p.flag=/Intake/.test(p.grp)?2:3;continue}}/* star wheels: 2 = the intake stages (spin about an axle across the robot), 3 = the two big flower wheels at the front (spin about an upright shaft); the game works out each one's centre */
for(const k in WC)WC[k]=[0,1,2].map(a=>(WC[k].mn[a]+WC[k].mx[a])/2);
const FL=parts.filter(p=>p.flag===3),FLB=[Math.min(...FL.map(p=>p.mn[0])),Math.min(...FL.map(p=>p.mn[1])),Math.max(...FL.map(p=>p.mx[0])),Math.max(...FL.map(p=>p.mx[1]))];
console.log('turn',(TH*180/Math.PI).toFixed(2),'deg | floor',FY.toFixed(4),'| centre',C.map(v=>v.toFixed(4)).join(','));
console.log('flower plates x',FLB[0].toFixed(3),'..',FLB[2].toFixed(3),' y',FLB[1].toFixed(3),'..',FLB[3].toFixed(3));
/* the mecanum rollers are thousands of tiny separate pieces the simplifier can't merge: cluster their vertices onto a 3.5 mm grid instead */
function cluster(p,g){const map=new Map(),acc=[],rem=new Uint32Array(p.V.length/3);for(let i=0;i<p.V.length/3;i++){const k=Math.floor(p.V[i*3]/g)+','+Math.floor(p.V[i*3+1]/g)+','+Math.floor(p.V[i*3+2]/g);let j=map.get(k);if(j==null){j=acc.length;map.set(k,j);acc.push([0,0,0,0])}const a=acc[j];a[0]+=p.V[i*3];a[1]+=p.V[i*3+1];a[2]+=p.V[i*3+2];a[3]++;rem[i]=j}
 p.V=new Float32Array(acc.length*3);acc.forEach((a,j)=>{p.V[j*3]=a[0]/a[3];p.V[j*3+1]=a[1]/a[3];p.V[j*3+2]=a[2]/a[3]});const seen=new Set(),I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join(',');if(seen.has(k))continue;seen.add(k);I.push(a,b,c)}p.I=new Uint32Array(I)}
let CL=0;for(const p of parts)if(p.flag>=8&&p.flag<=32||p.I.length/3>5000){const b=p.I.length/3;cluster(p,p.flag>=8&&p.flag<=32?.003:.0025);CL+=b-p.I.length/3}/* and the other very dense meshes on a 2.5 mm grid */
console.log('clustered away',CL,'triangles');
const total=parts.reduce((s,p)=>s+p.I.length/3,0);
function build(ERR){let tris=0;const out=[];for(const p of parts){if(p.diag<MINSZ||p.I.length<3)continue;let I=p.I;if(I.length>36){const [r]=MeshoptSimplifier.simplify(I,p.V,3,36,ERR/Math.max(1e-6,MeshoptSimplifier.getScale(p.V,3)));if(r.length>=3)I=r}tris+=I.length/3;out.push({p,I})}return{out,tris}}
let lo=.00005,hi=.02,res=null;for(let it=0;it<16;it++){const mid=Math.sqrt(lo*hi),r=build(mid);if(r.tris>TARGET)lo=mid;else{hi=mid;res={...r,err:mid}}}if(!res)res={...build(hi),err:hi};
const enc=[];for(const {p,I} of res.out){const used=new Map(),V=[],F=[];for(const ix of I){let j=used.get(ix);if(j==null){j=V.length/3;used.set(ix,j);V.push(p.V[ix*3],p.V[ix*3+1],p.V[ix*3+2])}F.push(j)}
 if(V.length/3>65535)throw new Error('part too big: '+p.name);enc.push({flag:p.flag,col:p.col,V,F,diag:p.diag,p})}
enc.sort((a,b)=>b.diag-a.diag);
const NV=enc.reduce((s,e)=>s+e.V.length/3,0),NF=enc.reduce((s,e)=>s+e.F.length/3,0);const buf=Buffer.alloc(4+enc.length*8+NV*6+NF*6);let o=0;buf.writeUInt32LE(enc.length,o);o+=4;
for(const e of enc){buf[o]=e.flag;buf[o+1]=e.col[0];buf[o+2]=e.col[1];buf[o+3]=e.col[2];buf.writeUInt16LE(e.V.length/3,o+4);buf.writeUInt16LE(e.F.length/3,o+6);o+=8}
for(const e of enc)for(const x of e.V){buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x*Q))),o);o+=2}
for(const e of enc)for(const f of e.F){buf.writeUInt16LE(f,o);o+=2}
fs.writeFileSync(OUT,buf.toString('base64'));
const fl={};enc.forEach(e=>fl[e.flag]=(fl[e.flag]||0)+1);
const box=f=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];enc.filter(f).forEach(e=>{for(let i=0;i<e.V.length;i+=3)for(let a=0;a<3;a++){b[a]=Math.min(b[a],e.V[i+a]);b[a+3]=Math.max(b[a+3],e.V[i+a])}});return b.map(v=>v.toFixed(3)).join(' ')};
const cen=f=>{const s=enc.filter(f).map(e=>e.p.c);return s.length?[0,1,2].map(a=>(s.reduce((t,c)=>t+c[a],0)/s.length).toFixed(4)).join(','):'-'};
console.log('hardware meshes dropped',DROP,'| source triangles',total,'| parts kept',enc.length,'of',parts.length,'| model triangles',NF,'| error',(res.err*1000).toFixed(2),'mm | flags',JSON.stringify(fl));
console.log('model box',box(()=>true));
console.log('turret axis (x,z)',AX.map(v=>v.toFixed(4)).join(','),'| turret base height',TY.toFixed(3),'| turret box',box(e=>e.flag===255));
console.log('intake star wheels',enc.filter(e=>e.flag===2).length,'| big star wheels',enc.filter(e=>e.flag===3).length,'| big wheel box',box(e=>e.flag===3));
console.log('wheel centres',JSON.stringify(Object.fromEntries(Object.entries(WC).map(([k,v])=>[k,v.map(x=>+x.toFixed(4))]))),'| wheel parts',enc.filter(e=>e.flag>=8&&e.flag<=32).length);
console.log('base64',(fs.statSync(OUT).size/1048576).toFixed(2),'MB');
