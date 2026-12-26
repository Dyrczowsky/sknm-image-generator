import type { PosterProps } from '../../types'
import { CLUB_NAME, SITE_URL } from '../copy'
import { withPlaceholders } from '../fallback'
import { PosterText } from '../blocks/PosterText'
import { resolveScheme } from '../schemes'
import { useBannerLayout } from '../shape'
import { BrandingText } from '../blocks/BrandingText'
import { PosterAutoFit } from '../blocks/PosterAutoFit'
import { posterFit, posterFitMin } from '../blocks/posterFit'
import { PosterFrame } from '../blocks/PosterFrame'
import { Sygnet } from '../blocks/Sygnet'
import { FadingTriangles } from '../blocks/Triangle'
import { Wedges } from '../blocks/Wedges'
import { BANNER_SYGNET_W, BannerFooter, NAME_TRACKING, BannerEventLine, TitleSpacer, TITLE_BLOCK_FLEX, BANNER_TITLE_FLOOR } from './common'
import { leading } from '../theme'

// WYKŁAD (baner) — nazwa koła na tle klinów, stos trójkątów przy lewej krawędzi.
export function BannerWyklad({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('wyklad', scheme, accent)
  const { padX, padY } = useBannerLayout(data.bannerFbMargins !== false)

  return (
    <PosterFrame vars={cssVars} style={{ padding: `${padY}px ${padX}px` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
        <Sygnet name={sygnet} width={BANNER_SYGNET_W} />
        <BrandingText lines={[SITE_URL.toUpperCase()]} opacity={0.85} style={{ fontSize: 18 }} />
      </div>

      <TitleSpacer height={65} />
      <PosterAutoFit min={posterFitMin(BANNER_TITLE_FLOOR, 76)} style={{ flex: TITLE_BLOCK_FLEX, display: 'flex', flexDirection: 'column', gap: 14, position: 'relative', zIndex: 1 }}>
        <PosterText path="bannerTitle" value={raw.bannerTitle} fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={{ fontSize: posterFit(76), lineHeight: leading(0.96), maxWidth: 960, fontWeight: 800, letterSpacing: NAME_TRACKING, fontKerning: 'none', textWrap: 'balance' }} />
        <BannerEventLine data={data} lang={lang} />
      </PosterAutoFit>

      <BannerFooter qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant} style={{ position: 'relative', zIndex: 1 }} />

      <Wedges />
      <FadingTriangles width={24} height={20} color="var(--chips)" gap={8} left={padX - 36} bottom={padY} />
    </PosterFrame>
  )
}
