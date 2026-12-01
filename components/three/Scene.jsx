'use client'

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { rig, prefersReducedMotion } from '@/lib/store'

/* ---------------- helpers ---------------- */
function profile(points, depth, bevel = 0.04) {
  const s = new THREE.Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12 })
  g.translate(0, 0, -depth / 2)
  g.computeVertexNormals()
  return g
}

function Tube({ from, to, r = 0.03, mat }) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const d = b.clone().sub(a)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
    return { pos: a.add(b).multiplyScalar(0.5), quat: q, len: d.length() }
  }, [from, to])
  return (
    <mesh position={pos} quaternion={quat} material={mat} castShadow>
      <cylinderGeometry args={[r, r, len, 12]} />
    </mesh>
  )
}

function Wheel({ x, r, mats, spokes = 5, wide = 0.16 }) {
  return (
    <group position={[x, r, 0]}>
      <mesh material={mats.tyre} castShadow>
        <torusGeometry args={[r - 0.1, 0.1, 14, 40]} />
      </mesh>
      <mesh material={mats.tyre} scale={[1, 1, wide / 0.2]}>
        <torusGeometry args={[r - 0.1, 0.1, 14, 40]} />
      </mesh>
      <mesh material={mats.rim} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.2, 14]} />
      </mesh>
      {Array.from({ length: spokes }, (_, i) => (
        <mesh key={i} material={mats.rim} rotation={[0, 0, (i / spokes) * Math.PI * 2]} position={[0, 0, 0]}>
          <boxGeometry args={[0.035, (r - 0.18) * 2, 0.03]} />
        </mesh>
      ))}
      <mesh material={mats.disc} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.11]}>
        <cylinderGeometry args={[r * 0.52, r * 0.52, 0.012, 32]} />
      </mesh>
    </group>
  )
}

/* ---------------- the bike, built from parameters ---------------- */
function Bike({ bike, heat }) {
  const adv = bike.style === 'adv'
  const faired = bike.style === 'faired'
  const naked = bike.style === 'naked'
  const rf = adv ? 0.74 : 0.6 // front wheel radius
  const rr = adv ? 0.66 : 0.62
  const lift = adv ? 0.14 : 0

  const mats = useMemo(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({ color: bike.paint, metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
      trim: new THREE.MeshPhysicalMaterial({ color: bike.trim, metalness: 0.3, roughness: 0.35, clearcoat: 1 }),
      black: new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.6, metalness: 0.3 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#111213', roughness: 0.9 }),
      rim: new THREE.MeshStandardMaterial({ color: adv ? '#b9bdc2' : '#202224', metalness: 0.8, roughness: 0.3 }),
      disc: new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 1, roughness: 0.25 }),
      alu: new THREE.MeshStandardMaterial({ color: '#a8adb3', metalness: 0.9, roughness: 0.3 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c9a646', metalness: 1, roughness: 0.25 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#2a3236', transparent: true, opacity: 0.55, roughness: 0.05 }),
      head: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e8f4ff', emissiveIntensity: 3 }),
      tail: new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 2.5 }),
      tip: new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#ff6a1a', emissiveIntensity: 0, metalness: 0.8, roughness: 0.3 }),
    }),
    [bike, adv]
  )
  heat.current = mats.tip

  const tank = useMemo(
    () =>
      profile(
        faired
          ? [[-0.15, 1.12], [0.62, 1.12], [0.78, 1.3], [0.55, 1.42], [0.05, 1.38], [-0.2, 1.22]]
          : adv
            ? [[-0.2, 1.18], [0.7, 1.15], [0.85, 1.38], [0.55, 1.55], [0.0, 1.48], [-0.25, 1.28]]
            : [[-0.15, 1.1], [0.65, 1.1], [0.78, 1.32], [0.5, 1.46], [0.0, 1.4], [-0.2, 1.22]],
        0.46,
        0.06
      ),
    [faired, adv]
  )
  const tailG = useMemo(
    () =>
      profile(
        faired
          ? [[-0.2, 1.05], [-1.3, 1.28], [-1.42, 1.38], [-1.3, 1.42], [-0.65, 1.3], [-0.2, 1.2]]
          : adv
            ? [[-0.25, 1.12], [-1.2, 1.2], [-1.3, 1.3], [-0.65, 1.32], [-0.25, 1.26]]
            : [[-0.2, 1.05], [-1.2, 1.22], [-1.32, 1.3], [-0.6, 1.26], [-0.2, 1.18]],
        faired ? 0.26 : 0.3,
        0.04
      ),
    [faired, adv]
  )
  const fairing = useMemo(
    () => profile([[0.62, 0.6], [1.35, 0.8], [1.6, 1.06], [1.5, 1.3], [1.1, 1.46], [0.82, 1.3], [0.6, 0.95]], 0.5, 0.1),
    []
  )
  const screen = useMemo(() => profile([[1.05, 1.48], [1.42, 1.38], [1.25, 1.72], [1.02, 1.74]], 0.4, 0.02), [])
  const beak = useMemo(() => profile([[1.0, 1.02], [1.75, 0.95], [1.62, 1.12], [1.05, 1.22]], 0.3, 0.03), [])
  const advScreen = useMemo(() => profile([[1.0, 1.5], [1.3, 1.45], [1.12, 2.05], [0.92, 2.02]], 0.46, 0.02), [])

  const steer = [1.0, 1.42 + lift]
  const front = [1.42, rf]

  return (
    <group>
      <Wheel x={front[0]} r={rf} mats={mats} spokes={adv ? 16 : 5} wide={adv ? 0.15 : 0.18} />
      <Wheel x={-1.38} r={rr} mats={mats} spokes={adv ? 16 : 5} wide={0.26} />

      {/* fork, swingarm, frame */}
      {[0.12, -0.12].map((z) => (
        <Tube key={z} from={[front[0], front[1], z]} to={[steer[0], steer[1], z]} r={0.045} mat={adv ? mats.gold : mats.gold} />
      ))}
      <Tube from={[-1.38, rr, 0.16]} to={[-0.25, 0.72 + lift, 0.16]} r={0.05} mat={mats.alu} />
      <Tube from={[-1.38, rr, -0.16]} to={[-0.25, 0.72 + lift, -0.16]} r={0.05} mat={mats.alu} />
      <Tube from={[steer[0], steer[1] - 0.05, 0.2]} to={[-0.25, 0.95 + lift, 0.2]} r={0.055} mat={naked ? mats.trim : mats.alu} />
      <Tube from={[steer[0], steer[1] - 0.05, -0.2]} to={[-0.25, 0.95 + lift, -0.2]} r={0.055} mat={naked ? mats.trim : mats.alu} />
      <Tube from={[-0.3, 1.1 + lift, 0]} to={[-0.7, 0.6 + lift, 0]} r={0.04} mat={mats.trim} />

      {/* engine */}
      <group position={[0.15, 0.62 + lift, 0]}>
        <mesh material={mats.black} castShadow>
          <boxGeometry args={[0.75, 0.42, 0.44]} />
        </mesh>
        <mesh material={mats.alu} position={[0.18, 0.32, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.34, 0.36, bike.cyl === 2 ? 0.34 : bike.cyl === 3 ? 0.42 : 0.48]} />
        </mesh>
        <mesh material={mats.alu} position={[-0.05, -0.02, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.05, 24]} />
        </mesh>
        {adv && (
          <mesh material={mats.alu} position={[0.05, -0.28, 0]}>
            <boxGeometry args={[0.8, 0.04, 0.4]} />
          </mesh>
        )}
      </group>

      {/* tank, seat, tail */}
      <mesh geometry={tank} material={mats.paint} position={[0, lift, 0]} castShadow />
      <mesh geometry={tailG} material={faired ? mats.paint : mats.black} position={[0, lift, 0]} castShadow />
      <mesh material={mats.black} position={[-0.6, 1.3 + lift + (faired ? 0 : 0.0), 0]} rotation={[0, 0, faired ? -0.12 : -0.05]}>
        <boxGeometry args={[0.7, 0.07, 0.3]} />
      </mesh>
      <mesh material={mats.tail} position={[faired ? -1.42 : -1.33, (faired ? 1.36 : 1.27) + lift, 0]}>
        <boxGeometry args={[0.04, 0.05, 0.16]} />
      </mesh>

      {/* front end */}
      {faired && (
        <>
          <mesh geometry={fairing} material={mats.paint} castShadow />
          <mesh geometry={fairing} material={mats.trim} scale={[1.002, 0.34, 1.02]} position={[0, 0.36, 0]} />
          <mesh geometry={screen} material={mats.glass} />
          <mesh material={mats.head} position={[1.6, 1.08, 0.13]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[0.05, 0.05, 0.16]} />
          </mesh>
          <mesh material={mats.head} position={[1.6, 1.08, -0.13]} rotation={[0, -0.4, 0]}>
            <boxGeometry args={[0.05, 0.05, 0.16]} />
          </mesh>
        </>
      )}
      {naked && (
        <>
          <mesh material={mats.black} position={[1.14, 1.32, 0]} rotation={[0, 0, Math.PI / 2 - 0.4]}>
            <cylinderGeometry args={[0.16, 0.13, 0.16, 28]} />
          </mesh>
          <mesh material={mats.head} position={[1.21, 1.29, 0]} rotation={[0, 0, Math.PI / 2 - 0.4]}>
            <cylinderGeometry args={[0.135, 0.135, 0.02, 28]} />
          </mesh>
          <mesh material={mats.black} position={[0.72, 0.85, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.06, 0.42, 0.52]} />
          </mesh>
        </>
      )}
      {adv && (
        <>
          <mesh geometry={beak} material={mats.paint} position={[0, lift, 0]} castShadow />
          <mesh geometry={advScreen} material={mats.glass} position={[0, lift, 0]} />
          <mesh material={mats.black} position={[1.08, 1.5 + lift, 0]}>
            <boxGeometry args={[0.16, 0.22, 0.36]} />
          </mesh>
          <mesh material={mats.head} position={[1.16, 1.46 + lift, 0]}>
            <boxGeometry args={[0.02, 0.1, 0.28]} />
          </mesh>
        </>
      )}
      {/* handlebar */}
      <Tube from={[steer[0] - 0.05, steer[1] + (faired ? 0.0 : 0.12), 0.42]} to={[steer[0] - 0.05, steer[1] + (faired ? 0.0 : 0.12), -0.42]} r={0.022} mat={mats.black} />

      {/* exhaust: the tip glows with revs */}
      {faired && (
        <>
          <Tube from={[0.35, 0.42, 0.18]} to={[-0.6, 0.5, 0.26]} r={0.05} mat={mats.alu} />
          <mesh material={mats.black} position={[-0.75, 0.55, 0.28]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
            <cylinderGeometry args={[0.09, 0.1, 0.38, 20]} />
          </mesh>
          <mesh material={mats.tip} position={[-0.95, 0.58, 0.28]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
            <cylinderGeometry args={[0.07, 0.07, 0.02, 20]} />
          </mesh>
        </>
      )}
      {naked && (
        <>
          <Tube from={[0.35, 0.42, 0.18]} to={[-0.4, 0.42, 0.24]} r={0.05} mat={mats.alu} />
          <mesh material={mats.black} position={[-0.55, 0.45, 0.26]} rotation={[0, 0, Math.PI / 2 - 0.25]}>
            <cylinderGeometry args={[0.1, 0.12, 0.3, 20]} />
          </mesh>
          <mesh material={mats.tip} position={[-0.71, 0.49, 0.26]} rotation={[0, 0, Math.PI / 2 - 0.25]}>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 20]} />
          </mesh>
        </>
      )}
      {adv && (
        <>
          <Tube from={[0.35, 0.5, 0.18]} to={[-0.6, 0.9, 0.26]} r={0.05} mat={mats.alu} />
          <mesh material={mats.alu} position={[-0.85, 1.0, 0.27]} rotation={[0, 0, Math.PI / 2 - 0.45]}>
            <cylinderGeometry args={[0.1, 0.1, 0.5, 20]} />
          </mesh>
          <mesh material={mats.tip} position={[-1.08, 1.12, 0.27]} rotation={[0, 0, Math.PI / 2 - 0.45]}>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 20]} />
          </mesh>
        </>
      )}
    </group>
  )
}

/* ---------------- speed lines: streaks past the bike, faster and brighter with revs ---------------- */
function Streaks({ theme }) {
  const N = 70
  const ref = useRef()
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: theme === 'dark' ? '#bfe9ff' : '#0a2a2f', transparent: true, opacity: 0, blending: theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }),
    [theme]
  )
  const seeds = useMemo(
    () =>
      Array.from({ length: N }, () => ({
        x: (Math.random() - 0.5) * 16,
        y: Math.random() * 3.2 + 0.1,
        z: (Math.random() - 0.5) * 6 - 1.5,
        len: 0.6 + Math.random() * 1.8,
        sp: 0.7 + Math.random() * 0.6,
      })),
    []
  )
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const load = rig.load
    const strength = prefersReducedMotion ? 0 : Math.max(0, (load - 0.35) / 0.65)
    mat.opacity = strength * (theme === 'dark' ? 0.55 : 0.3)
    if (!ref.current) return
    seeds.forEach((d, i) => {
      d.x -= dt * (6 + strength * 40) * d.sp
      if (d.x < -8) d.x += 16
      p.set(d.x, d.y, d.z)
      s.set(d.len * (0.4 + strength * 1.6), 0.012, 1)
      m.compose(p, q, s)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[null, mat, N]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </instancedMesh>
  )
}

/* ---------------- plinth turns slowly; camera low, shakes with revs ---------------- */
function Stage({ bike, theme }) {
  const turn = useRef()
  const heat = useRef()
  const { camera, size } = useThree()
  const base = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    if (turn.current && !prefersReducedMotion) turn.current.rotation.y += dt * 0.08 * (1 - rig.load * 0.8)
    if (heat.current) heat.current.emissiveIntensity = THREE.MathUtils.damp(heat.current.emissiveIntensity, rig.load * rig.load * 6, 4, dt)
    // low, dramatic camera; further back on narrow screens
    const aspect = size.width / size.height
    const k = aspect > 1.2 ? 1.12 : THREE.MathUtils.clamp(1.05 / aspect, 0.95, 1.5)
    base.set(6.4 * k, 0.75, 7.2 * k)
    // wide screens: aim left of the bike so it sits to the right of the copy
    right.set(6.3, 0, -5.6).normalize()
    look.set(0, 0.95, 0).addScaledVector(right, aspect > 1.2 ? -0.7 : 0)
    const amp = prefersReducedMotion ? 0 : rig.load * rig.load * 0.035 + (rig.limiter ? 0.02 : 0)
    camera.position.set(
      base.x + Math.sin(t.current * 61) * amp,
      base.y + Math.sin(t.current * 47 + 1) * amp,
      base.z + Math.cos(t.current * 53) * amp
    )
    camera.lookAt(look)
  })
  return (
    <>
      <group ref={turn} rotation={[0, -0.5, 0]}>
        <Bike key={bike.id} bike={bike} heat={heat} />
        <mesh position={[0, -0.04, 0]} receiveShadow>
          <cylinderGeometry args={[2.3, 2.4, 0.08, 64]} />
          <meshStandardMaterial color={theme === 'dark' ? '#0b1b1e' : '#cfd9d7'} metalness={0.2} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.22, 2.27, 96]} />
          <meshBasicMaterial color="#ff5a36" toneMapped={false} />
        </mesh>
      </group>
      <ContactShadows position={[0, 0.005, 0]} opacity={0.6} scale={7} blur={2.2} far={2.4} resolution={512} />
    </>
  )
}

export default function Scene({ bike, theme, running }) {
  return (
    <Canvas
      className="show__canvas"
      shadows
      dpr={[1, 1.6]}
      camera={{ position: [5.6, 0.7, 6.3], fov: 30, near: 0.1, far: 80 }}
      gl={{ antialias: true }}
      frameloop={running ? 'always' : 'never'}
    >
      <color attach="background" args={[theme === 'dark' ? '#081517' : '#dde6e4']} />
      <fog attach="fog" args={[theme === "dark" ? "#081517" : "#dde6e4", 16, 30]} />
      <ambientLight intensity={theme === 'dark' ? 0.25 : 0.7} />
      <spotLight position={[2, 7, 3]} angle={0.5} penumbra={0.6} intensity={theme === 'dark' ? 60 : 50} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-5, 3, -4]} intensity={theme === 'dark' ? 1.2 : 1} color={theme === 'dark' ? '#7fd3e0' : '#ffffff'} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={theme === 'dark' ? 2 : 3} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[-5, 1.5, 2]} rotation-y={Math.PI / 2} scale={[6, 0.6, 1]} color={theme === 'dark' ? '#7fd3e0' : '#ffffff'} />
        <Lightformer form="rect" intensity={1.2} position={[5, 1.5, -2]} rotation-y={-Math.PI / 2} scale={[6, 0.6, 1]} color="#ff8a5c" />
      </Environment>
      <Stage bike={bike} theme={theme} />
      <Streaks theme={theme} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={theme === 'dark' ? 0.9 : 0.5} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.3} darkness={theme === 'dark' ? 0.55 : 0.25} />
      </EffectComposer>
    </Canvas>
  )
}
