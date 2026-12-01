import '@fontsource/chakra-petch/latin-500.css'
import '@fontsource/chakra-petch/latin-600.css'
import '@fontsource/chakra-petch/latin-700.css'
import '@fontsource/chakra-petch/latin-600-italic.css'
import '@fontsource-variable/manrope/wght.css'
import './globals.css'
import { SITE_URL, SHOP } from '@/lib/content'

const title = `${SHOP.name}: superbike showroom in Baner | R9, N7, T6 prices`
const description =
  'VAYU Motorcycles showroom in Baner, Pune. R9 supersport ₹18.49 lakh, N7 naked ₹12.49 lakh, T6 adventure ₹8.89 lakh ex-showroom. Test rides, EMI from 9.5%, 3-year unlimited-km warranty.'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${SHOP.name}` },
  description,
  applicationName: SHOP.name,
  keywords: ['superbike showroom Pune', 'VAYU R9 price', 'naked bike Pune', 'adventure bike Pune', 'Baner bike showroom'],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: '/', siteName: SHOP.name, title, description, locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title, description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  category: 'Automotive',
}

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e3ebe9' },
    { media: '(prefers-color-scheme: dark)', color: '#0a1a1d' },
  ],
}

// Dark (night showroom) unless the visitor chose light before or their system is light.
const themeScript = `(function(){var t;try{t=localStorage.getItem('vayu-theme')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
document.documentElement.dataset.theme=t;})()`

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
