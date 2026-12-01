import Experience from '@/components/Experience'
import { SITE_URL, SHOP, HOURS, BIKES, FAQ, LAST_UPDATED } from '@/lib/content'

function jsonLd() {
  const biz = { '@id': `${SITE_URL}/#dealer` }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MotorcycleDealer',
        '@id': `${SITE_URL}/#dealer`,
        name: SHOP.name,
        legalName: SHOP.legalName,
        description: SHOP.summary,
        url: SITE_URL,
        image: [`${SITE_URL}/opengraph-image`],
        logo: `${SITE_URL}/icon.svg`,
        telephone: SHOP.phone,
        email: SHOP.email,
        priceRange: '₹₹₹₹',
        brand: { '@type': 'Brand', name: SHOP.brand },
        address: { '@type': 'PostalAddress', streetAddress: SHOP.street, addressLocality: SHOP.city, addressRegion: SHOP.region, postalCode: SHOP.postcode, addressCountry: SHOP.country },
        geo: { '@type': 'GeoCoordinates', latitude: SHOP.geo.lat, longitude: SHOP.geo.lng },
        openingHoursSpecification: HOURS.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${h.day}`, opens: h.open, closes: h.close })),
        makesOffer: BIKES.map((b) => ({ '@type': 'Offer', itemOffered: { '@id': `${SITE_URL}/#${b.id}` }, price: b.price, priceCurrency: 'INR', availability: 'https://schema.org/InStock', seller: biz })),
      },
      ...BIKES.map((b) => ({
        '@type': ['Product', 'Motorcycle'],
        '@id': `${SITE_URL}/#${b.id}`,
        name: b.name,
        description: b.line,
        brand: { '@type': 'Brand', name: SHOP.brand },
        category: `${b.kind} motorcycle`,
        image: [`${SITE_URL}/opengraph-image`],
        fuelType: 'Petrol',
        weight: { '@type': 'QuantitativeValue', value: b.weightKg, unitCode: 'KGM' },
        fuelCapacity: { '@type': 'QuantitativeValue', value: b.tankL, unitCode: 'LTR' },
        vehicleEngine: {
          '@type': 'EngineSpecification',
          name: b.engine,
          engineDisplacement: { '@type': 'QuantitativeValue', value: b.cc, unitCode: 'CMQ' },
          enginePower: { '@type': 'QuantitativeValue', value: b.powerPs, unitText: 'PS' },
          torque: { '@type': 'QuantitativeValue', value: b.torqueNm, unitCode: 'NU' },
        },
        offers: { '@type': 'Offer', price: b.price, priceCurrency: 'INR', availability: 'https://schema.org/InStock', seller: biz, url: `${SITE_URL}/#range` },
      })),
      { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SHOP.name, publisher: biz, inLanguage: 'en-IN' },
      { '@type': 'WebPage', '@id': `${SITE_URL}/#webpage`, url: SITE_URL, name: `${SHOP.name}: superbike showroom in Baner, Pune`, isPartOf: { '@id': `${SITE_URL}/#website` }, about: biz, dateModified: LAST_UPDATED, inLanguage: 'en-IN' },
      { '@type': 'FAQPage', '@id': `${SITE_URL}/#faq`, mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  }
}

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, '\\u003c') }} />
      <Experience />
    </>
  )
}
