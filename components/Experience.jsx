'use client'

import { useCallback, useEffect, useState } from 'react'
import Nav from './sections/Nav'
import Showroom from './sections/Showroom'
import Range from './sections/Range'
import Compare from './sections/Compare'
import Emi from './sections/Emi'
import Visit from './sections/Visit'
import Faq from './sections/Faq'
import Footer from './sections/Footer'
import { initSmoothScroll } from '@/lib/smooth'

const COLOURS = { light: '#e3ebe9', dark: '#0a1a1d' }

export default function Experience() {
  const [theme, setTheme] = useState('dark')
  const [mounted, setMounted] = useState(false)
  const [bikeId, setBikeId] = useState('r9')

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
    setMounted(true)
    return initSmoothScroll()
  }, [])

  const toggleTheme = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('vayu-theme', next)
    } catch {
      /* private mode */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOURS[next])
    setTheme(next)
  }, [])

  return (
    <>
      <Nav onToggleTheme={toggleTheme} theme={mounted ? theme : null} />
      <main id="main">
        <Showroom theme={theme} mounted={mounted} bikeId={bikeId} setBikeId={setBikeId} />
        <Range bikeId={bikeId} setBikeId={setBikeId} />
        <Compare />
        <Emi bikeId={bikeId} setBikeId={setBikeId} />
        <Visit />
        <Faq />
      </main>
      <Footer />
    </>
  )
}
