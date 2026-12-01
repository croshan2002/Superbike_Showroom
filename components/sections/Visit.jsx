import { HOURS, SHOP } from '@/lib/content'

const fmt = (t) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`
}

export default function Visit() {
  return (
    <section id="visit" className="band" aria-labelledby="visit-title">
      <div className="band__head">
        <h2 id="visit-title" className="h2">
          Visit the showroom
        </h2>
      </div>
      <div className="visit">
        <div>
          <address className="addr">
            {SHOP.name}
            <br />
            {SHOP.street}
            <br />
            {SHOP.city} {SHOP.postcode}, {SHOP.region}
          </address>
          <p className="visit__links">
            <a className="btn" href={`tel:${SHOP.phone.replace(/\s/g, '')}`}>
              Call {SHOP.phoneDisplay}
            </a>
            <a className="link" href={`https://www.openstreetmap.org/?mlat=${SHOP.geo.lat}&mlon=${SHOP.geo.lng}#map=17/${SHOP.geo.lat}/${SHOP.geo.lng}`} target="_blank" rel="noopener">
              Open in a map
            </a>
          </p>
          <p className="small">
            Test rides on booking. Service centre on site; warranty {SHOP.warranty}.
          </p>
        </div>
        <table className="hours">
          <caption className="sr-only">Opening hours</caption>
          <tbody>
            {HOURS.map((h) => (
              <tr key={h.day}>
                <th scope="row">{h.day}</th>
                <td>{h.open ? `${fmt(h.open)} to ${fmt(h.close)}` : 'Closed'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
