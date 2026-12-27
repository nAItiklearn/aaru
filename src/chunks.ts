import * as T from 'three'
import {size, type meshChunk} from './mesher'
import {noise} from './world'
const palette=[0x89b643,0xe3aa4c,0x58a397,0xe7f7ff,0x92bd5c,0xe4cd99,0xd4ab73,0x827862,0xb66844,0x535775,0x8594aa,0x956e69].map(c=>new T.Color(c))
export function chunks(scene:T.Scene){
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 const pending:number[][]=[]
 for(let z=-576;z<64;z+=size)for(let x=-96;x<96;x+=size)pending.push([x,z])
 pending.sort(([a,b],[x,z])=>Math.hypot(a+16,b-24)-Math.hypot(x+16,z-24))
 let count=0
 const total=pending.length
 return new Promise<void>((resolve,reject)=>{
  for(let i=0;i<Math.min(3,navigator.hardwareConcurrency||2);i++){
   const worker=new Worker(new URL('./chunk.worker.ts',import.meta.url),{type:'module'})
   worker.onerror=reject
   worker.onmessage=({data:g}:{data:ReturnType<typeof meshChunk>})=>{
     const geo=new T.BufferGeometry(),colors=new Float32Array(g.positions.length)
     for(let i=0;i<g.tiles.length;i++){
       const x=g.positions[i*3],z=g.positions[i*3+2]
       const shade=g.shades[i]*(.76+.35*noise(x,z,4))
       palette[g.tiles[i]].toArray(colors,i*3)
       for(let c=0;c<3;c++)colors[i*3+c]*=shade
     }
     geo.setAttribute('position',new T.BufferAttribute(g.positions,3))
     geo.setAttribute('uv',new T.BufferAttribute(g.uv,2))
     geo.setAttribute('color',new T.BufferAttribute(colors,3))
     geo.setIndex(new T.BufferAttribute(g.indices,1));geo.computeVertexNormals()
     const mesh=new T.Mesh(geo,mat)
     mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh)
     if(pending.length)worker.postMessage(pending.shift())
     else worker.terminate()
     if(++count===total)resolve()
   }
   worker.postMessage(pending.shift())
  }
 })
}
