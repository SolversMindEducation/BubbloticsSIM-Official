/* Convert the 35858 CAD (GLB) into the game's model format (BBD.GLD): one part per placed mesh, sorted big to small,
   aligned to the game's robot frame, lift parts raised to the "lift up" pose and tagged by stage, turret parts tagged. */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {uninstance} from '@gltf-transform/functions';import draco3d from 'draco3d';import {MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';
await MeshoptSimplifier.ready;
const [,,IN,OUT,BUDGET='400000']=process.argv;const TARGET=+BUDGET,DX=-.07,Q=16000;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule()});
const doc=await io.read(IN);await doc.transform(uninstance());const root=doc.getRoot().listScenes()[0].listChildren()[0];
/* old model point cloud, to decide each lift part's stage */
const O=JSON.parse(fs.readFileSync('oldpts.json'));const C=.01,grid=new Map();const key=(x,y,z)=>Math.floor(x/C)+','+Math.floor(y/C)+','+Math.floor(z/C);O.forEach(p=>{const k=key(p[1],p[2],p[3]);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(p)});
function near(x,y,z){let best=.0004;const ix=Math.floor(x/C),iy=Math.floor(y/C),iz=Math.floor(z/C);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){const L=grid.get((ix+a)+','+(iy+b)+','+(iz+c));if(!L)continue;for(const p of L){const d=(p[1]-x)**2+(p[2]-y)**2+(p[3]-z)**2;if(d<best)best=d}}return Math.sqrt(best)}
const parts=[];let skipped={ball:0,ramp:0};
/* the repeated parts (screws, bearings...) were moved to the top of the scene by the file's compression: handled after the named groups */
const sceneRoots=doc.getRoot().listScenes()[0].listChildren(),loose=sceneRoots.filter(n=>n!==root);
for(const top of root.listChildren()){const tn=top.getName();if(/Pollen/.test(tn)){skipped.ball++;continue}const grp=/Turret/.test(tn)?'T':/Random Doc/.test(tn)?'L':'B';
 top.traverse(nd=>{const m=nd.getMesh();if(!m)return;let pn='',c=nd;while(c&&c!==root){pn=c.getName()+'/'+pn;c=c.getParentNode()}if(/35858-02-000[89]-3DP/.test(pn)){skipped.ramp++;return}if(/35858-05-0006-PC/.test(pn)){skipped.plate=(skipped.plate||0)+1;return}/* the lift's clear plate: the game draws its own see-through one */
  const M=nd.getWorldMatrix();
  /* the turret's base plate and everything under it (servos, drive gears, shafts, brackets) and the LED strips on it stay put; only the parts on the bearing turn */
  let g2=grp;if(grp==='T'&&((/\/Turret <1>\//.test(pn)&&!/35858-03-000[12356]|X-Contact Bearing/.test(pn))||/PRISM LED/.test(pn)))g2='B';
  for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),ix=pr.getIndices(),n=pos.getCount(),V=new Float32Array(n*3),v=[0,0,0];
   for(let i=0;i<n;i++){pos.getElement(i,v);for(let a=0;a<3;a++)V[i*3+a]=M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a];V[i*3]+=DX}
   let I=ix?Uint32Array.from(ix.getArray()):Uint32Array.from({length:n},(_,i)=>i);
   const mat=pr.getMaterial(),cf=mat?mat.getBaseColorFactor():[.6,.6,.6,1];
   parts.push({V,I,grp:g2,col:[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round(cf[a]*255)))),name:pn})}})}
/* loose repeated parts: each joins the group of the named part it is touching (nearest point), and is skipped if it sits on the ramp or the ball */
{const G2=.01,gg=new Map();const k2=(x,y,z)=>Math.floor(x/G2)+','+Math.floor(y/G2)+','+Math.floor(z/G2);
 for(const p of parts){const n=p.V.length/3,st=Math.max(1,Math.floor(n/200));for(let i=0;i<n;i+=st){const k=k2(p.V[i*3],p.V[i*3+1],p.V[i*3+2]);let a=gg.get(k);if(!a)gg.set(k,a=[]);a.push([p.V[i*3],p.V[i*3+1],p.V[i*3+2],p.grp])}}
 function grpAt(x,y,z){let best=1e9,g='B';const ix=Math.floor(x/G2),iy=Math.floor(y/G2),iz=Math.floor(z/G2);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let c=-3;c<=3;c++){const L=gg.get((ix+a)+','+(iy+b)+','+(iz+c));if(!L)continue;for(const q of L){const d=(q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2;if(d<best){best=d;g=q[3]}}}return g}
 let nl=0;for(const top of loose)top.traverse(nd=>{const m=nd.getMesh();if(!m)return;const M=nd.getWorldMatrix();
  for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),ix=pr.getIndices(),n=pos.getCount(),V=new Float32Array(n*3),v=[0,0,0];let cx=0,cy=0,cz=0;
   for(let i=0;i<n;i++){pos.getElement(i,v);for(let a=0;a<3;a++)V[i*3+a]=M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a];V[i*3]+=DX;cx+=V[i*3];cy+=V[i*3+1];cz+=V[i*3+2]}
   cx/=n;cy/=n;cz/=n;let g=grpAt(cx,cy,cz);if(g==='T'&&cy<.219&&Math.hypot(cx+.0207,cz)>.07)g='B';/* under the turret plate and outside the bearing: fixed to the robot */const mat=pr.getMaterial(),cf=mat?mat.getBaseColorFactor():[.6,.6,.6,1];
   parts.push({V,I:ix?Uint32Array.from(ix.getArray()):Uint32Array.from({length:n},(_,i)=>i),grp:g,col:[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round(cf[a]*255)))),name:'(repeated) '+(nd.getName()||m.getName())});nl++}});
 console.log('repeated parts placed',nl)}
/* turret: in this CAD the shooter faces straight ahead; the game's turret angle 0 has it at +38 degrees (YOFF), so turn every turret part by that much round the turret's pivot */
{const YOFF=.6632,PX=-.0207,PZ=0,c=Math.cos(YOFF),s=Math.sin(YOFF);for(const p of parts){if(p.grp!=='T')continue;for(let i=0;i<p.V.length;i+=3){const x=p.V[i]-PX,z=p.V[i+2]-PZ;p.V[i]=x*c-z*s+PX;p.V[i+2]=x*s+z*c+PZ}}}
/* lift: which stage each part belongs to (0 fixed, 1 middle stage +18 cm, 2 top carriage +36 cm when the lift is up) */
const RAISE=[0,.18,.36];
for(const p of parts){if(p.grp!=='L'){p.stage=0;continue}const n=p.V.length/3,st=Math.max(1,Math.floor(n/80));let best=[1e9,0];for(let s=0;s<3;s++){let sum=0,c=0;for(let i=0;i<n;i+=st){sum+=near(p.V[i*3],p.V[i*3+1]+RAISE[s],p.V[i*3+2]);c++}sum/=c;if(sum<best[0]-1e-5)best=[sum,s]}p.stage=best[1];if(p.stage)for(let i=0;i<n;i++)p.V[i*3+1]+=RAISE[p.stage]}
/* weld vertices by position, measure each part */
for(const p of parts){const n=p.V.length/3,map=new Map(),rem=new Uint32Array(n),NV=[];for(let i=0;i<n;i++){const k=Math.round(p.V[i*3]*1e5)+','+Math.round(p.V[i*3+1]*1e5)+','+Math.round(p.V[i*3+2]*1e5);let j=map.get(k);if(j==null){j=NV.length/3;map.set(k,j);NV.push(p.V[i*3],p.V[i*3+1],p.V[i*3+2])}rem[i]=j}
 p.V=new Float32Array(NV);const I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a!==b&&b!==c&&a!==c)I.push(a,b,c)}p.I=new Uint32Array(I);
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<p.V.length;i+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],p.V[i+a]);mx[a]=Math.max(mx[a],p.V[i+a])}p.diag=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])}
const total=parts.reduce((s,p)=>s+p.I.length/3,0);
/* simplify: drop parts smaller than MINSZ, simplify the rest to an error of ERR metres; search ERR/MINSZ to fit the budget */
function build(ERR,MINSZ){let tris=0;const out=[];for(const p of parts){if(p.diag<MINSZ||p.I.length<3)continue;let I=p.I;if(I.length>36){const tgt=Math.max(36,Math.floor(I.length*.02/3)*3);const [r]=MeshoptSimplifier.simplify(I,p.V,3,tgt,ERR/Math.max(1e-6,MeshoptSimplifier.getScale(p.V,3)),['LockBorder']);if(r.length>=3)I=r}
  tris+=I.length/3;out.push({p,I})}return{out,tris}}
let lo=.00005,hi=.006,MINSZ=+(process.env.MINSZ||.008),res=null;for(let it=0;it<16;it++){const mid=Math.sqrt(lo*hi),r=build(mid,MINSZ);if(r.tris>TARGET)lo=mid;else{hi=mid;res={...r,err:mid}}}
if(!res){res={...build(hi,MINSZ),err:hi}}
/* compact each part's vertices, split anything over 65535, sort big to small, encode */
const enc=[];for(const {p,I} of res.out){const used=new Map(),V=[],F=[];for(const ix of I){let j=used.get(ix);if(j==null){j=V.length/3;used.set(ix,j);V.push(p.V[ix*3],p.V[ix*3+1],p.V[ix*3+2])}F.push(j)}
 if(V.length/3>65535)throw new Error('part too big after simplify: '+p.name);const flag=p.grp==='T'?1:p.stage===1?2:p.stage===2?3:0;enc.push({flag,col:p.col,V,F,diag:p.diag})}
enc.sort((a,b)=>b.diag-a.diag);
const NV=enc.reduce((s,e)=>s+e.V.length/3,0),NF=enc.reduce((s,e)=>s+e.F.length/3,0);const buf=Buffer.alloc(4+enc.length*8+NV*6+NF*6);let o=0;buf.writeUInt32LE(enc.length,o);o+=4;
for(const e of enc){buf[o]=e.flag;buf[o+1]=e.col[0];buf[o+2]=e.col[1];buf[o+3]=e.col[2];buf.writeUInt16LE(e.V.length/3,o+4);buf.writeUInt16LE(e.F.length/3,o+6);o+=8}
for(const e of enc)for(const x of e.V){buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x*Q))),o);o+=2}
for(const e of enc)for(const f of e.F){buf.writeUInt16LE(f,o);o+=2}
fs.writeFileSync(OUT,buf.toString('base64'));
const fl=[0,0,0,0];enc.forEach(e=>fl[e.flag]++);
console.log('source triangles',total,'| kept parts',enc.length,'of',parts.length,'(skipped ball parts',skipped.ball,', ramp parts',skipped.ramp,', lift clear plate',skipped.plate,')');
console.log('model triangles',NF,'verts',NV,'| simplify error',(res.err*1000).toFixed(2),'mm | parts by tag: plain',fl[0],'turret',fl[1],'lift middle',fl[2],'lift top',fl[3]);
console.log('encoded',(buf.length/1048576).toFixed(2),'MB -> base64',(fs.statSync(OUT).size/1048576).toFixed(2),'MB');
