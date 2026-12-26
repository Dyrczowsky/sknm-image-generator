import { PosterFooter } from './blocks/PosterFooter'
import type { PosterProps } from '../types'
import { BRANDING_SHORT, SITE_URL } from './copy'
import { useOptionalText } from './evenHeight'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { fontMono, leading, TITLE_TRACKING } from './theme'
import { BrandingText } from './blocks/BrandingText'
import { PosterAutoFit } from './blocks/PosterAutoFit'
import { posterFit, posterFitMin } from './blocks/posterFit'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { Sygnet } from './blocks/Sygnet'
import { Triangle } from './blocks/Triangle'

// OGŁOSZENIE — wyśrodkowany cytat/komunikat, bez zdjęcia i bez daty.
// Jedyny szablon bez narożnikowego stosu informacji — do krótkich ogłoszeń,
// cytatów i podziękowań.
export function PosterOgloszenie({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide, qrPlacement, fx } = withPlaceholders(data)
  const subtitle = useOptionalText('subtitle', raw.subtitle)
  const { cssVars, sygnet, logoVariant } = resolveScheme('ogloszenie', scheme, accent)

  return (
    <PosterFrame vars={cssVars} padding={72}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Sygnet name={sygnet} />
        <BrandingText lines={BRANDING_SHORT[lang]} opacity={0.85} />
      </div>

      <PosterAutoFit min={posterFitMin(36, 72)} style={{ flex: 1, margin: '24px 0', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 32 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <Triangle width={46} height={40} color="var(--accent)" />
          <Triangle width={46} height={40} color="var(--accent)" />
        </div>
        <PosterText
          path="title"
          value={raw.title}
          fallback={PLACEHOLDERS.title}
          multiline
          label="Treść ogłoszenia / cytatu"
          style={{ fontSize: posterFit(72), fontWeight: 800, lineHeight: leading(1.08), letterSpacing: TITLE_TRACKING, maxWidth: '18ch', textWrap: 'balance', fontKerning: 'none', whiteSpace: 'pre-line', ...fx('title') }}
        />
        {(subtitle.shown || subtitle.reserved) && (
          <div style={{ font: `700 ${24}px ${fontMono}`, letterSpacing: '.1em', color: 'var(--accent)', ...(subtitle.reserved ? { visibility: 'hidden' } : undefined), ...fx('subtitle') }}>
            — <PosterText as="span" path="subtitle" value={raw.subtitle} transform="uppercase" inline label="Autor / podpis" />
          </div>
        )}
      </PosterAutoFit>

      <PosterFooter
        qrUrl={qrUrl} qrSide={qrSide} qrPlacement={qrPlacement} slots={logoSlots} variant={logoVariant}
        lead={<div style={{ font: `700 20px ${fontMono}`, letterSpacing: '.12em', opacity: 0.85 }}>{SITE_URL}</div>}
      />
    </PosterFrame>
  )
}
