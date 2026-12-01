import { SHOP, LAST_UPDATED } from '@/lib/content'

export default function Footer() {
  const date = new Date(LAST_UPDATED).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <footer className="footer">
      <p className="footer__mark">VAYU Pune</p>
      <p>
        {SHOP.legalName}, {SHOP.street}, {SHOP.city}. Write to <a href={`mailto:${SHOP.email}`}>{SHOP.email}</a>
      </p>
      <p>
        Page last updated <time dateTime={LAST_UPDATED}>{date}</time>. Concept page for a fictional brand, built with Next.js, React Three Fiber, Web Audio and GSAP.
      </p>
    </footer>
  )
}
