import type { PosterProps } from '../types'
import { PosterFooter } from './blocks/PosterFooter'
import { getDay, getMonthShort } from '../utils/formatDate'
import { DEFAULT_BADGE, FREE_ENTRY } from './copy'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { STORY_SAFE_BOTTOM, STORY_SAFE_TOP, usePosterShape } from './shape'
import { fontMono, leading, TITLE_TRACKING } from './theme'
import { Badge } from './blocks/Badge'
import { InfoLine } from './blocks/InfoLine'
import { PosterAutoFit } from './blocks/PosterAutoFit'
import { posterFit, posterFitMin } from './blocks/posterFit'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { Sygnet } from './blocks/Sygnet'
import { PhotoGallery } from './PhotoGallery'

// GOŚĆ — zdjęcie + pas
export function PosterGosc({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, event_date, event_time, logoSlots, qrUrl, qrSide, qrPlacement, photos, hidden, fx } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('gosc', scheme, accent)

  const { shape, height } = usePosterShape()
  // Poziom: zdjęcie obok tekstu zamiast nad nim - pas 1528×600 zostawiałby
  // na tekst za mało wysokości.
  const side = shape === 'landscape'
  const story = shape === 'story'
  // Długi tytuł zmniejsza font, zanim pas zabierze zdjęciu więcej niż tyle.
  const photoMin = Math.round(height * 0.45)
  const showDate = !hidden('event_date') || !hidden('event_time')
  const dateBox = showDate && (
    <div
      style={{
        background: 'var(--date-bg)', color: 'var(--date-text)', padding: '18px 26px', display: 'flex', flexDirection: 'column', alignItems: 'center',
        // Ramka tylko przy metalu (ciemne pudełko na ciemnym tle); 2px jak linie Konferencji.
        ...(cssVars['--date-border'] && { boxShadow: 'inset 0 0 0 2px var(--date-border)' }),
        ...(side ? { alignSelf: 'flex-end' } : { position: 'absolute', top: -56, right: 72 }),
      }}
    >
      <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 0.9, ...fx('event_date') }}>{getDay(event_date)}</div>
      <div style={{ font: `700 22px ${fontMono}`, letterSpacing: '.12em', ...(cssVars['--date-sub-text'] && { color: 'var(--date-sub-text)' }) }}>
        <span style={fx('event_date')}>{getMonthShort(event_date, { upperCase: true, lang })}</span>
        {event_time && !hidden('event_time') && <> <span>{event_time}</span></>}
      </div>
    </div>
  )

  return (
    <PosterFrame vars={cssVars} style={side ? { flexDirection: 'row' } : undefined}>
      <PhotoGallery
        photos={photos.photo}
        label={<>zdjęcie prelegenta<br />{side ? '640 × 1080' : 'szer. 1080'}</>}
        // Zdjęcie bierze całą wysokość, której nie zajmuje pas z tekstem - pas
        // ma wysokość treści, więc maleje po ukryciu pól, a w Story zdjęcie rośnie.
        style={side ? { width: 640, height: '100%', flex: '0 0 auto' } : { flex: '1 0 0', minHeight: photoMin }}
      >
        {/* W Story sygnet schodzi pod strefę Instagrama, więc trójkąt jest większy. */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: story ? 520 : 420, height: story ? 520 : 420, background: 'var(--sygnet-bg, var(--accent))', clipPath: 'polygon(0 0,100% 0,0 100%)', display: 'flex', alignItems: 'flex-start', padding: `${story ? STORY_SAFE_TOP + 22 : 72}px 0 0 72px`, boxSizing: 'border-box' }}>
          <Sygnet name={sygnet} />
        </div>
      </PhotoGallery>

      <div style={{ flex: side ? 1 : '0 1 auto', minHeight: 0, padding: side ? 72 : `56px 72px ${story ? STORY_SAFE_BOTTOM : 72}px`, gap: 40, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' }}>
        {dateBox}

        <PosterAutoFit min={posterFitMin(36, 68)} style={{ flex: '0 1 auto', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820 }}>
          <Badge color="var(--accent)" style={fx('badge')} field={{ path: 'badge', value: raw.badge, fallback: DEFAULT_BADGE.seminarium[lang], label: 'Etykieta' }} />
          <PosterText
            path="title"
            value={raw.title}
            fallback={PLACEHOLDERS.title}
            multiline
            label="Tytuł"
            style={{ fontSize: posterFit(68), fontWeight: 800, lineHeight: leading(0.98), letterSpacing: TITLE_TRACKING, fontKerning: 'none', whiteSpace: 'pre-line', ...fx('title') }}
          />
          <InfoLine
            parts={[{ field: { path: 'speaker', value: raw.speaker, fallback: PLACEHOLDERS.speaker, label: 'Prelegent / organizator' }, hidden: hidden('speaker') }]}
            secondLine={{ path: 'location', value: raw.location, fallback: PLACEHOLDERS.location, label: 'Lokalizacja' }}
            secondLineHidden={hidden('location')}
            style={{ fontSize: 28, color: 'var(--muted-text)', lineHeight: 1.35 }}
          />
        </PosterAutoFit>

        <PosterFooter
          qrUrl={qrUrl} qrSide={qrSide} qrPlacement={qrPlacement} slots={logoSlots} variant={logoVariant}
          lead={
            <PosterText
              path="badge2"
              value={raw.badge2}
              fallback={FREE_ENTRY[lang]}
              label="Linia na dole"
              style={{ fontSize: 22, fontWeight: 600, color: 'var(--accent)', ...fx('badge2') }}
            />
          }
        />
      </div>
    </PosterFrame>
  )
}
