import { useId } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import type { Split } from '../logic/types'
import { useSmoothTransition } from './motion'
import type { PartKind } from './Part'

interface TileProps {
  char: string
  kind: PartKind
  // the position of this letter in the original w
  index?: number
}

// One letter as a tile. Tiles from the original w have a layoutId based on
// their position, so when the split changes they slide into the new group.
function Tile({ char, kind, index }: TileProps) {
  const transition = useSmoothTransition()
  return (
    <motion.span
      className={`tile tile-${kind}`}
      layoutId={index === undefined ? undefined : `tile-${index}`}
      layout="position"
      transition={transition}
    >
      {char}
    </motion.span>
  )
}

interface GroupProps {
  kind: PartKind
  label: ReactNode
  children: ReactNode
}

function Group({ kind, label, children }: GroupProps) {
  const transition = useSmoothTransition()
  return (
    <motion.div className={`group group-${kind}`} layout transition={transition}>
      <span className="group-label">{label}</span>
      <motion.div className="group-tiles" layout transition={transition}>
        {children}
      </motion.div>
    </motion.div>
  )
}

interface Props {
  split: Split
  i: number
}

function PumpVisualizer({ split, i }: Props) {
  const transition = useSmoothTransition()
  // each visualizer gets its own group so two of them on the page never share tiles
  const groupId = useId()
  const yStart = split.x.length
  const zStart = yStart + split.y.length
  const totalLength = split.x.length + split.y.length * i + split.z.length

  // copy 0 is the y from w itself, the rest are the extra copies from pumping
  const copies = Array.from({ length: i }, (_, k) => k)

  return (
    <LayoutGroup id={groupId}>
      <div
        className={totalLength > 30 ? 'tiles tiles-small' : 'tiles'}
        role="img"
        aria-label={`x y to the power ${i} z, length ${totalLength}`}
      >
        <Group kind="x" label="x">
          {[...split.x].map((c, j) => (
            <Tile key={j} char={c} kind="x" index={j} />
          ))}
          {split.x === '' && <span className="tile-empty">ε</span>}
        </Group>

        <Group
          kind="y"
          label={
            <>
              y<sup>{i}</sup>
            </>
          }
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {copies.map((k) => (
              <motion.span
                key={`copy-${k}`}
                className="y-copy"
                layout
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.4 }}
                transition={transition}
              >
                {[...split.y].map((c, j) =>
                  k === 0 ? (
                    <Tile key={yStart + j} char={c} kind="y" index={yStart + j} />
                  ) : (
                    <Tile key={j} char={c} kind="y" />
                  ),
                )}
              </motion.span>
            ))}
          </AnimatePresence>
          {i === 0 && <span className="tile-empty">ε</span>}
        </Group>

        <Group kind="z" label="z">
          {[...split.z].map((c, j) => (
            <Tile key={zStart + j} char={c} kind="z" index={zStart + j} />
          ))}
          {split.z === '' && <span className="tile-empty">ε</span>}
        </Group>
      </div>
    </LayoutGroup>
  )
}

export default PumpVisualizer
