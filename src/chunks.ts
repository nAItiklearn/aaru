import * as T from 'three'
import { size, type meshChunk } from './mesher'
import { noise } from './world'
const palette = [
  0x83a747, 0xe3aa4c, 0x58a397, 0xe7f7ff, 0x92bd5c, 0xe4cd99, 0xb18c65, 0x746653, 0xb66844, 0x535775,
  0x8594aa, 0x956e69,
].map((c) => new T.Color(c))
export function chunks(scene: T.Scene) {
  const texels = new Uint8Array(128 * 128)
  for (let i = 0; i < texels.length; i++) {
    const x = i % 128,
      z = i >> 7
    texels[i] = Math.min(255, 140 + noise(x, z, 1) * 65 + noise(x, z, 4) * 51 + noise(x, z, 15) * 36)
  }
  const map = new T.DataTexture(texels, 128, 128, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.NearestFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: map }
    shader.vertexShader =
      'varying vec3 stone;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstone=position;')
    shader.fragmentShader =
      'uniform sampler2D grain; varying vec3 stone;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 cell=vec2(stone.x+stone.z*.81,stone.y+stone.z*.73-stone.x*.34);
     float fine=texture2D(grain,cell*.205).r;
     float g=texture2D(grain,cell*.048).r;
     float seam=texture2D(grain,cell*vec2(.042,.24)).r;
     vec3 dp=abs(normalize(cross(dFdx(stone),dFdy(stone))));
     float side=1.-dp.y;
     float lip=smoothstep(.70,1.,fract(stone.y)+(g-.84)*1.1)*smoothstep(.71,.94,g);
     float dry=step(5.,stone.y)*step(-64.,stone.z)*step(stone.y,27.);
     vec3 sod=vec3(.15,.25,.042);
     float grass=side*lip*dry;
     diffuseColor.rgb=mix(diffuseColor.rgb,sod,grass);
     diffuseColor.rgb*=clamp(.98+1.64*(fine-.84)+1.28*(g-.84)+side*1.31*(seam-.84),.38,1.55);
     if(stone.y<4.4)diffuseColor.rgb*=vec3(.64,1.,1.05);
   `,
      )
  }
  const pending: number[][] = []
  for (let z = -576; z < 64; z += size) for (let x = -96; x < 96; x += size) pending.push([x, z])
  pending.sort(([a, b], [x, z]) => Math.hypot(a + 16, b - 24) - Math.hypot(x + 16, z - 24))
  let count = 0
  const total = pending.length
  return new Promise<void>((resolve, reject) => {
    for (let i = 0; i < Math.min(3, navigator.hardwareConcurrency || 2); i++) {
      const worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = reject
      worker.onmessage = ({ data: g }: { data: ReturnType<typeof meshChunk> }) => {
        const geo = new T.BufferGeometry(),
          colors = new Float32Array(g.positions.length)
        for (let i = 0; i < g.tiles.length; i++) {
          const x = g.positions[i * 3],
            z = g.positions[i * 3 + 2]
          const shade = g.shades[i] * (0.76 + 0.35 * noise(x, z, 4))
          palette[g.tiles[i]].toArray(colors, i * 3)
          for (let c = 0; c < 3; c++) colors[i * 3 + c] *= shade
        }
        geo.setAttribute('position', new T.BufferAttribute(g.positions, 3))
        geo.setAttribute('uv', new T.BufferAttribute(g.uv, 2))
        geo.setAttribute('color', new T.BufferAttribute(colors, 3))
        geo.setIndex(new T.BufferAttribute(g.indices, 1))
        geo.computeVertexNormals()
        const mesh = new T.Mesh(geo, mat)
        geo.computeBoundingBox()
        mesh.userData.chunk = true
        mesh.userData.centerZ = geo.boundingBox!.min.z + size / 2
        mesh.receiveShadow = mesh.castShadow = true
        scene.add(mesh)
        if (pending.length) worker.postMessage(pending.shift())
        else worker.terminate()
        if (++count === total) resolve()
      }
      worker.postMessage(pending.shift())
    }
  })
}
