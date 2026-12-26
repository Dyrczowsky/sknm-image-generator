import type { PosterProps } from '../../types'
import { CLUB_NAME, SITE_URL } from '../copy'
import { withPlaceholders } from '../fallback'
import { PosterText } from '../blocks/PosterText'
import { resolveScheme } from '../schemes'
import { BANNER_PAD, useBannerLayout } from '../shape'
import { PosterAutoFit } from '../blocks/PosterAutoFit'
import { posterFit, posterFitMin } from '../blocks/posterFit'
import { PosterFrame } from '../blocks/PosterFrame'
import { Sygnet } from '../blocks/Sygnet'
import { PhotoGallery } from '../PhotoGallery'
import { BANNER_SYGNET_W, BannerFooter, NAME_TRACKING, BannerEventLine, TitleSpacer, TITLE_BLOCK_FLEX, BANNER_TITLE_FLOOR } from './common'
import { leading } from '../theme'

const FRAME = 16
// Część zdjęcia wewnątrz bezpiecznej kolumny; reszta wychodzi na lewy margines.
const PHOTO_W = 440

// FOTORELACJA (baner) — zdjęcie w ramce po lewej, nazwa koła po prawej.
export function BannerFotorelacja({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide, photos } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('fotorelacja', scheme, accent)
  const { padX, padY } = useBannerLayout(data.bannerFbMargins !== false)

  return (
    <PosterFrame vars={cssVars} style={{ flexDirection: 'row' }}>
      <PhotoGallery
        photos={photos.photo}
        label={<>zdjęcie</>}
        style={{ width: padX + PHOTO_W - FRAME, margin: `${FRAME}px 0 ${FRAME}px ${FRAME}px`, flex: '0 0 auto' }}
        labelStyle={{ fontSize: 18 }}
      />

      <div style={{ flex: 1, minWidth: 0, padding: `${padY}px ${padX}px ${padY}px ${BANNER_PAD}px`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
        <Sygnet name={sygnet} width={BANNER_SYGNET_W} />

        <TitleSpacer height={87} gap={16} />
        <PosterAutoFit min={posterFitMin(BANNER_TITLE_FLOOR, 50)} style={{ flex: TITLE_BLOCK_FLEX, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <PosterText path="bannerTitle" value={raw.bannerTitle} fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={{ fontSize: posterFit(50), lineHeight: leading(1), fontWeight: 800, letterSpacing: NAME_TRACKING, fontKerning: 'none', textWrap: 'balance' }} />
          <BannerEventLine data={data} lang={lang} />
        </PosterAutoFit>

        <BannerFooter
          qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant}
          lead={<div style={{ fontSize: 20, fontWeight: 600, color: 'var(--muted-text)', paddingBottom: 6 }}>{SITE_URL}</div>}
        />
      </div>
    </PosterFrame>
  )
}
