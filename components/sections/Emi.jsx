'use client'

import { useState } from 'react'
import { BIKES, BIKE_BY_ID, SHOP, emi, inr } from '@/lib/content'

const TENURES = [12, 24, 36, 48, 60]

export default function Emi({ bikeId, setBikeId }) {
  const [down, setDown] = useState(20)
  const [months, setMonths] = useState(36)
  const [rate, setRate] = useState(SHOP.rate)
  const bike = BIKE_BY_ID[bikeId]
  const dp = Math.round((bike.price * down) / 100)
  const loan = bike.price - dp
  const m = emi(loan, rate, months)
  const interest = m * months - loan

  return (
    <section id="finance" className="band" aria-labelledby="emi-title">
      <div className="band__head">
        <h2 id="emi-title" className="h2">
          What would the EMI be?
        </h2>
        <p className="lede">An estimate on the ex-showroom price. Your bank’s offer and the on-road price decide the final number.</p>
      </div>
      <div className="emi">
        <div className="emi__in">
          <div className="seg" role="radiogroup" aria-label="Bike">
            {BIKES.map((b) => (
              <label key={b.id} className="seg__opt">
                <input type="radio" name="emi-bike" checked={bikeId === b.id} onChange={() => setBikeId(b.id)} />
                <span>{b.name.replace('VAYU ', '')}</span>
              </label>
            ))}
          </div>
          <label className="range-in">
            <span>
              Down payment <output>{down}%, {inr(dp)}</output>
            </span>
            <input type="range" min="10" max="60" step="5" value={down} onChange={(e) => setDown(Number(e.target.value))} />
          </label>
          <label className="range-in">
            <span>
              Interest rate <output>{rate.toFixed(1)}% a year</output>
            </span>
            <input type="range" min="8" max="16" step="0.25" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </label>
          <div className="seg" role="radiogroup" aria-label="Tenure">
            {TENURES.map((t) => (
              <label key={t} className="seg__opt">
                <input type="radio" name="tenure" checked={months === t} onChange={() => setMonths(t)} />
                <span>{t} mo</span>
              </label>
            ))}
          </div>
        </div>
        <div className="emi__out" aria-live="polite">
          <p className="emi__label">{bike.name}, monthly EMI</p>
          <p className="emi__value">{inr(m)}</p>
          <dl>
            <div>
              <dt>Loan</dt>
              <dd>{inr(loan)}</dd>
            </div>
            <div>
              <dt>Total interest</dt>
              <dd>{inr(interest)}</dd>
            </div>
            <div>
              <dt>Tenure</dt>
              <dd>{months} months</dd>
            </div>
          </dl>
          <a className="btn btn--line" href={`tel:${SHOP.phone.replace(/\s/g, '')}`}>
            Book a test ride, {SHOP.phoneDisplay}
          </a>
        </div>
      </div>
    </section>
  )
}
