import { createElement } from 'react'
import type { CSSProperties, KeyboardEvent, ReactElement } from 'react'
import { RichEditable, RichText, toPlain } from '../../richText'
import type { EditableTag } from '../../richText'
import type { ListItem } from '../../types'
import { usePosterEdit } from '../edit'
import { usePeerTexts } from '../evenHeight'

export interface PosterTextProps {
  path: string
  // Surowa wartość z formularza (może być pusta).
  value: string | null | undefined
  // Wartość przykładowa / domyślna, gdy pole jest puste.
  fallback?: string
  as?: EditableTag
  style?: CSSProperties
  multiline?: boolean
  // Pole w linii: bez wyrównań.
  inline?: boolean
  // Wielkie litery przez CSS `text-transform` - zapis zostaje bez zmian.
  transform?: 'uppercase'
  // Dostępna nazwa edytora, np. „Tytuł".
  label: string
  // Pozycja listy (`lists.…`): lista, którą szablon rysuje, gdy w formularzu jej brak.
  listSeed?: ListItem[]
}

// Tekst plakatu, który na podglądzie w edytorze można kliknąć i zmienić.
export function PosterText(props: PosterTextProps): ReactElement {
  const { editable } = usePosterEdit()
  const peers = usePeerTexts(props.path)
  // Dwa osobne komponenty jak w slajdach: przełączenie trybu montuje element od nowa.
  const Field = editable ? EditableField : StaticText
  // Krótkie pola w linii (plakietki, podpis po myślniku) nie łamią się, a
  // rezerwacja zmieniłaby ich szerokość.
  if (peers.length === 0 || (props.inline && !props.multiline)) return <Field {...props} />
  return <EvenHeight {...props} peers={peers} Field={Field} />
}

const CELL: CSSProperties = { gridArea: '1 / 1', minWidth: 0 }

// Wszystkie teksty leżą w jednej komórce siatki, więc ma ona wysokość
// najdłuższego; widać tylko własny. Styl pola przejmuje opakowanie.
function EvenHeight({ peers, Field, ...props }: PosterTextProps & { peers: readonly string[]; Field: (props: PosterTextProps) => ReactElement }) {
  const { as = 'div', inline, multiline } = props
  const style = textStyle(props)
  const whiteSpace = style?.whiteSpace ?? (multiline && !inline ? 'pre-line' : undefined)
  // Bez siatki kopie ułożyłyby się jedna pod drugą.
  const display = style?.display === 'inline-block' ? 'inline-grid' : style?.display
  const outer: CSSProperties = { ...style, whiteSpace, display: display ?? (inline ? 'inline-grid' : 'grid') }
  return createElement(
    as,
    { style: outer },
    <Field {...props} transform={undefined} style={{ ...CELL, whiteSpace }} />,
    peers.map((text, i) => createElement(as, { key: i, 'aria-hidden': true, style: { ...CELL, visibility: 'hidden', pointerEvents: 'none' } }, <RichText value={text} inline={inline || !multiline} />)),
  )
}

function textStyle({ style, transform }: PosterTextProps): CSSProperties | undefined {
  return transform ? { ...style, textTransform: transform } : style
}

function StaticText(props: PosterTextProps): ReactElement {
  const { value, fallback, as = 'div', multiline, inline } = props
  // Pusty jak w edycji: bez widocznego tekstu (same znaczniki formatu też).
  const shown = toPlain(value ?? '') === '' ? fallback ?? '' : value ?? ''
  // Wyrównania tylko tam, gdzie pole w edycji je obsługuje (`alignable`).
  // Wiersze widoczne jak w edycji - bez tego eksport i miniatury sklejają wiersze w jeden (#67).
  // Pola w linii (`inline`) dziedziczą white-space z rodzica (np. `pre` w InfoLine).
  const base = textStyle(props)
  const style = multiline && !inline && !base?.whiteSpace ? { ...base, whiteSpace: 'pre-line' as const } : base
  return createElement(as, { style }, <RichText value={shown} inline={inline || !multiline} />)
}

// Cofanie na plakacie nie działa w polu tekstowym (historia formularza jest
// gdzie indziej) - blokujemy je, zanim przeglądarka cofnie DOM pola.
function blockUndo(event: KeyboardEvent<HTMLElement>) {
  if (!(event.ctrlKey || event.metaKey)) return
  const key = event.key.toLowerCase()
  if (key === 'z' || key === 'y') {
    event.preventDefault()
    event.stopPropagation()
  }
}

function EditableField(props: PosterTextProps): ReactElement {
  const { onText } = usePosterEdit()
  const { path, value, fallback, as, multiline = false, inline = false, label, listSeed } = props
  return (
    <RichEditable
      value={value ?? ''}
      onChange={(v) => onText(path, v, listSeed)}
      as={as}
      style={textStyle(props)}
      multiline={multiline}
      alignable={multiline && !inline}
      placeholder={fallback}
      ariaLabel={label}
      marker="data-poster-edit"
      onKeyDownCapture={blockUndo}
    />
  )
}
