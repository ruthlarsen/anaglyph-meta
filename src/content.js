import POLICY_TEXT from './policy.txt?raw'

export { POLICY_TEXT }

export const REVEALS = [
  { text: "This document cannot be found through Meta's own privacy center", scrollDepth: 0.15 },
  { text: "The last few minutes of your child's activity are always being recorded", scrollDepth: 0.35 },
  { text: 'Meta maps the size and layout of your home', scrollDepth: 0.55 },
  { text: 'Children are visible and recordable by strangers in VR', scrollDepth: 0.72 },
  { text: 'These glasses look like normal sunglasses', scrollDepth: 0.88 },
  { text: 'Rachel is breaking bad with battery acid', scrollDepth: 0.90 },

]

export const CONFIG = {
  noiseBaselineWidth: 1440,
  noiseLineHeightMultiplier: 1.15,
  noiseFontFamily:
    'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif',

  noiseLayers: [
    { fontSize: 108, opacity: 0.15 },
    { fontSize: 40, opacity: 0.25 },
    { fontSize: 14, opacity: 0.45 },
    { fontSize: 7, opacity: 0.65 },
  ],

  noiseColor: '#FF6666',
  revealColor: '#00FFFF',
  backgroundColor: '#FFFFFF',

  revealFont: {
    vwRatio: 0.04, // 4vw
    minPx: 24,
    maxPx: 48,
  },

  totalScrollHeight: 6000,
}

