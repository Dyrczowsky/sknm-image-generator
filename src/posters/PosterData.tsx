import type { PosterProps } from '../types'
import { PosterFooter } from './blocks/PosterFooter'
import { getDay, getMonthShort } from '../utils/formatDate'
import { BRANDING_EVENT } from './copy'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { usePosterShape } from './shape'
import { fontMono, leading, TITLE_TRACKING, typography } from './theme'
import { BrandingText } from './blocks/BrandingText'
import { InfoLine } from './blocks/InfoLine'
import { PosterAutoFit } from './blocks/PosterAutoFit'
import { posterFit, posterFitMin } from './blocks/posterFit'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { Sygnet } from './blocks/Sygnet'
import { Triangle } from './blocks/Triangle'
import { PhotoGallery } from './PhotoGallery'

const TRIANGLE_COLORS = ['var(--tri1)', 'var(--tri2)', 'var(--tri3)']

// DATA — liczba jako grafika
export function PosterData({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, event_date, event_time, logoSlots, qrUrl, qrSide, qrPlacement, photos, hidden, fx, wideSubtitle } = withPlaceholders(data)
  const { height } = usePosterShape()
  const { cssVars, sygnet, logoVariant } = resolveScheme('data', scheme, accent)

  return (
    <PosterFrame vars={cssVars} padding={72}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <BrandingText lines={BRANDING_EVENT[lang]} style={{ textAlign: 'left' }} />
        <Sygnet name={sygnet} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', margin: '-40px 0' }}>
        <div style={{ fontSize: 520, fontWeight: 800, lineHeight: 0.72, letterSpacing: '-.03em', ...fx('event_date') }}>
          {getDay(event_date)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 28, paddingTop: 40 }}>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 0.9, color: 'var(--month-color)', letterSpacing: TITLE_TRACKING, ...fx('event_date') }}>
            {getMonthShort(event_date, { upperCase: true, lang })}
          </div>
          <div style={{ font: `700 26px ${fontMono}`, letterSpacing: '.1em', ...fx('event_time') }}>{event_time}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 36, alignItems: 'flex-end' }}>
        <PhotoGallery
          photos={photos.photo}
          label={<>zdjęcie<br />z wydarzenia</>}
          style={{ width: 230, height: 230, flex: '0 0 auto', borderRadius: 999 }}
          labelStyle={{ font: `400 18px ${fontMono}` }}
        />
        <PosterAutoFit min={posterFitMin(32, 60)} style={{ flex: '1 1 0', minWidth: 0, maxHeight: Math.round(height * 0.25), display: 'flex', flexDirection: 'column', gap: 18 }}>
          <PosterText
            path="title"
            value={raw.title}
            fallback={PLACEHOLDERS.title}
            multiline
            label="Tytuł"
            style={{ fontSize: posterFit(60), fontWeight: 800, lineHeight: leading(1), letterSpacing: TITLE_TRACKING, color: 'var(--title)', fontKerning: 'none', whiteSpace: 'pre-line', ...fx('title') }}
          />
          <InfoLine
            parts={[{ field: { path: 'subtitle', value: raw.subtitle, multiline: true, label: 'Opis / podtytuł' }, hidden: hidden('subtitle') }]}
            partsStyle={{ fontSize: posterFit(typography.body.fontSize, 22), lineHeight: leading(typography.body.lineHeight), whiteSpace: 'pre-line' }}
            secondLine={{ path: 'location', value: raw.location, fallback: PLACEHOLDERS.location, label: 'Lokalizacja' }}
            secondLineHidden={hidden('location')}
            style={{ color: 'var(--muted-text)', maxWidth: wideSubtitle ? undefined : '24ch' }}
          />
        </PosterAutoFit>
      </div>

      <PosterFooter
        qrUrl={qrUrl} qrSide={qrSide} qrPlacement={qrPlacement} slots={logoSlots} variant={logoVariant}
        lead={
          <div style={{ display: 'flex', gap: 6 }}>
            {TRIANGLE_COLORS.map((color) => (
              <Triangle key={color} width={56} height={44} color={color} />
            ))}
          </div>
        }
      />
    </PosterFrame>
  )
}
