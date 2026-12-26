import { useState } from 'react'
import type { PosterProps } from '../types'
import { formatFullDate } from '../utils/formatDate'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { STORY_SAFE_BOTTOM, isPrintShape, usePosterShape } from './shape'
import { PRINT_LOGO_SCALE, TITLE_TRACKING, leading } from './theme'
import { InfoLine } from './blocks/InfoLine'
import { LogoSlots } from './blocks/LogoSlots'
import type { LogoSlotSource } from './blocks/LogoSlots'
import { PosterAutoFit } from './blocks/PosterAutoFit'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { QrSlot } from './blocks/QrSlot'
import { Sygnet } from './blocks/Sygnet'
import { fitLogoHeight } from './blocks/logoFit'
import { posterFit, posterFitMin } from './blocks/posterFit'
import { PhotoGallery } from './PhotoGallery'

// Ramka wokół zdjęcia w kolorze pasa.
const FRAME = 16
const PAD_X = 64
const PAD_Y = 46
const TITLE_BOX = 122
const ROW_GAP = 18
const TITLE_PX = 60
const TITLE_FLOOR_PX = 30
const LINE_PX = 30
const LINE_FLOOR_PX = 20
// Szerokość, której logotypy nigdy nie zabierają linii z datą i miejscem.
const LINE_MIN_W = 300

// Sygnet, logotypy i kod QR mają wspólną wysokość. Uczelnia wymaga co najmniej 64 px
// logo PK w pliku: MARK_PX spełnia to wprost, a MARK_MIN_PX dzięki eksportowi
// ×2 (`exportScale` w rejestrze).
const MARK_PX = 64
const MARK_MIN_PX = 32
const MARK_CLEAR = 9
const SYGNET_RATIO = 1213 / 1050

const TITLE_NOTICE = 'Tytuł nie mieści się na pasku — skróć go albo zmniejsz rozmiar tytułu.'
const LINE_NOTICE = 'Data i miejsce nie mieszczą się na pasku — skróć nazwę miejsca.'

const slotKey = (slot: LogoSlotSource) => (typeof slot === 'string' ? slot : 'pk' in slot ? `pk:${slot.pk}` : 'sknm')

// FOTORELACJA — jedno duże zdjęcie w ramce i pas o stałej wysokości: tytuł,
// a pod nim data z miejscem i znaki. Długi tekst maleje, pas nie rośnie.
export function PosterFotorelacja({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, event_date, logoSlots, qrUrl, qrSide, photos, hidden, fx, titleScale, textScale } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('fotorelacja', scheme, accent)
  const { shape, width } = usePosterShape()
  const story = shape === 'story'
  const k = isPrintShape(shape) ? PRINT_LOGO_SCALE : 1
  const rowHeight = MARK_PX * k

  // Proporcje logotypów po wczytaniu, pod adresem grafiki.
  const [ratios, setRatios] = useState<Record<string, number>>({})
  const hasQr = qrUrl.trim() !== ''
  const showLine = !hidden('event_date') || !hidden('location')
  const markHeight = fitLogoHeight({
    wanted: rowHeight,
    min: MARK_MIN_PX * k,
    avail: width - 2 * PAD_X - (showLine ? LINE_MIN_W : 0) - (hasQr ? rowHeight + 2 * MARK_CLEAR : 0),
    ratios: [SYGNET_RATIO, ...logoSlots.map((slot) => ratios[slotKey(slot)])],
    qrInRow: false,
    clear: MARK_CLEAR,
  })
  const bandHeight = 2 * PAD_Y + TITLE_BOX + ROW_GAP + rowHeight
  const qr = <QrSlot value={qrUrl} size={rowHeight} clear={0} />

  return (
    <PosterFrame vars={cssVars} style={{ padding: FRAME, paddingBottom: story ? FRAME : 0, justifyContent: 'flex-start' }}>
      <PhotoGallery photos={photos.photo} label={<>zdjęcie z wydarzenia<br />szer. {width - 2 * FRAME}</>} style={{ flex: '1 1 0', minHeight: 0 }} />

      <div
        data-band
        style={{
          height: bandHeight, flex: '0 0 auto', boxSizing: 'border-box', padding: `${PAD_Y}px ${PAD_X}px`, background: 'var(--page-bg)',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          // W Story zdjęcie wypełnia całą ramkę, a pas leży na nim nad strefą Instagrama.
          ...(story ? { position: 'absolute', left: 0, right: 0, bottom: STORY_SAFE_BOTTOM } : { margin: `0 -${FRAME}px` }),
        }}
      >
        <PosterAutoFit style={{ maxHeight: TITLE_BOX }} min={posterFitMin(TITLE_FLOOR_PX, TITLE_PX * titleScale)} notice={TITLE_NOTICE}>
          <PosterText
            path="title"
            value={raw.title}
            fallback={PLACEHOLDERS.title}
            multiline
            label="Tytuł"
            style={{ fontSize: posterFit(TITLE_PX * titleScale), fontWeight: 800, lineHeight: leading(1, titleScale), letterSpacing: TITLE_TRACKING, fontKerning: 'none', whiteSpace: 'pre-line', textWrap: 'balance', ...fx('title') }}
          />
        </PosterAutoFit>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 * MARK_CLEAR, height: rowHeight }}>
          <div data-footer-lead style={{ flex: '1 1 0', minWidth: 0, height: '100%', display: 'flex', alignItems: 'center', gap: 2 * MARK_CLEAR }}>
            {hasQr && qrSide === 'left' && <div data-qr-inline="left">{qr}</div>}
            <PosterAutoFit style={{ flex: '1 1 0', minWidth: 0, maxHeight: '100%' }} min={posterFitMin(LINE_FLOOR_PX, LINE_PX * textScale)} notice={LINE_NOTICE}>
              <InfoLine
                parts={[
                  { text: formatFullDate(event_date, lang), hidden: hidden('event_date') },
                  { field: { path: 'location', value: raw.location, fallback: PLACEHOLDERS.location, label: 'Lokalizacja' }, hidden: hidden('location') },
                ]}
                style={{ fontSize: posterFit(LINE_PX * textScale), fontWeight: 500, lineHeight: 1.2, color: 'var(--muted-text)' }}
              />
            </PosterAutoFit>
          </div>
          {hasQr && qrSide === 'right' && qr}
          <div data-marks style={{ display: 'flex', alignItems: 'center', flex: '0 0 auto', gap: MARK_CLEAR, marginRight: -MARK_CLEAR }}>
            <div style={{ padding: MARK_CLEAR }}>
              <Sygnet name={sygnet} width={markHeight * SYGNET_RATIO} style={{ height: markHeight }} />
            </div>
            <LogoSlots
              slots={logoSlots} variant={logoVariant} height={markHeight} clear={MARK_CLEAR}
              onRatio={(i, ratio) => {
                const key = slotKey(logoSlots[i])
                setRatios((prev) => (Math.abs((prev[key] ?? 0) - ratio) < 0.01 ? prev : { ...prev, [key]: ratio }))
              }}
            />
          </div>
        </div>
      </div>
    </PosterFrame>
  )
}
