import { useReducedMotion, type Transition } from 'framer-motion'

// One place for the animation settings. If the user asked their system
// for less motion, everything just snaps into place instead.
export function useSmoothTransition(): Transition {
  const reduce = useReducedMotion()
  if (reduce) {
    return { duration: 0 }
  }
  return { type: 'spring', stiffness: 520, damping: 40 }
}
