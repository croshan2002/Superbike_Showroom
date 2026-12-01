// Every fact on the page, in the JSON-LD and in llms.txt comes from this file.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.example.com').replace(/\/$/, '')
export const LAST_UPDATED = '2026-12-02'

export const SHOP = {
  name: 'VAYU Pune',
  brand: 'VAYU Motorcycles',
  legalName: 'Western Ghats Motors Pvt. Ltd.',
  summary:
    'VAYU Pune is the VAYU Motorcycles showroom in Baner, Pune. We sell and service the VAYU R9 supersport, N7 naked and T6 adventure bike, with test rides on booking, finance from 9.5% a year and a 3-year unlimited-km warranty. Prices start at ₹8.9 lakh ex-showroom.',
  street: 'Survey No. 132, Baner Road, near Balewadi Phata, Baner',
  city: 'Pune',
  region: 'Maharashtra',
  postcode: '411045',
  country: 'IN',
  phone: '+91 20 4900 9900',
  phoneDisplay: '020 4900 9900',
  email: 'pune@vayu.example',
  geo: { lat: 18.5642, lng: 73.7769 },
  warranty: '3 years, unlimited km',
  rate: 9.5,
}

export const HOURS = [
  { day: 'Monday', short: 'Mo', open: '10:00', close: '20:00' },
  { day: 'Tuesday', short: 'Tu', open: '10:00', close: '20:00' },
  { day: 'Wednesday', short: 'We', open: '10:00', close: '20:00' },
  { day: 'Thursday', short: 'Th', open: '10:00', close: '20:00' },
  { day: 'Friday', short: 'Fr', open: '10:00', close: '20:00' },
  { day: 'Saturday', short: 'Sa', open: '10:00', close: '20:30' },
  { day: 'Sunday', short: 'Su', open: '11:00', close: '19:00' },
]

// cyl drives the engine sound (firing frequency and character). idle/redline in rpm.
export const BIKES = [
  {
    id: 'r9',
    name: 'VAYU R9',
    kind: 'Supersport',
    line: 'A 998 cc inline-four that revs to 14,500 rpm, in a chassis built for track days.',
    price: 1849000,
    engine: '998 cc inline-four',
    cc: 998,
    cyl: 4,
    layout: 'inline',
    powerPs: 203,
    powerRpm: 13250,
    torqueNm: 113,
    torqueRpm: 11000,
    weightKg: 199,
    seatMm: 835,
    tankL: 17,
    idle: 1300,
    redline: 14500,
    paint: '#e8e6e1',
    trim: '#d9452b',
    style: 'faired',
  },
  {
    id: 'n7',
    name: 'VAYU N7',
    kind: 'Naked',
    line: 'A 765 cc triple with a flat torque curve, for the city and the ghats on the same Sunday.',
    price: 1249000,
    engine: '765 cc inline-triple',
    cc: 765,
    cyl: 3,
    layout: 'triple',
    powerPs: 130,
    powerRpm: 11750,
    torqueNm: 80,
    torqueRpm: 9500,
    weightKg: 189,
    seatMm: 826,
    tankL: 15,
    idle: 1200,
    redline: 12500,
    paint: '#1f4a52',
    trim: '#e9c46a',
    style: 'naked',
  },
  {
    id: 't6',
    name: 'VAYU T6',
    kind: 'Adventure',
    line: 'A 660 cc parallel twin on a 21-inch front wheel, with 220 mm of travel for bad roads and long ones.',
    price: 889000,
    engine: '660 cc parallel twin',
    cc: 660,
    cyl: 2,
    layout: 'twin',
    powerPs: 80,
    powerRpm: 9000,
    torqueNm: 68,
    torqueRpm: 6500,
    weightKg: 205,
    seatMm: 860,
    tankL: 18,
    idle: 1100,
    redline: 10000,
    paint: '#c9b27a',
    trim: '#1c2a2c',
    style: 'adv',
  },
]
export const BIKE_BY_ID = Object.fromEntries(BIKES.map((b) => [b.id, b]))

export const SPEC_ROWS = [
  ['Engine', (b) => b.engine],
  ['Peak power', (b) => `${b.powerPs} PS at ${b.powerRpm.toLocaleString('en-IN')} rpm`],
  ['Peak torque', (b) => `${b.torqueNm} Nm at ${b.torqueRpm.toLocaleString('en-IN')} rpm`],
  ['Redline', (b) => `${b.redline.toLocaleString('en-IN')} rpm`],
  ['Kerb weight', (b) => `${b.weightKg} kg`],
  ['Seat height', (b) => `${b.seatMm} mm`],
  ['Fuel tank', (b) => `${b.tankL} litres`],
  ['Ex-showroom, Pune', (b) => inr(b.price)],
]

export const FAQ = [
  {
    q: 'How much does a VAYU superbike cost in Pune?',
    a: 'Ex-showroom prices in Pune are ₹8,89,000 for the T6 adventure, ₹12,49,000 for the N7 naked and ₹18,49,000 for the R9 supersport. On-road prices add RTO registration and insurance, which we quote on the day.',
  },
  {
    q: 'Can I take a test ride?',
    a: 'Yes, on booking, every day the showroom is open. Bring your driving licence with a motorcycle (MCWG) endorsement. Test rides are about 20 minutes on a set route around Baner.',
  },
  {
    q: 'What is the EMI on a VAYU bike?',
    a: 'At 9.5% a year over 36 months with 20% down, the EMI is about ₹22,800 a month on the T6, ₹32,000 on the N7 and ₹47,400 on the R9. Use the calculator on this page for your own numbers.',
  },
  {
    q: 'Which VAYU is right for a beginner?',
    a: 'The T6 has the softest power delivery and the most forgiving riding position. The N7 suits riders moving up from a 300 to 400 cc bike. The R9 is for experienced riders.',
  },
  {
    q: 'What warranty do VAYU bikes have?',
    a: 'Three years with unlimited kilometres, covering the engine, gearbox and electricals. Service is every 6,000 km or 6 months, whichever comes first.',
  },
  {
    q: 'Where is the VAYU showroom in Pune?',
    a: 'Survey No. 132, Baner Road, near Balewadi Phata, Baner, Pune 411045. Open 10 am to 8 pm on weekdays, until 8:30 pm on Saturday and 11 am to 7 pm on Sunday.',
  },
  {
    q: 'Is the engine sound on this page the real bike?',
    a: 'No. It is synthesised in your browser from the bike’s cylinder count and rpm, so the R9 sounds like a four, the N7 like a triple and the T6 like a twin. Come in to hear the real ones.',
  },
]

export function inr(n) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}
export function emi(principal, ratePct, months) {
  const r = ratePct / 12 / 100
  if (!r) return principal / months
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
}
