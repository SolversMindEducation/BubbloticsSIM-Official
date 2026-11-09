/* Step 1 of making itd/pieces.json: pulls the official sample ('Neutral Sample Scoring Element am-5401') and specimen clip ('CLIP am-5402')
   out of the Into the Deep field GLB (htmlfield.glb: the field embedded in the original ftc-into-the-deep-drive.html), merging each
   part's many face meshes into one, in the part's own frame. Writes parts_raw.json. Run: node pieces-extract.mjs */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import draco3d from 'draco3d';import * as THREE from 'three';import fs from 'fs';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule()});
const doc=await io.read('htmlfield.glb');const nodes=doc.getRoot().listNodes();const out={};
for(const [key,re] of [['sample',/^occurrence of Neutral Sample Scoring Element/],['clip',/^occurrence of CLIP - am-5402/]]){
 const root=nodes.find(n=>re.test(n.getName())),inv=new THREE.Matrix4().fromArray(root.getWorldMatrix()).invert();const P=[],I=[];
 root.traverse(c=>{const m=c.getMesh();if(!m)return;const M=new THREE.Matrix4().fromArray(c.getWorldMatrix()).premultiply(inv),v=new THREE.Vector3();
   for(const pr of m.listPrimitives()){const pos=pr.getAttribute('POSITION'),idx=pr.getIndices(),b=P.length/3;for(let i=0;i<pos.getCount();i++){v.fromArray(pos.getElement(i,[0,0,0])).applyMatrix4(M);P.push(v.x,v.y,v.z)}
     if(idx)for(let k=0;k<idx.getCount();k++)I.push(b+idx.getScalar(k));else for(let k=0;k<pos.getCount();k++)I.push(b+k)}});
 const V=[];for(let i=0;i<P.length;i+=3)V.push(new THREE.Vector3(P[i],P[i+1],P[i+2]));const bb=new THREE.Box3().setFromPoints(V),c=bb.getCenter(new THREE.Vector3());
 const A={};const t=new THREE.Triangle(),n=new THREE.Vector3(),cen=new THREE.Vector3();for(let k=0;k<I.length;k+=3){t.set(V[I[k]],V[I[k+1]],V[I[k+2]]);const ar=t.getArea();if(!ar)continue;t.getNormal(n);t.getMidpoint(cen);
   const ax=[0,1,2].reduce((a,b)=>Math.abs(n.getComponent(b))>Math.abs(n.getComponent(a))?b:a,0),k2='xyz'[ax]+(n.getComponent(ax)>0?'+':'-')+'@'+(cen.getComponent(ax)>c.getComponent(ax)?'hi':'lo');A[k2]=(A[k2]||0)+ar}
 console.log(key,'verts',V.length,'tris',I.length/3,'size',bb.getSize(new THREE.Vector3()).toArray().map(x=>x.toFixed(4)).join(' x '),'min',bb.min.toArray().map(x=>x.toFixed(4)).join(','),'max',bb.max.toArray().map(x=>x.toFixed(4)).join(','));
 console.log('  faces cm2:',Object.entries(A).sort().map(([k,a])=>k+' '+(a*1e4).toFixed(1)).join('  '));out[key]={P,I}}
fs.writeFileSync('parts_raw.json',JSON.stringify(out));
