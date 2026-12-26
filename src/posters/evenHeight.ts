import { createContext, useContext } from 'react'
import { toPlain } from '../richText'

// Równa wysokość tekstów w serii: `PosterText` rezerwuje miejsce na najdłuższy
// z tekstów, które to samo pole ma na pozostałych grafikach (niewidoczne kopie
// w tej samej komórce siatki). Bez pomiarów w JS - eksport widzi to samo.
export type PeerTexts = Readonly<Record<string, readonly string[]>>

const NO_PEERS: PeerTexts = {}
export const PeerTextsContext = createContext<PeerTexts>(NO_PEERS)

const NONE: readonly string[] = []
export function usePeerTexts(path: string): readonly string[] {
  return useContext(PeerTextsContext)[path] ?? NONE
}

// Pole opcjonalne: `shown` - ma własny tekst, `reserved` - samo jest puste, ale
// inne grafiki serii je mają, więc zajmuje miejsce.
export function useOptionalText(path: string, value: string | null | undefined): { shown: boolean; reserved: boolean } {
  const peers = usePeerTexts(path)
  const shown = toPlain(value ?? '') !== ''
  return { shown, reserved: !shown && peers.length > 0 }
}
