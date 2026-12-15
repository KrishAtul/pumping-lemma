import { useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'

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
  const listRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLSpanElement>(null)

  // Move the underline under the active tab. It is 100px wide in CSS, so we
  // only change its transform (slide + stretch), which stays smooth.
  useLayoutEffect(() => {
    const list = listRef.current
    const line = lineRef.current
    if (!list || !line) return

    function place() {
      const button = list?.querySelector<HTMLElement>('[aria-selected="true"]')
      if (!button || !line) return
      line.style.transform = `translateX(${button.offsetLeft}px) scaleX(${button.offsetWidth / 100})`
    }

    place()
    // turn the transition on only after the first placement, so it doesn't fly in
    requestAnimationFrame(() => line.setAttribute('data-ready', ''))

    // fonts loading or the window resizing can change the tab widths
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [active])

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
    <div className="tabs" role="tablist" aria-label="Mode" ref={listRef}>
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
          </button>
        )
      })}
      <span className="tab-underline" ref={lineRef} aria-hidden="true" />
    </div>
  )
}

export default Tabs
