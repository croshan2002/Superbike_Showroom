'use client'

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { rig, prefersReducedMotion } from '@/lib/store'
import Bike from './Bike'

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
      <ContactShadows position={[0, 0.005, 0]} opacity={0.75} scale={7} blur={1.6} far={2.4} resolution={1024} />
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
      <ambientLight intensity={theme === 'dark' ? 0.12 : 0.35} />
      <spotLight
        position={[2.5, 8, 3.5]}
        angle={0.45}
        penumbra={0.9}
        intensity={theme === 'dark' ? 70 : 55}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-5, 3, -4]} intensity={theme === 'dark' ? 1.0 : 0.8} color={theme === 'dark' ? '#7fd3e0' : '#ffffff'} />
      {/* studio softboxes: these are what the paint, chrome and clearcoat reflect */}
      <Environment resolution={512} environmentIntensity={theme === 'dark' ? 0.8 : 1}>
        <color attach="background" args={[theme === 'dark' ? '#05090a' : '#9aa3a2']} />
        <Lightformer form="rect" intensity={theme === 'dark' ? 2.5 : 3} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={2} position={[0, 2.5, 6]} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-6, 1.5, 1]} rotation-y={Math.PI / 2} scale={[8, 0.8, 1]} color={theme === 'dark' ? '#9fdde8' : '#ffffff'} />
        <Lightformer form="rect" intensity={1.2} position={[6, 1.5, -1]} rotation-y={-Math.PI / 2} scale={[8, 0.8, 1]} color="#ffb08f" />
        <Lightformer form="rect" intensity={0.8} position={[0, 2, -6]} rotation-y={Math.PI} scale={[10, 2, 1]} />
        <Lightformer form="ring" intensity={1.5} position={[3, 4, 4]} scale={1.5} />
      </Environment>
      <Stage bike={bike} theme={theme} />
      <Streaks theme={theme} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={theme === 'dark' ? 0.45 : 0.2} luminanceThreshold={1.1} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.3} darkness={theme === 'dark' ? 0.5 : 0.22} />
      </EffectComposer>
    </Canvas>
  )
}
