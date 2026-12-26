import type { FormProps } from '../types'
import { FIELDS } from './fields'
import type { FieldSpec } from './fields'
import { PosterForm } from './PosterForm'

export const FOTORELACJA_PHOTO_LABEL = 'Zdjęcie z wydarzenia'

export const FOTORELACJA_FIELDS: FieldSpec[] = [FIELDS.title, FIELDS.date, FIELDS.location]

export function FormFotorelacja(props: FormProps) {
  return <PosterForm {...props} fields={FOTORELACJA_FIELDS} photoLabel={FOTORELACJA_PHOTO_LABEL} photoMax={1} qrInlineOnly />
}
