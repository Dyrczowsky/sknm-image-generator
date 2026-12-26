import { createElement } from 'react'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PosterScaled } from '../components/PosterScaled'
import { FormFotorelacja } from '../forms/FormFotorelacja'
import type { PosterShape, RawPosterData } from '../types'
import { EMPTY_FORM } from '../editor/formState'
import { posterRegistry } from './registry'

const h = createElement as unknown as (type: unknown, props: object | null, ...children: unknown[]) => ReactElement
const render = (data: RawPosterData, shape: PosterShape) =>
  renderToStaticMarkup(h(PosterScaled, { size: 540, shape }, h(posterRegistry.fotorelacja.Component, { data })))

const bandHeight = (html: string) => Number(/data-band="[^"]*" style="height:(\d+)px/.exec(html)?.[1])
const LONG = 'Bardzo długi tytuł wydarzenia '.repeat(6)

describe('Fotorelacja', () => {
  it.each(['square', 'post', 'story'] as const)('%s: pas ma 296 px niezależnie od treści', (shape) => {
    const qr = { qrUrl: 'https://example.com' } as RawPosterData
    for (const data of [{}, { title: 'Krótki' }, { title: LONG, location: LONG }, { title: LONG, ...qr }]) {
      expect(bandHeight(render(data, shape))).toBe(296)
    }
  })

  it('sygnet i logo PK mają tę samą wysokość 64 px', () => {
    const marks = render({}, 'square').split('data-marks')[1]
    expect([...marks.matchAll(/<img[^>]*height:([\d.]+)px/g)].map((m) => Number(m[1]))).toEqual([64, 64])
  })

  it('na pasie nie ma słowa „Fotorelacja”', () => {
    expect(render({}, 'square')).not.toMatch(/fotorelacja/i)
  })

  it('Story: pas leży nad dolną strefą 340 px', () => {
    expect(render({}, 'story')).toMatch(/data-band="[^"]*" style="[^"]*bottom:340px/)
  })

  it('formularz przyjmuje jedno zdjęcie', () => {
    const form = (photos: object) => renderToStaticMarkup(h(FormFotorelacja, { value: { ...EMPTY_FORM, photos }, onChange: () => {} }))
    expect(form({ photo: [{ src: 'data:image/png;base64,AA', x: 50, y: 50, zoom: 1 }] })).not.toContain('Dodaj kolejne zdjęcie')
  })

  it('rejestr: własny Story i plik ×2', () => {
    expect(posterRegistry.fotorelacja).toMatchObject({ storyShape: true, bannerPhoto: true, exportScale: 2 })
  })
})
