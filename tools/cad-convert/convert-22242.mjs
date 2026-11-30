/* Convert 22242 Alpha Dogs' BIOBUZZ robot "Omega" (GLB, Y up, front = -Z, meshopt/quantized) into the game's model format (BBD.GLD6):
   game frame x forward, y up, z right; origin at the centre of the robot, on the floor (where the mecanum wheels touch).
   Part flags (stored as the vertex alpha byte the shader reads):
     255 the front turret (nectar), 154 the back turret (pollen): everything that rides each 80-tooth turret ring gear
     8/16/24/32 the four mecanum wheels (front-left, front-right, back-left, back-right) and what turns with them
     64 the flower arm (v2 CAD: swings about its servo gear), 229 the nine front intake star wheels, 37 the four behind them, 90 the three inner star wheels (they spin while the intake runs)
     0 fixed.
   Prints both turret axes, the wheel centres and the star centres, which js/sim.js uses.
   Run: MINSZ=0.012 node convert-22242.mjs in.glb out.b64 255000 */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {uninstance} from '@gltf-transform/functions';import draco3d from 'draco3d';import {MeshoptSimplifier,MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptSimplifier.ready;await MeshoptDecoder.ready;
const [,,IN,OUT,BUDGET='255000']=process.argv;const TARGET=+BUDGET,Q=16000,MINSZ=+(process.env.MINSZ||.012);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(IN);await doc.transform(uninstance());const sc=doc.getRoot().listScenes()[0];
const ZUP=!!process.env.ZUP;/* the v2 CAD export is Z up: turn it to Y up first */
const toG=(x,y,z)=>[-z,y,x];/* CAD -> game (floor offset applied below) */
const parts=[];let DROP=0;
sc.traverse(nd=>{const m=nd.getMesh();if(!m)return;let nm='',c=nd;while(c&&!nm){if(!/^occurrence|^mesh|^$/.test(c.getName()))nm=c.getName();c=c.getParentNode()}
 if(/screw|Screw|Nut|nut |Washer|Standoff|Collar|Spacer|Bushing|Bearing/.test(nm)){DROP++;return}/* small hardware: invisible at game scale */
 const M=nd.getWorldMatrix();
 for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),ix=pr.getIndices(),n=pos.getCount(),V=new Float32Array(n*3),v=[0,0,0];
  for(let i=0;i<n;i++){pos.getElement(i,v);const w0=[0,1,2].map(a=>M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a]),w=ZUP?[w0[0],w0[2],-w0[1]]:w0,g=toG(w[0],w[1],w[2]);V[i*3]=g[0];V[i*3+1]=g[1];V[i*3+2]=g[2]}
  const mat=pr.getMaterial(),cf=mat?mat.getBaseColorFactor():[.6,.6,.6,1];
  parts.push({V,I:ix?Uint32Array.from(ix.getArray()):Uint32Array.from({length:n},(_,i)=>i),flag:0,col:[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round(cf[a]*255)))),name:nm})}});
/* weld vertices by position, measure each part */
for(const p of parts){const n=p.V.length/3,map=new Map(),rem=new Uint32Array(n),NV=[];for(let i=0;i<n;i++){const k=Math.round(p.V[i*3]*1e4)+','+Math.round(p.V[i*3+1]*1e4)+','+Math.round(p.V[i*3+2]*1e4);let j=map.get(k);if(j==null){j=NV.length/3;map.set(k,j);NV.push(p.V[i*3],p.V[i*3+1],p.V[i*3+2])}rem[i]=j}
 p.V=new Float32Array(NV);const I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a!==b&&b!==c&&a!==c)I.push(a,b,c)}p.I=new Uint32Array(I);
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<p.V.length;i+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],p.V[i+a]);mx[a]=Math.max(mx[a],p.V[i+a])}
 p.mn=mn;p.mx=mx;p.c=[0,1,2].map(a=>(mn[a]+mx[a])/2);p.diag=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])}
/* the floor: where the mecanum wheels touch */
const mec=parts.filter(p=>/Mecanum/.test(p.name)),FY=Math.min(...mec.map(p=>p.mn[1]));
for(const p of parts){for(let i=1;i<p.V.length;i+=3)p.V[i]-=FY;p.mn[1]-=FY;p.mx[1]-=FY;p.c[1]-=FY}
/* the two turrets: the 80-tooth ring gears; front one = nectar */
const rings=parts.filter(p=>/80T/.test(p.name)).sort((a,b)=>b.c[0]-a.c[0]);if(rings.length!==2)throw new Error('expected 2 turret ring gears, found '+rings.length);
const AX=rings.map(p=>[p.c[0],p.c[2]]),TY=Math.min(...rings.map(p=>p.mn[1]))-.007;
/* wheel centres (x, y) for each corner */
const WC={};for(const p of mec){const k=(p.c[0]>0?'f':'b')+(p.c[2]<0?'l':'r');WC[k]=[p.c[0],p.c[1],p.c[2]]}
const WF={fl:8,fr:16,bl:24,br:32};
for(const p of parts){
 if(/Helical 2M 22T/.test(p.name)||(/^Part 3$/.test(p.name)&&p.c[0]>.3&&p.c[1]<.06)){p.flag=64;continue}/* the flower arm (v2): the orange Z arm on its 22-tooth gear and the short bar across its end */
 if(/Compliant Star/.test(p.name)){p.flag=p.c[0]>.22?229:p.c[0]>.1?37:90;continue}
 if(/80T/.test(p.name)){p.flag=p===rings[0]?255:154;continue}
 const k=(p.c[0]>0?'f':'b')+(p.c[2]<0?'l':'r'),w=WC[k];
 if(w&&Math.abs(p.c[2])>.12&&Math.hypot(p.c[0]-w[0],p.c[1]-w[1])<.015&&p.diag<.13){p.flag=WF[k];continue}/* the wheel and the pulley, hub and plates bolted to it */
 if(p.mn[1]>=TY&&!/20T|Part 47|Part 51/.test(p.name)){const d=AX.map(a=>Math.hypot(p.c[0]-a[0],p.c[2]-a[1]));const i=d[0]<d[1]?0:1;if(d[i]<.11)p.flag=i===0?255:154}}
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
console.log('floor offset',FY.toFixed(4),'| model box',box(()=>true));
console.log('turret axes (x,z): front/nectar',AX[0].map(v=>v.toFixed(4)).join(','),' back/pollen',AX[1].map(v=>v.toFixed(4)).join(','),'| turret base height',TY.toFixed(3));
console.log('front turret box',box(e=>e.flag===255),'| back turret box',box(e=>e.flag===154));
console.log('flywheels:',enc.filter(e=>/Stealth/.test(e.p.name)).map(e=>e.flag+'@'+e.p.c.map(v=>v.toFixed(3)).join(',')).join('  '));
console.log('wheel centres',JSON.stringify(Object.fromEntries(Object.entries(WC).map(([k,v])=>[k,v.map(x=>+x.toFixed(4))]))));
console.log('star centres: front',cen(e=>e.flag===229),'| middle',cen(e=>e.flag===37),'| inner',cen(e=>e.flag===90));
console.log('flower arm box',box(e=>e.flag===64));console.log('base64',(fs.statSync(OUT).size/1048576).toFixed(2),'MB');
