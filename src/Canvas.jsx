import { useEffect, useMemo, useRef } from 'react'
import { CONFIG, POLICY_TEXT, REVEALS } from './content'

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function normalizeToWords(text) {
  // Normalize whitespace so we can do deterministic word-wrapping.
  // Keep punctuation as part of "words" for a denser noise texture.
  return text.replace(/\s+/g, ' ').trim().split(' ')
}

function drawTiledPolicyNoise({
  ctx,
  words,
  canvasWidthCss,
  canvasHeightCss,
  fontSizePx,
  opacity,
}) {
  const lineHeightPx = fontSizePx * CONFIG.noiseLineHeightMultiplier
  const maxLines = Math.ceil(canvasHeightCss / lineHeightPx) + 1

  ctx.globalAlpha = opacity
  ctx.fillStyle = CONFIG.noiseColor
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.font = `${fontSizePx}px ${CONFIG.noiseFontFamily}`

  const wordCount = words.length
  let wordIndex = 0

  for (let lineIdx = 0; lineIdx < maxLines; lineIdx++) {
    const y = lineIdx * lineHeightPx
    // Tile across the full width: fill the scanline left-to-right using
    // multiple segments so the noise texture reaches the right edge.
    let x = 0
    while (x < canvasWidthCss) {
      const remaining = canvasWidthCss - x
      let segment = ''
      let segmentWidth = 0

      // Greedy segment build: keep adding words until the next word would overflow.
      while (true) {
        const word = words[wordIndex % wordCount]

        if (!segment) {
          segment = word
          segmentWidth = ctx.measureText(segment).width
          wordIndex++

          // If the first word already overflows the remaining width, stop here.
          if (segmentWidth > remaining) break
          continue
        }

        const candidate = `${segment} ${word}`
        const candidateWidth = ctx.measureText(candidate).width

        if (candidateWidth <= remaining) {
          segment = candidate
          segmentWidth = candidateWidth
          wordIndex++
        } else {
          break
        }
      }

      ctx.fillText(segment, x, y)

      // Avoid infinite loops in the "word wider than remaining" case.
      if (segmentWidth > remaining) break
      if (segmentWidth <= 0) break

      x += segmentWidth

      // If we're extremely close to the edge, stop.
      if (canvasWidthCss - x < 0.5) break
    }
  }
}

function wrapTextIntoLines(ctx, text, maxWidthCss) {
  const words = text.split(' ')
  const lines = []

  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    const candidateWidth = ctx.measureText(candidate).width

    if (candidateWidth <= maxWidthCss || !line) {
      line = candidate
    } else {
      lines.push(line)
      line = word
    }
  }

  if (line) lines.push(line)
  return lines
}

export default function Canvas() {
  const canvasRef = useRef(null)

  const words = useMemo(() => normalizeToWords(POLICY_TEXT), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let resizeTimer = null

    const render = () => {
      const dpr = window.devicePixelRatio || 1
      const canvasWidthCss = window.innerWidth
      const canvasHeightCss = CONFIG.totalScrollHeight

      canvas.style.width = `${canvasWidthCss}px`
      canvas.style.height = `${canvasHeightCss}px`

      canvas.width = Math.round(canvasWidthCss * dpr)
      canvas.height = Math.round(canvasHeightCss * dpr)

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Ensure a clean coordinate system before applying DPR scaling.
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(dpr, dpr)

      // White background (full-bleed).
      ctx.globalAlpha = 1
      ctx.fillStyle = CONFIG.backgroundColor
      ctx.fillRect(0, 0, canvasWidthCss, canvasHeightCss)

      const revealFontSizePx = clamp(
        canvasWidthCss * CONFIG.revealFont.vwRatio,
        CONFIG.revealFont.minPx,
        CONFIG.revealFont.maxPx,
      )

      // Reveal layer first, then noise on top (with multiply blend).
      ctx.globalAlpha = 0.15
      ctx.fillStyle = CONFIG.revealColor
      ctx.textBaseline = 'top'
      ctx.textAlign = 'center'

      // Reveal rendering:
      // - Must not overflow horizontally: wrap into multiple centered lines.
      // - Must be thin enough: use light font weight (300).
      const maxWidthCss = canvasWidthCss - 8
      const lineHeightMultiplier = 1.1

      for (const reveal of REVEALS) {
        const y = reveal.scrollDepth * canvasHeightCss

        let fontSizePx = revealFontSizePx
        let lines = []

        // If we hit a "long unbreakable word" edge case, scale down until it fits.
        for (let attempt = 0; attempt < 8; attempt++) {
          ctx.font = `300 ${fontSizePx}px ${CONFIG.noiseFontFamily}`
          lines = wrapTextIntoLines(ctx, reveal.text, maxWidthCss)

          let maxLineWidth = 0
          for (const line of lines) {
            maxLineWidth = Math.max(maxLineWidth, ctx.measureText(line).width)
          }

          if (maxLineWidth <= maxWidthCss) break
          fontSizePx *= 0.9
          if (fontSizePx < 12) break
        }

        const lineHeightPx = fontSizePx * lineHeightMultiplier
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], canvasWidthCss / 2, y + i * lineHeightPx)
        }
      }

      // Noise on top of the cyan reveals: multiply blend for camouflage.
      const noiseScale = canvasWidthCss / CONFIG.noiseBaselineWidth
      ctx.globalCompositeOperation = 'multiply'
      for (const layer of CONFIG.noiseLayers) {
        const fontSizePx = layer.fontSize * noiseScale
        drawTiledPolicyNoise({
          ctx,
          words,
          canvasWidthCss,
          canvasHeightCss,
          fontSizePx,
          opacity: layer.opacity,
        })
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }

    const onResize = () => {
      // Debounce resize to avoid continuous re-rendering.
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(render, 200)
    }

    render()
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      clearTimeout(resizeTimer)
    }
  }, [words])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ display: 'block', margin: 0, padding: 0 }}
    />
  )
}

