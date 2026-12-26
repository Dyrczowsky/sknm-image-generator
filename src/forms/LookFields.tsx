import type { FormProps } from '../types'
import { FormGroup, PANEL_STACK } from './FormGroup'
import { LogosField } from './LogosField'

// Wygląd (zakładka „Wygląd"): wspólny dla wszystkich layoutów i dla banera -
// logotypy w stopce. Rozmiar tekstu szablony dobierają same (PosterAutoFit).
export function LookFields({ value, onChange }: FormProps) {
  return (
    <div className={PANEL_STACK}>
      <FormGroup title="Logotypy">
        <LogosField value={value} onChange={onChange} />
      </FormGroup>
    </div>
  )
}
