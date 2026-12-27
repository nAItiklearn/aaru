import * as T from 'three'
import { terrain, trail } from './world'
const brass = 0xf3b654,
  bronze = 0x9f5931,
  teal = 0x1d6865,
  slate = 0x30414a,
  stone = 0xe1c797,
  wood = 0x5e372e
const cube = new T.BoxGeometry()
const material = new T.MeshLambertMaterial()
// Surface flecks and thin bevels catch the sun on wood, metal and dressed stone.
material.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 blockLocal; varying vec3 blockPos;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 blockLocal=position;
 blockPos=(instanceMatrix*vec4(position,1.)).xyz;`,
    )
  shader.fragmentShader =
    'varying vec3 blockLocal; varying vec3 blockPos;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec3 q=floor(blockPos*vec3(15.,22.,16.));
 vec3 p=fract(q*.1031);
 p+=dot(p,p.yzx+33.33);
 float speck=fract((p.x+p.y)*p.z);
 vec3 e=abs(blockLocal);
 float edge=max(min(e.x,e.y),min(max(e.x,e.y),e.z));
 diffuseColor.rgb*=.86+.21*speck+.15*sin(q.y*.32+speck)+.19*smoothstep(.465,.49,edge);
 `,
    )
}
export function kit() {
  const parts: { matrix: T.Matrix4; color: T.Color }[] = []
  const temp = new T.Object3D()
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    roll = 0,
    yaw = 0,
  ) {
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(0, yaw, roll)
    temp.updateMatrix()
    parts.push({ matrix: temp.matrix.clone(), color: new T.Color(color) })
  }
  function finish(parent: T.Object3D): T.InstancedMesh {
    const mesh = new T.InstancedMesh(cube, material, parts.length)
    parts.forEach((part, i) => {
      mesh.setMatrixAt(i, part.matrix)
      mesh.setColorAt(i, part.color)
    })
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  return { box, finish }
}
export function landmarks(scene: T.Scene) {
  const { box, finish } = kit()
  const walls: number[][] = []
  function pier(x: number, z: number, y: number, h: number, c = stone) {
    walls.push([x, z, 1.05])
    for (let j = 0; j < h; j++) box(x, y + j + 0.5, z, 1.55, 0.99, 1.55, j % 4 === 0 ? slate : c)
    for (const offset of [0, h - 0.65]) {
      box(x, y + offset + 0.3, z, 2.25, 0.61, 2.25, slate)
      box(x, y + offset + 0.55, z, 2.39, 0.15, 2.39, brass)
    }
    box(x, y + h * 0.5, z + 0.8, 0.26, h - 1, 0.12, teal)
  }
  function roof(z: number, y: number, w: number) {
    for (let k = 0; k < 6; k++) {
      box(
        0,
        y + k * 0.62,
        z,
        w - k * 1.85,
        0.65,
        7 - k * 0.77,
        k === 0 ? wood : k % 2 ? teal : 0x25837a,
      )
      box(
        0,
        y + k * 0.62 + 0.24,
        z,
        w - k * 1.85 + 0.17,
        0.13,
        7.14 - k * 0.77,
        k === 0 ? brass : slate,
      )
      for (const sign of [-1, 1])
        box(sign * (w - k * 1.85) * 0.48, y + k * 0.62 + 0.42, z, 0.52, 0.62, 7 - k * 0.77, brass)
    }
    box(0, y + 4, z, 1.2, 2, 1.2, bronze)
    box(0, y + 5.6, z, 0.3, 2, 0.3, brass)
    box(0, y + 6.4, z, 0.74, 0.74, 0.74, brass, Math.PI / 4)
  }
  for (const s of [-1, 1]) {
    pier(5 * s, -13, 7, 9, wood)
    pier(3.45 * s, -43, 7, 8)
    box(4 * s, 14.2, -13, 0.47, 4, 1, brass, -s * 0.75)
    box(s * 5, 12, -12, 1.1, 4, 0.12, 0xc95730)
    box(s * 5, 11, -11.9, 0.65, 0.65, 0.1, brass, Math.PI / 4)
    for (let j = 0; j < 3; j++) box(s * (3 - j * 0.53), 13 + j * 0.85, -43, 1.75, 1, 1.8, stone)
  }
  roof(-13, 16, 15)
  box(0, 15.7, -43, 10, 1.3, 2.7, slate)
  box(0, 16.5, -43, 10.3, 0.25, 2.9, brass)
  box(0, 16.2, -41.5, 2.2, 2.2, 0.5, teal, Math.PI / 4)
  box(0, 16.2, -41.1, 1.15, 1.15, 0.5, brass, Math.PI / 4)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      const z = 25 - j * 9 - 128 * i,
        x = Math.round(trail(z) + (j % 2 ? 3 : -3)) + 0.5,
        y = terrain(x, z)
      if (Math.abs(x) < 1.8 || y < 5) continue
      box(x, y + 0.8, z, 0.28, 1.7, 0.28, wood)
      box(x, y + 1.65, z, 0.62, 0.7, 0.62, brass)
      box(x, y + 2.05, z, 0.81, 0.19, 0.81, teal)
      box(x, y + 2.21, z, 0.46, 0.19, 0.46, slate)
      walls.push([x, z, 0.19])
    }
  // Sandstone mill with canvas sails.
  const millZ = -141
  for (let k = 0; k < 21; k++) {
    const w = 8 - k * 0.21
    box(-5, k + 7.5, millZ, w, 1, w, k === 19 ? bronze : k % 6 === 0 ? wood : stone)
    if (k % 5 === 3) box(-5, 7.5 + k, millZ + w / 2, 0.75, 1.15, 0.1, slate)
  }
  walls.push([-5, millZ, 3.9])
  for (let i = 0; i < 5; i++) box(-5, 28 + i * 0.8, millZ, 6 - i, 1, 6 - i, 0xad4128)
  const sails = kit()
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a)
    sails.box(6 * c, 6 * s, 0, 13, 0.42, 0.55, wood, a)
    for (let j = 3; j < 12; j++)
      sails.box(j * c - s, j * s + c, 0.08, 0.96, 2.3, 0.2, j % 6 === 4 ? 0xd14c2f : 0xffdf95, a)
  }
  sails.box(0, 0, 0, 1.8, 1.8, 1.8, brass)
  sails.box(0, 11, 0.32, 2.3, 2.3, 0.22, slate, Math.PI / 4)
  sails.box(0, 11, 0.49, 1.56, 1.56, 0.22, 0x45ffed, Math.PI / 4)
  box(-5, 33.8, millZ + 1, 0.36, 7, 0.33, wood)
  box(-5, 37.3, millZ + 2, 0.35, 0.34, 2.5, wood)
  box(-5, 37.3, millZ + 3.35, 1.89, 1.89, 0.36, brass, Math.PI / 4)
  const rotor = sails.finish(scene)
  rotor.position.set(-5, 24, millZ + 4.35)
  // Two arcs of the observatory, an ice aqueduct, and the final sun dial.
  function arc(z: number, y: number, r: number, start: number, end: number, color: number, tilt = 0) {
    for (let i = start; i < end; i++) {
      const a = (i * Math.PI) / 32,
        dx = r * Math.cos(a)
      box(
        dx * Math.cos(tilt),
        y + r * Math.sin(a),
        z - dx * Math.sin(tilt),
        1.18,
        r * 0.104,
        1,
        i % 5 === 0 ? brass : color,
        a,
        tilt,
      )
    }
  }
  for (const s of [-1, 1]) {
    pier(8 * s, -269, 7, 12, 0x61729a)
    pier(8 * s, -525, 7, 9, 0xcc8064)
    for (let k = 0; k < 4; k++) pier(8 * s, -391 - 10 * k, 3, 14, 0x84bccb)
  }
  arc(-269, 20, 8, -7, 37, 0x665497)
  arc(-269, 20, 8, 0, 64, teal, 0.94)
  box(0, 20, -269, 4, 4, 4, 0x74f6ff, 0.78, 0.8)
  for (let k = 0; k < 4; k++) {
    arc(-391 - 10 * k, 16, 8, 0, 33, 0xcfe9ff)
    box(0, 25, -391 - 10 * k, 23, 1.8, 3, 0xaacede)
  }
  arc(-525, 24, 13, 0, 64, brass)
  arc(-525, 24, 10, 0, 64, bronze)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    box(Math.cos(a) * 15, 24 + Math.sin(a) * 15, -525, i % 2 ? 3 : 6, 1, 1, brass, a)
  }
  finish(scene)
  const sections: T.InstancedMesh[] = []
  for (let j = 0; j < 12; j++) {
    const part = kit(),
      z = -17 - j * 2
    part.box(0, 6.58, z, 4, 0.84, 1.97, j % 2 ? stone : 0xc9ab82)
    part.box(0, 7, z, 0.38, 0.04, 0.38, teal, 0.785)
    for (const s of [-1, 1]) {
      part.box(1.8 * s, 7, z, 0.21, 0.06, 1.98, brass)
      part.box(2.14 * s, 6.4, z, 0.38, j % 3 === 0 ? 3 : 1.2, 0.5, teal)
    }
    sections.push(part.finish(scene))
  }
  return {
    blocked: (x: number, z: number) =>
      walls.some(([a, b, r]) => Math.abs(x - a) < r && Math.abs(z - b) < r),
    update(t: number, rise: number, angle = 0, stage = 0) {
      rotor.rotation.z = stage < 5 ? -t * 0.29 : stage === 5 ? -angle * Math.PI * 2 : 0
      sections.forEach((s, i) => {
        s.position.y = -5 * (1 - T.MathUtils.smoothstep(rise - i * 0.14, 0, 0.72))
      })
    },
  }
}
