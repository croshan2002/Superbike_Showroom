'use client'

/*
 * Procedural superbike. Everything is modelled in metres (x forward, y up, z to the
 * bike's right) and scaled up by the parent. Bodywork is lofted from cross-sections
 * so panels are smooth and taper the way real tanks, fairings and tails do.
 */

import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'

/* ---------------- geometry helpers ---------------- */
const cr = (p0, p1, p2, p3, t) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)

function densify(st, sub) {
  const out = []
  for (let i = 0; i < st.length - 1; i++) {
    const p0 = st[Math.max(0, i - 1)]
    const p1 = st[i]
    const p2 = st[i + 1]
    const p3 = st[Math.min(st.length - 1, i + 2)]
    for (let k = 0; k < sub; k++) out.push(p1.map((_, c) => cr(p0[c], p1[c], p2[c], p3[c], k / sub)))
  }
  out.push(st[st.length - 1])
  return out
}

/*
 * Loft along x. Each station is [x, top, bottom, halfWidthAtTop, halfWidthAtBottom, zCentre].
 * Cross-sections are superellipses (n ~ 2 round, n ~ 4 boxy), smoothly interpolated.
 */
function loft(stations, { seg = 40, n = 2.6, sub = 8 } = {}) {
  let st = stations.map((s) => [s[0], s[1], s[2], s[3], s[4] ?? s[3], s[5] ?? 0])
  if (st[0][0] > st[st.length - 1][0]) st = st.reverse()
  const rings = densify(st, sub)
  const e = 2 / n
  const sp = (v) => Math.sign(v) * Math.abs(v) ** e
  const pos = []
  const idx = []
  rings.forEach(([x, top, bot, wt, wb, zc]) => {
    const my = (top + bot) / 2
    const hy = Math.max(1e-4, (top - bot) / 2)
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2
      const pz = sp(Math.cos(a))
      const py = sp(Math.sin(a))
      const w = Math.max(1e-4, wb + ((wt - wb) * (py + 1)) / 2)
      pos.push(x, my + py * hy, zc + pz * w)
    }
  })
  const R = rings.length
  for (let i = 0; i < R - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j
      const b = (i + 1) * seg + j
      const c = (i + 1) * seg + ((j + 1) % seg)
      const d = i * seg + ((j + 1) % seg)
      idx.push(a, b, d, b, c, d)
    }
  const cap = (ring, end) => {
    const [x, top, bot, , , zc] = rings[ring]
    const ci = pos.length / 3
    pos.push(x, (top + bot) / 2, zc)
    for (let j = 0; j < seg; j++) {
      const p = ring * seg + j
      const q = ring * seg + ((j + 1) % seg)
      end ? idx.push(ci, q, p) : idx.push(ci, p, q)
    }
  }
  cap(0, false)
  cap(R - 1, true)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

const mirror = (st) => st.map((s) => [s[0], s[1], s[2], s[3], s[4] ?? s[3], -(s[5] ?? 0)])

function ringShape(R, r, holes = []) {
  const s = new THREE.Shape()
  s.absarc(0, 0, R, 0, Math.PI * 2, false)
  const h = new THREE.Path()
  h.absarc(0, 0, r, 0, Math.PI * 2, true)
  s.holes.push(h)
  holes.forEach(([x, y, hr]) => {
    const p = new THREE.Path()
    p.absarc(x, y, hr, 0, Math.PI * 2, true)
    s.holes.push(p)
  })
  return s
}

function plate(shape, depth) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 })
  g.translate(0, 0, -depth / 2)
  return g
}

const ring = (n, r, hr, phase = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = phase + (i / n) * Math.PI * 2
    return [Math.cos(a) * r, Math.sin(a) * r, hr]
  })

/* ---------------- primitives ---------------- */
const UP = new THREE.Vector3(0, 1, 0)

function Tube({ from, to, r = 0.02, mat, seg = 16 }) {
  const a = new THREE.Vector3(...from)
  const b = new THREE.Vector3(...to)
  const d = b.clone().sub(a)
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
  return (
    <mesh position={a.add(b).multiplyScalar(0.5)} quaternion={q} material={mat} castShadow>
      <cylinderGeometry args={[r, r, d.length(), seg]} />
    </mesh>
  )
}

function Pipe({ pts, r, mat, closed = false }) {
  const key = JSON.stringify(pts)
  const g = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal'), 72, r, 14, closed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, r, closed]
  )
  return <mesh geometry={g} material={mat} castShadow />
}

function Loft({ st, mat, n = 2.6, seg = 40, sub = 8, ...props }) {
  const key = JSON.stringify(st)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => loft(st, { n, seg, sub }), [key, n, seg, sub])
  return <mesh geometry={g} material={mat} castShadow receiveShadow {...props} />
}

/* curved, thin windscreen: a slice of a cone, leaned back */
function Screen({ base, h, tilt, r, rTop, arc, mat }) {
  return (
    <group position={[base[0], base[1], 0]} rotation={[0, 0, tilt]}>
      <mesh material={mat} position={[-r, h / 2, 0]}>
        <cylinderGeometry args={[rTop, r, h, 32, 1, true, Math.PI / 2 - arc / 2, arc]} />
      </mesh>
    </group>
  )
}

/* ---------------- wheels ---------------- */
function tyreGeo(rimR, H, width) {
  const w = width / 2
  const pts = []
  for (let i = 0; i <= 32; i++) {
    const f = -Math.PI / 2 + (i / 32) * Math.PI
    const c = Math.cos(f)
    pts.push(new THREE.Vector2(rimR - 0.006 + (H + 0.006) * Math.abs(c) ** 0.7, w * Math.sin(f) * (0.86 + 0.14 * c)))
  }
  const g = new THREE.LatheGeometry(pts, 96)
  g.rotateX(Math.PI / 2)
  return g
}

function Knobs({ rimR, H, width, mat }) {
  const ref = useRef()
  const N = 44
  const rows = [-0.32, 0, 0.32]
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3(1, 1, 1)
    const p = new THREE.Vector3()
    let k = 0
    rows.forEach((row, ri) => {
      const zz = row * width
      const f = Math.asin(Math.min(0.95, Math.abs(zz) / (width / 2)))
      const rad = rimR + H * Math.cos(f) ** 0.7 + 0.004
      for (let i = 0; i < N; i++) {
        const a = ((i + (ri === 1 ? 0.5 : 0)) / N) * Math.PI * 2
        p.set(Math.cos(a) * rad, Math.sin(a) * rad, zz)
        q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a)
        m.compose(p, q, s)
        ref.current.setMatrixAt(k++, m)
      }
    })
    ref.current.instanceMatrix.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rimR, H, width])
  return (
    <instancedMesh ref={ref} args={[null, mat, N * rows.length]} castShadow>
      <boxGeometry args={[0.014, 0.03, width * 0.26]} />
    </instancedMesh>
  )
}

function Wheel({ pos, rimR, H, width, mats, wire = false, knobby = false, discs = [], discR = 0.16, caliperAt = 2.6, caliperMat, sprocket }) {
  const tyre = useMemo(() => tyreGeo(rimR, H, width), [rimR, H, width])
  const disc = useMemo(
    () =>
      plate(
        ringShape(discR, discR - 0.034, [...ring(30, discR - 0.012, 0.0032), ...ring(30, discR - 0.022, 0.0032, Math.PI / 30)]),
        0.005
      ),
    [discR]
  )
  const carrierR = discR - 0.033
  const carrier = useMemo(() => {
    const mid = (carrierR + 0.045) / 2
    return plate(ringShape(carrierR, 0.04, ring(5, mid, (carrierR - 0.045) * 0.36, 0.3)), 0.006)
  }, [carrierR])
  const sp = useMemo(
    () => (sprocket ? plate(ringShape(sprocket, 0.04, ring(5, (sprocket + 0.04) / 2, (sprocket - 0.04) * 0.3)), 0.006) : null),
    [sprocket]
  )
  const hubW = Math.max(0.12, width * 0.75)
  return (
    <group position={[pos[0], pos[1], 0]}>
      <mesh geometry={tyre} material={mats.tyre} castShadow receiveShadow />
      {knobby && <Knobs rimR={rimR} H={H} width={width} mat={mats.tyre} />}

      {/* rim: band + flanges */}
      <mesh material={mats.rim} scale={[1, 1, (width * 0.72) / 0.03]}>
        <torusGeometry args={[rimR - 0.014, 0.015, 10, 96]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} material={mats.rim} position={[0, 0, s * width * 0.37]}>
          <torusGeometry args={[rimR + 0.001, 0.006, 8, 96]} />
        </mesh>
      ))}

      {/* hub */}
      <mesh material={mats.rim} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, hubW, 24]} />
      </mesh>
      <mesh material={mats.alu} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, hubW + 0.06, 16]} />
      </mesh>

      {/* spokes */}
      {wire
        ? Array.from({ length: 40 }, (_, i) => {
            const side = i % 2 ? 1 : -1
            const h = (i / 40) * Math.PI * 2
            const lean = i % 4 < 2 ? 0.42 : -0.42
            return (
              <Tube
                key={i}
                from={[Math.cos(h) * 0.042, Math.sin(h) * 0.042, side * 0.045]}
                to={[Math.cos(h + lean) * (rimR - 0.022), Math.sin(h + lean) * (rimR - 0.022), side * 0.012]}
                r={0.0022}
                seg={5}
                mat={mats.chrome}
              />
            )
          })
        : Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2 + 0.3
            return [-0.15, 0.15].map((o) => (
              <Tube
                key={`${i}${o}`}
                from={[Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0]}
                to={[Math.cos(a + o) * (rimR - 0.022), Math.sin(a + o) * (rimR - 0.022), 0]}
                r={0.011}
                seg={10}
                mat={mats.rim}
              />
            ))
          })}

      {/* brakes */}
      {discs.map((z) => (
        <group key={z}>
          <mesh geometry={disc} material={mats.disc} position={[0, 0, z]} castShadow />
          <mesh geometry={carrier} material={mats.carrier} position={[0, 0, z]} />
          {ring(8, carrierR, 0).map(([x, y], i) => (
            <mesh key={i} material={mats.alu} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0055, 0.0055, 0.012, 10]} />
            </mesh>
          ))}
          <group rotation={[0, 0, caliperAt]}>
            <RoundedBox args={[0.045, 0.115, 0.05]} radius={0.012} smoothness={3} position={[discR - 0.016, 0, z]} material={caliperMat} castShadow />
          </group>
        </group>
      ))}
      {sp && <mesh geometry={sp} material={mats.carrier} position={[0, 0, -0.1]} />}
    </group>
  )
}

/* ---------------- chassis parts ---------------- */
function Fork({ axle, top, z = 0.105, usd = true, mats }) {
  const [ax, ay] = axle
  const [tx, ty] = top
  const len = Math.hypot(tx - ax, ty - ay)
  const ux = (tx - ax) / len
  const uy = (ty - ay) / len
  const at = (t) => [ax + ux * t, ay + uy * t]
  const ang = Math.atan2(uy, ux)
  return (
    <group>
      {[z, -z].map((zz) => (
        <group key={zz}>
          <Tube from={[...at(-0.025), zz]} to={[...at(0.1), zz]} r={0.03} mat={mats.black} />
          {usd ? (
            <>
              <Tube from={[...at(0.08), zz]} to={[...at(0.38), zz]} r={0.0235} mat={mats.stanchion} />
              <Tube from={[...at(0.34), zz]} to={[...at(len + 0.015), zz]} r={0.031} mat={mats.forkOuter} />
            </>
          ) : (
            <>
              <Tube from={[...at(0.06), zz]} to={[...at(0.4), zz]} r={0.031} mat={mats.forkOuter} />
              <Tube from={[...at(0.38), zz]} to={[...at(len + 0.015), zz]} r={0.0225} mat={mats.stanchion} />
            </>
          )}
          <Tube from={[...at(len + 0.01), zz]} to={[...at(len + 0.035), zz]} r={0.019} mat={mats.alu} />
        </group>
      ))}
      {[len - 0.19, len - 0.005].map((t) => {
        const [cx, cy] = at(t)
        return (
          <RoundedBox
            key={t}
            args={[0.075, 0.032, 2 * z + 0.085]}
            radius={0.012}
            smoothness={3}
            position={[cx - 0.025, cy, 0]}
            rotation={[0, 0, ang - Math.PI / 2]}
            material={mats.alu}
            castShadow
          />
        )
      })}
    </group>
  )
}

function Swingarm({ axle, pivot, mats, mat }) {
  const [ax, ay] = axle
  const [px, py] = pivot
  const yAt = (t) => ay + (py - ay) * t
  const xAt = (t) => ax + (px - ax) * t
  const side = (zc) => [
    [ax - 0.045, yAt(0) + 0.028, yAt(0) - 0.028, 0.016, 0.016, zc],
    [xAt(0.05), yAt(0.05) + 0.032, yAt(0.05) - 0.03, 0.022, 0.022, zc],
    [xAt(0.45), yAt(0.45) + 0.05, yAt(0.45) - 0.045, 0.026, 0.026, zc],
    [xAt(0.85), yAt(0.85) + 0.07, yAt(0.85) - 0.06, 0.028, 0.028, zc * 0.95],
    [px + 0.03, py + 0.06, py - 0.06, 0.02, 0.02, zc * 0.92],
  ]
  return (
    <group>
      <Loft st={side(0.135)} mat={mat} n={3.2} />
      <Loft st={side(-0.135)} mat={mat} n={3.2} />
      <RoundedBox args={[0.07, 0.07, 0.26]} radius={0.02} position={[xAt(0.82), yAt(0.82), 0]} material={mat} castShadow />
      <mesh material={mats.alu} position={[px, py, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.34, 16]} />
      </mesh>
      {[1, -1].map((s) => (
        <RoundedBox key={s} args={[0.05, 0.03, 0.012]} radius={0.004} position={[ax - 0.01, ay, s * 0.158]} material={mats.alu} />
      ))}
    </group>
  )
}

function Shock({ a, b, mats, springMat }) {
  const A = new THREE.Vector3(...a)
  const B = new THREE.Vector3(...b)
  const len = A.distanceTo(B)
  const q = new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())
  const spring = useMemo(() => {
    const turns = 7
    const N = turns * 18
    const L = len * 0.62
    const pts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const th = t * turns * Math.PI * 2
      pts.push(new THREE.Vector3(Math.cos(th) * 0.034, t * L, Math.sin(th) * 0.034))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 3, 0.0065, 8, false)
  }, [len])
  return (
    <group position={A} quaternion={q}>
      <mesh material={mats.chrome} position={[0, len * 0.45, 0]}>
        <cylinderGeometry args={[0.012, 0.012, len * 0.9, 12]} />
      </mesh>
      <mesh material={mats.black} position={[0, len * 0.78, 0]}>
        <cylinderGeometry args={[0.024, 0.024, len * 0.4, 16]} />
      </mesh>
      <mesh geometry={spring} material={springMat} position={[0, len * 0.18, 0]} castShadow />
      {[0, len].map((y) => (
        <mesh key={y} material={mats.alu} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.05, 12]} />
        </mesh>
      ))}
    </group>
  )
}

/* chain + front sprocket on the left */
function Chain({ front, rear, rearR, mats }) {
  const fr = 0.042
  const z = -0.1
  return (
    <group>
      <Tube from={[front[0], front[1] + fr, z]} to={[rear[0], rear[1] + rearR, z]} r={0.0075} mat={mats.chain} seg={8} />
      <Tube from={[front[0], front[1] - fr, z]} to={[rear[0], rear[1] - rearR, z]} r={0.0075} mat={mats.chain} seg={8} />
      <mesh material={mats.chain} position={[front[0], front[1], z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[fr, fr, 0.014, 24]} />
      </mesh>
    </group>
  )
}

/* inline engine: cases, tilted block, covers, radiator */
function Engine({ cyl, mats, valveMat }) {
  const W = cyl >= 4 ? 0.3 : cyl === 3 ? 0.25 : 0.21
  const cw = W / 2 + 0.02
  return (
    <group>
      <Loft
        st={[
          [0.3, 0.44, 0.24, cw - 0.04, cw - 0.05],
          [0.24, 0.49, 0.17, cw, cw - 0.03],
          [0.05, 0.5, 0.15, cw, cw - 0.02],
          [-0.08, 0.5, 0.19, cw - 0.01, cw - 0.03],
          [-0.14, 0.46, 0.26, cw - 0.05, cw - 0.06],
        ]}
        mat={mats.engine}
        n={3.4}
      />
      <group position={[0.2, 0.47, 0]} rotation={[0, 0, -0.5]}>
        <RoundedBox args={[0.17, 0.2, W]} radius={0.02} smoothness={3} position={[0, 0.08, 0]} material={mats.engine} castShadow />
        {Array.from({ length: 6 }, (_, i) => (
          <RoundedBox key={i} args={[0.185, 0.008, W + 0.012]} radius={0.003} position={[0, 0.02 + i * 0.022, 0]} material={mats.engine} />
        ))}
        <RoundedBox args={[0.19, 0.075, W + 0.02]} radius={0.02} smoothness={3} position={[0, 0.215, 0]} material={mats.casting} castShadow />
        <RoundedBox args={[0.17, 0.05, W - 0.01]} radius={0.022} smoothness={3} position={[-0.005, 0.27, 0]} material={valveMat} castShadow />
      </group>
      {/* clutch cover (right), generator cover (left) */}
      <mesh material={mats.casting} position={[0.0, 0.31, cw + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.105, 0.11, 0.035, 40]} />
      </mesh>
      <mesh material={mats.alu} position={[0.0, 0.31, cw + 0.024]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.075, 0.006, 8, 40]} />
      </mesh>
      <mesh material={mats.casting} position={[0.17, 0.32, -cw - 0.005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.09, 0.03, 40]} />
      </mesh>
      {/* sump + oil filter */}
      <RoundedBox args={[0.3, 0.06, W - 0.02]} radius={0.02} position={[0.05, 0.155, 0]} material={mats.engine} castShadow />
      <mesh material={mats.black} position={[0.27, 0.21, 0.05]} rotation={[0, 0, -0.8]}>
        <cylinderGeometry args={[0.035, 0.035, 0.07, 20]} />
      </mesh>
      {/* radiator */}
      <group position={[0.45, 0.64, 0]} rotation={[0, 0, 0.28]}>
        <RoundedBox args={[0.035, 0.3, 0.34]} radius={0.01} material={mats.black} castShadow />
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} material={mats.radiator} position={[0.019, -0.13 + i * 0.0216, 0]}>
            <boxGeometry args={[0.004, 0.009, 0.31]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Headers({ cyl, mats, to }) {
  const W = cyl >= 4 ? 0.3 : cyl === 3 ? 0.25 : 0.21
  return (
    <>
      {Array.from({ length: cyl }, (_, i) => {
        const zi = (i - (cyl - 1) / 2) * (W / cyl)
        return (
          <Pipe
            key={i}
            r={0.019}
            mat={mats.header}
            pts={[
              [0.37, 0.6, zi],
              [0.405, 0.5, zi * 1.05],
              [0.39, 0.32, zi * 0.9],
              [0.32, 0.16, zi * 0.55],
              [0.16, 0.115, zi * 0.25 + 0.02],
              [0.0, 0.13, 0.06],
              ...to,
            ]}
          />
        )
      })}
    </>
  )
}

function Muffler({ st, mats, mat, tip }) {
  const last = st[st.length - 1]
  return (
    <>
      <Loft st={st} mat={mat} n={2.2} seg={32} />
      <mesh material={mats.tip} position={[last[0] - 0.004, (last[1] + last[2]) / 2, last[5]]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[tip, tip, 0.012, 24]} />
      </mesh>
    </>
  )
}

function Mirror({ base, head, mats, mat }) {
  return (
    <>
      <Tube from={base} to={head} r={0.006} mat={mats.black} />
      <RoundedBox args={[0.05, 0.05, 0.11]} radius={0.018} smoothness={3} position={head} rotation={[0, 0, 0.1]} material={mat} castShadow />
    </>
  )
}

function Footpegs({ x, y, mats }) {
  return [1, -1].map((s) => (
    <group key={s}>
      <RoundedBox args={[0.13, 0.09, 0.012]} radius={0.005} position={[x + 0.03, y + 0.04, s * 0.15]} rotation={[0, 0, -0.4]} material={mats.alu} />
      <Tube from={[x, y, s * 0.155]} to={[x, y, s * 0.23]} r={0.011} mat={mats.alu} />
      <Tube from={[x + 0.02, y, s * 0.2]} to={[x + 0.17, y + 0.02, s * 0.2]} r={0.006} mat={mats.alu} />
    </group>
  ))
}

/* ---------------- the three body styles ---------------- */
const FAIR_R9 = [
  [0.875, 0.71, 0.675, 0.015, 0.015],
  [0.855, 0.79, 0.645, 0.075, 0.065],
  [0.78, 0.9, 0.625, 0.125, 0.11],
  [0.68, 0.96, 0.62, 0.155, 0.15],
  [0.57, 0.97, 0.585, 0.17, 0.18],
  [0.47, 0.93, 0.5, 0.175, 0.19],
  [0.42, 0.89, 0.43, 0.175, 0.19],
  [0.37, 0.86, 0.26, 0.17, 0.19],
  [0.26, 0.84, 0.18, 0.168, 0.175],
  [0.14, 0.79, 0.17, 0.165, 0.155],
  [0.04, 0.68, 0.19, 0.155, 0.13],
  [-0.05, 0.52, 0.24, 0.11, 0.08],
  [-0.09, 0.4, 0.3, 0.03, 0.03],
]

function Supersport({ bike, mats, cyl }) {
  return (
    <>
      {/* frame spars (seen behind the fairing) */}
      {[1, -1].map((s) => (
        <Loft
          key={s}
          st={[
            [0.46, 0.86, 0.77, 0.025, 0.025, 0.06 * s],
            [0.3, 0.8, 0.68, 0.025, 0.025, 0.13 * s],
            [0.1, 0.74, 0.58, 0.025, 0.025, 0.145 * s],
            [-0.06, 0.68, 0.46, 0.025, 0.025, 0.14 * s],
            [-0.13, 0.64, 0.36, 0.022, 0.022, 0.135 * s],
          ]}
          mat={mats.frame}
          n={4}
        />
      ))}
      {[1, -1].map((s) => (
        <Tube key={s} from={[-0.08, 0.68, 0.11 * s]} to={[-0.72, 0.86, 0.07 * s]} r={0.012} mat={mats.frame} />
      ))}

      <Loft
        st={[
          [0.36, 0.88, 0.84, 0.05, 0.05],
          [0.32, 0.95, 0.8, 0.13, 0.15],
          [0.2, 0.985, 0.78, 0.165, 0.18],
          [0.06, 0.97, 0.78, 0.17, 0.17],
          [-0.04, 0.92, 0.79, 0.14, 0.13],
          [-0.1, 0.87, 0.8, 0.1, 0.1],
          [-0.12, 0.85, 0.81, 0.05, 0.05],
        ]}
        mat={mats.paint}
      />
      <Loft st={FAIR_R9} mat={mats.paint} n={2.4} />
      {/* lower fairing in the accent colour */}
      <Loft
        st={[
          [0.36, 0.42, 0.26, 0.196, 0.196],
          [0.26, 0.4, 0.175, 0.182, 0.181],
          [0.12, 0.38, 0.165, 0.162, 0.16],
          [0.02, 0.38, 0.195, 0.14, 0.134],
          [-0.06, 0.39, 0.245, 0.088, 0.083],
          [-0.085, 0.37, 0.29, 0.03, 0.03],
        ]}
        mat={mats.trim}
        n={2.4}
      />
      {/* side vents */}
      {[1, -1].map((s) => (
        <Loft
          key={s}
          st={[
            [0.5, 0.82, 0.78, 0.004, 0.004, 0.183 * s],
            [0.44, 0.83, 0.7, 0.008, 0.008, 0.186 * s],
            [0.36, 0.8, 0.66, 0.008, 0.008, 0.183 * s],
            [0.3, 0.76, 0.7, 0.004, 0.004, 0.18 * s],
          ]}
          mat={mats.black}
          n={4}
        />
      ))}
      {/* nose: intake + LED eyes */}
      <RoundedBox args={[0.04, 0.05, 0.075]} radius={0.012} position={[0.857, 0.69, 0]} material={mats.black} />
      {[1, -1].map((s) => (
        <group key={s} position={[0.825, 0.755, 0.072 * s]} rotation={[0, -0.75 * s, -0.25]}>
          <RoundedBox args={[0.012, 0.018, 0.07]} radius={0.005} material={mats.head} />
        </group>
      ))}
      <Screen base={[0.7, 0.95]} h={0.2} tilt={0.85} r={0.2} rTop={0.16} arc={1.25} mat={mats.glass} />
      <RoundedBox args={[0.012, 0.075, 0.12]} radius={0.004} position={[0.47, 0.98, 0]} rotation={[0, 0, 0.6]} material={mats.dash} />
      <Mirror base={[0.6, 0.95, 0.15]} head={[0.58, 1.0, 0.26]} mats={mats} mat={mats.paint} />
      <Mirror base={[0.6, 0.95, -0.15]} head={[0.58, 1.0, -0.26]} mats={mats} mat={mats.paint} />

      {/* clip-ons */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Tube from={[0.4, 0.9, 0.12 * s]} to={[0.33, 0.87, 0.3 * s]} r={0.011} mat={mats.alu} />
          <Tube from={[0.355, 0.878, 0.24 * s]} to={[0.32, 0.865, 0.34 * s]} r={0.017} mat={mats.rubber} />
          <Tube from={[0.37, 0.89, 0.2 * s]} to={[0.4, 0.88, 0.33 * s]} r={0.005} mat={mats.alu} />
        </group>
      ))}

      {/* seat + tail */}
      <Loft
        st={[
          [-0.06, 0.84, 0.77, 0.12, 0.14],
          [-0.22, 0.83, 0.76, 0.13, 0.13],
          [-0.38, 0.85, 0.78, 0.11, 0.11],
          [-0.46, 0.87, 0.8, 0.07, 0.07],
        ]}
        mat={mats.seat}
        n={3.2}
      />
      <Loft
        st={[
          [-0.1, 0.8, 0.66, 0.15, 0.1],
          [-0.3, 0.83, 0.7, 0.14, 0.1],
          [-0.5, 0.9, 0.76, 0.115, 0.07],
          [-0.7, 0.95, 0.83, 0.07, 0.04],
          [-0.86, 0.97, 0.9, 0.03, 0.02],
          [-0.885, 0.962, 0.93, 0.01, 0.01],
        ]}
        mat={mats.paint}
        n={2.5}
      />
      <Loft
        st={[
          [-0.25, 0.72, 0.6, 0.1, 0.07],
          [-0.6, 0.84, 0.74, 0.065, 0.05],
          [-0.82, 0.92, 0.86, 0.03, 0.03],
        ]}
        mat={mats.black}
      />
      <RoundedBox args={[0.01, 0.018, 0.08]} radius={0.004} position={[-0.878, 0.948, 0]} rotation={[0, 0, 0.3]} material={mats.tail} />
      <LicenseHanger from={[-0.68, 0.79]} to={[-1.0, 0.71]} mats={mats} />
      <Footpegs x={-0.2} y={0.42} mats={mats} />
      <Muffler
        st={[
          [-0.06, 0.28, 0.2, 0.04, 0.04, 0.14],
          [-0.14, 0.34, 0.22, 0.058, 0.058, 0.155],
          [-0.3, 0.42, 0.29, 0.06, 0.06, 0.165],
          [-0.37, 0.45, 0.33, 0.05, 0.05, 0.165],
          [-0.39, 0.44, 0.345, 0.035, 0.035, 0.165],
        ]}
        mats={mats}
        mat={mats.titanium}
        tip={0.03}
      />
      <Headers cyl={cyl} mats={mats} to={[[-0.07, 0.22, 0.13]]} />
    </>
  )
}

function LicenseHanger({ from, to, mats }) {
  return (
    <>
      <Tube from={[from[0], from[1], 0]} to={[to[0], to[1], 0]} r={0.014} mat={mats.black} />
      <RoundedBox args={[0.008, 0.11, 0.18]} radius={0.003} position={[to[0] - 0.01, to[1] - 0.05, 0]} rotation={[0, 0, -0.15]} material={mats.black} />
      {[1, -1].map((s) => (
        <group key={s}>
          <Tube from={[to[0] + 0.02, to[1], 0]} to={[to[0] + 0.02, to[1], 0.11 * s]} r={0.005} mat={mats.black} />
          <RoundedBox args={[0.03, 0.014, 0.014]} radius={0.005} position={[to[0] + 0.01, to[1], 0.115 * s]} material={mats.amber} />
        </group>
      ))}
    </>
  )
}

function Naked({ mats, cyl }) {
  // trellis frame
  const n = (x, y, z) => [x, y, z]
  const sides = [1, -1]
  const edges = (s) => {
    const H1 = n(0.42, 0.92, 0.05 * s)
    const H2 = n(0.45, 0.76, 0.06 * s)
    const A = n(0.18, 0.86, 0.15 * s)
    const B = n(0.22, 0.62, 0.155 * s)
    const C = n(-0.06, 0.74, 0.15 * s)
    const D = n(-0.11, 0.46, 0.155 * s)
    return [
      [H1, A], [H2, A], [H2, B], [A, B], [A, C], [B, C], [B, D], [C, D],
      [C, n(-0.62, 0.79, 0.07 * s)], [D, n(-0.44, 0.76, 0.075 * s)],
    ]
  }
  return (
    <>
      {sides.flatMap((s) => edges(s)).map(([a, b], i) => (
        <Tube key={i} from={a} to={b} r={0.014} mat={mats.frame} />
      ))}
      <mesh material={mats.frame} position={[0.44, 0.85, 0]} rotation={[0, 0, 0.42]}>
        <cylinderGeometry args={[0.04, 0.04, 0.18, 20]} />
      </mesh>
      {sides.map((s) => (
        <RoundedBox key={s} args={[0.1, 0.2, 0.035]} radius={0.012} position={[-0.11, 0.44, 0.155 * s]} material={mats.alu} />
      ))}

      <Loft
        st={[
          [0.38, 0.86, 0.8, 0.05, 0.05],
          [0.34, 0.97, 0.75, 0.15, 0.16],
          [0.22, 1.02, 0.73, 0.19, 0.18],
          [0.08, 1.0, 0.73, 0.19, 0.16],
          [-0.02, 0.95, 0.76, 0.15, 0.12],
          [-0.09, 0.88, 0.78, 0.1, 0.09],
          [-0.12, 0.84, 0.8, 0.05, 0.05],
        ]}
        mat={mats.paint}
      />
      {/* tank shrouds / radiator scoops */}
      {sides.map((s) => (
        <Loft
          key={s}
          st={[
            [0.47, 0.84, 0.8, 0.004, 0.004, 0.17 * s],
            [0.44, 0.88, 0.66, 0.016, 0.012, 0.18 * s],
            [0.34, 0.9, 0.6, 0.02, 0.014, 0.185 * s],
            [0.22, 0.88, 0.66, 0.016, 0.01, 0.175 * s],
            [0.15, 0.85, 0.76, 0.004, 0.004, 0.165 * s],
          ]}
          mat={mats.paint}
          n={3}
        />
      ))}
      {sides.map((s) => (
        <Loft
          key={`t${s}`}
          st={[
            [0.43, 0.7, 0.68, 0.003, 0.003, 0.192 * s],
            [0.4, 0.71, 0.65, 0.005, 0.005, 0.2 * s],
            [0.3, 0.69, 0.64, 0.005, 0.005, 0.203 * s],
            [0.25, 0.69, 0.67, 0.003, 0.003, 0.195 * s],
          ]}
          mat={mats.trim}
          n={4}
        />
      ))}

      {/* round LED headlight + flyscreen + dash */}
      <group position={[0.56, 0.82, 0]} rotation={[0, 0, -Math.PI / 2 + 0.42]}>
        <mesh material={mats.black} castShadow>
          <cylinderGeometry args={[0.088, 0.075, 0.09, 40]} />
        </mesh>
        <mesh material={mats.lens} position={[0, 0.047, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.006, 40]} />
        </mesh>
        <mesh material={mats.head} position={[0, 0.046, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.062, 0.007, 10, 40]} />
        </mesh>
        <mesh material={mats.head} position={[0, 0.044, 0.0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.006, 24]} />
        </mesh>
      </group>
      {sides.map((s) => (
        <Tube key={s} from={[0.52, 0.84, 0.07 * s]} to={[0.47, 0.82, 0.105 * s]} r={0.008} mat={mats.black} />
      ))}
      <Loft
        st={[
          [0.62, 0.92, 0.9, 0.05, 0.06],
          [0.57, 0.97, 0.9, 0.07, 0.08],
          [0.5, 1.0, 0.92, 0.065, 0.075],
          [0.48, 1.0, 0.95, 0.04, 0.05],
        ]}
        mat={mats.paint}
        n={3}
      />
      <RoundedBox args={[0.012, 0.075, 0.12]} radius={0.004} position={[0.47, 1.02, 0]} rotation={[0, 0, 0.5]} material={mats.dash} />

      {/* wide bar on risers */}
      {sides.map((s) => (
        <group key={s}>
          <Tube from={[0.4, 0.95, 0.04 * s]} to={[0.39, 1.0, 0.04 * s]} r={0.014} mat={mats.alu} />
          <Pipe pts={[[0.39, 1.0, 0], [0.38, 1.01, 0.2 * s], [0.33, 1.02, 0.36 * s]]} r={0.012} mat={mats.black} />
          <Tube from={[0.345, 1.017, 0.32 * s]} to={[0.32, 1.023, 0.41 * s]} r={0.017} mat={mats.rubber} />
          <Tube from={[0.37, 1.01, 0.25 * s]} to={[0.41, 1.0, 0.39 * s]} r={0.005} mat={mats.alu} />
          <Mirror base={[0.37, 1.01, 0.26 * s]} head={[0.36, 1.13, 0.3 * s]} mats={mats} mat={mats.black} />
        </group>
      ))}

      {/* stepped seat + short tail */}
      <Loft
        st={[
          [-0.04, 0.85, 0.77, 0.13, 0.13],
          [-0.2, 0.84, 0.76, 0.14, 0.13],
          [-0.38, 0.86, 0.78, 0.11, 0.1],
          [-0.47, 0.9, 0.82, 0.09, 0.09],
          [-0.64, 0.93, 0.86, 0.06, 0.06],
          [-0.69, 0.92, 0.88, 0.02, 0.02],
        ]}
        mat={mats.seat}
        n={3}
      />
      <Loft
        st={[
          [-0.28, 0.82, 0.7, 0.115, 0.06],
          [-0.55, 0.88, 0.79, 0.085, 0.05],
          [-0.76, 0.93, 0.88, 0.035, 0.02],
          [-0.79, 0.92, 0.9, 0.008, 0.008],
        ]}
        mat={mats.paint}
      />
      <RoundedBox args={[0.01, 0.016, 0.06]} radius={0.004} position={[-0.775, 0.912, 0]} rotation={[0, 0, 0.3]} material={mats.tail} />
      <LicenseHanger from={[-0.62, 0.8]} to={[-1.0, 0.7]} mats={mats} />
      <Footpegs x={-0.18} y={0.4} mats={mats} />
      {/* small belly pan + stubby side silencer */}
      <Loft
        st={[
          [0.3, 0.2, 0.1, 0.11, 0.06],
          [0.12, 0.17, 0.09, 0.13, 0.08],
          [-0.06, 0.2, 0.12, 0.1, 0.06],
        ]}
        mat={mats.black}
      />
      <Muffler
        st={[
          [-0.02, 0.24, 0.13, 0.05, 0.05, 0.12],
          [-0.1, 0.28, 0.15, 0.07, 0.07, 0.15],
          [-0.26, 0.33, 0.2, 0.07, 0.07, 0.16],
          [-0.32, 0.34, 0.24, 0.05, 0.05, 0.16],
        ]}
        mats={mats}
        mat={mats.black}
        tip={0.03}
      />
      <Headers cyl={cyl} mats={mats} to={[[-0.03, 0.17, 0.11]]} />
    </>
  )
}

function Adventure({ mats, cyl }) {
  const sides = [1, -1]
  return (
    <>
      {/* tubular steel frame */}
      {sides.map((s) => (
        <group key={s}>
          <Pipe pts={[[0.43, 0.9, 0.05 * s], [0.25, 0.86, 0.14 * s], [0.0, 0.78, 0.15 * s], [-0.12, 0.62, 0.15 * s], [-0.12, 0.38, 0.15 * s]]} r={0.016} mat={mats.frame} />
          <Pipe pts={[[0.45, 0.78, 0.05 * s], [0.42, 0.5, 0.1 * s], [0.34, 0.22, 0.12 * s], [0.1, 0.12, 0.12 * s], [-0.1, 0.36, 0.14 * s]]} r={0.015} mat={mats.frame} />
          <Tube from={[-0.04, 0.76, 0.12 * s]} to={[-0.72, 0.84, 0.08 * s]} r={0.012} mat={mats.frame} />
          <Tube from={[-0.12, 0.42, 0.14 * s]} to={[-0.5, 0.78, 0.08 * s]} r={0.011} mat={mats.frame} />
          {/* crash bars */}
          <Pipe pts={[[0.4, 0.84, 0.12 * s], [0.48, 0.62, 0.24 * s], [0.38, 0.32, 0.24 * s], [0.14, 0.3, 0.17 * s]]} r={0.012} mat={mats.black} />
        </group>
      ))}
      <mesh material={mats.frame} position={[0.44, 0.85, 0]} rotation={[0, 0, 0.48]}>
        <cylinderGeometry args={[0.04, 0.04, 0.18, 20]} />
      </mesh>

      <Loft
        st={[
          [0.4, 0.9, 0.84, 0.06, 0.06],
          [0.36, 1.0, 0.74, 0.17, 0.2],
          [0.22, 1.04, 0.7, 0.2, 0.22],
          [0.08, 1.02, 0.7, 0.19, 0.2],
          [-0.02, 0.96, 0.74, 0.15, 0.14],
          [-0.09, 0.89, 0.78, 0.1, 0.09],
          [-0.12, 0.85, 0.8, 0.05, 0.05],
        ]}
        mat={mats.paint}
      />
      {sides.map((s) => (
        <Loft
          key={s}
          st={[
            [0.48, 0.96, 0.9, 0.004, 0.004, 0.19 * s],
            [0.44, 0.98, 0.66, 0.018, 0.014, 0.2 * s],
            [0.3, 0.96, 0.62, 0.022, 0.016, 0.205 * s],
            [0.16, 0.9, 0.68, 0.018, 0.012, 0.2 * s],
            [0.1, 0.85, 0.78, 0.004, 0.004, 0.19 * s],
          ]}
          mat={mats.trim}
          n={3}
        />
      ))}

      {/* cowl, beak, stacked lights, tall screen */}
      <Loft
        st={[
          [0.67, 0.96, 0.8, 0.04, 0.05],
          [0.62, 1.04, 0.75, 0.12, 0.1],
          [0.5, 1.06, 0.72, 0.15, 0.13],
          [0.42, 1.0, 0.76, 0.13, 0.11],
          [0.38, 0.94, 0.82, 0.05, 0.05],
        ]}
        mat={mats.paint}
        n={2.8}
      />
      <Loft
        st={[
          [0.46, 0.79, 0.7, 0.08, 0.07],
          [0.6, 0.8, 0.73, 0.085, 0.075],
          [0.74, 0.785, 0.74, 0.065, 0.055],
          [0.82, 0.765, 0.745, 0.035, 0.03],
          [0.84, 0.758, 0.752, 0.01, 0.01],
        ]}
        mat={mats.paint}
        n={3}
      />
      {[0.93, 0.86].map((y) => (
        <RoundedBox key={y} args={[0.012, 0.035, 0.13]} radius={0.008} position={[0.675, y, 0]} rotation={[0, 0, 0.2]} material={mats.head} />
      ))}
      <Screen base={[0.64, 1.03]} h={0.32} tilt={0.42} r={0.22} rTop={0.19} arc={1.15} mat={mats.glass} />
      <RoundedBox args={[0.012, 0.1, 0.16]} radius={0.004} position={[0.5, 1.09, 0]} rotation={[0, 0, 0.45]} material={mats.dash} />

      {/* bar, hand guards, mirrors */}
      {sides.map((s) => (
        <group key={s}>
          <Tube from={[0.4, 0.95, 0.04 * s]} to={[0.39, 1.02, 0.04 * s]} r={0.014} mat={mats.alu} />
          <Pipe pts={[[0.39, 1.02, 0], [0.37, 1.04, 0.22 * s], [0.31, 1.06, 0.38 * s]]} r={0.013} mat={mats.black} />
          <Tube from={[0.33, 1.055, 0.33 * s]} to={[0.3, 1.062, 0.43 * s]} r={0.018} mat={mats.rubber} />
          <Loft
            st={[
              [0.3, 1.1, 1.02, 0.01, 0.01, 0.4 * s],
              [0.36, 1.1, 1.0, 0.035, 0.03, 0.38 * s],
              [0.42, 1.08, 1.02, 0.03, 0.025, 0.34 * s],
              [0.44, 1.07, 1.04, 0.01, 0.01, 0.31 * s],
            ]}
            mat={mats.black}
            n={3}
          />
          <Mirror base={[0.36, 1.05, 0.26 * s]} head={[0.33, 1.2, 0.3 * s]} mats={mats} mat={mats.black} />
        </group>
      ))}

      {/* flat seat, tail, rack */}
      <Loft
        st={[
          [-0.02, 0.88, 0.79, 0.14, 0.14],
          [-0.3, 0.89, 0.79, 0.15, 0.13],
          [-0.55, 0.92, 0.83, 0.12, 0.11],
          [-0.66, 0.92, 0.86, 0.06, 0.05],
        ]}
        mat={mats.seat}
        n={3}
      />
      <Loft
        st={[
          [-0.3, 0.84, 0.72, 0.12, 0.08],
          [-0.6, 0.89, 0.8, 0.09, 0.06],
          [-0.8, 0.9, 0.85, 0.04, 0.03],
          [-0.82, 0.895, 0.87, 0.01, 0.01],
        ]}
        mat={mats.trim}
      />
      <RoundedBox args={[0.24, 0.014, 0.2]} radius={0.005} position={[-0.68, 0.935, 0]} material={mats.alu} castShadow />
      {sides.map((s) => (
        <Pipe key={s} pts={[[-0.4, 0.86, 0.15 * s], [-0.55, 0.93, 0.15 * s], [-0.8, 0.94, 0.11 * s], [-0.82, 0.94, 0]]} r={0.01} mat={mats.black} />
      ))}
      <RoundedBox args={[0.01, 0.016, 0.06]} radius={0.004} position={[-0.81, 0.885, 0]} material={mats.tail} />
      <LicenseHanger from={[-0.7, 0.82]} to={[-1.02, 0.74]} mats={mats} />
      <Footpegs x={-0.15} y={0.36} mats={mats} />

      {/* bash plate + high silencer */}
      <Loft
        st={[
          [0.36, 0.28, 0.22, 0.1, 0.1],
          [0.26, 0.15, 0.1, 0.14, 0.13],
          [-0.05, 0.14, 0.1, 0.14, 0.13],
          [-0.1, 0.18, 0.14, 0.08, 0.08],
        ]}
        mat={mats.alu}
        n={4}
      />
      <Muffler
        st={[
          [-0.1, 0.34, 0.26, 0.05, 0.05, 0.15],
          [-0.22, 0.45, 0.31, 0.068, 0.068, 0.17],
          [-0.42, 0.58, 0.42, 0.068, 0.068, 0.18],
          [-0.5, 0.6, 0.48, 0.05, 0.05, 0.18],
        ]}
        mats={mats}
        mat={mats.titanium}
        tip={0.03}
      />
      <Headers cyl={cyl} mats={mats} to={[[-0.06, 0.2, 0.12], [-0.1, 0.29, 0.15]]} />
    </>
  )
}

/* ---------------- materials + assembly ---------------- */
function useMats(bike) {
  return useMemo(() => {
    const light = new THREE.Color(bike.paint).getHSL({}).l > 0.6
    const adv = bike.style === 'adv'
    const naked = bike.style === 'naked'
    const gold = new THREE.MeshPhysicalMaterial({ color: '#c8a24a', metalness: 1, roughness: 0.22, clearcoat: 0.6 })
    const m = {
      paint: new THREE.MeshPhysicalMaterial({
        color: bike.paint,
        metalness: light ? 0.08 : 0.55,
        roughness: light ? 0.32 : 0.38,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      }),
      trim: new THREE.MeshPhysicalMaterial({ color: bike.trim, metalness: 0.25, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 }),
      black: new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.55, metalness: 0.15 }),
      seat: new THREE.MeshPhysicalMaterial({ color: '#1a1b1c', roughness: 0.85, sheen: 0.6, sheenRoughness: 0.8, sheenColor: '#3a3c3e' }),
      rubber: new THREE.MeshStandardMaterial({ color: '#121212', roughness: 0.95 }),
      tyre: new THREE.MeshPhysicalMaterial({ color: '#161616', roughness: 0.78, metalness: 0, sheen: 0.3, sheenRoughness: 0.9, sheenColor: '#2c2c2c' }),
      rim: new THREE.MeshPhysicalMaterial(
        adv ? { color: '#b8bcc0', metalness: 1, roughness: 0.28 } : { color: '#18191b', metalness: 0.6, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 }
      ),
      disc: new THREE.MeshStandardMaterial({ color: '#b7bbbf', metalness: 1, roughness: 0.32 }),
      carrier: adv ? new THREE.MeshStandardMaterial({ color: '#2a2c2e', metalness: 0.7, roughness: 0.4 }) : gold,
      alu: new THREE.MeshStandardMaterial({ color: '#b4b8bd', metalness: 1, roughness: 0.3 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#e6e8ea', metalness: 1, roughness: 0.08 }),
      titanium: new THREE.MeshPhysicalMaterial({ color: '#80858b', metalness: 1, roughness: 0.28, iridescence: 0.08, iridescenceIOR: 1.5 }),
      header: new THREE.MeshPhysicalMaterial({ color: '#7c736a', metalness: 1, roughness: 0.34, iridescence: 0.12, iridescenceIOR: 1.5 }),
      engine: new THREE.MeshStandardMaterial({ color: '#26282b', metalness: 0.55, roughness: 0.48 }),
      casting: new THREE.MeshStandardMaterial({ color: '#3a3d41', metalness: 0.75, roughness: 0.35 }),
      radiator: new THREE.MeshStandardMaterial({ color: '#4a4d50', metalness: 0.8, roughness: 0.5 }),
      chain: new THREE.MeshStandardMaterial({ color: '#3b3d40', metalness: 0.9, roughness: 0.45 }),
      frame: naked
        ? new THREE.MeshPhysicalMaterial({ color: bike.trim, metalness: 0.3, roughness: 0.4, clearcoat: 0.8 })
        : adv
          ? new THREE.MeshStandardMaterial({ color: '#1b1c1d', metalness: 0.4, roughness: 0.5 })
          : new THREE.MeshStandardMaterial({ color: '#2c2f33', metalness: 0.85, roughness: 0.36 }),
      forkOuter: new THREE.MeshStandardMaterial({ color: adv ? '#1d1e20' : '#2a2b2d', metalness: 0.7, roughness: 0.32 }),
      stanchion: adv ? new THREE.MeshStandardMaterial({ color: '#e6e8ea', metalness: 1, roughness: 0.07 }) : gold,
      spring: new THREE.MeshPhysicalMaterial({ color: naked ? bike.trim : adv ? '#e1e3e5' : '#d6b23c', metalness: 0.5, roughness: 0.3, clearcoat: 1 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#24302f', transparent: true, opacity: 0.38, roughness: 0.02, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
      lens: new THREE.MeshPhysicalMaterial({ color: '#1c2226', roughness: 0.05, metalness: 0.4, clearcoat: 1 }),
      dash: new THREE.MeshStandardMaterial({ color: '#0b0d0f', emissive: '#4fa8c4', emissiveIntensity: 0.25, roughness: 0.2 }),
      head: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf4ff', emissiveIntensity: 2.2 }),
      tail: new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 2 }),
      amber: new THREE.MeshStandardMaterial({ color: '#ff9a1a', emissive: '#ff8a00', emissiveIntensity: 0.25, roughness: 0.3 }),
      tip: new THREE.MeshStandardMaterial({ color: '#1f1f1f', emissive: '#ff6a1a', emissiveIntensity: 0, metalness: 0.8, roughness: 0.3 }),
    }
    m.caliper = adv ? m.black : naked ? m.trim : gold
    m.valve = naked ? m.trim : adv ? m.black : new THREE.MeshPhysicalMaterial({ color: '#1d1e20', metalness: 0.3, roughness: 0.3, clearcoat: 1 })
    return m
  }, [bike])
}

export default function Bike({ bike, heat }) {
  const mats = useMats(bike)
  heat.current = mats.tip
  const adv = bike.style === 'adv'
  const faired = bike.style === 'faired'

  // wheel + chassis geometry (metres)
  const front = adv ? { pos: [0.8, 0.35], rimR: 0.267, H: 0.083, width: 0.095 } : { pos: [0.7, 0.3], rimR: 0.216, H: 0.084, width: 0.125 }
  const rear = adv ? { pos: [-0.76, 0.335], rimR: 0.229, H: 0.106, width: 0.155 } : { pos: [-0.7, 0.32], rimR: 0.216, H: 0.104, width: faired ? 0.195 : 0.185 }
  const L = adv ? 0.06 : 0 // ride height lift for the body
  const forkTop = [0.41, 0.95 + L]
  const pivot = [-0.11, 0.42 + L]
  const S = 1.78

  return (
    <group scale={S} position={[adv ? -0.04 * S : 0, 0, 0]}>
      <Wheel
        {...front}
        mats={mats}
        wire={adv}
        knobby={adv}
        discs={[0.085, -0.085]}
        discR={adv ? 0.155 : 0.16}
        caliperAt={2.55}
        caliperMat={mats.caliper}
      />
      <Wheel {...rear} mats={mats} wire={adv} knobby={adv} discs={[0.1]} discR={0.11} caliperAt={-0.6} caliperMat={mats.caliper} sprocket={0.1} />

      {/* front fender */}
      <mesh material={adv ? mats.black : mats.paint} position={[front.pos[0], front.pos[1], 0]} rotation={[0, 0, 0.55]} scale={[1, 1, 4]}>
        <torusGeometry args={[front.rimR + front.H + 0.025, 0.014, 10, 32, 1.55]} />
      </mesh>
      {/* rear hugger */}
      <mesh material={mats.black} position={[rear.pos[0], rear.pos[1], 0]} rotation={[0, 0, 0.75]} scale={[1, 1, 5]}>
        <torusGeometry args={[rear.rimR + rear.H + 0.025, 0.014, 10, 32, 1.3]} />
      </mesh>

      <Fork axle={front.pos} top={forkTop} usd={!adv} mats={mats} />
      <Swingarm axle={rear.pos} pivot={pivot} mats={mats} mat={adv ? mats.black : mats.alu} />
      <Shock a={[pivot[0] - 0.14, pivot[1] + 0.02, 0]} b={[pivot[0] - 0.02, pivot[1] + 0.3, 0]} mats={mats} springMat={mats.spring} />
      <Chain front={[pivot[0] + 0.08, pivot[1] - 0.04]} rear={rear.pos} rearR={0.1} mats={mats} />

      <group position={[0, L, 0]}>
        <Engine cyl={bike.cyl} mats={mats} valveMat={mats.valve} />
        {bike.style === 'faired' && <Supersport bike={bike} mats={mats} cyl={bike.cyl} />}
        {bike.style === 'naked' && <Naked mats={mats} cyl={bike.cyl} />}
        {adv && <Adventure mats={mats} cyl={bike.cyl} />}
      </group>
    </group>
  )
}
