import * as T from 'three'
import {kit} from './landmarks'
export function fork(renderer:T.WebGLRenderer){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.01,10)
 const light=new T.DirectionalLight(0xffebc2,2.1)
 light.position.set(-2,5,3)
 scene.add(new T.HemisphereLight(0xe0faff,0xb48e96,1.65),light)
 const {box,finish}=kit()
 const dark=0x392632,skin=0xd99060,glove=0x683a2e,blue=0x175660,brass=0xffbe51,patina=0x32878a
 // Layered linen cuff, leather wrist brace and articulated grip.
 for(let i=0;i<9;i++){
   box(i*.028,-.035-i*.038,.02+i*.055,.18+i*.008,.19+i*.006,.091,
     [glove,glove,dark,brass,blue,patina,blue,dark,blue][i],-.34)
 }
 for(let i=0;i<4;i++){
   box(-.074,-.086+.044*i,.073,.135,.041,.077,i%2?skin:0xf2b682)
   box(-.133,-.086+.044*i,.026,.044,.044,.074,glove)
 }
 box(.002,.021,.094,.065,.123,.07,skin,-.73)
 box(.11,-.184,.249,.106,.095,.025,brass,.78)
 box(.11,-.184,.268,.067,.061,.023,0x61fcef,.78)
 box(-.078,.043,0,.075,.53,.074,dark)
 for(let i=0;i<9;i++)box(-.078,.102+i*.024,0,.083,.012,.084,i%4?glove:brass,.1)
 box(-.078,.289,0,.265,.085,.077,blue)
 box(-.078,.316,0,.276,.028,.086,brass)
 for(const sign of [-1,1]){
   const x=-.078+sign*.108
   box(x,.494,0,.047,.352,.058,blue)
   box(x+sign*.021,.497,.03,.012,.356,.019,brass)
   box(x,.662,0,.055,.043,.065,brass)
   box(x,.701,0,.033,.062,.043,patina)
   box(x,.73,0,.027,.027,.028,0x98ffff,.785)
 }
 box(-.078,.304,.065,.105,.105,.049,brass,.785)
 box(-.078,.304,.097,.068,.068,.025,patina,.785)
 const hand=finish(scene)
 const jewel=new T.Mesh(new T.OctahedronGeometry(.056),new T.MeshBasicMaterial({color:0x8cfff9}))
 hand.add(jewel);jewel.scale.y=1.72
 return (aspect:number,time:number,distance:number,strike:number,day:number)=>{
   camera.aspect=aspect;camera.updateProjectionMatrix()
   light.intensity=.46+day*1.87
   const sway=Math.sin(distance*1.8)
   hand.position.set(Math.min(aspect*.354,.65)+sway*.018,-.36+.013*Math.sin(time*2)+.012*sway*sway,-1.18)
   hand.rotation.set(-.25-strike*.68,-.41,-.28+.035*sway+strike*.52)
   if(aspect<1)hand.scale.setScalar(.53)
   else hand.scale.setScalar(.76)
   jewel.position.set(-.078,.49+.024*Math.sin(time*3),0)
   jewel.rotation.y=time*2
   jewel.scale.x=1+strike
   renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true
 }
}
