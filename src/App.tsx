import { useState } from 'react'
import ExploreTab from './components/ExploreTab'
import GameTab from './components/GameTab'
import Header from './components/Header'
import Tabs from './components/Tabs'
import type { TabInfo } from './components/Tabs'

const TABS: TabInfo[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'game', label: 'Play the Game' },
]

function App() {
  const [activeTab, setActiveTab] = useState('explore')

  // both tabs stay mounted so switching back keeps what you typed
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
          >
            {tab.id === 'explore' ? <ExploreTab /> : <GameTab />}
          </div>
        ))}
      </main>
    </>
  )
}

export default App
