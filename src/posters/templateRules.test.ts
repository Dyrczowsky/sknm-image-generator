import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { posterRegistry } from './registry'
import { PosterShapeContext } from './shape'
import type { PosterShape } from '../types'
import { LOGO_HEIGHT, PRINT_LOGO_SCALE, logoSizing } from './theme'
import { EXPORT_FORMATS } from './formats'
import { SHAPE_SIZE } from './shape'

// Wysokości grafik logo (img alt="Logo") w statycznym renderze plakatu.
function markup(key: string, shape: PosterShape, layout: 'Component' | 'Banner' = 'Component'): string {
  return renderToStaticMarkup(
    createElement(PosterShapeContext.Provider, { value: shape }, createElement(posterRegistry[key][layout], { data: {} })),
  )
}

function logoHeights(html: string): number[] {
  return [...html.matchAll(/<img[^>]*alt="Logo"[^>]*>/g)].map((m) => Number(/height:([\d.]+)px/.exec(m[0])?.[1]))
}

const POSTERS = Object.keys(posterRegistry).filter((k) => k !== 'plakatNaukowy')
const BANNERS = ['fbCover', 'fbEvent', 'wwwCarousel']
// Rozmiar tytułu idzie przez `posterFit`, więc długi tekst sam maleje.
const FITS = /font-size:calc\(\d+px \* var\(--fit, 1\)\)/

describe('wspólne zasady szablonów', () => {
  it.each(POSTERS)('%s: logo PK ma tę samą wysokość, w druku ×1,5', (key) => {
    const shapes: PosterShape[] = posterRegistry[key].storyShape ? ['square', 'post', 'story'] : ['square', 'post']
    for (const shape of shapes) expect(logoHeights(markup(key, shape))).toEqual([LOGO_HEIGHT])
    for (const shape of ['portrait', 'landscape'] as const) expect(logoHeights(markup(key, shape))).toEqual([LOGO_HEIGHT * PRINT_LOGO_SCALE])
  })

  it.each(Object.keys(posterRegistry))('%s: baner ma w pliku logo PK co najmniej 128 px', (key) => {
    for (const formatKey of BANNERS) {
      const format = EXPORT_FORMATS[formatKey]
      const shape = format.shape ?? 'square'
      const scale = (format.width ?? 0) / SHAPE_SIZE[shape].width
      for (const height of logoHeights(markup(key, shape, 'Banner'))) expect(height * scale).toBeGreaterThanOrEqual(128)
    }
  })

  it.each(['square', 'story', 'fbPost', ...BANNERS])('%s: logo ściśnięte dodatkowymi logotypami ma w pliku co najmniej 64 px', (formatKey) => {
    const format = EXPORT_FORMATS[formatKey]
    const shape = format.shape ?? 'square'
    const scale = (format.width ?? 0) / SHAPE_SIZE[shape].width
    expect(Math.round(logoSizing(shape).squeeze * scale)).toBeGreaterThanOrEqual(64)
  })

  it.each(POSTERS)('%s: tytuł plakatu i banera dopasowuje się do miejsca', (key) => {
    expect(markup(key, 'square')).toMatch(FITS)
    expect(markup(key, 'cover', 'Banner')).toMatch(FITS)
  })
})
