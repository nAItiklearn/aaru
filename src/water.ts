import * as THREE from 'three'

import { sunlight } from './sky'
type Fall = { x: number; z: number; y: number; width: number }
const level = 4.4
const width = 192,
  length = 640

// A seamless atlas. RG stores slopes, B stores the ridges between cells
// of light on the bed, and A stores smooth noise for falling streaks.
function ripples() {
  const n = 256
  const data = new Uint8Array(n * n * 4)
  const noise = new Float32Array(n * n)
  let seed = 47
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const smooth = (x: number) => x * x * (3 - 2 * x)
  for (const count of [8, 16, 32, 64]) {
    const grid = Float32Array.from({ length: count * count }, random)
    const sample = (x: number, y: number) => grid[(x % count) + (y % count) * count]
    for (let j = 0; j < n; j++) {
      const y = (j * count) / n,
        v = Math.floor(y),
        b = smooth(y - v)
      for (let i = 0; i < n; i++) {
        const x = (i * count) / n,
          u = Math.floor(x),
          a = smooth(x - u)
        const top = sample(u, v) * (1 - a) + sample(u + 1, v) * a
        const bottom = sample(u, v + 1) * (1 - a) + sample(u + 1, v + 1) * a
        noise[j * n + i] += ((top * (1 - b) + bottom * b) * 4.25) / count
      }
    }
  }
  const cells = 12
  const points = Float32Array.from({ length: cells * cells * 2 }, random)
  const height = (x: number, y: number) => noise[(x & 255) + (y & 255) * n]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4
      const x = (i * cells) / n,
        y = (j * cells) / n
      let first = 10,
        second = 10
      for (let v = Math.floor(y) - 1; v <= y + 1; v++)
        for (let u = Math.floor(x) - 1; u <= x + 1; u++) {
          const p = (((u + cells) % cells) + ((v + cells) % cells) * cells) * 2
          const dx = u + points[p] - x,
            dy = v + points[p + 1] - y
          const d = dx * dx + dy * dy
          second = Math.min(second, Math.max(first, d))
          first = Math.min(first, d)
        }
      data[k] = THREE.MathUtils.clamp(128 + (height(i + 1, j) - height(i - 1, j)) * 1650, 0, 255)
      data[k + 1] = THREE.MathUtils.clamp(128 + (height(i, j + 1) - height(i, j - 1)) * 1650, 0, 255)
      data[k + 2] = 255 * Math.exp(-10 * (second - first))
      data[k + 3] = 255 * height(i, j)
    }
  const map = new THREE.DataTexture(data, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// The terrain is a height field. Cache depth, shore and plunge pools once
// to avoid a second full-resolution render for depth-dependent shading.
function lakeBed(terrain: (x: number, z: number) => number, falls: Fall[]) {
  const bytes = new Uint8Array(width * length * 4)
  const bounds: THREE.Box3[] = []
  const spans: number[] = []
  for (let start = -576; start < 64; start += 32) {
    const box = new THREE.Box3()
    const point = new THREE.Vector3()
    for (let z = start; z < start + 32; z++) {
      let from = -96
      for (let x = -96; x <= 96; x++) {
        const depth = x < 96 ? level - terrain(x, z) : -1
        if (depth <= 0) {
          if (x > from) {
            spans.push(
              from,
              level,
              z,
              from,
              level,
              z + 1,
              x,
              level,
              z + 1,
              from,
              level,
              z,
              x,
              level,
              z + 1,
              x,
              level,
              z,
            )
            box.expandByPoint(point.set(from, level, z))
            box.expandByPoint(point.set(x, level, z + 1))
          }
          from = x + 1
        }
        if (x === 96) continue
        const k = ((z + 576) * width + x + 96) * 4
        bytes[k] = THREE.MathUtils.clamp(depth * 40, 0, 255)
        bytes[k + 1] = depth <= 0 ? 255 : 0
        for (const fall of falls) {
          const dz = z + 0.5 - fall.z - 1
          if (Math.abs(dz) > 5) continue
          const dx = Math.max(0, Math.abs(x + 0.5 - fall.x) - fall.width * 0.5)
          bytes[k + 2] = Math.max(bytes[k + 2], 255 * Math.exp(-0.28 * (dx * dx + dz * dz)))
        }
      }
    }
    if (!box.isEmpty()) bounds.push(box)
  }
  const bed = new THREE.DataTexture(bytes, width, length)
  bed.minFilter = bed.magFilter = THREE.LinearFilter
  bed.needsUpdate = true
  const surface = new THREE.BufferGeometry()
  surface.setAttribute('position', new THREE.Float32BufferAttribute(spans, 3))
  return { bed, bounds, surface }
}

const common = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D atlas;
  uniform float clockTime, day, gold;
  uniform vec3 sun;
`

const finish = /* glsl */ `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

const lakeFragment =
  common +
  /* glsl */ `
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  uniform bool receiveShadow;
  #include <shadowmask_pars_fragment>
  varying vec3 world;
  uniform sampler2D bed, mirrorMap;
  uniform mat4 mirrorVP;
  uniform bool reflecting;
  void main(){
    vec2 p = world.xz;
    vec3 depth = texture2D(bed, (p + vec2(96.,576.)) / vec2(192.,640.)).rgb;
    vec3 view = normalize(cameraPosition - world + vec3(1e-5));
    float range = distance(cameraPosition, world);
    float t = clockTime;
    vec4 a = texture2D(atlas,p * vec2(.094,.16) + vec2(.017,-.04)*t);
    vec4 b = texture2D(atlas,p.yx * vec2(.24,.137) + vec2(.025,.019)*t);
    vec2 ripple = (a.rg + b.gr - 1.) * vec2(.105, .165);
    ripple += (texture2D(atlas, p*.052 - .011*t).rg - .5)*.115;
    ripple += (texture2D(atlas,p*vec2(.21,.52) + vec2(.023,.09)*t).rg-.5)*(.05+.21*depth.b);
    vec3 normal = normalize(vec3(ripple.x, 1., ripple.y));
    float facing = clamp(dot(normal,view),0.,1.);
    float lit = getShadowMask();
    float fresnel = .15 + .79 * pow(max(.0001,1.-facing),2.48);
    vec3 reflected = mix(vec3(.27,.55,.9),vec3(.94,.43,.27),gold)*(.044+.956*day);
    if (reflecting) {
      vec4 clip = mirrorVP * vec4(world,1.);
      vec2 screen = clip.xy / max(.001,clip.w)*.5+.5;
      screen += ripple * vec2(.135,.235) * (1.-.72*smoothstep(5.,45.,range));
      reflected = mix(reflected,texture2D(mirrorMap,clamp(screen,.002,.998)).rgb,step(.0,clip.w));
    }
    // Project shifting bright filaments through the surface to the bed.
    vec2 floorUV = p - view.xz * depth.x * 4.7 + ripple*.69;
    float web = texture2D(atlas, floorUV*.091 + t*.009).b;
    web *= texture2D(atlas, floorUV.yx*.081 - vec2(.015,.003)*t).b + .37;
    float deep = 1.-exp(-depth.x*2.65/(.45+.55*facing));
    vec3 pool = mix(vec3(.021,.41,.32),vec3(.002,.036,.088),deep);
    pool *= mix(vec3(1.),vec3(.62,.49,.82),gold);
    pool += vec3(.72,.97,.87)*web*(1.-deep*.95)*(.37+.7*facing)*lit;
    pool *= (.065+.935*day)*(.23+.77*lit);
    vec3 color = mix(pool, reflected, fresnel);
    vec3 ray = reflect(-view,normal);
    float facingSun = clamp(dot(ray,sun),0.,1.);
    float spec = (pow(facingSun,480.)*3.1+pow(facingSun,53.)*.27)*lit*day;
    float sparkle = smoothstep(.73,.96,a.a+b.a*.3)*smoothstep(.12,.24,length(ripple))*lit*day;
    color += mix(vec3(1.,.98,.83),vec3(1.,.53,.14),gold)*(spec+sparkle);
    float fringe = smoothstep(.41,.57,depth.y+.61*(a.a-.49)+.09*b.b);
    float foam = max(fringe*.46, smoothstep(.16,.96,depth.z*(.32+b.a+a.a*.4)+.09*a.b));
    vec3 crest = mix(vec3(.72,.9,.99),vec3(1.,.6,.41),gold)*(.105+.895*day);
    color = mix(color,crest*(.37+.63*lit),foam);
    gl_FragColor = vec4(color,min(.995,.21+.53*deep+.54*fresnel+.58*foam+spec+sparkle));
` +
  finish

const flowing =
  common +
  /* glsl */ `
  varying vec2 st;
  uniform vec2 size;
  void main() {
    float t = clockTime;
    float x = st.x * size.x;
    // The travel time grows with the square root of distance in free fall.
    float travel = sqrt(.2+(1.-st.y)*size.y);
    float stream = texture2D(atlas,vec2(.18*x,.02*travel)).a;
    float thread = texture2D(atlas,vec2(.37*x,.23*travel-.51*t)).a;
    float lace = texture2D(atlas,vec2(.66*x,.46*travel-.98*t)).a;
    float rim = 1.-smoothstep(.0,.08,min(st.y,1.-st.y));
    float spray = texture2D(atlas,vec2(.27*x,.83*travel-1.81*t)).b;
    float white = smoothstep(.41,.86,thread*.47+lace*.37+stream*.44+rim*.33+spray*.1);
    float edge = smoothstep(.0,.12,min(st.x,1.-st.x) + .19*(stream-.45)+.05*(lace-.5));
    vec3 water = mix(vec3(.035,.23,.31),vec3(.71,.88,.93),white);
    water *= mix(vec3(1.),vec3(1.,.64,.57),gold)*(.08+.92*day);
    gl_FragColor = vec4(water,edge*(.39+.59*white));
` +
  finish

function addFall(fall: Fall, shared: Record<string, THREE.IUniform>, scene: THREE.Scene) {
  const height = fall.y - level
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(fall.width, height, 24, 24),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, size: { value: new THREE.Vector2(fall.width, height) } },
      transparent: true,
      depthWrite: false,
      fog: true,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        uniform float clockTime;
        varying vec2 st;
        void main(){
          st = uv;
          vec3 p = position;
          float drop = 1.-uv.y;
          p.x *= 1.+.19*drop;
          p.z += .045 + sqrt(drop)*(1.08+.23*sin(p.x*7.)+.08*sin(9.*drop-4.*clockTime));
          vec4 mvPosition = modelViewMatrix * vec4(p,1.);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: flowing,
    }),
  )
  curtain.position.set(fall.x, level + height / 2, fall.z)
  curtain.renderOrder = 1
  scene.add(curtain)

  const count = Math.ceil(54 * fall.width)
  const seeds = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    seeds[i * 3] = (i * 0.75487767) % 1
    seeds[i * 3 + 1] = (i * 0.56984029) % 1
    seeds[i * 3 + 2] = (i * 0.41421356) % 1
  }
  const drops = new THREE.BufferGeometry()
  drops.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
  drops.boundingSphere = new THREE.Sphere(new THREE.Vector3(), fall.width / 2 + 4)
  const spray = new THREE.Points(
    drops,
    new THREE.ShaderMaterial({
      uniforms: { ...shared, span: { value: fall.width } },
      transparent: true,
      depthWrite: false,
      fog: true,
      vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform float clockTime, span, resolutionY;
      varying float alpha;
      void main(){
        float k = float(gl_VertexID);
        float age = fract(clockTime*(.72+position.z*.57)+position.y);
        float mist = step(.72,fract(k*.3183));
        vec3 p = vec3((position.x-.5)*span + age*cos(k)*1.4,
                      age*(1.-age)*(1.+position.z*4.) + mist*age*1.8,
                      age*(.3+2.6*fract(k*.437)));
        alpha = (1.-.79*mist)*(1.-age*age);
        vec4 mvPosition = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(resolutionY*(.024+mist*.44)/max(.1,-mvPosition.z),1.,160.);
        #include <fog_vertex>
      }
    `,
      fragmentShader:
        common +
        /* glsl */ `
      varying float alpha;
      void main(){
        float fade = 1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
        gl_FragColor = vec4(mix(vec3(.76,.96,1.),vec3(1.,.64,.49),gold)*(.12+.88*day),alpha*fade);
    ` +
        finish,
    }),
  )
  spray.position.set(fall.x, level, fall.z + 0.96)
  spray.renderOrder = 2
  scene.add(spray)
}

export function water(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  terrain: (x: number, z: number) => number,
  falls: Fall[],
) {
  const { surface, bed, bounds } = lakeBed(terrain, falls)
  const atlas = { value: ripples() },
    clockTime = { value: 0 },
    day = { value: 1 }
  const resolutionY = { value: 1 }
  const shared = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    ...sunlight(scene),
    atlas,
    clockTime,
    day,
    resolutionY,
  }
  for (const fall of falls) addFall(fall, shared, scene)
  const target = new THREE.WebGLRenderTarget(1, 1)
  const mirror = new THREE.PerspectiveCamera()
  const mirrorVP = new THREE.Matrix4()
  const reflecting = { value: false }
  const lake = new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
        bed: { value: bed },
        mirrorMap: { value: target.texture },
        mirrorVP: { value: mirrorVP },
        reflecting,
      },
      transparent: true,
      depthWrite: false,
      fog: true,
      lights: true,
      vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      #include <fog_pars_vertex>
      varying vec3 world;
      void main(){
        world = position;
        vec4 worldPosition = vec4(position,1.);
        vec3 transformedNormal = mat3(viewMatrix)*vec3(0.,1.,0.);
        #include <shadowmap_vertex>
        vec4 mvPosition = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
      fragmentShader: lakeFragment,
    }),
  )
  lake.receiveShadow = true
  scene.add(lake)

  const plane = new THREE.Plane(),
    up = new THREE.Vector3(0, 1, 0)
  const look = new THREE.Vector3(),
    view = new THREE.Matrix4()
  const clip = new THREE.Vector4(),
    far = new THREE.Vector4()
  const frustum = new THREE.Frustum(),
    size = new THREE.Vector2()
  let lastProbe = -Infinity
  return (time: number, quality: number, daylight: number) => {
    day.value = daylight
    clockTime.value = time
    renderer.getDrawingBufferSize(size)
    resolutionY.value = size.y
    camera.updateWorldMatrix(true, false)
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    lake.visible = bounds.some((box) => frustum.intersectsBox(box))
    if (!quality || !lake.visible || camera.matrixWorld.elements[13] <= level) {
      reflecting.value = false
      return
    }
    // Project with the last probe's own matrix between refreshes, so a
    // camera turn does not drag a cached reflection across the lake.
    if (quality === 1 && reflecting.value && time >= lastProbe && time - lastProbe < 0.031) return
    mirror.position.setFromMatrixPosition(camera.matrixWorld)
    mirror.position.y = 2 * level - mirror.position.y
    camera.getWorldDirection(look)
    look.y *= -1
    mirror.up.setFromMatrixColumn(camera.matrixWorld, 1)
    mirror.up.y *= -1
    mirror.lookAt(look.add(mirror.position))
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    // Oblique near plane clips out the lake bed and the back of the bank.
    plane.set(up, -level + 0.01).applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    far.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse)
    const span = clip.dot(far)
    if (span <= 0.0001) {
      reflecting.value = false
      return
    }
    clip.multiplyScalar(2 / span)
    const m = mirror.projectionMatrix.elements
    m[2] = clip.x
    m[6] = clip.y
    m[10] = clip.z + 1
    m[14] = clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    mirrorVP.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)

    const scale = Math.min(
      quality === 2 ? 0.65 : 0.36,
      (quality === 2 ? 1280 : 640) / Math.max(1, size.x),
    )
    target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
    const previous = renderer.getRenderTarget(),
      shadows = renderer.shadowMap.autoUpdate
    lake.visible = false
    renderer.shadowMap.autoUpdate = false
    resolutionY.value = target.height
    try {
      renderer.setRenderTarget(target)
      if (!renderer.autoClear) renderer.clear()
      renderer.render(scene, mirror)
      reflecting.value = true
      lastProbe = time
    } finally {
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate = shadows
      resolutionY.value = size.y
      lake.visible = true
    }
  }
}
