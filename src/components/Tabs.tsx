import type { KeyboardEvent } from 'react'
import { motion } from 'framer-motion'
import { useSmoothTransition } from './motion'

export interface TabInfo {
  id: string
  label: string
}

interface Props {
  tabs: TabInfo[]
  active: string
  onChange: (id: string) => void
}

// Tab buttons with a sliding underline. Left and right arrows move between tabs.
function Tabs({ tabs, active, onChange }: Props) {
  const transition = useSmoothTransition()

  function handleKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else return

    e.preventDefault()
    onChange(tabs[next].id)
    document.getElementById(`tab-${tabs[next].id}`)?.focus()
  }

  return (
    <div className="tabs" role="tablist" aria-label="Mode">
      {tabs.map((tab, index) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className={selected ? 'tab tab-active' : 'tab'}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKey(e, index)}
          >
            {tab.label}
            {selected && (
              <motion.span className="tab-underline" layoutId="tab-underline" transition={transition} />
            )}
          </button>
        )
      })}
    </div>
  )
}

export default Tabs
