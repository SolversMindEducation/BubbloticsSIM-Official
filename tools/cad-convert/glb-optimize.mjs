/* make a CAD GLB light enough for the game: expand repeats, drop parts smaller than MIN metres (screws, rivets), weld, simplify, prune, Draco */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,KHRDracoMeshCompression} from '@gltf-transform/extensions';import {uninstance,weld,simplify,prune,dedup} from '@gltf-transform/functions';import draco3d from 'draco3d';import {MeshoptSimplifier} from 'meshoptimizer';
const [,,IN,OUT,MIN='0.015',ERR='0.002',KEEP='']=process.argv;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const doc=await io.read(IN);await doc.transform(uninstance());const keep=KEEP?new RegExp(KEEP):null;
function path(n){let s='',c=n;while(c){s=(c.getName()||'')+'/'+s;c=c.getParentNode()}return s}
let dropped=0;const tri=()=>{let t=0;doc.getRoot().listScenes()[0].traverse(n=>{const m=n.getMesh();if(m)for(const p of m.listPrimitives())t+=(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3});return t};
const t0=tri();
doc.getRoot().listScenes()[0].traverse(n=>{const m=n.getMesh();if(!m)return;if(keep&&keep.test(path(n)))return;const M=n.getWorldMatrix();let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
 for(const p of m.listPrimitives()){const pos=p.getAttribute('POSITION'),v=[0,0,0];for(let i=0;i<pos.getCount();i+=Math.max(1,pos.getCount()>>6)){pos.getElement(i,v);for(let a=0;a<3;a++){const w=M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a];mn[a]=Math.min(mn[a],w);mx[a]=Math.max(mx[a],w)}}}
 if(Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])<+MIN){n.setMesh(null);dropped++}});
/* drop normals so pieces split at sharp edges weld back together (the game shades flat, like BIOBUZZ) */
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){const nA=p.getAttribute('NORMAL');if(nA)p.setAttribute('NORMAL',null)}
await doc.transform(prune(),dedup(),weld());
/* simplify every part to an ABSOLUTE error (metres), searching for the error that fits the triangle budget BUDGET */
await MeshoptSimplifier.ready;const BUDGET=+(process.env.BUDGET||400000);const prims=[];
doc.getRoot().listScenes()[0].traverse(n=>{const m=n.getMesh();if(!m)return;const M=n.getWorldMatrix(),sc=Math.cbrt(Math.abs(M[0]*(M[5]*M[10]-M[6]*M[9])-M[4]*(M[1]*M[10]-M[2]*M[9])+M[8]*(M[1]*M[6]-M[2]*M[5])))||1;for(const p of m.listPrimitives())if(p.getIndices())prims.push({p,sc})});
const uses=new Map();prims.forEach(e=>uses.set(e.p,(uses.get(e.p)||0)+1));const uniq=[...new Map(prims.map(e=>[e.p,e])).values()];
const data=uniq.map(e=>{const pos=e.p.getAttribute('POSITION').getArray(),idx=Uint32Array.from(e.p.getIndices().getArray());return{e,n:uses.get(e.p),pos:pos instanceof Float32Array?pos:Float32Array.from(pos),idx,scale:MeshoptSimplifier.getScale(pos instanceof Float32Array?pos:Float32Array.from(pos),3)*e.sc}});
function run(err,apply){let t=0;for(const d of data){let I=d.idx;if(I.length>12){const [r]=MeshoptSimplifier.simplify(d.idx,d.pos,3,3,err/Math.max(1e-6,d.scale),[]);if(r.length>=3)I=r}t+=I.length/3*d.n;if(apply){const acc=d.e.p.getIndices();acc.setArray(new Uint32Array(I))}}return t}
if(process.env.REPORT){const rows=data.map(d=>{let I=d.idx;if(I.length>36){const [r]=MeshoptSimplifier.simplify(d.idx,d.pos,3,36,.0005/Math.max(1e-6,d.scale),[]);if(r.length>=3)I=r}return[I.length/3*d.n,d.n,I.length/3,(d.scale*1000).toFixed(0),d.e.p.getAttribute('POSITION').getCount()]}).sort((a,b)=>b[0]-a[0]);console.log('total at 0.5mm',rows.reduce((s,r)=>s+r[0],0));rows.slice(0,15).forEach(r=>console.log('tris*uses',r[0],'uses',r[1],'tris',r[2],'size mm',r[3],'verts',r[4]));const byUses=rows.filter(r=>r[1]>=20).reduce((s,r)=>s+r[0],0);console.log('from parts used 20+ times',byUses);process.exit(0)}
let lo=.00005,hi=.01,best=hi;for(let i=0;i<14;i++){const mid=Math.sqrt(lo*hi);if(run(mid,false)>BUDGET)lo=mid;else{hi=mid;best=mid}}
console.log('absolute error',(best*1000).toFixed(2),'mm');run(best,true);await doc.transform(prune());
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,quantizationBits:{POSITION:14,NORMAL:8}});
await io.write(OUT,doc);console.log('triangles',t0,'->',tri(),'| small parts dropped',dropped);
