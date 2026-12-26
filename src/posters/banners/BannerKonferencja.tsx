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
import { BANNER_SYGNET_W, BannerFooter, NAME_TRACKING, BannerEventLine, TitleSpacer, TITLE_BLOCK_FLEX, BANNER_TITLE_FLOOR } from './common'

// Liczba pustych linii po prawej stronie banera.
const RULES = 4
// Szerokość panelu nagłówka wewnątrz bezpiecznej kolumny.
const PANEL_W = 580

// KONFERENCJA (baner) — panel z nazwą koła po lewej, po prawej puste
// linie jak w programie konferencji.
export function BannerKonferencja({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, logoSlots, qrUrl, qrSide } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('konferencja', scheme, accent)
  const { padX, padY } = useBannerLayout(data.bannerFbMargins !== false)

  return (
    <PosterFrame vars={cssVars} style={{ flexDirection: 'row' }}>
      <div style={{ flex: '0 0 auto', width: padX + PANEL_W, boxSizing: 'border-box', background: 'var(--panel)', color: 'var(--panel-text)', padding: `${padY}px 40px ${padY}px ${padX}px`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
        <Sygnet name={sygnet} width={BANNER_SYGNET_W} />
        <TitleSpacer height={237} gap={16} />
        <PosterAutoFit min={posterFitMin(BANNER_TITLE_FLOOR, 44)} style={{ flex: TITLE_BLOCK_FLEX, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Badge color="var(--header-badge)" style={{ fontSize: 18 }}>SKNM</Badge>
          <PosterText path="bannerTitle" value={raw.bannerTitle} fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={{ fontSize: posterFit(44), lineHeight: leading(1.02), fontWeight: 800, letterSpacing: NAME_TRACKING, fontKerning: 'none', textWrap: 'balance' }} />
          <BannerEventLine data={data} lang={lang} />
        </PosterAutoFit>
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: `${padY}px ${padX}px ${padY}px 40px`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
        {/* Puste linie w miejscu programu konferencji - sama dekoracja. */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 52 }}>
          {Array.from({ length: RULES }, (_, i) => (
            <div key={i} style={{ borderTop: `2px solid ${i === 0 ? 'var(--line-first)' : 'var(--line-rest)'}` }} />
          ))}
        </div>

        {/* Prawa kolumna jest wąska: adres w jednym rzędzie z kodem i logo
            wchodził na logotyp, więc stoi linijkę wyżej, a rząd stopki niesie
            tylko kod QR (lewy margines kolumny albo przy logo) i logotypy. */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '0 0 auto' }}>
          <div style={{ font: `700 ${18}px ${fontMono}`, letterSpacing: '.12em', color: 'var(--muted-text)' }}>{SITE_URL}</div>
          <BannerFooter qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant} />
        </div>
      </div>
    </PosterFrame>
  )
}
