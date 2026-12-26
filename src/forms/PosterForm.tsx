import type { ReactNode } from 'react'
import type { FormProps } from '../types'
import { setWideSubtitle } from '../editor/formState'
import type { FieldSpec } from './fields'
import { FormField } from './FormField'
import { FormGroup, PANEL_STACK } from './FormGroup'
import { PhotoGalleryField } from './PhotoGalleryField'
import { QrField } from './QrField'

interface PosterFormProps extends FormProps {
  fields: FieldSpec[]
  // Podpis galerii zdjęć. Brak = layout nie ma miejsca na zdjęcia.
  photoLabel?: string
  // Najwięcej zdjęć w galerii (domyślnie 4).
  photoMax?: number
  // Przełącznik „opis na całą szerokość” (layouty z wąską kolumną opisu).
  wideSubtitle?: boolean
  // Layout za ciasny na osobny wiersz z kodem QR nad stopką (Konferencja,
  // Rekrutacja) - zostaje tylko wybór strony, kod zawsze w rzędzie stopki.
  qrInlineOnly?: boolean
  // Grupy własne layoutu (np. „Program" konferencji) - między tekstami a zdjęciami.
  children?: ReactNode
}

// Treść layoutu (zakładka „Treść"): grupy „Teksty", własne grupy layoutu,
// „Zdjęcia" (gdy layout je ma) i „Kod QR". Rozmiar tekstu i logotypy są
// w zakładce „Wygląd" (`LookFields`). Formularz layoutu (FormWyklad, FormGosc,
// ...) podaje tylko swoją listę pól.
export function PosterForm({ value, onChange, fields, photoLabel, photoMax, wideSubtitle, qrInlineOnly = false, children }: PosterFormProps) {
  return (
    <div className={PANEL_STACK}>
      <FormGroup title="Teksty">
        {fields.map((field) => (
          <FormField key={field.name} field={field} value={value} onChange={onChange} />
        ))}
        {wideSubtitle && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 cursor-pointer accent-accent"
              checked={value.wideSubtitle}
              onChange={(e) => onChange(setWideSubtitle(e.target.checked))}
            />
            Opis na całą szerokość plakatu
          </label>
        )}
      </FormGroup>
      {children}
      {photoLabel && (
        <FormGroup title="Zdjęcia">
          <PhotoGalleryField fieldKey="photo" label={photoLabel} max={photoMax} value={value} onChange={onChange} />
        </FormGroup>
      )}
      <FormGroup title="Kod QR">
        <QrField value={value} onChange={onChange} withPlacement={!qrInlineOnly} />
      </FormGroup>
    </div>
  )
}
