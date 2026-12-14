/* Convert 19450 Splitbot's BIOBUZZ robot (Main_stripped.glb, Y up, front = +Z where the intake is, right = -X) into the game's model format (BBD.GLD12):
   game frame x forward, y up, z right; origin at the centre between the four wheels, on the floor.
   Part flags (stored as the vertex alpha byte the shader reads):
     8/16/24/32 the four mecanum wheels (front-left, front-right, back-left, back-right)
     64 the flower mechanism: the pollen pusher (the SPLITBOT bar on its two side arms);
        it turns about the short steel hex shafts at the front of the intake that the arms ride on
     1 the turret: the undershooter on the 66T pulley ring in the middle (450 degrees of travel)
     0 fixed
   Run: MINSZ=0.006 node convert-19450.mjs Main_stripped.glb out.b64 300000 */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {uninstance} from '@gltf-transform/functions';import draco3d from 'draco3d';import {MeshoptSimplifier,MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptSimplifier.ready;await MeshoptDecoder.ready;
const [,,IN,OUT,BUDGET='255000']=process.argv;const TARGET=+BUDGET,Q=16000,MINSZ=+(process.env.MINSZ||.012);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(IN);await doc.transform(uninstance());const sc=doc.getRoot().listScenes()[0];
let toG=(x,y,z)=>[z,y,-x];/* CAD (Y up, front +Z, right -X) -> game (x forward, y up, z right) before centring */
const parts=[];let DROP=0;
sc.traverse(nd=>{const m=nd.getMesh();if(!m)return;let c=nd,path=[];while(c){const n=c.getName();if(!/^occurrence|^mesh|^$/.test(n))path.unshift(n);c=c.getParentNode()}const nm=path[path.length-1]||'',grp=path.slice(1,3).join(' > '),full=path.join(' > ');
 if(/screw|Screw|Nut|nut |Washer|E-Clip|Shim|Pin$|Inner Race|Outer Race|^IR$|^OR$|LED|Sensor|Leads|Omni Wheel|Encoder|JST|Wheel Adaptor|A arm|A Arm|Quad Block|spring \(|Contact|MALE_|Pot \(|Board:|Plastic:|SheetMetal:|M[2-5] x|^pollen|^Origin Cube/i.test(nm)){DROP++;return}/* and the preloaded balls and the CAD's origin marker *//* small hardware and electronics: invisible at game scale */
 if(/NiMH Battery/.test(full)){DROP++;return}/* the battery (and its lead out the back) is left out */
 const M=nd.getWorldMatrix();
 for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),ix=pr.getIndices(),n=pos.getCount(),V=new Float32Array(n*3),v=[0,0,0];
  for(let i=0;i<n;i++){pos.getElement(i,v);const w=[0,1,2].map(a=>M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a]),g=toG(w[0],w[1],w[2]);V[i*3]=g[0];V[i*3+1]=g[1];V[i*3+2]=g[2]}
  const mat=pr.getMaterial(),cf=mat?mat.getBaseColorFactor():[.6,.6,.6,1];
  parts.push({grp,V,I:ix?Uint32Array.from(ix.getArray()):Uint32Array.from({length:n},(_,i)=>i),flag:0,col:[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round(cf[a]*255)))),name:nm,full})}});
/* weld vertices by position, measure each part */
for(const p of parts){const n=p.V.length/3,map=new Map(),rem=new Uint32Array(n),NV=[];for(let i=0;i<n;i++){const k=Math.round(p.V[i*3]*1e4)+','+Math.round(p.V[i*3+1]*1e4)+','+Math.round(p.V[i*3+2]*1e4);let j=map.get(k);if(j==null){j=NV.length/3;map.set(k,j);NV.push(p.V[i*3],p.V[i*3+1],p.V[i*3+2])}rem[i]=j}
 p.V=new Float32Array(NV);const I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a!==b&&b!==c&&a!==c)I.push(a,b,c)}p.I=new Uint32Array(I);
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<p.V.length;i+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],p.V[i+a]);mx[a]=Math.max(mx[a],p.V[i+a])}
 p.mn=mn;p.mx=mx;p.c=[0,1,2].map(a=>(mn[a]+mx[a])/2);p.diag=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])}
/* the wheels: every part in the drivetrain's "Wheels" sub-assemblies (hub, slant plates, rollers); centre the model between the four wheel hubs, floor at the wheels' bottom */
const WRE=/Standoff Wheel Assembly-Mirrored <\d+>/,WP=parts.filter(p=>WRE.test(p.full)),WG={};WP.forEach(p=>{const k=p.full.match(WRE)[0],g=WG[k]||(WG[k]={mn:[1e9,1e9,1e9],mx:[-1e9,-1e9,-1e9]});for(let a=0;a<3;a++){g.mn[a]=Math.min(g.mn[a],p.mn[a]);g.mx[a]=Math.max(g.mx[a],p.mx[a])}});
const WGC=Object.values(WG).map(g=>[0,1,2].map(a=>(g.mn[a]+g.mx[a])/2)),C=[0,0];WGC.forEach(c=>{C[0]+=c[0]/WGC.length;C[1]+=c[2]/WGC.length});const FY=Math.min(...WP.map(p=>p.mn[1]));
for(const p of parts){for(let i=0;i<p.V.length;i+=3){p.V[i]-=C[0];p.V[i+1]-=FY;p.V[i+2]-=C[1]}p.mn=[p.mn[0]-C[0],p.mn[1]-FY,p.mn[2]-C[1]];p.mx=[p.mx[0]-C[0],p.mx[1]-FY,p.mx[2]-C[1]];p.c=[p.c[0]-C[0],p.c[1]-FY,p.c[2]-C[1]]}
const WC={},WF={fl:8,fr:16,bl:24,br:32};
for(const p of parts){if(WRE.test(p.full)){const k=(p.c[0]>0?'f':'b')+(p.c[2]<0?'l':'r');p.flag=WF[k];WC[k]=WGC[Object.keys(WG).indexOf(p.full.match(WRE)[0])].map((v,a)=>v-(a===0?C[0]:a===1?FY:C[1]))}}
/* the flower pivot: the short steel hex shafts at the front of the intake that the pollen pusher's side arms turn on */const PV=parts.find(p=>/Intake <1> > 2106 Series Stainless Steel Rex Shaft <\d+>|Intake <1> > 2106 Series Stainless Steel Rex Shaft$/.test(p.full)&&p.mx[2]-p.mn[2]>.07);const PX=PV.c[0],PY=PV.c[1];console.log('flower pivot',PV.full,'x',PX.toFixed(4),'y',PY.toFixed(4));
for(const p of parts)if(/^Main > Pollen Pusher V2 <1>/.test(p.full))p.flag=64;/* the SPLITBOT bar and its two side arms; the intake itself stays still */
/* the turret: the undershooter parts on the 66T pulley ring (its centre is the turret axis), not the ball guides that run the length of the robot */
const RING=parts.find(p=>/66T HTD Pulley/.test(p.name));const TX=RING.c[0],TZ=RING.c[2];console.log('turret axis x',TX.toFixed(4),'z',TZ.toFixed(4));
for(const p of parts)if(/^Main > Undershooter V2 <1>/.test(p.full)&&!/Outer Guide|Middle Guide|Cover|Simplified Camera|Top Plate|Bloc 01/.test(p.full)&&Math.hypot(p.c[0]-TX,p.c[2]-TZ)<.12)p.flag=1;
const TRP=parts.filter(p=>p.flag===1);console.log('turret parts',TRP.length,'box',[0,1,2].map(a=>Math.min(...TRP.map(p=>p.mn[a])).toFixed(3)).join(','),'..',[0,1,2].map(a=>Math.max(...TRP.map(p=>p.mx[a])).toFixed(3)).join(','));
const FW=parts.filter(p=>/5mm Steel Flywheel|Rhino Wheel/.test(p.name));if(FW.length)console.log('flywheel box',[0,1,2].map(a=>Math.min(...FW.map(p=>p.mn[a])).toFixed(3)).join(','),'..',[0,1,2].map(a=>Math.max(...FW.map(p=>p.mx[a])).toFixed(3)).join(','));
const FLP=parts.filter(p=>p.flag===64);console.log('flower parts',FLP.length,'box',[0,1,2].map(a=>Math.min(...FLP.map(p=>p.mn[a])).toFixed(3)).join(','),'..',[0,1,2].map(a=>Math.max(...FLP.map(p=>p.mx[a])).toFixed(3)).join(','));
console.log('floor',FY.toFixed(4),'| centre',C.map(v=>v.toFixed(4)).join(','),'| wheel parts',WP.length);
const sh=[];if(sh.length){const b=[0,1,2].map(a=>Math.min(...sh.map(p=>p.mn[a]))).concat([0,1,2].map(a=>Math.max(...sh.map(p=>p.mx[a]))));console.log('flywheel box',b.map(v=>v.toFixed(3)).join(' '))}
/* the mecanum rollers are thousands of tiny separate pieces the simplifier can't merge: cluster their vertices onto a 3.5 mm grid instead */
function cluster(p,g){const map=new Map(),acc=[],rem=new Uint32Array(p.V.length/3);for(let i=0;i<p.V.length/3;i++){const k=Math.floor(p.V[i*3]/g)+','+Math.floor(p.V[i*3+1]/g)+','+Math.floor(p.V[i*3+2]/g);let j=map.get(k);if(j==null){j=acc.length;map.set(k,j);acc.push([0,0,0,0])}const a=acc[j];a[0]+=p.V[i*3];a[1]+=p.V[i*3+1];a[2]+=p.V[i*3+2];a[3]++;rem[i]=j}
 p.V=new Float32Array(acc.length*3);acc.forEach((a,j)=>{p.V[j*3]=a[0]/a[3];p.V[j*3+1]=a[1]/a[3];p.V[j*3+2]=a[2]/a[3]});const seen=new Set(),I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join(',');if(seen.has(k))continue;seen.add(k);I.push(a,b,c)}p.I=new Uint32Array(I)}
let CL=0;for(const p of parts)if(p.flag>=8&&p.flag<=32||p.I.length/3>5000){const b=p.I.length/3;cluster(p,p.flag>=8&&p.flag<=32?.003:.0015);CL+=b-p.I.length/3}/* and the other very dense meshes, on a 1.5 mm grid (finer than before, so the outside plates keep their shape) */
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
console.log('wheel centres',JSON.stringify(Object.fromEntries(Object.entries(WC).map(([k,v])=>[k,v.map(x=>+x.toFixed(4))]))),'| wheel parts',enc.filter(e=>e.flag>=8&&e.flag<=32).length);
console.log('base64',(fs.statSync(OUT).size/1048576).toFixed(2),'MB');
