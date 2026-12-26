import type { CSSProperties } from 'react'
import type { PosterShape } from '../types'

// Wspólne tokeny wizualne wyciągnięte z projektów plakatów SKNM.
export const colors = {
  navy: '#3C459B',
  navyDark: '#2B3276',
  navyLight: '#4A54B4',
  ink: '#16182F',
  inkPanel: '#1D2040',
  cream: '#F4F2ED',
  creamMuted: '#C9C6BC',
  textMuted: '#3A3A46',
  placeholderBorder: '#B7B3A6',
  placeholderText: '#8A8677',
  placeholderBg: '#DCD8CD',
  placeholderBgAlt: '#EFECE4',
  lime: 'oklch(0.88 0.17 106)',
  limeText: '#232A66',
  coral: 'oklch(0.68 0.17 30)',
  gold: '#84754E',
  // Jaśniejsze złoto na ciemnym tle (Ciekawostka); globalne `gold` zostaje bez zmian.
  goldBright: '#C9A961',
  silver: '#C6C7CB',
  goldPanelText: '#F0EDE4',
  black: '#121212',
  gray: '#8A8D8F',
  grayDark: '#4A4D4F',
  paper: '#E7E4DC',
  slate: '#2A2C2E',
}

export const fontHeading = "Fieldwork, 'Hanken Grotesk', Helvetica, sans-serif"
export const fontMono = "'Space Mono', monospace"

// Światło między literami tytułów (kroju Fieldwork w grubości 800). Przy
// ciaśniejszym ustawieniu (dawniej -.02em do -.045em) sąsiednie litery
// zaczynały się stykać i nachodzić na siebie ("ck", "ko", "wsk").
export const TITLE_TRACKING = '-.008em'

// Wspólna skala typografii dla powtarzających się elementów (blocks/).
// Pojedyncza zmiana tutaj propaguje się do wszystkich szablonów, które
// używają danego bloku.
export const typography = {
  tag: {
    font: `700 22px ${fontMono}`,
    letterSpacing: '.14em',
  },
  branding: {
    font: `700 22px ${fontMono}`,
    letterSpacing: '.16em',
    lineHeight: 1.7,
  },
  bigDay: {
    fontSize: 104,
    fontWeight: 800,
    lineHeight: 0.86,
    letterSpacing: '-.02em',
  },
  bigMonth: {
    fontSize: 44,
    fontWeight: 600,
    letterSpacing: 0,
  },
  bigTime: {
    font: `700 26px ${fontMono}`,
    letterSpacing: '.1em',
  },
  body: {
    fontSize: 30,
    fontWeight: 500,
    lineHeight: 1.4,
  },
}

// Najmniejsza interlinia nagłówków. W Fieldwork 800 „k”/„ł”
// sięgają 0,697 em nad linię bazową, a „y”/„j”/„g” 0,235 em pod nią - razem
// 0,932 em, więc przy 0,94 ogonek „y” dotykał „k” w wierszu niżej. Przy 1,0
// i 1,12 wiersze tytułu wciąż wyglądały na sklejone (zgłoszenie #43); 1,2
// zostawia ok. 0,27 em odstępu (32 px przy tytule 120 px).
export const MIN_LEADING = 1.2

// Interlinia nagłówków: nigdy ciaśniejsza niż MIN_LEADING.
export function leading(base: number): number {
  return Math.max(MIN_LEADING, base)
}

// Wymiary ramki nadaje PosterFrame z kształtu (patrz shape.ts).
export const posterBaseStyle: CSSProperties = {
  position: 'relative',
  overflow: 'hidden',
  boxSizing: 'border-box',
  fontFamily: fontHeading,
}

// Wysokość logotypów w układzie 1080 px, taka sama w każdym szablonie.
// Uczelnia wymaga logo PK o wysokości co najmniej 64 px. Pole ochronne wokół
// grafiki i odstęp między dwiema grafikami = ¼ tej wysokości - wgrywane pliki
// są bez własnego pola ochronnego, bierze je na siebie padding (LogoSlots).
export const LOGO_HEIGHT = 64
export const LOGO_CLEAR = Math.round(LOGO_HEIGHT / 4)

// Rząd z dodatkowymi logotypami może zmaleć do tej wysokości, zanim stopka się
// spiętrzy. Plik social ma dwa razy więcej pikseli niż układ, więc to dalej
// ponad 64 px.
export const LOGO_MIN_HEIGHT = 48
// Najmniejsza wysokość w stopce, która nie może się spiętrzyć (brak miejsca
// w pionie); w pliku social równo 64 px.
export const LOGO_SQUEEZE_HEIGHT = 32

// Druk (A4/A3/A2 - kształty `portrait`/`landscape`, których nie używa żaden
// format social): logotypy ×1,5, żeby napis był czytelny z kilku kroków.
export const PRINT_LOGO_SCALE = 1.5
// Karuzela na stronie zapisuje układ 2000 px jako 1600 px, więc logo w układzie
// jest o tyle większe - w pliku ma tę samą wysokość co na innych banerach.
export const CAROUSEL_LOGO_SCALE = 1.25

// Rozmiary logotypów stopki w danym kształcie (wszystko w px układu).
export interface LogoSizing {
  height: number
  // Najmniej, do ilu logo może zmaleć, żeby zmieścić rząd (w druku: rozmiar
  // ekranowy - lepiej mniejsze logo w rogu niż rząd zawinięty w dwa).
  fitMin: number
  squeeze: number
  clear: number
}

export function logoSizing(shape: PosterShape): LogoSizing {
  const k = shape === 'portrait' || shape === 'landscape' ? PRINT_LOGO_SCALE : shape === 'carousel' ? CAROUSEL_LOGO_SCALE : 1
  return { height: LOGO_HEIGHT * k, fitMin: LOGO_MIN_HEIGHT, squeeze: LOGO_SQUEEZE_HEIGHT * k, clear: Math.round(LOGO_CLEAR * k) }
}

// Ile grafik/logotypów mieści się w rzędzie stopki przy LOGO_HEIGHT.
export const MAX_GRAPHICS = 4

// Bok kwadratu kodu QR w stopce (patrz PosterFooter). Po lewej kod ma
// wysokość treści stopki obok (`min`-`max`), przy logotypach - wysokość logo.
// `min` 64 px ≈ 12 mm na A4: poniżej wydrukowany kod skanuje się zawodnie.
export interface QrSizing { min: number; max: number }
export const POSTER_QR: QrSizing = { min: 64, max: 96 }
// Baner (układ 624 px) żyje tylko na ekranie, więc kod może zejść do wysokości logo.
export const BANNER_QR: QrSizing = { min: LOGO_HEIGHT, max: 72 }
