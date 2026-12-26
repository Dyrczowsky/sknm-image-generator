import 'katex/dist/katex.min.css'
import { useLayoutEffect, useRef, useState } from 'react'
import type { PosterProps } from '../types'
import { withPlaceholders } from './fallback'
import { pkLogos } from './logos'
import { resolveScheme } from './schemes'
import { usePosterShape } from './shape'
import { PosterFrame } from './blocks/PosterFrame'
import { QrSlot } from './blocks/QrSlot'
import { Sygnet } from './blocks/Sygnet'
import { BLOCKS_LIST, CONTACT_FIELDS, CONTACT_LIST, groupBlocks, isSplittable } from './naukowy/blocks'
import type { Block } from './naukowy/blocks'
import { BlockView } from './naukowy/BlockView'
import { reportOverflow } from './naukowy/overflow'
import { Pattern } from './naukowy/Pattern'
import { SocialIcon } from './naukowy/SocialIcon'
import { SAMPLE_BLOCKS } from './naukowy/sample'

// Bloki zmniejszają się krokami, aż zmieszczą się w 3 kolumnach.
const SCALE_STEP = 0.05
const MIN_SCALE = 0.7

// Pion/poziom: wymiary daje PosterFrame (PosterShapeContext), kolumny CSS wypełniają resztę.
export function PosterPlakatNaukowy({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { lists, qrUrl, raw } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('plakatNaukowy', scheme, accent)
  const stored = lists[BLOCKS_LIST] as Block[] | undefined
  const blocks = stored?.length ? stored : SAMPLE_BLOCKS
  const seed = stored?.length ? undefined : SAMPLE_BLOCKS
  const storedContact = lists[CONTACT_LIST]?.[0]
  // Bez wpisanych kontaktów stopka pokazuje stronę koła, jak inne plakaty.
  const contact = storedContact && CONTACT_FIELDS.some((f) => storedContact[f]?.trim()) ? storedContact : { www: 'sknm.pk.edu.pl' }
  const pk = raw.pkLogo === 'wiim' || raw.pkLogo === 'kms' ? raw.pkLogo : 'pk'
  // Nazwa koła w jednej linii, bez podpisu uczelni pod spodem.
  const clubLine = lang === 'pl' ? 'Studenckie Koło Naukowe Matematyków PK' : 'Student Science Club of Mathematics, Krakow UT'
  const cols = useRef<HTMLDivElement>(null)
  const { shape } = usePosterShape()
  // Każda zmiana treści albo kształtu zaczyna dopasowanie od pełnego rozmiaru.
  const [fit, setFit] = useState({ blocks, shape, scale: 1 })
  if (fit.blocks !== blocks || fit.shape !== shape) setFit({ blocks, shape, scale: 1 })

  useLayoutEffect(() => {
    const el = cols.current
    if (!el) return
    const measure = () => {
      const overflowing = el.scrollWidth > el.clientWidth + 1
      if (overflowing && fit.scale > MIN_SCALE) setFit({ ...fit, scale: Math.max(MIN_SCALE, fit.scale - SCALE_STEP) })
      else reportOverflow(overflowing)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fit])

  const contacts = CONTACT_FIELDS.filter((f) => contact[f]?.trim())

  return (
    <PosterFrame vars={cssVars} style={{ position: 'relative', overflow: 'hidden', justifyContent: 'flex-start' }}>
      <Pattern />
      {/* Pasek: sygnet | nazwa koła | logo PK. Boczne kolumny mają szerokość logo PK, więc nazwa jest na środku i nic się nie ściska. */}
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: '260px 1fr 260px', alignItems: 'center', gap: 24, padding: '24px 48px', borderBottom: '2px solid color-mix(in srgb, var(--accent) 45%, transparent)' }}>
        <Sygnet name={sygnet} width={80} />
        <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
          <div style={{ fontWeight: 800, fontSize: 28, letterSpacing: '.01em', textWrap: 'balance' }}>{clubLine}</div>
        </div>
        <div style={{ justifySelf: 'end' }}>
          {(raw.showPkLogo ?? true) && <img src={pkLogos[pk][logoVariant ?? 'dark']} alt="PK" style={{ width: 260, display: 'block' }} />}
        </div>
      </div>

      <div ref={cols} style={{ position: 'relative', flex: 1, minHeight: 0, margin: '24px 48px 0', overflow: 'hidden', columnCount: 3, columnFill: 'auto', columnGap: 28 }}>
        {groupBlocks(blocks).map((group) => (
          // Nagłówek jedzie razem z następnym blokiem - nie zostaje sam na dole kolumny.
          // Tekst/listy/ramki mogą przejść na następną kolumnę w połowie, żeby kolumny
          // nie zostawały w 1/3 puste; zdjęcia, wzory i QR zawsze w całości.
          <div key={group[0].block.id} style={{ breakInside: group.some(({ block }) => isSplittable(block.type)) ? 'auto' : 'avoid' }}>
            {group.map(({ block: b, index: i }) => (
              <div key={b.id} style={{ marginBottom: b.type === 'heading' ? 8 : 14, padding: b.type === 'heading' ? '0 4px' : '12px 14px', background: b.type === 'heading' ? undefined : 'rgba(255,255,255,.06)', borderRadius: 8, boxSizing: 'border-box', breakInside: isSplittable(b.type) ? 'auto' : 'avoid', breakAfter: b.type === 'heading' ? 'avoid' : 'auto', WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone' }}>
                <BlockView block={b} index={i} scale={fit.scale} seed={seed} />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, padding: '14px 48px 20px', fontSize: 20, color: 'var(--muted-text, var(--page-text))' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 28px' }}>
          {contacts.map((f) => (
            <span key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <SocialIcon field={f} />
              {contact[f]}
            </span>
          ))}
        </div>
        <QrSlot value={qrUrl} size={96} />
      </div>
    </PosterFrame>
  )
}

