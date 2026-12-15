import { useLayoutEffect, useRef, useState } from 'react'
import { slideIn } from './animations/animations'
import DfaTab from './components/DfaTab'
import ExploreTab from './components/ExploreTab'
import GameTab from './components/GameTab'
import Header from './components/Header'
import Tabs from './components/Tabs'
import type { TabInfo } from './components/Tabs'

const TABS: TabInfo[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'game', label: 'Play the Game' },
  { id: 'dfa', label: 'DFA View' },
]

function TabBody({ id }: { id: string }) {
  if (id === 'game') return <GameTab />
  if (id === 'dfa') return <DfaTab />
  return <ExploreTab />
}

function App() {
  const [activeTab, setActiveTab] = useState('explore')
  const panels = useRef<Record<string, HTMLDivElement | null>>({})
  const lastTab = useRef(activeTab)

  // fade the new tab in, sliding from the side we moved towards
  useLayoutEffect(() => {
    const before = TABS.findIndex((t) => t.id === lastTab.current)
    const after = TABS.findIndex((t) => t.id === activeTab)
    lastTab.current = activeTab
    const panel = panels.current[activeTab]
    if (before !== after && panel) slideIn(panel, after > before ? 40 : -40)
  }, [activeTab])

  // all tabs stay mounted so switching back keeps what you typed
  return (
    <>
      <Header />
      <main className="page">
        <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />
        {TABS.map((tab) => (
          <div
            key={tab.id}
            id={`panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab.id}`}
            hidden={tab.id !== activeTab}
            ref={(el) => {
              panels.current[tab.id] = el
            }}
          >
            <TabBody id={tab.id} />
          </div>
        ))}
      </main>
    </>
  )
}

export default App
