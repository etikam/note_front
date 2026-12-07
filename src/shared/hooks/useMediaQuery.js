import { useSyncExternalStore } from 'react'

/** ``true`` tant que la media query correspond (ex. ``'(max-width: 639.98px)'``). */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
