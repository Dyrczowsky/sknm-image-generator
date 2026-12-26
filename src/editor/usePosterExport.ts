import { useState } from 'react'
import { flushSync } from 'react-dom'
import type { FileType, Medium, Orientation, PosterShape } from '../types'
import { downloadPoster, renderPoster, saveBlob } from '../posters/export'
import { buildZip } from '../utils/zip'
import type { ZipEntry } from '../utils/zip'
import { printPosterPdf } from '../posters/printPdf'
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_FORMAT, EXPORT_FORMATS, formatsFor, isPrintFormat, normalizeExportSettings, outputSize, shapeFor } from '../posters/formats'
import type { ExportSettings } from '../posters/formats'

const FULL_PRINT_DPI = 300

// Nazwa pliku z tytułu plakatu: bez skrajnych spacji, odstępy jako `_`.
function fileBasename(title: string): string {
  return (title || 'plakat').trim().replace(/\s+/g, '_')
}

async function posterReady(node: HTMLElement): Promise<void> {
  await document.fonts.ready
  await Promise.all(Array.from(node.querySelectorAll('img'), (img) => img.decode().catch(() => {})))
}

// Nazwa bezpieczna wewnątrz ZIP-a: `/` w tytule utworzyłby folder.
export function seriesBasename(title: string): string {
  // eslint-disable-next-line no-control-regex
  return fileBasename(title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'seria')
}

// Ustawienia eksportu i sam eksport. Ustawienia (`settings`) są częścią
// snapshotu: kopia robocza zapisuje je razem z resztą stanu i przywraca przez
// `applySettings`. Sesyjne są tylko `exporting` i `note`.
export function usePosterExport(tallStory = false, exportScale = 1) {
  // Zakładka wyboru szablonu: grafika social/druk albo baner.
  const [medium, setMedium] = useState<Medium>(DEFAULT_EXPORT_SETTINGS.medium)
  const [format, setFormat] = useState(DEFAULT_EXPORT_SETTINGS.format)
  // Orientacja strony i typ pliku dotyczą tylko formatów papierowych (A4/A3/A2).
  const [orientation, setOrientation] = useState<Orientation>(DEFAULT_EXPORT_SETTINGS.orientation)
  const [printFileType, setPrintFileType] = useState<FileType>(DEFAULT_EXPORT_SETTINGS.fileType)
  const [exporting, setExporting] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  // Postęp serii; `null`, gdy eksport dotyczy jednej grafiki.
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  const isPrint = isPrintFormat(format)
  const shape = shapeFor(format, orientation, tallStory)
  const fileType: FileType = isPrint ? printFileType : 'png'
  // Do snapshotu idzie typ pliku wybrany dla druku, także gdy bieżący format
  // nie jest papierowy - po powrocie do A4/A3/A2 wybór ma wrócić.
  const settings: ExportSettings = { medium, format, orientation, fileType: printFileType }

  // Wczytuje ustawienia ze snapshotu; niespójne są naprawiane jak przy odczycie.
  const applySettings = (next: ExportSettings) => {
    const normalized = normalizeExportSettings(next)
    setMedium(normalized.medium)
    setFormat(normalized.format)
    setOrientation(normalized.orientation)
    setPrintFileType(normalized.fileType)
    setNote(null)
  }

  // Zmiana zakładki zostawia szablon, dane i kolorystykę - zmienia się tylko
  // komponent (plakat/baner) i lista formatów eksportu.
  const selectMedium = (next: Medium) => {
    if (next === medium) return
    setMedium(next)
    setFormat(DEFAULT_FORMAT[next])
    setNote(null)
  }

  const selectFormat = (key: string) => {
    setFormat(key)
    setNote(null)
  }

  // Pobiera plakat z węzła `node`. Po udanym zapisie pliku woła `onSaved`
  // (dopisanie do historii); jego porażka nie unieważnia pobranego pliku.
  const download = async (node: HTMLElement, title: string, onSaved?: () => Promise<void>) => {
    if (exporting) return
    // Synchronicznie: podgląd z `exporting` rysuje plakat statycznie (bez pól
    // edycji), zanim html-to-image odczyta węzeł.
    flushSync(() => {
      setExporting(true)
      setNote(null)
    })
    try {
      const { dpi } = await downloadPoster(node, fileBasename(title), { formatKey: format, orientation, fileType, shape, scale: exportScale })
      const notes = [dpi !== undefined && dpi < FULL_PRINT_DPI && `Zapisano w ${dpi} dpi — przeglądarka nie obsłużyła ${FULL_PRINT_DPI} dpi.`]
      try {
        await onSaved?.()
      } catch {
        notes.push('Plik zapisany, ale nie udało się dopisać wpisu do historii.')
      }
      setNote(notes.filter(Boolean).join(' ') || null)
    } catch {
      setNote('Nie udało się wygenerować pliku. Spróbuj mniejszego formatu.')
    } finally {
      setExporting(false)
    }
  }

  // Seria w jednym ZIP-ie. `show(i)` synchronicznie rysuje grafikę `i` w żywym
  // podglądzie i oddaje jego węzeł oraz kształt (plansza może mieć inny) - każdy plik powstaje więc tą samą drogą co
  // pojedynczy. Nieudana grafika nie zabiera pozostałych.
  const downloadSeries = async (total: number, show: (index: number) => { node: HTMLElement | null; shape: PosterShape; scale?: number }, title: string, onSaved?: () => Promise<void>) => {
    if (exporting) return
    flushSync(() => {
      setExporting(true)
      setProgress({ done: 0, total })
      setNote(null)
    })
    const base = seriesBasename(title)
    const entries: ZipEntry[] = []
    const failed: number[] = []
    let lowDpi: number | undefined
    try {
      for (let i = 0; i < total; i++) {
        try {
          const { node, shape, scale } = show(i)
          if (!node) throw new Error('brak węzła plakatu')
          // Plansza montuje inny szablon: jego fonty i logotypy muszą dojść,
          // zanim plakat zmierzy tekst i trafi do pliku.
          await posterReady(node)
          const { blob, extension, dpi } = await renderPoster(node, { formatKey: format, orientation, fileType, shape, scale })
          if (dpi !== undefined && dpi < FULL_PRINT_DPI) lowDpi = Math.min(lowDpi ?? dpi, dpi)
          entries.push({ name: `${base}-${String(i + 1).padStart(2, '0')}.${extension}`, data: new Uint8Array(await blob.arrayBuffer()) })
        } catch {
          failed.push(i + 1)
        }
        setProgress({ done: i + 1, total })
      }
      if (entries.length === 0) {
        setNote('Nie udało się wygenerować serii. Spróbuj mniejszego formatu.')
        return
      }
      saveBlob(buildZip(entries), `${base}.zip`)
      const notes = [
        failed.length > 0 && `W pliku ZIP brakuje grafik: ${failed.join(', ')}. Nie udało się ich wygenerować.`,
        lowDpi !== undefined && `Część plików zapisano w ${lowDpi} dpi — przeglądarka nie obsłużyła ${FULL_PRINT_DPI} dpi.`,
      ]
      try {
        await onSaved?.()
      } catch {
        notes.push('Plik zapisany, ale nie udało się dopisać wpisu do historii.')
      }
      setNote(notes.filter(Boolean).join(' ') || null)
    } catch {
      setNote('Nie udało się zapisać pliku ZIP.')
    } finally {
      setProgress(null)
      setExporting(false)
    }
  }

  // Wektorowy PDF przez druk przeglądarki; plakat statyczny jak przy `download`.
  const printPdf = async (node: HTMLElement) => {
    if (exporting) return
    flushSync(() => {
      setExporting(true)
      setNote(null)
    })
    try {
      await printPosterPdf(node, format, orientation)
    } catch {
      setNote('Nie udało się otworzyć okna druku.')
    } finally {
      setExporting(false)
    }
  }

  return {
    settings,
    applySettings,
    medium,
    selectMedium,
    formats: formatsFor(medium),
    format,
    selectFormat,
    isPrint,
    orientation,
    setOrientation,
    fileType,
    setFileType: setPrintFileType,
    shape,
    // Rozmiar pliku, gdy layout eksportuje się większy niż nazwa formatu.
    enlargedSize: exportScale > 1 && medium === 'social' ? outputSize(EXPORT_FORMATS[format], exportScale) : undefined,
    exporting,
    progress,
    note,
    dismissNote: () => setNote(null),
    download,
    downloadSeries,
    printPdf,
  }
}

export type PosterExport = ReturnType<typeof usePosterExport>
