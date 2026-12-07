import { Menu } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { Button } from '@/components/ui/button'
import { siteConfig } from '@/config/site'
import { useAuth } from '@/features/auth'
import { cn } from '@/lib/utils'

function isPopoverOpen(element: HTMLElement): boolean {
  try {
    return element.matches(':popover-open')
  } catch {
    return element.classList.contains(':popover-open')
  }
}

/**
 * Responsive site header implementing one semantic `<nav>` landmark
 * that switches dynamically between an inline bar and a native Popover drawer
 * based on measured row fit.
 */
export function Header() {
  const headerRef = useRef<HTMLElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const [isWide, setIsWide] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const isWideRef = useRef(false)
  const lastCollapsedWidthRef = useRef(0)

  const location = useLocation()
  const { user, signOut } = useAuth()

  const syncLayout = useCallback((forceMeasure = false) => {
    const header = headerRef.current
    const inner = innerRef.current
    const menu = menuRef.current
    if (!header || !inner || !menu) return

    const currentHeaderWidth = header.getBoundingClientRect().width

    if (
      !forceMeasure &&
      !isWideRef.current &&
      currentHeaderWidth <= lastCollapsedWidthRef.current
    ) {
      if (!menu.hasAttribute('popover')) {
        menu.setAttribute('popover', 'auto')
      }
      return
    }

    const wasOpen = !isWideRef.current && isPopoverOpen(menu)

    header.dataset.measuring = 'true'
    header.classList.add('is-wide')
    menu.removeAttribute('popover')

    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1

    if (isWideRef.current !== fitsInline) {
      isWideRef.current = fitsInline
      setIsWide(fitsInline)
    }

    if (fitsInline) {
      header.classList.add('is-wide')
      menu.removeAttribute('popover')
      setIsMenuOpen(false)
    } else {
      header.classList.remove('is-wide')
      menu.setAttribute('popover', 'auto')
      lastCollapsedWidthRef.current = currentHeaderWidth
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover()
          setIsMenuOpen(true)
        } catch {
          setIsMenuOpen(false)
        }
      }
    }

    requestAnimationFrame(() => {
      delete header.dataset.measuring
    })
  }, [])

  useLayoutEffect(() => {
    const header = headerRef.current
    const menu = menuRef.current
    if (!header || !menu) return

    syncLayout(true)

    const observer = new ResizeObserver(() => {
      syncLayout()
    })
    observer.observe(header)
    observer.observe(menu)

    const handleToggle = (event: Event) => {
      const toggleEvent = event as ToggleEvent
      setIsMenuOpen(toggleEvent.newState === 'open')
    }

    menu.addEventListener('toggle', handleToggle)

    return () => {
      observer.disconnect()
      menu.removeEventListener('toggle', handleToggle)
    }
  }, [syncLayout])

  useEffect(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => syncLayout(true)).catch(() => undefined)
    }
  }, [syncLayout])

  const closeCollapsedMenu = useCallback(() => {
    const menu = menuRef.current
    if (!menu || isWideRef.current) return
    if (isPopoverOpen(menu) && typeof menu.hidePopover === 'function') {
      menu.hidePopover()
    }
  }, [])

  const isNavItemActive = (to: string): boolean => {
    if (to === '/') {
      return location.pathname === '/' && location.hash !== '#features'
    }
    if (to === '/#features') {
      return (
        (location.pathname === '/' && location.hash === '#features') ||
        location.pathname === '/features'
      )
    }
    return location.pathname === to
  }

  return (
    <header
      ref={headerRef}
      className={cn(
        'site-header sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md',
        isWide && 'is-wide',
      )}
    >
      <div
        ref={innerRef}
        className="header-inner mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-6 lg:px-8"
      >
        <BrandLogo compactOnTiny />

        <div className="flex items-center gap-2">
          <nav className="site-nav flex items-center" aria-label="Primary">
            <button
              className="menu-button inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer sm:min-h-9"
              type="button"
              popoverTarget="site-menu"
              popoverTargetAction="toggle"
              aria-controls="site-menu"
              aria-expanded={isWide ? undefined : isMenuOpen}
            >
              <Menu className="size-4" aria-hidden="true" />
              <span>Menu</span>
            </button>

            <ul id="site-menu" ref={menuRef} className="site-menu list-none">
              {siteConfig.primaryNavItems.map((item) => {
                const active = isNavItemActive(item.to)
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      onClick={closeCollapsedMenu}
                      className="site-nav-link w-full"
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              })}

              <li
                aria-hidden="true"
                className={cn(
                  isWide
                    ? 'mx-1.5 h-5 w-px bg-border'
                    : 'my-1.5 h-px w-full bg-border',
                )}
              />

              {user ? (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        closeCollapsedMenu()
                        void signOut()
                      }}
                      className={cn(
                        isWide
                          ? 'inline-flex min-h-9 items-center justify-center rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground cursor-pointer'
                          : 'site-nav-link min-h-11 w-full text-start cursor-pointer',
                      )}
                    >
                      Sign Out
                    </button>
                  </li>

                  <li>
                    <Button
                      asChild
                      variant="accent"
                      size="sm"
                      className={cn(!isWide && 'mt-1 w-full justify-center')}
                    >
                      <Link to="/dashboard" onClick={closeCollapsedMenu}>
                        Workspace
                      </Link>
                    </Button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      aria-current={isNavItemActive('/login') ? 'page' : undefined}
                      onClick={closeCollapsedMenu}
                      className={cn(
                        isWide
                          ? 'inline-flex min-h-9 items-center justify-center rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground'
                          : 'site-nav-link min-h-11 w-full',
                      )}
                    >
                      Login
                    </Link>
                  </li>

                  <li>
                    <Button
                      asChild
                      variant="accent"
                      size="sm"
                      className={cn(!isWide && 'mt-1 w-full justify-center')}
                    >
                      <Link
                        to="/get-started"
                        aria-current={isNavItemActive('/get-started') ? 'page' : undefined}
                        onClick={closeCollapsedMenu}
                      >
                        Get Started
                      </Link>
                    </Button>
                  </li>
                </>
              )}
            </ul>
          </nav>

          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
