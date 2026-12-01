import { BIKES, SPEC_ROWS } from '@/lib/content'

export default function Compare() {
  return (
    <section id="compare" className="band" aria-labelledby="compare-title">
      <div className="band__head">
        <h2 id="compare-title" className="h2">
          Compare the range
        </h2>
        <p className="lede">Maker’s figures. Prices are ex-showroom in Pune, before RTO registration and insurance.</p>
      </div>
      <div className="table-wrap">
        <table className="compare">
          <caption className="sr-only">VAYU R9, N7 and T6 specifications</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Specification</span>
              </th>
              {BIKES.map((b) => (
                <th scope="col" key={b.id}>
                  {b.name}
                  <span>{b.kind}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SPEC_ROWS.map(([label, fn]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {BIKES.map((b) => (
                  <td key={b.id}>{fn(b)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
