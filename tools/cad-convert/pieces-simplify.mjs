/* Step 2: welds (0.3 mm) and simplifies the parts from parts_raw.json (meshoptimizer: sample ~700, clip ~500 triangles), turns them into
   the game's frame (open side +y, long axis z; the clip on the -z end, its hook rising out past the end and curling toward the open side)
   and writes itd/pieces.json. */
import {MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';
await MeshoptSimplifier.ready;
const raw=JSON.parse(fs.readFileSync('parts_raw.json'));
function weld(P,I,eps){const map=new Map(),NP=[],rem=[];for(let i=0;i<P.length/3;i++){const k=Math.round(P[i*3]/eps)+','+Math.round(P[i*3+1]/eps)+','+Math.round(P[i*3+2]/eps);let j=map.get(k);if(j==null){j=NP.length/3;map.set(k,j);NP.push(P[i*3],P[i*3+1],P[i*3+2])}rem.push(j)}
  const NI=[];for(let k=0;k<I.length;k+=3){const a=rem[I[k]],b=rem[I[k+1]],c=rem[I[k+2]];if(a!==b&&b!==c&&a!==c)NI.push(a,b,c)}return{P:new Float32Array(NP),I:new Uint32Array(NI)}}
/* part frame -> game frame: sample open side +x, width y, length z 0..0.089  ->  game open side +y, width x, length z centred */
const toGame={sample:(x,y,z)=>[-y,x,z-.0445],clip:(x,y,z)=>[-(z-.0127),x-.0185,-.0445-y]/* on the END: the hook rises straight out past the end (clip up = sample -z) and curls toward the open side; its post and leg inside the box, against the floor and the rim */};
const out={};
for(const [key,target] of [['sample',700],['clip',500]]){const w=weld(raw[key].P,raw[key].I,3e-4);
  /* drop tiny separate shells (embossed lettering, logo) that keep the simplifier from reducing the mesh */
  {const n=w.P.length/3,par=new Int32Array(n).map((_,i)=>i),f=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};for(let k=0;k<w.I.length;k+=3){const a=f(w.I[k]),b=f(w.I[k+1]),c=f(w.I[k+2]);par[a]=b;par[f(c)]=f(b)}
   const box=new Map();for(let i=0;i<n;i++){const r=f(i);let bb=box.get(r);if(!bb){bb=[9,9,9,-9,-9,-9];box.set(r,bb)}for(let a=0;a<3;a++){bb[a]=Math.min(bb[a],w.P[i*3+a]);bb[a+3]=Math.max(bb[a+3],w.P[i*3+a])}}
   const big=r=>{const bb=box.get(r);return Math.max(bb[3]-bb[0],bb[4]-bb[1],bb[5]-bb[2])>.012};const keep=[];for(let k=0;k<w.I.length;k+=3)if(big(f(w.I[k])))keep.push(w.I[k],w.I[k+1],w.I[k+2]);
   console.log(key,'shells',box.size,'kept tris',keep.length/3,'of',w.I.length/3);w.I=new Uint32Array(keep)}
  let lo=0,hi=.08,best=null;for(let it=0;it<22;it++){const e=(lo+hi)/2;const [ix]=MeshoptSimplifier.simplify(w.I,w.P,3,target*3,e);if(ix.length/3>target)lo=e;else{hi=e;best=ix}}if(!best)best=MeshoptSimplifier.simplify(w.I,w.P,3,target*3,hi)[0];
  const used=new Map(),NP=[],NI=[];for(const i of best){let j=used.get(i);if(j==null){j=NP.length/3;used.set(i,j);NP.push(...toGame[key](w.P[i*3],w.P[i*3+1],w.P[i*3+2]))}NI.push(j)}
  out[key]={p:NP.map(v=>Math.round(v*1e5)/1e5),i:NI};console.log(key,'welded verts',w.P.length/3,'tris',w.I.length/3,'-> tris',NI.length/3,'verts',NP.length/3,'err',hi.toFixed(5))}
fs.writeFileSync('../../itd/pieces.json',JSON.stringify(out));console.log('bytes',fs.statSync('../../itd/pieces.json').size);
