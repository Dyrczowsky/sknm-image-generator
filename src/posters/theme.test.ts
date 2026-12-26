import { describe, expect, it } from 'vitest'
import { leading } from './theme'

describe('leading', () => {
  it('ciasne tytuły dostają co najmniej 1,2 (ogonki nie dotykają liter wiersz niżej)', () => {
    expect(leading(0.94)).toBe(1.2)
  })

  it('luźniejsza interlinia zostaje projektowa', () => {
    expect(leading(1.4)).toBe(1.4)
  })
})
