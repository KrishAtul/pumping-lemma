// A run is one character repeated, like "0000" -> { char: '0', count: 4 }.
// We use runs to show long strings in a short way, like 0⁴ 1⁴.
export interface Run {
  char: string
  count: number
}

export function toRuns(s: string): Run[] {
  const runs: Run[] = []
  for (const ch of s) {
    const last = runs.at(-1)
    if (last !== undefined && last.char === ch) {
      last.count++
    } else {
      runs.push({ char: ch, count: 1 })
    }
  }
  return runs
}
