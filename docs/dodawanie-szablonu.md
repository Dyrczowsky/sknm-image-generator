# Dodawanie nowego szablonu (layoutu plakatu)

Przykład: dodajemy layout `piknik` ("Piknik").

Nazewnictwo: `poster_key` to krótki, mały wyraz bez spacji (`piknik`), używany
w rejestrze, w `schemes.ts`, w bazie i w URL-u podglądu. Komponenty to
`PosterPiknik` / `FormPiknik`.

## 1. Komponent plakatu — `src/posters/PosterPiknik.tsx`

Plakat dostaje `PosterProps` (`{ data, scheme, accent, lang }`), uzupełnia dane placeholderami
i rozwiązuje schemat kolorów. Kontener to zawsze `PosterFrame` (1080×1080).

```tsx
import type { PosterProps } from '../types'
import { PLACEHOLDERS, withPlaceholders } from './fallback'
import { resolveScheme } from './schemes'
import { PosterFooter } from './blocks/PosterFooter'
import { InfoLine } from './blocks/InfoLine'
import { PosterFrame } from './blocks/PosterFrame'
import { PosterText } from './blocks/PosterText'
import { Sygnet } from './blocks/Sygnet'

export function PosterPiknik({ data, scheme, accent, lang = 'pl' }: PosterProps) {
  const { raw, event_date, logoSlots, qrUrl, qrSide, qrPlacement, hidden, fx, titleScale, textScale } = withPlaceholders(data)
  const { cssVars, sygnet, logoVariant } = resolveScheme('piknik', scheme, accent)

  return (
    <PosterFrame vars={cssVars} padding={72}>
      <Sygnet name={sygnet} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <PosterText path="title" value={raw.title} fallback={PLACEHOLDERS.title} multiline label="Tytuł"
          style={{ fontSize: 96 * titleScale, fontWeight: 800, lineHeight: 0.95, whiteSpace: 'pre-line', ...fx('title') }} />
        <PosterText path="subtitle" value={raw.subtitle} multiline label="Opis / podtytuł"
          style={{ fontSize: 32 * textScale, color: 'var(--accent)', whiteSpace: 'pre-line', ...fx('subtitle') }} />
        <InfoLine
          parts={[
            { text: event_date, hidden: hidden('event_date') },
            { field: { path: 'location', value: raw.location, fallback: PLACEHOLDERS.location, label: 'Lokalizacja' }, hidden: hidden('location') },
          ]}
        />
      </div>

      {/* Stopka: logo PK w prawym dolnym rogu (ta sama pozycja we wszystkich
          szablonach), treść lewego rogu w `lead`. Kod QR stoi tam, gdzie
          wybrał użytkownik (lewy margines / przy logo, w stopce / nad nią) -
          nigdy „w środku" za tekstem. `logoSlots` to logo PK (o ile włączone)
          i grafiki wgrane w zakładce „Wygląd". */}
      <PosterFooter
        qrUrl={qrUrl} qrSide={qrSide} qrPlacement={qrPlacement} slots={logoSlots} variant={logoVariant}
        lead={<div>sknm.pk.edu.pl</div>}
      />
    </PosterFrame>
  )
}
```

Reguły:

- **Style tylko inline + `var(--rola)`** — patrz [stylowanie.md](./stylowanie.md). Nie Tailwind.
- Każdy kolor sterowany schematem to rola CSS (`var(--page-bg)`, `var(--accent)`, ...).
  Kolor stały we wszystkich wariantach może zostać literałem w JSX (jak np. koralowa
  etykieta miesiąca w layoucie `data`).
- Powtarzalne fragmenty (sygnet, plakietka, stopka z logo, linia info, wielka liczba
  dnia, trójkąty, kliny) bierz z `src/posters/blocks/` zamiast pisać od zera.
- **Tekst z formularza przez `PosterText`** (`blocks/PosterText.tsx`): na podglądzie
  w edytorze można go kliknąć, zmienić i sformatować (pasek formatowania), poza
  edytorem rysuje się statycznie z formatowaniem. `value` to surowe pole z `raw`,
  `fallback` - to, co plakat pokazuje przy pustym polu (`PLACEHOLDERS`,
  `DEFAULT_BADGE[...][lang]`), `label` - podpis pola jak w formularzu. Pola
  `textarea` dostają `multiline`, pola w linii/pigułce `inline`, wielkie litery
  `transform="uppercase"` (nie `.toUpperCase()` - zapis zostaje bez zmian).
  Pole bez wartości zastępczej rysuj warunkowo przez
  `toPlain(raw.<pole> ?? '') !== ''` (same znaczniki formatu to też puste pole).
  Plakietka: `<Badge field={{ path, value, fallback, label }} />`, `InfoLine`:
  część `{ field: {...}, hidden }`, `secondLine={{ path, value, ... }}`.
  Pozycje list: `path="lists.<lista>.<i>.<klucz>"` + `listSeed` (lista, którą
  szablon rysuje, gdy w formularzu jej brak). Daty i godziny zostają zwykłym tekstem.
- Wbudowany tekst w dwóch językach (domyślna plakietka, linie brandingu, adres
  strony) trzymaj w `src/posters/copy.ts` i wybieraj przez `[lang]`, np.
  `fallback: DEFAULT_BADGE.piknik[lang]`.
- Wymiary i typografię trzymaj w skali z `src/posters/theme.ts`, gdzie pasuje.
- **Widoczność pól:** dołóż `fx` (i `hidden`) z `withPlaceholders(data)` i rozlej
  `...fx('<pole>')` na element każdego pola tekstowego, np.
  `<PosterText path="title" ... style={{ fontSize: 96, ...fx('title') }} />`. Pola
  przekazywane do `InfoLine` podajesz jako `{ text | field, hidden: hidden('<pole>') }`. Ukryte pole
  dostaje `display: none` i wypada z układu - plakat sam się przekłada. Jeśli pole
  siedzi w osobnym kontenerze z tłem/ramką (np. pływające pudełko z datą), owiń
  ten kontener warunkiem `{!hidden('<pole>') && ...}`, żeby nie zostało puste
  pudełko.

## 2. Formularz (Treść) — `src/forms/FormPiknik.tsx`

Edytor ma trzy zakładki: Szablon, Treść i Wygląd. `Form` z rejestru to
**wyłącznie zakładka „Treść"**: lista pól podana wspólnemu szkieletowi
`PosterForm`, który sam dokłada grupy „Teksty", opcjonalnie „Zdjęcia" i „Kod QR".
Zakładkę „Wygląd" (rozmiar tekstu, logo PK i logotypy stopki - `LookFields`)
rysuje powłoka, taką samą dla każdego layoutu i dla banera
(`forms/EditorPanels.tsx`), więc nowy layout niczego tam nie dopisuje.

```tsx
import type { FormProps } from '../types'
import { FIELDS } from './fields'
import type { FieldSpec } from './fields'
import { PosterForm } from './PosterForm'

const PIKNIK_FIELDS: FieldSpec[] = [
  FIELDS.title,
  { name: 'subtitle', label: 'Podtytuł' },
  FIELDS.date,
  FIELDS.location,
]

export function FormPiknik(props: FormProps) {
  return <PosterForm {...props} fields={PIKNIK_FIELDS} />
}
```

Z czego się składa:

- `FieldSpec` (`fields.ts`) — opis pola: `name` (klucz w `FormValues`), `label`,
  `type` (`text` domyślnie / `date` / `time` / `textarea` dla dłuższego akapitu,
  patrz `FormKomunikat.tsx`) i opcjonalny `placeholder`. Bez `placeholder` pole
  pokazuje wartość przykładową z `PLACEHOLDERS` (`posters/fallback.ts`). Każde
  pole ma checkbox widoczności.
- `FIELDS` — gotowe pola o typowych podpisach (tytuł, podtytuł, prelegent, data,
  godzina, lokalizacja); `badgeField(placeholder)` — pole plakietki, którego
  placeholder to domyślna treść z `DEFAULT_BADGE` w `posters/copy.ts`.
- `photoLabel="..."` na `PosterForm` — dokłada grupę „Zdjęcia": galerię 0..4
  zdjęć z kadrowaniem (`value.photos.photo`); po stronie plakatu
  `<PhotoGallery photos={photos.photo} />`.
- `children` `PosterForm` — grupy własne layoutu (`FormGroup`) między tekstami a
  zdjęciami, np. lista powtarzalna (program konferencji w `FormKonferencja.tsx`,
  `value.lists`). Odstępy i kreski między grupami daje kontener `PANEL_STACK`
  w `PosterForm`, więc własna grupa nie dodaje paddingu ani `<form>`.

Formularz nie zmienia stanu sam: woła `onChange(przekształcenie)`, gdzie
przekształcenia (`setField`, `addGraphics`, `addListItem`, ...) to czyste
funkcje z `src/editor/formState.ts`. Nowy rodzaj zmiany = nowa funkcja tam
(+ test w `formState.test.ts`).

Suwaki rozmiaru (70%-130%, `value.titleScale` / `value.textScale`, spinacz
`value.scaleLinked`) leżą we wspólnym „Wyglądzie", nie w formularzu layoutu -
plakat musi je tylko uwzględnić. W komponencie plakatu pomnóż
`fontSize` tytułu przez `titleScale` (`fontSize: 96 * titleScale`), a
podtytułu/treści przez `textScale` — jeśli podtytuł jedzie przez `InfoLine`,
użyj `partsStyle`/`secondLineStyle` zamiast przestylowywać cały wiersz (patrz
`PosterWyklad.tsx`/`PosterData.tsx`). Suwaki, grafiki, zdjęcia i listy
zapisują się tak samo jak pola tekstowe: wszystko, co jest w `FormValues`,
trafia do snapshotu stanu plakatu (`src/snapshot/snapshot.ts`) — kopii
roboczej, projektu i historii — więc wraca po odświeżeniu strony.

Nowe pole w `FormValues` (albo nowe ustawienie eksportu) musi zostać dopisane
do snapshotu: do `EMPTY_FORM` (`editor/formState.ts`) i do `parseForm`
w `snapshot.ts` (a dla ustawień eksportu — do `normalizeExportSettings`
w `posters/formats.ts`). Bez tego kod się nie skompiluje, a `snapshot.test.ts`
wymaga też wartości w `FULL_FORM` / `FULL_EXPORT`. Obrazy w polu trzymaj jako
data URL-e (tak jak `graphics` i `photos`), a w snapshocie jako nazwy plików
— patrz „Grafiki" w [architektura.md](./architektura.md#grafiki).

Stan formularza jest globalny — nie każdy layout musi używać wszystkich pól.
Logotypy i rozmiary tekstu z „Wyglądu" dostaje jednak każdy layout, więc plakat
powinien rysować `logoSlots` w stopce i mnożyć teksty przez suwaki (inaczej te
kontrolki nic na nim nie zrobią).

## 3. Schemat kolorów — `src/posters/schemes.ts`

Każdy layout musi mieć **pełny blok bazowy** (`default`, a gdy go nie ma -
pierwszy schemat) ze wszystkimi rolami, których używa jego komponent (rola
nieobecna spada do `:root` w `index.css` — patrz `⚠️` w
[stylowanie.md](./stylowanie.md)).

```ts
const piknik: LayoutSchemes = {
  default: {
    pageBg: colors.lime, pageText: colors.limeText, accent: colors.navy,
    sygnet: 'granat', logoVariant: 'dark',
  },
  // kolejne warianty nadpisują tylko różnice; kolejność kluczy = kolejność
  // swatchy na pasku kolorystyki:
  czern: { pageBg: colors.black, pageText: colors.cream, accent: colors.lime,
           sygnet: 'negatywny', logoVariant: 'dark' },
}
```

Kolor `colors.gold` w schemacie łączymy **wyłącznie** z sygnetem `'zloty'`,
a `colors.silver` z `'srebrny'` (schematy „okazjonalny złoty" / „okazjonalny
srebrny"). W innych wariantach akcent to `lime` / `coral` / `navy`.

Nowy layout może dodać wpis w `accentRecipes` (mapa `(accent, ctx) => nadpisania
ról akcentowych`) albo zostawić go `undefined` — wtedy kontrolka akcentu jest dla
tego layoutu wyłączona (jak `data`).

Zarejestruj blok:

```ts
export const schemes: Record<string, LayoutSchemes> = {
  ogloszenie, gala, gosc, data, wyklad, konferencja, rekrutacja, warsztat, komunikat, piknik,
}
```

To wszystko — pasek kolorystyki w generatorze budowany jest wprost z tego bloku
(`schemesFor(poster_key)`), `registry.ts` nie trzyma listy schematów. Layout
z jednym schematem nie pokazuje paska.

Jeśli używasz nazwy wariantu spoza `default / limonka / czern / jasny / szary`
(layout `data` ma dodatkowo `okazjonalnyZloty` / `okazjonalnySrebrny`), dopisz
jej podpis do `SCHEME_LABELS` na dole `schemes.ts` (bez wpisu swatch pokaże
surowy klucz).

Więcej o rolach, `resolveScheme` i konwencji `camelCase → --kebab`:
[dodawanie-schematu-kolorow.md](./dodawanie-schematu-kolorow.md).

## 4. Baner — `src/posters/banners/BannerPiknik.tsx`

Każdy layout ma też szeroką wersję dla rodzaju grafiki „Baner" (okładka strony
1640×624 i okładka wydarzenia 1920×1005 na Facebooku). To osobny komponent z
tymi samymi propsami (`PosterProps`), tym samym kluczem w `resolveScheme` i tymi
samymi blokami, ale to **wizytówka koła, nie plakat**: zachowuje charakter
layoutu (kliny, zygzak, zdjęcie...), a zamiast tytułu i prelegenta pokazuje
duży tekst banera - własne pole `bannerTitle`, puste = nazwa koła
`CLUB_NAME[lang]` (`posters/copy.ts`) - i opcjonalną linię z datą, godziną i
miejscem. Najprościej skopiować najbliższy istniejący baner (np.
`BannerOgloszenie.tsx`).

Reguły:

- Wysokość układu to zawsze 624 px, szerokość 1192-1640 px - projektuj raz,
  płynnie na szerokość; nie rozgałęziaj po kształcie.
- Marginesy bierz z `useBannerLayout()` (`padX`, `padY`) i podaj je w
  `PosterFrame` przez `style={{ padding: ... }}`. Tekst, logo i QR muszą zostać
  w środkowej kolumnie (między `padX` z lewej i z prawej); poza nią może wyjść
  tylko dekoracja i zdjęcia - Facebook przycina boki okładki na telefonie.
- Stopka: `<BannerFooter qrUrl={qrUrl} qrSide={qrSide} slots={logoSlots} variant={logoVariant} lead={...} />`
  z `banners/common.tsx` (mniejszy QR, ten sam układ co `PosterFooter` w plakacie,
  zawsze w rzędzie stopki - baner jest za niski na wiersz nad nią). Gdy kolumna
  jest wąska, adres strony daj linijkę wyżej zamiast w `lead` (patrz BannerKonferencja).
  Sygnet: `<Sygnet name={sygnet} width={BANNER_SYGNET_W} />`.
- Duży tekst: `<PosterText path="bannerTitle" value={raw.bannerTitle}
  fallback={CLUB_NAME[lang]} multiline label="Tekst banera" style={...} />` -
  edytowalny na podglądzie. Tuż pod nim `<BannerEventLine data={data}
  lang={lang} />` (`banners/common.tsx`): rysuje się tylko przy włączonym
  `bannerShowEvent` i pomija puste pola (bez wartości przykładowych, oko z
  formularza plakatu nie działa). Jeśli dodatkowy element zmieniłby układ
  pustego banera, owiń tytuł z linią tylko przy `hasBannerEvent(data)`
  (`banners/eventLine.ts`) - jak `BannerWarsztatBezZdjecia`.
- Z `withPlaceholders(data)` bierz tylko `raw`, `logoSlots`, `qrUrl`, `photos`
  oraz suwaki: duży tekst mnóż przez `titleScale`, resztę przez `textScale`.
- Jeśli baner ma miejsce na zdjęcie, ustaw w rejestrze `bannerPhoto: true` -
  wspólny formularz banera (`FormBanner`) pokaże wtedy galerię zdjęć.
- Wariant samego banera (np. `warsztatBezZdjecia` - Warsztat bez zdjęcia,
  wyśrodkowany) to osobny wpis rejestru z `bannerOnly: { fallbackKey }`:
  w trybie „Social media i druk" kafelek jest ukryty, a przełączenie na ten
  tryb wraca do `fallbackKey` z zachowaniem kolorystyki. Schematy dzieli z
  layoutem bazowym przez alias w `schemes` i `accentRecipes` (`schemes.ts`).

## 5. Rejestr — `src/posters/registry.ts`

```ts
import { PosterPiknik } from './PosterPiknik'
import { BannerPiknik } from './banners/BannerPiknik'
import { FormPiknik } from '../forms/FormPiknik'

export const posterRegistry: Record<string, RegistryEntry> = {
  // ...
  piknik: { name: 'Piknik', Component: PosterPiknik, Banner: BannerPiknik, Form: FormPiknik },
}
```

`name` to podpis kafelki w TemplateSelector. `Form` to tylko zakładka „Treść"
(krok 2); opcjonalne `bannerPhoto: true` — patrz krok 4.

## 6. Domyślny szablon w bazie — `src/db/schema.ts`

```ts
export const DEFAULT_TEMPLATES = [
  // ...
  { name: 'Piknik', poster_key: 'piknik' },
]
```

`syncTemplates()` dogrywa brakujące wpisy po `poster_key` przy każdym starcie,
także do baz zapisanych wcześniej w IndexedDB — **nie trzeba** podbijać
`SCHEMA_VERSION` (to tylko przy zmianie kształtu tabel).

## 7. Sprawdzenie

Katalog szablonów dla AI (`api/src/templates.json`): po dodaniu layoutu dopisz
jego wpis w `USE_FOR` (`src/api/catalog.ts`), wyeksportuj listę pól formularza
(`PIKNIK_FIELDS`, ewentualnie `PIKNIK_PHOTO_LABEL`), dopisz ją w `FIELDS_BY_KEY`
i uruchom `npx vitest run src/api -u`. CI wywali się, gdy plik JSON jest nieaktualny.

```bash
npm run build      # typecheck + build
npm test
```

Podgląd z danymi przykładowymi (dev):
`http://localhost:5173/poster/piknik`
oraz `.../poster/piknik/czern`.

Potem uruchom `npm run dev`, wybierz „Piknik" w zakładce „Szablon", wypełnij
„Treść", sprawdź „Wygląd" (suwaki rozmiaru, logotypy) i zweryfikuj podgląd na
żywo oraz eksport PNG („Pobierz PNG" w pasku projektu).

Szablon musi wyglądać dobrze w **trzech kształtach**. Otwórz
`/poster/<klucz>?shape=portrait` i `/poster/<klucz>?shape=landscape`
(bez parametru — kwadrat). Elementy o stałych wymiarach w px (kliny,
zdjęcia, pasy) skaluj przez `usePosterShape()` z `src/posters/shape.ts`
(`kx`/`ky` = ile razy ramka jest szersza/wyższa od kwadratu) — nie
wpisuj `1080` na sztywno i nie rozgałęziaj po formacie papieru. W kreatorze
sprawdź też eksport A4 w pionie i poziomie (PNG i PDF).

Baner obejrzyj pod `/poster/<klucz>?shape=cover` i `?shape=event`, a w
kreatorze po wybraniu rodzaju grafiki „Baner" (oba formaty Facebooka, długi tytuł, kod QR).

## 8. Opcjonalnie: wysoki Story i długi opis

**Własny układ Story (`storyShape`).** Domyślnie format Story (1080×1920)
rysuje kwadrat z dostawką tła. Jeśli szablon ma mieć prawdziwie wysoki
układ, ustaw w rejestrze flagę `storyShape: true` (patrz `ciekawostka`).
Wtedy `shapeFor` zwraca dla Story kształt `'story'` (`SHAPE_SIZE.story` =
1080×1920), a eksport rasteryzuje węzeł wprost 1080×1920 (`downloadFixed`
w `src/posters/export.ts`). Komponent wykrywa to przez
`usePosterShape().shape === 'story'`. Podgląd: `/poster/<klucz>?shape=story`.

**Większy plik (`exportScale`).** `exportScale: 2` w rejestrze podwaja
piksele pobieranego pliku social (np. kwadrat 2160×2160) bez zmiany układu.
Używa go `fotorelacja`, żeby logo PK miało w pliku co najmniej 64 px także
wtedy, gdy rząd znaków się zmniejszy. Banery i papier pomijają tę flagę.
API też: zapisuje pliki 1:1, bo magazyn obrazów przyjmuje do 10 MB.

Strefy bezpieczne Story (interfejs Instagrama/Facebooka zasłania krawędzie):
nic ważnego w górnych **250 px** i dolnych **340 px** — zostaw tam tylko tło
i dekorację (w `ciekawostka`: `padding: 250px 72px 340px`).

**Długi tekst (`PosterAutoFit` + `posterFit`).** Gdy pole tekstowe ma się
zmieścić w pudełku o ograniczonej wysokości, owiń je w `PosterAutoFit`
(`src/posters/blocks/PosterAutoFit.tsx`) i podaj rozmiar fontu przez
`posterFit(px)` (`src/posters/blocks/posterFit.ts`), np.
`fontSize: posterFit(30 * textScale)`. Pudełko zmniejsza font (zmienna
`--fit`), aż tekst się zmieści, nie niżej niż `min` (np. `0.75`); gdy nadal
się nie mieści, zgłasza `notice` przez `PosterEdit.onNotice` (ostrzeżenie pod
podglądem, poza plikiem PNG), a nadmiar jest ucinany, żeby nie wchodził na
stopkę. Pudełko ustaw np. `style={{ flex: 1, minHeight: 0 }}`.
