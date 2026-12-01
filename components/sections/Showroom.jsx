'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BIKES, BIKE_BY_ID, SHOP, inr } from '@/lib/content'
import { rig, prefersReducedMotion } from '@/lib/store'
import { startEngine, setRpm, stopEngine } from '@/lib/engine'
import SceneBoundary from './SceneBoundary'

const Scene = dynamic(() => import('../three/Scene'), { ssr: false })
const RESPONSE = { r9: 2.3, n7: 1.9, t6: 1.45 }

/* Tachometer: SVG dial, needle and readout are moved by refs from the rev loop. */
function Tach({ bike, needle, readout }) {
  const max = Math.ceil(bike.redline / 1000) * 1000 + 1000
  const a0 = -120
  const a1 = 120
  const ang = (rpm) => a0 + (rpm / max) * (a1 - a0)
  const pt = (deg, r) => {
    const t = ((deg - 90) * Math.PI) / 180
    return [100 + Math.cos(t) * r, 100 + Math.sin(t) * r]
  }
  const arc = (from, to, r) => {
    const [x0, y0] = pt(ang(from), r)
    const [x1, y1] = pt(ang(to), r)
    const large = ang(to) - ang(from) > 180 ? 1 : 0
    return `M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}`
  }
  const ticks = []
  for (let r = 0; r <= max; r += 1000) {
    const [x0, y0] = pt(ang(r), 84)
    const [x1, y1] = pt(ang(r), 74)
    const [tx, ty] = pt(ang(r), 60)
    ticks.push(
      <g key={r}>
        <line x1={x0} y1={y0} x2={x1} y2={y1} className={r >= bike.redline ? 'is-red' : ''} />
        {r % 2000 === 0 && (
          <text x={tx} y={ty + 4} textAnchor="middle">
            {r / 1000}
          </text>
        )}
      </g>
    )
  }
  return (
    <svg className="tach" viewBox="0 0 200 200" role="img" aria-label={`Tachometer, redline ${bike.redline.toLocaleString('en-IN')} rpm`}>
      <path d={arc(0, max, 86)} className="tach__track" />
      <path d={arc(bike.redline, max, 86)} className="tach__red" />
      {ticks}
      <g ref={needle} className="tach__needle" style={{ transform: `rotate(${ang(bike.idle)}deg)` }}>
        <line x1="100" y1="108" x2="100" y2="26" />
      </g>
      <circle cx="100" cy="100" r="7" className="tach__hub" />
      <text x="100" y="140" textAnchor="middle" className="tach__rpm" ref={readout}>
        {bike.idle.toLocaleString('en-IN')}
      </text>
      <text x="100" y="156" textAnchor="middle" className="tach__unit">
        rpm
      </text>
    </svg>
  )
}

export default function Showroom({ theme, mounted, bikeId, setBikeId }) {
  const bike = BIKE_BY_ID[bikeId]
  const [webgl, setWebgl] = useState(true)
  const [running, setRunning] = useState(true)
  const [on, setOn] = useState(false) // engine (sound) started
  const [held, setHeld] = useState(false)
  const stage = useRef()
  const needle = useRef()
  const readout = useRef()

  // rev loop: rpm physics, limiter bounce, sound and tach
  useEffect(() => {
    let raf
    let last = performance.now()
    let t = 0
    let cut = 0
    rig.rpm = bike.idle
    const max = Math.ceil(bike.redline / 1000) * 1000 + 1000
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      const resp = RESPONSE[bike.id]
      if (rig.throttle) {
        rig.rpm += (2400 + 0.9 * (bike.redline - rig.rpm)) * dt * resp
        if (rig.rpm >= bike.redline) {
          rig.rpm = bike.redline * 0.95 // rev limiter cut
          cut = 0.06
        }
      } else {
        rig.rpm += (bike.idle - rig.rpm) * 2.1 * dt
        rig.rpm += Math.sin(t * 7) * 6
      }
      cut = Math.max(0, cut - dt)
      rig.limiter = cut > 0
      rig.load = Math.min(1, rig.rpm / bike.redline)
      setRpm(rig.rpm, rig.throttle)
      if (needle.current) needle.current.style.transform = `rotate(${-120 + (rig.rpm / max) * 240}deg)`
      if (readout.current) readout.current.textContent = (Math.round(rig.rpm / 50) * 50).toLocaleString('en-IN')
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [bike])

  // swap the sound when the bike changes; stop it when the showroom leaves the screen
  useEffect(() => {
    if (on) startEngine(bike)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bike])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setRunning(e.isIntersecting)
      if (!e.isIntersecting) {
        stopEngine()
        setOn(false)
        rig.throttle = 0
      }
    })
    io.observe(stage.current)
    return () => {
      io.disconnect()
      stopEngine(true)
    }
  }, [])

  const press = useCallback(() => {
    if (!on) setOn(startEngine(bike))
    rig.throttle = 1
    setHeld(true)
  }, [on, bike])
  const release = useCallback(() => {
    rig.throttle = 0
    setHeld(false)
  }, [])

  return (
    <section id="top" className="show" aria-labelledby="hero-title">
      <div className="show__stage" ref={stage}>
        {mounted && webgl && (
          <SceneBoundary onFail={() => setWebgl(false)}>
            <Scene bike={bike} theme={theme} running={running} />
          </SceneBoundary>
        )}
        {!webgl && <div className="show__fallback" aria-hidden="true" />}

        <div className="show__copy">
          <h1 id="hero-title" className="show__kicker">
            VAYU superbike showroom in Baner, Pune
          </h1>
          <p className="show__name" aria-live="polite">
            {bike.name}
            <span>
              {bike.kind}, {bike.engine}
            </span>
          </p>
          <p className="show__line">{bike.line}</p>
          <p className="show__price">
            {inr(bike.price)} <span>ex-showroom, Pune</span>
          </p>
        </div>

        <div className="show__dash">
          <Tach bike={bike} needle={needle} readout={readout} />
          <button
            className={`rev ${held ? 'is-held' : ''}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              press()
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault()
                press()
              }
            }}
            onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && release()}
            onBlur={release}
            onContextMenu={(e) => e.preventDefault()}
          >
            {held ? 'Revving' : 'Hold to rev'}
          </button>
          {on ? (
            <button className="link" onClick={() => (stopEngine(), setOn(false))}>
              Switch off
            </button>
          ) : (
            <p className="show__note">Sound on. {prefersReducedMotion ? '' : 'The camera shakes near the redline.'}</p>
          )}
        </div>

        <div className="pick" role="radiogroup" aria-label="Bike on the plinth">
          {BIKES.map((b) => (
            <label key={b.id} className="pick__opt">
              <input type="radio" name="plinth" value={b.id} checked={bikeId === b.id} onChange={() => setBikeId(b.id)} />
              <span>
                <b>{b.name.replace('VAYU ', '')}</b>
                {b.kind}
              </span>
            </label>
          ))}
        </div>
      </div>
      <p className="show__summary">{SHOP.summary}</p>
    </section>
  )
}
