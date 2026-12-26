import { describe, expect, it } from 'vitest'
import { posterRegistry } from '../posters/registry'
import { assetRefsOf, toSnapshot } from '../snapshot/snapshot'
import type { FormValues } from '../types'
import { DEFAULT_EXPORT_SETTINGS } from '../posters/formats'
import { captionFieldFor } from './captionField'
import { EMPTY_FORM, setField, setPhotoPosition } from './formState'
import { lookOf, peerTexts } from './seriesLook'
import { MAX_SERIES, addOwnItem, addSeriesPhotos, endSeries, keepTextItems, liftSeriesUpdate, moveSeriesItem, pasteCaptions, removeSeriesItem, seriesView } from './series'

const photo = (src: string) => ({ src, x: 50, y: 50 })
const FORM: FormValues = {
  ...EMPTY_FORM,
  title: 'Wyjazd',
  subtitle: 'wspólny',
  series: { captionField: 'subtitle', evenHeight: true, items: ['a', 'b', 'c'].map((id) => ({ id, photos: [photo(id)], caption: `podpis ${id}`, own: null })) },
}
const captions = (form: FormValues) => form.series?.items.map((item) => item.caption)

describe('seria', () => {
  it('widok pokazuje zdjęcie i podpis pozycji na wspólnym formularzu', () => {
    expect(seriesView(FORM, 'b', 'subtitle')).toMatchObject({ title: 'Wyjazd', subtitle: 'podpis b', photos: { photo: [photo('b')] } })
  })

  it('zmiana tytułu jest wspólna, a pozycje i pole wspólne zostają nietknięte', () => {
    const next = liftSeriesUpdate('b', 'subtitle', setField('title', 'Gorce'))(FORM)
    expect(next).toEqual({ ...FORM, title: 'Gorce' })
  })

  it('podpis i kadr trafiają tylko do wybranej pozycji', () => {
    const next = liftSeriesUpdate('b', 'subtitle', (form) => setPhotoPosition('photo', 0, { x: 10 })(setField('subtitle', 'nowy')(form)))(FORM)
    expect(captions(next)).toEqual(['podpis a', 'nowy', 'podpis c'])
    expect(next.series!.items[1].photos).toEqual([{ src: 'b', x: 10, y: 50 }])
    expect(next.series!.items[0]).toBe(FORM.series!.items[0])
    expect(next.subtitle).toBe('wspólny')
    expect(next.photos).toEqual({})
  })

  it('start serii zachowuje zdjęcie i podpis z plakatu jako pierwszą pozycję; limit przycina', () => {
    const start: FormValues = { ...EMPTY_FORM, subtitle: 'był', photos: { photo: [photo('x')] } }
    const next = addSeriesPhotos(Array.from({ length: 40 }, (_, i) => `n${i}`), 'subtitle')(start)
    expect(next.series!.items).toHaveLength(MAX_SERIES)
    expect(next.series!.items[0]).toMatchObject({ photos: [photo('x')], caption: 'był' })
  })

  it('koniec serii i usunięcie ostatniej pozycji zostawiają widoczną grafikę', () => {
    expect(endSeries('c', 'subtitle')(FORM)).toMatchObject({ series: null, subtitle: 'podpis c', photos: { photo: [photo('c')] } })
    const one = removeSeriesItem('c', 'subtitle')(removeSeriesItem('b', 'subtitle')(FORM))
    expect(removeSeriesItem('a', 'subtitle')(one)).toMatchObject({ series: null, subtitle: 'podpis a' })
  })

  it('zmiana kolejności poza listą nic nie robi', () => {
    expect(captions(moveSeriesItem('a', 2)(FORM))).toEqual(['podpis b', 'podpis c', 'podpis a'])
    expect(captions(moveSeriesItem('c', 0)(FORM))).toEqual(['podpis c', 'podpis a', 'podpis b'])
    expect(captions(moveSeriesItem('c', 3)(FORM))).toEqual(captions(FORM))
    expect(captions(moveSeriesItem('a', -1)(FORM))).toEqual(captions(FORM))
  })

  it('wklejanie: pusta linia zostawia podpis, nadmiar odpada, działa CRLF', () => {
    expect(captions(pasteCaptions('1\r\n\r\n3\r\n4\r\n')(FORM))).toEqual(['1', 'podpis b', '3'])
  })

  it('snapshot wymienia zdjęcia wszystkich pozycji (inaczej sprzątanie by je usunęło) i mieści się w 64 KB', () => {
    const items = Array.from({ length: MAX_SERIES }, (_, i) => ({ id: crypto.randomUUID(), photos: [photo(`${i}`)], caption: 'ż'.repeat(300), own: null }))
    const state = { posterKey: 'warsztat', colorScheme: null, lang: 'pl' as const, exportSettings: DEFAULT_EXPORT_SETTINGS, form: { ...FORM, series: { captionField: 'subtitle' as const, evenHeight: true, items } } }
    const snapshot = toSnapshot(state, (src) => `${src.padStart(64, '0')}.jpg`)
    expect(assetRefsOf(snapshot)).toHaveLength(MAX_SERIES)
    expect(new TextEncoder().encode(JSON.stringify(snapshot)).length).toBeLessThan(65536)
  })
})

describe('captionFieldFor', () => {
  it('każdy layout poza plakatem naukowym ma pole podpisu, baner zawsze', () => {
    for (const [key, entry] of Object.entries(posterRegistry)) {
      expect(captionFieldFor(key, 'banner'), key).toBe('bannerTitle')
      if (!entry.bannerOnly) expect(captionFieldFor(key, 'social') === null, key).toBe(key === 'plakatNaukowy')
    }
  })
  it('pole, którego layout nie ma, zastępuje domyślne', () => {
    expect(captionFieldFor('ciekawostka', 'social', 'subtitle')).toBe('body')
    expect(captionFieldFor('warsztat', 'social', 'title')).toBe('title')
  })
})

describe('plansze', () => {
  const WITH_OWN = addOwnItem('info', 'komunikat', 'a', 'subtitle')({ ...FORM, location: 'Gorce' })
  const look = (form: FormValues, id: string) => lookOf(form, 'warsztat', { scheme: undefined, accent: undefined }, 'social', id)

  it('staje za wybraną grafiką, z miejscem ze wspólnych i pustym tytułem', () => {
    expect(WITH_OWN.series!.items.map((item) => item.id)).toEqual(['a', 'info', 'b', 'c'])
    expect(look(WITH_OWN, 'info')).toMatchObject({ posterKey: 'komunikat', form: { title: '', location: 'Gorce' } })
    expect(look(WITH_OWN, 'b')).toMatchObject({ posterKey: 'warsztat', form: { title: 'Wyjazd', subtitle: 'podpis b' } })
  })

  it('teksty i widoczność planszy nie zmieniają wspólnych', () => {
    const next = liftSeriesUpdate('info', 'subtitle', (form) => ({ ...form, title: 'Zbiórka', visibility: { badge: false } }))(WITH_OWN)
    expect(look(next, 'info').form).toMatchObject({ title: 'Zbiórka', visibility: { badge: false } })
    expect(next).toMatchObject({ title: 'Wyjazd', visibility: {} })
    expect(next.series!.items[2]).toBe(WITH_OWN.series!.items[2])
  })

  it('wklejane podpisy omijają plansze', () => {
    expect(captions(pasteCaptions('1\n2\n3')(WITH_OWN))).toEqual(['1', '', '2', '3'])
  })

  it('nowe zdjęcia najpierw zapełniają pustą grafikę', () => {
    const started = addSeriesPhotos(['x', 'y'], 'subtitle')(addOwnItem('info', 'komunikat', null, 'subtitle')(EMPTY_FORM))
    expect(started.series!.items.map((item) => item.photos.map((p) => p.src))).toEqual([['x'], [], ['y']])
  })

  it('zdjęcia dodane do ogłoszenia: ogłoszenie zostaje planszą, zdjęcia są osobnymi grafikami', () => {
    const poster: FormValues = { ...EMPTY_FORM, title: 'Zbiórka', subtitle: 'zarząd' }
    const next = addSeriesPhotos(['x', 'y'], 'body')(keepTextItems('ogloszenie', null, 'subtitle')(poster))
    expect(next.series!.items).toHaveLength(3)
    expect(next.series!.items[0].own).toMatchObject({ posterKey: 'ogloszenie', texts: { title: 'Zbiórka', subtitle: 'zarząd' } })
    expect(next.series!.items.slice(1).map((item) => [item.own, item.photos[0].src])).toEqual([[null, 'x'], [null, 'y']])
    expect(keepTextItems('ogloszenie', null, 'subtitle')(EMPTY_FORM)).toBe(EMPTY_FORM)
    expect(keepTextItems('ogloszenie', null, 'subtitle')(FORM)).toBe(FORM)
  })

  it('równa wysokość bierze teksty tylko z grafik o tym samym szablonie', () => {
    expect(peerTexts(look(WITH_OWN, 'b'), WITH_OWN, 'warsztat')).toEqual({ title: ['Wyjazd'], subtitle: ['podpis a', 'podpis c'] })
    expect(peerTexts(look(WITH_OWN, 'info'), WITH_OWN, 'warsztat')).toEqual({})
    const off = { ...WITH_OWN, series: { ...WITH_OWN.series!, evenHeight: false } }
    expect(peerTexts(look(off, 'b'), off, 'warsztat')).toEqual({})
  })
})
