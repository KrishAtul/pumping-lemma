import { useState } from 'react'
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
          >
            <TabBody id={tab.id} />
          </div>
        ))}
      </main>
    </>
  )
}

export default App
