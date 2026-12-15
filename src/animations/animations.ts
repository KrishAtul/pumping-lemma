// All the animation helpers for the app, built on the Web Animations API
// (element.animate). No libraries.
//
// Two rules keep everything smooth:
//   1. We only ever animate transform and opacity. The browser can do those
//      on the graphics card without redoing the page layout.
//   2. If the user has asked their system for less motion, every helper does
//      nothing and things just appear in their final place.

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
// overshoots a little, which gives a soft "pop"
const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)'

function run(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | null {
  if (prefersReducedMotion()) return null
  return el.animate(frames, options)
}

// grow from nothing, used when a new copy of y appears
export function popIn(el: Element, delay = 0): Animation | null {
  return run(
    el,
    [
      { transform: 'scale(0.2)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 340, delay, easing: SPRING, fill: 'backwards' },
  )
}

// shrink away, used when a copy of y is removed
export function shrinkOut(el: Element, delay = 0): Animation | null {
  return run(
    el,
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(0.2)', opacity: 0 },
    ],
    { duration: 220, delay, easing: 'ease-in', fill: 'forwards' },
  )
}

// a happy little bounce, for "in L"
export function bounce(el: Element): Animation | null {
  return run(
    el,
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.18)', offset: 0.35 },
      { transform: 'scale(0.94)', offset: 0.7 },
      { transform: 'scale(1)' },
    ],
    { duration: 420, easing: 'ease-out' },
  )
}

// a "no" shake, for "NOT in L" and for a handle that hits a rule
export function shake(el: Element): Animation | null {
  return run(
    el,
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-8px)' },
      { transform: 'translateX(8px)' },
      { transform: 'translateX(-6px)' },
      { transform: 'translateX(5px)' },
      { transform: 'translateX(-2px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 420, easing: 'ease-out' },
  )
}

// fade in while sliding up a little
export function fadeSlideIn(el: Element, delay = 0, distance = 14): Animation | null {
  return run(
    el,
    [
      { transform: `translateY(${distance}px)`, opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    { duration: 360, delay, easing: EASE_OUT, fill: 'backwards' },
  )
}

// fade in while sliding sideways, used when a tab is opened
// (from > 0 comes in from the right, from < 0 from the left)
export function slideIn(el: Element, from: number): Animation | null {
  return run(
    el,
    [
      { transform: `translateX(${from}px)`, opacity: 0 },
      { transform: 'translateX(0)', opacity: 1 },
    ],
    { duration: 380, easing: EASE_OUT },
  )
}

// one after another, but never longer than maxTotal in total
export function staggerIn(elements: Element[], step = 35, maxTotal = 600): void {
  const gap = elements.length > 1 ? Math.min(step, maxTotal / (elements.length - 1)) : 0
  elements.forEach((el, k) => fadeSlideIn(el, k * gap, 10))
}

// ---------- FLIP ----------
// "First, Last, Invert, Play": remember where things were, let the page move
// them, then animate each one from its old spot to its new spot using only
// transform. We store layout positions (offsetLeft/offsetTop), which do not
// include running animations, plus how far a running animation had moved it.

export type Positions = Map<string, { x: number; y: number }>

function currentShift(el: HTMLElement): { x: number; y: number } {
  const t = getComputedStyle(el).transform
  if (!t || t === 'none') return { x: 0, y: 0 }
  const m = new DOMMatrixReadOnly(t)
  return { x: m.m41, y: m.m42 }
}

// where every [data-flip] element inside container is right now
export function measure(container: HTMLElement): Positions {
  const out: Positions = new Map()
  container.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    const key = el.dataset.flip
    if (key !== undefined) out.set(key, { x: el.offsetLeft, y: el.offsetTop })
  })
  return out
}

// Call right after the DOM changed. before must come from measure() on the
// previous layout. Elements that are new are left alone (popIn handles them).
export function flip(container: HTMLElement, before: Positions, duration = 420): void {
  if (prefersReducedMotion()) return
  container.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    const key = el.dataset.flip
    const old = key === undefined ? undefined : before.get(key)
    if (old === undefined) return

    // if it was already sliding, start from where it is on screen now
    const shift = currentShift(el)
    const dx = old.x + shift.x - el.offsetLeft
    const dy = old.y + shift.y - el.offsetTop
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return

    el.getAnimations().forEach((a) => {
      if (a.id === 'flip') a.cancel()
    })
    const anim = el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration, easing: EASE_OUT },
    )
    anim.id = 'flip'
  })
}

// ---------- confetti ----------

export interface ConfettiPiece {
  dx: number
  dy: number
  spin: number
  delay: number
  hue: number
}

// The same burst every time (no randomness), so it looks the same on every run.
export function confettiPieces(count = 28): ConfettiPiece[] {
  return Array.from({ length: count }, (_, k) => {
    const angle = (k / count) * Math.PI * 2
    const reach = 120 + ((k * 37) % 90)
    return {
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach * 0.7 - 40,
      spin: ((k * 53) % 360) - 180,
      delay: (k % 5) * 30,
      hue: (k * 47) % 360,
    }
  })
}
