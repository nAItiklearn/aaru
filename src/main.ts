import * as T from 'three'
import {chunks} from './chunks'
import {walkHeight} from './world'
import {Walker} from './walker'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.055,360)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize();window.onresize=resize
scene.background=new T.Color(0xaad7ee)
scene.add(new T.HemisphereLight(0xfffaff,0x868590,1.7))
const sun=new T.DirectionalLight(0xffefce,2)
sun.position.set(20,40,9);scene.add(sun)
scene.fog=new T.FogExp2(0xaad7ee,.009)
const p=new Walker((x,z)=>walkHeight(x,z,true))
const span=new T.Mesh(new T.BoxGeometry(4,1,24),new T.MeshLambertMaterial({color:0xa88455}))
span.position.set(0,6.5,-28);scene.add(span)
renderer.domElement.onclick=()=>renderer.domElement.requestPointerLock()
window.onmousemove=e=>{
  if(document.pointerLockElement){p.yaw-=e.movementX*.002;p.pitch-=e.movementY*.002}
}
window.onkeydown=e=>{p.keys.add(e.code);if(e.code==='Space'&&!e.repeat)p.buffer=.13}
window.onkeyup=e=>p.keys.delete(e.code)
window.onblur=()=>p.keys.clear()
let last=performance.now(),acc=0
function frame(now:number){
  acc+=Math.min(.1,(now-last)/1000);last=now
  while(acc>=1/120){p.step(1/120);acc-=1/120}
  camera.position.set(p.x,p.eye,p.z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ')
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
chunks(scene).then(()=>{
 if(import.meta.env.DEV)Object.assign(window,{walker:p,renderer})
 requestAnimationFrame(frame)
})
