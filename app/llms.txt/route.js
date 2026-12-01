import { SITE_URL, SHOP, HOURS, BIKES, SPEC_ROWS, FAQ, LAST_UPDATED } from '@/lib/content'

export const dynamic = 'force-static'

const fmt = (t) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`
}

export function GET() {
  const body = `# ${SHOP.name}

> ${SHOP.summary}

Address: ${SHOP.street}, ${SHOP.city} ${SHOP.postcode}, ${SHOP.region}, India
Phone: ${SHOP.phoneDisplay}
Warranty: ${SHOP.warranty}
Finance: from ${SHOP.rate}% a year
Last updated: ${LAST_UPDATED}

## Opening hours

${HOURS.map((h) => `- ${h.day}: ${fmt(h.open)} to ${fmt(h.close)}`).join('\n')}

## Bikes

${BIKES.map((b) => `### ${b.name} (${b.kind})\n${b.line}\n${SPEC_ROWS.map(([l, fn]) => `- ${l}: ${fn(b)}`).join('\n')}`).join('\n\n')}

## Frequently asked questions

${FAQ.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Links

- [Showroom and rev demo](${SITE_URL}/)
- [Range](${SITE_URL}/#range)
- [Compare](${SITE_URL}/#compare)
- [EMI calculator](${SITE_URL}/#finance)
- [Address and hours](${SITE_URL}/#visit)
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
