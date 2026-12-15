import CompactText from './CompactText'

export type PartKind = 'x' | 'y' | 'z'

interface Props {
  text: string
  kind: PartKind
  compact?: boolean
  // show ε when the part is empty, or show nothing at all
  showEmpty?: boolean
}

// One coloured piece of a string: the x, y or z part
function Part({ text, kind, compact = false, showEmpty = true }: Props) {
  if (text === '') {
    return showEmpty ? <span className="part part-empty">ε</span> : null
  }

  return (
    <span className={`part part-${kind}`}>{compact ? <CompactText text={text} /> : text}</span>
  )
}

export default Part
