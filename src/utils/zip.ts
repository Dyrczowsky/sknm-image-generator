// Minimalny zapis ZIP bez kompresji (PNG i PDF są już skompresowane).

export interface ZipEntry {
  name: string
  data: Uint8Array<ArrayBuffer>
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const UTF8_NAMES = 0x0800
// 1 stycznia 1980 - najwcześniejsza data ZIP; prawdziwej nie potrzebujemy.
const DOS_DATE = 0x0021

function record(size: number, fields: [offset: number, bytes: 2 | 4, value: number][]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(size)
  const view = new DataView(out.buffer)
  for (const [offset, bytes, value] of fields) {
    if (bytes === 2) view.setUint16(offset, value, true)
    else view.setUint32(offset, value, true)
  }
  return out
}

export function buildZip(entries: ZipEntry[]): Blob {
  const files: Uint8Array<ArrayBuffer>[] = []
  const directory: Uint8Array<ArrayBuffer>[] = []
  let offset = 0
  let directorySize = 0
  for (const { name, data } of entries) {
    const encoded = new Uint8Array(new TextEncoder().encode(name))
    const crc = crc32(data)
    files.push(
      record(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, UTF8_NAMES], [12, 2, DOS_DATE], [14, 4, crc], [18, 4, data.length], [22, 4, data.length], [26, 2, encoded.length]]),
      encoded,
      data,
    )
    directory.push(
      record(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [8, 2, UTF8_NAMES], [14, 2, DOS_DATE], [16, 4, crc], [20, 4, data.length], [24, 4, data.length], [28, 2, encoded.length], [42, 4, offset]]),
      encoded,
    )
    offset += 30 + encoded.length + data.length
    directorySize += 46 + encoded.length
  }
  const end = record(22, [[0, 4, 0x06054b50], [8, 2, entries.length], [10, 2, entries.length], [12, 4, directorySize], [16, 4, offset]])
  return new Blob([...files, ...directory, end], { type: 'application/zip' })
}
