import type { ComponentType } from 'react'

// --- Dane formularza (stan edytora) ---
// `zoom` >= 1 (brak = 1 = zdjęcie dopasowane do kadru, najmniejsze możliwe).
export interface PhotoValue { src: string; x: number; y: number; zoom?: number }
export type ListItem = Record<string, string>

// Pola tekstowe formularza - sterowane checkboxem widoczności. Wchodzą do
// snapshotu edytora razem z resztą `FormValues` (src/snapshot/snapshot.ts);
// nowe pole formularza musi tam zostać obsłużone.
export const FORM_TEXT_FIELDS = [
  'title', 'subtitle', 'speaker', 'event_date', 'event_time', 'location', 'badge', 'badge2', 'body',
  // Ciekawostka: rok wydarzenia (np. "2001"), duży akcent na plakacie.
  'year',
  // Duży tekst banera (pusty = nazwa koła); osobny od tytułu plakatu.
  'bannerTitle',
] as const
export type FormTextField = (typeof FORM_TEXT_FIELDS)[number]

// Widoczność pól tekstowych na plakacie. Brak klucza / `true` = widoczne;
// `false` = ukryte przez `display: none` (pole znika z układu, patrz
// `withPlaceholders` w posters/fallback.ts).
export type FieldVisibility = Partial<Record<FormTextField, boolean>>

export type QrSide = 'left' | 'right'
// Kod QR w rzędzie stopki albo we własnym wierszu nad nią (tylko plakaty).
export type QrPlacement = 'inline' | 'above'

// Ciekawostka: układ plakatu - ze zdjęciem, panorama albo archiwum.
export type CiekawostkaLayout = 'zdjecie' | 'panorama' | 'archiwum'

export interface FormValues extends Record<FormTextField, string> {
  // `body` to dłuższy akapit treści (np. szablon „Komunikat rozszerzony").
  visibility: FieldVisibility
  // Grafiki/logotypy w stopce (data URL-e), w kolejności wyświetlania.
  graphics: string[]
  // Czy przed listą grafik renderować domyślne logo Politechniki Krakowskiej.
  showPkLogo: boolean
  // Które logo PK: samo „PK", „PK + WIiM" (wydział) czy „+ KMS" (katedra).
  pkLogo: PkLogoKind
  // Czy po logo PK renderować logo SKNM (sygnet + nazwa koła).
  showSknmLogo: boolean
  // Link/tekst do zakodowania w kodzie QR w stopce. Pusty = brak QR.
  qrUrl: string
  // Strona kodu QR w stopce: przy lewej krawędzi albo przy logotypach.
  qrSide: QrSide
  qrPlacement: QrPlacement
  photos: Record<string, PhotoValue[]>
  lists: Record<string, ListItem[]>
  // Mnożnik rozmiaru tytułu/pozostałego tekstu (suwaki w zakładce „Wygląd") - 1 =
  // domyślny rozmiar szablonu. `scaleLinked` - czy suwaki są spięte
  // (przesunięcie jednego ustawia oba na ten sam procent).
  titleScale: number
  textScale: number
  scaleLinked: boolean
  // Konferencja: punkty programu rozkładają się równomiernie na całą wysokość
  // obszaru listy (zamiast stałych odstępów).
  fillAgenda: boolean
  // Gala, Data: opis na całą szerokość plakatu zamiast wąskiej kolumny.
  wideSubtitle: boolean
  // Ciekawostka: wybrany układ plakatu.
  ciekawostkaLayout: CiekawostkaLayout
  // Baner: linia z datą, godziną i miejscem (wartości wspólne z plakatem).
  bannerShowEvent: boolean
  // Baner: treść w środkowym pasie, który Facebook pokazuje na telefonie
  // (wyłączone: treść prawie do krawędzi, np. karuzela strony).
  bannerFbMargins: boolean
  // Seria grafik o wspólnym wyglądzie (src/editor/series.ts); `null` = jedna grafika.
  series: Series | null
}

// Pozycja serii: zdjęcia zastępują `photos.photo`, podpis trafia do pola serii.
// `own` = plansza: własny szablon, teksty i widoczność pól (podpis się nie liczy).
export interface SeriesItem { id: string; photos: PhotoValue[]; caption: string; own: SeriesOwn | null }
export interface SeriesOwn {
  posterKey: string
  // Zakodowana kolorystyka; `null` = wspólna, o ile szablon planszy ją ma.
  colorScheme: string | null
  texts: Record<FormTextField, string>
  visibility: FieldVisibility
}
// `items` nigdy nie jest puste - pusta seria to `null`. `evenHeight`: teksty
// zajmują na każdej grafice tyle miejsca, ile najdłuższy z nich.
export interface Series { captionField: FormTextField; evenHeight: boolean; items: SeriesItem[] }

// Przekształcenie stanu formularza. Formularze zgłaszają zmiany jako takie
// funkcje (gotowe są w editor/formState.ts), a edytor podaje je do `setForm`.
export type FormUpdate = (form: FormValues) => FormValues

// --- Wiersze lokalnej bazy SQLite (sql.js): szablony i stary draft ---
// Stan edytora nie siedzi już w SQLite (to kopia robocza w src/workspace/);
// `draft` jest tylko odczytywany, raz, przy migracji.
export interface TemplateRow { id: number; name: string; poster_key: string }

export interface DraftRow {
  id: number
  title: string | null
  subtitle: string | null
  speaker: string | null
  event_date: string | null
  event_time: string | null
  location: string | null
  badge: string | null
  badge2: string | null
  body: string | null
  visibility: string | null
  color_scheme: string | null
  template_id: number | null
  updated_at: string | null
}

// --- Wspólna historia (Supabase, tabela `sknm_poster_history`) ---
export interface HistoryEntry {
  id: number
  // Znacznik czasu ISO.
  created_at: string
  // Klucz layoutu z rejestru plakatów - wspólny dla wszystkich urządzeń
  // (lokalne `templates.id` różnią się między przeglądarkami).
  poster_key: string
  title: string
  subtitle: string
  speaker: string
  event_date: string
  event_time: string
  location: string
  color_scheme: string | null
  // Pełny snapshot edytora (surowy jsonb); null w starych wpisach sprzed snapshotów.
  snapshot: unknown
  // Skąd wpis: z aplikacji albo wygenerowany przez API (Worker, wpisy bez autora).
  source: 'app' | 'ai'
  // Publiczny link do PNG w kubełku `sknm-ai-images`; tylko dla wpisów AI.
  image_url: string | null
}

// Aplikacja nie ustawia `source` ani `image_url` - polityka RLS pozwala jej
// wstawić wyłącznie wpis `app` bez obrazu.
export type NewHistoryEntry = Omit<HistoryEntry, 'id' | 'created_at' | 'source' | 'image_url'>

// --- Schematy kolorów ---
export type SygnetName = 'negatywny' | 'granat' | 'zloty' | 'szary' | 'czarny' | 'srebrny'
export type LogoVariant = 'light' | 'dark'
// Logo PK w stopce: samo logo uczelni, z Wydziałem Informatyki i Matematyki
// albo z wydziałem i Katedrą Matematyki Stosowanej.
export type PkLogoKind = 'pk' | 'wiim' | 'kms'
export type AccentName = 'zolty' | 'pomaranczowy' | 'granatowy' | 'zloty' | 'srebrny'
export type PosterLang = 'pl' | 'en'

export interface ResolvedScheme {
  cssVars: Record<`--${string}`, string>
  sygnet: SygnetName | undefined
  logoVariant: LogoVariant | undefined
}

// --- Propsy plakatów / formularzy / rejestru ---
// `data` plakatu: fragment formularza (edytor / miniatury = {}), pola
// opcjonalne i null-tolerancyjne. HistoryEntry wpasowuje się tu strukturalnie
// (pola tekstowe pokrywają się, nadmiarowe kolumny nie przeszkadzają).
export type RawPosterData = { [K in keyof FormValues]?: FormValues[K] | null }
// Kształt renderowanego plakatu. `square` to format social i wszystkie
// miniatury; `portrait`/`landscape` to proporcja papieru A (1:√2);
// `cover`/`event` to banery Facebooka (okładka strony / wydarzenia),
// `carousel` - slajd Smart Slider 3 na sknm.pk.edu.pl.
export type PosterShape = 'square' | 'portrait' | 'landscape' | 'cover' | 'event' | 'carousel' | 'story' | 'post'
// Zakładka wyboru szablonu: grafika social (i druk) albo szeroki baner.
export type Medium = 'social' | 'banner'
export type Orientation = 'portrait' | 'landscape'
export type FileType = 'png' | 'pdf'

export interface PosterProps { data: RawPosterData; scheme?: string; accent?: AccentName; lang?: PosterLang }

export interface FormProps {
  value: FormValues
  onChange: (update: FormUpdate) => void
}

export interface RegistryEntry {
  name: string
  Component: ComponentType<PosterProps>
  // Szeroka wersja tego samego layoutu (zakładka „Baner").
  Banner: ComponentType<PosterProps>
  // Baner tego layoutu ma miejsce na zdjęcie - zakładka „Treść" banera (`FormBanner`) pokaże galerię.
  bannerPhoto?: boolean
  // Baner ma program (lista `agenda`, edytowana w FormBanner).
  bannerAgenda?: boolean
  // Layout ma własny wysoki układ Story (1080×1920) zamiast kwadratu na wysokim płótnie.
  storyShape?: boolean
  // Ile razy większy od formatu jest pobierany plik social (domyślnie 1). Układ
  // zostaje ten sam, rośnie liczba pikseli.
  exportScale?: number
  // Layout tylko dla banerów (np. „Warsztat – bez zdjęcia"): ukryty w trybie
  // „Social media i druk"; przełączenie na ten tryb wybiera `fallbackKey`.
  bannerOnly?: { fallbackKey: string }
  // Treść layoutu (zakładka „Treść"). Rozmiar tekstu i logotypy to zakładka
  // „Wygląd", wspólna dla wszystkich layoutów - nie należą do `Form`.
  Form: ComponentType<FormProps>
}
