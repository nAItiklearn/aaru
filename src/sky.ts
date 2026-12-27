import * as T from 'three'
import { noise } from './world'

// The same sky state drives the lake's directional highlights and the sky
// even when the menu is holding a particular hour while waves keep moving.
export const sunlight = (scene: T.Scene) => {
  const direction = new T.Vector3(-0.68, 0.65, 0.3).normalize()
  scene.userData.sunDirection ??= direction
  return (scene.userData.sunlight ??= {
    sun: { value: scene.userData.sunDirection as T.Vector3 },
    gold: { value: 0 },
  })
}

export function sky(scene: T.Scene, renderer: T.WebGLRenderer) {
  const hemi = new T.HemisphereLight(0xb9daff, 0xc8b4c6)
  const light = new T.DirectionalLight()
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -53, right: 53, bottom: -53, top: 53, near: 2, far: 210 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.bias = -0.00012
  light.shadow.normalBias = 0.036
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
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const uniforms = {
    mist: { value: fog.color },
    day: { value: 1 },
    clock: { value: 0 },
    clouds: { value: map },
    ...sunlight(scene),
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(295, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;
   void main(){
     dir=position;
     // The mirrored camera and the main camera must share a sky at infinity.
     vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
     gl_Position=clip.xyww;
   }`,
      fragmentShader: `varying vec3 dir;
   uniform float clock,day,gold;
   uniform sampler2D clouds;
   uniform vec3 mist,sun;
   void main(){
    vec3 d=normalize(dir);
    float h=clamp(d.y,0.,1.);
    float a=clamp(dot(d,sun),0.,1.);
    float halo=pow(a,6.);
    vec3 upper=mix(vec3(.004,.008,.037),vec3(.032,.29,.77),day);
    vec3 color=mix(mist,upper,1.-exp(-h*3.2));
    vec3 sunset=mix(vec3(1.17,.42,.18),vec3(.58,.215,.34),smoothstep(.03,.34,h));
    sunset=mix(sunset,vec3(.068,.098,.32),smoothstep(.18,.69,h));
    color=mix(color,sunset,gold*.91);
    color+=gold*vec3(.7,.28,.042)*halo*exp(-h*2.);
    vec2 starsAt=floor(d.xz/(1.+h)*680.);
    float star=fract(sin(dot(starsAt,vec2(47.23,95.3)))*2049.);
    color+=smoothstep(.997,.9999,star)*(1.-day)*smoothstep(.08,.48,h)*.8;

    // Three slices through cloud density. A second tap toward the light
    // separates the cool bases from sunlit edges and gives drifting parallax.
    vec2 slope=d.xz/(h+.13);
    vec2 wind=vec2(clock*.0019,.41);
    vec3 shadow=mix(vec3(.33,.48,.68),vec3(.33,.139,.26),gold);
    vec3 lit=mix(vec3(1.1,1.06,.98),vec3(1.35,.58,.29),gold);
    float haze=smoothstep(.022,.27,h)*(1.-.90*pow(a,57.));
    float cover=0.;
    for(int i=0;i<3;i++) {
      float layer=float(i);
      vec2 uv=slope*(.188-.007*layer)+wind;
      float density=texture2D(clouds,uv).r;
      float shade=texture2D(clouds,uv+sun.xz*.016).r;
      float scattering=clamp(.46+3.3*(density-shade)+.32*halo-.103*layer,0.,1.);
      float alpha=smoothstep(.49,.64,density)*haze;
      vec3 cloud=mix(shadow,lit,scattering)*(.046+.96*day);
      color=mix(color,cloud,alpha);
      cover+=alpha*(1.-cover);
    }
    float glow=.34*pow(a,19.)+.6*pow(a,132.)+1.3*pow(a,880.);
    vec3 solar=mix(vec3(1.,.91,.68),vec3(1.,.57,.14),gold);
    color+=solar*glow*day*(1.-cover*.88);
    // A small faceted sun retains its hard core through the warm aureole.
    vec3 axis=normalize(cross(vec3(0.,1.,0.),sun)+vec3(.00001));
    vec2 disk=abs(vec2(dot(d,axis),dot(d,cross(axis,sun))));
    float edge=max(max(disk.x,disk.y),dot(disk,vec2(.61)));
    color+=vec3(3.,2.65,1.8)*day*(1.-smoothstep(.031,.034,edge))*step(.9,a);
    float moon=clamp(-dot(d,sun),0.,1.);
    color+=vec3(.4,.64,1.)*(1.-day)*(.11*pow(moon,50.)+smoothstep(.99952,.99967,moon));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.renderOrder = 500
  scene.add(sky)
  const dawn = new T.Color(0xff997c),
    night = new T.Color(0x25325d),
    blue = new T.Color(0xd7eaff),
    lowSun = new T.Color(0xffae57),
    highSun = new T.Color(0xffefcc),
    lowSky = new T.Color(0xc6adf6),
    highSky = new T.Color(0xb9daff)
  const smooth = T.MathUtils.smoothstep
  let shadowTime = -5,
    oldQ = -1
  return (time: number, camera: T.Camera, q: number) => {
    const angle = time * 0.01294 + 0.875,
      elevation = Math.sin(angle),
      across = Math.cos(angle),
      day = smooth(elevation, -0.21, 0.23),
      gold = smooth(elevation, -0.16, 0.11) * (1 - smooth(elevation, 0.2, 0.52))
    const pos = camera.position
    sky.position.copy(pos)
    uniforms.clock.value = time
    uniforms.day.value = day
    uniforms.gold.value = gold
    const sun = uniforms.sun.value
      .set(-0.84 * elevation - 0.31 * across, 0.95 * elevation, 0.95 * across - 0.22 * elevation)
      .normalize()
    fog.color.copy(night).lerp(blue, day).lerp(dawn, gold)
    fog.density = (q === 0 ? 0.011 : 0.0074) + gold * 0.0029
    hemi.color.copy(highSky).lerp(lowSky, gold)
    hemi.intensity = 0.46 + day * 0.76 - gold * 0.19
    light.color.set(0x91baff).lerp(highSun, day).lerp(lowSun, gold)
    light.intensity =
      0.52 * (1 - day) + day * (q === 0 ? 2.85 : 4.15) * smooth(Math.abs(elevation), 0.01, 0.17)
    if (
      Math.abs(time - shadowTime) > 0.36 ||
      q !== oldQ ||
      pos.distanceToSquared(light.target.position) > 64
    ) {
      shadowTime = time
      oldQ = q
      light.target.position.copy(pos)
      light.position.copy(pos).addScaledVector(sun, elevation < 0 ? -100 : 100)
      light.castShadow = q > 0
      renderer.shadowMap.needsUpdate = q > 0
    }
    return day
  }
}
