import * as T from 'three'
import {fork} from './fork'
import {landmarks} from './landmarks'
import {chunks} from './chunks'
import {flora} from './flora'
import {sky} from './sky'
import {water} from './water'
import {biome,clear,terrain,falls,walkHeight} from './world'
import {Walker} from './walker'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.055,360)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize();window.onresize=resize
let quality=1
const drawFork=fork(renderer)
const atmosphere=sky(scene,renderer)
const trees=flora(scene,terrain,biome,clear)
const lakes=water(scene,renderer,camera,terrain,falls)
const sites=landmarks(scene)
const p=new Walker((x,z)=>trees.blocked(x,z)||sites.blocked(x,z)?Infinity:walkHeight(x,z,true))
p.reset(0,28);p.pitch=-.32
renderer.domElement.onclick=()=>renderer.domElement.requestPointerLock()
window.onmousemove=e=>{
  if(document.pointerLockElement){p.yaw-=e.movementX*.002;p.pitch-=e.movementY*.002}
}
window.onkeydown=e=>{
  if(e.code==='KeyQ'&&!e.repeat){
    quality=(quality+1)%3
    renderer.setPixelRatio([.76,1,Math.min(2,devicePixelRatio*1.25)][quality]);resize()
  }
  p.keys.add(e.code);if(e.code==='Space'&&!e.repeat)p.buffer=.13}
window.onkeyup=e=>p.keys.delete(e.code)
window.onblur=()=>p.keys.clear()
let time=0
let last=performance.now(),acc=0
function frame(now:number){
  time+=Math.min(.1,(now-last)/1000)
  acc+=Math.min(.1,(now-last)/1000);last=now
  while(acc>=1/120){p.step(1/120);acc-=1/120}
  camera.position.set(p.x,p.eye,p.z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ')
  const day=atmosphere(time,camera,quality)
  sites.update(time,3)
  trees.update(time,p.z,quality,p.x)
  lakes(time,quality,day)
  renderer.render(scene,camera)
  drawFork(camera.aspect,time,p.distance,0,day)
  requestAnimationFrame(frame)
}
chunks(scene).then(()=>{
 if(import.meta.env.DEV)Object.assign(window,{walker:p,renderer})
 requestAnimationFrame(frame)
})
