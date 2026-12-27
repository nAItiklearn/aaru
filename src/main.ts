import * as T from 'three'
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
const p=new Walker((x,z)=>Math.abs(x)>12||z>48||z<0?Infinity:Math.floor(z/5))
for(let i=0;i<10;i++){
  const mesh=new T.Mesh(new T.BoxGeometry(24,1+i,5),new T.MeshLambertMaterial({color:i%2?0xa5bd5f:0x7ba669}))
  mesh.position.set(0,(i-1)/2,2.5+i*5);scene.add(mesh)
}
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
if(import.meta.env.DEV)Object.assign(window,{walker:p})
requestAnimationFrame(frame)
