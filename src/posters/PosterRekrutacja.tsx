import type { PosterProps } from '../types'
import { PosterFooter } from './blocks/PosterFooter'
import { getDay, getMonthShort } from '../utils/formatDate'
import { BRANDING_FULL, DEFAULT_BADGE, RECRUITMENT_PITCH, SITE_URL, SOCIAL_HANDLE } from './copy'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { usePosterShape } from './shape'
import { fontMono, leading, TITLE_TRACKING } from './theme'
import { Badge } from './blocks/Badge'
import { BrandingText } from './blocks/BrandingText'
import { InfoLine } from './blocks/InfoLine'
import { PosterAutoFit } from './blocks/PosterAutoFit'
import { posterFit, posterFitMin } from './blocks/posterFit'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { Sygnet } from './blocks/Sygnet'

// Górna krawędź dolnej bandy: zygzak z sześciu zębów o głębokości 130 px.
const BAND_ZIGZAG =
  'polygon(0 130px,8.33% 0,16.66% 130px,25% 0,33.33% 130px,41.66% 0,50% 130px,58.33% 0,66.66% 130px,75% 0,83.33% 130px,91.66% 0,100% 130px,100% 100%,0 100%)'

// REKRUTACJA — wzór z sygnetu
export function PosterRekrutacja({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, event_date, event_time, logoSlots, qrUrl, qrSide, hidden, fx } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('rekrutacja', scheme, accent)
  const { kx, shape } = usePosterShape()

  return (
    <PosterFrame vars={cssVars} padding={72}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative' }}>
        <Sygnet name={sygnet} />
        <BrandingText lines={BRANDING_FULL[lang]} />
      </div>

      <PosterAutoFit min={posterFitMin(48, 150)} style={{ flex: '0 1 auto', margin: '24px 0', display: 'flex', flexDirection: 'column', gap: 26, position: 'relative', maxWidth: 900 * kx }}>
        <PosterText
          path="title"
          value={raw.title}
          fallback={PLACEHOLDERS.title}
          multiline
          label="Tytuł"
          style={{ fontSize: posterFit(150), fontWeight: 800, lineHeight: leading(0.88), letterSpacing: TITLE_TRACKING, fontKerning: 'none', whiteSpace: 'pre-line', ...fx('title') }}
        />
        <PosterText
          path="subtitle"
          value={raw.subtitle}
          fallback={RECRUITMENT_PITCH[lang]}
          multiline
          label="Opis / podtytuł"
          style={{ fontSize: posterFit(38, 26), fontWeight: 600, lineHeight: leading(1.3), color: 'var(--sub-color)', whiteSpace: 'pre-line', ...fx('subtitle') }}
        />
      </PosterAutoFit>

      {/* Pas + stopka jako jedna bryła: górna krawędź to zygzak (dekoracja),
          poniżej dolin lity granat, na którym siedzi tekst stopki. */}
      <div
        style={{
          position: 'relative', color: 'var(--footer-text)', background: 'var(--band)',
          margin: '0 -72px -72px', padding: '150px 72px 72px',
          clipPath: BAND_ZIGZAG,
        }}
      >
        {/* Layout wypełniony po brzegi - wiersz z kodem nad stopką wypchnąłby
            ją poza kadr, więc kod zawsze stoi w rzędzie stopki. */}
        <PosterFooter
          qrUrl={qrUrl} qrSide={qrSide} qrPlacement="inline" slots={logoSlots} variant={logoVariant}
          gap={32}
          // Pod wielkim tytułem jest zapas tylko w pionie (A2-A4); w kwadracie
          // i poziomie spiętrzona stopka wypchnęłaby logotypy poza kadr.
          stack={shape === 'portrait'}
          lead={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Badge color="var(--badge-color)" style={{ font: `700 26px ${fontMono}`, letterSpacing: '.1em', ...fx('badge') }}
                field={{ path: 'badge', value: raw.badge, fallback: DEFAULT_BADGE.rekrutacja[lang], label: 'Etykieta' }}
              />
              <InfoLine
                parts={[
                  { text: `${getDay(event_date)} ${getMonthShort(event_date, { lang })}`, hidden: hidden('event_date') },
                  { text: event_time, hidden: hidden('event_time') },
                  { field: { path: 'location', value: raw.location, fallback: PLACEHOLDERS.location, label: 'Lokalizacja' }, hidden: hidden('location') },
                ]}
                style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.05, fontKerning: 'none', whiteSpace: 'nowrap' }}
              />
              <div style={{ fontSize: 26, fontWeight: 500, opacity: 0.85 }}>
                {SITE_URL}
                {!hidden('speaker') && (
                  <>
                    {' · '}
                    <PosterText as="span" path="speaker" value={raw.speaker} fallback={SOCIAL_HANDLE} inline label="Profil w stopce (obok adresu strony)" />
                  </>
                )}
              </div>
            </div>
          }
        />
      </div>
    </PosterFrame>
  )
}
