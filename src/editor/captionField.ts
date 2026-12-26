import { FIELDS_BY_KEY, PHOTO_LABELS } from '../api/catalog'
import type { FieldSpec } from '../forms/fields'
import { posterRegistry } from '../posters/registry'
import type { FormTextField, Medium } from '../types'

const BANNER_FIELDS: FieldSpec[] = [{ name: 'bannerTitle', label: 'Tekst banera' }]

// Pola, w które może trafić podpis serii. Data i godzina odpadają (mają własny
// format). Pusta lista = layout bez pól tekstowych (plakat naukowy).
export function captionFields(posterKey: string, medium: Medium): FieldSpec[] {
  if (medium === 'banner') return BANNER_FIELDS
  return (FIELDS_BY_KEY[posterKey] ?? []).filter((field) => field.type !== 'date' && field.type !== 'time')
}

// Pole podpisu: wybrane, o ile layout je ma, inaczej domyślne dla layoutu.
export function captionFieldFor(posterKey: string, medium: Medium, preferred?: FormTextField): FormTextField | null {
  const names = captionFields(posterKey, medium).map((field) => field.name)
  if (preferred && names.includes(preferred)) return preferred
  return (['subtitle', 'body'] as const).find((name) => names.includes(name)) ?? names[0] ?? null
}

export function hasPhotoSlot(posterKey: string, medium: Medium): boolean {
  return medium === 'banner' ? Boolean(posterRegistry[posterKey]?.bannerPhoto) : posterKey in PHOTO_LABELS
}
