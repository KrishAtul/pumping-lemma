interface Props {
  firstFailingI: number | null
}

// red when the split breaks, amber when it survives every i
function StatusBadge({ firstFailingI }: Props) {
  if (firstFailingI === null) {
    return <span className="badge badge-warn">survives</span>
  }
  return <span className="badge badge-bad">breaks at i = {firstFailingI}</span>
}

export default StatusBadge
