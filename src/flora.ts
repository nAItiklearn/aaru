import * as T from 'three'

// Crown, undergrowth and blossoms are independent palettes so the silhouettes
// remain distinct when a neighbouring region comes into view across a pass.
const groves = [
  {
    crown: [0x397047, 0x548035, 0x87a436, 0xafb840],
    herb: [0x5ea442, 0xacc64e],
    flowers: [0xff5268, 0xffbd3b, 0xfffce6, 0xfffce6, 0xf9589e],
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

// Pixel cutouts keep the silhouettes crisp. The holes between neighbouring
// leaf sprays also pass light through the shadow map.
type Pattern = 'crown' | 'bark' | 'birch' | 'grass' | 'flower' | 'ivy' | 'reed'
function tile(kind: Pattern) {
  const random = randomSource(9871)
  const canvas = document.createElement('canvas')
  canvas.width = 48
  canvas.height = kind === 'bark' || kind === 'birch' ? 192 : 48
  const ctx = canvas.getContext('2d')!
  function dab(x: number, y: number, w: number, h: number, tone: number) {
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  if (kind === 'bark' || kind === 'birch') {
    const pale = kind === 'birch'
    dab(0, 0, 48, 192, 204)
    for (let i = 0; i < 1400; i++) {
      const x = random() * 48,
        y = random() * 192
      if (pale) {
        dab(x, y, 3 + (i % 7), 1 + (i % 3), random() < 0.05 ? 62 : 186 + 65 * random())
      } else {
        const h = 6 + (i % 23)
        dab(x, y, 1 + (i % 3), h, 124 + 112 * random())
        dab(x + 1, y + h, 1, 1 + (i % 4), 100 + 80 * random())
      }
    }
    for (let i = 0; i < 10; i++) {
      const x = random() * 42,
        y = random() * 188
      dab(x, y, 5, 4, 111)
      dab(x - 2, y + 1, 8, 1, 73)
      dab(x + 1, y, 2, 2, 179)
    }
  } else if (kind === 'crown') {
    for (let i = 0; i < 188; i++) {
      const x = random() * 48,
        y = random() * 48
      const r = Math.hypot(x - 24, y - 24)
      if (r > 19 + random() * 6) continue
      for (let j = 0; j < 6; j++) {
        const u = x + random() * 8 - 4,
          v = y + random() * 8 - 4
        const light = 128 + 90 * random() + Math.min(48, r * 2.6)
        dab(u, v + 1, 3, 3, light * 0.67)
        dab(u, v, 3, 2, light)
        dab(u + 1, v - 1, 2, 1, light + 15)
      }
    }
  } else if (kind === 'ivy') {
    for (let i = 0; i < 5; i++) {
      const x = 5 + i * 9
      for (let j = 0; j < 48 - i * 5; j++) {
        const u = x + 2 * Math.sin(j * 0.28 + i)
        dab(u, j, 1, 1, 120)
        if (j % 3 === 0) {
          dab(u - (j % 2) * 4, j, 5, 3, 153 + 95 * random())
          dab(u + 1 - (j % 2) * 4, j + 3, 3, 2, 133 + 75 * random())
        }
      }
    }
  } else if (kind === 'grass' || kind === 'reed') {
    const reed = kind === 'reed'
    for (let i = 0; i < (reed ? 13 : 39); i++) {
      const x = 7 + random() * 34,
        h = Math.floor(12 + random() * 35)
      const bend = (x - 24) * (reed ? 0.14 : 0.51)
      const tint = 115 + random() * 64
      for (let j = 0; j < h; j++) {
        const u = x + bend * (j / h) ** 2
        dab(u, 47 - j, j > h * 0.78 ? 1 : 2, 1, tint + (88 * j) / h)
        if (reed && j === h - 1 && i % 3 === 0) {
          ctx.fillStyle = '#ffb24c'
          ctx.fillRect(Math.floor(u) - 1, 43 - j, 3, 6)
        }
      }
    }
  } else {
    // A clump of daisies at three different heights.
    for (const [x, y] of [
      [10, 15],
      [25, 6],
      [38, 19],
    ]) {
      ctx.fillStyle = '#528345'
      ctx.fillRect(x - 1, y, 2, 48 - y)
      ctx.fillRect(x - 5, y + 14, 5, 3)
      ctx.fillRect(x, y + 9, 5, 3)
      dab(x - 6, y - 2, 13, 5, 238)
      dab(x - 2, y - 6, 5, 13, 253)
      dab(x - 4, y - 4, 9, 9, 247)
      ctx.fillStyle = '#ffaf24'
      ctx.fillRect(x - 2, y - 2, 5, 5)
    }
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

function meadowMaterial(kind: 'grass' | 'flower' | 'reed' | 'ivy', wind: { value: number }) {
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    alphaTest: 0.35,
    map: tile(kind),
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
       float bend = ${kind === 'ivy' ? '1.0-position.y' : 'position.y'};
       transformed.x += bend * (.075*breeze + .035*sin(root.x*3.2 + uWind*4.1));
       vColor.rgb *= mix(.46,1.48,bend);`,
      )
    // Diffuse light comes mostly from above for both sides of each blade.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
       normal = normalize(.28 * normal + viewMatrix[1].xyz);`,
    )
  }
  material.customProgramCacheKey = () => (kind === 'ivy' ? 'hanging' : 'grounded')
  return material
}

// Warmer, brighter leaf tips against a cool, shaded understory.
function leafMaterial() {
  const material = new T.MeshLambertMaterial({ map: tile('crown'), alphaTest: 0.46 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vColor.rgb *= mix(vec3(.49,.62,.76),vec3(1.64,1.55,1.26),position.y+.5);`,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
       normal = normalize(normal + .28 * viewMatrix[1].xyz);`,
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
  // Extra details must never change the sequence that places collision volumes.
  const detail = randomSource(81632)
  const wind = { value: 0 }
  const solid = new T.BoxGeometry(1, 1, 1)
  const blades = stems()
  const bark = new T.MeshLambertMaterial({ map: tile('bark') })
  const birch = new T.MeshLambertMaterial({ map: tile('birch') })
  const crown = leafMaterial()
  const grass = meadowMaterial('grass', wind),
    flower = meadowMaterial('flower', wind),
    reed = meadowMaterial('reed', wind),
    ivy = meadowMaterial('ivy', wind)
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
        buds: Plant[] = [],
        silver: Plant[] = [],
        shrubs: Plant[] = [],
        reeds: Plant[] = [],
        vines: Plant[] = []
      const trees: T.InstancedMesh[] = [],
        plants: T.InstancedMesh[] = []
      function batch(items: Plant[], material: T.Material, isTree: boolean) {
        if (!items.length) return
        const mesh = new T.InstancedMesh(
          isTree || items === shrubs ? solid : blades,
          material,
          items.length,
        )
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
          const lakeside = y === 5 && !snowy
          const meadow = Math.sin(x * 0.43 + z * 0.25) + Math.cos(z * 0.89 - x * 0.11)
          const petal =
            region.flowers[
              Math.floor((Math.sin(z * 0.18 + x * 0.33) * 0.49 + 0.5) * region.flowers.length)
            ]
          if (random() < (snowy ? 0.12 : 0.7 + 0.34 * patch)) {
            const cx = x + 0.16 + random() * 0.68,
              cz = z + 0.16 + random() * 0.68
            const reed = y === 5 && id === 2
            const h = (reed ? 1 : 0.32) + random() * 0.48 + 0.16 * patch
            turf.push([cx, y - 0.02, cz, 1.26, h, 1.26, choose(region.herb), random() * 3])
            if (reed || random() < 0.09 + 0.14 * patch) {
              const color = choose(region.flowers)
              if (meadow > 0.4) color.set(petal)
              buds.push([
                cx,
                y,
                cz,
                0.79,
                h + 0.22,
                0.79,
                color.multiplyScalar(id === 2 ? 2 : 1.1),
                random() * 3,
              ])
            }
          }

          if (lakeside && detail() < 0.45) {
            reeds.push([
              x + 0.5,
              y - 0.03,
              z + 0.5,
              0.77,
              1 + detail() * 0.74,
              0.77,
              new T.Color(0xbccc5a),
              detail() * 3,
            ])
          } else if (!snowy && meadow > 1.09 && detail() < 0.67) {
            buds.push([
              x + 0.52,
              y,
              z + 0.55,
              0.86,
              0.56 + 0.37 * detail(),
              0.86,
              new T.Color(petal),
              detail() * 3,
            ])
          }
          if (!snowy && detail() < 0.042 + 0.087 * patch && y < 43) {
            const bush = new T.Color(region.herb[0]).multiplyScalar(0.9)
            const h = 0.64 + detail() * 0.62
            shrubs.push(
              [x + 0.5, y + h * 0.32, z + 0.5, 1.28, h * 0.85, 1.16, bush],
              [
                x + 0.33,
                y + h * 0.73,
                z + 0.48,
                0.94,
                h * 0.6,
                0.89,
                bush.clone().multiplyScalar(1.35),
              ],
            )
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
          const scale = 0.79 + 0.64 * random(),
            height = (conifer ? 10.8 : 6.1 + detail() * 3) * scale
          const pale = id === 0 && !conifer && detail() < 0.24
          const trunk = new T.Color(pale ? 0xfffce3 : id === 4 ? 0x754455 : 0x915b3a)
          const tint = conifer && !snowy ? new T.Color(0x417248) : choose(region.crown)
          const girth = Math.min(0.96, scale * 0.8)
          const timber = pale ? silver : wood
          timber.push([cx, base + height * 0.5 - 0.04, cz, girth, height + 0.08, girth, trunk])
          timber.push([cx, base + 0.24, cz, 0.98, 0.48, 0.98, trunk.clone().multiplyScalar(0.57)])
          if (conifer) {
            for (let j = 0; j < 5; j++) {
              const span = scale * (5.12 - j * 0.95),
                cy = base + height * (0.37 + j * 0.155)
              const colour = tint.clone().multiplyScalar(0.6 + j * 0.2)
              const offset = Math.sin(j * 1.7 + cx) * span * 0.16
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
            const spread = id === 1 ? 1.42 : 1.19
            const twist = random() * 6.28
            for (let j = 0; j < 5; j++) {
              const angle = twist + j * 2.4,
                r = scale * spread * (j === 4 ? 0 : 1.48)
              const dx = Math.cos(angle) * r,
                dz = Math.sin(angle) * r
              const cy = base + height + (j - 2) * scale * (id === 1 ? 0.34 : 0.72)
              const span = (2.1 + random()) * scale * spread
              const colour = tint.clone().multiplyScalar(0.64 + 0.22 * j)
              if (j < 3)
                timber.push([
                  cx + dx * 0.5,
                  Math.min(base + height - 0.25, cy - 0.68),
                  cz + dz * 0.5,
                  r + 0.38,
                  0.46,
                  0.45,
                  trunk,
                  -angle,
                ])
              if (j < 3 && id !== 1 && detail() < 0.65) {
                const length = scale * (1.5 + detail() * 2.7)
                vines.push([
                  cx + dx * 1.9,
                  cy + 0.38 - length,
                  cz + dz * 1.9,
                  1.25,
                  length,
                  1.25,
                  colour,
                  angle,
                ])
              }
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
                  span * 0.75,
                  scale * 1.06,
                  span * 0.56,
                  colour.clone().multiplyScalar(1.36),
                ],
              )
            }
          }
        }
      // Understorey AO follows the trunk grid even on the lowest setting.
      for (const items of [turf, shrubs, buds]) {
        for (const [x, , z, , , , tint] of items) {
          const cell = key(Math.floor(x), Math.floor(z))
          if (
            trunks[cell] ||
            trunks[cell + 1] ||
            trunks[cell - 1] ||
            trunks[cell + 192] ||
            trunks[cell - 192]
          ) {
            tint.multiplyScalar(0.56)
          }
        }
      }
      batch(wood, bark, true)
      batch(silver, birch, true)
      batch(shrubs, crown, false)
      batch(vines, ivy, false)
      batch(reeds, reed, false)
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
        for (const mesh of chunk.plants) {
          mesh.visible = distance < 18 + 16 * quality
          mesh.castShadow =
            quality > 0 &&
            distance < 19 &&
            (mesh.material === crown || mesh.material === ivy || quality === 2)
        }
      }
    },
  }
}
