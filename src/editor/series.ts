import { toPlain } from '../richText'
import { FORM_TEXT_FIELDS } from '../types'
import type { FormTextField, FormUpdate, FormValues, PhotoValue, Series, SeriesItem, SeriesOwn } from '../types'

// Seria: jeden wspólny formularz i lista pozycji, które różnią się tylko
// zdjęciem i podpisem. Pole podpisu (`field`) podaje wołający - wylicza je
// `captionFieldFor` z layoutu, więc zmiana szablonu nie gubi podpisów.

export const MAX_SERIES = 30
const PHOTO_KEY = 'photo'

const newItem = (photos: PhotoValue[], caption = ''): SeriesItem => ({ id: crypto.randomUUID(), photos, caption, own: null })

const textsOf = (form: Record<FormTextField, string>): Record<FormTextField, string> =>
  Object.fromEntries(FORM_TEXT_FIELDS.map((name) => [name, form[name]])) as Record<FormTextField, string>

// Wybrana pozycja; nieznane `id` (usunięta pozycja, świeżo wczytany projekt) → pierwsza.
export function activeItem(series: Series, id: string | null): SeriesItem {
  return series.items.find((item) => item.id === id) ?? series.items[0]
}

// Formularz takiej grafiki, jaką widać: wspólne pola + zdjęcia i podpis pozycji.
export function seriesView(form: FormValues, itemId: string | null, field: FormTextField): FormValues {
  if (!form.series) return form
  const item = activeItem(form.series, itemId)
  const own = item.own ? { ...item.own.texts, visibility: item.own.visibility } : { [field]: item.caption }
  return { ...form, ...own, photos: { ...form.photos, [PHOTO_KEY]: item.photos } }
}

// Zmiana zrobiona na widoku pozycji, rozdzielona z powrotem: zdjęcia i podpis
// do pozycji, reszta do wspólnego formularza.
export function liftSeriesUpdate(itemId: string | null, field: FormTextField, update: FormUpdate): FormUpdate {
  return (form) => {
    if (!form.series) return update(form)
    const { series } = form
    const active = activeItem(series, itemId)
    const view = seriesView(form, active.id, field)
    const next = update(view)
    if (next === view) return form
    const photos = { ...next.photos }
    if (form.photos[PHOTO_KEY]) photos[PHOTO_KEY] = form.photos[PHOTO_KEY]
    else delete photos[PHOTO_KEY]
    const itemPhotos = next.photos[PHOTO_KEY] ?? []
    const changed: SeriesItem = active.own
      ? { ...active, photos: itemPhotos, own: { ...active.own, texts: textsOf(next), visibility: next.visibility } }
      : { ...active, photos: itemPhotos, caption: next[field] }
    // Plansza ma własne teksty, zwykła grafika tylko podpis - reszta jest wspólna.
    const shared = active.own ? { ...textsOf(form), visibility: form.visibility } : { [field]: form[field] }
    return {
      ...next,
      ...shared,
      photos,
      series: { ...series, items: series.items.map((item) => (item.id === active.id ? changed : item)) },
    }
  }
}

const isEmptyItem = (item: SeriesItem) => !item.own && item.photos.length === 0 && item.caption === ''

// Dokłada zdjęcia, każde jako nową pozycję; puste pozycje (bez zdjęcia
// i podpisu) są zapełniane najpierw. Pierwsze wywołanie zaczyna serię: zdjęcie
// i podpis, które już były na plakacie, zostają jej pierwszą pozycją.
export const addSeriesPhotos = (srcs: string[], field: FormTextField): FormUpdate => (form) => {
  const current = form.photos[PHOTO_KEY] ?? []
  const items = form.series?.items ?? (current.length > 0 ? [newItem(current, form[field])] : [])
  const added = srcs.map((src) => newItem([{ src, x: 50, y: 50 }]))
  const filled = items.map((item) => (isEmptyItem(item) && added.length > 0 ? { ...item, photos: added.shift()!.photos } : item))
  const next = [...filled, ...added].slice(0, MAX_SERIES)
  return next.length === 0 ? form : { ...form, series: { ...(form.series ?? newSeries(field)), items: next } }
}

const newSeries = (captionField: FormTextField): Omit<Series, 'items'> => ({ captionField, evenHeight: true })

// Dodaje planszę z własnym szablonem za wybraną grafiką (bez serii: zaczyna
// ją, a plakat z edytora zostaje pierwszą pozycją). Data, godzina i miejsce są
// przepisane ze wspólnych, reszta tekstów jest pusta.
export const addOwnItem = (id: string, posterKey: string, afterId: string | null, field: FormTextField): FormUpdate => (form) => {
  const series: Series = form.series ?? { ...newSeries(field), items: [newItem(form.photos[PHOTO_KEY] ?? [], form[field])] }
  if (series.items.length >= MAX_SERIES) return form
  const blank = Object.fromEntries(FORM_TEXT_FIELDS.map((name) => [name, ''])) as Record<FormTextField, string>
  const own: SeriesOwn = {
    posterKey,
    colorScheme: null,
    texts: { ...blank, event_date: form.event_date, event_time: form.event_time, location: form.location },
    visibility: {},
  }
  const at = series.items.indexOf(activeItem(series, afterId)) + 1
  return { ...form, series: { ...series, items: [...series.items.slice(0, at), { id, photos: [], caption: '', own }, ...series.items.slice(at)] } }
}

// Przed zmianą wspólnego szablonu na taki ze zdjęciem: grafiki z tekstem, ale
// bez zdjęcia, stają się planszami w dotychczasowym szablonie, więc wyglądają
// jak przedtem. Bez serii dotyczy to plakatu z edytora.
export const keepTextItems = (posterKey: string, colorScheme: string | null, field: FormTextField): FormUpdate => (form) => {
  const series: Series = form.series ?? { ...newSeries(field), items: [newItem(form.photos[PHOTO_KEY] ?? [], form[field])] }
  let kept = 0
  const items = series.items.map((item) => {
    if (item.own || item.photos.length > 0 || (!toPlain(form.title).trim() && !toPlain(item.caption).trim())) return item
    kept++
    const own: SeriesOwn = { posterKey, colorScheme, texts: { ...textsOf(form), [field]: item.caption }, visibility: form.visibility }
    return { ...item, own }
  })
  return kept > 0 ? { ...form, series: { ...series, items } } : form
}

const updateItems = (change: (items: SeriesItem[]) => SeriesItem[]): FormUpdate => (form) =>
  form.series ? { ...form, series: { ...form.series, items: change(form.series.items) } } : form

export const setCaptionField = (captionField: FormTextField): FormUpdate => (form) =>
  form.series ? { ...form, series: { ...form.series, captionField } } : form

export const setSeriesCaption = (id: string, caption: string): FormUpdate =>
  updateItems((items) => items.map((item) => (item.id === id ? { ...item, caption } : item)))

// Zmiana wyglądu lub tekstu planszy; zwykłych pozycji nie dotyka.
export const updateOwn = (id: string, change: (own: SeriesOwn) => SeriesOwn): FormUpdate =>
  updateItems((items) => items.map((item) => (item.id === id && item.own ? { ...item, own: change(item.own) } : item)))

export const setEvenHeight = (evenHeight: boolean): FormUpdate => (form) =>
  form.series ? { ...form, series: { ...form.series, evenHeight } } : form

// Przenosi pozycję na miejsce `to`; poza listą - bez zmian.
export const moveSeriesItem = (id: string, to: number): FormUpdate =>
  updateItems((items) => {
    const moved = items.find((item) => item.id === id)
    if (!moved || to < 0 || to >= items.length) return items
    const next = items.filter((item) => item !== moved)
    next.splice(to, 0, moved)
    return next
  })

// Kończy serię: w formularzu zostaje grafika, którą właśnie widać.
export const endSeries = (id: string | null, field: FormTextField): FormUpdate => (form) =>
  form.series ? { ...seriesView(form, id, field), series: null } : form

// Seria ma zawsze co najmniej jedną pozycję - usunięcie ostatniej ją kończy.
export const removeSeriesItem = (id: string, field: FormTextField): FormUpdate => (form) => {
  if (!form.series) return form
  if (form.series.items.length === 1) return endSeries(id, field)(form)
  return updateItems((items) => items.filter((item) => item.id !== id))(form)
}

// Podpisy wklejone jako tekst: linia n → n-ta grafika z podpisem (bez plansz). Pusta linia zostawia
// podpis bez zmian; końcowe puste linie się nie liczą.
export function captionLines(text: string): string[] {
  return text.replace(/\s+$/, '').split(/\r\n|\r|\n/).map((line) => line.trim())
}

export const pasteCaptions = (text: string): FormUpdate => {
  const lines = captionLines(text)
  return updateItems((items) => {
    const captioned = items.filter((item) => !item.own)
    return items.map((item) => {
      const line = lines[captioned.indexOf(item)]
      return line ? { ...item, caption: line } : item
    })
  })
}
