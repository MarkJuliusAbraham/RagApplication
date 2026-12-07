import { useEffect, useState } from 'react'

// The backend sends a stage's results as one batch. While a run is going, this replays them
// one item at a time so each looks like it just finished. Returns how many items are done.
// The pace starts slow, so the first items (the ones on screen) visibly finish one by one,
// then speeds up so the whole list is done within `duration` ms. When not active, all are done.
export default function useReveal(count, active, duration = 1800) {
  const [done, setDone] = useState(active ? 0 : count)
  useEffect(() => {
    if (!active) { setDone(count); return }
    const start = performance.now()
    let frame
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration)
      setDone(Math.ceil(count * progress ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    setDone(0)
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [count, active, duration])
  return done
}

// Class for item `index` while revealing: still processing, or just finished (see App.css).
export function revealClass(index, done, active) {
  if (!active) return ''
  return index < done ? 'reveal-done' : 'reveal-pending'
}
