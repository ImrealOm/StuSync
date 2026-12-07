import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface MobileNavDrawerProps {
  id: string
  open: boolean
  onClose: () => void
  ariaLabel: string
  side?: 'left' | 'right'
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

const DRAWER_TRANSITION_MS = 240

/**
 * Shared accessible mobile navigation drawer rendered into `document.body` via
 * native top-layer `<dialog.showModal()>`, avoiding sticky header `backdrop-filter`
 * clipping, z-index conflicts, and popover polyfill race conditions.
 */
export function MobileNavDrawer({
  id,
  open,
  onClose,
  ariaLabel,
  side = 'left',
  header,
  footer,
  children,
}: MobileNavDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    const sheet = sheetRef.current
    if (!dialog || !sheet) return

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
      dialog.dataset.state = 'opening'
      // Commit initial off-screen transform before sliding into view
      void sheet.getBoundingClientRect()
      dialog.dataset.state = 'open'
      return
    }

    if (!dialog.open) {
      delete dialog.dataset.state
      return
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      dialog.close()
      delete dialog.dataset.state
      return
    }

    dialog.dataset.state = 'closing'
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      if (dialog.open) {
        dialog.close()
      }
      delete dialog.dataset.state
    }, DRAWER_TRANSITION_MS)
  }, [open])

  // Prevent background scrolling (Android Chrome + iOS Safari) and close on desktop resize / history back
  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const sheet = sheetRef.current
    if (!dialog || !sheet) return

    let touchStartY = 0

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) {
        touchStartY = event.touches[0].clientY
      }
    }

    const preventBackgroundTouchMove = (event: TouchEvent) => {
      const target = event.target as Node | null
      if (!target || !sheet.contains(target)) {
        event.preventDefault()
        return
      }
      if (sheet.scrollHeight <= sheet.clientHeight) {
        event.preventDefault()
        return
      }
      if (event.touches.length !== 1) return
      const currentY = event.touches[0].clientY
      const isPullingDownAtTop = sheet.scrollTop <= 0 && currentY > touchStartY
      const isPullingUpAtBottom =
        sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 1 &&
        currentY < touchStartY
      if (isPullingDownAtTop || isPullingUpAtBottom) {
        event.preventDefault()
      }
    }

    const preventBackgroundWheel = (event: WheelEvent) => {
      const target = event.target as Node | null
      if (!target || !sheet.contains(target)) {
        event.preventDefault()
      }
    }

    const handlePopState = () => {
      onClose()
    }

    const desktopMedia = window.matchMedia('(min-width: 1024px)')
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onClose()
      }
    }

    dialog.addEventListener('touchstart', handleTouchStart, { passive: true })
    dialog.addEventListener('touchmove', preventBackgroundTouchMove, {
      passive: false,
    })
    dialog.addEventListener('wheel', preventBackgroundWheel, { passive: false })
    window.addEventListener('popstate', handlePopState)
    desktopMedia.addEventListener('change', handleMediaChange)

    return () => {
      dialog.removeEventListener('touchstart', handleTouchStart)
      dialog.removeEventListener('touchmove', preventBackgroundTouchMove)
      dialog.removeEventListener('wheel', preventBackgroundWheel)
      window.removeEventListener('popstate', handlePopState)
      desktopMedia.removeEventListener('change', handleMediaChange)
    }
  }, [onClose, open])

  useEffect(() => {
    const dialog = dialogRef.current
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <dialog
      id={id}
      ref={dialogRef}
      aria-labelledby={header ? titleId : undefined}
      aria-label={header ? undefined : ariaLabel}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        const sheet = sheetRef.current
        if (!sheet || !sheet.contains(event.target as Node)) {
          onClose()
        }
      }}
      className="mobile-drawer-dialog"
    >
      <div aria-hidden="true" className="mobile-drawer-backdrop" />

      <div ref={sheetRef} data-side={side} className="mobile-drawer-sheet px-4">
        <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-border py-3">
          {header ? (
            <div id={titleId} className="min-w-0">
              {header}
            </div>
          ) : (
            <span className="font-heading text-sm font-semibold text-foreground">
              {ariaLabel}
            </span>
          )}

          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 py-4">{children}</div>

        {footer ? (
          <div className="mt-auto space-y-2 border-t border-border py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>,
    document.body,
  )
}
