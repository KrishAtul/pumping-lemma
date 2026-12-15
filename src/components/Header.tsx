import { useState } from 'react'
import { saveTheme, savedTheme } from '../theme'
import type { Theme } from '../theme'

function Header() {
  const [theme, setTheme] = useState<Theme>(savedTheme)

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    saveTheme(next)
  }

  return (
    <header className="header">
      <div className="header-row">
        <div>
          <span className="header-kicker">Theory of Computation</span>
          <h1>Pumping Lemma Playground</h1>
        </div>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? '☀ Light' : '☾ Dark'}
        </button>
      </div>
      <p>
        Pick a language, a pumping length <b>p</b> and a string <b>w</b>. Then we try every way to
        split <span className="mono">w = xyz</span> and pump <span className="mono">y</span>.
      </p>
    </header>
  )
}

export default Header
