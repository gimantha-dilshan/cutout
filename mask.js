export async function predict(ort, session, pixels, side = 320) {
  const size = side * side
  const high = side === 1024
  const values = new Float32Array(3 * size)
  const mean = [0.485, 0.456, 0.406]
  const std = [0.229, 0.224, 0.225]
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < size; i++) {
      const v = pixels[4*i+c]
      values[c * size + i] = high ? (v - 128) / 256 : (v / 255 - mean[c]) / std[c]
    }
  }
  const input = new ort.Tensor('float32', values, [1, 3, side, side])
  const output = session.outputNames[0]
  const results = await session.run({[session.inputNames[0]]: input}, [output])
  const mask = results[output].data
  let min = 1, max = 0
  for (const value of mask) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  if (max - min < 0.05) throw Error('No distinct subject')
  if (high) {
    const alpha = Uint8ClampedArray.from(mask, v => 255 * (v - 0.015) / 0.97)
    refineBackdrop(pixels, alpha)
    return alpha
  }
  return Uint8ClampedArray.from(mask, v => 255 * ((v-min)/(max-min) - 0.06) / 0.88)
}

// A studio backdrop often varies in brightness but keeps the same chroma.
// Only correct the model when its background votes strongly for one color.
export function refineBackdrop(pixels, alpha) {
  const red = [], blue = [], green = []
  for (let i = 0; i < alpha.length; i += 17) {
    const p = i * 4
    if (alpha[i] > 5 || pixels[p+3] < 255) continue
    red.push(pixels[p] - pixels[p+1])
    green.push(pixels[p+1])
    blue.push(pixels[p+2] - pixels[p+1])
  }
  const n = red.length
  if (n < 2000) return
  red.sort((a,b) => a-b)
  blue.sort((a,b) => a-b)
  green.sort((a,b) => a-b)
  const r = red[n>>1], b = blue[n>>1]
  const spread = Math.max(...[red,blue].map(v => v[Math.floor(.95*n)] - v[Math.floor(.05*n)]))
  if (spread > 24 || Math.hypot(r,b) < 38) return
  const threshold = Math.max(8, spread * .7)
  // Skip color keying when the subject shares the backdrop's color.
  let foreground = 0, overlap = 0
  for (let i = 0; i < alpha.length; i += 13) {
    if (alpha[i] < 245) continue
    const p = i*4
    foreground++
    if (Math.hypot(pixels[p]-pixels[p+1]-r, pixels[p+2]-pixels[p+1]-b) < threshold+16) overlap++
  }
  if (overlap > foreground * .015) return
  for (let i = 0; i < alpha.length; i++) {
    const p = i*4
    const dr = pixels[p] - pixels[p+1] - r
    const db = pixels[p+2] - pixels[p+1] - b
    const distance = Math.sqrt(dr*dr + db*db)
    const limit = Math.max(0, (distance - threshold) / 18)
    const sameLight = Math.abs(pixels[p+1] - green[n>>1]) < 32
    if (alpha[i] < 245 || sameLight || spread <= 7) alpha[i] = Math.min(alpha[i], 255 * limit)
    // Repair false holes only on very consistent, high-contrast backdrops.
    if (spread <= 7 && distance > 32 && pixels[p+3] === 255) {
      alpha[i] = Math.max(alpha[i], 255 * (distance-32)/12)
    }
  }
}
