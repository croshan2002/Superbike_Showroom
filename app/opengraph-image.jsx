import { ImageResponse } from 'next/og'
import { SHOP, BIKES } from '@/lib/content'

export const alt = `${SHOP.name}: superbike showroom in Baner, Pune`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: 'radial-gradient(circle at 70% 60%, #123338 0%, #0a1a1d 60%)', color: '#e8f1ef', fontFamily: 'Arial, sans-serif' }}>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2 }}>VAYU PUNE</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, fontStyle: 'italic' }}>Superbike showroom, Baner</div>
          <div style={{ display: 'flex', gap: 40, marginTop: 34, fontSize: 32, color: '#9fc6c4' }}>
            {BIKES.map((b) => (
              <div key={b.id} style={{ display: 'flex' }}>
                {b.name.replace('VAYU ', '')} ₹{(b.price / 100000).toFixed(2)} lakh
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', height: 8, width: 300, background: '#ff5a36' }} />
      </div>
    ),
    size
  )
}
