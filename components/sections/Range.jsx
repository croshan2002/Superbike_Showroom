'use client'

import { useEffect, useRef } from 'react'
import { BIKES, inr } from '@/lib/content'
import { gsap, ScrollTrigger, scrollToId } from '@/lib/smooth'
import { prefersReducedMotion } from '@/lib/store'

// Horizontal gallery: pinned on wide screens and scrubbed sideways by the page scroll;
// a native swipe row with scroll-snap on phones.
export default function Range({ bikeId, setBikeId }) {
  const wrap = useRef()
  const track = useRef()

  useEffect(() => {
    if (prefersReducedMotion) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px)', () => {
      const dist = () => track.current.scrollWidth - wrap.current.clientWidth
      const tween = gsap.to(track.current, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: { trigger: wrap.current, start: 'top top+=62', end: () => `+=${dist()}`, scrub: 0.6, pin: true, invalidateOnRefresh: true },
      })
      return () => tween.scrollTrigger?.kill()
    })
    return () => mm.revert()
  }, [])

  return (
    <section id="range" className="range" aria-labelledby="range-title" ref={wrap}>
      <div className="range__head">
        <h2 id="range-title" className="h2">
          Three bikes, three ways to ride
        </h2>
        <p className="lede">Scroll sideways through the range. Put any bike on the plinth to hear it.</p>
      </div>
      <div className="range__track" ref={track}>
        {BIKES.map((b) => (
          <article key={b.id} className="model" style={{ '--paint': b.paint, '--trim': b.trim }}>
            <p className="model__kind">{b.kind}</p>
            <h3 className="model__name">{b.name}</h3>
            <p className="model__line">{b.line}</p>
            <dl className="model__specs">
              <div>
                <dt>Power</dt>
                <dd>{b.powerPs} PS</dd>
              </div>
              <div>
                <dt>Torque</dt>
                <dd>{b.torqueNm} Nm</dd>
              </div>
              <div>
                <dt>Weight</dt>
                <dd>{b.weightKg} kg</dd>
              </div>
              <div>
                <dt>Seat</dt>
                <dd>{b.seatMm} mm</dd>
              </div>
            </dl>
            <div className="model__foot">
              <p className="model__price">
                {inr(b.price)}
                <span>ex-showroom</span>
              </p>
              <button
                className="btn"
                aria-pressed={bikeId === b.id}
                onClick={() => {
                  setBikeId(b.id)
                  scrollToId('top')
                }}
              >
                {bikeId === b.id ? 'On the plinth' : 'Put it on the plinth'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
