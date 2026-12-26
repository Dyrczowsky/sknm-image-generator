import type { PosterProps } from '../../types'
import { CLUB_NAME, SITE_URL } from '../copy'
import { withPlaceholders } from '../fallback'
import { PosterText } from '../blocks/PosterText'
import { resolveScheme } from '../schemes'
import { useBannerLayout } from '../shape'
import { PosterAutoFit } from '../blocks/PosterAutoFit'
import { posterFit, posterFitMin } from '../blocks/posterFit'
import { PosterFrame } from '../blocks/PosterFrame'
import { Sygnet } from '../blocks/Sygnet'
import { PhotoGallery } from '../PhotoGallery'
import { BANNER_SYGNET_W, BannerFooter, NAME_TRACKING, BannerEventLine, TitleSpacer, TITLE_BLOCK_FLEX, BANNER_TITLE_FLOOR } from './common'
import { leading } from '../theme'

// Zdjęcie: tyle wchodzi w bezpieczną kolumnę (reszta to prawy margines),
// a `SLANT` to poziomy bieg skosu lewej krawędzi.
const PHOTO_W = 440
const SLANT = 170

// WARSZTAT (baner) — skośne zdjęcie przy prawej krawędzi, nazwa koła po lewej.
export function BannerWarsztat({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide, photos } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('warsztat', scheme, accent)
  const { padX, padY } = useBannerLayout(data.bannerFbMargins !== false)

  return (
    <PosterFrame vars={cssVars}>
      <PhotoGallery
        photos={photos.photo}
        label={<>zdjęcie</>}
        style={{ position: 'absolute', top: 0, right: 0, width: padX + PHOTO_W, height: '100%', clipPath: `polygon(${SLANT}px 0,100% 0,100% 100%,0 100%)` }}
        placeholderStyle={{ paddingLeft: SLANT / 2 }}
        labelStyle={{ fontSize: 18 }}
      />

      <div style={{ position: 'absolute', inset: `${padY}px ${padX}px`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
        <Sygnet name={sygnet} width={BANNER_SYGNET_W} />

        <TitleSpacer height={87} gap={16} />
        <PosterAutoFit min={posterFitMin(BANNER_TITLE_FLOOR, 54)} style={{ flex: TITLE_BLOCK_FLEX, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 660 }}>
          <PosterText path="bannerTitle" value={raw.bannerTitle} fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={{ fontSize: posterFit(54), lineHeight: leading(0.98), color: 'var(--title)', fontWeight: 800, letterSpacing: NAME_TRACKING, fontKerning: 'none', textWrap: 'balance' }} />
          <BannerEventLine data={data} lang={lang} />
        </PosterAutoFit>

        {/* Pigułka i stopka w jednym rzędzie: logo leży na zdjęciu, więc slot
            dostaje tło `slot-bg`, jak w wersji kwadratowej. */}
        <BannerFooter
          qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant}
          slotStyle={{ background: 'var(--slot-bg)' }}
          lead={<div style={{ background: 'var(--pill-fill)', color: 'var(--pill-text)', fontSize: 22, fontWeight: 700, padding: '9px 15px', flex: '0 0 auto' }}>{SITE_URL}</div>}
        />
      </div>
    </PosterFrame>
  )
}
