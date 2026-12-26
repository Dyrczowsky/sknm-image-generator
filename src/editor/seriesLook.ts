import { posterRegistry } from '../posters/registry'
import type { PeerTexts } from '../posters/evenHeight'
import { schemesFor } from '../posters/schemes'
import { toPlain } from '../richText'
import type { FormTextField, FormValues, Medium, Series, SeriesItem } from '../types'
import { decodeScheme, fitColorsToLayout } from '../utils/colorScheme'
import type { ColorChoice } from '../utils/colorScheme'
import { captionFieldFor } from './captionField'
import { activeItem, seriesView } from './series'

// Wszystko, czego trzeba, żeby narysować jedną grafikę.
export interface Look {
  posterKey: string
  colors: ColorChoice
  form: FormValues
  // Seria i jej pozycja; `null`, gdy to pojedyncza grafika.
  series: Series | null
  item: SeriesItem | null
  // Pole podpisu wspólnego szablonu (`null` = layout bez pól tekstowych).
  field: FormTextField | null
}

// Kolorystyka planszy: jej własna, a bez niej wspólna - o ile szablon planszy
// ma schemat o tej nazwie; inaczej domyślna dla tego szablonu.
export function colorsFor(posterKey: string, own: string | null, shared: ColorChoice): ColorChoice {
  if (own) return fitColorsToLayout(posterKey, decodeScheme(own))
  return fitColorsToLayout(posterKey, shared.scheme && schemesFor(posterKey).includes(shared.scheme) ? shared : {})
}

export function lookOf(form: FormValues, posterKey: string, colors: ColorChoice, medium: Medium, itemId: string | null): Look {
  const field = captionFieldFor(posterKey, medium, form.series?.captionField)
  if (!form.series || !field) return { posterKey, colors, form, series: null, item: null, field }
  const item = activeItem(form.series, itemId)
  const base = { form: seriesView(form, item.id, field), series: form.series, item, field }
  if (!item.own) return { ...base, posterKey, colors }
  return { ...base, posterKey: item.own.posterKey, colors: colorsFor(item.own.posterKey, item.own.colorScheme, colors) }
}

// Szablon dla zdjęć, gdy wspólny nie ma na nie miejsca: duże zdjęcie, podpis pod
// spodem i dopasowanie długiego tekstu; ma też baner ze zdjęciem.
export const PHOTO_LAYOUT = 'ciekawostka'

// Pola, których długość przesuwa resztę plakatu.
const HEIGHT_FIELDS = ['title', 'subtitle', 'body', 'speaker', 'bannerTitle'] as const

// Teksty pozostałych grafik z tym samym szablonem, do wyrównania wysokości.
export function peerTexts({ series, item, field, posterKey }: Look, form: FormValues, sharedKey: string): PeerTexts {
  if (!series?.evenHeight || !item || !field) return {}
  const others = series.items.filter((other) => other.id !== item.id && (other.own?.posterKey ?? sharedKey) === posterKey)
  const views = others.map((other) => seriesView(form, other.id, field))
  const peers: Record<string, string[]> = {}
  for (const name of HEIGHT_FIELDS) {
    const texts = new Set(views.filter((view) => view.visibility[name] !== false).map((view) => view[name]).filter((text) => toPlain(text).trim() !== ''))
    if (texts.size > 0) peers[name] = [...texts]
  }
  return peers
}

// Szablony, które można dać planszy w danym rodzaju grafiki.
export function ownLayouts(medium: Medium): string[] {
  return Object.keys(posterRegistry).filter((key) => key !== 'plakatNaukowy' && (medium === 'banner' || !posterRegistry[key].bannerOnly))
}
