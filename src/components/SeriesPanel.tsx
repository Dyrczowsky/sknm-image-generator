import { useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { importImage } from '../assets/assets'
import { importErrorMessage } from '../assets/prepare'
import {
  MAX_SERIES, activeItem, captionLines, moveSeriesItem, pasteCaptions, setCaptionField, setEvenHeight, setSeriesCaption, updateOwn,
} from '../editor/series'
import { hasPhotoSlot } from '../editor/captionField'
import { PHOTO_LAYOUT } from '../editor/seriesLook'
import type { FieldSpec } from '../forms/fields'
import { posterRegistry } from '../posters/registry'
import { applyPlainEdit, toPlain } from '../richText'
import { dropSlot, slotToIndex } from '../slides/useDeckEditor'
import type { FormProps, FormTextField } from '../types'
import { IMAGE_ACCEPT } from '../utils/readAsDataUrl'
import { FilePickerButton } from './ImageUpload'
import { UI_ERROR, UI_HINT, UI_LABEL } from './styles'
import { Button, ConfirmButton, Field, Icon, IconButton, Select, Textarea } from './ui'

interface SeriesPanelProps extends FormProps {
  // Pola layoutu, w które może trafić podpis, i to aktualnie używane
  // (`null` = layout bez pól tekstowych, seria niedostępna).
  fields: FieldSpec[]
  field: FormTextField | null
  // Czy layout ma miejsce na zdjęcie.
  photoSlot: boolean
  onAddPhotos: (srcs: string[]) => void
  // Zamienia wspólny szablon na taki, który ma miejsce na zdjęcie.
  onPhotoLayout: () => void
  // Szablony dostępne dla plansz.
  layouts: string[]
  // Pomniejszona grafika `id`, wpisana w kwadrat o boku `box` px.
  renderThumb: (id: string, box: number) => ReactNode
  onAddOwn: () => void
  onOwnLayout: (id: string, posterKey: string) => void
  onRemove: (id: string) => void
  onEnd: () => void
  activeId: string | null
  onSelect: (id: string) => void
  onDownloadOne: () => void
  exporting: boolean
}

// Wnętrze kafelka `size-14` bez ramki.
const THUMB = 54

// Zakładka „Seria": grafiki o tym samym wyglądzie, każda z własnym zdjęciem
// i podpisem, oraz plansze z własnym szablonem i tekstami. Kliknięcie wiersza pokazuje grafikę w podglądzie.
export function SeriesPanel({ value, onChange, fields, field, photoSlot, onAddPhotos, onPhotoLayout, layouts, renderThumb, onAddOwn, onOwnLayout, onRemove, onEnd, activeId, onSelect, onDownloadOne, exporting }: SeriesPanelProps) {
  const [errors, setErrors] = useState<string[]>([])
  // Nazwa szablonu, który zastąpił szablon bez miejsca na zdjęcie.
  const [switched, setSwitched] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [paste, setPaste] = useState<string | null>(null)
  const list = useRef<HTMLOListElement | null>(null)
  // Przeciąganie wiersza (jak w programie Konferencji): `slot` = przed którym stanie.
  const drag = useRef<{ from: number; pointerId: number } | null>(null)
  const [slot, setSlot] = useState<number | null>(null)

  if (!field) return <p className={UI_HINT}>Ten szablon nie ma pola na podpis, więc nie da się z niego zrobić serii.</p>

  const { series } = value
  const items = series?.items ?? []
  const active = series ? activeItem(series, activeId) : null
  // Baner ma jeden tekst - jego pole jest wtedy też tytułem planszy.
  const ownTitle: FormTextField = field === 'bannerTitle' ? 'bannerTitle' : 'title'
  const free = MAX_SERIES - items.length
  const captioned = items.filter((item) => !item.own)
  const withoutCaption = captioned.filter((item) => !toPlain(item.caption).trim()).length
  const lines = paste?.trim() ? captionLines(paste) : []

  const addFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (files.length === 0) return
    const problems: string[] = []
    const added: string[] = []
    // Zdjęcie, które już jest na plakacie, zostaje pierwszą pozycją nowej serii.
    const room = series ? free : free - ((value.photos.photo ?? []).length > 0 ? 1 : 0)
    setImporting(true)
    // Po kolei: wiele dużych zdjęć dekodowanych naraz potrafi zapchać pamięć.
    for (const file of files.slice(0, room)) {
      try {
        added.push(await importImage(file, 'photo'))
      } catch (caught) {
        problems.push(importErrorMessage(caught, file.name))
      }
    }
    if (files.length > room) problems.push(`Seria mieści ${MAX_SERIES} grafik. Pominięte pliki: ${files.length - room}.`)
    if (added.length > 0) {
      setSwitched(photoSlot ? null : (posterRegistry[PHOTO_LAYOUT]?.name ?? null))
      onAddPhotos(added)
    }
    setErrors(problems)
    setImporting(false)
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || to === from) return
    onChange(moveSeriesItem(items[from].id, to))
    // Fokus idzie za przeniesioną grafiką.
    requestAnimationFrame(() => list.current?.querySelectorAll<HTMLElement>('[data-series-grip]')[to]?.focus())
  }
  const startDrag = (event: PointerEvent<HTMLButtonElement>, from: number) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { from, pointerId: event.pointerId }
  }
  const dragOver = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    const rows = [...(list.current?.children ?? [])]
    const next = dropSlot(event.clientY, rows.map((row) => row.getBoundingClientRect()).map(({ top, height }) => top + height / 2))
    setSlot(next)
    // Długa lista przewija się za wskaźnikiem.
    rows[event.movementY < 0 ? next - 1 : next]?.scrollIntoView({ block: 'nearest' })
  }
  const endDrag = (commit: boolean) => {
    const state = drag.current
    drag.current = null
    if (state && commit && slot !== null) move(state.from, slotToIndex(state.from, slot))
    setSlot(null)
  }
  const dropLine = (edge: 'top' | 'bottom') => (
    <span aria-hidden="true" className={`pointer-events-none absolute right-0 left-0 h-[3px] rounded-full bg-accent ${edge === 'top' ? '-top-[6px]' : '-bottom-[6px]'}`} />
  )

  // Enter = następny podpis, Shift+Enter = nowa linia w podpisie.
  const nextOnEnter = (e: KeyboardEvent<HTMLTextAreaElement>, index: number) => {
    if (e.key !== 'Enter' || e.shiftKey || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    list.current?.querySelectorAll('textarea')[index + 1]?.focus()
  }

  return (
    <div className="flex flex-col gap-4">
      {!series && <p className={UI_HINT}>Wgraj kilka zdjęć naraz. Z każdego powstanie osobna grafika z własnym podpisem, a reszta wyglądu będzie wspólna. Plansza to grafika z własnym szablonem i tekstem, np. z informacją o wyjeździe.</p>}
      {!photoSlot && captioned.some((item) => item.photos.length > 0) && (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-border p-3">
          <p className={UI_ERROR}>
            <Icon name="warning" className="mt-px" />
            <span>Wspólny szablon nie ma miejsca na zdjęcie, więc zdjęć nie widać na grafikach.</span>
          </p>
          <Button onClick={onPhotoLayout}>Użyj szablonu ze zdjęciem</Button>
        </div>
      )}
      {switched && photoSlot && <p className={UI_HINT} role="status">Poprzedni szablon nie miał miejsca na zdjęcie, więc grafiki ze zdjęciami dostały szablon „{switched}". Inny wybierzesz w zakładce „Szablon".</p>}

      <div className="flex flex-wrap items-center gap-2">
        {free > 0 && <FilePickerButton text={importing ? 'Wczytywanie…' : 'Dodaj zdjęcia'} accept={IMAGE_ACCEPT} multiple onChange={(e) => void addFiles(e)} />}
        {free > 0 && (
          <Button icon="plus" onClick={onAddOwn}>
            Dodaj planszę
          </Button>
        )}
        {series && (
          <Button icon="content" aria-expanded={paste !== null} onClick={() => setPaste(paste === null ? '' : null)}>
            Wklej podpisy
          </Button>
        )}
      </div>
      {errors.map((error) => (
        <p key={error} className={UI_ERROR} role="alert">
          <Icon name="alert" className="mt-px" />
          <span>{error}</span>
        </p>
      ))}

      {series && paste !== null && (
        <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
          <Field label="Podpisy, jedna linia na grafikę (bez plansz)">
            <Textarea rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} />
          </Field>
          <p className={UI_HINT}>
            Podpisy: {lines.length}, grafiki z podpisem: {captioned.length}.{lines.length > captioned.length && ` Nadmiarowe linie (${lines.length - captioned.length}) zostaną pominięte.`}
          </p>
          <Button
            className="self-start"
            disabled={lines.length === 0}
            onClick={() => {
              onChange(pasteCaptions(paste))
              setPaste(null)
            }}
          >
            Wstaw podpisy
          </Button>
        </div>
      )}

      {series && (
        <>
          <Field label="Podpis trafia do pola">
            <Select value={field} onChange={(e) => onChange(setCaptionField(e.target.value as FormTextField))}>
              {fields.map(({ name, label }) => (
                <option key={name} value={name}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          {value.visibility[field] === false && <p className={UI_HINT}>To pole jest ukryte na plakacie. Włącz je „okiem" w zakładce „Treść".</p>}

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 flex-none cursor-pointer accent-accent" checked={series.evenHeight} onChange={(e) => onChange(setEvenHeight(e.target.checked))} />
            <span>
              Równa wysokość na wszystkich grafikach
              <span className="block text-[0.8125rem] text-muted">Miejsce na tekst jest takie jak przy najdłuższym, więc zdjęcie i reszta nie przeskakują. Działa w obrębie jednego szablonu.</span>
            </span>
          </label>

          <div className="flex items-baseline justify-between gap-2">
            <span className={UI_LABEL}>Grafiki: {items.length}</span>
            {withoutCaption > 0 && <span className="text-[0.8125rem] text-muted">Bez podpisu: {withoutCaption}</span>}
          </div>
          <ol ref={list} className="m-0 flex list-none flex-col gap-2 p-0">
            {items.map((item, index) => {
              const current = item.id === active?.id
              // Kafelek pokazuje zdjęcie tylko wtedy, gdy naprawdę jest na grafice.
              const slotted = item.own ? hasPhotoSlot(item.own.posterKey, field === 'bannerTitle' ? 'banner' : 'social') : photoSlot
              const photo = slotted ? item.photos[0] : undefined
              return (
                <li key={item.id} className={`relative flex items-center gap-2 rounded-xl border p-2 ${current ? 'border-accent bg-accent-soft' : 'border-border'}`}>
                  {slot === index && dropLine('top')}
                  {slot === items.length && index === items.length - 1 && dropLine('bottom')}
                  {items.length > 1 && (
                    <button
                      type="button"
                      data-series-grip=""
                      aria-label={`Przesuń grafikę ${index + 1} (przeciągnij albo strzałki w górę i w dół)`}
                      title="Przeciągnij, żeby zmienić kolejność"
                      className={`-mx-1 inline-flex h-14 w-7 flex-none touch-none items-center justify-center rounded-md border-0 bg-transparent text-muted hover:bg-fg/[0.07] hover:text-fg ${slot !== null ? 'cursor-grabbing' : 'cursor-grab'}`}
                      onPointerDown={(event) => startDrag(event, index)}
                      onPointerMove={dragOver}
                      onPointerUp={() => endDrag(true)}
                      onPointerCancel={() => endDrag(false)}
                      onKeyDown={(event) => {
                        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                        event.preventDefault()
                        move(index, index + (event.key === 'ArrowUp' ? -1 : 1))
                      }}
                    >
                      <Icon name="grip" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Pokaż grafikę ${index + 1}${photo ? '' : item.own ? ' (plansza)' : ' (bez zdjęcia)'}`}
                    aria-pressed={current}
                    className="relative size-14 flex-none cursor-pointer overflow-hidden rounded-lg border border-field-border bg-sunken bg-cover p-0"
                    style={photo ? { backgroundImage: `url(${photo.src})`, backgroundPosition: `${photo.x}% ${photo.y}%` } : undefined}
                    onClick={() => onSelect(item.id)}
                  >
                    {/* Bez zdjęcia kafelek mówi, co to jest: miniatura planszy albo informacja, że zdjęcia brakuje. */}
                    {!photo &&
                      (item.own || !photoSlot ? (
                        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                          {renderThumb(item.id, THUMB)}
                        </span>
                      ) : (
                        <span className="absolute inset-x-0 top-1.5 text-center text-[0.6875rem] leading-tight text-muted">
                          Brak
                          <br />
                          zdjęcia
                        </span>
                      ))}
                    <span className="absolute bottom-0 left-0 rounded-tr-md bg-[rgba(15,23,42,0.75)] px-1.5 text-xs text-white">{index + 1}</span>
                  </button>
                  {item.own ? (
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <Select size="sm" aria-label={`Szablon planszy ${index + 1}`} value={item.own.posterKey} onFocus={() => onSelect(item.id)} onChange={(e) => onOwnLayout(item.id, e.target.value)}>
                        {[...new Set([...layouts, item.own.posterKey])].map((key) => (
                          <option key={key} value={key}>
                            Plansza: {posterRegistry[key]?.name ?? key}
                          </option>
                        ))}
                      </Select>
                      <Textarea
                        rows={2}
                        className="min-h-0! max-h-40 field-sizing-content"
                        aria-label={`Tytuł planszy ${index + 1}`}
                        placeholder="Tytuł planszy"
                        value={toPlain(item.own.texts[ownTitle])}
                        onFocus={() => onSelect(item.id)}
                        onKeyDown={(e) => nextOnEnter(e, index)}
                        onChange={(e) =>
                          onChange(updateOwn(item.id, (own) => ({ ...own, texts: { ...own.texts, [ownTitle]: applyPlainEdit(own.texts[ownTitle], e.target.value) } })))
                        }
                      />
                    </div>
                  ) : (
                  <Textarea
                    rows={2}
                    className="min-h-0! max-h-40 min-w-0 flex-1 field-sizing-content"
                    aria-label={`Podpis grafiki ${index + 1}`}
                    placeholder="Podpis"
                    value={toPlain(item.caption)}
                    onFocus={() => onSelect(item.id)}
                    onKeyDown={(e) => nextOnEnter(e, index)}
                    onChange={(e) => onChange(setSeriesCaption(item.id, applyPlainEdit(item.caption, e.target.value)))}
                  />
                  )}
                  <IconButton icon="trash" className="flex-none" label={`Usuń grafikę ${index + 1} z serii`} onClick={() => onRemove(item.id)} />
                </li>
              )
            })}
          </ol>
          <p className={UI_HINT}>Kadr zdjęcia i pozostałe teksty planszy ustawisz w zakładce „Treść". Enter przechodzi do następnego podpisu, a kolejność zmienisz, przeciągając wiersz za uchwyt.</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button icon="download" busy={exporting} onClick={onDownloadOne}>
              Pobierz tylko tę grafikę
            </Button>
            <ConfirmButton
              icon="close"
              question={items.length > 1 ? `Zostanie tylko wybrana grafika. Pozostałe (${items.length - 1}) znikną.` : 'Zakończyć serię? Grafika zostanie w edytorze.'}
              confirmLabel="Zakończ"
              onConfirm={onEnd}
            >
              Zakończ serię
            </ConfirmButton>
          </div>
        </>
      )}
    </div>
  )
}
