/* Convert 11329 ICE Robotics' BIOBUZZ CAD (GLB, Z up, front = -Y) into the game's model format (BBD.GLD5, like 36077's GLD4):
   game frame x forward, y up, z right; origin at the centre between the wheels, on the floor.
   Part flags (stored as the vertex alpha byte the shader reads): 1 turret (everything that rides the turret bearing), 8/16/24/32 the four
   mecanum wheels (front-left, front-right, back-left, back-right) so they spin, 64 the flower bar (swings down about its pivot), 101 the shot blocker (slides up its rails), 0 fixed.
   Large thin white plates are clear polycarbonate: they go last in the file and BBD.GLD5.glass is the index of the first one, so the game draws them see-through. */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {uninstance} from '@gltf-transform/functions';import draco3d from 'draco3d';import {MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';
await MeshoptSimplifier.ready;
const [,,IN,OUT,BUDGET='260000']=process.argv;const TARGET=+BUDGET,Q=16000,MINSZ=+(process.env.MINSZ||.012);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule()});
const doc=await io.read(IN);await doc.transform(uninstance());const sc=doc.getRoot().listScenes()[0];
console.log('scene roots',sc.listChildren().length);
const AX=[-.001,-.008],TZ=.300;/* turret bearing axis (CAD x,y) and the height above which parts on it turn */
const toG=(x,y,z)=>[-y,z-.003,-x];/* CAD -> game; the wheels touch the floor at CAD z = 0.003 */
const parts=[];let DROP=0,WIRES=0;
sc.traverse(nd=>{const m=nd.getMesh();if(!m)return;let pn='',c=nd;while(c){pn=c.getName()+'/'+pn;c=c.getParentNode()}
 if(/screw|Locknut|Washer|Heat Insert|Button M4|XT30|JST|PH-[34]|XH-4|VH-2|Servo Connector|servo connector|Encoder|e-clip|Shim|MALE_90|Copy of|connectors <|Pinpoint|Floodgate Switch|Ball Linkage/i.test(pn)){DROP++;return}/* small hardware and wiring: invisible at game scale */
 {const sg=pn.split('/').filter(x=>x&&!/^occurrence|^mesh/.test(x));if(sg[sg.length-1]==='Main'||sg[sg.length-2]==='Main'){DROP++;WIRES++;return}}/* the wiring: loose coloured parts straight under the top assembly */
 const M=nd.getWorldMatrix(),inShooter=/shooterNew/.test(pn),inTurret=/\/Turret <1>\//.test(pn),wheel=/104mm Mecanum Wheel|Drive Wheel (Pulley|Outer Spacer|Inner Spacer)/.test(pn),bar=/Flower Bar (L|R|Carbon Rod|Mount|Pivot Bushing)/.test(pn),blk=/flower <1>\/.*(LEX - Flower Wall|SLIDER_SAR230|Gusseted Angle Mount|Flower Wall Gusset Spacer)/.test(pn),fixed=/LEX - Turret Plate|Turret Servo Mount|Melon Super Servo|Torque Servo/.test(pn);
 for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),ix=pr.getIndices(),n=pos.getCount(),V=new Float32Array(n*3),v=[0,0,0];let cx=0,cy=0,cz=0;
  for(let i=0;i<n;i++){pos.getElement(i,v);const w=[0,1,2].map(a=>M[a]*v[0]+M[4+a]*v[1]+M[8+a]*v[2]+M[12+a]);cx+=w[0];cy+=w[1];cz+=w[2];const g=toG(w[0],w[1],w[2]);V[i*3]=g[0];V[i*3+1]=g[1];V[i*3+2]=g[2]}
  cx/=n;cy/=n;cz/=n;let flag=0;
  if(blk)flag=101;/* the shot blocker: the clear wall and the moving half of its two slides */else if(bar)flag=64;else if(wheel){flag=cy<0?(cx>0?8:16):(cx>0?24:32)/* CAD -y is the front, CAD -x the right */}
  else if(!fixed&&(inShooter||(cz>TZ&&Math.hypot(cx-AX[0],cy-AX[1])<.075&&(inTurret||/Turret|shooter/i.test(pn)))||(cz>.329&&Math.hypot(cx-AX[0],cy-AX[1])<.075)))flag=1;
  const mat=pr.getMaterial(),cf=mat?mat.getBaseColorFactor():[.6,.6,.6,1];
  if(flag===1&&/belt/i.test(pn))flag=0;/* the turret drive belt stays put: it runs from the fixed motor pulley round the bearing, it doesn't turn with the turret */
  parts.push({V,I:ix?Uint32Array.from(ix.getArray()):Uint32Array.from({length:n},(_,i)=>i),flag,col:[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round(cf[a]*255)))),name:pn})}});
/* weld vertices by position, measure each part */
for(const p of parts){const n=p.V.length/3,map=new Map(),rem=new Uint32Array(n),NV=[];for(let i=0;i<n;i++){const k=Math.round(p.V[i*3]*1e4)+','+Math.round(p.V[i*3+1]*1e4)+','+Math.round(p.V[i*3+2]*1e4);let j=map.get(k);if(j==null){j=NV.length/3;map.set(k,j);NV.push(p.V[i*3],p.V[i*3+1],p.V[i*3+2])}rem[i]=j}
 p.V=new Float32Array(NV);const I=[];for(let t=0;t<p.I.length;t+=3){const a=rem[p.I[t]],b=rem[p.I[t+1]],c=rem[p.I[t+2]];if(a!==b&&b!==c&&a!==c)I.push(a,b,c)}p.I=new Uint32Array(I);
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<p.V.length;i+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],p.V[i+a]);mx[a]=Math.max(mx[a],p.V[i+a])}p.diag=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]);p.mn=mn;p.mx=mx}
const total=parts.reduce((s,p)=>s+p.I.length/3,0);
function build(ERR){let tris=0;const out=[];for(const p of parts){if(p.diag<MINSZ||p.I.length<3)continue;let I=p.I;if(I.length>36){const tgt=36;const [r]=MeshoptSimplifier.simplify(I,p.V,3,tgt,ERR/Math.max(1e-6,MeshoptSimplifier.getScale(p.V,3)));if(r.length>=3)I=r}tris+=I.length/3;out.push({p,I})}return{out,tris}}
let lo=.00005,hi=.02,res=null;for(let it=0;it<16;it++){const mid=Math.sqrt(lo*hi),r=build(mid);if(r.tris>TARGET)lo=mid;else{hi=mid;res={...r,err:mid}}}if(!res)res={...build(hi),err:hi};
const enc=[];for(const {p,I} of res.out){const used=new Map(),V=[],F=[];for(const ix of I){let j=used.get(ix);if(j==null){j=V.length/3;used.set(ix,j);V.push(p.V[ix*3],p.V[ix*3+1],p.V[ix*3+2])}F.push(j)}
 if(V.length/3>65535)throw new Error('part too big: '+p.name);const ext=[0,1,2].map(a=>p.mx[a]-p.mn[a]).sort((x,y)=>x-y);
 /* how thin the part is across its own face (it may be tilted): the spread of its points along their least-spread direction (principal axes, Jacobi) */
 const nv=p.V.length/3,mu=[0,0,0];for(let i=0;i<p.V.length;i+=3)for(let k=0;k<3;k++)mu[k]+=p.V[i+k]/nv;
 const A=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<p.V.length;i+=3)for(let r=0;r<3;r++)for(let c=0;c<3;c++)A[r][c]+=(p.V[i+r]-mu[r])*(p.V[i+c]-mu[c]);
 const E=[[1,0,0],[0,1,0],[0,0,1]];for(let sw=0;sw<30;sw++)for(const [r,c] of [[0,1],[0,2],[1,2]]){if(Math.abs(A[r][c])<1e-14)continue;const th=.5*Math.atan2(2*A[r][c],A[c][c]-A[r][r]),cs=Math.cos(th),sn=Math.sin(th);
  for(let k=0;k<3;k++){const ar=A[k][r],ac=A[k][c];A[k][r]=cs*ar-sn*ac;A[k][c]=sn*ar+cs*ac}for(let k=0;k<3;k++){const ar=A[r][k],ac=A[c][k];A[r][k]=cs*ar-sn*ac;A[c][k]=sn*ar+cs*ac}
  for(let k=0;k<3;k++){const er=E[k][r],ec=E[k][c];E[k][r]=cs*er-sn*ec;E[k][c]=sn*er+cs*ec}}
 const mi=[0,1,2].reduce((m,k)=>A[k][k]<A[m][m]?k:m,0),bn=[E[0][mi],E[1][mi],E[2][mi]];
 let lo=1e9,hi=-1e9;for(let i=0;i<p.V.length;i+=3){const d=p.V[i]*bn[0]+p.V[i+1]*bn[1]+p.V[i+2]*bn[2];lo=Math.min(lo,d);hi=Math.max(hi,d)}
 const glass=!/Bearing|DEL - /.test(p.name)&&((/LEX/.test(p.name)&&ext[2]>.06)||(p.col.every(c=>c>=200)&&(hi-lo)<.007&&ext[1]>.1));/* LEX = Lexan (polycarbonate) in the team's part names, plus any other big thin white sheet */
 enc.push({flag:p.flag,col:p.col,V,F,diag:p.diag,glass,name:p.name})}
enc.sort((a,b)=>(a.glass-b.glass)||(b.diag-a.diag));const GLASS=enc.findIndex(e=>e.glass);
const NV=enc.reduce((s,e)=>s+e.V.length/3,0),NF=enc.reduce((s,e)=>s+e.F.length/3,0);const buf=Buffer.alloc(4+enc.length*8+NV*6+NF*6);let o=0;buf.writeUInt32LE(enc.length,o);o+=4;
for(const e of enc){buf[o]=e.flag;buf[o+1]=e.col[0];buf[o+2]=e.col[1];buf[o+3]=e.col[2];buf.writeUInt16LE(e.V.length/3,o+4);buf.writeUInt16LE(e.F.length/3,o+6);o+=8}
for(const e of enc)for(const x of e.V){buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x*Q))),o);o+=2}
for(const e of enc)for(const f of e.F){buf.writeUInt16LE(f,o);o+=2}
fs.writeFileSync(OUT,buf.toString('base64'));fs.writeFileSync(OUT+'.glass',String(GLASS<0?enc.length:GLASS));
const fl={};enc.forEach(e=>fl[e.flag]=(fl[e.flag]||0)+1);const all=[1e9,1e9,1e9,-1e9,-1e9,-1e9];enc.forEach(e=>{for(let i=0;i<e.V.length;i+=3)for(let a=0;a<3;a++){all[a]=Math.min(all[a],e.V[i+a]);all[a+3]=Math.max(all[a+3],e.V[i+a])}});
const tb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];enc.filter(e=>e.flag===1).forEach(e=>{for(let i=0;i<e.V.length;i+=3)for(let a=0;a<3;a++){tb[a]=Math.min(tb[a],e.V[i+a]);tb[a+3]=Math.max(tb[a+3],e.V[i+a])}});
console.log('wires dropped',WIRES,'| hardware meshes dropped',DROP,'| source triangles',total,'| parts kept',enc.length,'of',parts.length,'| model triangles',NF,'| error',(res.err*1000).toFixed(2),'mm | flags',JSON.stringify(fl));
console.log('model box (game x fwd, y up, z right)',all.map(v=>v.toFixed(3)).join(' '),'| turret box',tb.map(v=>v.toFixed(3)).join(' '));
console.log('clear polycarbonate plates',enc.filter(e=>e.glass).length,'from part',GLASS);enc.filter(e=>e.glass).forEach(e=>console.log('  clear:',e.name.split('/').filter(x=>x&&!/^occurrence|^mesh|^Part \d/.test(x)).slice(-2).join(' / ')));console.log('base64',(fs.statSync(OUT).size/1048576).toFixed(2),'MB');
