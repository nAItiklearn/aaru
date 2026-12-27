// Hand-lettered cut stone. Each square can support moss along its exposed lip.
export function carve(canvas: HTMLCanvasElement) {
  const glyphs = [
    ['0111110', '1111111', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011'],
    ['1111110', '1111111', '1100011', '1100011', '1111110', '1111100', '1101110', '1100111', '1100011'],
    ['1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110'],
  ]
  const letters = [0, 0, 1, 2].map((n) => glyphs[n])
  canvas.width = 1056
  canvas.height = 406
  const ctx = canvas.getContext('2d')!
  ctx.translate(32, 40)
  let seed = 971
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function rect(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  for (const [i, g] of letters.entries()) {
    const each = (draw: (x: number, y: number, row: number, col: number) => void) =>
      g.forEach((line, r) =>
        [...line].forEach((v, c) => {
          if (v === '1') draw(i * 256 + c * 32, r * 32, r, c)
        }),
      )
    each((x, y) => rect(x - 9, y - 9, 50, 105, '#15191a'))
    each((x, y) => rect(x - 4, y + 22, 40, 63, '#634434'))
    each((x, y) => rect(x - 4, y + 12, 40, 61, '#966439'))
    each((x, y) => rect(x - 4, y - 4, 40, 50, '#412e24'))
    each((x, y, r, c) => {
      const l = 89 - r * 2.8 + rnd() * 5
      rect(x, y, 32, 32, 'hsl(40 48% ' + l + '%)')
      for (let j = 0; j < 12; j++)
        rect(
          x + Math.floor(rnd() * 8) * 4,
          y + Math.floor(rnd() * 8) * 4,
          4,
          4,
          rnd() > 0.5 ? '#ffffff2a' : '#593e2421',
        )
      rect(x, y, 32, g[r - 1]?.[c] === '1' ? 1 : 6, '#fff6ce')
      rect(x, y, g[r][c - 1] === '1' ? 1 : 5, 32, '#fff4bd')
      rect(x + 29, y, 3, 32, '#86502b5e')
      rect(x, y + 28, 32, 4, '#6f4a3055')
    })
    each((x, y, r, c) => {
      if (g[r - 1]?.[c] === '1' || r > 2) return
      for (let j = 0; j < 4; j++) {
        const py = y - 8 * Math.floor(rnd() * 3),
          px = x + j * 8
        rect(px, py, 8, y - py + 6, '#588341')
        rect(px, py, 8, 5, '#bed576')
        rect(px, y + 5, 8, Math.floor(rnd() * 3) * 6, '#476133')
        if (rnd() < 0.07) rect(px, py - 6, 7, 7, '#ffbf58')
      }
    })
  }
}
