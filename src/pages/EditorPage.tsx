import { useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { Editor } from '../editor/useEditor'
import { captionFields, hasPhotoSlot } from '../editor/captionField'
import { addOwnItem, addSeriesPhotos, endSeries, keepTextItems, liftSeriesUpdate, removeSeriesItem, updateOwn } from '../editor/series'
import { captionFieldFor } from '../editor/captionField'
import { PHOTO_LAYOUT, colorsFor, lookOf, ownLayouts, peerTexts } from '../editor/seriesLook'
import type { PosterExport } from '../editor/usePosterExport'
import { ContentPanel, LookPanel } from '../forms/EditorPanels'
import { formatSummary, shapeFor } from '../posters/formats'
import { posterRegistry } from '../posters/registry'
import { SHAPE_SIZE } from '../posters/shape'
import type { AccentName, FormUpdate, Medium, PosterLang } from '../types'
import type { EditorTab } from '../utils/uiState'
import { EditorTabs } from '../components/EditorTabs'
import { DownloadButton } from '../components/ExportBar'
import { PosterScaled } from '../components/PosterScaled'
import { PreviewPane } from '../components/PreviewPane'
import { ProjectBar } from '../components/ProjectBar'
import type { ProjectBarProps } from '../components/ProjectBar'
import { SchemeSelector } from '../components/SchemeSelector'
import { SegmentedToggle } from '../components/SegmentedToggle'
import { NARROW_OFFSCREEN, NARROW_QUERY } from '../components/styles'
import { SeriesPanel } from '../components/SeriesPanel'
import { IconButton } from '../components/ui'
import { TemplateSelector } from '../components/TemplateSelector'
import { encodeScheme, fitColorsToLayout } from '../utils/colorScheme'
import type { ColorChoice } from '../utils/colorScheme'
import { useMediaQuery } from '../utils/useMediaQuery'

// Widok edytora poniżej 900 px: formularz albo podgląd (oba stale w drzewie).
type NarrowView = 'edit' | 'preview'

const VIEW_OPTIONS = [
  { value: 'edit', label: 'Edycja' },
  { value: 'preview', label: 'Podgląd' },
] as const

// Poniżej 900 px widać jeden z dwóch paneli; drugi jest schowany, nigdy
// odmontowany. Zakładkom wystarcza `display: none`; podgląd musi zostać
// w układzie (`NARROW_OFFSCREEN` + `inert`), żeby „Pobierz" z dolnego paska
// dawało ten sam plik co przy widocznym podglądzie.
const NARROW_HIDDEN = 'max-[900px]:hidden'

// Od 900 px: dwie kolumny (zakładki | podgląd), każda na pełną wysokość.
const PANES_SIDE_BY_SIDE = 'min-[900px]:grid min-[900px]:grid-cols-[clamp(340px,38%,480px)_minmax(0,1fr)] min-[900px]:grid-rows-[minmax(0,1fr)]'
// Baner jest szeroki i niski: podgląd idzie na górę (stała część wysokości
// okna), a zakładki przewijają się pod nim - podgląd zostaje w zasięgu wzroku.
const BANNER_PREVIEW = 'min-[900px]:h-[40dvh] min-[900px]:min-h-64 min-[900px]:flex-none min-[900px]:border-b min-[900px]:border-border'

interface EditorPageProps {
  editor: Editor
  exporter: PosterExport
  lang: PosterLang
  // Węzeł plakatu w pełnej rozdzielczości - źródło eksportu (patrz `App`).
  posterRef: RefObject<HTMLDivElement | null>
  // Aktywna zakładka lewego panelu; pamięta ją `App` (localStorage, skróty Alt+1/2/3).
  tab: EditorTab
  onTabChange: (tab: EditorTab) => void
  onDownload: () => void
  // Tylko grafika z podglądu, także gdy trwa seria.
  onDownloadOne: () => void
  // Wszystko, czego potrzebuje pasek projektu, poza akcją „Pobierz".
  project: Omit<ProjectBarProps, 'action'>
}

// Strona edytora: pasek projektu, a pod nim dwa panele - zakładki
// (Szablon / Treść / Wygląd) i podgląd z ustawieniami eksportu. Od 900 px
// wypełnia okno i przewija się wyłącznie treść zakładki; węziej widać jeden
// panel naraz („Edycja | Podgląd"), a „Pobierz" siedzi w przyklejonym dolnym pasku.
export function EditorPage({ editor, exporter, lang, posterRef, tab, onTabChange, onDownload, onDownloadOne, project }: EditorPageProps) {
  const [view, setView] = useState<NarrowView>('edit')
  const narrow = useMediaQuery(NARROW_QUERY)
  const { form, template } = editor
  const banner = exporter.medium === 'banner'

  // Seria: panele i podgląd dostają zwykły formularz wybranej grafiki, a ich
  // zmiany są rozdzielane na tę grafikę i część wspólną.
  const sharedKey = template?.poster_key ?? ''
  const look = lookOf(form, sharedKey, editor.colors, exporter.medium, editor.activeSeriesId)
  const { series, item: active, field: captionField, posterKey, colors, form: shown } = look
  const poster = posterRegistry[posterKey]
  const activeIndex = series && active ? series.items.indexOf(active) : 0
  const updateShown = (update: FormUpdate) => editor.updateForm(active && captionField ? liftSeriesUpdate(active.id, captionField, update) : update)

  // Plansza: szablon i kolorystyka z zakładki „Szablon" dotyczą tylko jej.
  const own = active?.own ? active : null
  const setOwnLayout = (id: string, key: string) => editor.updateForm(updateOwn(id, (prev) => ({ ...prev, posterKey: key, colorScheme: null })))
  const setOwnColors = (id: string, choice: ColorChoice) => {
    const fitted = fitColorsToLayout(posterKey, choice)
    editor.updateForm(updateOwn(id, (prev) => ({ ...prev, colorScheme: encodeScheme(fitted.scheme, fitted.accent) ?? null })))
  }
  const layouts = ownLayouts(exporter.medium)
  const templates = own ? editor.templates.filter((t) => layouts.includes(t.poster_key)) : editor.templates
  const selectTemplate = (id: number) => {
    const key = editor.templates.find((t) => t.id === id)?.poster_key
    if (own && key) setOwnLayout(own.id, key)
    else editor.selectTemplate(id)
  }
  // Wspólny szablon bez miejsca na zdjęcie: zdjęcia dostają `PHOTO_LAYOUT`,
  // a grafiki z samym tekstem zostają planszami w starym szablonie.
  const photoSlot = hasPhotoSlot(sharedKey, exporter.medium)
  const switchToPhotoLayout = () => {
    if (!captionField) return
    editor.updateForm(keepTextItems(sharedKey, editor.colorScheme ?? null, captionField))
    editor.adoptLook(PHOTO_LAYOUT, colorsFor(PHOTO_LAYOUT, null, editor.colors))
  }
  const addPhotos = (srcs: string[]) => {
    if (!captionField) return
    if (!photoSlot) switchToPhotoLayout()
    const field = photoSlot ? captionField : captionFieldFor(PHOTO_LAYOUT, exporter.medium, form.series?.captionField)
    if (field) editor.updateForm(addSeriesPhotos(srcs, field))
  }
  const addOwn = () => {
    if (!captionField) return
    const id = crypto.randomUUID()
    editor.updateForm(addOwnItem(id, 'komunikat', active?.id ?? null, captionField))
    editor.selectSeriesItem(id)
  }
  // Seria znika, a w edytorze zostaje grafika `id` - plansza razem ze swoim szablonem.
  const finishSeries = (id: string) => {
    if (!captionField) return
    const last = lookOf(form, sharedKey, editor.colors, exporter.medium, id)
    editor.updateForm(endSeries(id, captionField))
    if (last.item?.own) editor.adoptLook(last.posterKey, last.colors)
  }
  const renderThumb = (id: string, box: number) => {
    const thumb = lookOf(form, sharedKey, editor.colors, exporter.medium, id)
    const entry = posterRegistry[thumb.posterKey]
    if (!entry) return null
    const Poster = banner ? entry.Banner : entry.Component
    const shape = shapeFor(exporter.format, exporter.orientation, Boolean(entry.storyShape))
    const { width, height } = SHAPE_SIZE[shape]
    return (
      <PosterScaled size={(box * width) / Math.max(width, height)} shape={shape}>
        <Poster data={thumb.form} scheme={thumb.colors.scheme} accent={thumb.colors.accent} lang={lang} />
      </PosterScaled>
    )
  }
  const removeItem = (id: string) => {
    if (series?.items.length === 1) finishSeries(id)
    else if (captionField) editor.updateForm(removeSeriesItem(id, captionField))
  }

  // Zmiana rodzaju grafiki zamienia panele miejscami w DOM (kolejność Tab ma
  // iść za kolejnością na ekranie), a przeniesiony węzeł gubi fokus -
  // oddajemy go przełącznikowi, którym użytkownik właśnie zmienił rodzaj.
  const focusBeforeSwap = useRef<Element | null>(null)
  const selectMedium = (medium: Medium) => {
    // Kliknięcie aktywnego rodzaju nic nie zmienia - nie zostawiamy celu, który
    // przy późniejszej, niezwiązanej zmianie (np. otwarciu banera) ukradłby fokus.
    if (medium !== exporter.medium) focusBeforeSwap.current = document.activeElement
    // Layout tylko-banerowy nie ma wersji „Social media i druk" - wracamy do pokrewnego.
    const shared = posterRegistry[sharedKey]
    if (medium === 'social' && shared?.bannerOnly) editor.switchLayoutKeepingColors(shared.bannerOnly.fallbackKey)
    exporter.selectMedium(medium)
  }
  useLayoutEffect(() => {
    const element = focusBeforeSwap.current
    focusBeforeSwap.current = null
    if (element instanceof HTMLElement && element.isConnected && document.activeElement !== element) element.focus({ preventScroll: true })
  }, [banner])

  const tabs = (
    <EditorTabs
      key="tabs"
      value={tab}
      onChange={onTabChange}
      wide={banner}
      className={`min-[900px]:min-h-0 ${banner ? 'min-[900px]:flex-1' : 'min-[900px]:border-r min-[900px]:border-border'} ${view === 'preview' ? NARROW_HIDDEN : ''}`}
      template={
        <div className="flex flex-col gap-5">
          {series && (
            <p className="m-0 rounded-lg bg-accent-soft px-3 py-2 text-[0.8125rem] leading-snug text-fg">
              {own ? `Zmieniasz szablon i kolory tylko planszy ${activeIndex + 1}.` : 'Szablon i kolory są wspólne dla grafik ze zdjęciami.'}
            </p>
          )}
          <TemplateSelector
            templates={templates}
            selectedId={templates.find((t) => t.poster_key === posterKey)?.id ?? null}
            onSelect={selectTemplate}
            medium={exporter.medium}
            onMediumChange={selectMedium}
            bannerShape={exporter.shape}
            lang={lang}
          />
          <SchemeSelector
            poster={poster}
            posterKey={posterKey || undefined}
            selectedScheme={colors.scheme}
            onSelectScheme={own ? (scheme: string) => setOwnColors(own.id, { ...colors, scheme }) : editor.selectScheme}
            selectedAccent={colors.accent}
            onSelectAccent={own ? (accent: AccentName | undefined) => setOwnColors(own.id, { ...colors, accent }) : editor.selectAccent}
            lang={lang}
          />
        </div>
      }
      content={<ContentPanel poster={poster} banner={banner} lang={lang} value={shown} onChange={updateShown} />}
      look={<LookPanel poster={poster} banner={banner} value={shown} onChange={updateShown} />}
      series={
        <SeriesPanel
          value={form}
          onChange={editor.updateForm}
          fields={captionFields(sharedKey, exporter.medium)}
          field={captionField}
          photoSlot={photoSlot}
          onAddPhotos={addPhotos}
          onPhotoLayout={switchToPhotoLayout}
          layouts={layouts}
          renderThumb={renderThumb}
          onAddOwn={addOwn}
          onOwnLayout={setOwnLayout}
          onRemove={removeItem}
          onEnd={() => active && finishSeries(active.id)}
          activeId={active?.id ?? null}
          onSelect={editor.selectSeriesItem}
          onDownloadOne={onDownloadOne}
          exporting={exporter.exporting}
        />
      }
    />
  )

  const preview = (
    <PreviewPane
      key="preview"
      posterRef={posterRef}
      Component={banner ? poster?.Banner : poster?.Component}
      data={shown}
      peers={peerTexts(look, form, sharedKey)}
      scheme={colors.scheme}
      accent={colors.accent}
      lang={lang}
      exporter={exporter}
      onChange={updateShown}
      footer={
        series && (
          <div role="group" aria-label="Grafiki serii" className="flex flex-none items-center justify-center gap-3 border-t border-border bg-bg py-1.5 text-sm">
            <IconButton icon="chevronLeft" label="Poprzednia grafika" disabled={activeIndex === 0} onClick={() => editor.selectSeriesItem(series.items[activeIndex - 1].id)} />
            <span aria-live="polite">
              {activeIndex + 1} / {series.items.length}
            </span>
            <IconButton icon="chevronRight" label="Następna grafika" disabled={activeIndex === series.items.length - 1} onClick={() => editor.selectSeriesItem(series.items[activeIndex + 1].id)} />
          </div>
        )
      }
      inert={narrow && view === 'edit'}
      className={`${banner ? BANNER_PREVIEW : 'min-[900px]:min-h-0'} ${view === 'edit' ? NARROW_OFFSCREEN : ''}`}
    />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-medium={exporter.medium}>
      <h1 className="sr-only">Edytor plakatu</h1>
      <ProjectBar {...project} action={<DownloadButton exporter={exporter} onDownload={onDownload} seriesCount={series?.items.length} className={NARROW_HIDDEN} />} />

      <div className="sticky top-0 z-10 flex-none border-b border-border bg-bg px-4 py-2 min-[900px]:hidden">
        <SegmentedToggle value={view} onChange={setView} options={VIEW_OPTIONS} ariaLabel="Widok edytora" fill />
      </div>

      {/* Kolejność w DOM = kolejność na ekranie: zwykle zakładki, potem
          podgląd; w banerze podgląd jest na górze. Klucze są stałe, więc React
          przenosi panele zamiast je odmontowywać. */}
      <div className={`flex min-h-0 flex-1 flex-col ${banner ? '' : PANES_SIDE_BY_SIDE}`}>{banner ? [preview, tabs] : [tabs, preview]}</div>

      <div className="sticky bottom-0 z-10 flex flex-none items-center gap-3 border-t border-border bg-surface px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] min-[900px]:hidden">
        <button
          type="button"
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-0.5 rounded-lg border-0 bg-transparent py-1 text-left leading-tight"
          onClick={() => setView('preview')}
        >
          <span className="text-[0.75rem] font-semibold text-muted">Format</span>
          <span className="w-full truncate text-[0.8125rem] font-semibold text-fg">{formatSummary(exporter.format, exporter.orientation, exporter.fileType)}</span>
        </button>
        <DownloadButton exporter={exporter} onDownload={onDownload} seriesCount={series?.items.length} />
      </div>
    </div>
  )
}
