// Synthesised engine sound. Firing frequency of a four-stroke = rpm / 60 × cylinders / 2.
// A four is smooth and high; a triple gets a 1.5× growl; a twin gets a lumpy pulse at crank speed.
let ctx = null
let nodes = null

function noiseBuffer(c) {
  const b = c.createBuffer(1, c.sampleRate * 1, c.sampleRate)
  const d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.04 // brown-ish
    d[i] = last * 6
  }
  return b
}

function shaper(c, k = 18) {
  const ws = c.createWaveShaper()
  const n = 1024
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x))
  }
  ws.curve = curve
  ws.oversample = '2x'
  return ws
}

export function startEngine(bike) {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    return false
  }
  stopEngine(true)
  const c = ctx
  const t = c.currentTime
  const master = c.createGain()
  master.gain.setValueAtTime(0.0001, t)
  master.gain.exponentialRampToValueAtTime(0.35, t + 0.25)
  const comp = c.createDynamicsCompressor()
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 2.5
  const sat = shaper(c, bike.cyl === 2 ? 30 : 16)
  const mix = c.createGain()
  mix.gain.value = 0.6

  const fire = c.createOscillator()
  fire.type = 'sawtooth'
  const sub = c.createOscillator()
  sub.type = 'square'
  const harm = c.createOscillator()
  harm.type = 'sawtooth'
  const fireG = c.createGain()
  const subG = c.createGain()
  const harmG = c.createGain()
  fireG.gain.value = 0.55
  subG.gain.value = bike.cyl === 2 ? 0.5 : 0.18
  harmG.gain.value = bike.cyl === 3 ? 0.35 : 0.15

  // twin "lump": amplitude wobble at crank speed
  const lfo = c.createOscillator()
  lfo.type = 'sine'
  const lfoG = c.createGain()
  lfoG.gain.value = bike.cyl === 2 ? 0.35 : bike.cyl === 3 ? 0.12 : 0.04

  // intake / mechanical noise
  const noise = c.createBufferSource()
  noise.buffer = noiseBuffer(c)
  noise.loop = true
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 0.8
  const noiseG = c.createGain()
  noiseG.gain.value = 0.12

  fire.connect(fireG).connect(mix)
  sub.connect(subG).connect(mix)
  harm.connect(harmG).connect(mix)
  lfo.connect(lfoG).connect(mix.gain)
  noise.connect(bp).connect(noiseG).connect(mix)
  mix.connect(sat).connect(lp).connect(master).connect(comp).connect(c.destination)
  ;[fire, sub, harm, lfo, noise].forEach((o) => o.start(t))

  nodes = { master, lp, fire, sub, harm, lfo, bp, noiseG, bike, srcs: [fire, sub, harm, lfo, noise] }
  setRpm(bike.idle, 0)
  return true
}

export function setRpm(rpm, throttle) {
  if (!nodes || !ctx) return
  const { bike } = nodes
  const t = ctx.currentTime
  const f = (rpm / 60) * (bike.cyl / 2)
  const k = 0.03
  nodes.fire.frequency.setTargetAtTime(f, t, k)
  nodes.sub.frequency.setTargetAtTime(f / 2, t, k)
  nodes.harm.frequency.setTargetAtTime(f * (bike.cyl === 3 ? 1.5 : 2.01), t, k)
  nodes.lfo.frequency.setTargetAtTime(rpm / 60, t, k)
  const load = rpm / bike.redline
  nodes.lp.frequency.setTargetAtTime(380 + load * 3800 + throttle * 900, t, k)
  nodes.bp.frequency.setTargetAtTime(600 + load * 2400, t, k)
  nodes.noiseG.gain.setTargetAtTime(0.06 + throttle * 0.2, t, k)
  nodes.master.gain.setTargetAtTime(0.22 + load * 0.25 + throttle * 0.1, t, 0.05)
}

export function stopEngine(now = false) {
  if (!nodes || !ctx) return
  const n = nodes
  nodes = null
  const t = ctx.currentTime
  n.master.gain.cancelScheduledValues(t)
  n.master.gain.setTargetAtTime(0.0001, t, now ? 0.01 : 0.25)
  setTimeout(() => n.srcs.forEach((s) => s.stop()), now ? 60 : 1400)
}

export function engineRunning() {
  return !!nodes
}
