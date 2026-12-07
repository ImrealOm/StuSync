import { Menu, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { MobileNavDrawer } from '@/components/layout/MobileNavDrawer'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { Button } from '@/components/ui/button'
import { siteConfig } from '@/config/site'
import { useAuth } from '@/features/auth'
import { cn } from '@/lib/utils'

/**
 * Responsive site header providing a desktop inline `<nav>` (`>= 1024px`)
 * and a top-layer slide-in drawer (`< 1024px`) for mobile and tablet screens.
 */
export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const location = useLocation()
  const { user, signOut } = useAuth()

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false)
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
    <header className="site-header sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-6 lg:px-8">
        <BrandLogo compactOnTiny />

        <div className="flex items-center gap-2">
          {/* Desktop Inline Navigation (>= 1024px) */}
          <nav className="hidden items-center lg:flex" aria-label="Primary">
            <ul className="flex list-none items-center gap-1">
              {siteConfig.primaryNavItems.map((item) => {
                const active = isNavItemActive(item.to)
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      className="site-nav-link site-nav-link-desktop"
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              })}

              <li aria-hidden="true" className="mx-1.5 h-5 w-px bg-border" />

              {user ? (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="inline-flex min-h-9 items-center justify-center rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </li>
                  <li>
                    <Button asChild variant="accent" size="sm">
                      <Link to="/dashboard">Workspace</Link>
                    </Button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      aria-current={isNavItemActive('/login') ? 'page' : undefined}
                      className="inline-flex min-h-9 items-center justify-center rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground"
                    >
                      Login
                    </Link>
                  </li>
                  <li>
                    <Button asChild variant="accent" size="sm">
                      <Link
                        to="/get-started"
                        aria-current={
                          isNavItemActive('/get-started') ? 'page' : undefined
                        }
                      >
                        Get Started
                      </Link>
                    </Button>
                  </li>
                </>
              )}
            </ul>
          </nav>

          {/* Mobile & Tablet Hamburger Trigger (< 1024px: 320px..768px..1023px) */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-controls="mobile-site-drawer"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground touch-manipulation transition-colors [@media(hover:hover)]:hover:bg-accent active:bg-accent cursor-pointer lg:hidden"
          >
            {isMenuOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
            <span>{isMenuOpen ? 'Close' : 'Menu'}</span>
          </button>

          <ThemeToggle />
        </div>
      </div>

      {/* Top-Layer Slide-In Mobile Navigation Drawer */}
      <MobileNavDrawer
        id="mobile-site-drawer"
        open={isMenuOpen}
        onClose={closeMenu}
        ariaLabel="Primary mobile navigation"
        side="right"
        header={<BrandLogo />}
        footer={
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-muted-foreground">Theme</span>
            <ThemeToggle variant="segmented" />
          </div>
        }
      >
        <nav aria-label="Mobile navigation">
          <ul className="flex list-none flex-col gap-1.5">
            {siteConfig.primaryNavItems.map((item) => {
              const active = isNavItemActive(item.to)
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={closeMenu}
                    className={cn(
                      'site-nav-link min-h-11 w-full',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}

            <li aria-hidden="true" className="my-2 h-px w-full bg-border" />

            {user ? (
              <>
                <li>
                  <Button asChild variant="accent" className="w-full justify-center">
                    <Link to="/dashboard" onClick={closeMenu}>
                      Workspace
                    </Link>
                  </Button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu()
                      void signOut()
                    }}
                    className="site-nav-link min-h-11 w-full text-start cursor-pointer"
                  >
                    Sign Out
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link
                    to="/login"
                    aria-current={isNavItemActive('/login') ? 'page' : undefined}
                    onClick={closeMenu}
                    className="site-nav-link min-h-11 w-full"
                  >
                    Login
                  </Link>
                </li>
                <li>
                  <Button asChild variant="accent" className="mt-1 w-full justify-center">
                    <Link
                      to="/get-started"
                      aria-current={
                        isNavItemActive('/get-started') ? 'page' : undefined
                      }
                      onClick={closeMenu}
                    >
                      Get Started
                    </Link>
                  </Button>
                </li>
              </>
            )}
          </ul>
        </nav>
      </MobileNavDrawer>
    </header>
  )
}
