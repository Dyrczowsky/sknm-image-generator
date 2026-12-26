import { toCanvas, toPng } from 'html-to-image'
import type { FileType, Orientation, PosterShape } from '../types'
import { DPI_LADDER, withDpiLadder } from './dpiLadder'
import { EXPORT_FORMATS, outputSize, pageSizePt, pixelSize } from './formats'
import type { PaperSize } from './formats'
import { buildPdf } from './pdf'
import { rgbaToRgb } from './rgb'
import { SHAPE_SIZE } from './shape'

interface Size {
  width: number
  height: number
}

export interface DownloadOptions {
  formatKey: string
  orientation: Orientation
  fileType: FileType
  // Kształt układu plakatu; `story` = wysoki układ rasteryzowany wprost do rozmiaru formatu.
  shape?: PosterShape
  // `exportScale` layoutu; dotyczy tylko formatów social w pikselach.
  scale?: number
}

// Piksel tuż przy rogu plakatu: jego kolor to tło plakatu, a jego alfa mówi,
// czy przeglądarka w ogóle coś narysowała.
const CORNER = 4

// Ile czasu przeglądarka ma na rozpoczęcie pobierania, zanim zwolnimy blob.
const BLOB_URL_TTL_MS = 10_000

// Silnik WebKit: Safari na Macu i każda przeglądarka na iPhonie/iPadzie
// (Chrome na iOS ma w UA "CriOS", nie "Chrome/"). Chromium też podaje
// "AppleWebKit", ale zawsze razem z "Chrome/".
export function isWebKit(userAgent: string): boolean {
  return /AppleWebKit/.test(userAgent) && !/Chrome\//.test(userAgent)
}

// WebKit przy pierwszym renderze html-to-image pomija obrazy tła (zdjęcia
// w plakacie) - obrazek z SVG jest gotowy, zanim dociągnie się jego tło.
// Drugi render z tymi samymi opcjami już je ma, więc w WebKit pierwszy
// wynik wyrzucamy. Mniejszy render na rozgrzewkę nie wystarcza.
async function rendered<T>(render: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && isWebKit(navigator.userAgent)) await render()
  return render()
}

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('brak kontekstu 2d')
  return ctx
}

function createCanvas({ width, height }: Size): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = (e) => reject(e instanceof Error ? e : new Error('image load failed'))
    img.src = src
  })
}

function saveAs(href: string, filename: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  saveAs(url, filename)
  setTimeout(() => URL.revokeObjectURL(url), BLOB_URL_TTL_MS)
}

// Centruje plakat na płótnie o zadanych wymiarach. Tło poza plakatem dostaje
// kolor odczytany z jego własnego rogu, żeby dostawka nie wyglądała jak
// przypadkowa biała ramka wokół kolorowych szablonów. Plakat wyższy niż
// format (wydłużony kwadrat) nie jest przycinany - płótno rośnie do niego.
async function compositeOnCanvas(posterDataUrl: string, format: Size): Promise<string> {
  const img = await loadImage(posterDataUrl)
  const size = canvasSizeFor(format, img)
  if (size.width === img.width && size.height === img.height) return posterDataUrl

  const source = context2d(createCanvas(img))
  source.drawImage(img, 0, 0)
  const [r, g, b, a] = source.getImageData(CORNER, CORNER, 1, 1).data

  const canvas = createCanvas(size)
  const ctx = context2d(canvas)
  ctx.fillStyle = `rgba(${r},${g},${b},${a / 255})`
  ctx.fillRect(0, 0, size.width, size.height)
  ctx.drawImage(img, (size.width - img.width) / 2, (size.height - img.height) / 2)

  return canvas.toDataURL('image/png')
}

// Płótno social: rozmiar formatu, ale nigdy mniejsze od samego plakatu.
export function canvasSizeFor(format: Size, poster: Size): Size {
  return { width: Math.max(format.width, poster.width), height: Math.max(format.height, poster.height) }
}

// Rasteryzuje węzeł plakatu (w rozmiarze układu `shape`) do canvasu
// o dokładnych wymiarach docelowych w px (papier albo baner). Za duży canvas
// przeglądarka oddaje pusty (przezroczysty) - plakat jest nieprzezroczysty,
// więc alfa 0 w rogu oznacza porażkę i rzucamy, żeby drabinka zeszła na
// niższe dpi.
async function rasterise(node: HTMLElement, shape: PosterShape, target: Size): Promise<HTMLCanvasElement> {
  const layout = SHAPE_SIZE[shape]
  const canvas = await rendered(() =>
    toCanvas(node, {
      width: layout.width,
      height: layout.height,
      canvasWidth: target.width,
      canvasHeight: target.height,
      pixelRatio: 1,
      skipAutoScale: true,
    }),
  )
  if (canvas.width !== target.width || canvas.height !== target.height) throw new Error('canvas ma inny rozmiar niż żądany')
  if (context2d(canvas).getImageData(CORNER, CORNER, 1, 1).data[3] === 0) throw new Error('pusty canvas')
  return canvas
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob zwrócił null'))), 'image/png')
  })
}

// zlib/deflate przez natywny CompressionStream - format, którego oczekuje
// filtr /FlateDecode w PDF.
export async function deflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function canvasToPdfBlob(canvas: HTMLCanvasElement, paper: PaperSize, orientation: Orientation): Promise<Blob> {
  const rgba = context2d(canvas).getImageData(0, 0, canvas.width, canvas.height).data
  const imageData = await deflate(rgbaToRgb(rgba))
  const page = pageSizePt(paper, orientation)
  const pdf = buildPdf({ widthPx: canvas.width, heightPx: canvas.height, widthPt: page.width, heightPt: page.height, imageData })
  return new Blob([pdf], { type: 'application/pdf' })
}

// Stały rozmiar (baner): PNG z układu danego kształtu, rasteryzowany wprost
// do rozmiaru formatu.
async function renderFixed(node: HTMLElement, shape: PosterShape, size: Size): Promise<Blob> {
  return canvasToPngBlob(await rasterise(node, shape, size))
}

// Social (kwadrat/story): PNG z układu kwadratowego; format wyższy niż kwadrat
// dostaje dostawkę w kolorze tła plakatu. Wysokość bierzemy z węzła, bo
// kwadrat może urosnąć w dół (PosterFrame `grow`). Stałe wysokie `story`
// rasteryzujemy wprost do rozmiaru formatu. `scale` to gęstość pikseli układu
// kwadratowego (`size` jest już powiększony).
async function renderSocial(node: HTMLElement, shape: PosterShape, size: Size, scale = 1): Promise<Blob> {
  if (shape === 'story') return canvasToPngBlob(await rasterise(node, 'story', size))
  const layout = { width: SHAPE_SIZE.square.width, height: Math.max(SHAPE_SIZE.square.height, node.offsetHeight) }
  const posterDataUrl = await rendered(() => toPng(node, { ...layout, pixelRatio: scale }))
  return (await fetch(await compositeOnCanvas(posterDataUrl, size))).blob()
}

// Ten sam kod co przycisk "Pobierz", ale zwraca PNG zamiast zapisywać plik
// (używa go strona /render dla API).
export function renderSocialPng(node: HTMLElement, formatKey: 'square' | 'story', shape: PosterShape): Promise<Blob> {
  const { width, height } = EXPORT_FORMATS[formatKey]
  if (width === undefined || height === undefined) throw new Error(`format ${formatKey} nie ma rozmiaru w px`)
  return renderSocial(node, shape, { width, height })
}

// Papier: PNG albo PDF w rozmiarze strony, przez drabinkę dpi. Zwraca
// rozdzielczość, która faktycznie się udała.
async function renderPrint(node: HTMLElement, paper: PaperSize, { orientation, fileType }: DownloadOptions): Promise<RenderedPoster> {
  const { dpi, result: blob } = await withDpiLadder(DPI_LADDER, async (attemptDpi) => {
    const canvas = await rasterise(node, orientation, pixelSize(paper, orientation, attemptDpi))
    return fileType === 'pdf' ? canvasToPdfBlob(canvas, paper, orientation) : canvasToPngBlob(canvas)
  })
  return { blob, extension: fileType, dpi }
}

export interface RenderedPoster {
  blob: Blob
  extension: FileType
  dpi?: number
}

// Plik plakatu w wybranym formacie. `orientation`/`fileType` dotyczą tylko
// formatów papierowych - tylko dla nich wynik niesie `dpi`.
export async function renderPoster(node: HTMLElement, opts: DownloadOptions): Promise<RenderedPoster> {
  const format = EXPORT_FORMATS[opts.formatKey] ?? EXPORT_FORMATS.square
  if (format.paper) return renderPrint(node, format.paper, opts)
  const size = outputSize(format, opts.scale) ?? format
  const blob =
    opts.shape !== 'story' && format.shape
      ? await renderFixed(node, format.shape, size)
      : await renderSocial(node, opts.shape === 'story' ? 'story' : 'square', size, opts.scale)
  return { blob, extension: 'png' }
}

// Pobiera plakat jako jeden plik.
export async function downloadPoster(node: HTMLElement, basename: string, opts: DownloadOptions): Promise<{ dpi?: number }> {
  const { blob, extension, dpi } = await renderPoster(node, opts)
  saveBlob(blob, `${basename}.${extension}`)
  return { dpi }
}
