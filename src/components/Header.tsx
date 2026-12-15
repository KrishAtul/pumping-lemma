function Header() {
  return (
    <header className="header">
      <h1>Pumping Lemma Playground</h1>
      <p>
        Pick a language, a pumping length <b>p</b> and a string <b>w</b>. Then we try every way to
        split <span className="mono">w = xyz</span> and pump <span className="mono">y</span>.
      </p>
    </header>
  )
}

export default Header
