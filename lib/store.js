export const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Shared between the rev loop, the tach overlay and the 3D scene (no React renders per frame).
export const rig = {
  rpm: 1200,
  throttle: 0,
  load: 0, // 0..1, rpm as a share of the redline
  limiter: false,
}
