import { useEffect, useRef, type HTMLAttributes, type RefObject } from 'react'
import { useInteractivePointerCapability } from '@/hooks/useInteractivePointerCapability'
import { cn } from '@/lib/utils'

export interface SpotlightOverlayProps {
  /** Target container element whose pointer movement drives the glow. Defaults to direct parent. */
  targetRef?: RefObject<HTMLElement | null>
  /** Radial glow radius in pixels (default 175px; ~150-200px spec). */
  radius?: number
  /** Visual intensity tier bounded within 10-20% glow opacity. */
  intensity?: 'subtle' | 'medium'
  className?: string
}

/**
 * Compositor-driven emerald spotlight layer (`translate3d` + `requestAnimationFrame`).
 * Positioned behind content (`-z-10`, `pointer-events: none`) inside an `isolate` container.
 */
export function SpotlightOverlay({
  targetRef,
  radius = 175,
  intensity = 'subtle',
  className,
}: SpotlightOverlayProps) {
  const enabled = useInteractivePointerCapability()
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!enabled) return

    const glow = glowRef.current
    const container = targetRef?.current ?? glow?.parentElement
    if (!glow || !container) return

    let rect = container.getBoundingClientRect()
    let rectDirty = false
    let latestX = 0
    let latestY = 0
    let rafId: number | null = null

    const markRectDirty = () => {
      rectDirty = true
    }

    const syncRectIfNeeded = () => {
      if (rectDirty) {
        rect = container.getBoundingClientRect()
        rectDirty = false
      }
    }

    const commitTransform = () => {
      glow.style.transform = `translate3d(${(latestX - radius).toFixed(1)}px, ${(latestY - radius).toFixed(1)}px, 0)`
      rafId = null
    }

    const handlePointerEnter = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      rect = container.getBoundingClientRect()
      rectDirty = false
      latestX = event.clientX - rect.left
      latestY = event.clientY - rect.top
      glow.style.transform = `translate3d(${(latestX - radius).toFixed(1)}px, ${(latestY - radius).toFixed(1)}px, 0)`
      glow.dataset.active = 'true'
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      syncRectIfNeeded()
      latestX = event.clientX - rect.left
      latestY = event.clientY - rect.top
      if (glow.dataset.active !== 'true') {
        glow.dataset.active = 'true'
      }
      if (rafId === null) {
        rafId = window.requestAnimationFrame(commitTransform)
      }
    }

    const handlePointerLeave = () => {
      glow.dataset.active = 'false'
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(markRectDirty)
        : null
    resizeObserver?.observe(container)

    container.addEventListener('pointerenter', handlePointerEnter, {
      passive: true,
    })
    container.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    })
    container.addEventListener('pointerleave', handlePointerLeave, {
      passive: true,
    })
    window.addEventListener('scroll', markRectDirty, { passive: true })

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      resizeObserver?.disconnect()
      container.removeEventListener('pointerenter', handlePointerEnter)
      container.removeEventListener('pointermove', handlePointerMove)
      container.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('scroll', markRectDirty)
    }
  }, [enabled, radius, targetRef])

  if (!enabled) {
    return null
  }

  const diameter = radius * 2

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      data-active="false"
      data-intensity={intensity}
      className={cn('mouse-spotlight-glow', className)}
      style={{
        width: `${diameter}px`,
        height: `${diameter}px`,
      }}
    />
  )
}

export interface MouseSpotlightProps extends HTMLAttributes<HTMLDivElement> {
  /** Radial glow radius in pixels (default 175px; ~150-200px spec). */
  radius?: number
  /** Visual intensity tier bounded within 10-20% glow opacity. */
  intensity?: 'subtle' | 'medium'
  /** Element tag to render for semantic flexibility (`div` or `section`). */
  as?: 'div' | 'section'
}

/**
 * Reusable interactive emerald radial spotlight wrapper that renders behind children
 * without interrupting layout flow, contrast, keyboard focus, or click handling.
 */
export function MouseSpotlight({
  as: Component = 'div',
  radius = 175,
  intensity = 'subtle',
  className,
  children,
  ...props
}: MouseSpotlightProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  return (
    <Component
      ref={containerRef}
      className={cn('relative isolate overflow-hidden', className)}
      {...props}
    >
      <SpotlightOverlay
        targetRef={containerRef}
        radius={radius}
        intensity={intensity}
      />
      {children}
    </Component>
  )
}
