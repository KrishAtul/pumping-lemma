import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, RefObject } from 'react'
import { flip, measure, popIn, shake, shrinkOut } from '../animations/animations'
import type { Positions } from '../animations/animations'
import { moveHandle, nearestBoundary } from '../logic/splitter'
import type { HandleName, SplitViolation } from '../logic/splitter'
import type { Split } from '../logic/types'
import AnimatedNumber from './AnimatedNumber'

type PartKind = 'x' | 'y' | 'z'

interface Props {
  w: string
  split: Split
  i: number
  p: number
  // when true the two handles can be dragged to choose the split
  editable?: boolean
  onSplitChange?: (start: number, end: number) => void
}

// ---------- shared helpers ----------

// Every render: slide tiles from their old spots (FLIP), pop in new ones,
// then remember where everything is for next time.
function useTileMotion(ref: RefObject<HTMLDivElement | null>) {
  const last = useRef<Positions | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (last.current) {
      flip(el, last.current)
      const fresh = [...el.querySelectorAll<HTMLElement>('[data-flip]')].filter(
        (t) => t.dataset.flip !== undefined && !last.current?.has(t.dataset.flip),
      )
      fresh.forEach((t, k) => popIn(t, k * 45))
    }
    last.current = measure(el)
  })

  // after a resize the old positions are wrong, so just remember the new ones
  useEffect(() => {
    function remember() {
      if (ref.current) last.current = measure(ref.current)
    }
    window.addEventListener('resize', remember)
    return () => window.removeEventListener('resize', remember)
  }, [ref])
}

// Tiles fade between three coloured faces, so changing x/y/z only animates opacity.
function Tile({ ch, part, flipKey, extraClass = '', copy }: {
  ch: string
  part: PartKind
  flipKey: string
  extraClass?: string
  copy?: number
}) {
  return (
    <span className={`vtile vtile-on-${part} ${extraClass}`} data-flip={flipKey} data-copy={copy}>
      <span className="vtile-face vtile-face-x">{ch}</span>
      <span className="vtile-face vtile-face-y">{ch}</span>
      <span className="vtile-face vtile-face-z">{ch}</span>
    </span>
  )
}

function tilesIn(track: HTMLElement): HTMLElement[] {
  return [...track.querySelectorAll<HTMLElement>('.vtile')]
}

// x position (inside the track) of the gap before letter k
function boundaryX(tiles: HTMLElement[], k: number): number {
  if (tiles.length === 0) return 0
  if (k <= 0) return tiles[0].offsetLeft - 5
  if (k >= tiles.length) {
    const t = tiles[tiles.length - 1]
    return t.offsetLeft + t.offsetWidth + 5
  }
  const left = tiles[k - 1]
  return (left.offsetLeft + left.offsetWidth + tiles[k].offsetLeft) / 2
}

function placeX(el: HTMLElement | null, x: number) {
  if (el) el.style.transform = `translateX(${x}px)`
}

// put a label in the middle of a run of tiles, or at a gap if the run is empty
// (an empty x or z is just hidden, but y^0 is worth showing)
function placeLabel(el: HTMLElement | null, run: HTMLElement[], fallbackX: number, showEmpty = false) {
  if (!el) return
  el.style.opacity = run.length > 0 || showEmpty ? '1' : '0'
  const x =
    run.length === 0
      ? fallbackX
      : (run[0].offsetLeft + run[run.length - 1].offsetLeft + run[run.length - 1].offsetWidth) / 2
  el.style.transform = `translateX(${x}px) translateX(-50%)`
}

const TIP_TEXT: Record<SplitViolation, (p: number) => string> = {
  XY_TOO_LONG: (p) => `|xy| ≤ p: y has to end within the first ${p} symbols`,
  Y_EMPTY: () => '|y| ≥ 1: y cannot be empty',
}

// ---------- row 1: w split into x | y | z ----------

function SplitRow({ w, split, p, editable, onSplitChange }: Omit<Props, 'i'>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const labelRefs = { x: useRef<HTMLSpanElement>(null), y: useRef<HTMLSpanElement>(null), z: useRef<HTMLSpanElement>(null) }
  const bracketLine = useRef<HTMLSpanElement>(null)
  const bracketLeft = useRef<HTMLSpanElement>(null)
  const bracketRight = useRef<HTMLSpanElement>(null)
  const bracketLabel = useRef<HTMLSpanElement>(null)
  const handleRefs = { start: useRef<HTMLButtonElement>(null), end: useRef<HTMLButtonElement>(null) }
  const tipRef = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState<{ which: HandleName; text: string } | null>(null)
  const lastViolation = useRef<SplitViolation | null>(null)
  const tipTimer = useRef<number | undefined>(undefined)

  const start = split.x.length
  const end = start + split.y.length
  const n = w.length

  useTileMotion(trackRef)

  // move labels, bracket and handles to match the new layout
  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const tiles = tilesIn(track)
    placeLabel(labelRefs.x.current, tiles.slice(0, start), boundaryX(tiles, 0))
    placeLabel(labelRefs.y.current, tiles.slice(start, end), boundaryX(tiles, start))
    placeLabel(labelRefs.z.current, tiles.slice(end), boundaryX(tiles, n))

    const left = boundaryX(tiles, 0)
    const right = boundaryX(tiles, Math.min(p, n))
    placeX(bracketLeft.current, left)
    placeX(bracketRight.current, right)
    if (bracketLine.current) {
      // the line is 100px wide in CSS and scaled to fit, so only transform changes
      bracketLine.current.style.transform = `translateX(${left}px) scaleX(${(right - left) / 100})`
    }
    if (bracketLabel.current) {
      bracketLabel.current.style.transform = `translateX(${(left + right) / 2}px) translateX(-50%)`
    }
    placeX(handleRefs.start.current, boundaryX(tiles, start))
    placeX(handleRefs.end.current, boundaryX(tiles, end))
    if (tip && tipRef.current) {
      // put the tooltip beside the handle, on the side with more room
      const x = boundaryX(tiles, tip.which === 'start' ? start : end)
      tipRef.current.style.transform =
        x < track.clientWidth / 2
          ? `translateX(${x}px) translateX(1.4rem)`
          : `translateX(${x}px) translateX(-100%) translateX(-1.4rem)`
    }
  })

  useEffect(() => () => window.clearTimeout(tipTimer.current), [])

  function tryMove(which: HandleName, target: number) {
    const result = moveHandle(which, target, { start, end }, p, n)
    if (result.start !== start || result.end !== end) {
      onSplitChange?.(result.start, result.end)
    }
    if (result.violation) {
      if (lastViolation.current !== result.violation) {
        const handle = handleRefs[which].current
        if (handle) shake(handle)
      }
      window.clearTimeout(tipTimer.current)
      setTip({ which, text: TIP_TEXT[result.violation](p) })
    }
    lastViolation.current = result.violation
  }

  function hideTipSoon() {
    lastViolation.current = null
    window.clearTimeout(tipTimer.current)
    tipTimer.current = window.setTimeout(() => setTip(null), 1400)
  }

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    // stop the browser from selecting text while we drag
    e.preventDefault()
    // focus it for the arrow keys, but without the keyboard focus ring
    e.currentTarget.focus({ focusVisible: false })
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>, which: HandleName) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const track = trackRef.current
    if (!track) return
    const tiles = tilesIn(track)
    // work in layout positions so tiles that are still sliding don't confuse us
    const x = e.clientX - track.getBoundingClientRect().left
    const centres = tiles.map((t) => t.offsetLeft + t.offsetWidth / 2)
    tryMove(which, nearestBoundary(x, centres))
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, which: HandleName) {
    const now = which === 'start' ? start : end
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      tryMove(which, now + (e.key === 'ArrowRight' ? 1 : -1))
      hideTipSoon()
    }
  }

  return (
    <div className="viz-scroll">
      <div
        className={`viz-track viz-track-split${editable ? ' viz-track-edit' : ''}${n > 18 ? ' viz-small' : ''}`}
        ref={trackRef}
      >
        <span className="viz-bracket-line" ref={bracketLine} />
        <span className="viz-bracket-tick" ref={bracketLeft} />
        <span className="viz-bracket-tick" ref={bracketRight} />
        <span className="viz-bracket-label" ref={bracketLabel}>
          |xy| ≤ p = <AnimatedNumber value={p} />
        </span>
        <span className="viz-label viz-label-x" ref={labelRefs.x}>x</span>
        <span className="viz-label viz-label-y" ref={labelRefs.y}>y</span>
        <span className="viz-label viz-label-z" ref={labelRefs.z}>z</span>

        <div className="viz-tiles">
          {[...w].map((ch, k) => {
            const part: PartKind = k < start ? 'x' : k < end ? 'y' : 'z'
            // a bigger gap where a new part starts
            const gap = k > 0 && (k === start || k === end) ? 'vtile-gap' : ''
            return <Tile key={k} ch={ch} part={part} flipKey={`w${k}`} extraClass={gap} />
          })}
        </div>

        {editable &&
          (['start', 'end'] as const).map((which) => (
            <button
              key={which}
              type="button"
              ref={handleRefs[which]}
              className={`viz-handle viz-handle-${which}`}
              role="slider"
              aria-label={which === 'start' ? 'Where y starts' : 'Where y ends'}
              aria-valuemin={which === 'start' ? 0 : 1}
              aria-valuemax={which === 'start' ? end - 1 : Math.min(p, n)}
              aria-valuenow={which === 'start' ? start : end}
              onPointerDown={onPointerDown}
              onPointerMove={(e) => onPointerMove(e, which)}
              onPointerUp={hideTipSoon}
              onPointerCancel={hideTipSoon}
              onKeyDown={(e) => onKeyDown(e, which)}
            >
              <span className="viz-handle-grip" />
            </button>
          ))}

        {tip && (
          <span className="viz-tip" ref={tipRef} role="status">
            {tip.text}
          </span>
        )}
      </div>
    </div>
  )
}

// ---------- row 2: x y^i z ----------

function PumpedRow({ split, i }: { split: Split; i: number }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const labelX = useRef<HTMLSpanElement>(null)
  const labelY = useRef<HTMLSpanElement>(null)
  const labelZ = useRef<HTMLSpanElement>(null)

  // copies of y still on screen; extra ones stay while they shrink away
  const [shown, setShown] = useState(i)
  if (i > shown) setShown(i)
  const copies = Math.max(i, shown)

  const start = split.x.length
  const end = start + split.y.length
  const total = split.x.length + split.y.length * copies + split.z.length

  useTileMotion(trackRef)

  // shrink away the copies above i, then drop them
  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const all = [...track.querySelectorAll<HTMLElement>('[data-copy]')]
    // copies that are back in range must be fully visible again
    all
      .filter((t) => Number(t.dataset.copy) < i)
      .forEach((t) => t.getAnimations().forEach((a) => a.id === 'shrink' && a.cancel()))

    if (shown <= i) return
    const leaving = all.filter((t) => Number(t.dataset.copy) >= i).reverse()
    const anims = leaving.map((t, k) => {
      const a = shrinkOut(t, k * 25)
      if (a) a.id = 'shrink'
      return a
    })
    let stale = false
    Promise.all(anims.map((a) => a?.finished.catch(() => undefined))).then(() => {
      if (!stale) setShown(i)
    })
    return () => {
      stale = true
    }
  }, [i, shown])

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const tiles = tilesIn(track)
    const xs = tiles.filter((t) => t.classList.contains('vtile-on-x'))
    const ys = tiles.filter((t) => t.classList.contains('vtile-on-y') && Number(t.dataset.copy) < i)
    const zs = tiles.filter((t) => t.classList.contains('vtile-on-z'))
    const yGap = xs.length > 0 ? boundaryX(tiles, xs.length) : boundaryX(tiles, 0)
    placeLabel(labelX.current, xs, boundaryX(tiles, 0))
    placeLabel(labelY.current, ys, yGap, true)
    placeLabel(labelZ.current, zs, boundaryX(tiles, tiles.length))
  })

  const yLetters = [...split.y]

  return (
    <div className="viz-scroll">
      <div className={total > 40 ? 'viz-track viz-tiny' : total > 18 ? 'viz-track viz-small' : 'viz-track'} ref={trackRef}>
        <span className="viz-label viz-label-x" ref={labelX}>x</span>
        <span className="viz-label viz-label-y" ref={labelY}>
          y<sup>{i}</sup>
        </span>
        <span className="viz-label viz-label-z" ref={labelZ}>z</span>
        <div className="viz-tiles">
          {[...split.x].map((ch, k) => (
            <Tile key={`w${k}`} ch={ch} part="x" flipKey={`w${k}`} />
          ))}
          {Array.from({ length: copies }, (_, c) =>
            yLetters.map((ch, j) => {
              // copy 0 is the real y from w, so its tiles keep their ids from w
              const key = c === 0 ? `w${start + j}` : `c${c}-${j}`
              const gap = j === 0 && (c > 0 || start > 0) ? 'vtile-gap' : ''
              const sep = j === 0 && c > 0 ? 'vtile-copy-start' : ''
              return <Tile key={key} ch={ch} part="y" flipKey={key} copy={c} extraClass={`${gap} ${sep}`} />
            }),
          )}
          {[...split.z].map((ch, k) => (
            <Tile
              key={`w${end + k}`}
              ch={ch}
              part="z"
              flipKey={`w${end + k}`}
              extraClass={k === 0 && (copies > 0 || start > 0) ? 'vtile-gap' : ''}
            />
          ))}
          {total === 0 && <span className="vtile-empty">ε</span>}
        </div>
      </div>
    </div>
  )
}

// ---------- both rows together ----------

function StringVisualizer(props: Props) {
  return (
    <div className="viz">
      <p className="viz-caption">
        w split into <b className="c-x">x</b> | <b className="c-y">y</b> | <b className="c-z">z</b>
        {props.editable && <span className="viz-caption-hint"> · drag the handles to choose y</span>}
      </p>
      <SplitRow {...props} />
      <p className="viz-caption">
        pumped: <b className="c-x">x</b>
        <b className="c-y">
          y<sup>{props.i}</sup>
        </b>
        <b className="c-z">z</b>
      </p>
      <PumpedRow split={props.split} i={props.i} />
    </div>
  )
}

export default StringVisualizer
