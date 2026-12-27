import * as T from 'three'
import { clamp, noise } from './world'
export function sky(scene: T.Scene, renderer: T.WebGLRenderer) {
  const hemi = new T.HemisphereLight(0xd2eaff, 0xe5bbbd)
  const light = new T.DirectionalLight()
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -53, right: 53, bottom: -53, top: 53, near: 2, far: 210 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.bias = -0.00024
  light.shadow.normalBias = 0.045
  light.shadow.radius = 2
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const fog = (scene.fog = new T.FogExp2(0xe1ecff, 0.009))
  scene.add(hemi, light, light.target)
  const data = new Uint8Array(512 * 512)
  for (let i = 0; i < data.length; i++) {
    const x = i % 512,
      y = i >> 9
    let s = 0
    for (let k = 0; k < 6; k++) {
      const size = 38 / 2 ** k,
        u = x / 512,
        v = y / 512
      const row = (j: number) => noise(x, j, size) * (1 - u) + noise(x - 512, j, size) * u
      s += (row(y) * (1 - v) + row(y - 512) * v) * 0.52 * 0.52 ** k
    }
    data[i] = 255 * s
  }
  const map = new T.DataTexture(data, 512, 512, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const uniforms = {
    mist: { value: fog.color },
    day: { value: 1 },
    clock: { value: 0 },
    clouds: { value: map },
    sun: { value: new T.Vector3() },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(295, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;
   void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
   uniform float clock,day;
   uniform sampler2D clouds;
   uniform vec3 mist,sun;
   void main(){
    vec3 d=normalize(dir);
    float horizon=smoothstep(-.06,.65,d.y);
    vec3 color=mix(mist,mix(vec3(.009,.012,.056),vec3(.078,.35,.81),day),pow(horizon,.64));
    vec2 p=d.xz/(max(.0,d.y)+.12)*.18+vec2(clock*.0011,.41);
    float f=texture2D(clouds,p).r;
    float g=texture2D(clouds,p+vec2(.006,.009)).r;
    float cover=smoothstep(.47,.62,f)*smoothstep(.015,.24,d.y);
    vec3 cloud=mix(vec3(.44,.57,.76),vec3(1.,.99,.92),clamp(.4+4.*(f-g)+1.5*(f-.49),.0,1.))*(.09+.96*day);
    float stars=step(.996,fract(sin(dot(floor(d.xy*500.),vec2(47.23,95.3)))*2049.));
    color=mix(color+stars*(1.-day)*horizon,cloud,cover);
    float a=max(0.,dot(d,sun));
    color+=vec3(1.,.79,.49)*(.48*pow(a,13.)+.46*pow(a,120.)+smoothstep(.9992,.9997,a))*(1.-cover*.67);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.renderOrder = 500
  scene.add(sky)
  const dawn = new T.Color(0xffb995),
    night = new T.Color(0x334269),
    blue = new T.Color(0xc3e0ef)
  let shadowTime = -5,
    oldQ = -1
  return (time: number, camera: T.Camera, q: number) => {
    const angle = time * 0.012 + 1.21,
      elevation = Math.sin(angle),
      day = clamp(0.5 + elevation * 1.35)
    const pos = camera.position
    sky.position.copy(pos)
    uniforms.clock.value = time
    uniforms.day.value = day
    fog.color
      .copy(night)
      .lerp(blue, day)
      .lerp(dawn, 1 - Math.min(1, Math.abs(elevation) * 3))
    fog.density = q === 0 ? 0.012 : 0.008
    hemi.intensity = 0.53 + day * 1.24
    light.color.set(day > 0.5 ? 0xffedc5 : 0x92baff)
    light.intensity = q === 0 ? 1.65 * day : 0.52 + 2.15 * day
    if (time - shadowTime > 0.5 || q !== oldQ || pos.distanceToSquared(light.target.position) > 100) {
      shadowTime = time
      oldQ = q
      light.target.position.copy(pos)
      const v = uniforms.sun.value
        .set(-0.7, Math.abs(elevation) + 0.24, Math.cos(angle) - 0.58)
        .normalize()
      light.position.copy(pos).addScaledVector(v, 100)
      light.castShadow = q > 0
      renderer.shadowMap.needsUpdate = q > 0
    }
    return day
  }
}
