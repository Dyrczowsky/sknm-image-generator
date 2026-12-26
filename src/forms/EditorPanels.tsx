import type { FormProps, PosterLang, RegistryEntry } from '../types'
import { FormBanner } from './FormBanner'
import { FormGroup, PANEL_STACK } from './FormGroup'
import { LogosField } from './LogosField'

// Styk między powłoką edytora (`src/pages/EditorPage.tsx`) a formularzami.
// Powłoka renderuje `ContentPanel` w zakładce „Treść" i nie wie nic więcej
// o formularzach - ich podział i wygląd zmienia się wyłącznie w `src/forms/`.
// Panel jest zawsze zamontowany (nieaktywny jest `hidden`), więc nie opakowuje
// się w `<form>` ani w padding.
export interface EditorPanelProps extends FormProps {
  // Wpis rejestru wybranego szablonu (`undefined`, gdy żaden nie jest wybrany).
  poster: RegistryEntry | undefined
  // Rodzaj grafiki „Baner": wspólny, krótki formularz zamiast formularza layoutu.
  banner: boolean
  // Język plakatu (podpowiedź nazwy koła w formularzu banera).
  lang?: PosterLang
}

// Zakładka „Treść": grupy layoutu (`Form` z rejestru) albo banera, a na samym
// dole „Logotypy" - takie same dla każdego layoutu i dla banera.
export function ContentPanel({ poster, banner, lang, value, onChange }: EditorPanelProps) {
  if (!poster) return null
  const LayoutForm = poster.Form
  return (
    <div className={PANEL_STACK}>
      {/* Pola tylko plakatu zostają w stanie i wracają po przejściu na „Social media i druk". */}
      {banner ? (
        <FormBanner value={value} onChange={onChange} photo={poster.bannerPhoto} agenda={poster.bannerAgenda} lang={lang} />
      ) : (
        <LayoutForm value={value} onChange={onChange} />
      )}
      <FormGroup title="Logotypy">
        <LogosField value={value} onChange={onChange} />
      </FormGroup>
    </div>
  )
}
