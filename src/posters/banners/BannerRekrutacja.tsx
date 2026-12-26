import type { PosterProps } from '../../types'
import { CLUB_NAME, SITE_URL, SOCIAL_HANDLE } from '../copy'
import { withPlaceholders } from '../fallback'
import { PosterText } from '../blocks/PosterText'
import { resolveScheme } from '../schemes'
import { useBannerLayout } from '../shape'
import { fontMono, leading } from '../theme'
import { PosterAutoFit } from '../blocks/PosterAutoFit'
import { posterFit, posterFitMin } from '../blocks/posterFit'
import { PosterFrame } from '../blocks/PosterFrame'
import { Sygnet } from '../blocks/Sygnet'
import { BANNER_SYGNET_W, BannerFooter, NAME_TRACKING, BannerEventLine, TitleSpacer, TITLE_BLOCK_FLEX, BANNER_TITLE_FLOOR } from './common'

// Zygzak pasa: głębokość zęba i jego przybliżona szerokość - liczba zębów
// wynika z szerokości ramki, żeby wzór był równie gęsty w obu banerach.
const TOOTH_H = 44
const TOOTH_W = 164

function zigzag(width: number): string {
  const teeth = Math.max(2, Math.round(width / TOOTH_W))
  const points: string[] = []
  for (let i = 0; i <= teeth * 2; i++) {
    points.push(`${((i / (teeth * 2)) * 100).toFixed(3)}% ${i % 2 === 0 ? `${TOOTH_H}px` : '0'}`)
  }
  return `polygon(${points.join(',')},100% 100%,0 100%)`
}

// REKRUTACJA (baner) — duża nazwa koła, pas z zygzakiem wzdłuż dołu.
export function BannerRekrutacja({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('rekrutacja', scheme, accent)
  const { padX, padY, width } = useBannerLayout(data.bannerFbMargins !== false)

  return (
    <PosterFrame vars={cssVars} style={{ padding: `${padY}px ${padX}px` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative' }}>
        <Sygnet name={sygnet} width={BANNER_SYGNET_W} />
      </div>

      <TitleSpacer height={51} />
      <PosterAutoFit min={posterFitMin(BANNER_TITLE_FLOOR, 72)} style={{ flex: TITLE_BLOCK_FLEX, display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
        <PosterText path="bannerTitle" value={raw.bannerTitle} fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={{ fontSize: posterFit(72), fontWeight: 800, lineHeight: leading(0.94), letterSpacing: NAME_TRACKING, fontKerning: 'none', textWrap: 'balance' }} />
        <BannerEventLine data={data} lang={lang} />
      </PosterAutoFit>

      {/* Pas + stopka jako jedna bryła, jak w wersji kwadratowej - tylko niższa. */}
      <div
        style={{
          position: 'relative', color: 'var(--footer-text)', background: 'var(--band)',
          margin: `0 -${padX}px -${padY}px`, padding: `${TOOTH_H + 10}px ${padX}px ${padY - 12}px`,
          clipPath: zigzag(width),
        }}
      >
        <BannerFooter
          qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant}
          gap={32}
          lead={<div style={{ font: `700 19px ${fontMono}`, letterSpacing: '.1em', color: 'var(--badge-color)', paddingBottom: 8 }}>{`${SITE_URL} · ${SOCIAL_HANDLE}`}</div>}
        />
      </div>
    </PosterFrame>
  )
}
