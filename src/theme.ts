// Light or dark theme. The choice is saved in localStorage so it is still
// there after a reload. If nothing is saved yet we follow the system setting.

export type Theme = 'light' | 'dark'

const KEY = 'pumping-lemma-theme'

export function savedTheme(): Theme {
  try {
    const stored = localStorage.getItem(KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // localStorage can be blocked (private mode), then just use the default
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

export function saveTheme(theme: Theme): void {
  applyTheme(theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // not saved, but the page still switches
  }
}
