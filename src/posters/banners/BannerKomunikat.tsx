import type { PosterProps } from '../../types'
import { CLUB_NAME, SITE_URL } from '../copy'
import { withPlaceholders } from '../fallback'
import { PosterText } from '../blocks/PosterText'
import { resolveScheme } from '../schemes'
import { useBannerLayout } from '../shape'
import { fontMono, leading } from '../theme'
import { Badge } from '../blocks/Badge'
import { PosterAutoFit } from '../blocks/PosterAutoFit'
import { posterFit, posterFitMin } from '../blocks/posterFit'
import { PosterFrame } from '../blocks/PosterFrame'
import { Sygnet } from '../blocks/Sygnet'
import { FadingTriangles } from '../blocks/Triangle'
import { Wedges } from '../blocks/Wedges'
import { BANNER_SYGNET_W, BannerFooter, NAME_TRACKING, BannerEventLine, TitleSpacer, TITLE_BLOCK_FLEX, BANNER_TITLE_FLOOR } from './common'

// KOMUNIKAT ROZSZERZONY (baner) — nazwa koła na tle klinów w kolorze akcentu.
export function BannerKomunikat({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('komunikat', scheme, accent)
  const { padX, padY } = useBannerLayout(data.bannerFbMargins !== false)

  return (
    <PosterFrame vars={cssVars} style={{ padding: `${padY}px ${padX}px` }}>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16, position: 'relative', zIndex: 1 }}>
        <Sygnet name={sygnet} width={BANNER_SYGNET_W} />
        <TitleSpacer height={54} gap={16} />
        <PosterAutoFit min={posterFitMin(BANNER_TITLE_FLOOR, 62)} style={{ flex: TITLE_BLOCK_FLEX, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820 }}>
          <Badge background="var(--accent)" color="var(--badge-text)" style={{ fontSize: 18, padding: '8px 14px' }}>SKNM</Badge>
          <PosterText path="bannerTitle" value={raw.bannerTitle} fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={{ fontSize: posterFit(62), lineHeight: leading(1), fontWeight: 800, letterSpacing: NAME_TRACKING, fontKerning: 'none', textWrap: 'balance' }} />
          <BannerEventLine data={data} lang={lang} />
        </PosterAutoFit>
        <BannerFooter
          qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant}
          lead={<div style={{ font: `700 16px ${fontMono}`, letterSpacing: '.12em', opacity: 0.85 }}>{SITE_URL}</div>}
        />
      </div>

      <Wedges />
      <FadingTriangles width={24} height={20} color="var(--accent)" gap={8} left={padX - 36} bottom={padY + 40} />
    </PosterFrame>
  )
}
