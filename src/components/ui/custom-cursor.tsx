import { useEffect, useRef } from 'react'
import { useInteractivePointerCapability } from '@/hooks/useInteractivePointerCapability'

const LERP_SMOOTHING = 0.16
const CONVERGENCE_EPSILON_PX = 0.05

const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="link"]',
  '[role="tab"]',
  '[role="menuitem"]',
  'summary',
  'label[for]',
  '.surface-card-interactive',
  '[data-cursor="interactive"]',
].join(', ')

const NATIVE_CURSOR_SELECTOR = [
  'input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="range"])',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  'dialog[open]',
  '[data-cursor="native"]',
].join(', ')

function isInsideOpenPopover(element: Element): boolean {
  try {
    return Boolean(element.closest('[popover]:popover-open'))
  } catch {
    return Boolean(element.closest('[popover].\\:popover-open'))
  }
}

function inspectTarget(target: EventTarget | null): {
  isNative: boolean
  isInteractive: boolean
} {
  if (!(target instanceof Element)) {
    return { isNative: false, isInteractive: false }
  }
  if (target.closest(NATIVE_CURSOR_SELECTOR) || isInsideOpenPopover(target)) {
    return { isNative: true, isInteractive: false }
  }
  return {
    isNative: false,
    isInteractive: Boolean(target.closest(INTERACTIVE_SELECTOR)),
  }
}

/**
 * Minimal futuristic emerald SaaS custom cursor overlay.
 *
 * Updates pointer coordinates via DOM refs and requestAnimationFrame so hover
 * state changes and lerped ring motion run smoothly without React re-renders.
 */
export function CustomCursor() {
  const enabled = useInteractivePointerCapability()
  const layerRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove('has-custom-cursor')
      return
    }

    const layer = layerRef.current
    const ring = ringRef.current
    const dot = dotRef.current
    if (!layer || !ring || !dot) return

    document.documentElement.classList.add('has-custom-cursor')

    let targetX = -100
    let targetY = -100
    let ringX = -100
    let ringY = -100
    let isVisible = false
    let isHover = false
    let isNative = false
    let rafId: number | null = null

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    const tick = () => {
      ringX += (targetX - ringX) * LERP_SMOOTHING
      ringY += (targetY - ringY) * LERP_SMOOTHING

      ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`

      if (
        isVisible &&
        (Math.abs(targetX - ringX) > CONVERGENCE_EPSILON_PX ||
          Math.abs(targetY - ringY) > CONVERGENCE_EPSILON_PX)
      ) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        ringX = targetX
        ringY = targetY
        ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`
        rafId = null
      }
    }

    const ensureLoopRunning = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const hideCursor = () => {
      if (isVisible) {
        isVisible = false
        layer.dataset.visible = 'false'
      }
      if (isHover) {
        isHover = false
        layer.dataset.hover = 'false'
      }
      layer.dataset.pressed = 'false'
      stopLoop()
    }

    const syncTargetState = (target: EventTarget | null) => {
      const inspected = inspectTarget(target)
      if (inspected.isNative !== isNative) {
        isNative = inspected.isNative
        layer.dataset.native = isNative ? 'true' : 'false'
      }
      if (inspected.isInteractive !== isHover) {
        isHover = inspected.isInteractive
        layer.dataset.hover = isHover ? 'true' : 'false'
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return

      targetX = event.clientX
      targetY = event.clientY
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`

      if (!isVisible) {
        ringX = targetX
        ringY = targetY
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
        isVisible = true
        layer.dataset.visible = 'true'
      }

      syncTargetState(event.target)
      ensureLoopRunning()
    }

    const handlePointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !isVisible) return
      syncTargetState(event.target)
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0 || isNative) return
      layer.dataset.pressed = 'true'
    }

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      layer.dataset.pressed = 'false'
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hideCursor()
      }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerover', handlePointerOver, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    window.addEventListener('pointerup', handlePointerUp, { passive: true })
    window.addEventListener('pointercancel', hideCursor, { passive: true })
    window.addEventListener('blur', hideCursor)
    document.documentElement.addEventListener('mouseleave', hideCursor)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stopLoop()
      document.documentElement.classList.remove('has-custom-cursor')
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerover', handlePointerOver)
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', hideCursor)
      window.removeEventListener('blur', hideCursor)
      document.documentElement.removeEventListener('mouseleave', hideCursor)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [enabled])

  if (!enabled) {
    return null
  }

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      data-visible="false"
      data-hover="false"
      data-native="false"
      data-pressed="false"
      className="custom-cursor-layer"
    >
      <div ref={ringRef} className="custom-cursor-ring">
        <div className="custom-cursor-ring-press">
          <div className="custom-cursor-ring-visual" />
        </div>
      </div>
      <div ref={dotRef} className="custom-cursor-dot">
        <div className="custom-cursor-dot-visual" />
      </div>
    </div>
  )
}
