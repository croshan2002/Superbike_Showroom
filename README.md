# VAYU Pune: superbike showroom site (Day 14)

A showroom page for a fictional motorcycle brand's dealer in Baner, Pune, built with **Next.js 16** (App Router), React Three Fiber, postprocessing, **Web Audio**, GSAP ScrollTrigger + Lenis and Motion.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Set your real domain so canonical URLs, the sitemap, OG tags and JSON-LD use it:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

## What's on the page

- **The plinth**: the selected bike turns slowly on a lit plinth, seen from a low, dramatic camera.
- **Hold to rev**: hold the button (mouse, finger, or Space/Enter) and the engine revs. Let go and it drops back to idle.
  - **The sound is synthesised live** with Web Audio from the bike's cylinder count and rpm: the R9 sounds like an inline-four, the N7 like a triple, the T6 like a lumpy twin.
  - The tachometer needle climbs to the redline and bounces off the rev limiter.
  - The camera shakes harder near the redline, speed lines stream past, and the exhaust tip glows through bloom.
  - The sound stops when you scroll away, or with **Switch off**.
- **Three bikes**, R9 supersport, N7 naked and T6 adventure, are built in code from one set of parameters: fairing or round headlight or beak and tall screen, wheel sizes, exhaust routing.
- **The range**: a horizontal gallery. On wide screens it is pinned and scrubbed sideways by the page scroll (GSAP); on phones it is a swipe row with scroll-snap. **Put it on the plinth** loads that bike.
- **Compare** table, **EMI calculator** (down payment, rate, tenure), showroom address and hours, FAQ, footer.
- **Dark/light theme**: dark is the night showroom, light is daylight concrete. The 3D background, fog and speed lines follow the theme.
- With reduced motion turned on, there is no camera shake, speed lines or plinth spin; the sound and tach still work.

## Techniques new on this day

| Technique | Where |
| --- | --- |
| Web Audio engine synth: firing-frequency oscillators, sub-harmonic, crank-speed LFO "lump", brown-noise intake, waveshaper and an rpm-tracking low-pass | `lib/engine.js` |
| Rev model: throttle response per bike, rev limiter cut, idle wobble, shared with sound, tach and 3D through a plain object (no React renders per frame) | `components/sections/Showroom.jsx`, `lib/store.js` |
| Load-driven camera shake, instanced speed streaks, emissive exhaust heat, bloom and vignette | `components/three/Scene.jsx` |
| Parametric motorcycle built from extruded profiles and tubes | `Bike` in `Scene.jsx` |
| Pinned horizontal gallery with `gsap.matchMedia` | `components/sections/Range.jsx` |

## SEO / AEO / GEO

| Item | Where |
| --- | --- |
| Server-rendered text (summary, every bike, full spec table, EMI section, hours, FAQ) | App Router; only the canvas is client-only |
| Metadata, canonical, Open Graph, Twitter, generated OG image | `app/layout.jsx`, `app/opengraph-image.jsx` |
| JSON-LD: MotorcycleDealer (address, geo, hours, offers), Product + Motorcycle for each bike (engine displacement, power, torque, weight, fuel capacity, offer), WebSite, WebPage, FAQPage | `app/page.jsx` |
| `robots.txt` (AI crawlers allowed), `sitemap.xml`, `/llms.txt` | `app/robots.js`, `app/sitemap.js`, `app/llms.txt/route.js` |
| Answer-first FAQ (including EMI figures), comparison `<table>`, `<address>`, "last updated" date | components |
| Every fact in one file | `lib/content.js` |

VAYU is a fictional brand; the bikes, prices and showroom are demo content.
