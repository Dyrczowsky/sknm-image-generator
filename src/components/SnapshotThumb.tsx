import { lookOf } from '../editor/seriesLook'
import { fromSnapshot } from '../snapshot/snapshot'
import type { EditorSnapshot } from '../snapshot/snapshot'
import { shapeFor } from '../posters/formats'
import { posterRegistry } from '../posters/registry'
import { SHAPE_SIZE } from '../posters/shape'
import { decodeScheme } from '../utils/colorScheme'
import { PosterScaled } from './PosterScaled'

interface SnapshotThumbProps {
  snapshot: EditorSnapshot
  // Bok pola w px, w które miniatura jest wpisana (dłuższym bokiem).
  box: number
}

// Miniatura plakatu ze snapshotu w polu `box`×`box`. Obrazów nie wczytuje -
// plakaty pokazują wtedy własne zaślepki. Nie zna historii ani projektów.
export function SnapshotThumb({ snapshot, box }: SnapshotThumbProps) {
  const known = posterRegistry[snapshot.poster_key]
  const frame = { width: box, height: box }
  if (!known) return <div className="bg-border" style={frame} />

  const state = fromSnapshot(snapshot, () => undefined)
  const { medium, format, orientation } = snapshot.export
  // Seria: miniatura pokazuje jej pierwszą grafikę.
  const { form, posterKey, colors } = lookOf(state.form, snapshot.poster_key, decodeScheme(state.colorScheme), medium, null)
  const poster = posterRegistry[posterKey] ?? known
  const shape = shapeFor(format, orientation, Boolean(poster.storyShape))
  const { width, height } = SHAPE_SIZE[shape]
  const Poster = medium === 'banner' ? poster.Banner : poster.Component

  return (
    <div className="flex items-center justify-center" style={frame}>
      <PosterScaled size={(box * width) / Math.max(width, height)} shape={shape}>
        <Poster data={form} scheme={colors.scheme} accent={colors.accent} lang={state.lang} />
      </PosterScaled>
    </div>
  )
}
