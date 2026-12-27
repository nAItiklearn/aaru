import * as T from 'three'

// Crown, undergrowth and blossoms are independent palettes so the silhouettes
// remain distinct when a neighbouring region comes into view across a pass.
const groves = [
  {
    crown: [0x276757, 0x418241, 0x8daf39, 0xb4ac3c],
    herb: [0x78ad43, 0xb7cf52],
    flowers: [0xff996b, 0xffec8a, 0xfffcdf],
    density: 0.75,
  },
  {
    crown: [0xae4828, 0xe07321, 0xefa52e, 0xfadc62],
    herb: [0xc39940, 0xe3ce73],
    flowers: [0xff4b2b, 0xfffeb3],
    density: 0.41,
  },
  {
    crown: [0x235269, 0x278a86, 0x6366a8, 0xa48ce2],
    herb: [0x3f9993, 0x72c3ab],
    flowers: [0x75ffff, 0xcaa7ff],
    density: 0.6,
  },
  {
    crown: [0x224451, 0x2f5d6e, 0x437a86, 0x649aa2],
    herb: [0x8fa8af, 0xc0dae2],
    flowers: [0xabefff, 0xff7666],
    density: 0.55,
  },
  {
    crown: [0xb54d61, 0xe47680, 0xf2a898, 0xffcea5],
    herb: [0x6fad61, 0x9dc964],
    flowers: [0xff8da8, 0xffefd5],
    density: 0.68,
  },
]

function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

// Paint a pixel tile in greyscale so each instance can tint its own leaves.
function tile(kind: 'crown' | 'bark' | 'grass' | 'flower') {
  const random = randomSource(9871)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')!
  function dab(x: number, y: number, w: number, h: number, tone: number) {
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  if (kind === 'bark' || kind === 'crown') {
    const bark = kind === 'bark'
    dab(0, 0, 32, 32, 210)
    for (let i = 0; i < 440; i++) {
      const x = random() * 32,
        y = random() * 32
      dab(x, y, 1 + (i % 2), bark ? 11 : 2, 147 + 108 * random())
      if (!bark && i % 4 === 0) dab(x + 1, y, 2, 1, 248)
    }
    if (!bark) {
      for (let i = 0; i < 100; i++) {
        const x = Math.floor(random() * 32),
          y = Math.floor(random() * 32)
        if (Math.min(x, 31 - x, y, 31 - y) < 4) ctx.clearRect(x, y, 2, 2)
      }
    }
  } else if (kind === 'grass') {
    for (let i = 0; i < 22; i++) {
      const x = 5 + random() * 22,
        h = (8 + random() * 23) | 0
      const bend = (x - 16) * 0.47
      const tint = 112 + random() * 65
      for (let j = 0; j < h; j++)
        dab(x + bend * (j / h) ** 2, 31 - j, j > h * 0.7 ? 1 : 2, 1, tint + (90 * j) / h)
    }
  } else {
    ctx.fillStyle = '#417145'
    ctx.fillRect(15, 8, 2, 24)
    ctx.fillRect(10, 21, 6, 3)
    ctx.fillRect(16, 16, 6, 3)
    dab(10, 6, 13, 5, 226)
    dab(14, 2, 5, 13, 249)
    dab(14, 6, 5, 5, 158)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = T.NearestFilter
  texture.minFilter = T.NearestMipmapLinearFilter
  return texture
}

function stems() {
  const geo = new T.BufferGeometry()
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 2; i++) {
    const x = i * 0.5,
      z = (1 - i) * 0.5
    positions.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z)
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1)
    const a = i * 4
    indices.push(a, a + 1, a + 2, a, a + 2, a + 3)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function meadowMaterial(flower: boolean, wind: { value: number }) {
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    alphaTest: 0.35,
    map: tile(flower ? 'flower' : 'grass'),
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind
    shader.vertexShader =
      'uniform float uWind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       vec2 root = instanceMatrix[3].xz;
       float breeze = sin(dot(root,vec2(.67,.41)) + uWind*2.2);
       transformed.x += position.y * (.075*breeze + .035*sin(root.x*3.2 + uWind*4.1));
       vColor.rgb *= mix(.73,1.45,position.y);`,
      )
    // Diffuse light comes mostly from above for both sides of each blade.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
       normal = normalize(.28 * normal + viewMatrix[1].xyz);`,
    )
  }
  return material
}

type Plant = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: T.Color,
  angle?: number,
]
type Ground = (x: number, z: number) => number

export function flora(
  scene: T.Scene,
  terrain: Ground,
  biome: (z: number) => number,
  clear: (x: number, z: number) => boolean,
) {
  const random = randomSource(514932)
  const wind = { value: 0 }
  const solid = new T.BoxGeometry(1, 1, 1)
  const blades = stems()
  const bark = new T.MeshLambertMaterial({ map: tile('bark') })
  const crown = new T.MeshLambertMaterial({ map: tile('crown'), alphaTest: 0.5 })
  const grass = meadowMaterial(false, wind),
    flower = meadowMaterial(true, wind)
  const chunks: { x: number; z: number; trees: T.InstancedMesh[]; plants: T.InstancedMesh[] }[] = []
  const trunks = new Uint8Array(192 * 640)
  const key = (x: number, z: number) => (z + 576) * 192 + x + 96
  const matrix = new T.Matrix4()
  const size = new T.Vector3()
  const choose = (palette: number[]) => new T.Color(palette[Math.floor(random() * palette.length)])

  for (let z0 = -576; z0 < 64; z0 += 32)
    for (let x0 = -96; x0 < 96; x0 += 48) {
      const wood: Plant[] = [],
        leaves: Plant[] = [],
        turf: Plant[] = [],
        buds: Plant[] = []
      const trees: T.InstancedMesh[] = [],
        plants: T.InstancedMesh[] = []
      function batch(items: Plant[], material: T.Material, isTree: boolean) {
        if (!items.length) return
        const mesh = new T.InstancedMesh(isTree ? solid : blades, material, items.length)
        items.forEach(([x, y, z, w, h, d, color, angle = 0], i) => {
          matrix
            .makeRotationY(angle)
            .scale(size.set(w, h, d))
            .setPosition(x, y, z)
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, color)
        })
        mesh.castShadow = isTree
        mesh.receiveShadow = true
        mesh.computeBoundingSphere()
        scene.add(mesh)
        ;(isTree ? trees : plants).push(mesh)
      }

      for (let z = z0; z < z0 + 32; z++)
        for (let x = x0; x < x0 + 48; x++) {
          const y = terrain(x, z)
          if (y < 5 || clear(x, z)) continue
          const id = Math.max(0, Math.min(groves.length - 1, biome(z))),
            region = groves[id]
          const patch = Math.sin(x * 0.23 + Math.sin(z * 0.26)) * Math.sin(z * 0.33 + x * 0.14)
          const snowy = id === 3
          if (random() < (snowy ? 0.12 : 0.7 + 0.34 * patch)) {
            const cx = x + 0.16 + random() * 0.68,
              cz = z + 0.16 + random() * 0.68
            const reed = y === 5 && id === 2
            const h = (reed ? 1 : 0.32) + random() * 0.48 + 0.16 * patch
            turf.push([cx, y - 0.02, cz, 1.17, h, 1.17, choose(region.herb), random() * 3])
            if (reed || random() < 0.09 + 0.14 * patch) {
              const color = choose(region.flowers).multiplyScalar(id === 2 ? 2.4 : 1.5)
              buds.push([cx, y, cz, 0.58, h + 0.26, 0.58, color, random() * 3])
            }
          }

          // A thinned jittered grid avoids overlapping trunks and leaves windows
          // between groups. Keep the first sightline clear above the switchback.
          if (x % 4 !== 0 || z % 4 !== 0 || random() > region.density * (0.56 + patch * 0.45)) continue
          const tx = x + Math.floor(random() * 3),
            tz = z + Math.floor(random() * 3)
          const base = terrain(tx, tz)
          if (
            base < 6 ||
            clear(tx, tz) ||
            (tz + 128 * biome(tz) > 0 &&
              tz + 128 * biome(tz) < 46 &&
              Math.abs(tx) < 5 + (40 - tz - 128 * biome(tz)) * 0.15)
          )
            continue
          trunks[key(tx, tz)] = 1
          const cx = tx + 0.5,
            cz = tz + 0.5
          const conifer = snowy || (id === 0 && random() < 0.4)
          const scale = 0.7 + 0.64 * random(),
            height = (conifer ? 9 : 6) * scale
          const trunk = new T.Color(id === 4 ? 0x6a4348 : 0x815942)
          const tint = conifer && !snowy ? new T.Color(0x468870) : choose(region.crown)
          wood.push([cx, base + height * 0.5 - 0.04, cz, 0.77, height + 0.08, 0.77, trunk])
          wood.push([cx, base + 0.23, cz, 0.98, 0.46, 0.98, trunk.clone().multiplyScalar(0.75)])
          if (conifer) {
            for (let j = 0; j < 5; j++) {
              const span = scale * (4.2 - j * 0.78),
                cy = base + height * (0.37 + j * 0.155)
              const colour = tint.clone().multiplyScalar(0.73 + j * 0.21)
              const offset = Math.sin(j * 1.7 + cx) * span * 0.11
              leaves.push(
                [cx + offset, cy, cz, span, 1.42 * scale, span * 0.59, colour],
                [cx, cy + 0.21, cz - offset, span * 0.63, 1.44 * scale, span * 0.97, colour],
                [
                  cx + offset,
                  cy + 0.78 * scale,
                  cz - offset,
                  span * 0.7,
                  0.58 * scale,
                  span * 0.76,
                  colour.clone().multiplyScalar(1.31),
                ],
              )
              if (snowy)
                leaves.push([
                  cx,
                  cy + 0.88 * scale,
                  cz,
                  span + 0.05,
                  0.46 * scale,
                  span * 0.8,
                  new T.Color(0xe7f6fb),
                ])
            }
          } else {
            const spread = id === 1 ? 1.42 : 1
            const twist = random() * 6.28
            for (let j = 0; j < 5; j++) {
              const angle = twist + j * 2.4,
                r = scale * spread * (j === 4 ? 0 : 1.48)
              const dx = Math.cos(angle) * r,
                dz = Math.sin(angle) * r
              const cy = base + height + (j - 2) * scale * (id === 1 ? 0.34 : 0.72)
              const span = (2.1 + random()) * scale * spread
              const colour = tint.clone().multiplyScalar(0.71 + 0.16 * j)
              if (j < 3)
                wood.push([
                  cx + dx * 0.5,
                  cy - 0.68,
                  cz + dz * 0.5,
                  r + 0.38,
                  0.46,
                  0.45,
                  trunk,
                  -angle,
                ])
              leaves.push(
                [cx + dx, cy, cz + dz, span, 1.91 * scale, span * 0.8, colour],
                [
                  cx + dx,
                  cy + 0.81 * scale,
                  cz + dz,
                  span * 0.71,
                  1.21 * scale,
                  span,
                  colour.clone().multiplyScalar(1.16),
                ],
                [
                  cx + dx * 1.54,
                  cy + 0.2,
                  cz + dz * 1.54,
                  span * 0.7,
                  scale * 0.86,
                  span * 0.56,
                  colour.clone().multiplyScalar(1.36),
                ],
              )
            }
          }
        }
      batch(wood, bark, true)
      batch(leaves, crown, true)
      batch(turf, grass, false)
      batch(buds, flower, false)
      chunks.push({ x: x0 + 24, z: z0 + 16, trees, plants })
    }
  return {
    blocked(x: number, z: number) {
      return trunks[key(Math.floor(x), Math.floor(z))] === 1
    },
    update(time: number, z: number, quality: number, x = 0) {
      wind.value = time
      for (const chunk of chunks) {
        const distance = Math.hypot(
          Math.max(0, Math.abs(x - chunk.x) - 24),
          Math.max(0, Math.abs(z - chunk.z) - 16),
        )
        for (const mesh of chunk.trees) {
          mesh.visible = distance < 76 + 40 * quality
          mesh.castShadow = quality > 0 && distance < 47
        }
        for (const mesh of chunk.plants) mesh.visible = distance < 18 + 16 * quality
      }
    },
  }
}
