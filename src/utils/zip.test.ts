import { expect, it } from 'vitest'
import { seriesBasename } from '../editor/usePosterExport'
import { buildZip, crc32 } from './zip'

it('crc32: znany wektor', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
})

it('ZIP kończy się katalogiem z liczbą plików i nazwami w UTF-8', async () => {
  const bytes = new Uint8Array(await buildZip([{ name: 'żółw-01.png', data: new Uint8Array([1, 2]) }, { name: 'b.png', data: new Uint8Array() }]).arrayBuffer())
  const end = new DataView(bytes.buffer, bytes.length - 22)
  expect([end.getUint32(0, true), end.getUint16(10, true)]).toEqual([0x06054b50, 2])
  expect(new TextDecoder().decode(bytes)).toContain('żółw-01.png')
})

it('tytuł z ukośnikiem nie tworzy folderu', () => {
  expect(seriesBasename('Zima 2026/27: Gorce')).toBe('Zima_2026_27_Gorce')
  expect(seriesBasename(' / ')).toBe('seria')
})
