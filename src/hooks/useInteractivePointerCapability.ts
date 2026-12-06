import { useEffect, useState } from 'react'

function readInteractivePointerCapability(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  const hasFineHoverPointer = window.matchMedia(
    '(hover: hover) and (pointer: fine)',
  ).matches
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  return hasFineHoverPointer && !prefersReducedMotion
}

/**
 * Enables custom pointer visuals and radial spotlight tracking only when the user
 * has a fine hover-capable mouse pointer and has not opted into reduced motion.
 */
export function useInteractivePointerCapability(): boolean {
  const [enabled, setEnabled] = useState<boolean>(readInteractivePointerCapability)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    const syncCapability = () => {
      setEnabled(pointerQuery.matches && !motionQuery.matches)
    }

    syncCapability()
    pointerQuery.addEventListener('change', syncCapability)
    motionQuery.addEventListener('change', syncCapability)

    return () => {
      pointerQuery.removeEventListener('change', syncCapability)
      motionQuery.removeEventListener('change', syncCapability)
    }
  }, [])

  return enabled
}
