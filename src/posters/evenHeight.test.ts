import { describe, expect, it } from 'vitest'
import { h, render } from '../components/ui/testUtils'
import { PeerTextsContext } from './evenHeight'
import { posterRegistry } from './registry'

describe('równa wysokość tekstów w serii', () => {
  it('Wykład: kopie długiego podtytułu leżą w jednej komórce siatki, nie jedna pod drugą', () => {
    const poster = h(posterRegistry.wyklad.Component, { data: { subtitle: 'Krótki' } })
    const html = render(h(PeerTextsContext.Provider, { value: { subtitle: ['Dłuższy podtytuł z innej grafiki'] } }, poster))
    expect(html).toMatch(/display:inline-grid;max-width:560px/)
    expect(html).toMatch(/aria-hidden="true"[^>]*grid-area:1 \/ 1[^>]*>Dłuższy podtytuł/)
  })
})
