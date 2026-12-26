import { PosterFooter } from './blocks/PosterFooter'
import type { PosterProps } from '../types'
import { BRANDING_FULL, DEFAULT_BADGE } from './copy'
import { useOptionalText } from './evenHeight'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { usePosterShape } from './shape'
import { fontMono, leading, TITLE_TRACKING } from './theme'
import { Badge } from './blocks/Badge'
import { BigDateNumber } from './blocks/BigDateNumber'
import { BrandingText } from './blocks/BrandingText'
import { InfoLine } from './blocks/InfoLine'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { Sygnet } from './blocks/Sygnet'

// GALA — złoto na grafitowym
export function PosterGala({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, event_date, event_time, logoSlots, qrUrl, qrSide, qrPlacement, hidden, fx, titleScale, textScale, wideSubtitle } = withPlaceholders(data)
  const subtitle = useOptionalText('subtitle', raw.subtitle)
  const { cssVars, sygnet, logoVariant } = resolveScheme('gala', scheme, accent)
  const { kx, ky } = usePosterShape()

  return (
    <PosterFrame vars={cssVars} padding={72}>
      <div style={{ position: 'absolute', bottom: 0, right: 0, width: 880 * kx, height: 700 * ky, background: 'var(--panel-br)', clipPath: 'polygon(100% 0,100% 100%,0 100%)' }} />
      <div style={{ position: 'absolute', top: 232, left: 0, right: 0, height: 1, background: 'linear-gradient(to right, transparent 0, var(--gold) 18%, var(--gold) 82%, transparent 100%)' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
        <Sygnet name={sygnet} />
        <BrandingText lines={BRANDING_FULL[lang]} color="var(--gold)" />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 30, position: 'relative', zIndex: 1 }}>
        <Badge color="var(--gold)" style={{ font: `700 24px ${fontMono}`, letterSpacing: '.2em', ...fx('badge') }}
          field={{ path: 'badge', value: raw.badge, fallback: DEFAULT_BADGE.gala[lang], label: 'Etykieta' }}
        />
        <PosterText
          path="title"
          value={raw.title}
          fallback={PLACEHOLDERS.title}
          multiline
          label="Tytuł"
          style={{ fontSize: 126 * titleScale, fontWeight: 800, lineHeight: leading(0.94, titleScale), letterSpacing: TITLE_TRACKING, fontKerning: 'none', whiteSpace: 'pre-line', ...fx('title') }}
        />
        {(subtitle.shown || subtitle.reserved) && (
          <PosterText
            path="subtitle"
            value={raw.subtitle}
            multiline
            label="Opis / podtytuł"
            style={{ fontSize: 34 * textScale, fontWeight: 500, lineHeight: leading(1.4, textScale), color: 'var(--muted-text)', maxWidth: wideSubtitle ? undefined : '26ch', whiteSpace: 'pre-line', ...fx('subtitle') }}
          />
        )}
      </div>

      <PosterFooter
        qrUrl={qrUrl} qrSide={qrSide} qrPlacement={qrPlacement} slots={logoSlots} variant={logoVariant}
        // Logo rośnie do wysokości bloku daty (do LOGO_MAX_HEIGHT, tyle ile
        // zmieści się w rzędzie), a jego dół stoi na linii dołu tekstu - jak
        // dół wielkiej cyfry. Inne szablony z wielką datą zostają przy LOGO_HEIGHT
        // i środku.
        rowStyle={{ alignItems: 'flex-end' }}
        gap={32}
        style={{ position: 'relative', zIndex: 1 }}
        lead={
          <div style={{ display: 'flex', gap: 20, alignItems: 'last baseline' }}>
            <BigDateNumber event_date={event_date} color="var(--gold)" style={fx('event_date')} lang={lang} />
            <InfoLine
              parts={[
                { text: event_time, hidden: hidden('event_time') },
                { field: { path: 'location', value: raw.location, multiline: true, fallback: PLACEHOLDERS.location, label: 'Lokalizacja' }, hidden: hidden('location') },
              ]}
              // `pre`: Enter w lokalizacji łamie wiersz, ale nic się nie zawija samo.
              style={{ whiteSpace: 'pre' }}
            />
          </div>
        }
      />
    </PosterFrame>
  )
}
